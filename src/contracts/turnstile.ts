/* Turnstile, Cloudflare's check that a visitor is a person, in front of
   /ask and /contact when the config has `turnstile` (docs/security.md). The
   page loads Cloudflare's script, which gives it a token; the script sends
   the token with each question and message; the Worker asks Cloudflare
   whether it's good, with the secret TURNSTILE_SECRET_KEY, before anything
   is counted or spent. A token is good for one request. */

/** Where Turnstile's script and its frame come from: the one other site
    the policy then names. */
export const TURNSTILE_ORIGIN = "https://challenges.cloudflare.com";

/** Turnstile's script, which the page loads as it is (a page may set no
    script's address of its own, under Trusted Types). "explicit": nothing
    shows until the page's script asks for a check. */
export const TURNSTILE_SCRIPT = `${TURNSTILE_ORIGIN}/turnstile/v0/api.js?render=explicit`;

/** Where the Worker asks whether a token is good. */
export const TURNSTILE_SITEVERIFY = `${TURNSTILE_ORIGIN}/turnstile/v0/siteverify`;

/** The header a question to /ask carries its token in, so the question's
    own JSON, and its size limit, stay as they are. */
export const TURNSTILE_HEADER = "CF-Turnstile-Response";

/** The field a message to /contact carries its token in: the name
    Turnstile itself gives it. */
export const TURNSTILE_FIELD = "cf-turnstile-response";

/** The longest token Turnstile gives, in characters. */
export const MAX_TURNSTILE_TOKEN_LENGTH = 2048;

/** A Turnstile site key as Cloudflare writes one: "0x4AAAAAAA…", or one of
    its test keys ("1x00000000000000000000AA"). */
export const isTurnstileSiteKey = (key: string): boolean => /^[0-9]x[0-9A-Za-z_-]{20,}$/.test(key);
