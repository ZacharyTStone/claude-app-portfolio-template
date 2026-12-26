/* Ask: a question typed in goes to /ask (the Worker; src/contracts/ask.ts has
   what it says), checked here, not trusted. Once it says the visitor is
   blocked or out of questions, this browser tab stops asking. */
import type { AskResponse, AskTurn } from "../../contracts/ask.ts";
import { TURNSTILE_HEADER } from "../../contracts/turnstile.ts";
import { humanToken } from "../human-check.ts";
import { lockFor, lockedResponse, parseAskResponse } from "./ask-response.ts";
import { askRequestFor } from "./follow-up.ts";
import { session } from "../lib/storage.ts";
import { askUrl, root } from "../page.ts";

/** sessionStorage: what /ask said that ends the visit's asking. */
const ASK_LOCK_KEY = "portfolio:ask-locked";

/** Longer than the Worker gives its models for one question (ANSWER_TIMEOUT_MS). */
const ASK_TIMEOUT_MS = 14_000;

/** What /ask says about a question, asked after the `earlier` turns of
    its chat or tab; null when it can't be asked. */
export async function ask(question: string, earlier: readonly AskTurn[]): Promise<AskResponse | null> {
  const locked = lockedResponse(session.get(ASK_LOCK_KEY));
  if (locked) return locked;
  const request = askRequestFor(question, root.lang, earlier);
  try {
    const token = await humanToken();
    const response = await fetch(askUrl, {
      method: "POST",
      headers: { "Content-Type": "application/json", ...(token ? { [TURNSTILE_HEADER]: token } : {}) },
      body: JSON.stringify(request),
      credentials: "omit",
      signal: AbortSignal.timeout(ASK_TIMEOUT_MS),
    });
    if (!response.ok) return null;
    const data: unknown = await response.json();
    const askResponse = parseAskResponse(data);
    const lock = lockFor(askResponse);
    if (lock !== null) session.set(ASK_LOCK_KEY, lock);
    return askResponse;
  } catch {
    return null;
  }
}
