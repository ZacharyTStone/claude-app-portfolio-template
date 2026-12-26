import type { AskAnswer } from "../../contracts/ask.ts";
import type { Env } from "../env.ts";
import { guardFor, type Guard } from "../guard/client.ts";
import { readSettings, type Settings } from "../settings.ts";
import { admit, type Admitted } from "./admit.ts";
import { ownerNames, type Choices } from "./answers.ts";
import { NO_TOKENS, neuronCost, type Tokens } from "./cost.ts";
import { covers } from "./coverage.ts";
import { isCrude } from "./crude.ts";
import { earlierQuestions, earlierTurns } from "./earlier.ts";
import { LLAMA_GUARD_MODEL, priceOf, type Price } from "./known-models.ts";
import { lineFor, type LogSink } from "./log.ts";
import { answerMeant } from "./meant.ts";
import { llamaGuardVerdict } from "./moderation.ts";
import { neuronsSpentOn, responseTo, type Outcome } from "./outcome.ts";
import { pick, type Picked } from "./pick.ts";
import { INAPPROPRIATE, type Asking } from "./prompts/pick.ts";
import type { Writer } from "./model.ts";
import { replyFrom } from "./reply.ts";
import { TO_OWNER_TIMEOUT_MS, sayToOwner } from "./to-owner.ts";
import { WRITE_TIMEOUT_MS } from "./write.ts";

/** A way to finish something after the reply has gone. */
type AfterReply = Pick<ExecutionContext, "waitUntil">;

/** How long the models may take over one question, from when its request
    came, in milliseconds: the pick (PICK_TIMEOUT_MS at most), then the
    reply or the question said to the owner, in what's left of it. The page
    gives up on /ask after 14 seconds: the rest is AskGuard's, and the way
    back. */
export const ANSWER_TIMEOUT_MS = 12_000;

/** Answers a request to /ask. What came of it, an Outcome, says what the
    visitor is told, what the log gets and what the day's count is charged. */
export async function handleAsk(request: Request, env: Env, afterReply: AfterReply, log: LogSink): Promise<Response> {
  const startedAt = Date.now();
  const settings = readSettings(env);
  const guard = guardFor(env.ASK_GUARD, settings);
  const outcome = await outcomeOf(request, env, { settings, guard, deadline: startedAt + ANSWER_TIMEOUT_MS });

  // The visitor doesn't wait for the day's count to take what they cost.
  const neurons = neuronsSpentOn(outcome);
  if (neurons !== undefined) afterReply.waitUntil(guard.spendNeurons(neurons));
  if (outcome.kind === "flagged") await guard.blockVisitor(outcome.visitorHash);
  const line = lineFor(outcome, settings.logQuestions);
  if (line) log({ ...line, ms: Date.now() - startedAt });
  return responseTo(outcome);
}

/** What a request is answered with, and by when its models are done. */
type Answering = { settings: Settings; guard: Guard; deadline: number };

async function outcomeOf(request: Request, env: Env, { settings, guard, deadline }: Answering): Promise<Outcome> {
  const admission = await admit(request, env, settings, guard);
  if (admission.kind !== "admitted") return admission;
  try {
    return await answer(env.AI, settings, admission, deadline);
  } catch (error) {
    return { kind: "failed", error, question: admission.askRequest.question, neurons: 0 };
  }
}

async function answer(ai: Ai, settings: Settings, admitted: Admitted, deadline: number): Promise<Outcome> {
  const { question } = admitted.askRequest;
  const choices = await admitted.choicesBeingRead;
  const earlier = earlierTurns(admitted.askRequest.earlier, choices);
  const asking = { question, earlier };
  // A word no question needs turns it away before either model reads it (crude.ts).
  if (isCrude(question))
    return { kind: "flagged", ...asking, picked: CRUDE, visitorHash: admitted.visitorHash, neurons: 0 };
  const offered = coveringChoices(choices, question);
  const moderated = await pickWhileModerating(ai, settings, asking, offered);
  if ("error" in moderated) return { kind: "failed", error: moderated.error, question, neurons: moderated.costNeurons };
  const { picked, isInappropriate, costNeurons } = moderated;
  const asked = { ...asking, picked };
  if (isInappropriate) return { kind: "flagged", ...asked, visitorHash: admitted.visitorHash, neurons: costNeurons };
  if (picked.ranOutOfTime) return { kind: "timedOut", ...asked, neurons: costNeurons };

  const answeredIn = choices.lang === admitted.askRequest.lang ? {} : { lang: choices.lang };
  const allowance = { questionsLeft: admitted.questionsLeft, visitorLimit: settings.visitorLimit, ...answeredIn };
  const { shown, uncoveredId } = answerToShow(picked, offered, choices);
  const writing = { ai, model: settings.model, deadline };
  if (shown) {
    const chosen = { question, earlier: earlierQuestions(earlier), ...shown };
    const reply = await replyFrom(writerFor(writing, WRITE_TIMEOUT_MS), chosen, choices);
    const neurons = costNeurons + neuronsFor(reply.written?.tokens, settings.price);
    return { kind: "answered", ...asked, ...allowance, ...shown, reply, neurons };
  }
  const saidToOwner = await sayToOwner(writerFor(writing, TO_OWNER_TIMEOUT_MS), question, choices);
  const neurons = costNeurons + neuronsFor(saidToOwner?.tokens, settings.price);
  return { kind: "unanswered", ...asked, ...allowance, uncoveredId, saidToOwner, neurons };
}

// A writer with what's left of the question's time, `most` at most, and
// none once it's up.
const writerFor = ({ ai, model, deadline }: { ai: Ai; model: string; deadline: number }, most: number): Writer => ({
  ai,
  model,
  timeoutMs: Math.max(0, Math.min(most, deadline - Date.now())),
});

/** The answers a question may be answered from: only those that name what
    it names, so the picker can't settle on a nearer one that doesn't (which
    would read as a "no" the site never said) when another does. A
    follow-up that names nothing ("how long?") may have any (coverage.ts). */
function coveringChoices(choices: Choices, question: string): Choices {
  const owner = ownerNames(choices);
  return { ...choices, answers: choices.answers.filter((answer) => covers(answer, question, owner)) };
}

// What a call that may not have been made cost, in Neurons: with no
// tokens, it wasn't.
const neuronsFor = (tokens: Tokens | undefined, price: Price): number => neuronCost(tokens ?? NO_TOKENS, price);

/** What a question with a word no question needs is taken as: called inappropriate, with no model asked. */
const CRUDE: Picked = {
  id: INAPPROPRIATE,
  thought: "A word on the list no question needs (crude.ts).",
  tokens: NO_TOKENS,
};

/** What the picker chose, and what the two models made of the question. */
type ModeratedPick = {
  picked: Picked;
  /** The picker or Llama Guard called the question inappropriate. */
  isInappropriate: boolean;
  /** What the two calls cost, in Neurons. */
  costNeurons: number;
};

/** The pick failed: Workers AI couldn't run the picker's model. Llama
    Guard ran beside it all the same, and `costNeurons` is what it cost. */
type FailedPick = { error: unknown; costNeurons: number };

// The model picks while Llama Guard reads the question: neither waits for
// the other. Llama Guard reads only the question: the earlier ones were
// asked already, or are the site's own, and the picker judges only the
// last. A pick that fails doesn't stop Llama Guard, which is paid for
// whether or not the pick is: its verdict is waited for either way.
async function pickWhileModerating(
  ai: Ai,
  settings: Settings,
  asking: Asking,
  choices: Choices,
): Promise<ModeratedPick | FailedPick> {
  const [picking, verdict] = await Promise.all([
    pick(ai, settings.model, asking, choices).then(
      (picked) => ({ picked }),
      (error: unknown) => ({ error }),
    ),
    llamaGuardVerdict(ai, asking.question),
  ]);
  const verdictNeurons = neuronCost(verdict.tokens, priceOf(LLAMA_GUARD_MODEL));
  if ("error" in picking) return { error: picking.error, costNeurons: verdictNeurons };
  const { picked } = picking;
  return {
    picked,
    isInappropriate: picked.id === INAPPROPRIATE || verdict.isUnsafe,
    costNeurons: neuronCost(picked.tokens, settings.price) + verdictNeurons,
  };
}

/** An answer to show, and the lines of it to reply from: the picker's
    numbers as it gave them, or, when its thinking repeats the lines of
    another answer than the one it named, that answer and those lines
    (`misnamedId` is then the id it gave, for the log). */
type Shown = { answer: AskAnswer; lineNumbers: unknown; misnamedId?: string };

/** The answer the page is to show for a pick (`shown`), or none. When the
    picker named one of the site's answers that wasn't offered, as it
    doesn't name what was asked, none is shown and `uncoveredId` is its id,
    for the log. */
type AnswerToShow = { shown?: Shown; uncoveredId?: string };

// Only an offered answer is shown: one that doesn't name what was asked
// ("Does Alex use Vercel?" answered by skills that don't say Vercel) would
// read as a "no" that may not be true, and the visitor is told to ask the
// owner instead.
function answerToShow(picked: Picked, offered: Choices, choices: Choices): AnswerToShow {
  const { id, unoffered, sentences, thought } = picked;
  const pickedAnswer = offered.answers.find((answer) => answer.id === id);
  if (!pickedAnswer) return choices.answers.some((answer) => answer.id === unoffered) ? { uncoveredId: unoffered } : {};
  // Only among the answers offered: the one meant names what was asked too.
  const meant = answerMeant(thought, pickedAnswer, offered.answers);
  if (meant) return { shown: { ...meant, misnamedId: pickedAnswer.id } };
  return { shown: { answer: pickedAnswer, lineNumbers: sentences } };
}
