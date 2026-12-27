# AGENTS.md

A portfolio site laid out like the Claude app: a sidebar of tabs, each a
short conversation about the site's owner, in one or more languages.
Everything the site says is in `site.config.ts`. Astro builds it into
static HTML and CSS that work without JavaScript; one small script adds
polish, and an optional Worker runs `/ask` and the contact form on
Cloudflare.

**Setting up a new site.** When the owner asks you to set the site up,
fill it in or make it theirs, and `site.config.ts` still describes the
sample person (Alex Example), follow `docs/setting-up-with-an-agent.md`.
Ask them about themselves a few questions at a time, with your question
tool if you have one, write their answers into the config, build it and
show them. Never invent a fact.

## What you may change here

This code lives in many repos: a public template with a sample person
(Alex Example), and every site made from it. The paths in the `shared`
list of `scripts/shared-files.json` are the same in all of them. A site
takes the template's latest with `npm run update-template`, which replaces
them. Updates go one way, from the template to a site.

- **In a site made from the template**, change its own files:
  `site.config.ts`, `src/styles/site.css`, its diagrams in `diagrams/`, its
  pictures in `public/assets/`, `examples/`, `wrangler.jsonc`, `README.md`
  and `tests/ask-questions.json`, and the Japanese fonts `npm run fonts`
  cuts for it (the `noto-` files in `public/assets/fonts/`, and
  `src/styles/japanese-fonts.css`). A change to a shared file is replaced
  by the next update, and a file added inside a shared folder is deleted
  by it. This file and `CLAUDE.md` are shared too.
- **In the template**, any file can change, and shared code never names a
  person: it holds only the sample one (and the template's own address,
  `TEMPLATE` in `scripts/template.ts`). A new file inside a folder in the
  `shared` list is shared at once; one outside them is the template's own
  until its path is in the list. A shared path that goes moves to the
  `retired` list, so an update deletes it from older sites.

## Commands

Node 24.22.3 or newer (`.node-version`; `engine-strict` refuses an older
one). Run `npm ci` once. `npm run dev` serves the site as you edit it, and
`npm run preview` the built `dist/`. Before you call anything done, run
`npm run verify`.

| Command | What it does |
| --- | --- |
| `npm run verify` | Everything CI checks, in order, stopping at the first failure: the eight scripts below it |
| `npm run format:check` | Prettier, on TypeScript, JavaScript, JSON, CSS and `.astro` (`npm run format` applies it) |
| `npm run lint` | ESLint (`eslint.config.js`): the rules under "Rules" |
| `npm run knip` | Fails on a file, an export or a dependency nothing uses: remove it |
| `npm run typecheck` | `astro check` for what Node runs (the config, the build's code, the scripts, the unit tests) and the components, then `tsc` for the browser code, the Worker, the Worker's tests and the browser checks |
| `npm test` | Builds, then runs the unit tests (`tests/**/*.test.ts`); some read `dist/`, and two build `tests/sample`, in the template alone |
| `npm run lint:html` | Validates every built page |
| `npm run fonts:check` | The cut-down fonts have every character they need: the Latin fonts their sets, the Japanese fonts what the built Japanese page uses |
| `npm run test:browser` | The built pages in Chromium, with the real security headers, on the site, and in the template on the sample too |
| `npm run build` | Type-checks `site.config.ts`, checks what a type can't, then builds `dist/` |
| `npm run diagrams` | Writes each diagram in `diagrams/` as SVG files in `public/assets/` |
| `npm run fonts` | Cuts the fonts again, over those in `public/assets/fonts/`: after `npm run build` on a site with a Japanese page, and with the network, for the source fonts it downloads once |
| `npm run globe` | Writes which of the home screen globe's points are land (`src/app/globe/land.ts`) |
| `npm run deploy` | Deploys to Cloudflare with one pinned Wrangler (`npm run wrangler` for its other commands) |
| `npm run update-template` | In a site: replaces the shared files with the template's latest |

- `npm run lint:html`, `npm run fonts:check` (on a site with a Japanese
  page) and `npm run test:browser` read `dist/` and say so when there is
  none: run `npm run build` first.
- The browser checks need Chromium, once: `npx playwright install chromium`
  (CI adds `--with-deps`). Run one file with
  `npx playwright test viewer.spec`.
- `SITE_CONFIG=<a config file> npm run build` builds that config. The
  tests build `tests/sample/site.config.ts` this way
  (`tests/build/astro-build.ts`), into a folder of their own and with a
  stand-in for every place a build fetches from (`WRITING_FIXTURE`,
  `ACTIVITY_FIXTURE`, `GITHUB_HISTORY_FIXTURE`), so no test uses the
  network: the guides give the whole command
  (`docs/github-history.md`). Without `--outDir` it writes over `dist/`.
  The template's own `site.config.ts` fetches nothing.
- "In the template" is read from the repo's name: the one GitHub Actions
  gives, or the clone's `origin` (`isTheTemplate` in
  `scripts/template.ts`). In a fork, or a clone with another `origin`, the
  sample's two unit tests and its browser checks are left out, and
  `npm test` says so.

## Layout

| Path | What is there |
| --- | --- |
| `site.config.ts` | Everything the site says, in every language (each site's own) |
| `astro.config.ts` | How Astro builds it: the config it reads (`SITE_CONFIG`), nothing inline, the integrations in order |
| `src/config/` | The config's types: a doc comment on every field, which an editor shows on hover; English wording's defaults |
| `src/contracts/` | What the pages, the script, the Worker and the tests agree on: ids, classes, data attributes, selectors, the wire formats of `/ask` and `/contact` |
| `src/site/` | What the build reads and writes, as plain TypeScript: `site.ts`, the pages and what each one's head says (`pages.ts`), the config's checks (`checks/`), each file it writes (`files/`), the Writing tab's posts (`writing/`), the panel's activity (`activity/`), the GitHub history (`history/`), the downloads, the security headers |
| `src/pages/`, `src/layouts/` | The routes (`[...page].astro`: each language's home page and each tab's; `writing/[post].astro`: a post's own page, for the viewer; `writing/[feed].xml.ts`: the Writing tab's feed; 404, llms.txt, sitemap.xml, robots.txt, `.well-known/security.txt.ts`, `[ask].json.ts`) and the `<head>` |
| `src/components/` | The page's parts: `Name.astro`, its rules in `Name.css` beside it |
| `src/integrations/` | Astro hooks: check the config before a build, fetch the Writing tab's posts, the panel's activity and the GitHub history, then write the host's files and fetch the downloads after |
| `src/styles/` | Shared rules, and the rules for what the script makes; `app.css` lists every stylesheet in order |
| `src/app/` | The browser code: `main.ts` starts it; a feature of several files is a folder |
| `src/worker/` | `POST /ask`, `POST /contact` and the daily rebuild, the only server code; its settings are `src/worker/settings.ts` |
| `src/shared/config.ts` | Only the path an older site's config imports its types from |
| `public/` | Files served as they are: favicons, the social card, pictures, icons, fonts, and the hidden game (`assets/arcade/`), a script of its own that `src/app/arcade.ts` loads |
| `diagrams/` | Pictures that move, as code (each site's own) |
| `examples/` | A second language to copy: `ja.ts`, the sample's page in Japanese (each site's own). A new string is added to it too |
| `scripts/` | The diagram kit (`diagram.ts`) and what writes the diagrams (`diagrams.ts`), the fonts (`fonts.ts`), the globe's land (`globe.ts`), what `npm test` runs (`unit-tests.ts`), the update and its list |
| `tests/` | Unit tests mirroring `src/`, the browser checks (`tests/browser/`), the sample site, Ask's eval |
| `playwright.config.ts` | How the browser checks run: the site, and in the template the sample (and the sample on Netlify, for the contact form), the visitor's time zone |
| `docs/` | The guides: see the last section |

`dist/` is what Astro builds and the host serves. It is never committed.

## Rules

- **Nothing inline, and no HTML from strings in the browser.** The
  Content-Security-Policy allows only the site's own files (and, on a site
  with a `viewer`, frames from the sites it lists, and of its own pages
  of its posts if its viewer shows those; on a site with `turnstile`,
  Cloudflare's script and its check's frame; on a site with `analytics`,
  Cloudflare's beacon) and requires Trusted Types with no policy. So a
  component has no `style` attribute, no `<style>`, no `is:inline`, and no
  `<script>` or `set:html` but the four in the page: the one that brings
  in `src/app/`, the two JSON data blocks, and Turnstile's own script on a
  site with `turnstile`. In the browser code, `innerHTML`, `outerHTML`,
  `insertAdjacentHTML` and `document.write` throw: make elements with
  `make()` from `src/app/lib/dom.ts`. Icons are CSS masks over the files in
  `public/assets/icons/`. ESLint refuses each of these but a new
  `<script>` or `set:html`, which no check catches: add neither.
- **No framework code reaches the browser.** No `client:` directives, view
  transitions or UI-framework integrations, and no schema library
  (`tests/contracts/page-script.test.ts`).
- **A space between elements is written on one line.** Astro keeps
  whitespace between elements only when it has no line break in it.
  Prettier writes a space it has to move as `{" "}`; write a needed one
  the same way. Inside `<pre>` every character counts: build its lines as
  an array.
- **Small units.** ESLint fails more than 4 parameters, complexity over
  10, nesting deeper than 3, a nested ternary and a `----` banner, and,
  outside `tests/`, a function of more than 50 lines of code or a file of
  more than 300 (blank lines and comments aren't counted). Split the code;
  never add an `eslint-disable` comment (the only two are on the diagram
  kit's public calls, in `scripts/diagram/loop/`, which every site's
  diagrams already make).
- **Each folder of `src/` imports only from the folders below it**
  (`MAY_IMPORT` in `eslint.config.js`), and imports name the `.ts` file.
- **Every fact has one home.** Ids, data attributes, classes, storage
  keys, wording, headers and limits are defined once and imported wherever
  they're needed, tests included. A class's key is its value in whole
  words (`rowName` is `row-name`), in `src/contracts/page-classes.ts`;
  `tests/styles/names.test.ts` holds the classes and the stylesheets
  together. Site facts (names, threads, questions) come from
  `site.config.ts` or the built page, never from a literal, so the tests
  pass on any site.
- **The type checker carries a contract's change.** Change a type in
  `src/config/` or a name in `src/contracts/`, and it shows every side that
  has to follow. Saved chats only ever grow by optional fields.
- **Ask answers only from what the site says, and shows it.** What its
  models are told and what is checked in a reply are a safety property:
  change them only as `docs/changing-the-code.md` says.
- **Nothing built is committed**, but for three things a script writes:
  the cut-down fonts (`npm run fonts`: the Latin fonts, shared, and a
  site's Japanese subsets with their stylesheet,
  `src/styles/japanese-fonts.css`) and the diagrams' SVG files
  (`npm run diagrams`), in `public/`, and the globe's land
  (`npm run globe`), in `src/app/globe/land.ts`. A check fails while any
  is out of date.
- **The update runs on Node alone.** `scripts/template.ts` and
  `scripts/update-template.ts` import only `node:` modules and each other.
- **TypeScript that Node runs as is** (outside `.astro` files): no enums,
  namespaces or parameter properties. The tests and scripts import the
  build's code straight into Node.

## Before you do it, read its guide

| Before you… | Read |
| --- | --- |
| set up a new site for its owner, from the sample | `docs/setting-up-with-an-agent.md` |
| change what the site says or shows: a thread, an answer, a picture, a link, a download, the viewer, the globe, the hidden game, its colours | `docs/content.md` |
| add a language, or change Japanese text | `docs/languages.md` |
| draw or change a diagram | `docs/diagrams.md` |
| show your GitHub history in an answer: its stats, calendar, languages or rhythm | `docs/github-history.md` |
| turn Ask on, or change its limits or its cost | `docs/ask.md` |
| turn the contact form on, or change its sender or its limits | `docs/contact-form.md` |
| turn on the Writing tab, its posts in the viewer or its daily rebuild, or change what the build fetches | `docs/writing.md` |
| turn on the panel's activity from GitHub, GitLab or Codeberg, or give its build a token | `docs/activity.md` |
| turn Turnstile on, or change a header, the policy, or what a page loads | `docs/security.md` |
| deploy, or change `host` or `url` | `docs/deploy.md` |
| take the template's updates | `docs/updating.md` |
| add a config field, a string, a stylesheet or a browser check, or change a prompt or what Ask may say | `docs/changing-the-code.md` |
