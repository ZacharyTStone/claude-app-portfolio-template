/* The checks of the site as a whole (src/site/checks/whole-site.ts): each
   problem's wording, and what's allowed. */
import assert from "node:assert/strict";
import { test } from "node:test";
import { HOSTS, type SiteConfig } from "../../../src/config/site-config.ts";
import { languageOf, sampleConfig } from "../sample.ts";
import { inFrench, problemsAfter, problemsIn, testEachProblem } from "./problems.ts";

/** How a problem says that French isn't made as English is: these words, then the first thing that differs. */
const frenchDiffers = (firstDifference: string): string[] => [
  `fr: its threads, questions and home prompts don't match en's (same ids, as many questions, same order): ${firstDifference}`,
];
const NOT_THE_SITES_ADDRESS = `url should be the site's address, like "https://example.com"`;

/** Something that would end the attribute it's written into, and start another. */
const BREAKS_OUT_OF_AN_ATTRIBUTE = `x" onclick="alert(1)`;

/** What the sample's viewer opens, and where it shows it. */
const VIEWER_LINK = "https://docs.example.com/d/notes/edit";

testEachProblem([
  {
    wrong: "one language has its threads in another order",
    change: inFrench((french) => french.threads.reverse()),
    problems: frenchDiffers(`the 1st thread is "work" (1 question) in fr and "about" (1 question) in en`),
  },
  {
    wrong: "one language's thread answers one more question",
    change: inFrench((french) => french.threads[1]?.messages.push({ q: "and?", a: ["More."] })),
    problems: frenchDiffers(`the 2nd thread is "work" (2 questions) in fr and "work" (1 question) in en`),
  },
  {
    wrong: "one language has a topic fewer",
    change: inFrench((french) => french.questions.topics.pop()),
    problems: frenchDiffers(`the 3rd topic is missing in fr and the personal answers in en`),
  },
  {
    wrong: "one language has a personal answer more",
    change: inFrench((french) => french.questions.personal.push({ id: "food", q: "food?", a: ["Bread."] })),
    problems: frenchDiffers(`the 2nd personal answer is "food" in fr and missing in en`),
  },
  {
    wrong: "one language has no questions to start with",
    change: inFrench((french) => (french.home.prompts = [])),
    problems: frenchDiffers(`the 1st home prompt is missing in fr and for "work.1" in en`),
  },
  {
    wrong: "one language's topic lists the personal answers where the other's offers threads",
    change: (sample) => {
      languageOf(sample, "en").questions.topics.push({
        label: "More",
        ask: "Which?",
        choices: [{ tab: "about" }, { tab: "work" }],
      });
      languageOf(sample, "fr").questions.topics.push({ label: "More", ask: "Which?", personal: true });
    },
    problems: frenchDiffers(`the 4th topic is the personal answers in fr and a choice of "about", "work" in en`),
  },
  {
    wrong: "a language's code is a path",
    change: (sample) => (sample.languages["../elsewhere"] = structuredClone(languageOf(sample, "fr"))),
    problems: [
      `"../elsewhere" should be a language code like "en" or "pt-BR" (it's also the name of its page's folder)`,
    ],
  },
  {
    wrong: "the time zone is a city's name",
    change: (sample) => (sample.timezone = "Tokyo"),
    problems: [`timezone should be a time zone, like "Asia/Tokyo" or "UTC"`],
  },
  {
    wrong: "hsts.preload without includeSubDomains",
    change: (sample) => (sample.hsts = { preload: true }),
    problems: ["hsts.preload needs hsts.includeSubDomains too (browsers only preload a whole domain)"],
  },
  {
    wrong: "nameLang is a language's name",
    change: (sample) => (sample.nameLang = "English"),
    problems: [`nameLang should be a language code like "en"`],
  },
  {
    wrong: "links.email has mailto: in it",
    change: (sample) => (sample.links.email = "mailto: sam@example.com"),
    problems: ["links.email should be an email address"],
  },
  {
    wrong: "links.github has no https://",
    change: (sample) => (sample.links.github = "github.com/example"),
    problems: [`links.github should be a web address, like "https://…"`],
  },
  {
    wrong: "links.linkedin has no https://",
    change: (sample) => (sample.links.linkedin = "linkedin.com/in/example"),
    problems: [`links.linkedin should be a web address, like "https://…"`],
  },
  {
    wrong: "themeColor would break out of its attribute",
    change: (sample) => (sample.themeColor = BREAKS_OUT_OF_AN_ATTRIBUTE),
    problems: [`themeColor should be a colour, like "#191919"`],
  },
  {
    wrong: "themeColor is left out, in a config no type checker has seen",
    change: (sample) => delete (sample as Partial<SiteConfig>).themeColor,
    problems: [`themeColor should be a colour, like "#191919"`],
  },
  {
    wrong: "the social card is on another site",
    change: (sample) => (sample.social.image = "https://example.com/og.png"),
    problems: [`social.image should be a path on this site, like "/assets/og.png"`],
  },
  {
    wrong: "the social card has no width",
    change: (sample) => (sample.social.width = 0),
    problems: ["social.width should be a whole number of pixels"],
  },
  {
    wrong: "the social card's height is a fraction",
    change: (sample) => (sample.social.height = 630.5),
    problems: ["social.height should be a whole number of pixels"],
  },
  {
    wrong: "the owner's portrait is a path from the page's own folder",
    change: (sample) => (sample.person = { image: "portrait.webp" }),
    problems: [`person.image should be a path on this site, like "/assets/portrait.webp"`],
  },
  {
    wrong: "the Qiita user is its profile's whole address",
    change: (sample) => (sample.writing = { qiita: "https://qiita.com/sam-sample" }),
    problems: [
      `writing.qiita should be a Qiita user id, as in your profile's address (qiita.com/alex-example is "alex-example")`,
    ],
  },
  {
    wrong: "the Qiita user is written with an @",
    change: (sample) => (sample.writing = { qiita: "@sam-sample" }),
    problems: [
      `writing.qiita should be a Qiita user id, as in your profile's address (qiita.com/alex-example is "alex-example")`,
    ],
  },
  {
    wrong: "the GitHub user is its profile's whole address",
    change: (sample) => (sample.activity = { github: "https://github.com/sam-sample" }),
    problems: [
      `activity.github should be a GitHub user name, as in your profile's address (github.com/alex-example is "alex-example")`,
    ],
  },
  {
    wrong: "the GitHub user is written with an @",
    change: (sample) => (sample.activity = { github: "@sam-sample" }),
    problems: [
      `activity.github should be a GitHub user name, as in your profile's address (github.com/alex-example is "alex-example")`,
    ],
  },
  {
    wrong: "the GitHub user name is longer than GitHub allows",
    change: (sample) => (sample.activity = { github: "s".repeat(40) }),
    problems: [
      `activity.github should be a GitHub user name, as in your profile's address (github.com/alex-example is "alex-example")`,
    ],
  },
  {
    wrong: "the GitLab user is its profile's whole address",
    change: (sample) => (sample.activity = { gitlab: "https://gitlab.com/sam-sample" }),
    problems: [
      `activity.gitlab should be a GitLab user name, as in your profile's address (gitlab.com/alex-example is "alex-example")`,
    ],
  },
  {
    wrong: "the GitLab user is written with an @",
    change: (sample) => (sample.activity = { gitlab: "@sam-sample" }),
    problems: [
      `activity.gitlab should be a GitLab user name, as in your profile's address (gitlab.com/alex-example is "alex-example")`,
    ],
  },
  {
    wrong: "the Codeberg user is its profile's whole address",
    change: (sample) => (sample.activity = { codeberg: "https://codeberg.org/sams" }),
    problems: [
      `activity.codeberg should be a Codeberg user name, as in your profile's address (codeberg.org/alex-example is "alex-example")`,
    ],
  },
  {
    wrong: "the Codeberg user name is longer than Codeberg allows",
    change: (sample) => (sample.activity = { codeberg: "s".repeat(41) }),
    problems: [
      `activity.codeberg should be a Codeberg user name, as in your profile's address (codeberg.org/alex-example is "alex-example")`,
    ],
  },
  {
    wrong: "activity names no place to read it from",
    change: (sample) => (sample.activity = {}),
    problems: [
      "activity names no place to read it from: give it one or more of github, gitlab and codeberg, each with your user name there, or remove it",
    ],
  },
  {
    wrong: "the globe's city has its latitude and longitude the wrong way round",
    change: (sample) => (sample.globe = { here: { latitude: 139.69, longitude: 35.69 } }),
    problems: [
      "globe.here should be a latitude from -90 to 90 and a longitude from -180 to 180, like { latitude: 35.69, longitude: 139.69 }",
    ],
  },
  {
    wrong: "where the globe's way starts is a place's name",
    change: (sample) => (sample.globe = { here: { latitude: 35.69, longitude: 139.69 }, from: "Chicago" as never }),
    problems: [
      "globe.from should be a latitude from -90 to 90 and a longitude from -180 to 180, like { latitude: 35.69, longitude: 139.69 }",
    ],
  },
  {
    wrong: "the history's GitHub user is its profile's whole address",
    change: (sample) => (sample.githubHistory = { user: "https://github.com/sam-sample" }),
    problems: [
      `githubHistory.user should be a GitHub user name, as in your profile's address (github.com/alex-example is "alex-example")`,
    ],
  },
  {
    wrong: "a mark on the history at a month written without its 0",
    change: (sample) =>
      (sample.githubHistory = { user: "sam-sample", marks: [{ at: "2022-4", label: "Rapptr Labs" }] }),
    problems: [`githubHistory.marks has "Rapptr Labs" at "2022-4", which should be a month, like "2022-04"`],
  },
  {
    wrong: "a mark on the history at a thirteenth month",
    change: (sample) => (sample.githubHistory = { user: "sam-sample", marks: [{ at: "2022-13", label: "Sellfire" }] }),
    problems: [`githubHistory.marks has "Sellfire" at "2022-13", which should be a month, like "2022-04"`],
  },
  {
    wrong: "a mark on the history without a label",
    change: (sample) => (sample.githubHistory = { user: "sam-sample", marks: [{ at: "2022-04", label: "" }] }),
    problems: ["githubHistory.marks has a mark at 2022-04 without a label"],
  },
  {
    wrong: "a repo the history hides, named by its address",
    change: (sample) =>
      (sample.githubHistory = {
        user: "sam-sample",
        repos: { hide: ["https://github.com/sam-sample/dotfiles", ""] },
      }),
    problems: [
      `githubHistory.repos.hide has "https://github.com/sam-sample/dotfiles", which should be a repo's name as GitHub has it, like "dotfiles"`,
      `githubHistory.repos.hide has "", which should be a repo's name as GitHub has it, like "dotfiles"`,
    ],
  },
  {
    wrong: "the viewer lists a link the site doesn't have",
    change: (sample) => (sample.viewer = { "https://docs.example.com/d/other/edit": "https://docs.example.com/p" }),
    problems: [
      `viewer has "https://docs.example.com/d/other/edit", but no link card, picture or panel row links there: it should be a link's href, exactly as the config has it`,
    ],
  },
  {
    wrong: "the viewer shows a page of this site",
    change: (sample) => (sample.viewer = { [VIEWER_LINK]: "https://example.com/portfolio/notes.pdf" }),
    problems: [
      `viewer shows "${VIEWER_LINK}" at "https://example.com/portfolio/notes.pdf", a page of this site, and this site's pages refuse to be shown in a frame`,
    ],
  },
]);

for (const url of [
  "javascript:alert(1)",
  "https://example.com/?q=1",
  "https://example.com/#top",
  "example.com",
  "",
  "https://example.com//",
  "https://example.com/portfolio//x/",
]) {
  test(`"${url}" isn't the site's address, and the checks say so rather than failing on it`, () => {
    assert.deepEqual(
      problemsAfter((sample) => (sample.url = url)),
      [NOT_THE_SITES_ADDRESS],
    );
  });
}

for (const url of ["https://example.com/", "https://example.github.io/portfolio", "https://x.io/a/b/"]) {
  test(`"${url}" is a site's address, with or without a path`, () => {
    assert.deepEqual(
      problemsAfter((sample) => (sample.url = url)),
      [],
    );
  });
}

for (const activity of [
  { github: "sam-sample" },
  { gitlab: "sam.sample_2" },
  { codeberg: "sam_sample.x" },
  { github: "sam-sample", gitlab: "sam-sample", codeberg: "sams" },
]) {
  test(`activity on ${Object.keys(activity).join(", ")}, each as its place writes a user name, is fine`, () => {
    assert.deepEqual(
      problemsAfter((sample) => (sample.activity = activity)),
      [],
    );
  });
}

test("a time zone the browser's clock knows is fine", () => {
  assert.deepEqual(
    problemsAfter((sample) => (sample.timezone = "Asia/Tokyo")),
    [],
  );
});

for (const frameAddress of ["http://docs.example.com/d/notes/preview", "/assets/notes.pdf", "javascript:alert(1)"]) {
  test(`the viewer can't show "${frameAddress}", which isn't an https:// address`, () => {
    assert.deepEqual(
      problemsAfter((sample) => (sample.viewer = { [VIEWER_LINK]: frameAddress })),
      [`viewer shows "${VIEWER_LINK}" at "${frameAddress}", which should be an https:// address`],
    );
  });
}

for (const frameAddress of [
  "https://*/doc",
  "https://docs.example.com;script-src/d/notes",
  "https://a;b.example.com/d",
]) {
  test(`the viewer can't show "${frameAddress}", whose host isn't a plain domain name`, () => {
    assert.deepEqual(
      problemsAfter((sample) => (sample.viewer = { [VIEWER_LINK]: frameAddress })),
      [
        `viewer shows "${VIEWER_LINK}" at "${frameAddress}", whose host should be a plain domain name, like "docs.google.com"`,
      ],
    );
  });
}

test("Ask runs where the host is Cloudflare, named or left out", () => {
  const ask = { role: "an engineer" };
  assert.deepEqual(problemsIn(sampleConfig({ ask, host: undefined })), []);
  assert.deepEqual(problemsIn(sampleConfig({ ask, host: "cloudflare" })), []);
});

for (const host of HOSTS.filter((other) => other !== "cloudflare")) {
  test(`Ask doesn't run on the host "${host}"`, () => {
    assert.deepEqual(problemsIn(sampleConfig({ ask: { role: "an engineer" }, contactForm: undefined, host })), [
      `ask needs Cloudflare Workers, where its Worker (src/worker) runs, but host is "${host}": remove ask, or set host to "cloudflare"`,
    ]);
  });
}

test("Cloudflare Web Analytics is for a site Cloudflare serves, named or left out", () => {
  for (const host of [undefined, "cloudflare"] as const) {
    assert.deepEqual(problemsIn(sampleConfig({ analytics: "cloudflare", host })), [], host);
  }
});

for (const host of HOSTS.filter((other) => other !== "cloudflare")) {
  test(`Cloudflare Web Analytics isn't for the host "${host}"`, () => {
    const config = sampleConfig({ ask: undefined, contactForm: undefined, analytics: "cloudflare", host });
    assert.deepEqual(problemsIn(config), [
      `analytics "cloudflare" needs Cloudflare to serve the site, but host is "${host}": remove analytics, or set host to "cloudflare"`,
    ]);
  });
}

const SITE_KEY = "0x4AAAAAAABkMYinukE8nzYS";

test("Turnstile, with a site key, guards Ask or the contact form on Cloudflare", () => {
  assert.deepEqual(problemsIn(sampleConfig({ turnstile: { siteKey: SITE_KEY } })), []);
  assert.deepEqual(problemsIn(sampleConfig({ turnstile: { siteKey: "1x00000000000000000000AA" } })), []);
});

test("Turnstile needs a site key as Cloudflare writes one, something to guard, and Cloudflare", () => {
  assert.deepEqual(problemsIn(sampleConfig({ turnstile: { siteKey: "my-key" } })), [
    `turnstile.siteKey is "my-key", which isn't a Turnstile site key: copy it from the widget in Cloudflare's dashboard, like "0x4AAAAAAA…" (docs/security.md#turnstile)`,
  ]);
  assert.deepEqual(
    problemsIn(sampleConfig({ ask: undefined, contactForm: undefined, turnstile: { siteKey: SITE_KEY } })),
    [
      `turnstile guards Ask and the contact form, but the site has neither: remove turnstile, or turn one on (docs/security.md#turnstile)`,
    ],
  );
  assert.deepEqual(problemsIn(sampleConfig({ ask: undefined, host: "netlify", turnstile: { siteKey: SITE_KEY } })), [
    `turnstile needs Cloudflare Workers, whose Worker (src/worker) checks each token, but host is "netlify": remove turnstile, or set host to "cloudflare" (docs/security.md#turnstile)`,
  ]);
});

test("the contact form runs where Cloudflare's Worker or Netlify Forms takes its messages", () => {
  for (const host of [undefined, "cloudflare", "netlify"] as const) {
    assert.deepEqual(problemsIn(sampleConfig({ ask: undefined, contactForm: { tab: "about" }, host })), [], host);
  }
});

for (const host of HOSTS.filter((other) => other !== "cloudflare" && other !== "netlify")) {
  test(`the contact form doesn't run on the host "${host}"`, () => {
    assert.deepEqual(problemsIn(sampleConfig({ ask: undefined, contactForm: { tab: "about" }, host })), [
      `contactForm needs Cloudflare Workers (its Worker, src/worker) or Netlify Forms to take its messages, but host is "${host}": remove contactForm, or set host to "cloudflare" or "netlify"`,
    ]);
  });
}

test("on Netlify, the contact form needs no Worker, and Ask still does", () => {
  assert.deepEqual(
    problemsIn(sampleConfig({ ask: { role: "an engineer" }, contactForm: { tab: "about" }, host: "netlify" })),
    [
      `ask needs Cloudflare Workers, where its Worker (src/worker) runs, but host is "netlify": remove ask, or set host to "cloudflare"`,
    ],
  );
});

test("the contact form goes under a thread the site has", () => {
  assert.deepEqual(problemsIn(sampleConfig({ contactForm: { tab: "work" } })), []);
  assert.deepEqual(problemsIn(sampleConfig({ contactForm: { tab: "contact" } })), [
    "contactForm.tab points at #contact, which isn't a thread",
  ]);
});

const RESUME_EXPORT = "https://docs.example.com/d/resume/export?format=pdf";

test("Downloads go under /assets/, each a file with an extension, from an https address", () => {
  assert.deepEqual(
    problemsIn(
      sampleConfig({ downloads: { "/assets/resume.pdf": RESUME_EXPORT, "/assets/cv/cv.ja.pdf": RESUME_EXPORT } }),
    ),
    [],
  );
});

test("A download's path is a file's under /assets/, and its address an https one", () => {
  const wrongPaths = [
    "/resume.pdf",
    "/assets/resume",
    "/assets/../resume.pdf",
    "/assets/my resume.pdf",
    "assets/a.pdf",
  ];
  for (const path of wrongPaths) {
    assert.deepEqual(problemsIn(sampleConfig({ downloads: { [path]: RESUME_EXPORT } })), [
      `downloads has "${path}", which isn't a file's path under /assets/: name it like "/assets/resume.pdf" (docs/content.md#downloads)`,
    ]);
  }
  assert.deepEqual(problemsIn(sampleConfig({ downloads: { "/assets/resume.pdf": "http://docs.example.com/r.pdf" } })), [
    `downloads["/assets/resume.pdf"] is "http://docs.example.com/r.pdf", which isn't an https address to fetch the file from (docs/content.md#downloads)`,
  ]);
});
