/* Noto Sans JP's stylesheet (scripts/fonts/stylesheet.ts): each file's characters as its unicode-range, and the
   repo's own stylesheet as npm run fonts last wrote it. Nothing is downloaded. */
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { test } from "node:test";
import { charactersIn } from "../../../scripts/fonts/subset.ts";
import { JAPANESE_STYLESHEET, japaneseStylesheet, unicodeRange } from "../../../scripts/fonts/stylesheet.ts";
import { ROOT } from "../../../src/site/repo.ts";

const CUT = { axes: { wght: { min: 300, max: 900 } }, features: [] };

test("a run of code points one after another is one range, and one on its own is itself", () => {
  assert.equal(unicodeRange(["あ", "い", "ぃ", "本", "ア"]), "U+3042-3044, U+30A2, U+672C");
});

test("a character given twice is in the range once", () => {
  assert.equal(unicodeRange(["本", "本"]), "U+672C");
});

test("each face has its file's address, its weights and its characters, and a face with none has no rule", async () => {
  const stylesheet = await japaneseStylesheet(
    [
      { file: "public/assets/fonts/first.woff2", cut: CUT, characters: ["あ", "い"] },
      { file: "public/assets/fonts/empty.woff2", cut: CUT, characters: [] },
      { file: "public/assets/fonts/more.woff2", cut: CUT, characters: ["本"] },
    ],
    ROOT,
  );
  const rules = stylesheet.match(/@font-face\s*{[^}]*}/g) ?? [];
  assert.equal(rules.length, 2);
  assert.match(rules[0] ?? "", /src: url\("\/assets\/fonts\/first\.woff2"\) format\("woff2"\);/);
  assert.match(rules[0] ?? "", /font-weight: 300 900;/);
  assert.match(rules[0] ?? "", /unicode-range: U\+3042, U\+3044;/);
  assert.match(rules[1] ?? "", /unicode-range: U\+672C;/);
});

/** The repo's stylesheet's rules, each as its file's name and its unicode-range's code points. */
const faces = (readFileSync(join(ROOT, JAPANESE_STYLESHEET), "utf8").match(/@font-face\s*{[^}]*}/g) ?? []).map(
  (rule) => ({
    file: rule.match(/url\("\/([^"]+)"\)/)?.[1] ?? "",
    codePoints: (rule.match(/unicode-range:([^;]*);/)?.[1] ?? "").split(",").flatMap((written) => {
      const [first = "", last = first] = written.trim().replace(/^U\+/i, "").split("-");
      const [from, to] = [parseInt(first, 16), parseInt(last, 16)];
      return Array.from({ length: to - from + 1 }, (_, nth) => from + nth);
    }),
  }),
);

test("the repo's faces share no character, so a browser never loads two files for one", () => {
  const all = faces.flatMap((face) => face.codePoints);
  assert.equal(new Set(all).size, all.length);
});

test("each of the repo's faces is asked only for characters its file has", async () => {
  for (const { file, codePoints } of faces) {
    const inFont = await charactersIn(readFileSync(join(ROOT, "public", file)));
    const missing = codePoints.map((codePoint) => String.fromCodePoint(codePoint)).filter((c) => !inFont.has(c));
    assert.deepEqual(missing, [], `${file} lacks what its unicode-range names`);
  }
});
