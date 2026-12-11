/* Claude FM: the account menu's row puts YouTube's player for the stream
   in its block of the details panel, and takes it away. The player is made
   when the row turns it on, so nothing loads from YouTube until a visitor
   asks, and thrown away when it's turned off or its block stops showing
   (the panel hidden, the viewer in its place, the block folded, a window
   too narrow for the panel): the stream plays only where it's seen. */
import { CLAUDE_FM, CLAUDE_FM_ADDRESS } from "../contracts/claude-fm.ts";
import { PAGE_CLASSES } from "../contracts/page-classes.ts";
import { PAGE_IDS } from "../contracts/page-ids.ts";
import { ATTRIBUTE_SELECTOR, CLASS_SELECTOR } from "../contracts/page-selectors.ts";
import { SIZE } from "./constants.ts";
import { unfold } from "./folding.ts";
import { byId, find, make, parentOf, query } from "./lib/dom.ts";
import { detailsPanel, shell } from "./page.ts";
import { bringPanelBack } from "./panel.ts";

/** What YouTube's player may do in its frame: run its own scripts as the
    site it's from, and open its links in new tabs. Navigating this page
    isn't on the list, so the player can't take the visitor anywhere. */
const PLAYER_SANDBOX = "allow-scripts allow-same-origin allow-popups allow-popups-to-escape-sandbox allow-presentation";

/** What the player may use of the browser's: it starts by itself, since
    the visitor's press on the row is what made it, and can fill the screen. */
const PLAYER_MAY_USE = "autoplay; encrypted-media; fullscreen; picture-in-picture";

/** YouTube plays only for a page that says which site it's on: it's told
    that, and not which page. */
const PLAYER_REFERRER = "strict-origin-when-cross-origin";

type ClaudeFm = {
  /** The account menu's row, ticked while the stream is on, and the line
      under it. */
  row: HTMLElement;
  rowLine: Element | null;
  /** The panel's block, which shows while the stream is on; what its
      heading folds; and in that, where the player goes. */
  block: HTMLElement;
  body: HTMLElement;
  screen: HTMLElement;
};

/** The panel is beside the conversation from the width the viewer is. */
const roomForThePanel = matchMedia(`(min-width: ${SIZE.viewerBeside}px)`);

const isOn = ({ block }: ClaudeFm): boolean => !block.hidden;

/** Whether the block, were it on, could be seen: the panel is on the
    screen, not hidden or given up to the viewer, and the block isn't folded. */
const blockCanShow = ({ body }: ClaudeFm): boolean =>
  roomForThePanel.matches &&
  !shell.classList.contains(PAGE_CLASSES.noPanel) &&
  !shell.classList.contains(PAGE_CLASSES.viewing) &&
  !body.hidden;

/** YouTube's player for the stream, in a frame. */
const makePlayer = (): HTMLIFrameElement =>
  make("iframe", {
    src: CLAUDE_FM_ADDRESS,
    title: CLAUDE_FM.name,
    sandbox: PLAYER_SANDBOX,
    allow: PLAYER_MAY_USE,
    allowfullscreen: "",
    referrerpolicy: PLAYER_REFERRER,
  });

/** Shows the block, in a panel brought back and unfolded for it, with the
    player in it. */
function turnOn(fm: ClaudeFm): void {
  bringPanelBack();
  unfold(fm.body);
  fm.block.hidden = false;
  fm.row.setAttribute("aria-checked", "true");
  fm.screen.replaceChildren(makePlayer());
  fm.block.scrollIntoView({ block: "nearest" });
}

/** Throws the player away, and hides the block. */
function turnOff(fm: ClaudeFm): void {
  fm.screen.replaceChildren();
  fm.block.hidden = true;
  fm.row.setAttribute("aria-checked", "false");
}

/** The row is offered only where there's a panel for the block. */
function offerWhereThePanelFits({ row, rowLine }: ClaudeFm): void {
  row.hidden = !roomForThePanel.matches;
  if (rowLine instanceof HTMLElement) rowLine.hidden = row.hidden;
}

function stopUnlessSeen(fm: ClaudeFm): void {
  if (isOn(fm) && !blockCanShow(fm)) turnOff(fm);
}

/** From now on, the account menu's row turns the stream on and off, and
    the stream stops when its block can't be seen. A page without the row
    (a site without `claudeFm`) gets none of it. */
export function initClaudeFm(): void {
  const row = query(byId(PAGE_IDS.accountMenu), ATTRIBUTE_SELECTOR.claudeFm);
  if (!row) return;
  const screen = find(detailsPanel, CLASS_SELECTOR.fmScreen);
  const body = parentOf(screen);
  const fm: ClaudeFm = { row, rowLine: row.nextElementSibling, block: parentOf(body), body, screen };

  row.addEventListener("click", () => (isOn(fm) ? turnOff(fm) : turnOn(fm)));
  offerWhereThePanelFits(fm);
  roomForThePanel.addEventListener("change", () => {
    offerWhereThePanelFits(fm);
    stopUnlessSeen(fm);
  });
  // The panel is hidden, and given up to the viewer, by a class on the
  // shell; the block is folded by `hidden` on what its heading folds.
  const watcher = new MutationObserver(() => stopUnlessSeen(fm));
  watcher.observe(shell, { attributeFilter: ["class"] });
  watcher.observe(body, { attributeFilter: ["hidden"] });
}
