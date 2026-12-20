/* How each host gets the security headers (../security-headers.ts): as a
   _headers file beside the pages where the host reads one, and on every
   host as much as a page can carry, in <meta> tags, so a site deployed
   to another host than its config names still has its policy. The file
   also says how long a browser may keep the site's files. */

import type { Host } from "../../config/site-config.ts";
import { contentSecurityPolicy, frameOrigins, securityHeaders, type PolicyOptions } from "../security-headers.ts";
import type { Site } from "../site.ts";

export const HEADERS_FILE = "_headers";

/** They read it from the folder they publish. */
const HOSTS_THAT_READ_A_HEADERS_FILE: readonly Host[] = ["cloudflare", "netlify"];

const readsHeadersFile = (host: Host): boolean => HOSTS_THAT_READ_A_HEADERS_FILE.includes(host);

/** The line over the headers that go with every path. */
const EVERY_PATH = "/*";

/** How long a browser keeps a file before it asks for it again, by the
    files' path from the site's root. Astro names its own files (/_astro/)
    by their contents, so a new build gives a changed one a new name: kept
    a year, and never asked about. A file in public/ keeps its name when it
    changes: kept an hour, then shown at once while the browser asks in the
    background, for a day, so a changed picture or PDF is soon seen. A page
    is asked about each time, as the host does by default, so a new build
    shows at once. */
const CACHING: readonly (readonly [path: string, cacheControl: string])[] = [
  ["/_astro/*", "public, max-age=31536000, immutable"],
  ["/assets/*", "public, max-age=3600, stale-while-revalidate=86400"],
];

/** The fonts and icons every page is drawn with, which seldom change: kept a
    day, then shown at once for a month while the browser asks, so a visitor
    who comes back within it waits for none of them. */
const KEPT_LONGER = ["/assets/fonts/*", "/assets/icons/*"];
const KEPT_LONGER_CACHE_CONTROL = "public, max-age=86400, stale-while-revalidate=2592000";

/** A rule for each path in CACHING, under the site's path if it has one, then
    those for KEPT_LONGER. A host joins the values of every rule a path
    matches, so these first take off the one /assets/ has ("!"), which only
    Cloudflare can do: on another host they're kept as the rest is. */
function cachingRules(site: Site): string {
  const rules = CACHING.map(([path, cacheControl]) => `${site.link(path)}\n  Cache-Control: ${cacheControl}\n`);
  const longer = KEPT_LONGER.map(
    (path) => `${site.link(path)}\n  ! Cache-Control\n  Cache-Control: ${KEPT_LONGER_CACHE_CONTROL}\n`,
  );
  return [...rules, ...(site.host === "cloudflare" ? longer : [])].join("");
}

/** What the site's policy allows beyond its own files: /ask when Ask is
    on, the contact form's post when it's on, frames from the sites its
    viewer shows, frames of its own pages of its posts, when its viewer
    shows those, Cloudflare Web Analytics' beacon, with `analytics`, and Turnstile's
    script and frame, with `turnstile`. */
const policyOptions = ({ config }: Site): PolicyOptions => ({
  ask: Boolean(config.ask),
  contactForm: Boolean(config.contactForm),
  frames: frameOrigins(config.viewer),
  ownFrames: Boolean(config.writing?.viewer),
  analytics: config.analytics === "cloudflare",
  turnstile: Boolean(config.turnstile),
});

/** Null for a host that doesn't read one. */
export function headersFile(site: Site): string | null {
  if (!readsHeadersFile(site.host)) return null;
  const headers = securityHeaders({ ...policyOptions(site), hsts: site.config.hsts });
  const headerLines = headers.map(([name, value]) => `  ${name}: ${value}\n`);
  return `${EVERY_PATH}\n${headerLines.join("")}${cachingRules(site)}`;
}

/** The policy every page carries itself, whatever its host sends. */
export const pagePolicy = (site: Site): string => contentSecurityPolicy({ ...policyOptions(site), meta: true });
