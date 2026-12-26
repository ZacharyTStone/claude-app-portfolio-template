/* Workers AI is called here and nowhere else, and its replies are read here
   and nowhere else: the shapes they come in are Cloudflare's to change. */
import { isString } from "../../contracts/guards.ts";
import { arrayOrEmpty, get } from "../lib/shape.ts";
import { withinTime } from "../lib/time.ts";
import { estimateJsonTokens, type Tokens } from "./cost.ts";
import { reasoningOptionsOf } from "./known-models.ts";

/** A call counted by its size: what the model read (`prompt`) and what
    came back. One the clock cut off is paid for all the same, and counted
    as if it wrote all it may (`maxOutputTokens`). */
type CountedBySize = { prompt: unknown; maxOutputTokens: number };

export type ModelCall = {
  /** All the model is sent: its messages, any tools, and its options. */
  input: Record<string, unknown>;
  /** How long its reply is waited for, in milliseconds. Left out, as long
      as it takes. */
  timeoutMs?: number;
  /** What the call is counted as using when its reply doesn't say. */
  tokensIfUnreported: Tokens | CountedBySize;
};

/** A model's reply (undefined when the clock cut the call off) and the
    tokens the call is counted as using. */
export type Called = { modelReply: unknown; tokens: Tokens };

/** Rejects when Workers AI can't run the model. */
export async function callModel(ai: Ai, model: string, call: ModelCall): Promise<Called> {
  const { input, timeoutMs, tokensIfUnreported } = call;
  const running = ai.run(model, input);
  const modelReply: unknown = timeoutMs === undefined ? await running : await withinTime(running, timeoutMs);
  const wasCutOff = timeoutMs !== undefined && modelReply === undefined;
  return { modelReply, tokens: tokensUsed(modelReply) ?? tokensAssumed(tokensIfUnreported, modelReply, wasCutOff) };
}

function tokensAssumed(assumed: Tokens | CountedBySize, modelReply: unknown, wasCutOff: boolean): Tokens {
  if (!("prompt" in assumed)) return assumed;
  return {
    input: estimateJsonTokens(assumed.prompt),
    output: wasCutOff ? assumed.maxOutputTokens : estimateJsonTokens(modelReply),
  };
}

/** A call with a time limit. */
type TimedCall = ModelCall & { timeoutMs: number };

/** A call, made once more beside itself if its reply hasn't come after
    `againAfterMs`: the reply that comes first is the one read, whichever
    call it's from, and both end when the first's time is up. One slow call
    says little about the next, so the second often answers when the first
    won't in time. Both are paid for: the one not waited for is counted as
    having written all it may. Rejects when Workers AI couldn't run either;
    with one that failed, the other is all there is. */
export async function callModelAgainIfSlow(
  ai: Ai,
  model: string,
  call: TimedCall,
  againAfterMs: number,
): Promise<Called> {
  const first = callModel(ai, model, call);
  const inGoodTime = await withinTime(first, againAfterMs);
  if (inGoodTime !== undefined) return inGoodTime;
  const second = callModel(ai, model, { ...call, timeoutMs: call.timeoutMs - againAfterMs });
  const both = [settled(first), settled(second)];
  const sooner = await Promise.race(both);
  if ("called" in sooner && sooner.called.modelReply !== undefined) {
    const stillRunning = tokensAssumed(call.tokensIfUnreported, undefined, true);
    return { modelReply: sooner.called.modelReply, tokens: together([sooner.called.tokens, stillRunning]) };
  }
  return theOneThatReplied(await Promise.all(both));
}

/** A call that's over: with what came of it, or why it couldn't be run. */
type Settled = { called: Called } | { error: unknown };

const settled = (calling: Promise<Called>): Promise<Settled> =>
  calling.then(
    (called) => ({ called }),
    (error: unknown) => ({ error }),
  );

const together = (used: Tokens[]): Tokens => ({
  input: used.reduce((sum, tokens) => sum + tokens.input, 0),
  output: used.reduce((sum, tokens) => sum + tokens.output, 0),
});

// Of two calls that are both over: the reply of the one that has one, or
// none, counted as what the calls that ran used. With neither run, it
// rejects as the first did.
function theOneThatReplied(over: Settled[]): Called {
  const ran = over.flatMap((call) => ("called" in call ? [call.called] : []));
  if (!ran.length) throw over.flatMap((call) => ("error" in call ? [call.error] : []))[0];
  const replied = ran.find((called) => called.modelReply !== undefined);
  return { modelReply: replied?.modelReply, tokens: together(ran.map((called) => called.tokens)) };
}

const isTokenCount = (value: unknown): value is number =>
  typeof value === "number" && Number.isFinite(value) && value >= 0;

/** The tokens a reply says its call used, by either pair of names Workers
    AI gives them; undefined if it doesn't say. */
export function tokensUsed(modelReply: unknown): Tokens | undefined {
  const usage = get(modelReply, "usage");
  const input = get(usage, "prompt_tokens") ?? get(usage, "input_tokens");
  const output = get(usage, "completion_tokens") ?? get(usage, "output_tokens");
  return isTokenCount(input) && isTokenCount(output) ? { input, output } : undefined;
}

export type Message = { role: "system" | "user" | "assistant"; content: string };

/** What a call for a line of text is sent, besides the model's own options. */
export type Prompt = { messages: Message[]; temperature: 0 };

export type TextLimits = {
  /** The most the model may write, in tokens. */
  maxTokens: number;
  /** How long its reply is waited for, in milliseconds. */
  timeoutMs: number;
};

/** The model a reply, or a question said to the owner, is written with, and
    how long it may take, every try together, in milliseconds. */
export type Writer = { ai: Ai; model: string; timeoutMs: number };

/** One call for a line of text. Rejects when Workers AI can't run the
    model. */
export const callForText = (ai: Ai, model: string, prompt: Prompt, limits: TextLimits): Promise<Called> =>
  callModel(ai, model, {
    input: { ...prompt, ...reasoningOptionsOf(model), max_completion_tokens: limits.maxTokens },
    timeoutMs: limits.timeoutMs,
    tokensIfUnreported: { prompt, maxOutputTokens: limits.maxTokens },
  });

/** What a reply says, as the model wrote it, in either shape Workers AI
    gives it; undefined when it says nothing in text. */
export function rawTextIn(modelReply: unknown): string | undefined {
  const text = get(modelReply, "choices", 0, "message", "content") ?? get(modelReply, "response");
  return isString(text) ? text : undefined;
}

// The reasoning some models write before their reply:
// "<think>The lines list Svelte.</think>".
const REASONING = /<think>[\s\S]*?<\/think>/g;

/** That text on one line, without the reasoning some models write first.
    "" when there's none. */
export const textIn = (modelReply: unknown): string =>
  (rawTextIn(modelReply) ?? "").replace(REASONING, " ").replace(/\s+/g, " ").trim();

/** Whether the model stopped because it had written all it may, with more
    to say: what it wrote is cut off. */
export const ranOutOfRoom = (modelReply: unknown): boolean =>
  get(modelReply, "choices", 0, "finish_reason") === "length";

/** The arguments of each tool call in a reply, in either shape Workers AI
    returns: `choices[0].message.tool_calls`, each with its arguments under
    `function`; or `tool_calls` at the top, with them on the call itself. */
export function toolCallArguments(modelReply: unknown): unknown[] {
  const message = get(modelReply, "choices", 0, "message");
  const toolCalls = arrayOrEmpty(get(message, "tool_calls") ?? get(modelReply, "tool_calls"));
  return toolCalls.map((toolCall) => parsed(get(toolCall, "function", "arguments") ?? get(toolCall, "arguments")));
}

// Arguments come as an object, or as JSON text of one.
function parsed(sentArguments: unknown): unknown {
  if (!isString(sentArguments)) return sentArguments;
  try {
    return JSON.parse(sentArguments);
  } catch {
    return null;
  }
}

/** Whether Llama Guard's reply calls what it read unsafe. Its verdict comes
    as text ("safe", "unsafe\nS10") or as { safe, categories }; a reply with
    no verdict (it was too slow to give one) isn't "unsafe". */
export function isUnsafeVerdict(modelReply: unknown): boolean {
  const verdict = get(modelReply, "response");
  if (typeof verdict === "string") return verdict.trim().toLowerCase().startsWith("unsafe");
  return get(verdict, "safe") === false;
}
