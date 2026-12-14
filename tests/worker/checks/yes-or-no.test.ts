/* What a reply's yes or no has to be (src/worker/ask/checks/yes-or-no.ts):
   never all the reply says, and a "No" only from lines that say no in some
   way. Each table is a rule, and each row a reply. */
import assert from "node:assert/strict";
import type { CheckedLanguage } from "../../../src/worker/ask/checks/grounded.ts";
import { yesOrNoFailure, type YesOrNoFailure } from "../../../src/worker/ask/checks/yes-or-no.ts";
import { eachRow } from "../rows.ts";

type Row = { reply: string; lines: string; lang: CheckedLanguage; failure?: YesOrNoFailure };

const PLACE_EN = "Alex is based in New York, and has worked with teams in Europe and Asia for four years.";
const PLACE_JA = "ニューヨークを拠点に、ヨーロッパとアジアのチームと4年間一緒に働いています。";
const LOOKING_JA =
  "良いお話があれば、いつでもお聞きしたいと考えています。なお、現在は積極的に転職活動をしているわけではありません。";
const LOOKING_EN = "Alex is always open to hearing about the right role, though Alex isn’t actively looking.";
const WORK_AUTHORIZATION = "Alex is a US citizen, free to work for any company in the US.";

const check = ({ reply, lines, lang, failure }: Row) => assert.equal(yesOrNoFailure(reply, lines, lang), failure);
const named = ({ reply, lang }: Row) => `${lang}: ${reply}`;

eachRow(
  "a yes or a no alone says nothing the lines do",
  [
    { reply: "いいえ。", lines: PLACE_JA, lang: "ja", failure: "bare" },
    { reply: "はい", lines: PLACE_JA, lang: "ja", failure: "bare" },
    { reply: "No.", lines: LOOKING_EN, lang: "en", failure: "bare" },
    { reply: "Yes!", lines: PLACE_EN, lang: "en", failure: "bare" },
    { reply: " nope ", lines: LOOKING_EN, lang: "en", failure: "bare" },
  ],
  named,
  check,
);

eachRow(
  "a no from lines that never say no is the model's own",
  [
    { reply: "いいえ、ニューヨークを拠点に働いています。", lines: PLACE_JA, lang: "ja", failure: "no" },
    { reply: "No, Alex is based in New York.", lines: PLACE_EN, lang: "en", failure: "no" },
    {
      reply: "No: Alex is a US citizen, free to work for any company in the US.",
      lines: WORK_AUTHORIZATION,
      lang: "en",
      failure: "no",
    },
  ],
  named,
  check,
);

eachRow(
  "a no from lines that say no, a yes with more, or no yes or no at all stands",
  [
    { reply: "いいえ、現在は積極的に転職活動をしているわけではありません。", lines: LOOKING_JA, lang: "ja" },
    { reply: "No, Alex isn't actively looking, but is open to the right role.", lines: LOOKING_EN, lang: "en" },
    { reply: "Yes, Alex has worked with teams in Europe and Asia for four years.", lines: PLACE_EN, lang: "en" },
    { reply: "Alex is a US citizen, free to work for any company in the US.", lines: WORK_AUTHORIZATION, lang: "en" },
    { reply: "ニューヨークを拠点に、ヨーロッパとアジアのチームと4年間働いています。", lines: PLACE_JA, lang: "ja" },
    { reply: "No one else on the team has shipped an Android app.", lines: PLACE_EN, lang: "en" },
    { reply: "None of Alex's work is in Java.", lines: PLACE_EN, lang: "en" },
    { reply: "Notably, Alex works with teams in Asia.", lines: PLACE_EN, lang: "en" },
  ],
  named,
  check,
);
