/* Noto Sans JP's @font-face rules, which `npm run fonts` writes to src/styles/japanese-fonts.css. The font is cut
   in two: what the Japanese page shows before a tab is opened, which the page preloads, and the rest, which a
   tab's text loads, or the script once the page has loaded (src/app/fonts.ts). Each rule's unicode-range is
   exactly its file's characters, and no two share one: a browser downloads every file whose range has a
   character it's waiting for, so ranges that overlapped would load both at once. */
import { format, resolveConfig } from "prettier";
import type { Cut } from "./subset.ts";

/** The stylesheet, from the repo's root. Each site's own (scripts/shared-files.json), as its fonts are. */
export const JAPANESE_STYLESHEET = "src/styles/japanese-fonts.css";

/** The folder public/ is served from: a file in it is at its path without it. */
const PUBLIC_FOLDER = "public";

/** A face of the font: its file, from the repo's root, how it was cut, and its characters. */
export type Face = { file: string; cut: Cut; characters: string[] };

const HEADER = `/* Written by \`npm run fonts\` (scripts/fonts/stylesheet.ts) from the built Japanese page: don't edit it.
   Noto Sans JP in two files, each with only its own characters: what the Japanese page shows before a tab is
   opened, which it preloads, and the rest, which loads once the page has. */
`;

/** The stylesheet for these faces, formatted as the repo's other stylesheets are. A face with no characters
    has no rule: a unicode-range can't be empty. */
export async function japaneseStylesheet(faces: Face[], root: string): Promise<string> {
  const rules = faces.filter((face) => face.characters.length > 0).map(fontFace);
  const path = `${root}/${JAPANESE_STYLESHEET}`;
  return format(HEADER + rules.join(""), { ...(await resolveConfig(path)), filepath: path });
}

function fontFace({ file, cut, characters }: Face): string {
  return `@font-face {
  font-family: "Noto Sans JP Subset";
  src: url("${file.slice(PUBLIC_FOLDER.length)}") format("woff2");
  font-weight: ${weightsOf(cut)};
  font-style: normal;
  font-display: swap;
  unicode-range: ${unicodeRange(characters)};
}
`;
}

/** The weights the face is cut to, as its rule gives them: "300 900", or "400". */
function weightsOf({ axes }: Cut): string {
  const weight = axes["wght"];
  if (weight === undefined) throw new Error("A Japanese face is cut with no weight axis to say its weights from.");
  return typeof weight === "number" ? `${weight}` : `${weight.min} ${weight.max}`;
}

/** The characters as a unicode-range, each run of code points one after another as one range: "U+3001-3002,
    U+300C". */
export function unicodeRange(characters: string[]): string {
  const codePoints = [...new Set(characters.map((character) => character.codePointAt(0) ?? 0))].sort((a, b) => a - b);
  const runs: [number, number][] = [];
  for (const codePoint of codePoints) {
    const run = runs.at(-1);
    if (run && run[1] === codePoint - 1) run[1] = codePoint;
    else runs.push([codePoint, codePoint]);
  }
  return runs.map(([first, last]) => (first === last ? hex(first) : `${hex(first)}-${hex(last).slice(2)}`)).join(", ");
}

const hex = (codePoint: number): string => `U+${codePoint.toString(16).toUpperCase().padStart(4, "0")}`;
