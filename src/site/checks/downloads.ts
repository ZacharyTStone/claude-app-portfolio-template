/* The checks of `downloads`: each file has a path of its own under
   /assets/, with an extension, and comes from an https address. */

import type { Site } from "../site.ts";
import { isHttpsAddress } from "./formats.ts";
import type { ProblemUnless } from "./reporting.ts";

const GUIDE = "docs/content.md#downloads";

/** "/assets/resume.pdf", "/assets/cv/resume.ja.pdf": a path under /assets/
    whose last part has a name and an extension, with no "." or ".." step,
    and nothing a link or a file name can't hold. */
const isDownloadPath = (path: string): boolean =>
  /^\/assets(\/[\w-][\w.-]*)*\/[\w-][\w.-]*\.[a-z0-9]+$/i.test(path) && !/\/\.{1,2}(\/|$)/.test(path);

export function checkDownloads({ config }: Site, problemUnless: ProblemUnless): void {
  for (const [path, address] of Object.entries(config.downloads ?? {})) {
    problemUnless(
      isDownloadPath(path),
      `downloads has "${path}", which isn't a file's path under /assets/: name it like "/assets/resume.pdf" (${GUIDE})`,
    );
    problemUnless(
      isHttpsAddress(address),
      `downloads["${path}"] is "${address}", which isn't an https address to fetch the file from (${GUIDE})`,
    );
  }
}
