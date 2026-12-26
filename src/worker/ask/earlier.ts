/* What a follow-up is asked after: the turns before it in its chat or tab
   that the visitor was shown an answer for, with each answer read from the
   site's own answers. The models read an earlier answer in the site's
   words, never in a reply the page was sent. */
import type { AskAnswer } from "../../contracts/ask.ts";
import type { Choices } from "./answers.ts";
import type { CheckedTurn } from "./request.ts";

/** An earlier turn: what was asked, which is the visitor's words, and the
    answer they were shown for it. */
export type EarlierTurn = { question: string; answer: AskAnswer };

/** Each turn the visitor was shown an answer for, with that answer from
    `choices`. A turn with none is left out, whether it got "Something
    else" or has an id the site has no answer for (in the page's language):
    it left the visitor nothing to read, so nothing in the question after it
    points back at it, and a picker told of it all the same was drawn off
    what was asked ("Can Alex do backend?" after "Does Alex know Spanish?"
    was answered from another tab's work, and answered rightly alone). A
    question after only such turns is asked as one that came alone. */
export const earlierTurns = (turns: readonly CheckedTurn[], choices: Choices): EarlierTurn[] =>
  turns.flatMap(({ question, id }) => {
    const answer = choices.answers.find((offered) => offered.id === id);
    return answer ? [{ question, answer }] : [];
  });

/** The earlier questions, oldest first. */
export const earlierQuestions = (earlier: readonly EarlierTurn[]): string[] => earlier.map(({ question }) => question);
