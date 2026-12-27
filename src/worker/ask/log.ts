/* The line /ask logs for a question. wrangler.jsonc, at ASK_LOG_QUESTIONS,
   tells a site's owner what's in it, and they read these names in Workers
   Logs: the names stay as they are. */
import { errorKind } from "../lib/log.ts";
import type { EarlierTurn } from "./earlier.ts";
import type { Outcome } from "./outcome.ts";
import { NONE } from "./prompts/wording.ts";
import type { QuoteCheck } from "./quote.ts";
import type { NotSaid } from "./to-owner.ts";
import type { Unwritten } from "./write.ts";

/** What a line always says. */
type Summary = {
  /** What came of the question: the id of the answer shown, "none",
      "blocked", "refused" (turned away before the model) or "error". */
  ask: string;
  /** What the question's model calls cost, in Neurons. */
  neurons?: number;
  /** With "refused" or "blocked": the limit it was turned away at, or
      "down". */
  why?: string;
  /** With "error": a Workers AI error's number, the kind of error, or
      "timeout" for a pick that wasn't done in time. */
  error?: string;
  /** The answer picked, which didn't name what was asked (coverage.ts). */
  uncovered?: string;
  /** The id the picker gave, when its thinking repeated the lines of the
      answer shown instead (meant.ts). */
  misnamed?: string;
  /** For a follow-up: the answers shown for the turns before it that it
      was read after, oldest first. The site's ids, never what was asked. */
  after?: string;
  /** Whether a reply was written from the lines picked and passed its
      check, and if not, why. */
  wrote?: "sent" | "dropped";
  unwritten?: Unwritten;
  /** Whether those lines could be quoted instead, and if not, why. */
  reply?: "sent" | "dropped";
  check?: QuoteCheck;
  /** With no answer shown: whether the question was rewritten as it's said
      to the owner, for the page's email and message, and passed its check;
      and if not, why. Neither on a page in a language it isn't rewritten
      in. */
  toOwner?: "sent" | "dropped";
  unaddressed?: NotSaid;
  /** The model ran out of room to write before it had picked. */
  cut?: true;
  /** The language the question was answered in, when it was written in
      another than the page's. */
  lang?: string;
  /** How long the pick took, and the whole request in the Worker, in
      milliseconds: a slow reply is the pick's, the rest of the models',
      or (with a short `ms`) none of the Worker's. */
  pickMs?: number;
  ms?: number;
};

/** What it says only with ASK_LOG_QUESTIONS on: each of these may repeat
    the question. */
type Detail = {
  /** What the visitor typed. */
  question?: string;
  /** What the model made of the question before it picked. */
  thought?: string;
  /** The numbers of the lines the reply was made from: the model's, or
      with `misnamed` the lines its thinking repeated. */
  chose?: string;
  /** The names and numbers a reply it wrote had that those lines don't. */
  unsaid?: string;
  /** The reply sent, written or quoted. */
  said?: string;
  /** What the model wrote as the question said to the owner, sent or not. */
  rewrote?: string;
};

export type LogLine = Summary & Detail;

export type LogSink = (line: LogLine) => void;

const NEURON_DECIMALS = 1;

function rounded(neurons: number): number {
  const scale = 10 ** NEURON_DECIMALS;
  return Math.round(neurons * scale) / scale;
}

/** A Workers AI error's number ("3036" for "3036: account limited") or the
    kind of error. Never its message, which could repeat the question. */
function errorCode(error: unknown): string {
  const code = error instanceof Error ? /^\d+(?=:)/.exec(error.message)?.[0] : undefined;
  if (code) return code;
  return errorKind(error);
}

// "acme.1 skills.2": undefined for a question that came alone, or after
// only turns no answer was shown for.
const shownBefore = (earlier: readonly EarlierTurn[]): string | undefined =>
  earlier.length ? earlier.map(({ answer }) => answer.id).join(" ") : undefined;

function answeredSummary(outcome: Extract<Outcome, { kind: "answered" }>): Summary {
  const { answer, reply, neurons, earlier, lang } = outcome;
  const { written, quoted } = reply;
  return {
    ask: answer.id,
    lang,
    neurons: rounded(neurons),
    pickMs: outcome.picked.ms,
    after: shownBefore(earlier),
    misnamed: outcome.misnamedId,
    wrote: written?.outcome,
    unwritten: written?.why,
    reply: quoted?.outcome,
    check: quoted?.check,
  };
}

function unansweredSummary(outcome: Extract<Outcome, { kind: "unanswered" }>): Summary {
  const { uncoveredId, saidToOwner, picked, neurons, earlier, lang } = outcome;
  return {
    ask: NONE,
    lang,
    neurons: rounded(neurons),
    pickMs: picked.ms,
    after: shownBefore(earlier),
    uncovered: uncoveredId,
    toOwner: saidToOwner?.outcome,
    unaddressed: saidToOwner?.why,
    cut: picked.ranOutOfRoom,
  };
}

// Null for an outcome that leaves no line: nothing was asked of anything.
function summaryOf(outcome: Outcome): Summary | null {
  switch (outcome.kind) {
    case "rejected":
    case "off":
    case "busy":
      return null;
    // The reply to these is a 200 like any other, so the log is the only
    // place a visitor at a limit, or a guard that's down, can be seen.
    case "refused":
      return { ask: "refused", why: outcome.why };
    case "flagged":
      return { ask: "blocked", neurons: rounded(outcome.neurons), pickMs: outcome.picked.ms };
    case "answered":
      return answeredSummary(outcome);
    case "unanswered":
      return unansweredSummary(outcome);
    case "timedOut":
      return { ask: "error", error: "timeout", neurons: rounded(outcome.neurons), pickMs: outcome.picked.ms };
    case "failed":
      return { ask: "error", error: errorCode(outcome.error), neurons: rounded(outcome.neurons) };
  }
}

function answeredDetail(outcome: Extract<Outcome, { kind: "answered" }>): Detail {
  const { question, picked, reply, lineNumbers } = outcome;
  const unsourced = reply.written?.unsourced ?? [];
  return {
    question,
    thought: picked.thought,
    chose: reply.quoted ? JSON.stringify(lineNumbers) : undefined,
    unsaid: unsourced.length ? unsourced.join(" ") : undefined,
    said: reply.text,
  };
}

const unansweredDetail = ({ question, picked, saidToOwner }: Extract<Outcome, { kind: "unanswered" }>): Detail => ({
  question,
  thought: picked.thought,
  rewrote: saidToOwner?.rewrite,
});

function detailOf(outcome: Outcome): Detail {
  switch (outcome.kind) {
    case "rejected":
    case "off":
    case "busy":
      return {};
    case "refused":
    case "timedOut":
    case "failed":
      return { question: outcome.question };
    case "flagged":
      return { question: outcome.question, thought: outcome.picked.thought };
    case "answered":
      return answeredDetail(outcome);
    case "unanswered":
      return unansweredDetail(outcome);
  }
}

/** The line the outcome leaves in the log, if it leaves one. What may
    repeat the question is in it only when `logsQuestions`. */
export function lineFor(outcome: Outcome, logsQuestions: boolean): LogLine | null {
  const summary = summaryOf(outcome);
  if (summary === null) return null;
  return logsQuestions ? { ...summary, ...detailOf(outcome) } : summary;
}
