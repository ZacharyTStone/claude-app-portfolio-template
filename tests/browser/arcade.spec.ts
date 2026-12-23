/* The hidden game: the two ways into it, launch() in the browser's console
   and the rocket on the goodbye, and the page given back after each. What
   happens in flight is the game's own, and nothing here plays it. */
import type { Page } from "@playwright/test";
import { ARCADE_FOLDER, LAUNCH_COMMAND } from "../../src/contracts/arcade.ts";
import {
  ATTRIBUTE_SELECTOR as ATTRIBUTE,
  CLASS_SELECTOR as CLASS,
  ID_SELECTOR as ID,
} from "../../src/contracts/page-selectors.ts";
import { expect, test } from "./fixtures.ts";

test.skip(({ siteUnderTest }) => !siteUnderTest.config.arcade, "the site has no hidden game");

const IN_FLIGHT = `html${CLASS.flying}`;
const PLAY = `${CLASS.arcade} dialog button`;

/** Runs launch() as the console would: what it opens is let through. */
const launch = (page: Page): Promise<string> => page.evaluate(`${LAUNCH_COMMAND}()`);

async function logOut(page: Page): Promise<void> {
  await page.locator(CLASS.accountRow).click();
  await page.locator(`${ID.accountMenu} ${ATTRIBUTE.logout}`).click();
  await expect(page.locator(CLASS.bye)).toBeVisible();
}

test("the console says how to start it; the page says nothing, and loads none of it", async ({ page, site }) => {
  const said: string[] = [];
  const loaded: string[] = [];
  page.on("console", (message) => said.push(message.text()));
  page.on("request", (request) => loaded.push(new URL(request.url()).pathname));
  await page.goto(site.home, { waitUntil: "networkidle" });

  expect(said.filter((text) => text.includes(`${LAUNCH_COMMAND}()`))).toHaveLength(1);
  await expect(page.locator(CLASS.byeRocket)).toHaveCount(0);
  await expect(page.locator(CLASS.arcade)).toHaveCount(0);
  await expect(page.getByText(`${LAUNCH_COMMAND}()`)).toHaveCount(0);
  expect(loaded.filter((path) => path.includes(ARCADE_FOLDER))).toEqual([]);
});

test("launch() asks in a tab of its own; Play flies over the globe, and Escape gives the page back", async ({
  context,
  page,
  site,
}) => {
  await page.goto(site.firstThread.path);
  const opening = context.waitForEvent("page");
  await launch(page);
  const game = await opening;
  await game.locator(PLAY).first().click();

  await expect(game.locator(IN_FLIGHT)).toHaveCount(1);
  expect(new URL(game.url()).pathname).toBe(site.home);
  await expect(game.locator(ID.sidebar)).toBeHidden();
  await expect(game.locator(CLASS.shell)).toHaveAttribute("inert", "");
  if (site.globe) await expect(game.locator(CLASS.globe)).toBeVisible();

  await game.keyboard.press("Escape");
  await expect(game.locator(IN_FLIGHT)).toHaveCount(0);
  await expect(game.locator(ID.sidebar)).toBeVisible();
  await expect(game.locator(CLASS.shell)).not.toHaveAttribute("inert");
});

test("launch() asks in the same tab when the browser won't open another", async ({ page, site }) => {
  await page.addInitScript(() => {
    window.open = () => null;
  });
  await page.goto(site.home);
  await launch(page);
  await expect(page.locator(PLAY).first()).toBeFocused();
});

test("the goodbye's rocket takes off, and Escape comes back to the goodbye, on the rocket", async ({ page, site }) => {
  await page.goto(site.firstThread.path);
  await logOut(page);
  const rocket = page.locator(CLASS.byeRocket);
  await rocket.click();
  await expect(page.locator(IN_FLIGHT)).toHaveCount(1);
  await expect(page.locator(CLASS.bye)).toBeHidden();

  await page.keyboard.press("Escape");
  await expect(page.locator(IN_FLIGHT)).toHaveCount(0);
  await expect(page.locator(CLASS.bye)).toBeVisible();
  await expect(rocket).toBeFocused();
  await expect(page.locator(CLASS.shell), "still logged out").toHaveAttribute("inert", "");
});
