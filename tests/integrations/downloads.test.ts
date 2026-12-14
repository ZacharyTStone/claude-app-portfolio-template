/* Writing the files `downloads` names into the build
   (src/integrations/downloads.ts): where each goes, what's said, and what
   stops the build. Fetching one is tests/site/downloads.test.ts. */
import assert from "node:assert/strict";
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";
import { DOWNLOADS_FIXTURE, downloadsFetch, writeDownloads } from "../../src/integrations/downloads.ts";
import type { Fetch } from "../../src/site/fetching.ts";

/** A logger that keeps what it's told. */
function logger() {
  const said: string[] = [];
  const log = {
    info: (message: string) => said.push(`info: ${message}`),
    warn: (message: string) => said.push(`warn: ${message}`),
    error: (message: string) => said.push(`error: ${message}`),
  };
  return { said, log };
}

const ADDRESS = "https://docs.example.com/d/resume/export?format=pdf";
const PDF = new TextEncoder().encode("%PDF-1.7 a resume");
const answersThePdf: Fetch = () =>
  Promise.resolve(new Response(PDF, { headers: { "content-type": "application/pdf" } }));

/** An empty build folder, removed after `use`. */
async function inABuild(use: (folder: string) => Promise<void>): Promise<void> {
  const folder = mkdtempSync(join(tmpdir(), "downloads-"));
  try {
    await use(folder);
  } finally {
    rmSync(folder, { recursive: true, force: true });
  }
}

test("each file is written at its path in the build, and said", () =>
  inABuild(async (folder) => {
    const { said, log } = logger();
    const problem = await writeDownloads({ "/assets/cv/resume.pdf": ADDRESS }, folder, answersThePdf, log);
    assert.equal(problem, undefined);
    assert.deepEqual(readFileSync(join(folder, "assets/cv/resume.pdf")), Buffer.from(PDF));
    assert.deepEqual(said, [`info: /assets/cv/resume.pdf is the copy at ${ADDRESS} (1 KB)`]);
  }));

test("a file that can't be fetched is what stops the build", () =>
  inABuild(async (folder) => {
    const refuses: Fetch = () => Promise.resolve(new Response(null, { status: 403 }));
    const problem = await writeDownloads({ "/assets/resume.pdf": ADDRESS }, folder, refuses, logger().log);
    assert.equal(problem, `/assets/resume.pdf couldn't be fetched: the answer was 403, at ${ADDRESS}`);
  }));

test("a download doesn't take the place of a file from public/", () =>
  inABuild(async (folder) => {
    mkdirSync(join(folder, "assets"));
    writeFileSync(join(folder, "assets/resume.pdf"), "the owner's own");
    const problem = await writeDownloads({ "/assets/resume.pdf": ADDRESS }, folder, answersThePdf, logger().log);
    assert.equal(
      problem,
      "/assets/resume.pdf is a file in public/ as well: remove it there, or download to another path",
    );
    assert.equal(readFileSync(join(folder, "assets/resume.pdf"), "utf8"), "the owner's own");
  }));

test(`without ${DOWNLOADS_FIXTURE}, each file is fetched over the network, and nothing is said of it`, () => {
  const { said, log } = logger();
  assert.equal(downloadsFetch({}, log), fetch);
  assert.deepEqual(said, []);
});

test(`with ${DOWNLOADS_FIXTURE}, each file is the one it names, which is said`, () =>
  inABuild(async (folder) => {
    const fixture = join(folder, "stand-in.pdf");
    writeFileSync(fixture, PDF);
    const { said, log } = logger();
    const fetchFiles = downloadsFetch({ [DOWNLOADS_FIXTURE]: fixture }, log);
    assert.deepEqual(said, [
      `warn: each download is ${fixture}, not the file its address gives, since ${DOWNLOADS_FIXTURE} names it`,
    ]);
    await writeDownloads({ "/assets/resume.pdf": ADDRESS }, folder, fetchFiles, log);
    assert.deepEqual(readFileSync(join(folder, "assets/resume.pdf")), Buffer.from(PDF));
  }));
