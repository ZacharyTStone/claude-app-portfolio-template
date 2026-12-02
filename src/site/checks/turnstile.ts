/* The checks of `turnstile`: it guards what the Worker answers, so it
   needs the Worker, something for it to guard, and a key as Cloudflare
   writes one. */

import { isTurnstileSiteKey } from "../../contracts/turnstile.ts";
import type { Site } from "../site.ts";
import type { ProblemUnless } from "./reporting.ts";

const GUIDE = "docs/security.md#turnstile";

export function checkTurnstile({ config, host }: Site, problemUnless: ProblemUnless): void {
  const { turnstile } = config;
  if (!turnstile) return;
  problemUnless(
    host === "cloudflare",
    `turnstile needs Cloudflare Workers, whose Worker (src/worker) checks each token, but host is "${host}": remove turnstile, or set host to "cloudflare" (${GUIDE})`,
  );
  problemUnless(
    Boolean(config.ask || config.contactForm),
    `turnstile guards Ask and the contact form, but the site has neither: remove turnstile, or turn one on (${GUIDE})`,
  );
  problemUnless(
    isTurnstileSiteKey(turnstile.siteKey),
    `turnstile.siteKey is "${turnstile.siteKey}", which isn't a Turnstile site key: copy it from the widget in Cloudflare's dashboard, like "0x4AAAAAAA…" (${GUIDE})`,
  );
}
