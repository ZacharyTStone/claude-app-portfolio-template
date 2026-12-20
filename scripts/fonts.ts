/* The fonts the site ships cut down: the Latin fonts to fixed sets of characters (scripts/fonts/latin.ts),
   and, for a site with a Japanese page, the Japanese fonts to the characters the page uses: the sans in two
   files, what the page shows before a tab is opened and the rest, with their @font-face rules
   (scripts/fonts/stylesheet.ts).

     npm run fonts          cut each from its source, and write it over the one in public/
     npm run fonts:check    fail if a font lacks a character it has to have

   For the Japanese fonts both read the built pages, so run `npm run build` first, and again after a rebuild.
   Only the rebuild downloads anything (scripts/fonts/source.ts). The Latin fonts are the same on every site,
   so a site never needs to cut them: the template does, and an update brings them. */
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { parseArgs } from "node:util";
import config from "../site.config.ts";
import { ACTIVITY_STRING_NAMES, EMPTY_WRITING_STRING_NAMES, WRITING_STRING_NAMES } from "../src/config/strings.ts";
import { OUTPUT, ROOT } from "../src/site/repo.ts";
import { makeSite } from "../src/site/site.ts";
import {
  builtPagesIn,
  firstScreenCharacters,
  isJapaneseLanguage,
  sansCharacters,
  serifCharacters,
  type BuiltPages,
} from "./fonts/characters.ts";
import { LATIN_FONTS, latinCharacters } from "./fonts/latin.ts";
import { downloaded, NOTO_SANS_JP, NOTO_SERIF_JP, sourceFont, type SourceFont } from "./fonts/source.ts";
import { JAPANESE_STYLESHEET, japaneseStylesheet } from "./fonts/stylesheet.ts";
import { charactersIn, cutFont, type Cut } from "./fonts/subset.ts";

/** One of the font files, and what it's cut from. */
type CutFont = {
  /** Where the cut-down font is kept, from the repo's root. */
  file: string;
  source: SourceFont;
  /** Its weights match its @font-face rule's (src/styles/fonts.css). */
  cut: Cut;
  /** The characters it has to have. */
  characters: string[];
  /** Which they are, as the check's lines say it: "used by the Japanese text". */
  charactersAre: string;
};

/** Kerning, and the spacing of Japanese punctuation and kana: palt, which the stylesheet turns on
    (src/styles/japanese.css), and halt. */
const JAPANESE_FEATURES = ["kern", "palt", "halt"];

const FONTS_FOLDER = "public/assets/fonts";

/** The weights the Latin text is in too (scripts/fonts/latin.ts). */
const SANS_CUT: Cut = { axes: { wght: { min: 400, max: 700 } }, features: JAPANESE_FEATURES };

/** Inside node_modules, which every site ignores and `npm ci` empties. */
const SOURCE_FONTS_KEPT_IN = join(ROOT, "node_modules", ".cache", "fonts");

async function main(): Promise<void> {
  const { values } = parseArgs({ options: { check: { type: "boolean", default: false } } });
  const cutOrCheck = values.check ? check : rebuild;
  for (const font of LATIN_FONTS) {
    await cutOrCheck({ ...font, characters: latinCharacters(font), charactersAre: "of its set" });
  }
  const japanese = japaneseFonts();
  if (!japanese) return;
  for (const font of [...japanese.sans, japanese.serif]) await cutOrCheck(font);
  const stylesheet = await japaneseStylesheet(japanese.sans, ROOT);
  (values.check ? checkStylesheet : writeStylesheet)(stylesheet);
}

/** The Japanese fonts, with the characters the built Japanese page needs of each: the sans in its two files,
    and the serif. None on a site without a Japanese page. */
function japaneseFonts(): { sans: CutFont[]; serif: CutFont } | null {
  const siteHasJapanesePage = Object.keys(config.languages).some(isJapaneseLanguage);
  if (!siteHasJapanesePage) {
    console.log("No Japanese page, so no Japanese fonts.");
    return null;
  }
  const pages = builtJapanesePages();
  return {
    sans: sansFiles(pages),
    serif: {
      file: `${FONTS_FOLDER}/noto-serif-jp.woff2`,
      source: NOTO_SERIF_JP,
      cut: { axes: { wght: 400 }, features: JAPANESE_FEATURES },
      characters: serifCharacters(pages),
      charactersAre: "used by the Japanese in the serif",
    },
  };
}

/** Noto Sans JP's two files: what the Japanese page shows before a tab is opened, which the page preloads, and
    the rest of what its text needs. */
function sansFiles(pages: BuiltPages): CutFont[] {
  const sans = sansCharacters(pages, wordingNotShownYet());
  const firstScreen = firstScreenCharacters(pages, sans);
  const isOnFirstScreen = new Set(firstScreen);
  const sansFile = { source: NOTO_SANS_JP, cut: SANS_CUT };
  return [
    {
      ...sansFile,
      file: `${FONTS_FOLDER}/noto-sans-jp.woff2`,
      characters: firstScreen,
      charactersAre: "the Japanese page shows before a tab is opened",
    },
    {
      ...sansFile,
      file: `${FONTS_FOLDER}/noto-sans-jp-more.woff2`,
      characters: sans.filter((character) => !isOnFirstScreen.has(character)),
      charactersAre: "of the rest of the Japanese text",
    },
  ];
}

/** The Japanese wording of the parts a build leaves out while they have nothing to show: the Writing tab
    before the first post, the panel's activity before the first repo. A later build shows them, a daily
    rebuild without anyone at hand among them, so the fonts are cut for them now, and the check asks for them. */
function wordingNotShownYet(): string {
  const site = makeSite(config);
  const names = [
    ...(site.config.writing ? [...WRITING_STRING_NAMES, ...EMPTY_WRITING_STRING_NAMES] : []),
    ...(site.config.activity ? ACTIVITY_STRING_NAMES : []),
  ];
  const japaneseCodes = site.codes.filter(isJapaneseLanguage);
  return japaneseCodes.flatMap((code) => names.map((name) => site.language(code).strings[name] ?? "")).join(" ");
}

function builtJapanesePages(): BuiltPages {
  const outputFolder = join(ROOT, OUTPUT);
  const pages = existsSync(outputFolder) ? builtPagesIn(outputFolder) : undefined;
  if (!pages) throw new Error(`The Japanese page isn't in ${OUTPUT}/ yet: run \`npm run build\` first.`);
  return pages;
}

/** Cuts the font from its source and writes it over its file. */
async function rebuild(font: CutFont): Promise<void> {
  const whole = await sourceFont(font.source, { cacheFolder: SOURCE_FONTS_KEPT_IN, download: downloaded });
  const cut = await cutFont(whole, font.characters, font.cut);
  writeFileSync(join(ROOT, font.file), cut);
  console.log(`${font.file}: ${font.characters.length} characters, ${cut.byteLength.toLocaleString("en-US")} bytes`);
}

function writeStylesheet(stylesheet: string): void {
  writeFileSync(join(ROOT, JAPANESE_STYLESHEET), stylesheet);
  console.log(`${JAPANESE_STYLESHEET}: the two files' characters as their unicode-ranges`);
}

/** Says whether the stylesheet gives each file of the sans exactly its characters, and fails the run if not. */
function checkStylesheet(stylesheet: string): void {
  const path = join(ROOT, JAPANESE_STYLESHEET);
  if (existsSync(path) && readFileSync(path, "utf8") === stylesheet) {
    console.log(`${JAPANESE_STYLESHEET} gives each file of the sans its characters`);
    return;
  }
  console.log(`${JAPANESE_STYLESHEET} is out of date — run \`npm run fonts\``);
  process.exitCode = 1;
}

/** Says whether the font's file has a glyph for every character it needs, and fails the run if it doesn't. */
async function check(font: CutFont): Promise<void> {
  const path = join(ROOT, font.file);
  if (!existsSync(path)) {
    console.log(`${font.file} isn't there — run \`npm run fonts\``);
    process.exitCode = 1;
    return;
  }
  const inFont = await charactersIn(readFileSync(path));
  const missing = font.characters.filter((character) => !inFont.has(character));
  if (missing.length === 0) {
    console.log(`${font.file} has all ${font.characters.length} characters ${font.charactersAre}`);
    return;
  }
  console.log(`${font.file} is missing ${missing.join("")} — run \`npm run fonts\``);
  process.exitCode = 1;
}

main().catch((error: Error) => {
  console.error(error.message);
  process.exitCode = 1;
});
