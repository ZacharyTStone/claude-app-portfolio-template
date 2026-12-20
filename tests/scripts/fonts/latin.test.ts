/* The Latin fonts (scripts/fonts/latin.ts): each shared file is cut to its set and its axes, and the stylesheet asks
   it for those characters and weights and no others. Nothing is downloaded. */
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { test } from "node:test";
import fontverter from "fontverter";
import { Blob, Face } from "harfbuzzjs";
import { LATIN_FONTS, latinCharacters } from "../../../scripts/fonts/latin.ts";
import { charactersIn } from "../../../scripts/fonts/subset.ts";
import { ROOT } from "../../../src/site/repo.ts";

const fontsCss = readFileSync(join(ROOT, "src", "styles", "fonts.css"), "utf8");

/** The @font-face rule that loads the file. */
const fontFaceOf = (file: string): string | undefined =>
  fontsCss.match(/@font-face\s*{[^}]*}/g)?.find((rule) => rule.includes(`/${file.split("/").pop() ?? ""}"`));

/** A descriptor's value in a rule, as written: "400 900". */
const descriptor = (rule: string, name: string): string =>
  rule.match(new RegExp(`\\b${name}:\\s*([^;]*);`))?.[1]?.trim() ?? "";

/** "U+0020-007E" as [0x20, 0x7e], and "U+0131" as [0x131, 0x131]. */
function rangeOf(written: string): [number, number] {
  const [first = "", last = first] = written.replace(/^U\+/i, "").split("-");
  return [parseInt(first, 16), parseInt(last, 16)];
}

for (const latinFont of LATIN_FONTS) {
  const { file, cut, ranges } = latinFont;
  const font = readFileSync(join(ROOT, file));
  const fontFace = fontFaceOf(file) ?? "";

  test(`${file}: the stylesheet has an @font-face rule for it`, () => {
    assert.ok(fontFace);
  });

  test(`${file}: its unicode-range is the set it's cut to, so it's asked for no character it hasn't`, () => {
    const asked = descriptor(fontFace, "unicode-range")
      .split(/\s*,\s*/)
      .map(rangeOf);
    assert.deepEqual(asked, ranges);
  });

  test(`${file}: its weights are the range it's cut to`, () => {
    const { wght } = cut.axes;
    assert.ok(typeof wght === "object", "the font is cut to a range of weights");
    assert.equal(descriptor(fontFace, "font-weight"), `${wght.min} ${wght.max}`);
  });

  test(`${file}: it has every character of the set, and no other`, async () => {
    assert.deepEqual([...(await charactersIn(font))].sort(), latinCharacters(latinFont).sort());
  });

  test(`${file}: it's variable over the axes it's cut to a range of, and no others`, async () => {
    const face = new Face(new Blob(await fontverter.convert(font, "truetype")));
    const axes = Object.entries(face.getAxisInfos()).map(([tag, { min, max }]) => [tag, { min, max }]);
    const cutToARange = Object.entries(cut.axes).filter(([, axis]) => typeof axis === "object");
    assert.deepEqual(Object.fromEntries(axes), Object.fromEntries(cutToARange));
  });
}
