# Setting up with an AI agent

This guide is for a coding agent (Claude Code, Codex, Cursor, GitHub
Copilot, or any agent that reads `AGENTS.md`) that's been asked to set
up a copy of this template for its owner. The agent asks the owner about
themselves, a few questions at a time, writes the answers into
`site.config.ts`, builds the site, shows it to them, and asks again until
they're happy with it.

If you're the owner, open your copy in your agent and ask it to set up
the site. For example, "Set up this portfolio for me." It reads this
guide and starts asking you questions. Have your resume or LinkedIn
profile ready to paste: it saves most of the questions.

Nothing needs a key or a token to start. The site builds and runs
without any, and each optional feature says what it needs when it's
turned on.

## How to ask

- **Use your question tool if you have one.** Claude Code's
  AskUserQuestion, or your client's equivalent, shows a choice as buttons.
  Use it for every choice with a short list of answers: the host, the
  languages, which features to turn on. Without one, ask in chat.
- **Ask a few questions at a time.** Ask two to four related questions in
  a round, then write what you learned before you ask the next round. The
  owner sees the site take shape, and can stop at any point.
- **Read before you ask.** If the owner gives you a resume, a LinkedIn
  profile, a personal site or a GitHub name, take what you can from it,
  and ask only for what's missing or unclear. Show them what you took,
  briefly, so they can correct it.
- **Never invent a fact.** Every name, date, number, company and claim on
  the site comes from the owner or from a document they gave you. If an
  answer needs a number you don't have, ask for it, or write the answer
  without one. Don't guess and don't round up.
- **Write in their voice, plainly.** The answers are the owner talking
  about themselves in the third person, as the sample does. Short
  sentences, concrete facts, no buzzwords. Show them the wording of
  anything you've written for them, and change it when they ask.
- **Ask before you delete what they made.** You can remove the sample's
  own files (the "Make it yours" list in the README), but ask before you
  remove or replace anything the owner added.

## The rounds

Work through these in order, and skip any round the owner's documents
already answer.

### 1. Start

1. Check Node is version 24 (`node --version`; `.node-version` has the
   exact one), then run `npm ci`.
2. Start `npm run dev` in the background, and tell the owner to open
   http://localhost:4321. It reloads as you edit.
3. Ask for anything that describes them: a resume (a file, or pasted
   text), a LinkedIn profile, a personal site, a GitHub user name. Ask
   whether to read their public GitHub profile and repos, if your tools
   can.

### 2. Who they are

Fill in `me` at the top of `site.config.ts`. These are facts the rest of
the file reads:

- their full name and the first name the answers use;
- what they do (`role`), and where they're based (`place`, and `city`'s
  latitude and longitude for the globe: look these up for the city, and
  tell them which city you used);
- their email, GitHub and LinkedIn, and a link to their resume, if they
  have one online.

Just under `me`, in the config itself, set their time zone (`timezone`,
such as `Asia/Tokyo`) and their country (`person.country`, such as `JP`):
both start as the sample's.

Also ask which languages the site should be in. English alone is the
default. For Japanese, follow [Languages and fonts](languages.md).

### 3. Their work

The sample's tabs are its threads: About, a tab for each job (`acme`,
`globex`), a project (`notes`, Pocket Notes), Skills, Resume and Contact.
[What the site says](content.md) has every field.

For each job or project the owner wants on the site, ask:

- what it is, and what they did there (their role, the dates);
- two or three things they built or changed, and what came of each,
  with numbers if they have them;
- the tools they used;
- a link, if there is one.

Each becomes a tab of questions (`q`) and answers (`a`). Rename the
sample's tabs, `me.jobs` and `me.project`, to theirs, and delete the
tabs they don't need. Keep each answer short: a visitor reads it as a
chat message. Write the questions as a visitor would ask them.

### 4. Optional features

Ask which of these they want, and leave the rest off. Each one's guide
says what it needs:

| Feature                                               | Needs                                                      | Guide                                         |
| ----------------------------------------------------- | ---------------------------------------------------------- | --------------------------------------------- |
| A resume or document opening beside the chat          | A Google Doc anyone with the link can view                 | [The viewer](content.md#the-viewer)           |
| A Writing tab listing their posts                     | Their Qiita, Zenn, DEV, note, Medium or blog feed          | [Writing](writing.md)                         |
| A hidden arcade game (on in the sample)               | Nothing: remove `arcade` for a site without it             | [The hidden game](content.md#the-hidden-game) |
| Their recent public repos in the panel                | A GitHub, GitLab or Codeberg name                          | [Activity](activity.md)                       |
| Their GitHub history: stats, calendar, languages      | A read-only GitHub token on the host, for the history only | [GitHub history](github-history.md)           |
| Visitors typing their own questions (Ask)             | Cloudflare, with Workers AI                                | [Ask](ask.md)                                 |
| A contact form that emails them                       | Cloudflare with Email Routing, Resend, Postmark or Netlify | [The contact form](contact-form.md)           |
| A check that Ask's and the form's visitors are people | Cloudflare, with a Turnstile widget                        | [Turnstile](security.md#turnstile)            |

None of these blocks the first build. Without a token, the GitHub
history is left out and the build says how to add it.

### 5. Hosting

Ask where they want to put it: Cloudflare (the default, and the only host
for Ask and the Worker's contact form), Netlify, Vercel, GitHub Pages or
any static host. Set `host` and `url` in `site.config.ts`, and follow
[Deploying](deploy.md) with them. Don't run `npm run deploy` or change
anything in their accounts without asking first.

### 6. Check and show

1. Run `npm run build`. It names any field that's wrong and anything
   that points at a tab that isn't there. Fix what it says.
2. Ask the owner to look at the site in `npm run dev`, tab by tab, and
   tell you what to change. Make the changes, and ask again.
3. Go through the "Make it yours" list in the README with them: the
   social picture, the sample's picture and diagram, the favicons, the
   Worker's name in `wrangler.jsonc`.
4. Run `npm run verify` before you call it done. Suggest they commit the
   result.

## Later

When the owner asks to change something later, for example a new job,
a new project or newer numbers, ask what changed, update the answers
that say it, and show them the new wording. The same rules apply: ask,
don't invent.
