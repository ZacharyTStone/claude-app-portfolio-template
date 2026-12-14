/* A font a page loads as it's needed (the Japanese sans is in two files, each
   with its own characters: src/styles/japanese-fonts.css) would load only
   when a tab first shows a character the page hadn't, and that tab's text
   would show in another font for a moment. So once the page has loaded,
   and the browser has nothing else to do, it loads every font its tabs'
   text needs, by the family each piece of text is set in. A font the page
   has already is loaded again by nothing. */
import { CLASS_SELECTOR } from "../contracts/page-selectors.ts";
import { findAll } from "./lib/dom.ts";

/** How long to wait for a browser that can't say when it's idle. */
const IDLE_AFTER_MS = 1500;

/** Waits for the page to load, then for the browser to be idle. */
export function loadTabsFonts(): void {
  const whenIdle = (): void => {
    if ("requestIdleCallback" in window) requestIdleCallback(loadFonts);
    else setTimeout(loadFonts, IDLE_AFTER_MS);
  };
  if (document.readyState === "complete") whenIdle();
  else addEventListener("load", whenIdle, { once: true });
}

function loadFonts(): void {
  for (const [family, text] of textByFamily()) {
    // A size, which a font's shorthand needs: the files don't change with it.
    document.fonts.load(`16px ${family}`, text).catch(() => undefined);
  }
}

/** The tabs' text, by the font family each piece is set in. */
function textByFamily(): Map<string, string> {
  const texts = new Map<string, string>();
  for (const tab of findAll(document, CLASS_SELECTOR.tab)) {
    const walker = document.createTreeWalker(tab, NodeFilter.SHOW_TEXT);
    for (let node = walker.nextNode(); node; node = walker.nextNode()) {
      const family = node.parentElement ? getComputedStyle(node.parentElement).fontFamily : "";
      if (family) texts.set(family, (texts.get(family) ?? "") + (node.nodeValue ?? ""));
    }
  }
  return texts;
}
