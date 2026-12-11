/* The security headers (src/site/security-headers.ts). */
import assert from "node:assert/strict";
import { test } from "node:test";
import type { Hsts } from "../../src/config/site-config.ts";
import { contentSecurityPolicy, frameOrigins, securityHeaders } from "../../src/site/security-headers.ts";

const VIEWER = {
  "https://docs.example.com/d/1/edit": "https://docs.example.com/d/1/preview",
  "https://docs.example.com/d/2/edit": "https://docs.example.com/d/2/preview",
  "https://a.example.org/x": "https://a.example.org/embed/x",
};

test("the viewer's sites are the origins of the addresses it shows, each once, in order", () => {
  assert.deepEqual(frameOrigins(VIEWER), ["https://a.example.org", "https://docs.example.com"]);
});

test("a site without a viewer shows no other site in a frame", () => {
  assert.deepEqual(frameOrigins(), []);
});

test("the policy lets frames come from the viewer's sites", () => {
  const directives = contentSecurityPolicy({ ask: false, frames: frameOrigins(VIEWER) }).split("; ");
  assert.ok(directives.includes("frame-src https://a.example.org https://docs.example.com"));
});

test("the policy has no frame-src without a viewer", () => {
  assert.doesNotMatch(contentSecurityPolicy({ ask: true }), /frame-src/);
});

test("no source but frames gains the viewer's sites", () => {
  const directives = contentSecurityPolicy({ ask: true, frames: frameOrigins(VIEWER) }).split("; ");
  const otherDirectivesNamingThem = directives.filter(
    (directive) => !directive.startsWith("frame-src") && /example\.(com|org)/.test(directive),
  );
  assert.deepEqual(otherDirectivesNamingThem, []);
});

const strictTransportSecurityFor = (hsts?: Hsts): string | undefined =>
  Object.fromEntries(securityHeaders({ ask: false, hsts }))["Strict-Transport-Security"];

test("HSTS is two years of HTTPS only, for a site that asks nothing more", () => {
  assert.equal(strictTransportSecurityFor(), "max-age=63072000");
});

test("HSTS covers subdomains when a site asks", () => {
  assert.equal(strictTransportSecurityFor({ includeSubDomains: true }), "max-age=63072000; includeSubDomains");
});

test("HSTS asks to be preloaded when a site asks for that too", () => {
  assert.equal(
    strictTransportSecurityFor({ includeSubDomains: true, preload: true }),
    "max-age=63072000; includeSubDomains; preload",
  );
});

/* The policies written out, so that a change that weakens one (a source
   added, Trusted Types or a directive dropped) fails here. */
const OWN_FILES_ONLY = "default-src 'none'; script-src 'self'; style-src 'self'; img-src 'self'; font-src 'self'";
/** The site's own files, and Cloudflare Web Analytics' beacon: one host, written out, and nothing inline. */
const WITH_ANALYTICS =
  "default-src 'none'; script-src 'self' https://static.cloudflareinsights.com; style-src 'self'; img-src 'self'; font-src 'self'";
/** The site's own files, and Turnstile's script: one host, written out, and nothing inline. */
const WITH_TURNSTILE =
  "default-src 'none'; script-src 'self' https://challenges.cloudflare.com; style-src 'self'; img-src 'self'; font-src 'self'";
const TURNSTILE_FRAMES = "frame-src https://challenges.cloudflare.com";
const VIEWER_AND_TURNSTILE_FRAMES =
  "frame-src https://a.example.org https://docs.example.com https://challenges.cloudflare.com";
const NO_BASE_NO_FORMS = "base-uri 'none'; form-action 'none'";
const NO_BASE_OWN_FORM = "base-uri 'none'; form-action 'self'";
const NEVER_FRAMED = "frame-ancestors 'none'";
const FRAMED_BY_ITSELF_ALONE = "frame-ancestors 'self'";
const A_PAGES_FRAME_ANCESTORS = /frame-ancestors '(?:none|self)'; /;
const TRUSTED_TYPES = "require-trusted-types-for 'script'; trusted-types 'none'";
const VIEWER_FRAMES = "frame-src https://a.example.org https://docs.example.com";
const OWN_FRAMES = "frame-src 'self'";
const OWN_AND_VIEWER_FRAMES = "frame-src 'self' https://a.example.org https://docs.example.com";
const CLAUDE_FM_FRAMES = "frame-src https://www.youtube-nocookie.com";
const VIEWER_AND_CLAUDE_FM_FRAMES =
  "frame-src https://a.example.org https://docs.example.com https://www.youtube-nocookie.com";
const PLAIN_POLICY = `${OWN_FILES_ONLY}; ${NO_BASE_NO_FORMS}; ${NEVER_FRAMED}; ${TRUSTED_TYPES}`;

const POLICIES = [
  {
    site: "a site with neither Ask nor a viewer",
    options: { ask: false },
    policy: PLAIN_POLICY,
  },
  {
    site: "a site with Ask",
    options: { ask: true },
    policy: `${OWN_FILES_ONLY}; connect-src 'self'; ${NO_BASE_NO_FORMS}; ${NEVER_FRAMED}; ${TRUSTED_TYPES}`,
  },
  {
    site: "a site with a viewer",
    options: { ask: false, frames: frameOrigins(VIEWER) },
    policy: `${OWN_FILES_ONLY}; ${VIEWER_FRAMES}; ${NO_BASE_NO_FORMS}; ${NEVER_FRAMED}; ${TRUSTED_TYPES}`,
  },
  {
    site: "a site with the contact form",
    options: { ask: false, contactForm: true },
    policy: `${OWN_FILES_ONLY}; connect-src 'self'; ${NO_BASE_OWN_FORM}; ${NEVER_FRAMED}; ${TRUSTED_TYPES}`,
  },
  {
    site: "a site with Ask and the contact form",
    options: { ask: true, contactForm: true },
    policy: `${OWN_FILES_ONLY}; connect-src 'self'; ${NO_BASE_OWN_FORM}; ${NEVER_FRAMED}; ${TRUSTED_TYPES}`,
  },
  {
    site: "a site with Ask and a viewer",
    options: { ask: true, frames: frameOrigins(VIEWER) },
    policy: `${OWN_FILES_ONLY}; connect-src 'self'; ${VIEWER_FRAMES}; ${NO_BASE_NO_FORMS}; ${NEVER_FRAMED}; ${TRUSTED_TYPES}`,
  },
  {
    site: "a site whose viewer shows its own pages of its posts",
    options: { ask: false, ownFrames: true },
    policy: `${OWN_FILES_ONLY}; ${OWN_FRAMES}; ${NO_BASE_NO_FORMS}; ${FRAMED_BY_ITSELF_ALONE}; ${TRUSTED_TYPES}`,
  },
  {
    site: "a site whose viewer shows its own pages of its posts and other sites' pages",
    options: { ask: false, ownFrames: true, frames: frameOrigins(VIEWER) },
    policy: `${OWN_FILES_ONLY}; ${OWN_AND_VIEWER_FRAMES}; ${NO_BASE_NO_FORMS}; ${FRAMED_BY_ITSELF_ALONE}; ${TRUSTED_TYPES}`,
  },
  {
    site: "a site with Claude FM",
    options: { ask: false, claudeFm: true },
    policy: `${OWN_FILES_ONLY}; ${CLAUDE_FM_FRAMES}; ${NO_BASE_NO_FORMS}; ${NEVER_FRAMED}; ${TRUSTED_TYPES}`,
  },
  {
    site: "a site with Claude FM and a viewer",
    options: { ask: false, claudeFm: true, frames: frameOrigins(VIEWER) },
    policy: `${OWN_FILES_ONLY}; ${VIEWER_AND_CLAUDE_FM_FRAMES}; ${NO_BASE_NO_FORMS}; ${NEVER_FRAMED}; ${TRUSTED_TYPES}`,
  },
  {
    site: "a site with Claude FM whose viewer names YouTube's player's site too",
    options: { ask: false, claudeFm: true, frames: ["https://www.youtube-nocookie.com"] },
    policy: `${OWN_FILES_ONLY}; ${CLAUDE_FM_FRAMES}; ${NO_BASE_NO_FORMS}; ${NEVER_FRAMED}; ${TRUSTED_TYPES}`,
  },
  {
    site: "a site with Cloudflare Web Analytics",
    options: { ask: false, analytics: true },
    policy: `${WITH_ANALYTICS}; connect-src 'self'; ${NO_BASE_NO_FORMS}; ${NEVER_FRAMED}; ${TRUSTED_TYPES}`,
  },
  {
    site: "a site with Ask and Cloudflare Web Analytics",
    options: { ask: true, analytics: true },
    policy: `${WITH_ANALYTICS}; connect-src 'self'; ${NO_BASE_NO_FORMS}; ${NEVER_FRAMED}; ${TRUSTED_TYPES}`,
  },
  {
    site: "a site with Ask, the contact form and Turnstile",
    options: { ask: true, contactForm: true, turnstile: true },
    policy: `${WITH_TURNSTILE}; connect-src 'self'; ${TURNSTILE_FRAMES}; ${NO_BASE_OWN_FORM}; ${NEVER_FRAMED}; ${TRUSTED_TYPES}`,
  },
  {
    site: "a site with Turnstile and a viewer",
    options: { ask: true, turnstile: true, frames: frameOrigins(VIEWER) },
    policy: `${WITH_TURNSTILE}; connect-src 'self'; ${VIEWER_AND_TURNSTILE_FRAMES}; ${NO_BASE_NO_FORMS}; ${NEVER_FRAMED}; ${TRUSTED_TYPES}`,
  },
];

for (const { site, options, policy } of POLICIES) {
  test(`${site} sends exactly its policy`, () => {
    assert.equal(contentSecurityPolicy(options), policy);
  });

  test(`${site} puts the same policy in its pages, less frame-ancestors`, () => {
    assert.match(policy, A_PAGES_FRAME_ANCESTORS);
    assert.equal(contentSecurityPolicy({ ...options, meta: true }), policy.replace(A_PAGES_FRAME_ANCESTORS, ""));
  });
}

test("every path gets exactly these headers, in this order", () => {
  assert.deepEqual(securityHeaders({ ask: false }), [
    ["Strict-Transport-Security", "max-age=63072000"],
    ["Content-Security-Policy", PLAIN_POLICY],
    ["X-Content-Type-Options", "nosniff"],
    ["X-Frame-Options", "DENY"],
    ["Referrer-Policy", "strict-origin-when-cross-origin"],
    ["Permissions-Policy", "camera=(), microphone=(), geolocation=(), payment=(), usb=(), browsing-topics=()"],
    ["Cross-Origin-Opener-Policy", "same-origin"],
  ]);
});

test("no site but itself frames a page of a site whose viewer shows its own pages, and no site at all any other's", () => {
  const framedBy = (ownFrames: boolean): string | undefined =>
    Object.fromEntries(securityHeaders({ ask: false, ownFrames }))["X-Frame-Options"];
  assert.equal(framedBy(true), "SAMEORIGIN");
  assert.equal(framedBy(false), "DENY");
});
