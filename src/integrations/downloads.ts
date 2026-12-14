/* Fetches the files `downloads` names once the pages are built, and writes
   each into the build at its path, so a site rebuilt each day serves a day-old
   copy at most. A build stops if one can't be fetched: a host then keeps
   the site it has, files and all, rather than putting up links to nothing.
   The dev server fetches none: its links to them find no file. */
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import type { AstroIntegration } from "astro";
import { fetchDownload } from "../site/downloads.ts";
import type { Fetch } from "../site/fetching.ts";
import type { LoadedSiteConfig } from "../site/load-site-config.ts";
import { ROOT } from "../site/repo.ts";
import type { Log } from "./in-place.ts";

const GUIDE = "docs/content.md#downloads";

/** The environment variable that names a file the build writes in place of
    each download, as the tests do, and a build with no way to the files'
    hosts can. */
export const DOWNLOADS_FIXTURE = "DOWNLOADS_FIXTURE";

/** How the build fetches the files: over the network, or, when
    DOWNLOADS_FIXTURE names a file, as that file, which it says. */
export function downloadsFetch(environment: NodeJS.ProcessEnv, log: Log): Fetch {
  const fixtureFile = environment[DOWNLOADS_FIXTURE];
  if (!fixtureFile) return fetch;
  log.warn(`each download is ${fixtureFile}, not the file its address gives, since ${DOWNLOADS_FIXTURE} names it`);
  const bytes = readFileSync(resolve(ROOT, fixtureFile));
  return () => Promise.resolve(new Response(bytes));
}

/** Writes each of `downloads` into the build in `outputFolder`, as `fetch`
    gets it. Gives why one couldn't be, or nothing. */
export async function writeDownloads(
  downloads: Record<string, string>,
  outputFolder: string,
  fetch: Fetch,
  log: Log,
): Promise<string | undefined> {
  for (const [path, address] of Object.entries(downloads)) {
    const file = resolve(outputFolder, `.${path}`);
    if (existsSync(file)) return `${path} is a file in public/ as well: remove it there, or download to another path`;
    const bytes = await fetchDownload(path, address, fetch).catch((error: unknown) =>
      error instanceof Error ? error.message : String(error),
    );
    if (typeof bytes === "string") return `${path} couldn't be fetched: ${bytes}`;
    mkdirSync(dirname(file), { recursive: true });
    writeFileSync(file, bytes);
    log.info(`${path} is the copy at ${address} (${Math.ceil(bytes.byteLength / 1024)} KB)`);
  }
  return undefined;
}

/** The Astro integration that writes the downloads of the config Astro was
    started with into the build. */
export function downloads({ config }: LoadedSiteConfig): AstroIntegration {
  return {
    name: "downloads",
    hooks: {
      "astro:build:done": async ({ dir, logger }) => {
        if (!config.downloads) return;
        const fetchFiles = downloadsFetch(process.env, logger);
        const problem = await writeDownloads(config.downloads, fileURLToPath(dir), fetchFiles, logger);
        if (!problem) return;
        logger.error(`${problem}. The build stops, and a host keeps the site it has (${GUIDE}).`);
        // Thrown, Astro would call it an unhandled error and print a stack under it.
        process.exit(1);
      },
    },
  };
}
