/* The answer the picker meant, when the id it gave is another's. A small
   model can find the right lines and name the wrong answer: asked "Can Alex
   do backend?", it thought "acme.3 says Alex builds the services, each with
   its own database", words that are skills.3's and nowhere in acme.3, and
   the visitor was shown acme.3. Its thinking is written before its pick, so
   when the thinking repeats a run of an answer's words, that answer is the
   one it read. */
import type { AskAnswer } from "../../contracts/ask.ts";
import { MAX_QUOTED_LINES, numbered, ownLines, type Line } from "./lines.ts";

/** The fewest words, one after the other, that the thinking has to share
    with a line to count as repeating it. Fewer are shared by chance: "at
    the company's", "in April 2026". */
export const MIN_REPEATED_WORDS = 6;

// Letters and digits, whatever is between them: "platform’s" and
// "platform's" are the same two.
const wordsOf = (text: string): string[] =>
  text
    .normalize("NFKC")
    .toLowerCase()
    .match(/[\p{L}\p{N}]+/gu) ?? [];

/** The most words `one` and `other` have in a row, the same in both. */
export function longestSharedRun(one: readonly string[], other: readonly string[]): number {
  let longest = 0;
  // endingAt[j]: the run that ends at the word before one's current word
  // and at other's word j.
  let endingAt: number[] = [];
  for (const word of one) {
    endingAt = other.map((otherWord, j) => (otherWord === word ? (endingAt[j - 1] ?? 0) + 1 : 0));
    longest = Math.max(longest, ...endingAt);
  }
  return longest;
}

/** A line the thinking repeats, and how many of its words in a row. */
type Repeated = { line: Line; words: number };

// The lines of `answer` the thinking repeats: never a label, which more
// than one answer may have.
function repeatedIn(answer: AskAnswer, thinking: readonly string[]): Repeated[] {
  return ownLines(numbered(answer.text))
    .map((line) => ({ line, words: longestSharedRun(wordsOf(line.text), thinking) }))
    .filter(({ words }) => words >= MIN_REPEATED_WORDS);
}

// The numbers of the lines repeated most, in the answer's order: none for
// a line that has no number.
const numbersOf = (repeated: Repeated[]): number[] =>
  repeated
    .toSorted((a, b) => b.words - a.words)
    .slice(0, MAX_QUOTED_LINES)
    .flatMap(({ line }) => (line.n === undefined ? [] : [line.n]))
    .toSorted((a, b) => a - b);

/** Another answer than the one picked, and the lines of it to reply from. */
export type Meant = { answer: AskAnswer; lineNumbers: number[] };

/** The one answer of `offered` whose lines the picker's thinking repeats,
    when it repeats none of `picked`'s. Undefined when the thinking repeats
    nothing, repeats what it picked, or repeats lines of two other answers:
    the pick stands. */
export function answerMeant(
  thought: string | undefined,
  picked: AskAnswer,
  offered: readonly AskAnswer[],
): Meant | undefined {
  const thinking = wordsOf(thought ?? "");
  if (thinking.length < MIN_REPEATED_WORDS || repeatedIn(picked, thinking).length) return undefined;
  const others = offered
    .filter((answer) => answer.id !== picked.id)
    .map((answer) => ({ answer, repeated: repeatedIn(answer, thinking) }))
    .filter(({ repeated }) => repeated.length);
  const [only, ...more] = others;
  if (!only || more.length) return undefined;
  return { answer: only.answer, lineNumbers: numbersOf(only.repeated) };
}
