/* What a reply's yes or no has to be. A reply that's only "No" says nothing
   the lines do, and a "No" over lines that say no such thing is the
   model's own conclusion: "Can Alex work for a company in Japan?" answered
   "No" from a line saying Alex is based in New York. The check can't tell what a
   yes or a no answers; it can tell a reply that says nothing else, and a
   "No" from lines that never say no. */
import type { CheckedLanguage } from "./grounded.ts";

/** Why a reply's yes or no can't stand:
    - bare: it's all the reply says;
    - no: the reply says no, and the lines it's written from never do. */
export type YesOrNoFailure = "bare" | "no";

/** How each language says yes, no and not. A "no" the lines can be said to
    have is any negative in them: a check of words, which lets through a
    "No" from lines that say "not" of something else, as every "No" was
    let through before. */
const SAYING = {
  en: {
    yesOrNo: /^(?:yes|yeah|yep|no|nope)$/i,
    // "No," "No:" "Nope.", never "No one…" or "None…".
    opensWithNo: /^(?:no|nope)\b(?! one\b)/i,
    negative: /\b(?:no|not|never|none|nothing|neither|nor|without)\b|n't\b/i,
  },
  ja: {
    yesOrNo: /^(?:はい|いいえ|ええ|いや)$/,
    opensWithNo: /^いいえ/,
    // ない, ません, なく, せず, ずに: "isn't", "doesn't", "without".
    negative: /ない|ません|なく|せず|ずに/,
  },
} as const satisfies Record<CheckedLanguage, Record<string, RegExp>>;

// What's around a reply's words: its marks and spaces, in either language.
const MARKS = /[\s.,!?:;、。！？：…—-]+/gu;

const wordsOnly = (text: string): string => text.replace(MARKS, "");

/** Why `reply`'s yes or no can't stand, if it can't: `lines` are those it
    was written from, and `lang` the language it's in. */
export function yesOrNoFailure(reply: string, lines: string, lang: CheckedLanguage): YesOrNoFailure | undefined {
  const saying = SAYING[lang];
  if (saying.yesOrNo.test(wordsOnly(reply))) return "bare";
  if (saying.opensWithNo.test(reply.trim()) && !saying.negative.test(lines.replace(/’/g, "'"))) return "no";
  return undefined;
}
