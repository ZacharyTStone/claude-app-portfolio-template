/* Turnstile, on the Worker's side (contracts/turnstile.ts): whether a
   request's token says a person sent it. Cloudflare is asked, with the
   secret TURNSTILE_SECRET_KEY, before anything is counted or spent. A
   Worker without the secret asks nothing, and lets every request on. */
import { MAX_TURNSTILE_TOKEN_LENGTH, TURNSTILE_SITEVERIFY } from "../../contracts/turnstile.ts";
import { ANSWER_WITHIN_MS, type Fetch } from "./http.ts";
import { get } from "./shape.ts";
import { VISITOR_ADDRESS_HEADER } from "./visitor.ts";

/** What's checked: the token the request came with (null for none), and
    the request, whose visitor's address Cloudflare is told. Which sites a
    token may come from is the widget's own setting, in Cloudflare's
    dashboard. */
export type HumanCheck = { secret: string | undefined; token: string | null; request: Request };

/** Whether the request may go on: always, on a Worker without the secret;
    otherwise only with a token Cloudflare says is good. A
    token that's missing or too long isn't asked about, and an answer that
    doesn't come, or can't be read, is a no. */
export async function isHuman({ secret, token, request }: HumanCheck, fetch: Fetch): Promise<boolean> {
  if (!secret) return true;
  if (!token || token.length > MAX_TURNSTILE_TOKEN_LENGTH) return false;
  const body = new URLSearchParams({ secret, response: token });
  const address = request.headers.get(VISITOR_ADDRESS_HEADER);
  if (address) body.set("remoteip", address);
  try {
    const response = await fetch(TURNSTILE_SITEVERIFY, {
      method: "POST",
      body,
      signal: AbortSignal.timeout(ANSWER_WITHIN_MS),
    });
    if (!response.ok) return false;
    const verdict: unknown = await response.json();
    return get(verdict, "success") === true;
  } catch {
    return false;
  }
}
