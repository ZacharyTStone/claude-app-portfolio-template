/* How each host gets the security headers: a _headers file where it reads
   one, and the policy in every page (src/site/files/headers-file.ts). */
import assert from "node:assert/strict";
import { test } from "node:test";
import { HOSTS, type Host } from "../../../src/config/site-config.ts";
import { headersFile, pagePolicy } from "../../../src/site/files/headers-file.ts";
import { contentSecurityPolicy } from "../../../src/site/security-headers.ts";
import { makeSite } from "../../../src/site/site.ts";
import { sampleConfig } from "../sample.ts";

const HOSTS_THAT_READ_A_HEADERS_FILE: Host[] = ["cloudflare", "netlify"];
const HOSTS_THAT_READ_NONE = HOSTS.filter((host) => !HOSTS_THAT_READ_A_HEADERS_FILE.includes(host));

/** The sample on `host`, with neither Ask, the contact form, a viewer nor a Writing tab: its policy allows
    nothing beyond the site's own files. */
const plainSiteOn = (host: Host) =>
  makeSite(sampleConfig({ host, ask: undefined, contactForm: undefined, viewer: undefined, writing: undefined }));

/** Written out, so that a change to a header fails here, not only in the function that writes it. */
const PLAIN_SITES_HEADERS_FILE = [
  "/*",
  "  Strict-Transport-Security: max-age=63072000",
  "  Content-Security-Policy: default-src 'none'; script-src 'self'; style-src 'self'; img-src 'self'; font-src 'self'; base-uri 'none'; form-action 'none'; frame-ancestors 'none'; require-trusted-types-for 'script'; trusted-types 'none'",
  "  X-Content-Type-Options: nosniff",
  "  X-Frame-Options: DENY",
  "  Referrer-Policy: strict-origin-when-cross-origin",
  "  Permissions-Policy: camera=(), microphone=(), geolocation=(), payment=(), usb=(), browsing-topics=()",
  "  Cross-Origin-Opener-Policy: same-origin",
  "/portfolio/_astro/*",
  "  Cache-Control: public, max-age=31536000, immutable",
  "/portfolio/assets/*",
  "  Cache-Control: public, max-age=3600, stale-while-revalidate=86400",
  "",
].join("\n");

/** Cloudflare alone can take a header off a path that two rules match, and so keep some files longer. */
const CLOUDFLARES_LONGER_RULES = [
  "/portfolio/assets/fonts/*",
  "  ! Cache-Control",
  "  Cache-Control: public, max-age=86400, stale-while-revalidate=2592000",
  "/portfolio/assets/icons/*",
  "  ! Cache-Control",
  "  Cache-Control: public, max-age=86400, stale-while-revalidate=2592000",
  "",
].join("\n");

test("a site at its domain's root keeps its files from the root", () => {
  const file = headersFile(makeSite(sampleConfig({ host: "cloudflare", url: "https://example.com/" }))) ?? "";
  assert.match(file, /^\/_astro\/\*\n {2}Cache-Control: public, max-age=31536000, immutable$/m);
  assert.match(file, /^\/assets\/\*\n {2}Cache-Control: public, max-age=3600, stale-while-revalidate=86400$/m);
});

for (const host of HOSTS_THAT_READ_A_HEADERS_FILE) {
  test(`${host} gets exactly the security headers in a _headers file, for every path, and how long to keep files`, () => {
    const longerRules = host === "cloudflare" ? CLOUDFLARES_LONGER_RULES : "";
    assert.equal(headersFile(plainSiteOn(host)), PLAIN_SITES_HEADERS_FILE + longerRules);
  });
}

for (const host of HOSTS_THAT_READ_NONE) {
  test(`${host} reads no _headers file, so the build writes none`, () => {
    assert.equal(headersFile(plainSiteOn(host)), null);
  });
}

for (const host of HOSTS) {
  test(`on ${host} a page carries the policy itself, less frame-ancestors, which only works as a header`, () => {
    const policy = pagePolicy(plainSiteOn(host));
    assert.equal(policy, contentSecurityPolicy({ ask: false, meta: true }));
    assert.doesNotMatch(policy, /frame-ancestors/);
  });
}

const VIEWER = { "https://docs.example.com/d/1/edit": "https://docs.example.com/d/1/preview" };
const FRAMES_FROM_THE_VIEWERS_SITE = "frame-src https://docs.example.com";

test("a host's _headers file lets frames come from the viewer's site", () => {
  const file = headersFile(makeSite(sampleConfig({ viewer: VIEWER, writing: undefined, host: "cloudflare" })));
  assert.ok(file?.includes(FRAMES_FROM_THE_VIEWERS_SITE));
});

test("a page that carries its own policy lets frames come from the viewer's site", () => {
  const policy = pagePolicy(makeSite(sampleConfig({ viewer: VIEWER, writing: undefined, host: "static" })));
  assert.ok(policy.includes(FRAMES_FROM_THE_VIEWERS_SITE));
});

test("a site with the contact form may post a form, to itself, and fetch from itself", () => {
  const policy = pagePolicy(makeSite(sampleConfig({ ask: undefined, viewer: undefined, writing: undefined })));
  assert.equal(policy, contentSecurityPolicy({ ask: false, contactForm: true, meta: true }));
  assert.match(policy, /(^|; )form-action 'self'(;|$)/);
  assert.match(policy, /(^|; )connect-src 'self'(;|$)/);
});

/** The sample with a Writing tab alone of what its policy depends on: its posts open in the viewer, or, with
    `viewer` false, in a new tab. */
const withAWritingTab = (viewer: boolean, host: Host) =>
  makeSite(
    sampleConfig({
      host,
      ask: undefined,
      contactForm: undefined,
      viewer: undefined,
      writing: { qiita: "sam-sample", viewer },
    }),
  );

test("a site whose viewer shows its posts may frame its own pages, and only it may frame them", () => {
  const file = headersFile(withAWritingTab(true, "cloudflare")) ?? "";
  assert.match(file, /; frame-src 'self'; /);
  assert.match(file, /; frame-ancestors 'self'; /);
  assert.match(file, /^ {2}X-Frame-Options: SAMEORIGIN$/m);
  assert.equal(
    pagePolicy(withAWritingTab(true, "static")),
    contentSecurityPolicy({ ask: false, ownFrames: true, meta: true }),
  );
});

test("a site whose posts open in a new tab frames nothing, and nothing frames it", () => {
  assert.equal(headersFile(withAWritingTab(false, "cloudflare")), PLAIN_SITES_HEADERS_FILE + CLOUDFLARES_LONGER_RULES);
  assert.equal(pagePolicy(withAWritingTab(false, "static")), contentSecurityPolicy({ ask: false, meta: true }));
});
