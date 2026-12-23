/* The hidden game (the config's `arcade`): where its files are, and what a
   visitor types in the console to play. The page loads the files the first
   time someone does. */

/** Its files' folder: a path on the site. */
export const ARCADE_FOLDER = "/assets/arcade/";

/** The files in it that the page loads, from the folder. */
export const ARCADE_FILES = { script: "arcade.js", styles: "arcade.css" } as const;

/** What starts it from the console: launch(). */
export const LAUNCH_COMMAND = "launch";
