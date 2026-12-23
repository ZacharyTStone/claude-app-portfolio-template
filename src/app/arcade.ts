/* Alien Invaders, on a site with the config's `arcade`: a game hidden behind
   the page. There are two ways in: launch(), typed in the browser's console,
   where a note says so, and the small rocket on the goodbye (goodbye.ts).
   It flies over the home screen's globe, with the rest of the page put
   away. Its own files (public/assets/arcade) load the first time. */
import { ARCADE_FILES, LAUNCH_COMMAND } from "../contracts/arcade.ts";
import { DATA } from "../contracts/page-attributes.ts";
import { PAGE_CLASSES } from "../contracts/page-classes.ts";
import { make } from "./lib/dom.ts";
import { homePath, root, words } from "./page.ts";

/** How a flight ended: with Escape, or with the ship lost. */
type Landing = "quit" | "wrecked";
type Point = { x: number; y: number };

/** What arcade.js makes. */
type Arcade = {
  /** Asks first, with a button to press. */
  ask(): void;
  /** Takes off at once, from a place in the window. */
  fly(from: Point): void;
};
type ArcadeOptions = { host: HTMLElement; lang: string; onTakeoff: () => void; onLanding: (landing: Landing) => void };
type ArcadeScript = { createArcade(options: ArcadeOptions): Arcade };

/** The name launch() gives the window it opens, by which the page there
    knows to start the game. */
const ARCADE_WINDOW = "arcade";

const NOTE_STYLE = "font: 13px/1.7 ui-monospace, monospace";
const COMMAND_STYLE = `${NOTE_STYLE}; font-weight: 700; padding: 1px 6px; border-radius: 4px; color: #0b111d; background: #9ff1d6`;
const INVADER_STYLE = "font: 10px/1 ui-monospace, monospace; color: #2fa583";
const INVADER = [
  "    ██          ██    ",
  "      ██      ██      ",
  "    ██████████████    ",
  "  ████  ██████  ████  ",
  "██████████████████████",
  "██  ██████████████  ██",
  "██  ██          ██  ██",
  "      ████  ████      ",
].join("\n");

const folder = document.body.getAttribute(DATA.arcade);

/** Whether the site has the game. */
export const hasArcade = folder !== null;

let loading: Promise<Arcade> | null = null;
/** What to do once the ship is down. */
let onceDown: (landing: Landing) => void = () => undefined;

export function initArcade(): void {
  if (!hasArcade) return;
  sayHello();
  Object.assign(window, { [LAUNCH_COMMAND]: launch });
  if (window.name !== ARCADE_WINDOW) return;
  window.name = "";
  void askToPlay();
}

function sayHello(): void {
  const [before = "", after = ""] = words.arcadeNote.split("{launch}");
  const note = `%c${INVADER}\n\n%c${before}%c${LAUNCH_COMMAND}()%c${after}`;
  console.log(note, INVADER_STYLE, NOTE_STYLE, COMMAND_STYLE, NOTE_STYLE);
}

/** DevTools belongs to the tab it was opened in, and would be in the way: so
    the game starts in a tab of its own, or here if the browser won't open
    one. */
function launch(): string {
  if (!window.open(homePath, ARCADE_WINDOW)) void askToPlay();
  return words.arcadeReply;
}

/** With the ship lost, it asks again: the console is in another tab. */
async function askToPlay(): Promise<void> {
  const arcade = await loadArcade();
  onceDown = (landing) => {
    if (landing === "wrecked") arcade.ask();
  };
  arcade.ask();
}

/** Takes off from `rocket`, and gives the focus back to it once it's down. */
export async function flyFrom(rocket: HTMLElement): Promise<void> {
  const arcade = await loadArcade();
  onceDown = () => rocket.focus();
  const { left, top, width, height } = rocket.getBoundingClientRect();
  arcade.fly({ x: left + width / 2, y: top + height / 2 });
}

/** One that couldn't be loaded is asked for again the next time. */
function loadArcade(): Promise<Arcade> {
  loading ??= load().catch((error: unknown) => {
    loading = null;
    throw error;
  });
  return loading;
}

async function load(): Promise<Arcade> {
  const address = `${folder}${ARCADE_FILES.script}`;
  const [{ createArcade }] = await Promise.all([
    import(/* @vite-ignore */ address) as Promise<ArcadeScript>,
    stylesheet(`${folder}${ARCADE_FILES.styles}`),
  ]);
  const host = make("div", { class: PAGE_CLASSES.arcade });
  document.body.append(host);
  let showBehindAgain = (): void => undefined;
  return createArcade({
    host,
    lang: root.lang,
    onTakeoff: () => {
      showBehindAgain = putAwayAllBut(host);
    },
    onLanding: (landing) => {
      showBehindAgain();
      onceDown(landing);
    },
  });
}

function stylesheet(href: string): Promise<void> {
  return new Promise((resolve, reject) => {
    const link = make("link", { rel: "stylesheet", href });
    link.addEventListener("load", () => resolve());
    link.addEventListener("error", () => reject(new Error(`${href} didn't load`)));
    document.head.append(link);
  });
}

/** The page behind the game, but for its globe, is out of sight and out of
    reach (the stylesheet's .flying); gives back what undoes it. */
function putAwayAllBut(host: HTMLElement): () => void {
  const behind = [...document.body.children].filter(
    (element) => element instanceof HTMLElement && element !== host && !element.inert,
  ) as HTMLElement[];
  for (const element of behind) element.inert = true;
  root.classList.add(PAGE_CLASSES.flying);
  return () => {
    for (const element of behind) element.inert = false;
    root.classList.remove(PAGE_CLASSES.flying);
  };
}
