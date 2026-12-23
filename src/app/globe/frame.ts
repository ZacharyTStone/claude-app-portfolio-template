/* One frame of the globe on its canvas: the warm air round its rim, its
   land as dots lit by the sun (with a town's lights here and there on the
   night side, twinkling once it has landed), and the way drawn to where its
   owner is from where they're from, which a spark runs again now and then. */
import type { Moment, Placing, Sides } from "./placing.ts";
import { clamp, seeAll, seenFrom, type Vector } from "./sphere.ts";

/** A colour's red, green and blue, 0 to 255. */
export type Rgb = readonly [red: number, green: number, blue: number];

/** The globe's colours, from its stylesheet. */
export type Colours = { day: Rgb; night: Rgb; light: Rgb; accent: Rgb; page: Rgb };

/** Dots of one colour, as indexes into the land, and whether they twinkle:
    the towns' lights. */
export type DotGroup = { colour: Rgb; points: Uint32Array; twinkles: boolean };

/** What every frame draws, worked out once. */
export type Scene = {
  /** Each point of land's x, y and z, in turn. */
  land: Float32Array;
  /** Where frameIn writes each point as seen, so it makes nothing new. */
  seen: Float32Array;
  /** How bright each point's dot is, before its depth dims it. */
  brightness: Float32Array;
  groups: DotGroup[];
  /** The way from where the owner is from to where they are: none, or
      points along it. */
  way: Vector[];
  colours: Colours;
  /** Where the canvas's sides are: they move as it's sized. */
  sides: Sides;
};

/** How high above the globe the way rises in its middle, as a share of
    its radius. */
const WAY_LIFT = 0.06;
/** How far past the rim the way may still show as it comes over it. */
const WAY_SHOWS_WITHIN = 1.035;
const WAY_WIDTH = 1.6;
const WAY_GLOW = 10;
/** How much the way dims once the globe has landed, and how far round from
    the rim it fades in, so it comes over the horizon. */
const WAY_DIMS = 0.5;
const WAY_FADES_OVER = 0.12;
/** How the far side of the land dims and shrinks, towards the rim. */
const AT_RIM = { brightness: 0.35, size: 0.9 };
/** How a town's light twinkles: how far it dims at its dimmest, and how
    slowly, each at its own pace, by its place in the lattice. */
const TWINKLE = { dims: 0.35, ms: 700 };
/** The spark that runs the way again: how many of its steps its tail is,
    and the size of its head. */
const SPARK = { tail: 16, head: 2.4 };

const rgba = ([red, green, blue]: Rgb, alpha: number): string => `rgba(${red}, ${green}, ${blue}, ${alpha})`;

/** Draws the globe at `moment`. */
export function drawFrame(context: CanvasRenderingContext2D, scene: Scene, placing: Placing, moment: Moment): void {
  context.clearRect(scene.sides.left, 0, scene.sides.right - scene.sides.left, placing.height);
  drawAir(context, scene.colours, placing, moment.shown);
  seeAll({ longitude: moment.longitude, latitude: placing.latitude }, scene.land, scene.seen);
  for (const group of scene.groups) {
    // Only the towns' lights twinkle.
    drawDots(context, scene, group, { placing, shown: moment.shown, at: group.twinkles ? moment.at : undefined });
  }
  context.globalAlpha = 1;
  drawWay(context, scene, placing, moment);
}

/** A soft warm glow round the rim, and the globe's face, a little lit
    towards the top, in front of it. */
function drawAir(context: CanvasRenderingContext2D, colours: Colours, placing: Placing, shown: number): void {
  const { x, y, radius } = placing;
  const glow = context.createRadialGradient(x, y, radius * 0.9, x, y, radius * 1.12);
  glow.addColorStop(0, rgba(colours.accent, 0));
  glow.addColorStop(0.45, rgba(colours.accent, 0.11 * shown));
  glow.addColorStop(1, rgba(colours.accent, 0));
  fillCircle(context, glow, x, y, radius * 1.12);
  fillCircle(context, rgba(colours.page, 1), x, y, radius);
  const top = y - radius * 0.9;
  const face = context.createRadialGradient(x, top, 0, x, top, radius * 0.9);
  face.addColorStop(0, rgba(colours.day, 0.06 * shown));
  face.addColorStop(1, rgba(colours.day, 0));
  fillCircle(context, face, x, y, radius);
  context.strokeStyle = rgba(colours.accent, 0.22 * shown);
  context.lineWidth = 1;
  context.beginPath();
  context.arc(x, y, radius, 0, 2 * Math.PI);
  context.stroke();
}

function fillCircle(
  context: CanvasRenderingContext2D,
  fill: string | CanvasGradient,
  ...[x, y, radius]: [number, number, number]
): void {
  context.fillStyle = fill;
  context.beginPath();
  context.arc(x, y, radius, 0, 2 * Math.PI);
  context.fill();
}

/** The near side's dots of one colour: on the canvas, and smaller and
    dimmer towards the rim. */
function drawDots(
  context: CanvasRenderingContext2D,
  { seen, brightness, sides }: Scene,
  { colour, points }: DotGroup,
  { placing, shown, at }: { placing: Placing; shown: number; at: number | undefined },
): void {
  const { x, y, radius, height } = placing;
  context.fillStyle = rgba(colour, 1);
  for (const point of points) {
    const depth = seen[point * 3 + 2] ?? -1;
    const dotX = x + radius * (seen[point * 3] ?? 0);
    const dotY = y - radius * (seen[point * 3 + 1] ?? 0);
    if (depth <= 0 || dotY > height || dotX < sides.left || dotX > sides.right) continue;
    const size = AT_RIM.size + depth;
    const lit = (brightness[point] ?? 0) * (AT_RIM.brightness + (1 - AT_RIM.brightness) * depth) * shown;
    context.globalAlpha = lit * twinkleOf(point, at);
    context.fillRect(dotX - size / 2, dotY - size / 2, size, size);
  }
}

/** How bright a town's light is `at` (in ms), of its full brightness: all
    of it when nothing twinkles. Each light's pace and phase are its own. */
function twinkleOf(point: number, at: number | undefined): number {
  if (at === undefined) return 1;
  const pace = 1 + (point % 7) / 7;
  return 1 - TWINKLE.dims * (0.5 + 0.5 * Math.sin((at / TWINKLE.ms) * pace + point * 2.399));
}

/** Where a point is on the canvas, and how far round the near side it is:
    below 0 behind the globe. */
type OnScreen = { x: number; y: number; depth: number };

/** Where a point `lift` above the globe is on the canvas. */
export function onScreen(point: Vector, placing: Placing, longitude: number, lift = 0): OnScreen {
  const { across, up, depth } = seenFrom({ longitude, latitude: placing.latitude }, point);
  return {
    x: placing.x + placing.radius * across * (1 + lift),
    y: placing.y - placing.radius * up * (1 + lift),
    depth,
  };
}

/** The way as far as it's drawn, rising off the globe and brightest at its
    head, which is a spark until it lands. */
function drawWay(context: CanvasRenderingContext2D, { way, colours }: Scene, placing: Placing, moment: Moment): void {
  const steps = way.length - 1;
  if (steps < 1 || moment.drawn === 0) return;
  const drawn = way
    .slice(0, Math.floor(steps * moment.drawn) + 1)
    .map((point, step) => onScreen(point, placing, moment.longitude, WAY_LIFT * Math.sin((Math.PI * step) / steps)));
  context.save();
  context.beginPath();
  context.arc(placing.x, placing.y, placing.radius * WAY_SHOWS_WITHIN, 0, 2 * Math.PI);
  context.clip();
  Object.assign(context, { lineWidth: WAY_WIDTH, lineCap: "round", shadowBlur: WAY_GLOW });
  context.shadowColor = rgba(colours.accent, 0.9);
  drawn.forEach((end, step) => {
    const start = drawn[step - 1];
    if (!start || Math.min(start.depth, end.depth) <= 0) return;
    const towardsHead = step / (drawn.length - 1);
    const overHorizon = clamp(Math.min(start.depth, end.depth) / WAY_FADES_OVER);
    const alpha = towardsHead ** 1.8 * overHorizon * (1 - WAY_DIMS * moment.settled) * moment.shown;
    context.strokeStyle = rgba(colours.accent, alpha);
    context.beginPath();
    context.moveTo(start.x, start.y);
    context.lineTo(end.x, end.y);
    context.stroke();
  });
  const head = drawn.at(-1);
  if (moment.drawn < 1 && head && head.depth > 0) fillCircle(context, rgba(colours.light, 0.95), head.x, head.y, 2.6);
  if (moment.spark !== undefined) drawSpark(context, drawn, colours.light, moment.spark);
  context.restore();
}

/** The spark that runs the way again, `spark` of the way along: a bright
    head with a tail that fades behind it, both fading in as it sets off and
    out as it arrives, and hidden behind the globe. */
function drawSpark(context: CanvasRenderingContext2D, way: OnScreen[], light: Rgb, spark: number): void {
  const head = Math.round((way.length - 1) * spark);
  const fades = Math.sin(Math.PI * spark) ** 0.6;
  context.shadowColor = rgba(light, 0.9 * fades);
  for (let step = Math.max(1, head - SPARK.tail); step <= head; step++) {
    const [start, end] = [way[step - 1], way[step]];
    if (!start || !end || Math.min(start.depth, end.depth) <= 0) continue;
    context.strokeStyle = rgba(light, (1 - (head - step) / SPARK.tail) ** 1.5 * 0.9 * fades);
    context.beginPath();
    context.moveTo(start.x, start.y);
    context.lineTo(end.x, end.y);
    context.stroke();
  }
  const at = way[head];
  if (at && at.depth > 0) fillCircle(context, rgba(light, 0.95 * fades), at.x, at.y, SPARK.head);
}
