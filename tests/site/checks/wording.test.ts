/* The checks of one language's wording (src/site/checks/wording.ts): each
   problem's wording, and what's allowed. */
import assert from "node:assert/strict";
import { test } from "node:test";
import {
  ACTIVITY_STRING_NAMES,
  ASK_FORM_STRING_NAMES,
  CONTACT_FORM_STRING_NAMES,
  HISTORY_REPO_STRING_NAMES,
  HISTORY_STRING_NAMES,
  MAY_BE_EMPTY,
  PAGE_STRING_NAMES,
  PART_STRINGS,
  REQUIRED_SCRIPT_STRING_NAMES,
  WRITING_STRING_NAMES,
  type Strings,
} from "../../../src/config/strings.ts";
import { languageOf, sampleConfig, sampleInEnglishOnly, statedStrings } from "../sample.ts";
import {
  inBothLanguages,
  inEveryLanguage,
  inFrench,
  problemsAfter,
  problemsIn,
  testEachProblem,
  workAnswer,
  type Change,
} from "./problems.ts";

const ONLY_ENGLISH_HAS_ITS_OWN = "only a page in English has wording to fall back on";
const mayBeEmpty: readonly string[] = MAY_BE_EMPTY;

testEachProblem([
  {
    wrong: "the email's wording without {question}",
    change: (_, english) => (english.asked.email = "Hello"),
    problems: ["en: asked.email should have {question} in it, where the question goes"],
  },
  {
    wrong: `the "Read …" line's wording without {file}`,
    change: (_, english) => (statedStrings(english).status = "Read"),
    problems: [`en: strings.status should have {file} in it, where the file goes ("Read {file}")`],
  },
  {
    wrong: "the hidden game's note in the console without {launch}",
    change: (_, english) => (statedStrings(english).arcadeNote = "Type something."),
    problems: ["en: strings.arcadeNote should have {launch} in it, where what to type goes"],
  },
  {
    wrong: "a site in two languages without the account menu's language row",
    change: inEveryLanguage((language) => delete language.account.language),
    problems: inBothLanguages("account.language is missing: the account menu's row that opens the other language"),
  },
  {
    wrong: "a LinkedIn profile without the label of its link",
    change: (_, english) => delete english.asked.linkedin,
    problems: ["en: asked.linkedin is missing (links.linkedin needs it)"],
  },
  {
    wrong: "a LinkedIn profile without the message to send there",
    change: (_, english) => delete english.asked.message,
    problems: ["en: asked.message is missing (links.linkedin needs it)"],
  },
  {
    wrong: "a viewer without the words for its buttons, which only English has of its own",
    change: inEveryLanguage((language) => {
      delete statedStrings(language).viewerOpen;
      delete statedStrings(language).viewerClose;
    }),
    problems: [
      "fr: strings.viewerOpen is missing (viewer needs it)",
      "fr: strings.viewerClose is missing (viewer needs it)",
    ],
  },
  {
    wrong: "a viewer that shows the Writing tab's posts and no other link, without the words for its buttons",
    change: (sample) => {
      delete sample.viewer;
      for (const language of Object.values(sample.languages)) {
        delete statedStrings(language).viewerOpen;
        delete statedStrings(language).viewerClose;
      }
    },
    problems: [
      "fr: strings.viewerOpen is missing (writing.viewer needs it)",
      "fr: strings.viewerClose is missing (writing.viewer needs it)",
    ],
  },
  {
    wrong: "a string left out of a language other than English",
    change: inFrench((french) => delete statedStrings(french).skip),
    problems: [`fr: strings.skip is missing: ${ONLY_ENGLISH_HAS_ITS_OWN}`],
  },
  {
    wrong: "a string that's empty in a language other than English",
    change: inFrench((french) => (statedStrings(french).share = "")),
    problems: [`fr: strings.share is missing: ${ONLY_ENGLISH_HAS_ITS_OWN}`],
  },
  {
    wrong: "a contact form without the words for its labels, its button and its notes, which only English has",
    change: inEveryLanguage((language) => {
      for (const name of CONTACT_FORM_STRING_NAMES) delete statedStrings(language)[name];
    }),
    problems: CONTACT_FORM_STRING_NAMES.map((name) => `fr: strings.${name} is missing (contactForm needs it)`),
  },
  {
    wrong:
      "Ask and the contact form without the words for the link from one to the other, in a language other than English",
    change: inFrench((french) => delete statedStrings(french).askForm),
    problems: ["fr: strings.askForm is missing (ask with contactForm needs it)"],
  },
  {
    wrong:
      "a language other than English with no strings at all, on a site with a viewer, a picture that moves, the hidden game, the contact form, a Writing tab with posts on Zenn and links to their translations, activity in the panel and a GitHub history",
    change: inFrench((french) => delete french.strings),
    problems: [
      ...[...PAGE_STRING_NAMES, ...REQUIRED_SCRIPT_STRING_NAMES]
        .filter((name) => !mayBeEmpty.includes(name))
        .map((name) => `fr: strings.${name} is missing: ${ONLY_ENGLISH_HAS_ITS_OWN}`),
      "fr: strings.viewerOpen is missing (viewer needs it)",
      "fr: strings.viewerClose is missing (viewer needs it)",
      "fr: strings.play is missing (a picture with a still needs it)",
      "fr: strings.pause is missing (a picture with a still needs it)",
      ...PART_STRINGS.arcade.map((name) => `fr: strings.${name} is missing (arcade needs it)`),
      ...CONTACT_FORM_STRING_NAMES.map((name) => `fr: strings.${name} is missing (contactForm needs it)`),
      ...ASK_FORM_STRING_NAMES.map((name) => `fr: strings.${name} is missing (ask with contactForm needs it)`),
      ...WRITING_STRING_NAMES.map((name) => `fr: strings.${name} is missing (writing needs it)`),
      "fr: strings.writingLikes is missing (writing.zenn needs it)",
      "fr: strings.writingTranslation is missing (writing.translate needs it)",
      ...ACTIVITY_STRING_NAMES.map((name) => `fr: strings.${name} is missing (activity needs it)`),
      ...HISTORY_STRING_NAMES.map((name) => `fr: strings.${name} is missing (githubHistory needs it)`),
      ...HISTORY_REPO_STRING_NAMES.map((name) => `fr: strings.${name} is missing (githubHistory.repos needs it)`),
    ],
  },
  {
    wrong: "links to posts' translations without their words, in a language other than English",
    change: inFrench((french) => delete statedStrings(french).writingTranslation),
    problems: ["fr: strings.writingTranslation is missing (writing.translate needs it)"],
  },
  {
    wrong: "a calendar with repos, without the key's words for them, in a language other than English",
    change: inFrench((french) => delete statedStrings(french).historyRepos),
    problems: ["fr: strings.historyRepos is missing (githubHistory.repos needs it)"],
  },
  {
    wrong: "the name of a year's repos without {year}",
    change: inFrench((french) => (statedStrings(french).historyReposIn = "Repos")),
    problems: ["fr: strings.historyReposIn should have {year} in it, where the page writes the number"],
  },
  {
    wrong: "a GitHub history without its calendar's title, in a language other than English",
    change: inFrench((french) => delete statedStrings(french).historyCalendar),
    problems: ["fr: strings.historyCalendar is missing (githubHistory needs it)"],
  },
  {
    wrong: "the calendar's title without {year}",
    change: inFrench((french) => (statedStrings(french).historyCalendar = "Every week")),
    problems: ["fr: strings.historyCalendar should have {year} in it, where the page writes the number"],
  },
  {
    wrong: "the note on private work without {n}",
    change: inEveryLanguage((language) => (statedStrings(language).historyPrivate = "Some are private.")),
    problems: inBothLanguages("strings.historyPrivate should have {n} in it, where the page writes the number"),
  },
  {
    wrong: "the panel's activity without its heading, in a language other than English",
    change: inFrench((french) => delete statedStrings(french).activityTitle),
    problems: ["fr: strings.activityTitle is missing (activity needs it)"],
  },
  {
    wrong: "a Writing tab without its question, in a language other than English",
    change: inFrench((french) => delete statedStrings(french).writingQuestion),
    problems: ["fr: strings.writingQuestion is missing (writing needs it)"],
  },
  {
    wrong: "a Writing tab there before the first post, without what it says then, in a language other than English",
    change: (sample) => {
      sample.writing = { qiita: "sam-sample", showWhenEmpty: true };
      delete statedStrings(languageOf(sample, "fr")).writingEmpty;
    },
    problems: ["fr: strings.writingEmpty is missing (writing.showWhenEmpty needs it)"],
  },
]);

test("a site with no viewer, whose posts open in a new tab, needs no words for a viewer's buttons", () => {
  const withoutAViewer = sampleConfig({ viewer: undefined, writing: { qiita: "sam-sample" } });
  delete statedStrings(languageOf(withoutAViewer, "fr")).viewerOpen;
  delete statedStrings(languageOf(withoutAViewer, "fr")).viewerClose;
  assert.deepEqual(problemsIn(withoutAViewer), []);
});

test("a Writing tab that comes with the first post needs no words for when there's none", () => {
  const withoutTheLine = sampleConfig();
  delete statedStrings(languageOf(withoutTheLine, "fr")).writingEmpty;
  assert.deepEqual(problemsIn(withoutTheLine), []);
});

for (const [stated, credit] of [
  ["left out", undefined],
  ["stated as empty", ""],
] as const) {
  test(`a credit ${stated}, in any language, is a page with no credit: the one string that may say nothing`, () => {
    const withNoCredit = sampleConfig();
    for (const language of Object.values(withNoCredit.languages)) language.strings = { ...language.strings, credit };
    assert.deepEqual(problemsIn(withNoCredit), []);
  });
}

test("a language in English needs no strings: it has English's own, for the viewer, a picture that moves and the Writing tab too", () => {
  assert.deepEqual(
    problemsAfter((_, english) => delete english.strings),
    [],
  );
});

test("a site in one language needs no language row", () => {
  const inEnglishOnly = sampleInEnglishOnly();
  delete inEnglishOnly.languages.en?.account.language;
  assert.deepEqual(problemsIn(inEnglishOnly), []);
});

test("a site without the contact form needs no words for it", () => {
  const withoutTheForm = sampleConfig({ contactForm: undefined });
  for (const language of Object.values(withoutTheForm.languages)) {
    for (const name of CONTACT_FORM_STRING_NAMES) delete statedStrings(language)[name];
  }
  assert.deepEqual(problemsIn(withoutTheForm), []);
});

for (const [without, change] of [
  ["Ask", { ask: undefined }],
  ["the contact form", { contactForm: undefined }],
] as const) {
  test(`a site without ${without} needs no words for the link from Ask's reply to the form`, () => {
    const withoutEither = sampleConfig(change);
    for (const name of ASK_FORM_STRING_NAMES) delete statedStrings(languageOf(withoutEither, "fr"))[name];
    assert.deepEqual(problemsIn(withoutEither), []);
  });
}

test("a site without a Writing tab needs no words for one", () => {
  const withoutWriting = sampleConfig({ writing: undefined });
  for (const name of WRITING_STRING_NAMES) delete statedStrings(languageOf(withoutWriting, "fr"))[name];
  assert.deepEqual(problemsIn(withoutWriting), []);
});

test("a site without activity in its panel needs no words for it", () => {
  const withoutActivity = sampleConfig({ activity: undefined });
  for (const name of ACTIVITY_STRING_NAMES) delete statedStrings(languageOf(withoutActivity, "fr"))[name];
  assert.deepEqual(problemsIn(withoutActivity), []);
});

test("a site without a GitHub history needs no words for it", () => {
  const withoutHistory = sampleConfig({ githubHistory: undefined });
  for (const language of Object.values(withoutHistory.languages)) {
    for (const thread of language.threads) {
      for (const message of thread.messages)
        message.a = message.a.filter((block) => !(typeof block === "object" && "github" in block));
    }
  }
  for (const name of HISTORY_STRING_NAMES) delete statedStrings(languageOf(withoutHistory, "fr"))[name];
  assert.deepEqual(problemsIn(withoutHistory), []);
});

test("a GitHub history whose calendar shows no repos needs no words for them", () => {
  const sample = sampleConfig();
  const withoutRepos = sampleConfig({
    githubHistory: { user: "sam-sample", marks: sample.githubHistory?.marks ?? [] },
  });
  for (const name of HISTORY_REPO_STRING_NAMES) delete statedStrings(languageOf(withoutRepos, "fr"))[name];
  assert.deepEqual(problemsIn(withoutRepos), []);
});

test("a site without a LinkedIn profile needs no words for one", () => {
  const withoutLinkedIn = sampleConfig({ links: { email: "sam@example.com" } });
  for (const language of Object.values(withoutLinkedIn.languages)) {
    delete language.asked.linkedin;
    delete language.asked.message;
  }
  assert.deepEqual(problemsIn(withoutLinkedIn), []);
});

/** A change that leaves a picture that moves in French alone, and gives every language `wording` for its button. */
const withAMovingPictureInFrenchOnly =
  (wording: Partial<Strings>): Change =>
  (sample) => {
    for (const language of Object.values(sample.languages)) {
      const answer = workAnswer(language);
      answer.splice(0, answer.length, ...answer.filter((block) => !(typeof block === "object" && "image" in block)));
      delete statedStrings(language).play;
      delete statedStrings(language).pause;
      Object.assign(statedStrings(language), wording);
    }
    workAnswer(languageOf(sample, "fr")).push({
      image: { src: "/favicon.svg", still: "/favicon.png", alt: "A picture that moves", width: 16, height: 16 },
    });
  };

test("a picture that moves is fine with the words for its button", () => {
  assert.deepEqual(problemsAfter(withAMovingPictureInFrenchOnly({ play: "Play", pause: "Pause" })), []);
});

test("a picture that moves needs the words for its button, in the language that has it and no other", () => {
  assert.deepEqual(problemsAfter(withAMovingPictureInFrenchOnly({})), [
    "fr: strings.play is missing (a picture with a still needs it)",
    "fr: strings.pause is missing (a picture with a still needs it)",
  ]);
});
