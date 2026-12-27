/* Everything the site says. Start with `me`, just below: replace the
   sample person, Alex Example, with yourself. docs/content.md is the map
   of this file, and an editor shows what each field is for as you hover
   over it. `npm run dev` shows the site as you edit, and `npm run build`
   names anything here that points at a thread that doesn't exist. */
import type { SiteConfig } from "./src/config/site-config.ts";

/* Facts that appear in many places, written once. Sentences are written
   out in full below, so read them through after changing a fact. */
const me = {
  name: "Alex Example",
  first: "Alex",
  email: "alex@example.com",
  github: "https://github.com/your-github",
  linkedin: "https://www.linkedin.com/in/your-linkedin/",
  place: "New York",
  // Where your city is, for the globe on the home screen: a map app shows a
  // place's latitude and longitude when you press and hold it. South of the
  // equator and west of Greenwich are below 0.
  city: { latitude: 40.71, longitude: -74.01 },
  role: "Software Engineer",
  resume: "https://example.com/resume.pdf",
  jobs: {
    acme: { company: "Acme", title: "Senior Software Engineer", years: "2024 – now" },
    globex: { company: "Globex", title: "Frontend Engineer", years: "2021 – 2024" },
  },
  project: { name: "Pocket Notes", site: "pocketnotes.example.com", href: "https://pocketnotes.example.com" },
} as const;
const { acme, globex } = me.jobs;

/** A name as a visitor types it in a question. */
const lower = (name: string) => name.toLowerCase();

export default {
  // ---- The site -----------------------------------------------------------
  // With a path if it's served under one: "https://you.github.io/portfolio/".
  url: "https://example.com",
  // Who serves the built site: "cloudflare", "netlify", "vercel",
  // "github-pages" or "static". docs/deploy.md has each one's steps. Two
  // more settings go beside it when you want them: `analytics`
  // (docs/deploy.md) and `hsts` (docs/security.md).
  host: "cloudflare",
  name: me.name,
  nameLang: "en",
  // An IANA time zone, for the clock in the account menu.
  timezone: "America/New_York",
  links: { email: me.email, github: me.github, linkedin: me.linkedin },
  person: { worksFor: acme.company, country: "US" },
  // 1200×630; make your own from the sample in public/assets/og.png.
  social: { image: "/assets/og.png", width: 1200, height: 630 },
  themeColor: "#16181c",
  // Ask (optional, Cloudflare only): a typed question gets a reply of a
  // sentence or two, written from the answer here that fits, with the
  // lines it was written from quoted under it. Uncomment, and see
  // docs/ask.md.
  // ask: { role: "a software engineer" },
  // The contact form (optional, Cloudflare or Netlify): the visitor's
  // email, a message and Send, under the Contact thread's answer, and their
  // message in your inbox with Reply going to them. Uncomment, and see
  // docs/contact-form.md: on Cloudflare it needs Email Routing on for your
  // domain (or Resend or Postmark); on Netlify, Netlify Forms takes it.
  // contactForm: { tab: "contact" },
  // Turnstile (optional, Cloudflare only, with Ask or the contact form):
  // Cloudflare's check that a visitor is a person, before a question or a
  // message is counted. Put your widget's site key here; its secret key is
  // the Worker's. See "Turnstile" in docs/security.md.
  // turnstile: { siteKey: "YOUR-SITE-KEY" },
  // The viewer (optional): a link listed here opens in a panel beside the
  // conversation, in a frame, instead of a new tab. Each entry is a link's
  // `href`, exactly as this file has it, then the address the frame shows:
  // a Google Doc that anyone with the link can view is shown at its
  // address ending /preview, and a YouTube video at
  // https://www.youtube-nocookie.com/embed/ then its id. The sample has none, because nothing it links
  // to can be shown in a frame: GitHub and LinkedIn refuse, and so does a
  // file on the site itself. With the resume in Google Docs, it would be
  // the line below. See "The viewer" in docs/content.md.
  // viewer: { [me.resume]: "https://docs.google.com/document/d/YOUR-DOC-ID/preview" },
  // Downloads (optional): a file you keep somewhere else, like a resume in
  // Google Docs, fetched at each build and served as the site's own. Each
  // entry is its path on the site, under /assets/, then the address of its
  // latest copy; the build stops if it can't fetch one. See "Downloads" in
  // docs/content.md.
  // downloads: { "/assets/resume.pdf": "https://docs.google.com/document/d/YOUR-DOC-ID/export?format=pdf" },
  // Writing (optional): a Writing tab after Contact, listing your posts,
  // newest first, each linking to where it was posted: Qiita, Zenn, DEV,
  // note, Medium, Substack, Hatena Blog, or any blog's RSS or Atom feed, as
  // many as you like together. The build fetches them, and stops if it
  // can't, so a site that's up stays as it was. The sample has none,
  // because it has no posts anywhere: a copy of this file would ask for
  // someone else's. With your own accounts, it's a line like the one below.
  // With viewer: true, a Qiita post opens beside the conversation, as a page
  // of the site's own, in place of a new tab. docs/writing.md has it all,
  // and a rebuild each day that brings new posts in.
  // writing: { qiita: "your-qiita-id", note: "your-note-id", feeds: [{ url: "https://your.blog/rss" }] },
  // Activity (optional): a quiet section at the foot of the details panel,
  // "Recent public repos", listing the public repos you pushed to most
  // recently, each with the day. The build fetches it from your public
  // activity on GitHub, and on GitLab or Codeberg with `gitlab` or
  // `codeberg` beside it, and stops if it can't. Only public work is read:
  // your private repos never show. Commented out for the same reason as
  // `writing`. With your own GitHub user name, it's the line below.
  // docs/activity.md has it all.
  // activity: { github: "your-github-name" },
  // The globe (optional): behind the home screen's text, a globe that turns
  // to your city and marks it with a pulsing dot. Set your city in `me`
  // above, or remove this line for no globe. It can also draw a line from
  // where you're from (`from`), and put your city's name beside the dot
  // (each language's home.place): "A globe on the home screen" in
  // docs/content.md has those.
  globe: { here: me.city },
  // The hidden game (optional): Alien Invaders, an arcade shooter over the
  // globe. Nothing on the page says it's there: a visitor finds it in the
  // browser's console, or on the goodbye after "Log out". Remove this line
  // for no game.
  arcade: true,
  // GitHub history (optional): your whole history of contributions on
  // GitHub, which an answer shows in parts, each a block where it fits:
  // { github: "stats" }, "calendar", "languages" and "rhythm" (the Skills
  // tab has one, commented out). The build fetches it from GitHub's GraphQL
  // API, which needs a token in GITHUB_TOKEN: without one the site is built
  // without the history, and with one the build stops if GitHub says no.
  // Your marks name moments on the calendar, and `repos` puts your public
  // repos on it, each a ring at the week you made it and its name as a link.
  // Commented out for the same reason as `writing`.
  // docs/github-history.md has it all.
  // githubHistory: {
  //   user: "your-github-name",
  //   marks: [
  //     { at: "2021-06", label: globex.company },
  //     { at: "2024-01", label: acme.company },
  //   ],
  //   repos: true,
  // },
  llms: {
    summary: `Portfolio of ${me.name}, a software engineer in ${me.place} who builds web apps with TypeScript, React and Node.js.`,
    about: `${me.name} is a senior software engineer at ${acme.company}, working on the web app its customers use every day. Before that, ${me.first} built sites and apps for clients at ${globex.company}, an agency, and on the side made ${me.project.name}, an offline-first notes app.`,
  },

  languages: {
    en: {
      label: "EN",
      name: "English",
      locale: "en_US",
      meta: {
        title: `${me.name} — ${me.role}`,
        description: `${me.role} · TypeScript · React · Node.js · ${me.place} · Remote`,
        imageAlt: `${me.name}, ${me.role}`,
        preload: ["/assets/fonts/inter.woff2", "/assets/fonts/source-serif-4.woff2"],
      },
      person: { name: me.name, jobTitle: me.role },

      // ---- The home screen ------------------------------------------------
      home: {
        greeting: {
          default: `Hello. Meet ${me.first}.`,
          morning: `Good morning. Meet ${me.first}.`,
          afternoon: `Good afternoon. Meet ${me.first}.`,
          evening: `Good evening. Meet ${me.first}.`,
          late: `Up late? Meet ${me.first}.`,
        },
        intro: "",
        hint: "Pick a tab on the left to learn more.",
        // Under the name at the top of a new chat, where a phone visit starts.
        tagline: `Software engineer in ${me.place}, working remotely`,
        // Questions to start with. Each gets the answer it names: "acme.2" is
        // the second answer in the thread "acme", "personal-coffee.1" the
        // personal answer "coffee".
        prompts: [
          { q: `Who is ${me.first}?`, answer: "about.1" },
          { q: `What has ${me.first} built at ${acme.company}?`, answer: "acme.2" },
          { q: `How does ${me.first} take their coffee?`, answer: "personal-coffee.1" },
        ],
      },

      // ---- The sidebar ----------------------------------------------------
      sidebar: {
        newTab: "New tab",
        nav: [
          { tab: "about", icon: "about", label: "About" },
          { tab: "skills", icon: "skills", label: "Skills" },
          { tab: "resume", icon: "file", label: "Resume" },
          { tab: "contact", icon: "contact", label: "Contact" },
        ],
        groups: [
          {
            id: "work",
            label: "Work history",
            tabs: [
              { tab: "acme", title: acme.company, subtitle: `${acme.title} · ${acme.years}`, live: "Current role" },
              { tab: "globex", title: globex.company, subtitle: `${globex.title} · ${globex.years}` },
            ],
          },
          {
            id: "projects",
            label: "Projects",
            tabs: [{ tab: "notes", title: me.project.name, subtitle: "TypeScript · React · IndexedDB" }],
          },
        ],
      },

      // ---- The threads: one tab each, a question and its answer at a time --
      threads: [
        {
          id: "about",
          title: "About",
          messages: [
            {
              q: `who is ${lower(me.name)}?`,
              a: [
                `${me.first} is a **software engineer** who builds web apps from the database to the button, and likes working closely with the people who use them.`,
              ],
            },
            {
              q: `where’s ${lower(me.first)} based?`,
              a: [
                `In ${me.place}, working remotely with teams across time zones.`,
                {
                  card: {
                    file: "profile.yaml",
                    lines: [
                      ["based_in", me.place],
                      ["work_style", "Remote-first"],
                      ["languages", "English · Spanish"],
                    ],
                  },
                },
              ],
            },
          ],
        },
        {
          id: "acme",
          title: acme.company,
          pill: { label: "Current", live: true },
          messages: [
            {
              q: `what does ${lower(me.first)} do at ${lower(acme.company)}?`,
              // "Read experience/acme.md" above the answer, opening onto a card.
              read: {
                file: "experience/acme.md",
                card: {
                  file: "role.yaml",
                  lines: [
                    ["company", acme.company, "Developer tools · Remote"],
                    ["role", acme.title, acme.years],
                    ["focus", { accent: "the web app" }],
                  ],
                },
              },
              a: [`${me.first} joined ${acme.company} in 2024 and works on the web app its customers use every day.`],
            },
            {
              q: `what has ${lower(me.first)} built there?`,
              a: [
                [
                  "Rebuilt the main dashboard, which now loads in under a second.",
                  "Added self-serve billing, so customers change plans without contacting support.",
                  "Started the component library the whole team now uses.",
                ],
                {
                  bars: {
                    title: "Dashboard load time",
                    note: "3× faster",
                    rows: [
                      { label: "Before", value: "2.4 s", amount: 2400 },
                      { label: "After", value: "0.8 s", amount: 800, accent: true },
                    ],
                  },
                },
              ],
            },
          ],
        },
        {
          id: "globex",
          title: globex.company,
          messages: [
            {
              q: `what did ${lower(me.first)} do at ${lower(globex.company)}?`,
              read: {
                file: "experience/globex.md",
                card: {
                  file: "role.yaml",
                  lines: [
                    ["company", globex.company, "Agency · Remote"],
                    ["role", globex.title, globex.years],
                  ],
                },
              },
              a: [`At ${globex.company}, an agency, ${me.first} built sites and apps for clients.`],
            },
            {
              q: "what was the biggest project?",
              a: [
                `A booking app for a group of clinics, used by thousands of patients a week. ${me.first} led its frontend from the first prototype to launch.`,
                {
                  // Steps in order, as boxes and arrows.
                  flow: {
                    title: "From the first prototype to launch",
                    steps: [
                      { name: "Prototype", note: "tried by the front desk" },
                      { name: "Pilot", note: "one clinic" },
                      { name: "Launch", note: "every clinic" },
                    ],
                  },
                },
                {
                  quote: {
                    text: "Our patients book in a minute now, not a phone call.",
                    by: "The clinics’ operations lead",
                  },
                },
              ],
            },
          ],
        },
        {
          id: "notes",
          title: me.project.name,
          pill: { label: "Side project" },
          messages: [
            {
              q: `what’s ${lower(me.project.name)}?`,
              a: [
                `A small notes app ${me.first} built to learn how offline-first web apps work.`,
                {
                  image: {
                    src: "/assets/pocket-notes.webp",
                    alt: "Pocket Notes: a list of notes on the left, and the open note on the right.",
                    width: 1280,
                    height: 800,
                    caption: `${me.project.name} in a browser.`,
                  },
                },
                { link: { name: me.project.site, kind: "Website", href: me.project.href, icon: "globe" } },
              ],
            },
            {
              q: "how does it work offline?",
              a: [
                "Every note is saved in the browser first, so typing never waits for the network. Changes queue up while offline and sync when the connection comes back.",
                {
                  // A picture that moves: diagrams/saving-a-note.ts draws it,
                  // and `npm run diagrams` writes these two files. `still`
                  // is what a visitor who wants less motion is shown.
                  image: {
                    src: "/assets/saving-a-note.svg",
                    still: "/assets/saving-a-note-still.svg",
                    alt: "A diagram. Lines are typed into a note, and each is saved at once in IndexedDB, in the browser. Each change then joins a sync queue, where it waits at a gate marked offline. When the gate turns to online, the changes go on to the server one at a time.",
                    width: 1600,
                    height: 540,
                    caption: "A note typed with no connection, saved at once and synced later.",
                  },
                },
                {
                  card: {
                    file: "stack.yaml",
                    lines: [
                      ["language", "TypeScript"],
                      ["frontend", "React"],
                      ["storage", "IndexedDB"],
                    ],
                  },
                },
              ],
            },
          ],
        },
        {
          id: "skills",
          title: "Skills",
          messages: [
            {
              q: `what’s ${lower(me.first)}’s stack?`,
              a: [
                `${me.first} works in TypeScript on the frontend and the backend, and is best at fast, accessible interfaces.`,
                {
                  card: {
                    file: "skills.yaml",
                    lines: [
                      ["languages", "TypeScript, JavaScript, HTML, CSS"],
                      ["frontend", ["React, Next.js, Tailwind CSS,", "Vite, Playwright"]],
                      ["backend", "Node.js, PostgreSQL, GraphQL"],
                      ["tooling", "GitHub Actions, Sentry, Figma"],
                    ],
                  },
                },
                // With `githubHistory` on, the share of each language in
                // your public repos, from GitHub:
                // { github: "languages" },
              ],
            },
          ],
        },
        {
          id: "resume",
          title: "Resume",
          messages: [
            {
              q: `can i see ${lower(me.first)}’s resume?`,
              // Listed in `viewer`, this link (and the panel's row for it)
              // would open beside the conversation, not in a new tab.
              a: [
                "Sure:",
                { link: { name: "Resume", kind: "Document · PDF", href: me.resume, icon: "file" } },
                // A link to a thread by its id goes to that tab's own page.
                `Or start with the jobs on it: [${acme.company}](#acme) and [${globex.company}](#globex).`,
              ],
            },
          ],
        },
        {
          id: "contact",
          title: "Contact",
          messages: [
            {
              q: `how do i get in touch with ${lower(me.first)}?`,
              a: [
                `Email is best: [${me.email}](mailto:${me.email})`,
                `${me.first} is also on [GitHub](${me.github}) and [LinkedIn](${me.linkedin}).`,
              ],
            },
          ],
        },
      ],

      // ---- The question card: under every thread, and in every new tab ------
      questions: {
        ask: `What would you like to know about ${me.first}?`,
        // Four or fewer topics fit on a phone; group the rest with `choices`.
        topics: [
          {
            label: "Their work",
            hint: `${acme.company}, ${globex.company} and a side project`,
            ask: "Which job or project?",
            choices: [{ tab: "acme" }, { tab: "globex" }, { tab: "notes" }],
          },
          {
            label: "About them",
            hint: "Their story, skills and resume",
            ask: "Where would you like to start?",
            choices: [
              { tab: "about", label: "Their story" },
              { tab: "skills", label: "Their skills" },
              { tab: "resume", label: "Their resume" },
            ],
          },
          {
            label: "Something personal",
            hint: "Where they’re from, what they do for fun",
            ask: "What would you like to know?",
            personal: true,
          },
          { label: "How to reach them", tab: "contact" },
        ],
        // Answers that aren't in a thread. Each gets a tab of its own, with
        // a page of its own: /personal-from/.
        personal: [
          {
            id: "from",
            title: "Where they’re from",
            q: `where’s ${lower(me.first)} from?`,
            hint: "Their hometown, and home now",
            a: [`${me.first} grew up in Chicago and moved to ${me.place} in 2019.`],
          },
          {
            id: "fun",
            title: "For fun",
            q: `what does ${lower(me.first)} do for fun?`,
            hint: "Life outside work",
            a: [
              [
                "🏃 Runs a half marathon every spring.",
                "📷 Takes film photos of the city.",
                "🍜 Is always looking for the best ramen in town.",
              ],
            ],
          },
          {
            // Not listed in the card: a home prompt above names it, and Ask
            // can pick it.
            id: "coffee",
            title: "Coffee",
            q: `how does ${lower(me.first)} take their coffee?`,
            hidden: true,
            a: ["Black, from a pour-over, and never after 3 p.m."],
          },
        ],
        ui: {
          else: "Something else",
          elseLabel: "Something else: type your own question",
          send: "Ask",
          back: "Back",
          step: "{n} of {total}",
          followUp: "Ask a follow-up",
        },
      },

      // ---- "Something else": the reply to a question with no answer here ---
      // {question} is what the visitor asked: said to you where Ask's Worker
      // can ("Do you…?" for "Does Alex…?"), and as they typed it otherwise,
      // so it gets a line of its own.
      asked: {
        title: "Something else",
        q: "i have a different question",
        answer: `That one’s best asked to ${me.first} directly. Email it, or send a message on LinkedIn.`,
        mail: "Email this question",
        subject: "A question from your portfolio",
        email: `Hi ${me.first},\n\nA question from your portfolio:\n\n{question}\n\nThanks,\n[Your name]`,
        linkedin: "Message on LinkedIn",
        message: {
          label: "A message for LinkedIn",
          text: `Hi ${me.first}, a question from your portfolio:\n\n{question}\n\nThanks!`,
          copy: "Copy the message",
        },
      },

      // ---- The details panel on the right ---------------------------------
      panel: {
        progress: {
          title: "Progress",
          steps: [
            { tab: "globex", title: globex.title, when: `${globex.company} · ${globex.years}` },
            { tab: "acme", title: acme.title, when: `${acme.company} · ${acme.years}`, now: true },
          ],
        },
        outputs: {
          title: "Outputs",
          rows: [
            { label: "Resume", meta: "PDF", icon: "file", href: me.resume },
            { label: me.project.site, meta: "Site", icon: "globe", href: me.project.href },
          ],
        },
        // Context lists the links the open tab's answers use (none on the
        // home screen), then these rows.
        context: {
          title: "Context",
          fromAnswers: true,
          rows: [
            { label: "GitHub", meta: "Link", icon: "github", href: me.github },
            { label: "LinkedIn", meta: "Link", icon: "linkedin", href: me.linkedin },
            { label: "Email", meta: "Link", icon: "contact", href: `mailto:${me.email}` },
            { label: `${me.place} · Remote`, meta: "Based in", icon: "globe" },
          ],
        },
      },

      // ---- The account menu, at the bottom of the sidebar -----------------
      account: {
        initial: me.first.charAt(0),
        name: me.first,
        sub: `${me.place} · Remote`,
        label: "Account",
        clock: {
          me: `${me.first}, in ${me.place}`,
          zone: `${me.place} (ET)`,
          you: "You",
          ahead: "{n}h ahead of you",
          behind: "{n}h behind you",
          same: "Same time as you",
          moods: {
            morning: "Coffee first.",
            day: "Probably deep in a pull request.",
            evening: "Probably reviewing someone’s pull request.",
            late: "Probably asleep.",
          },
        },
        language: "Language",
        upgrade: { label: `Upgrade to ${me.first} Pro`, hire: `Hire ${me.first}`, tab: "contact" },
        logout: {
          label: "Log out",
          title: "See you next time.",
          text: `Thanks for stopping by. Here’s where to find ${me.first}:`,
          back: "Log back in",
        },
      },

      notFound: {
        title: "Page not found.",
        text: "There’s nothing at this address.",
        back: "Back to the portfolio",
      },

      // ---- The interface's own words --------------------------------------
      // The page's own labels and tooltips are in English already
      // (src/config/english-strings.ts): state only the ones you change. A
      // page in another language states them all (examples/ja.ts).
      strings: {
        // With Ask on, the reply past a visitor's {limit} questions for the
        // day. This one names you, and links to your "contact" thread.
        askLimited: `That’s the limit for today. Asking runs on a free service, so it’s capped at {limit} questions a day. Everything about ${me.first} is in the tabs, and [Contact](#contact) has how to reach them.`,
      },
    },
  },
} satisfies SiteConfig;
