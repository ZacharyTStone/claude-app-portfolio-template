/* Once it has landed, the globe turns slowly by itself, east as the Earth
   does, until a visitor takes hold of it, and carries on a moment after
   they let go; while it rests it's still drawn, for its lights and its
   spark. Not with motion reduced. Every frame draws all its land, so it's
   drawn about 30 times a second, which a slow turn and a twinkle need, not
   at the screen's own rate (up to 120 a second), and every frame only while
   a visitor turns it. While the home screen is hidden it isn't drawn at
   all, and asks for no frames, until it shows again. */
import { isMotionReduced } from "../lib/motion.ts";

/** How fast it turns by itself, in degrees of longitude a second. */
const DEGREES_PER_SECOND = 4;
/** How long it rests after a visitor last turned it. */
const RESTS_AFTER_TURN_MS = 2500;
/** The most one frame turns it, after the page has been in the background. */
const LONGEST_FRAME_MS = 100;
/** How long it waits between two drawings, when no visitor is turning it:
    about 30 a second, less a millisecond for frames that come a little
    early. */
const DRAWS_EVERY_MS = 1000 / 30 - 1;

type Drifting = {
  /** Whether the globe is on screen to be drawn. */
  isShowing: () => boolean;
  /** When a visitor last turned it (performance.now()), or 0. */
  lastTurnedAt: () => number;
  /** Turns it by this many degrees of longitude (none while it rests), and
      draws it. */
  turn: (degrees: number) => void;
};

/** Starts the drift, and gives what starts it again once the globe shows
    after it was hidden (nothing while it's running): none with motion
    reduced. */
export function drift(drifting: Drifting): (() => void) | null {
  if (isMotionReduced()) return null;
  let last = performance.now();
  let isRunning = false;
  const frame = (now: number): void => {
    if (!drifting.isShowing()) {
      isRunning = false;
      return;
    }
    requestAnimationFrame(frame);
    const isBeingTurned = drifting.lastTurnedAt() > last;
    if (!isBeingTurned && now - last < DRAWS_EVERY_MS) return;
    const elapsed = Math.min(now - last, LONGEST_FRAME_MS);
    last = now;
    const isResting = now - drifting.lastTurnedAt() < RESTS_AFTER_TURN_MS;
    // East: the face turns to the right, so the view's longitude goes down.
    drifting.turn(isResting ? 0 : (-DEGREES_PER_SECOND * elapsed) / 1000);
  };
  const run = (): void => {
    if (isRunning) return;
    isRunning = true;
    last = performance.now();
    requestAnimationFrame(frame);
  };
  run();
  return run;
}
