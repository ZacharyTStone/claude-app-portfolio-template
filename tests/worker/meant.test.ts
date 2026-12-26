/* The answer the picker meant (meant.ts): when its thinking repeats the
   lines of another answer than the one whose id it gave, that answer is
   shown, from those lines. A pick whose thinking repeats nothing, or
   repeats what it picked, stands. */
import assert from "node:assert/strict";
import { test } from "node:test";
import type { AskAnswer } from "../../src/contracts/ask.ts";
import { numbered } from "../../src/worker/ask/lines.ts";
import { MIN_REPEATED_WORDS, answerMeant, longestSharedRun } from "../../src/worker/ask/meant.ts";
import { EN } from "./support/answers.ts";
import { models, toolCall, wrote } from "./support/models.ts";
import { UNWRITTEN, lines, stubs } from "./support/worker.ts";

const answer = (id: string): AskAnswer => {
  const found = EN.find((offered) => offered.id === id);
  assert.ok(found, `the Worker tests' site has ${id}`);
  return found;
};

const ACME = answer("acme.1");
const ABOUT = answer("about.1");
const BASED = answer("about.2");

/** A numbered line of Acme's answer, and its number. */
function acmeLine(n: number): string {
  const line = numbered(ACME.text).find((numberedLine) => numberedLine.n === n);
  assert.ok(line, `Acme's answer has a line ${n}`);
  return line.text;
}

const MOVED = acmeLine(2);

/** The picker's thinking when it reads `line` and says `id` has it. */
const thinkingOf = (id: string, line: string) => `The visitor wants to know what Alex did, and ${id} says ${line}`;

const words = (text: string) => text.split(" ");

test("the longest run of words two texts share is counted in words, wherever it is in each", () => {
  assert.equal(longestSharedRun(words("a b c d e"), words("x b c d y")), 3);
  assert.equal(longestSharedRun(words("a b c"), words("c b a")), 1);
  assert.equal(longestSharedRun(words("a b a b c"), words("a b c")), 3);
  assert.equal(longestSharedRun(words("a b c"), words("x y z")), 0);
  assert.equal(longestSharedRun([], words("a b")), 0);
});

test("thinking that repeats a line of another answer than the one picked means that answer, and that line", () => {
  assert.deepEqual(answerMeant(thinkingOf("about.1", MOVED), ABOUT, EN), { answer: ACME, lineNumbers: [2] });
});

test("the words are compared whatever their capitals and the marks between them", () => {
  const retyped = MOVED.toUpperCase().replaceAll("-", " ").replaceAll(",", "");
  assert.notEqual(retyped, MOVED);
  assert.deepEqual(answerMeant(thinkingOf("about.1", retyped), ABOUT, EN), { answer: ACME, lineNumbers: [2] });
});

test("thinking that repeats the picked answer's own line leaves the pick as it is", () => {
  assert.equal(answerMeant(thinkingOf("acme.1", MOVED), ACME, EN), undefined);
});

test("thinking that puts it in its own words, or is none, leaves the pick as it is", () => {
  assert.equal(answerMeant("They ask what Alex did at work, and about.1 says it.", ABOUT, EN), undefined);
  assert.equal(answerMeant(undefined, ABOUT, EN), undefined);
  assert.equal(answerMeant("", ABOUT, EN), undefined);
});

test(`fewer than ${MIN_REPEATED_WORDS} words in a row is no repeat: that many are shared by chance`, () => {
  const few = words(MOVED)
    .slice(0, MIN_REPEATED_WORDS - 1)
    .join(" ");
  const enough = words(MOVED).slice(0, MIN_REPEATED_WORDS).join(" ");
  assert.equal(answerMeant(`about.1 says ${few} and so on.`, ABOUT, EN), undefined);
  assert.deepEqual(answerMeant(`about.1 says ${enough} and so on.`, ABOUT, EN), { answer: ACME, lineNumbers: [2] });
});

test("thinking that repeats lines of two other answers means neither", () => {
  const both = `${thinkingOf("about.1", MOVED)} ${BASED.text}`;
  assert.equal(answerMeant(both, ABOUT, EN), undefined);
});

test("two lines of the one answer are both meant, in the answer's order", () => {
  const twoLines = `about.1 says ${MOVED} It also says ${acmeLine(1)}`;
  assert.ok(words(acmeLine(1)).length >= MIN_REPEATED_WORDS);
  assert.deepEqual(answerMeant(twoLines, ABOUT, EN), { answer: ACME, lineNumbers: [1, 2] });
});

test("an answer that says one thing has no numbers: it's meant with none, and the reply is made from all of it", () => {
  assert.deepEqual(answerMeant(thinkingOf("about.1", BASED.text), ABOUT, EN), { answer: BASED, lineNumbers: [] });
});

test("only an answer that was offered can be meant", () => {
  const offered = EN.filter(({ id }) => id !== ACME.id);
  assert.equal(answerMeant(thinkingOf("about.1", MOVED), ABOUT, offered), undefined);
});

const LOG_QUESTIONS = { ASK_LOG_QUESTIONS: "true" };
const QUESTION = "What has Alex made faster?";

test("the visitor is shown the answer whose line the picker's thinking repeats, not the one it named, and the log says which it named", async () => {
  const thinking = thinkingOf("about.1", MOVED);
  const { askJson, logged, writeCalls } = stubs({
    run: models(toolCall("about.1", [1], thinking)),
    writes: [wrote("Alex cut the time to first load by 40%.")],
    vars: LOG_QUESTIONS,
  });
  assert.deepEqual(await askJson(QUESTION), {
    id: "acme.1",
    reply: "Alex cut the time to first load by 40%.",
    cited: [MOVED],
  });
  assert.ok(writeCalls[0]?.input.messages[0]?.content.includes(MOVED), "the reply is written from the line repeated");
  assert.deepEqual(lines(logged), [
    JSON.stringify({
      ask: "acme.1",
      misnamed: "about.1",
      wrote: "sent",
      reply: "sent",
      question: QUESTION,
      thought: thinking,
      chose: "[2]",
      said: "Alex cut the time to first load by 40%.",
    }),
  ]);
});

test("a pick whose thinking repeats its own answer is shown as before, with the picker's numbers", async () => {
  const thinking = thinkingOf("acme.1", MOVED);
  const { askJson, logged } = stubs({ run: models(toolCall("acme.1", [1], thinking)), vars: LOG_QUESTIONS });
  assert.deepEqual(await askJson(QUESTION), { id: "acme.1", reply: acmeLine(1) });
  assert.deepEqual(lines(logged), [
    JSON.stringify({
      ask: "acme.1",
      ...UNWRITTEN,
      reply: "sent",
      question: QUESTION,
      thought: thinking,
      chose: "[1]",
      said: acmeLine(1),
    }),
  ]);
});

test("an answer that doesn't name what the question names isn't meant: the pick that does stands", async () => {
  // Only Acme's answer names Acme, so it alone is offered.
  const thinking = thinkingOf("acme.1", BASED.text);
  const { askJson, logged } = stubs({ run: models(toolCall("acme.1", [1], thinking)) });
  assert.deepEqual(await askJson("Where is Acme?"), { id: "acme.1", reply: acmeLine(1) });
  assert.equal(logged[0]?.misnamed, undefined);
});
