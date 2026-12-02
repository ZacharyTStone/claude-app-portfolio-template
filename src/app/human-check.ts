/* Turnstile (contracts/turnstile.ts): on a site with it, a token for each
   question and message, which says the visitor is a person. Cloudflare's
   script, which the page loads, makes one check: nothing shows unless it
   needs the visitor to tick a box. The check starts when the visitor first
   goes to a composer or a form, so it's mostly done by the time they send, and each
   token, good for one request, is followed by the next one's check. */
import { PAGE_CLASSES } from "../contracts/page-classes.ts";
import { DATA } from "../contracts/page-attributes.ts";
import { CLASS_SELECTOR, ID_SELECTOR } from "../contracts/page-selectors.ts";
import { make } from "./lib/dom.ts";

/** As much of Cloudflare's script as this uses. */
type Turnstile = {
  render(container: HTMLElement, options: Record<string, unknown>): string | undefined;
  reset(widget: string): void;
};

declare global {
  interface Window {
    turnstile?: Turnstile;
  }
}

/** The site key, or "" on a site without Turnstile. */
const siteKey = document.body.getAttribute(DATA.turnstile) ?? "";

/** How long to wait for Cloudflare's script and its check, which may ask
    the visitor to tick a box. */
const WAIT_MS = 30_000;
const POLL_MS = 100;

const container = make("div", { class: PAGE_CLASSES.humanCheck });
let widget: string | undefined;
/** The next token, once the check has given it; undefined if it failed. */
let nextToken: Promise<string | undefined> | undefined;
let settle: (token: string | undefined) => void = () => {};

function expectToken(): void {
  nextToken = new Promise((resolve) => (settle = resolve));
}

async function turnstileLoaded(): Promise<Turnstile | undefined> {
  for (let waited = 0; waited < WAIT_MS; waited += POLL_MS) {
    if (window.turnstile) return window.turnstile;
    await new Promise((resolve) => setTimeout(resolve, POLL_MS));
  }
  return undefined;
}

/** Starts the check, once. */
async function startCheck(): Promise<void> {
  if (nextToken) return;
  expectToken();
  const turnstile = await turnstileLoaded();
  if (!turnstile) return settle(undefined);
  document.body.append(container);
  widget = turnstile.render(container, {
    sitekey: siteKey,
    appearance: "interaction-only",
    callback: (token: string) => settle(token),
    "error-callback": () => settle(undefined),
    // An unused token runs out after five minutes: a fresh check.
    "expired-callback": () => checkAgain(),
  });
}

function checkAgain(): void {
  // Without a check to run again, the next token starts one.
  if (widget === undefined) {
    nextToken = undefined;
    return;
  }
  expectToken();
  window.turnstile?.reset(widget);
}

/** Whether the site has Turnstile. */
const hasHumanCheck = siteKey !== "";

/** A token for one request, and the next one's check started; undefined on
    a site without Turnstile, or when the check couldn't be done (the
    Worker then turns the request away). */
export async function humanToken(): Promise<string | undefined> {
  if (!hasHumanCheck) return undefined;
  await startCheck();
  const token = await Promise.race([nextToken, new Promise<undefined>((resolve) => setTimeout(resolve, WAIT_MS))]);
  checkAgain();
  return token;
}

/** Where the visitor goes to ask or to write: a composer, the question
    card, or the contact form. */
const WHERE_THEY_WRITE = `${CLASS_SELECTOR.composer}, ${ID_SELECTOR.questionCard}, form`;

/** Starts the check the first time the visitor goes to a composer or a
    form. */
export function initHumanCheck(): void {
  if (!hasHumanCheck) return;
  const start = (event: FocusEvent) => {
    if (!(event.target instanceof Element) || !event.target.closest(WHERE_THEY_WRITE)) return;
    document.removeEventListener("focusin", start);
    void startCheck();
  };
  document.addEventListener("focusin", start);
}
