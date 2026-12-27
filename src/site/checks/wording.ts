/* The checks of one language's wording: the words a part of the site
   can't do without, and where the page fills something into them. */

import { answerBlocksIn, picturesIn } from "../../config/blocks.ts";
import { isEnglish } from "../../config/english-strings.ts";
import { MAY_BE_EMPTY, PAGE_STRING_NAMES, PART_STRINGS, REQUIRED_SCRIPT_STRING_NAMES } from "../../config/strings.ts";
import type { Writing } from "../../config/writing.ts";
import { formForQuestions } from "../site.ts";
import { checkHistoryPlaceholders } from "./history.ts";
import { isFilledIn, type LanguageCheck } from "./reporting.ts";

/** English is the one language with wording of its own to fall back on
    (src/config/english-strings.ts), so any other states every string a
    page says. The page would say the English one otherwise. One that may
    say nothing (the credit) may be left out too. */
const checkEveryStringIsStated: LanguageCheck = ({ site, code, problemUnless }) => {
  if (isEnglish(code)) return;
  const stated = site.config.languages[code]?.strings ?? {};
  const mayBeEmpty: readonly string[] = MAY_BE_EMPTY;
  for (const name of [...PAGE_STRING_NAMES, ...REQUIRED_SCRIPT_STRING_NAMES]) {
    problemUnless(
      isFilledIn(stated[name]) || mayBeEmpty.includes(name),
      `strings.${name} is missing: only a page in English has wording to fall back on`,
    );
  }
};

/** Where the page puts the visitor's question into the email that
    "Something else" drafts. */
const QUESTION_PLACEHOLDER = "{question}";

/** Where the page puts the file's name into a thread's "Read …" line. */
const FILE_PLACEHOLDER = "{file}";

/** Where the console's note says what to type to play the hidden game. */
const LAUNCH_PLACEHOLDER = "{launch}";

/** Without its placeholder the email would be sent without the question,
    and the file's name would run on from the last word of "Read …". */
const checkPlaceholders: LanguageCheck = ({ language, problemUnless }) => {
  problemUnless(
    language.asked.email.includes(QUESTION_PLACEHOLDER),
    `asked.email should have ${QUESTION_PLACEHOLDER} in it, where the question goes`,
  );
  problemUnless(
    language.strings.status.includes(FILE_PLACEHOLDER),
    `strings.status should have ${FILE_PLACEHOLDER} in it, where the file goes ("Read ${FILE_PLACEHOLDER}")`,
  );
};

/** Without it the note would say there's a game, and never how to start it. */
const checkArcadeNote: LanguageCheck = ({ site, language, problemUnless }) => {
  const { arcadeNote } = language.strings;
  if (!site.config.arcade || !arcadeNote) return;
  problemUnless(
    arcadeNote.includes(LAUNCH_PLACEHOLDER),
    `strings.arcadeNote should have ${LAUNCH_PLACEHOLDER} in it, where what to type goes`,
  );
};

const checkLanguageRow: LanguageCheck = ({ site, language, problemUnless }) => {
  const isOnlyLanguage = site.codes.length <= 1;
  if (isOnlyLanguage) return;
  problemUnless(
    isFilledIn(language.account.language),
    "account.language is missing: the account menu's row that opens the other language",
  );
};

/** With a LinkedIn profile, "Something else" also offers a message to send
    there. */
const checkLinkedInWording: LanguageCheck = ({ site, language, problemUnless }) => {
  if (!site.config.links.linkedin) return;
  problemUnless(isFilledIn(language.asked.linkedin), "asked.linkedin is missing (links.linkedin needs it)");
  problemUnless(isFilledIn(language.asked.message), "asked.message is missing (links.linkedin needs it)");
};

/** A part only some sites have, as the check of its wording sees it. */
type OptionalPart = {
  /** Whether this site has the part, in this language. */
  isOnTheSite: boolean;
  /** What a problem calls it: "strings.viewerOpen is missing (viewer needs it)". */
  nameInProblem: string;
};

/** A card counts a Zenn or DEV post's likes in the page's own word. */
function likesPart(writing: Writing | undefined): OptionalPart {
  const place = (["zenn", "dev"] as const).find((name) => writing?.[name]);
  return { isOnTheSite: place !== undefined, nameInProblem: `writing.${place ?? "zenn"}` };
}

/** The wording for a part only some sites have is optional in the config's
    type, so only this check can say that a site with the part left it out. */
const checkPartWording: LanguageCheck = ({ site, language, problemUnless }) => {
  const parts = {
    // A viewer that shows the Writing tab's posts needs its two buttons too.
    viewer: {
      isOnTheSite: Boolean(site.config.viewer ?? site.config.writing?.viewer),
      nameInProblem: site.config.viewer ? "viewer" : "writing.viewer",
    },
    // Only the picture's own file says whether it's one a visitor plays, so
    // any picture that moves asks for the words.
    movingPictures: {
      isOnTheSite: answerBlocksIn(language).some((block) => picturesIn(block).some((picture) => picture.still)),
      nameInProblem: "a picture with a still",
    },
    arcade: { isOnTheSite: Boolean(site.config.arcade), nameInProblem: "arcade" },
    contactForm: { isOnTheSite: Boolean(site.config.contactForm), nameInProblem: "contactForm" },
    askForm: { isOnTheSite: formForQuestions(site.config) !== undefined, nameInProblem: "ask with contactForm" },
    writing: { isOnTheSite: Boolean(site.config.writing), nameInProblem: "writing" },
    emptyWriting: {
      isOnTheSite: Boolean(site.config.writing?.showWhenEmpty),
      nameInProblem: "writing.showWhenEmpty",
    },
    writingLikes: likesPart(site.config.writing),
    writingTranslation: { isOnTheSite: Boolean(site.config.writing?.translate), nameInProblem: "writing.translate" },
    activity: { isOnTheSite: Boolean(site.config.activity), nameInProblem: "activity" },
    githubHistory: { isOnTheSite: Boolean(site.config.githubHistory), nameInProblem: "githubHistory" },
    githubRepos: { isOnTheSite: Boolean(site.config.githubHistory?.repos), nameInProblem: "githubHistory.repos" },
  } satisfies Record<keyof typeof PART_STRINGS, OptionalPart>;
  for (const partName of Object.keys(PART_STRINGS) as Array<keyof typeof PART_STRINGS>) {
    const part = parts[partName];
    if (!part.isOnTheSite) continue;
    for (const key of PART_STRINGS[partName]) {
      problemUnless(isFilledIn(language.strings[key]), `strings.${key} is missing (${part.nameInProblem} needs it)`);
    }
  }
};

/** In the order their problems are listed. */
export const WORDING_CHECKS: LanguageCheck[] = [
  checkEveryStringIsStated,
  checkPlaceholders,
  checkArcadeNote,
  checkLanguageRow,
  checkLinkedInWording,
  checkPartWording,
  checkHistoryPlaceholders,
];
