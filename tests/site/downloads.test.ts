/* Fetching a file `downloads` names (src/site/downloads.ts): what's taken
   as the file, what's refused, and what's tried once more. */
import assert from "node:assert/strict";
import { test } from "node:test";
import { fetchDownload } from "../../src/site/downloads.ts";
import type { Fetch } from "../../src/site/fetching.ts";

const ADDRESS = "https://docs.example.com/d/resume/export?format=pdf";
const PDF = new TextEncoder().encode("%PDF-1.7 a resume");
const NO_WAIT = 0;

/** A fetch that gives each answer in turn, and counts how often it's asked. */
function answering(...answers: Array<() => Response>) {
  let asked = 0;
  const fetch: Fetch = () => {
    const answer = answers[Math.min(asked, answers.length - 1)];
    asked += 1;
    return Promise.resolve(answer?.() ?? new Response(null, { status: 500 }));
  };
  return { fetch, asked: () => asked };
}

const pdf = () => new Response(PDF, { headers: { "content-type": "application/pdf" } });

test("the file is what the address answers with", async () => {
  const { fetch, asked } = answering(pdf);
  assert.deepEqual(await fetchDownload("/assets/resume.pdf", ADDRESS, fetch, NO_WAIT), PDF);
  assert.equal(asked(), 1);
});

test("a busy server is asked once more", async () => {
  const { fetch, asked } = answering(() => new Response(null, { status: 503 }), pdf);
  assert.deepEqual(await fetchDownload("/assets/resume.pdf", ADDRESS, fetch, NO_WAIT), PDF);
  assert.equal(asked(), 2);
});

test("a no is a no, said with the address", async () => {
  const { fetch, asked } = answering(() => new Response(null, { status: 404 }));
  await assert.rejects(fetchDownload("/assets/resume.pdf", ADDRESS, fetch, NO_WAIT), {
    message: `the answer was 404, at ${ADDRESS}`,
  });
  assert.equal(asked(), 1);
});

test("a web page in place of a file is a sign-in page, and refused", async () => {
  const signIn = () =>
    new Response("<!doctype html><title>Sign in</title>", { headers: { "content-type": "text/html" } });
  await assert.rejects(fetchDownload("/assets/resume.pdf", ADDRESS, answering(signIn).fetch, NO_WAIT), {
    message: `the answer was a web page, not the file: share it with anyone who has the link, at ${ADDRESS}`,
  });
  const page = await fetchDownload("/assets/resume.html", ADDRESS, answering(signIn).fetch, NO_WAIT);
  assert.match(new TextDecoder().decode(page), /Sign in/);
});

test("an empty file is refused", async () => {
  const empty = () => new Response(new Uint8Array(), { headers: { "content-type": "application/pdf" } });
  await assert.rejects(fetchDownload("/assets/resume.pdf", ADDRESS, answering(empty).fetch, NO_WAIT), {
    message: `the file was empty, at ${ADDRESS}`,
  });
});

test("a host that can't be reached is tried once more, then named", async () => {
  let asked = 0;
  const fetch: Fetch = () => {
    asked += 1;
    return Promise.reject(new TypeError("fetch failed"));
  };
  await assert.rejects(fetchDownload("/assets/resume.pdf", ADDRESS, fetch, NO_WAIT), {
    message: `docs.example.com couldn't be reached: fetch failed, at ${ADDRESS}`,
  });
  assert.equal(asked, 2);
});
