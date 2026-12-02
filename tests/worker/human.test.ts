/* Turnstile's check on the Worker's side (src/worker/lib/human.ts): with
   the secret, a request goes on only with a token Cloudflare says is good;
   without it, every request does, and Cloudflare is asked nothing. */
import assert from "node:assert/strict";
import { test } from "node:test";
import { MAX_TURNSTILE_TOKEN_LENGTH, TURNSTILE_SITEVERIFY } from "../../src/contracts/turnstile.ts";
import { isHuman } from "../../src/worker/lib/human.ts";
import type { Fetch } from "../../src/worker/lib/http.ts";
import { VISITOR_ADDRESS_HEADER } from "../../src/worker/lib/visitor.ts";

const SECRET = "0x4AAAAAAAthe-site-secret";
const TOKEN = "a-token-from-the-page";
const ADDRESS = "203.0.113.7";
const request = new Request("https://site.example/ask", { headers: { [VISITOR_ADDRESS_HEADER]: ADDRESS } });

/** Cloudflare, stood in for: it says `verdict` (or throws it), and keeps
    what it was asked. */
function cloudflare(verdict: unknown, status = 200) {
  const asked: Array<{ address: string; body: string }> = [];
  const fetch: Fetch = async (address, init) => {
    asked.push({ address, body: String(init.body) });
    if (verdict instanceof Error) throw verdict;
    return Response.json(verdict, { status });
  };
  return { fetch, asked };
}

test("without the secret every request goes on, and Cloudflare is asked nothing", async () => {
  const { fetch, asked } = cloudflare({ success: false });
  assert.equal(await isHuman({ secret: undefined, token: null, request }, fetch), true);
  assert.deepEqual(asked, []);
});

test("with it, a request without a token, or with one too long to be one, is turned away unasked", async () => {
  const { fetch, asked } = cloudflare({ success: true });
  for (const token of [null, "", "x".repeat(MAX_TURNSTILE_TOKEN_LENGTH + 1)]) {
    assert.equal(await isHuman({ secret: SECRET, token, request }, fetch), false);
  }
  assert.deepEqual(asked, []);
});

test("a token Cloudflare says is good lets the request on: it's asked with the secret, the token and the visitor's address", async () => {
  const { fetch, asked } = cloudflare({ success: true, hostname: "site.example" });
  assert.equal(await isHuman({ secret: SECRET, token: TOKEN, request }, fetch), true);
  assert.deepEqual(asked, [
    {
      address: TURNSTILE_SITEVERIFY,
      body: new URLSearchParams({ secret: SECRET, response: TOKEN, remoteip: ADDRESS }).toString(),
    },
  ]);
});

test("a token Cloudflare says isn't good, an answer that isn't a 2xx or JSON, or none at all, turns the request away", async () => {
  for (const { fetch } of [
    cloudflare({ success: false, "error-codes": ["timeout-or-duplicate"] }),
    cloudflare({ success: "true" }),
    cloudflare({ success: true }, 500),
    cloudflare("not an answer"),
    cloudflare(new Error("network down")),
  ]) {
    assert.equal(await isHuman({ secret: SECRET, token: TOKEN, request }, fetch), false);
  }
});
