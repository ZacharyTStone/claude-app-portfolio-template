/* Claude FM: the account menu's row plays the stream in YouTube's player,
   in a block of the details panel, and the stream stops when the block
   can't be seen. YouTube is stood in for: the checks never use the
   network. */
import type { Page } from "@playwright/test";
import { CLAUDE_FM, CLAUDE_FM_ADDRESS } from "../../src/contracts/claude-fm.ts";
import {
  ATTRIBUTE_SELECTOR as ATTRIBUTE,
  CLASS_SELECTOR as CLASS,
  ID_SELECTOR as ID,
} from "../../src/contracts/page-selectors.ts";
import { A_PHONE, expect, test } from "./fixtures.ts";
import { CLAUDE_FM_IN_THE_PANEL, PANEL_SECTIONS } from "./parts.ts";

const PLAYER_TEXT = "A player, stood in for.";
const PLAYER_PAGE = `<!doctype html><title>A player</title><p>${PLAYER_TEXT}</p>`;

const ROW = `${ID.accountMenu} ${ATTRIBUTE.claudeFm}`;
const PLAYER = `${CLAUDE_FM_IN_THE_PANEL} ${CLASS.fmScreen} iframe`;
const OPEN_VIEWER = `${CLASS.viewer}:not([hidden])`;

// All YouTube's player may do, typed out here and not imported: to let it do more (send the whole tab somewhere
// else, say, with "allow-top-navigation"), someone has to change this line too.
const ALL_THE_PLAYER_MAY_DO =
  "allow-scripts allow-same-origin allow-popups allow-popups-to-escape-sandbox allow-presentation";

async function youTubeReturnsAPlayer(page: Page): Promise<void> {
  await page
    .context()
    .route(`${CLAUDE_FM.origin}/**`, (route) => route.fulfill({ contentType: "text/html", body: PLAYER_PAGE }));
}

/** Opens the account menu and presses its Claude FM row. */
async function pressClaudeFm(page: Page): Promise<void> {
  await page.locator(CLASS.accountRow).click();
  await page.locator(ROW).click();
}

test.beforeEach(async ({ page, site, claudeFm: _onASiteWithIt }) => {
  await youTubeReturnsAPlayer(page);
  await page.goto(site.firstThread.path);
});

test("nothing comes from YouTube, and the panel has no block for it, until the stream is turned on", async ({
  page,
}) => {
  const framesAsked: string[] = [];
  page.on("request", (request) => {
    if (request.url().startsWith(CLAUDE_FM.origin)) framesAsked.push(request.url());
  });
  await page.locator(CLASS.accountRow).click();
  await expect(page.locator(ROW)).toBeVisible();
  await expect(page.locator(ROW)).toHaveAttribute("aria-checked", "false");
  await expect(page.locator(CLAUDE_FM_IN_THE_PANEL)).toBeHidden();
  await expect(page.locator("iframe")).toHaveCount(0);
  expect(framesAsked).toEqual([]);
});

test("the arrow keys reach the row in the account menu, as they do any other", async ({ page }) => {
  await page.locator(CLASS.accountRow).click();
  await expect(page.locator(ID.accountMenu)).toBeVisible();
  const rows = await page.locator(`${ID.accountMenu} > [role^="menuitem"]:not([aria-disabled="true"])`).count();
  for (let press = 0; press < rows; press++) {
    if (await page.locator(`${ROW}:focus`).count()) break;
    await page.keyboard.press("ArrowDown");
  }
  await expect(page.locator(ROW)).toBeFocused();
});

test.describe("turned on from the account menu", () => {
  test.beforeEach(async ({ page }) => {
    await pressClaudeFm(page);
    await expect(page.locator(PLAYER)).toBeVisible();
  });

  test("shows YouTube's player for the stream in its block, last in the panel, over what the stream is", async ({
    page,
    claudeFm,
  }) => {
    const block = page.locator(CLAUDE_FM_IN_THE_PANEL);
    await expect(page.locator(PLAYER)).toHaveAttribute("src", CLAUDE_FM_ADDRESS);
    await expect(page.locator(PLAYER)).toHaveAttribute("title", CLAUDE_FM.name);
    await expect(block.locator("h2")).toHaveText(CLAUDE_FM.name);
    await expect(block.getByText(claudeFm.about)).toBeVisible();
    await expect(page.locator(PANEL_SECTIONS).last()).toHaveAttribute(
      "aria-labelledby",
      (await block.getAttribute("aria-labelledby")) ?? "",
    );
  });

  test("shows the player's page: the security policy lets YouTube's player in", async ({ page }) => {
    await expect(page.frameLocator(PLAYER).getByText(PLAYER_TEXT)).toBeVisible();
  });

  test("frames the player in exactly the sandbox meant for it, and tells YouTube the site and not the page", async ({
    page,
  }) => {
    await expect(page.locator(PLAYER)).toHaveAttribute("sandbox", ALL_THE_PLAYER_MAY_DO);
    await expect(page.locator(PLAYER)).toHaveAttribute("referrerpolicy", "strict-origin-when-cross-origin");
  });

  test("ticks the row, and closes the menu with the focus back on its button", async ({ page }) => {
    await expect(page.locator(ID.accountMenu)).toBeHidden();
    await expect(page.locator(CLASS.accountRow)).toBeFocused();
    await page.locator(CLASS.accountRow).click();
    await expect(page.locator(ROW)).toHaveAttribute("aria-checked", "true");
  });

  test("the row turns it off again: the player goes, and its block with it", async ({ page }) => {
    await pressClaudeFm(page);
    await expect(page.locator("iframe")).toHaveCount(0);
    await expect(page.locator(CLAUDE_FM_IN_THE_PANEL)).toBeHidden();
    await page.locator(CLASS.accountRow).click();
    await expect(page.locator(ROW)).toHaveAttribute("aria-checked", "false");
  });

  test("it keeps playing as the visitor goes from tab to tab", async ({ page, otherThread }) => {
    await page.locator(PLAYER).evaluate((player) => player.setAttribute("data-same-player", ""));
    await page.locator(`${ID.sidebar} a[href="${otherThread.path}"]`).first().click();
    await expect(page).toHaveURL(new RegExp(`${otherThread.path}$`));
    await expect(page.locator(`${PLAYER}[data-same-player]`)).toBeVisible();
  });

  test("hiding the panel stops it, since it plays only where it's seen", async ({ page, site }) => {
    await page.locator(`[id="${site.firstThread.id}"] ${ATTRIBUTE.panelToggle}`).click();
    await expect(page.locator(ID.panel)).toBeHidden();
    await expect(page.locator("iframe")).toHaveCount(0);
    await page.locator(CLASS.accountRow).click();
    await expect(page.locator(ROW)).toHaveAttribute("aria-checked", "false");
  });

  test("folding its block stops it, and the next time it's turned on its block is open", async ({ page }) => {
    await page.locator(`${CLAUDE_FM_IN_THE_PANEL} ${CLASS.foldButton}`).click();
    await expect(page.locator("iframe")).toHaveCount(0);
    await expect(page.locator(CLAUDE_FM_IN_THE_PANEL)).toBeHidden();
    await pressClaudeFm(page);
    await expect(page.locator(PLAYER)).toBeVisible();
  });

  test("a window made too narrow for the panel stops it, and no longer offers it", async ({ page }) => {
    await page.setViewportSize({ width: 1000, height: 800 });
    await expect(page.locator("iframe")).toHaveCount(0);
    await page.locator(CLASS.accountRow).click();
    await expect(page.locator(ID.accountMenu)).toBeVisible();
    await expect(page.locator(ROW)).toBeHidden();
  });
});

test("turned on while the panel is hidden, it brings the panel back for its block", async ({ page, site }) => {
  await page.locator(`[id="${site.firstThread.id}"] ${ATTRIBUTE.panelToggle}`).click();
  await expect(page.locator(ID.panel)).toBeHidden();
  await pressClaudeFm(page);
  await expect(page.locator(PLAYER)).toBeVisible();
});

test("a link opened in the viewer, which takes the panel's place, stops it", async ({ page, site, viewerLink }) => {
  await page
    .context()
    .route(`${new URL(viewerLink.shown).origin}/**`, (route) =>
      route.fulfill({ contentType: "text/html", body: PLAYER_PAGE }),
    );
  await page.goto(site.pathOf(viewerLink.tab));
  await pressClaudeFm(page);
  await expect(page.locator(PLAYER)).toBeVisible();
  await page.locator(`#${viewerLink.tab} ${ATTRIBUTE.viewerAddress}`).first().click();
  await expect(page.locator(OPEN_VIEWER)).toBeVisible();
  await expect(page.locator(PLAYER)).toHaveCount(0);
});

test.describe("on a phone, where there's no panel", () => {
  test.use(A_PHONE);

  test("the account menu doesn't offer it", async ({ page }) => {
    await page.locator(`${CLASS.tab}${CLASS.open} ${CLASS.menuButton}`).click();
    await page.locator(CLASS.accountRow).click();
    await expect(page.locator(ID.accountMenu)).toBeVisible();
    await expect(page.locator(ROW)).toBeHidden();
  });
});
