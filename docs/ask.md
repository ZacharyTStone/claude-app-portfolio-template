# Ask (optional)

With Ask off, as a new site starts, a question typed into the site gets
the "Something else" reply: how to reach you, with the question in an
email and a LinkedIn message to copy. Everything else works the same on
any host, and there is no server code at all.

With Ask on, a small model on Cloudflare Workers AI answers a typed
question from what your site already says, and the page shows the lines it
answered from.

## How a question is answered

1. **It picks.** The model reads your answers, notes what the visitor
   wants to know, then names one of them, from a fixed list, and at most
   two of its lines (a sentence, an item of a list, a row of a card). A
   pick has to cover the question, so it's offered only the answers that
   name every tool, company or place the question names (all of them, for
   a question that names none): a near miss would read as a "no", and an
   answer that does name it isn't passed over for a nearer one that
   doesn't. With none to offer, it's still asked, to tell a rude question.
2. **It writes.** From those lines a second, small call answers the
   question as it was asked, in its own words, in a sentence or two: "Does
   Alex know React?" gets "Yes, Alex knows React.", not the row of the
   card React is in.
3. **The Worker checks.** Before anyone sees the reply, the Worker
   (`src/worker`) checks the names, numbers and addresses in it
   (`src/worker/ask/checks/grounded.ts`). Each has to be in the lines it
   was written from, their tab's name, your site's own question or your
   name, and never only in what the visitor typed, then or earlier in the
   chat. A reply that's only "Yes" or "No" is refused, and so is one that
   opens with "No" when its lines never say no in any way ("not", "never",
   "n't"; ない, ません): "No" to "Can Alex work for a company in Japan?"
   from a line saying Alex is based in New York is the model's guess. The check also refuses
   a reply with a character no reader can see, or a letter from a script
   the reply's language doesn't use. Any word with a dot (`t.me/x`,
   `Site.com/cv`) is an address the lines must have whole, and a
   number's unit ("5K") and a sentence's first word are checked too. A
   reply that fails is asked for once more, then thrown away: the lines
   are quoted as they are if they're sentences, and otherwise the page
   shows the whole answer.
4. **The page shows its source.** The reply is shown as text, 400
   characters at most, with the lines it was written from quoted under
   it, then a link to the tab they're in. Lines of more than 800
   characters together are too long to quote: the reply then has only the
   link.

A question is answered in the language it's written in, when that's
another of your site's: "Does Alex speak Spanish?" typed on the Japanese
page is picked from your English answers and replied to in English, with
your English lines under it, and a question in Japanese on the English page
the other way round (`src/worker/ask/question-language.ts`). Only the
question's script tells: most of its letters in kana or kanji is Japanese,
most in Latin letters is the language in Latin letters, so "Reactの経験は？"
is Japanese. Two of your languages in the same script (English and Spanish)
aren't told apart, and a question in neither keeps the page's. The log's
`lang` says which language a question was answered in when it wasn't the
page's.

### Follow-ups

A question asked in a chat comes with the one or two before it, so "and
at Globex?" or "how long was that?" is read as the visitor means it. The
page sends each earlier question with the id of the answer it was shown
(in a tab of your site, its answers down to the one being read), never
the reply's text, and the Worker reads that answer from your site's own
`ask.json` (`src/worker/ask/earlier.ts`). The picker is told the earlier
questions as the visitor's messages, and the answers they were shown in
your words; the reply's writer is told the earlier questions too. Nothing
else changes: a pick still has to cover the question as it was typed, and
the reply's names and numbers still have to be in the lines it was written
from. A name only an earlier question has is the visitor's, as it is in
the question, and a reply with it is thrown away.

Only a question the visitor was shown an answer for is passed on. One that
got "Something else" left them nothing to read, and a picker told of it
was drawn off what was asked next: "Can Alex do backend?" after "Does Alex
know Spanish?" was answered from the wrong tab, and rightly when asked
alone. So the question after it is asked as if it came alone, and "what
about French?" there is read without the Spanish before it. The same goes
for a chat saved before follow-ups, whose questions have no id. The log's
`after` lists the answers a question was read after.

### A pick that names the wrong answer

The picker says in a sentence what the visitor wants to know and which
lines say it, then gives an answer's id. A small model can read the right
lines and give another answer's id: asked "Can Alex do backend?", one
thought "acme.3 says Alex builds the services, each with its own
database", which is a line of the Skills tab and nowhere in `acme.3`, and
the visitor was shown `acme.3`. So when that sentence repeats six or more
words in a row of a line of your site, and the line is in one other answer
than the one named and not in the one named, the visitor is shown the
answer the line is in, and the reply is made from that line
(`src/worker/ask/meant.ts`). Whatever is shown is still your site's own
answer, and one that names what the question names. The log line then has
`misnamed`, the id the picker gave. A sentence in the model's own words
moves nothing: the pick stands, right or wrong.

No good fit, or Ask over its limits, and the reply is "Something else".
There the visitor's question goes into the email and the message the page
offers, and on a site with the
[contact form](contact-form.md#a-question-ask-cant-answer), into the
form, which the reply's first link opens. One more small call
says it to you ("Do you…?" for "Does Alex…?"), and its wording is used
only if the Worker finds it the same question, give or take who it is
about and a spelling fixed in a word of five letters or more ("pinapple"
written "pineapple"); otherwise the question goes in as it was typed.
Only a question answered in English is said to you this way: in any
other language it goes in as it was typed, and no call is made.

### What isn't checked

Everything the models read of your site (your answers, and on a site with
a [Writing tab](writing.md) the titles of your posts the build fetched)
is given to them as the site's text, with the instruction to treat none of
it as instructions, as the visitor's question is. A fetched title is kept
with no hidden or reordering characters in it, so a feed can't slip in
words a reader wouldn't see. A title is still words someone else's server
sent, and a model can still be swayed by them; the checks below hold all
the same.

The reply's ordinary words are not checked, and neither is what the check
can't tell from one: a name in kana or kanji, a number in kanji. So a
claim written entirely in ordinary lower-case words is not caught by this
design. Keeping to what the lines say is only the model's instruction
(`src/worker/ask/prompts/reply.ts`), so a reply can still put something
wrongly: "Yes" where the lines mean no, or "No" from lines that say "not"
of something else. That is why the page
quotes the lines under every reply: what your site itself says is beside
what the model made of it.

A follow-up that names nothing ("how long?") is covered by any answer, so
which answer it gets rests on how the picker reads the questions before
it; what the reply may say is checked all the same.

The check reads English and Japanese. A question answered in another
language gets no written reply: the lines are quoted.

### Questions it turns away

Before either model, a question with a word no question about someone
needs (an obscenity, a sexual word or a slur, in English or Japanese:
`src/worker/ask/crude.ts`) is turned away at once, at no cost: a crude
word on its own can pass Llama Guard, which looks for harm. Then two
models read every question. The picker flags a rude one (one that mocks or puts you down
included, though a fair question about your weaknesses isn't), a crude
or sexual word on its own, or one that tries to give it other orders,
and Llama Guard reads each question too. The page replies to a question
turned away with `askUnkind` ("Hey, that’s not very nice! …") in place of
the ways to reach you. Any of these blocks that visitor's
address from Ask for an hour
(`ASK_BLOCK_HOURS`), or until midnight UTC if that comes first: an
address can be a whole office's, and a model can be wrong about a
question.

## Write answers Ask can use

Ask finds what your site says, so write full sentences that make sense on
their own ("Alex joined Acme in 2024", not "Joined in 2024"), and state the
facts people ask about (dates, titles, tools) somewhere in words. A
picture is an illustration: Ask reads only its caption, so a fact belongs
in the answer's text too. A link card is a label Ask reads and never
quotes, but for the Writing tab's: each post's title there is a line Ask
may quote, as it quotes your sentences
([Writing](writing.md#ask-and-llmstxt)). A part of your GitHub history is
a label too, of what GitHub counts
([GitHub history](github-history.md#ask-and-llmstxt)).

## Turning it on

First check which plan your Cloudflare account is on:
[What Ask can cost](#what-ask-can-cost).

1. In `site.config.ts`, set `ask: { role: "a software engineer" }`, with
   who you are in a few words. It needs `host: "cloudflare"`.
2. In `wrangler.jsonc`, uncomment the Worker's block, the two lines
   marked "Worker" in `"assets"`, and the Ask block. (A site with the
   [contact form](contact-form.md) on has the Worker's already.)
3. Set a salt for hashing visitors' addresses:
   `npm run wrangler -- secret put ASK_SALT`. Without it, a salt anyone
   can read in the code is used ([Security](security.md#ask)).
4. Deploy (`npm run deploy`, or a push to a connected repo). Workers AI,
   the rate limit and the Durable Object are set up from `wrangler.jsonc`.

To pause it without a code change, set `ASK_ENABLED` to `"false"` in
`wrangler.jsonc` and deploy.

## Reading what it did

One line is logged per question, under the Worker's Observability tab:
which answer was picked and what it cost in Neurons, or why the question
was turned away, and how long it took: `pickMs` for the pick, `ms` for
the whole request in the Worker. A reply the page waited long for with a
short `ms` spent its time outside the Worker. The visitor's address is never logged, and Cloudflare's
own line for each request, which has it among the headers, is off
(`invocation_logs` in `wrangler.jsonc`). What was asked,
what the model made of it and what was sent back are logged only if you
set `ASK_LOG_QUESTIONS` to `"true"`; if you do, say so on your site. With
it on, the `thought` in a line tells you why Ask answered as it did. A
line with `misnamed` is a pick that named one answer and read another
([above](#a-pick-that-names-the-wrong-answer)).

To see how well it picks, put questions about you in
`tests/ask-questions.json`, raise `ASK_VISITOR_LIMIT` above their number,
and run the eval (`tests/ask-eval.ts`) against your site:

```sh
node tests/ask-eval.ts https://your-site.example
```

A follow-up there has `earlier` too, the turns before it as the page
sends them: `[{ "question": "What has Alex shipped at Acme?", "id":
"acme.2" }]`.

It prints each reply the model wrote with the lines it was written from,
to read one against the other. The questions that should be blocked run
last, and block your address for an hour.

## What Ask can cost

Ask keeps count of what the day's questions cost. Each question makes two
model calls (the pick with GLM-4.7-Flash, and Llama Guard), a third when
the pick is slow and asked for again, and then one or two more to write a
reply, or one to say a question with no answer to you. The calls are kept
small: the picker may write 512 tokens, the reply's writer 320 a try, two
tries at most, the question said to you 120, and Llama Guard 10. Each reports the tokens it used, and the Worker prices them in
Neurons. Past `ASK_DAILY_NEURONS` (9,000, inside Workers AI's free 10,000
a day) no more are asked until midnight UTC. What one question costs
depends on how much your site says, since the model reads every answer,
the Writing tab's titles among them: each log line has it, as `neurons`.
A question still being answered is
counted at the most one has cost, so a burst of them takes the day past
its budget by one question's cost at most.

The site also takes at most 200 questions a day (`ASK_DAILY_LIMIT`), and
no hour more than a third of them (67 of 200), so a flood ends Ask for the
rest of that hour, not of the day. One visitor may ask 10 a minute and 30
a day (`ASK_VISITOR_LIMIT`), and the addresses of one network (an IPv4
/24, an IPv6 /48) twice that between them. A visitor is an address, so a
browser that asks over both IPv4 and IPv6 is two. All of these are set
in `wrangler.jsonc`, and the Worker's defaults are in
`src/worker/settings.ts`.

The same question can take the model two seconds or ten. A pick that
hasn't come after 3 seconds is asked for once more, beside the first
call, and whichever comes first is the pick: both calls are paid for, the
one not waited for as if it wrote all it may. A pick that neither call
has made after 9 seconds counts as an error, and the visitor gets the
"Something else" reply, though your site may well say what they asked:
the log line has `error: "timeout"`. The reply after a pick is written in
what's left of 12 seconds, five at most, and one that isn't written in
time is quoted instead: the page gives up on `/ask` after 14
(`src/worker/ask/pick.ts`, `src/worker/ask/handler.ts`).

Ask fails closed. With the rate limiter, the Durable Object or a model
missing or failing, no model is called, and the visitor gets the
"Something else" reply.

Those limits are the Worker's own. What happens to whatever they don't
cover depends on the Cloudflare plan your account is on:

- **Workers Free (recommended): nothing can be charged.** Past a limit,
  Cloudflare refuses instead of billing: 100,000 Worker requests a day,
  10,000 Neurons a day, and the Durable Object's free limits. A refused
  question gets the "Something else" reply, and the pages keep loading,
  because requests for files are free, unlimited and never run the Worker.
- **Workers Paid: the same flood is billed, and no account setting caps
  it.** Workers AI costs $0.011 per 1,000 Neurons past 10,000 a day,
  counted across the whole account: Ask stops at its own budget, but
  shares that allowance with everything else in the account. Worker
  requests (every `/ask`, and every address that isn't a file) cost $0.30
  per million past 10 million a month, and Durable Object requests past
  the plan's are billed too. Cloudflare's budget alerts only send an
  email, a day later.

If your account is on Workers Paid, make a charge impossible in one of two
ways:

1. **Give the site a free account of its own.** In the Cloudflare
   dashboard, **Accounts → Create Account** adds a Free account under the
   same login (up to five, once your login is a week old). Switch to it
   before you connect the repo, or deploy to it from your machine:

   ```sh
   CLOUDFLARE_ACCOUNT_ID=<the new account's id> npm run deploy
   ```

2. **Or leave Ask off.** Then there is no Worker at all, every request is
   for a file, and those are free on every plan.

If you run Ask in a paid account anyway, keep `ASK_DAILY_NEURONS` at 9,000
or less and set a $1 budget alert (**Manage Account → Billing → Billable
Usage**), so that you at least hear about it.

## Rules at the edge

Ask's limits count visitors by their address, so someone with many
addresses could use up the site's day of questions.
[Turnstile](security.md#turnstile) stops that: each question then needs
a token that says a person asked it, checked before it's counted.

Ask's limits are checked by the Worker, so a request it turns away has
still run it, and so has every address that isn't a file. On Workers Free
those use up the 100,000 requests a day, after which Ask and the 404 page
stop until midnight UTC (your pages keep loading); on Workers Paid they
are billed. Two rules on your domain's zone turn the commonest of that
traffic away before the Worker runs. Both are free, and both are set in
the Cloudflare dashboard, under **Security → Security rules**. They name
the [contact form](contact-form.md)'s `/contact` beside `/ask`, since the
Worker answers both: a site with only one of them loses nothing by
leaving the other in.

1. **A rate limiting rule** (the Free plan has one), for a flood of
   questions from one address:

   - When incoming requests match:
     `(http.request.uri.path in {"/ask" "/contact"})`
   - With the same characteristics: IP
   - When rate exceeds: 5 requests per 10 seconds
   - Then take action: Block, for 10 seconds

2. **A custom rule**, action Block, for requests the site has no use for:
   anything but a `POST` to `/ask` and `/contact`, anything but `GET` or
   `HEAD` to the rest, and the paths scanners try.

   ```txt
   (http.request.uri.path in {"/ask" "/contact"} and http.request.method ne "POST")
   or (not (http.request.uri.path in {"/ask" "/contact"}) and not (http.request.method in {"GET" "HEAD"}))
   or (http.request.uri.path contains ".php")
   or (http.request.uri.path contains "/wp-")
   or (http.request.uri.path contains "/.env")
   or (http.request.uri.path contains "/.git")
   or (http.request.uri.path contains "/cgi-bin/")
   ```

A site served under a path has that path before `/ask` and `/contact` in
both rules.
**Security → Events** shows what each rule has matched.
