/* Alien Invaders: an arcade shooter that flies over whatever the page has
   behind it. The page's script (src/app/arcade.ts) loads this file the
   first time someone plays, with arcade.css beside it.

   Everything it shows goes in `host`, an element the size of the window.
   Its canvas is clear but for what flies, so the page shows through. The
   page is told when the ship takes off, `onTakeoff()`, and when it's down
   again: `onLanding("quit")`, or "wrecked". */
const LANGUAGES = ["en", "ja"];

export function createArcade({ host, lang, onTakeoff, onLanding }) {
  // phones and tablets get a drag-to-fly stick and buttons for the keys
  const TOUCH = window.matchMedia("(pointer: coarse)").matches;
  const JA = LANGUAGES.find((code) => lang.startsWith(code)) === "ja";
  let pausedAt = null;
  let pausedFor = 0;
  const gameTime = () => performance.now() - pausedFor;

  const HUD = JA
    ? {
        fly: "移動",
        drag: "ドラッグで操縦 · 自動で発射",
        again: "もう一度",
        autofire: "自動発射",
        reset: "リセット",
        quit: "終了",
        music: "音楽",
        hp: "HP",
        score: "スコア",
        best: "ベスト",
        hullBonus: "残りHPボーナス",
        bossTag: "ボス",
        bomb: "ボム",
        mother: "母艦",
        close: "閉じる",
        motherWarn: "警告 · 母艦接近",
        enraged: "最後の1体 · 激怒！",
        events: {
          gold: "金色のUFO！撃ち落とせ",
          jackpot: "大当たり！",
          overdrive: "オーバードライブ！",
          shower: "流星群！",
          hole: "ブラックホール！",
          storm: "イオン嵐！稲妻に注意",
          lock: "ロックオン！動き続けろ",
        },
        unlock: [
          "新兵器",
          "ボム解禁！",
          TOUCH
            ? ["「ボム」をタップすると", "画面の敵弾を一掃できる。", "各レベル3発。"]
            : ["Bキーを押すと", "画面の敵弾を一掃できる。", "各レベル3発。"],
        ],
        hints: {
          upgrades: [
            "ヒント",
            "強化パーツを取れ！",
            ["上っていく途中に新兵器が浮かんでいる。", "触れると装備できる。"],
          ],
          hearts: ["ヒント", "ハートを取れ！", ["撃墜した敵がハートを落とす。", "触れるとHPが回復する。"]],
          wingmen: ["援軍", "僚機が合流！", ["両脇を飛び、", "一緒に撃ってくれる。"]],
        },
        split: "母艦が分裂！",
        overlord: "異星の支配者",
        overlordWarn: "警告 · 異星の支配者接近",
        ask: {
          label: "ミニゲーム",
          title: "Alien Invadersで遊びますか？",
          body: "地球の上を飛ぶ、短いシューティングゲームです。音が出ます。Escでいつでも終了できます。",
          play: "プレイ",
          cancel: "やめておく",
        },
        bossWarn: "警告 · ボス接近",
        bossesWarn: "警告 · ボス3体接近",
        wrecked: "撃墜されました",
        boss: "ボス",
        weapons: {
          blaster: "ブラスター",
          scatter: "拡散弾",
          seeker: "追尾ミサイル",
          lance: "貫通レーザー",
          plasma: "プラズマ弾",
          drones: "護衛ドローン",
        },
        /* Per level: the banner's label, the card at the start (just a title)
           (phrases, so lines only break between them), the card at the
           win, and the HUD note after it. */
        levels: [
          {
            label: "レベル1",
            start: ["発進せよ"],
            win: ["レベル1クリア", "勝利！", ["ボスを撃破し、", "地球を守り抜いた。"]],
            cleared: "レベル1クリア！",
          },
          {
            label: "レベル2",
            start: ["大群の襲来"],
            win: ["レベル2クリア", "レベル2クリア！", ["大群を突破した。", "伝説のパイロットだ。"]],
            cleared: "レベル2クリア！",
          },
          {
            label: "レベル3",
            start: ["全艦隊出撃"],
            win: ["レベル3クリア", "レベル3クリア！", ["全艦隊を打ち破った。", "次は大艦隊だ。"]],
            cleared: "レベル3クリア！",
          },
          {
            label: "レベル4",
            start: ["大艦隊"],
            win: ["レベル4クリア", "レベル4クリア！", ["大艦隊を打ち破った。", "前方に隕石群…"]],
            cleared: "レベル4クリア！",
          },
          {
            label: "レベル5",
            start: ["流星嵐"],
            win: ["レベル5クリア", "レベル5クリア！", ["流星嵐を突破した。", "残るは最後の一戦。"]],
            cleared: "レベル5クリア！",
          },
          {
            label: "レベル6",
            start: ["母艦"],
            win: ["レベル6クリア", "レベル6クリア！", ["母艦を撃破した。", "次は敵の母星だ。"]],
            cleared: "レベル6クリア！",
          },
          {
            label: "レベル7 · 最終",
            start: ["宇宙戦争"],
            win: ["全レベルクリア", "お見事！", ["クリアしたことを、", "ぜひ連絡して教えてください！"]],
            cleared: "全レベルクリア！",
          },
        ],
      }
    : {
        fly: "fly",
        drag: "drag anywhere to fly · it fires on its own",
        again: "Play again",
        autofire: "fires on its own",
        reset: "reset",
        quit: "end game",
        music: "music",
        hp: "hp",
        score: "score",
        best: "best",
        hullBonus: "HULL BONUS",
        bossTag: "BOSS",
        bomb: "bomb",
        mother: "MOTHERSHIP",
        close: "Close",
        motherWarn: "WARNING · MOTHERSHIP APPROACHING",
        enraged: "LAST ONE · ENRAGED!",
        events: {
          gold: "GOLD UFO! SHOOT IT DOWN",
          jackpot: "JACKPOT!",
          overdrive: "OVERDRIVE!",
          shower: "METEOR SHOWER!",
          hole: "BLACK HOLE!",
          storm: "ION STORM! WATCH FOR LIGHTNING",
          lock: "LOCKED ON! KEEP MOVING",
        },
        unlock: [
          "New weapon",
          "Bombs unlocked!",
          TOUCH
            ? ["Tap bomb to clear the screen.", "Three per level."]
            : ["Press B to clear the screen.", "Three per level."],
        ],
        hints: {
          upgrades: [
            "Tip",
            "Grab the upgrades!",
            ["New weapons float along the way up.", "Fly into them to fit them."],
          ],
          hearts: ["Tip", "Grab the hearts!", ["Downed aliens drop hearts.", "Fly into them to patch your hull."]],
          wingmen: ["Reinforcements", "Wingmen joined!", ["Two ships fly at your sides", "and fire with you."]],
        },
        split: "THE MOTHERSHIP SPLITS!",
        overlord: "ALIEN OVERLORD",
        overlordWarn: "WARNING · ALIEN OVERLORD APPROACHING",
        ask: {
          label: "Mini game",
          title: "Play Alien Invaders?",
          body: "A short arcade shooter, high over the globe. It plays sound, and Esc quits any time.",
          play: "Play",
          cancel: "Not now",
        },
        bossWarn: "WARNING · BOSS APPROACHING",
        bossesWarn: "WARNING · THREE BOSSES APPROACHING",
        wrecked: "ship destroyed",
        boss: "BOSS",
        weapons: {
          blaster: "Blaster",
          scatter: "Scatter",
          seeker: "Seekers",
          lance: "Lance",
          plasma: "Plasma",
          drones: "Drones",
        },
        levels: [
          {
            label: "Level 1",
            start: ["Lift off"],
            win: ["Level 1 complete", "You win!", ["The boss is down.", "The planet is safe."]],
            cleared: "level 1 cleared!",
          },
          {
            label: "Level 2",
            start: ["The swarm arrives"],
            win: ["Level 2 complete", "Level 2 cleared!", ["You broke through the swarm.", "Legendary flying."]],
            cleared: "level 2 cleared!",
          },
          {
            label: "Level 3",
            start: ["The whole fleet"],
            win: ["Level 3 complete", "Level 3 cleared!", ["You beat the entire fleet.", "The armada's next."]],
            cleared: "level 3 cleared!",
          },
          {
            label: "Level 4",
            start: ["The armada"],
            win: ["Level 4 complete", "Level 4 cleared!", ["You beat the whole armada.", "Rocks ahead…"]],
            cleared: "level 4 cleared!",
          },
          {
            label: "Level 5",
            start: ["Meteor storm"],
            win: ["Level 5 complete", "Level 5 cleared!", ["You flew through the storm.", "One fight left."]],
            cleared: "level 5 cleared!",
          },
          {
            label: "Level 6",
            start: ["The mothership"],
            win: [
              "Level 6 complete",
              "Level 6 cleared!",
              ["The mothership is scrap.", "Now take the fight to their world."],
            ],
            cleared: "level 6 cleared!",
          },
          {
            label: "Level 7 · final",
            start: ["War of the Worlds"],
            win: ["All levels cleared", "Nice job!", ["Reach out and let me know", "you beat the game!"]],
            cleared: "all levels cleared!",
          },
        ],
      };

  /* ── The art: one 28×44 drawing, nose up ──────────────────────────── */
  const ART = {
    fins: "M8 26 L2 36 L8 34 Z M20 26 L26 36 L20 34 Z",
    hull: "M14 1 C19 7 20 14 20 22 C20 28 18 33 14 35 C10 33 8 28 8 22 C8 14 9 7 14 1 Z",
    nose: "M14 1 C16.5 4 18 7.5 18.4 11 L9.6 11 C10 7.5 11.5 4 14 1 Z",
    gear: "M10 29 L5 39 M2.5 39 L7.5 39 M18 29 L23 39 M20.5 39 L25.5 39",
    nozzle: "M11 35 L10 38 L18 38 L17 35 Z",
    flame: "M11 38 Q14 46 17 38 Q14 41 11 38 Z",
    flameCore: "M12.5 38 Q14 43 15.5 38 Q14 40 12.5 38 Z",
  };
  const PORTHOLE = { cx: 14, cy: 17, r: 3.2 };
  const SHAPES = Object.fromEntries(Object.entries(ART).map(([part, d]) => [part, new Path2D(d)]));
  const FLAME = "#ffbd2e";
  const FLAME_CORE = "#ff5f56";
  const BOOM = "#ffbd2e";
  const HOSTILE = "#ff5f56"; // enemy bolts, missiles, mines and lasers
  const WAVY = "#ff922b"; // wavy shots, so they read apart from bolts
  const HEART = "#ff4d6d";
  const LITTLE_GREEN_MAN = "#27c93f";

  /** Pixel art, 3px a pixel, as a Path2D centred on the origin. */
  function sprite(rows) {
    const px = 3;
    const w = rows[0].length;
    const h = rows.length;
    const path = new Path2D();
    rows.forEach((row, j) => {
      [...row].forEach((c, i) => {
        // a hair oversized so neighbouring pixels don't show seams
        if (c === "X") path.rect((i - w / 2) * px, (j - h / 2) * px, px + 0.3, px + 0.3);
      });
    });
    return path;
  }

  // The three classic invaders and a few newer recruits, two frames each.
  const SPRITES = {
    brute: [
      [
        "...XXXXXX...",
        "..XXXXXXXX..",
        ".XX..XX..XX.",
        ".XXXXXXXXXX.",
        "..X.X..X.X..",
        "XXXXXXXXXXXX",
        "X..XXXXXX..X",
        "...XX..XX...",
      ],
      [
        "...XXXXXX...",
        "..XXXXXXXX..",
        ".XX..XX..XX.",
        ".XXXXXXXXXX.",
        "..XX.XX.XX..",
        "XXXXXXXXXXXX",
        "XX.XXXXXX.XX",
        ".XX......XX.",
      ],
    ].map(sprite),
    orb: [
      [
        "...XXX...",
        ".XXXXXXX.",
        ".X.XXX.X.",
        "XXXXXXXXX",
        "XX.X.X.XX",
        "XXXXXXXXX",
        ".XXXXXXX.",
        "..X.X.X..",
        ".X.....X.",
      ],
      [
        "...XXX...",
        ".XXXXXXX.",
        ".X.XXX.X.",
        "XXXXXXXXX",
        "XXX.X.XXX",
        "XXXXXXXXX",
        ".XXXXXXX.",
        ".X..X..X.",
        "X.......X",
      ],
    ].map(sprite),
    spike: [
      [
        "X...X...X",
        ".X.XXX.X.",
        "..XXXXX..",
        ".XX.X.XX.",
        "XXXXXXXXX",
        ".XXXXXXX.",
        "..XXXXX..",
        ".X.XXX.X.",
        "X...X...X",
      ],
      [
        "....X....",
        "X..XXX..X",
        ".XXXXXXX.",
        ".XX.X.XX.",
        "XXXXXXXXX",
        ".XXXXXXX.",
        ".XXXXXXX.",
        "X..XXX..X",
        "....X....",
      ],
    ].map(sprite),
    beetle: [
      [
        "X.........X",
        ".X..XXX..X.",
        "..XXXXXXX..",
        ".XX.XXX.XX.",
        "XXXXXXXXXXX",
        "..XXXXXXX..",
        ".X.X...X.X.",
        "X..X...X..X",
      ],
      [
        "X.........X",
        ".X..XXX..X.",
        "..XXXXXXX..",
        ".XX.XXX.XX.",
        "XXXXXXXXXXX",
        "..XXXXXXX..",
        "X.X.....X.X",
        "...X...X...",
      ],
    ].map(sprite),
    eye: [
      ["..XXXXXX..", ".XXXXXXXX.", "XXX....XXX", "XX..XX..XX", "XX..XX..XX", "XXX....XXX", ".XXXXXXXX.", "..XXXXXX.."],
      ["..XXXXXX..", ".XXXXXXXX.", "XXX....XXX", "XX...XX.XX", "XX...XX.XX", "XXX....XXX", ".XXXXXXXX.", "..X.XX.X.."],
    ].map(sprite),
    jelly: [
      ["...XXX...", ".XXXXXXX.", "XX.XXX.XX", "XXXXXXXXX", "X.X.X.X.X", "X.X.X.X.X", ".X.X.X.X."],
      ["...XXX...", ".XXXXXXX.", "XX.XXX.XX", "XXXXXXXXX", ".X.X.X.X.", ".X.X.X.X.", "X.X.X.X.X"],
    ].map(sprite),
    crab: [
      [
        "..X.....X..",
        "...X...X...",
        "..XXXXXXX..",
        ".XX.XXX.XX.",
        "XXXXXXXXXXX",
        "X.XXXXXXX.X",
        "X.X.....X.X",
        "...XX.XX...",
      ],
      [
        "..X.....X..",
        "X..X...X..X",
        "X.XXXXXXX.X",
        "XXX.XXX.XXX",
        "XXXXXXXXXXX",
        ".XXXXXXXXX.",
        "..X.....X..",
        ".X.......X.",
      ],
    ].map(sprite),
    squid: [
      ["...XX...", "..XXXX..", ".XXXXXX.", "XX.XX.XX", "XXXXXXXX", "..X..X..", ".X.XX.X.", "X.X..X.X"],
      ["...XX...", "..XXXX..", ".XXXXXX.", "XX.XX.XX", "XXXXXXXX", ".X.XX.X.", "X......X", ".X....X."],
    ].map(sprite),
    octopus: [
      [
        "....XXXX....",
        ".XXXXXXXXXX.",
        "XXXXXXXXXXXX",
        "XXX..XX..XXX",
        "XXXXXXXXXXXX",
        "...XX..XX...",
        "..XX.XX.XX..",
        "XX........XX",
      ],
      [
        "....XXXX....",
        ".XXXXXXXXXX.",
        "XXXXXXXXXXXX",
        "XXX..XX..XXX",
        "XXXXXXXXXXXX",
        "..XXX..XXX..",
        ".XX..XX..XX.",
        "..XX....XX..",
      ],
    ].map(sprite),
    // the heavy: an armoured hulk with twin cannons and treads
    tank: [
      [
        "..XX........XX..",
        "..XX..XXXX..XX..",
        ".XXXXXXXXXXXXXX.",
        "XXXX..XXXX..XXXX",
        "XXXXXXXXXXXXXXXX",
        "XX.XXXX..XXXX.XX",
        "XXXXXXXXXXXXXXXX",
        ".XXXXXXXXXXXXXX.",
        "X.X.X.X..X.X.X.X",
        ".X.X.X....X.X.X.",
      ],
      [
        "..XX........XX..",
        "..XX..XXXX..XX..",
        ".XXXXXXXXXXXXXX.",
        "XXXX..XXXX..XXXX",
        "XXXXXXXXXXXXXXXX",
        "XX.XXXX..XXXX.XX",
        "XXXXXXXXXXXXXXXX",
        ".XXXXXXXXXXXXXX.",
        ".X.X.X....X.X.X.",
        "X.X.X.X..X.X.X.X",
      ],
    ].map(sprite),
  };

  /* ── Tuning ─────────────────────────────────────────────────────── */
  const SHIP_SPEED = 560; // px/s the arrow keys move the ship around the view
  const GRIP = 28; // per second: how quickly the ship takes up the speed you ask for
  const TOUCH_SPEED = 2000; // px/s cap on chasing your finger, so a flick isn't a teleport
  const TOUCH_GAIN = 1.3; // the ship moves a bit further than your finger does
  const TOUCH_CHASE = 17; // per second: how hard the ship closes on where your finger wants it
  const TOUCH_GRIP = 40; // a firmer grip than the keys, so it tracks the finger snugly
  const BANK = 14; // deg the ship leans into a sideways move
  const EDGE = 26; // px the ship keeps from the sides and top of the view
  const FLOOR = 36; // px it keeps above the HUD at the bottom of the view
  const SCROLL_MIN = 90; // px/s: the sky never crawls slower than this…
  const SCROLL_MAX = 240; // …or races faster, however long the sky is
  const SCROLL_DELAY = 1400; // ms on the pad before the sky starts to scroll
  const SCROLL_EASE = 1.6; // s for the scroll to come up to speed
  const STAY = [7000, 12000]; // ms an alien sticks around before peeling off
  const SCALE = 42 / 28; // flying, the rocket is 42px wide
  const ICON_SCALE = 14 / 28; // on the page, before takeoff, it's 14px wide
  const SKY_HEIGHT = 5500; // px there is to climb, from the launch pad to the boss
  const LAUNCH_TIME = 0.35; // s to grow off the launch pad and tuck the gear away
  const ROCK_AREA = 340000; // px² of view per rock: 3 on a 1280×800 window
  const ROCKS_MIN = 2;
  const ROCKS_MAX = 4;
  const ROCK_GAP = 170; // px of open space wanted between rocks
  const ROCK_PUSH = 70; // px/s² nudging rocks that drift too close apart
  const ROCK_TOP_SPEED = 170; // px/s, so the nudging can't fling them
  const PILOT_CLEAR = 280; // px kept clear around the pilot when a field appears
  const ROCK_FALL = [70, 150]; // px/s the debris tumbles down the view
  const SPLIT_MIN_R = 16; // rocks smaller than this shatter instead of splitting
  const RESPAWN_DELAY = 1200; // ms after the field is shot clear
  const BULLET_SPEED = 950;
  const BULLET_LIFE = 1.3; // s
  const MAX_BULLETS = 420; // all your shots in flight at once
  const MAX_SHOTS = 650; // all the aliens' shots at once
  const MAX_BOOMS = 140; // blast rings drawn at once
  const MAX_HEARTS = 24; // hearts floating at once

  /* The arsenal. The blaster is always fitted; each upgrade found around
     the sky adds a weapon that fires alongside it (every `cooldown` ms),
     each its own way: scatter adds four angled pellets to every blaster
     shot, seekers home in on the nearest alien, the lance pierces
     straight through everything in its path, plasma bursts in a blast
     that wipes out whatever's near, and drones orbit the ship, chewing
     up aliens and blocking shots. */
  const WEAPONS = {
    blaster: { color: null, cooldown: 190, dmg: 1, r: 4 }, // the site's accent
    scatter: { color: "#ff922b", dmg: 1, r: 4 },
    seeker: { color: "#51cf66", cooldown: 900, dmg: 1, r: 6 },
    lance: { color: "#22b8cf", cooldown: 480, dmg: 2, r: 7 },
    plasma: { color: "#cc5de8", cooldown: 1000, dmg: 3, r: 10 },
    drones: { color: "#fcc419", dmg: 1 },
  };
  const UPGRADE_KINDS = ["scatter", "seeker", "lance", "plasma", "drones"];
  const SEEKER_SPEED = 560;
  const SEEKER_TURN = 7; // rad/s
  const LANCE_SPEED = 1500;
  const PLASMA_SPEED = 430;
  const PLASMA_BLAST = 90; // px
  const DRONE_ORBIT = 56; // px from the ship
  const DRONE_R = 7;
  const DRONE_SPIN = 4.5; // rad/s
  const DRONE_BITE = 250; // ms between a drone's bites of the same alien

  /* The levels, each won to unlock the next. Level 1 is the normal run.
     From level 2 you fly a gunship: more barrels, faster reloads and
     harder-hitting shots each level, though the other guns still have to
     be found on the way up (the ones you've found stay fitted). The
     aliens keep pace: armoured, quicker, sharper-eyed (they lead their
     shots), and firing bullet-hell patterns (denser fans, wider rings,
     spirals) at faster shots. Fewer of them at once than you'd think:
     each level's a handful of tough ones, not a swarm. The hull grows a
     little and hearts are rare.
     `climb` is roughly how many seconds the sky takes to scroll by
     (kept within SCROLL_MIN and SCROLL_MAX); `barrels` the
     blaster's; `power` multiplies the damage of every gun; `fire` and
     `enemyFire` speed up reloads; `shotSpeed`
     their shots; `lead` how far ahead of you they aim (0 is straight at
     you, 1 where you'll be if you hold your course); `danmaku` thickens every alien pattern; `onScreen`
     caps aliens at once, a new formation arriving every `waveGap` ms;
     `waves` are the formations this level can send; `hearts` scales the
     chance of a heart; `armour` is extra hull on every alien (and `frail`, where
     given, shrinks their own); `bossHp`
     multiplies the boss's; `bosses` is how many wait at the top (three
     for the finale); `bossPhase` is how angry they start; `wild`
     turns on the screen shake and the rainbow edge. `rocks` multiplies
     the debris and `rockSpeed` how fast it falls (the meteor storm);
     `sky` is the hues of the nebulae drifting behind it all. `bombs` is
     how many screen-clearing bombs each level starts with (from level
     3), and `bossStyle` gives a boss its own trick: "meteors" hurls
     rocks between its other attacks, "split" is one huge mothership
     that breaks into three when it's half gone, and "overlord" an even
     bigger one, over its home world. `hint` is a tip card shown once the
     start card's gone, `wingmen` puts two little ships at your sides,
     `world` draws the aliens' planet at the top of the sky, and `aid`
     floats hearts in all through the boss fight. `backdrop` is the
     level's own sky: a far-off planet (its hue, size, side and whether
     it has rings), the stars' tint, and a layer of its own ("aurora",
     "fleet", "grid", "dust", "alarm" or "spores"). So no two levels feel
     alike, each also has its own `roster` (the only kinds of alien it
     sends, beyond the ones a formation names), its own `events` and,
     on one, a `hazard`: "lightning" (an ion storm striking down the
     view). Events are kept rare, at most a couple a level, so the view
     stays readable. `army` multiplies the size of the hordes. */
  const MODES = [
    {
      climb: 32,
      barrels: 1,
      power: 1.1,
      hp: 6,
      fire: 0.9,
      enemyFire: 1.25,
      shotSpeed: 1.1,
      speed: 1.08,
      danmaku: 0,
      lead: 0,
      onScreen: 10,
      waveGap: 2100,
      waves: ["trickle", "invaders", "vee", "pincer", "snake", "tanks"],
      events: ["gold"],
      hearts: 0.85,
      drones: 2,
      flails: 0,
      armour: 0,
      bossHp: 1.45,
      bosses: 1,
      bossPhase: 0,
      wild: false,
      rocks: 1,
      rockSpeed: 1,
      sky: [210, 160],
      bombs: 0,
      bossStyle: null,
      hint: "upgrades",
      backdrop: { planet: { hue: 205, r: 46, x: 0.84, ring: false }, star: null, layer: null },
    },
    {
      climb: 36,
      barrels: 5,
      power: 1.5,
      hp: 6,
      fire: 1.6,
      enemyFire: 1.6,
      shotSpeed: 1.2,
      speed: 1.3,
      danmaku: 1,
      lead: 0.4,
      onScreen: 12,
      waveGap: 2100,
      waves: ["snake", "rain", "pincer", "trickle", "vee"],
      roster: ["scout", "squid", "weaver", "kamikaze", "crab", "pulser", "brute", "lancer"],
      events: ["gold"],
      hearts: 0.6,
      drones: 3,
      flails: 1,
      armour: 3,
      bossHp: 5.6,
      bosses: 1,
      bossPhase: 0,
      wild: false,
      rocks: 1,
      rockSpeed: 1,
      sky: [285, 220],
      bombs: 0,
      bossStyle: null,
      hint: "hearts",
      backdrop: { planet: { hue: 30, r: 90, x: 0.14, ring: true }, star: 270, layer: "aurora" },
    },
    {
      climb: 40,
      barrels: 7,
      power: 2,
      hp: 8,
      fire: 2,
      enemyFire: 2,
      shotSpeed: 1.35,
      speed: 1.2,
      danmaku: 2,
      lead: 0.55,
      onScreen: 14,
      waveGap: 1900,
      waves: ["vee", "pincer", "tanks", "trickle"],
      roster: ["ufo", "bomber", "grabber", "hunter", "lancer", "sentry", "cruiser"],
      events: ["gold"],
      hearts: 0.5,
      drones: 4,
      flails: 2,
      armour: 4,
      bossHp: 11,
      bosses: 1,
      bossPhase: 1,
      wild: true,
      rocks: 1,
      rockSpeed: 1,
      sky: [350, 260],
      bombs: 3,
      bossStyle: null,
      backdrop: { planet: { hue: 8, r: 64, x: 0.8, ring: false }, star: 0, layer: "fleet" },
    },
    {
      climb: 44,
      barrels: 9,
      power: 2.5,
      hp: 10,
      fire: 2.4,
      enemyFire: 2.4,
      shotSpeed: 1.5,
      speed: 1.35,
      danmaku: 3,
      lead: 0.7,
      onScreen: 16,
      waveGap: 1800,
      waves: ["tanks", "tanks", "invaders", "pincer", "trickle"],
      roster: ["tank", "dreadnought", "cruiser", "lancer", "sentry", "octopus", "brute", "spinner"],
      events: ["gold"],
      hazard: "lightning",
      hearts: 0.4,
      drones: 5,
      flails: 3,
      armour: 5,
      bossHp: 12.5,
      bosses: 3,
      bossPhase: 2,
      wild: true,
      rocks: 1,
      rockSpeed: 1,
      sky: [25, 330],
      bombs: 3,
      bossStyle: null,
      backdrop: { planet: { hue: 315, r: 120, x: 0.88, ring: true }, star: 320, layer: "grid" },
    },
    // the meteor storm: three times the rocks, falling nearly twice as fast,
    // and a boss that throws them
    {
      climb: 46,
      barrels: 9,
      power: 2.7,
      hp: 10,
      fire: 2.5,
      enemyFire: 2.4,
      shotSpeed: 1.5,
      speed: 1.35,
      danmaku: 3,
      lead: 0.7,
      onScreen: 14,
      waveGap: 1800,
      waves: ["trickle", "vee", "pincer", "snake"],
      roster: ["hunter", "bomber", "ufo", "scout", "kamikaze", "lancer"],
      events: ["shower"],
      hearts: 0.5,
      drones: 5,
      flails: 3,
      armour: 5,
      bossHp: 19,
      bosses: 1,
      bossPhase: 2,
      wild: true,
      rocks: 3,
      rockSpeed: 1.8,
      sky: [35, 15],
      bombs: 3,
      bossStyle: "meteors",
      backdrop: { planet: { hue: 22, r: 150, x: 0.1, ring: false }, star: 35, layer: "dust" },
    },
    // a mothership that splits into three
    {
      climb: 48,
      barrels: 11,
      power: 3,
      hp: 12,
      fire: 2.7,
      enemyFire: 2.7,
      shotSpeed: 1.6,
      speed: 1.45,
      danmaku: 3,
      lead: 0.85,
      onScreen: 16,
      waveGap: 1700,
      waves: ["invaders", "pincer", "trickle", "tanks"],
      roster: ["spinner", "octopus", "pulser", "lancer", "sentry", "hunter", "grabber", "dreadnought"],
      events: ["hole", "gold"],
      hearts: 0.4,
      drones: 6,
      flails: 3,
      armour: 6,
      bossHp: 15.5,
      bosses: 1,
      bossPhase: 2,
      wild: true,
      rocks: 1.5,
      rockSpeed: 1.2,
      sky: [320, 0],
      bombs: 3,
      bossStyle: "split",
      aid: true,
      backdrop: { planet: null, star: 350, layer: "alarm" },
    },
    // the finale, War of the Worlds: the aliens' army, wave on wave of
    // weak ones that pop at a touch (you mow them down, two wingmen beside
    // you), though their fire all together still takes some dodging; their
    // home world at the top of the sky and an even bigger overlord over it
    {
      climb: 52,
      barrels: 13,
      power: 3.2,
      hp: 13,
      fire: 2.8,
      enemyFire: 1.4,
      shotSpeed: 1.45,
      speed: 1.45,
      danmaku: 1,
      lead: 0.6,
      onScreen: 48,
      waveGap: 750,
      army: 1.25,
      waves: ["horde", "invaders", "vee", "pincer", "snake", "tanks"],
      roster: ["squid", "crab", "octopus", "kamikaze", "scout", "weaver", "ufo", "lancer", "tank"],
      events: ["gold"],
      hearts: 0.2,
      drones: 6,
      flails: 3,
      armour: 0,
      frail: 0.6,
      bossHp: 15.5,
      bosses: 1,
      bossPhase: 2,
      wild: true,
      rocks: 1,
      rockSpeed: 1.1,
      sky: [130, 160],
      bombs: 3,
      bossStyle: "overlord",
      aid: true,
      hint: "wingmen",
      wingmen: true,
      world: true,
      backdrop: { planet: null, star: 120, layer: "spores" },
    },
  ];
  const LAST_LEVEL = MODES.length - 1; // the finale
  const BOOM_TIME = 480; // ms
  const GLIDE_TIME = 700; // ms for the camera to follow a reset down the sky
  const MISSION_TIME = 3400; // ms the call to action stays up

  /* ── Combat ───────────────────────────────────────────────────────── */
  const MAX_HP = MODES[0].hp;
  const SHIP_R = 15; // the rocket's hit circle, for rocks, rams and blasts
  const SHIP_CORE = 7; // bullets only count on the cockpit: room to dodge the bullet hell
  const ROCK_DAMAGE = 1;
  const SHOT_DAMAGE = 2; // missiles and mines
  const BEAM_DAMAGE = 2; // an alien's laser
  const BOSS_BEAM_DAMAGE = 3; // a boss's
  const BLOW_DAMAGE = 2; // hammers, flails and shockwaves
  const KAMIKAZE_DAMAGE = 3;
  const CHIP_DAMAGE = 0.25; // the little bolts and wavy shots: a quarter of a heart
  const REGEN_TIME = 90000; // ms for the hull to mend one heart on its own: very slowly
  const RAM_DAMAGE = 3; // to both of you
  const KNOCK = 260; // px/s shove away from whatever you hit
  const SPAWN_SHIELD = 1500; // ms untouchable on boarding and after a reset
  const HURT_SHIELD = 1200; // ms untouchable after a hit
  const FLASH_TIME = 320; // ms the edges glow red after a hit
  const WRECK_TIME = 1600; // ms of fireworks before the rocket goes home
  const ENEMY_FIRST = 1200; // ms of peace after boarding
  const ENEMY_SEP = 190; // px enemies try to keep between each other
  const ENEMY_GROW = 1.35; // every alien's drawn and hit this much bigger than its sprite
  const BIG_HP = 0.6; // the heavies get this much more hull each level up
  const SHOT_SPEED = 300;
  const SHOT_LIFE = 2.6; // s
  const MISSILE_SPEED = 185;
  const MISSILE_TURN = 2.3; // rad/s a missile can turn to follow you
  const MISSILE_LIFE = 4.5; // s
  const MINE_LIFE = 8; // s a mine floats before fizzling
  const MINE_ARM = 0.5; // s before a fresh mine can hurt you
  const WAVE_AMP = 26; // px a wavy shot swings either side of its line
  const BURST_GAP = 150; // ms between the shots of a burst
  const FAN = 0.28; // rad between the shots of a volley
  const HEART_LIFE = 9000; // ms before an uncollected heart drifts off
  const HEART_RATE = 0.3; // every heart drop's odds, aliens' and bosses' alike: under a third what they were
  // up close
  const HAMMER_REACH = 54; // px from a brute to its hammer head
  const HAMMER_R = 11;
  const WAVE_REACH = 230; // px a shockwave spreads
  const WAVE_TIME = 700; // ms it takes
  const WAVE_CHARGE = 650; // ms of glowing before it goes off
  const FUSE = 450; // ms a kamikaze flashes before it blows
  const KAMIKAZE_BLAST = 90; // px
  const TRACTOR_REACH = 360; // px
  const TRACTOR_PULL = 950; // px/s²: less than your grip, so you can pull free
  const FLAIL_REACH = 210; // px from the boss to its flails
  const FLAIL_R = 18;

  /* ── Score ────────────────────────────────────────────────────────── */
  const COMBO_TIME = 2200; // ms between kills to keep a combo going
  const COMBO_STEP = 5; // kills per step up the multiplier
  const COMBO_MAX = 8;
  const BOSS_POINTS = 5000;
  const ROCK_POINTS = 5;
  const SHOT_POINTS = 15; // a missile or mine shot down
  const HEART_POINTS = 100;
  const HULL_POINTS = 500; // per heart left when a level's won

  /* ── The backdrop ─────────────────────────────────────────────────── */
  const STAR_AREA = 12000; // px² of view per star
  // far, middle and near: how fast each layer scrolls against the sky, and how it looks
  const STAR_LAYERS = [
    { depth: 0.12, r: 0.6, alpha: 0.2 },
    { depth: 0.3, r: 0.9, alpha: 0.32 },
    { depth: 0.65, r: 1.3, alpha: 0.5 },
  ];
  const STAR_DRIFT = 28; // px/s the far sky keeps drifting even when the sky stops
  const MAX_SPARKS = 260;

  /* ── Bombs (from level 3): B, or the touch button, wipes the screen ── */
  const BOMB_DAMAGE = 14; // to every alien in view, times the level's punch
  const BOMB_BOSS = 0.06; // of a boss's full hull
  const BOMB_SHIELD = 1200; // ms untouchable after one goes off
  const BOMB_FLASH = 450; // ms the screen flashes white
  // the gunship shreds an ordinary boss in seconds, so the mothership is a
  // long fight: about a minute, start to finish
  const SPLIT_HP = 2.4; // each piece of a split mothership, against a lone boss
  const MOTHER_HP = 16; // the mothership's hull, against a lone boss
  const MOTHER_K = 1.9; // and its size (less on a narrow view)
  const MOTHER_RELOAD = 0.75; // it fires this much more often
  const RAGE_RELOAD = 0.5; // the last piece standing, more often still
  const MOTHER_AID = 8000; // ms between the hearts that float in while you fight it
  const SPLIT_AID = 3; // hearts it drops when it breaks apart
  // the mothership's own attacks, on top of a boss's
  const MOTHER_ATTACKS = [
    "twinSweep",
    "fan9",
    "hangar",
    "curtain",
    "spiral",
    "ring24",
    "curtain",
    "missiles4",
    "flower",
    "twinSweep",
    "hangar",
    "wave6",
  ];
  const HANGAR = ["kamikaze", "scout", "crab", "kamikaze"]; // the escorts it launches
  // the overlord: bigger than the mothership, never splits, and its world
  // hurls rocks up at you between its other attacks
  const OVERLORD_HP = 22; // its hull, against a lone boss
  const OVERLORD_K = 2.6; // and its size (less on a narrow view)
  const OVERLORD_ATTACKS = [
    "twinSweep",
    "fan9",
    "hangar",
    "curtain",
    "spiral",
    "meteors",
    "ring24",
    "hangar",
    "missiles4",
    "flower",
    "curtain",
    "wave6",
    "spiral",
    "meteors",
  ];
  /* ── Wingmen (the finale): two little ships flying at your sides ──── */
  const WING_GAP = 62; // px out to either side
  const WING_DROP = 22; // px behind you
  const WING_SCALE = 0.62; // their size against yours
  const WING_FOLLOW = 9; // per second: how snugly they hold formation
  const WING_BARRELS = 3;
  const WING_COLOR = "#74c0fc";

  /* ── Events: every so often on the climb something unexpected happens:
     a gold UFO streaking past (shoot it for a jackpot and an overdrive
     orb), a meteor shower, or a black hole that drags in you, the
     aliens and their fire alike, and burns anyone, bosses too, who
     gets close. ──────────────────────────────────── */
  const EVENT_FIRST = 15000; // ms into a level before the first
  const EVENT_GAP = [26000, 36000]; // ms between them: a couple a level at most
  const GOLD_STAY = 5500; // ms the gold UFO hangs around
  const OVERDRIVE_TIME = 7000; // ms of double fire and two more barrels
  const BOOST_LIFE = 9000; // ms an overdrive orb floats before it's gone
  const SHOWER_TIME = 5000; // ms of meteors
  const SHOWER_GAP = 190; // ms between them, roughly
  const HOLE_TIME = 6500; // ms a black hole is open
  const HOLE_REACH = 380; // px it pulls from
  const HOLE_PULL = 2300; // px/s² at its heart: less than your grip, so you can pull free
  const HOLE_CORE = 26; // px: anything this close is swallowed
  const HOLE_BURN = 120; // px: inside this it burns everyone, you included
  const HOLE_BITE = 300; // ms between its burns
  const HOLE_ALIEN = 0.25; // of an alien's full hull per burn
  const HOLE_BOSS = 0.01; // of a boss's full hull per burn
  const ARRIVE_TIME = 900; // ms for the pieces to glide out to their lanes
  /* ── The hazard, the armada's own: an ion storm whose lightning
     strikes down the whole view, a flickering warning line first,
     hurting you and the aliens alike. ── */
  const STRIKE_GAP = [3600, 6000]; // ms between lightning strikes
  const STRIKE_WARN = 950; // ms of warning before one lands
  const STRIKE_TIME = 260; // ms the bolt lights the view
  const STRIKE_R = 24; // px either side of its line that it burns
  const STRIKE_DAMAGE = 8; // to an alien, times the level's punch
  const STRIKE_HURT = 2; // to you
  // On a narrow view a boss has nowhere to go but over you, where every shot
  // lands, and it would be down in seconds: its hull grows, and the lock-on
  // below comes round sooner, by up to CRAMPED times
  const ROOMY = 1100; // px of view with room for a boss to get away
  const CRAMPED = 1.5;
  /* ── Lock-on, on every level: hold one spot for long and the aliens
     find your range. A target closes in on where you are, then the spot
     goes up. Flying on out of the ring is all it takes. ── */
  const LOCK_ROAM = 110; // px from where you settled that counts as moving on
  const LOCK_TIME = 2200; // ms in one spot before they lock on
  const LOCK_AGAIN = 1100; // ms before the next one, if you stay
  const LOCK_FIRST = 6000; // ms into a level before they start looking: its opening cards are gone by then
  const LOCK_WARN = 950; // ms the target takes to close in
  const LOCK_R = 62; // px the blast covers
  const LOCK_HURT = 2;
  const LOCK_MORE = 2; // and this much more each time you stay for another

  /* The rogues' gallery. `from` is how far up the sky (in tenths of the
     climb) a kind starts showing up on level 1, `weight` how often it's
     picked once it does, `heart` the chance it drops a heart. Saucers enter
     from the side, invaders drop in from above, and each flies as `move`
     says and fights as `attack` says:
     aim (bolts at you, in volleys or bursts), ring (bolts every which way),
     wave (wavy bolts), missile (homing, can be shot down), mine (left
     floating, can be shot down), laser (a warning line, then a beam that
     stutters, cutting out at the same spots along it every time) or sweep
     (a laser that swings across as it fires). The heavies have an `alt`
     too, every other volley: a laser, or "twin" sweeping beams.
     Some fight up close instead, as `prox` says: a swinging hammer, a
     shockwave, a kamikaze blast or a tractor beam. */
  const ENEMIES = {
    // strafes sideways at a cruising height; two hits
    ufo: {
      look: "saucer",
      color: "#ff5f56",
      scale: 1,
      r: 20,
      hp: 2,
      speed: 110,
      move: "strafe",
      attack: "aim",
      reload: [1600, 2600],
      spread: 0.5,
      volley: 1,
      burst: 1,
      heart: 0.3,
      weight: 3,
      from: 0,
    },
    // homes in slowly enough to outrun; one hit, sharper aim
    crab: {
      look: "crab",
      color: "#a970ff",
      r: 15,
      hp: 1,
      speed: 80,
      move: "home",
      attack: "aim",
      reload: [2200, 3400],
      spread: 0.2,
      volley: 1,
      burst: 1,
      heart: 0.1,
      weight: 3,
      from: 0,
    },
    // small, quick and twitchy, firing wavy shots
    scout: {
      look: "saucer",
      color: "#15aabf",
      scale: 0.65,
      r: 13,
      hp: 1,
      speed: 190,
      move: "zigzag",
      attack: "wave",
      reload: [1300, 2000],
      spread: 0.6,
      volley: 1,
      heart: 0.1,
      weight: 2,
      from: 1,
    },
    // never fires: it lunges, and ramming costs you
    squid: {
      look: "squid",
      color: "#ff5fa2",
      r: 12,
      hp: 1,
      speed: 120,
      move: "lunge",
      attack: null,
      heart: 0.1,
      weight: 2,
      from: 2,
    },
    // keeps its distance and lobs homing missiles
    hunter: {
      look: "beetle",
      color: "#ffd43b",
      r: 16,
      hp: 2,
      speed: 95,
      move: "keepaway",
      attack: "missile",
      reload: [3000, 4200],
      volley: 1,
      heart: 0.25,
      weight: 2,
      from: 3,
    },
    // strafes overhead, sowing mines
    bomber: {
      look: "saucer",
      color: "#94d82d",
      scale: 0.9,
      r: 18,
      hp: 2,
      speed: 90,
      move: "strafe",
      attack: "mine",
      reload: [2400, 3400],
      volley: 2,
      heart: 0.25,
      weight: 2,
      from: 4,
    },
    // slow and sturdy, fires in bursts of three
    octopus: {
      look: "octopus",
      color: "#5c7cfa",
      r: 17,
      hp: 2,
      speed: 55,
      move: "home",
      attack: "aim",
      reload: [2600, 3600],
      spread: 0.25,
      volley: 1,
      burst: 3,
      heart: 0.2,
      weight: 2,
      from: 5,
    },
    // swoops down at you weaving side to side, firing wavy pairs, and on out the bottom
    weaver: {
      look: "squid",
      color: "#38d9a9",
      r: 13,
      hp: 1,
      speed: 150,
      move: "swoop",
      attack: "wave",
      reload: [1800, 2600],
      spread: 0.3,
      volley: 2,
      heart: 0.15,
      weight: 2,
      from: 5,
    },
    // drifts and spins, spraying a ring of bolts
    spinner: {
      look: "jelly",
      color: "#e599f7",
      r: 15,
      hp: 2,
      speed: 50,
      move: "drift",
      spin: true,
      attack: "ring",
      ring: 10,
      reload: [2600, 3400],
      heart: 0.25,
      weight: 2,
      from: 6,
    },
    // hangs back, then fires a laser along a warning line
    lancer: {
      look: "eye",
      color: "#4dabf7",
      r: 14,
      hp: 2,
      speed: 75,
      move: "keepaway",
      attack: "laser",
      reload: [2600, 3600],
      heart: 0.25,
      weight: 2.25,
      from: 3,
    },
    // a bigger eye drifting about up ahead, whose beam sweeps across the view
    sentry: {
      look: "eye",
      color: "#9775fa",
      scale: 1.3,
      r: 18,
      hp: 3,
      speed: 55,
      move: "drift",
      attack: "sweep",
      reload: [3200, 4200],
      heart: 0.3,
      weight: 2,
      from: 6,
    },
    // lumbers in swinging a hammer on a long arm: stay out of its reach
    brute: {
      look: "brute",
      color: "#f76707",
      r: 17,
      hp: 3,
      speed: 70,
      move: "home",
      attack: null,
      prox: "hammer",
      heart: 0.3,
      weight: 2,
      from: 1,
    },
    // floats in close, glows, then lets off a shockwave ring
    pulser: {
      look: "orb",
      color: "#f06595",
      r: 14,
      hp: 2,
      speed: 90,
      move: "keepaway",
      range: 140,
      attack: null,
      prox: "shockwave",
      reload: [2200, 3000],
      heart: 0.25,
      weight: 2,
      from: 2,
    },
    // dives straight at you and blows up when it gets close
    kamikaze: {
      look: "spike",
      color: "#fa5252",
      r: 12,
      hp: 1,
      speed: 180,
      move: "home",
      attack: null,
      prox: "kamikaze",
      heart: 0.05,
      weight: 2,
      from: 2,
    },
    // reels you in with a tractor beam, and shoots while it does
    grabber: {
      look: "saucer",
      color: "#cc5de8",
      scale: 0.95,
      r: 18,
      hp: 3,
      speed: 80,
      move: "keepaway",
      range: 220,
      attack: "aim",
      reload: [2400, 3400],
      spread: 0.4,
      volley: 1,
      prox: "tractor",
      heart: 0.3,
      weight: 2,
      from: 3,
    },
    // a big one: tough, slow, fans three shots at once, always pays out
    cruiser: {
      look: "saucer",
      color: "#ff8c42",
      scale: 1.6,
      r: 32,
      hp: 9,
      speed: 60,
      move: "strafe",
      big: true,
      attack: "aim",
      alt: "laser",
      reload: [2200, 3000],
      spread: 0.1,
      volley: 3,
      burst: 1,
      heart: 1,
      weight: 1,
      from: 4,
      max: 1,
    },
    // the tank: a slow armoured hulk grinding down the view, soaking up
    // fire and pounding back with bursts of cannon fans
    tank: {
      look: "tank",
      color: "#e67700",
      scale: 1.6,
      r: 36,
      hp: 16,
      speed: 34,
      move: "descend",
      big: true,
      attack: "aim",
      alt: "laser",
      reload: [1500, 2200],
      spread: 0.15,
      volley: 3,
      burst: 2,
      heart: 1,
      weight: 1,
      from: 2,
      max: 2,
    },
    // events only: a gold UFO streaking past, unarmed, worth a jackpot
    golden: {
      look: "saucer",
      color: "#ffd43b",
      scale: 0.8,
      r: 16,
      hp: 5,
      speed: 240,
      move: "strafe",
      attack: null,
      heart: 1,
      weight: 0,
      from: 0,
      points: 2500,
      gold: true,
    },
    // the dreadnought: a huge, slow saucer up ahead that rings the sky with bolts
    dreadnought: {
      look: "saucer",
      color: "#d6336c",
      scale: 2.5,
      r: 50,
      hp: 26,
      speed: 32,
      move: "strafe",
      big: true,
      attack: "ring",
      alt: "twin",
      ring: 14,
      reload: [2000, 2800],
      heart: 1,
      weight: 1,
      from: 5,
      max: 1,
    },
  };

  /* The boss: a huge mothership parked at the very top of the sky, where
     the scroll ends. It only fights while it's on screen, and gets meaner
     as its hull drops: each phase picks its attacks from a longer, nastier
     list. `y` is how far down the sky it hovers, less on a short view. */
  const BOSS = {
    look: "saucer",
    color: "#ff3d7f",
    scale: 5.2,
    hp: 90,
    y: 270,
    rx: 114,
    ry: 57, // the hit ellipse, centred a little above the rim
    speed: [85, 120, 160], // px/s strafing in each phase
    reload: [
      [1400, 1900],
      [1050, 1500],
      [750, 1150],
    ],
    colors: ["#ff3d7f", "#ff6b3d", "#ff2a2a"],
    attacks: [
      ["fan7", "sweep", "ring16", "missiles3", "spiral", "fan7", "flower", "wave4"],
      ["spiral", "sweep", "fan9", "ring20", "wave5", "missiles4", "flower", "sweep", "mines"],
      ["sweep", "spiral", "ring24", "missiles4", "flower", "wave6", "fan9", "spiral", "mines", "sweep", "flower"],
    ],
  };

  /* ── State. Rocket, rocks, enemies and every shot live in the sky's own
     px, from its top; the canvas subtracts `shown` when drawing. The camera
     (`cam`, the top of the view) climbs on its own and the rocket rides
     along with it, so anything left sitting still drifts down past you. ── */
  let x = 0;
  let y = 0;
  let vx = 0; // the ship's own speed around the view, px/s
  let vy = 0;
  let heading = 0; // degrees, 0 = nose up: only ever a lean into a turn
  let cam = 0; // sky px at the top of the view
  let shown = 0; // where the view is drawn from: the camera, or gliding to it
  let camStart = 1; // where this climb began, for the progress bar
  let scrollSpeed = SCROLL_MIN; // px/s this level climbs at
  let scrollAt = 0; // when the climb gets going
  let shownDone = -1; // the progress last put on the banner
  /* px the view moved this frame (negative climbing). Everything in the
     air rides along with it, the way it does in Raiden: aliens, their
     fire, hearts, falling debris. Only the sky itself (and mines left
     floating, and wreckage) slides past. */
  let ride = 0;
  let driving = false;
  let thrusting = false;
  let launchFrom = 1; // scale the rocket grows from on takeoff
  let launchT = 1; // 0 → 1 over LAUNCH_TIME
  let rocks = [];
  let bullets = [];
  let booms = [];
  let enemies = [];
  let shots = []; // enemy fire: bolts, wavy shots, missiles and mines
  let beams = []; // lasers, charging or firing
  let hearts = [];
  let bosses = []; // one at the top of the sky; three for the finale
  let bossSeen = false; // the first of them has come into view: the fight is on
  let won = false;
  let level = 0; // index into MODES
  let shake = 0; // level 3: px the view shakes
  let weapons = new Set(["blaster"]);
  let lastFired = {}; // weapon → when it last fired
  let droneSpin = 0;
  let waves = []; // shockwaves spreading
  let trail = []; // levels 2 and 3: a rainbow exhaust
  let wingmen = []; // the finale: two little ships at your sides
  let world = null; // the finale: the aliens' planet at the top of the sky
  let maxHp = MAX_HP;
  const mode = () => MODES[level];

  /* Glows (canvas shadows) are the costliest thing to draw. When frames
     start running slow (a packed level on a modest machine), they switch
     off until things calm down again. */
  let lowFx = false;
  let frameAvg = 1 / 60; // s, smoothed
  const glow = (blur) => (lowFx ? 0 : blur);
  /* The canvas's pixels per CSS pixel. Filling a full-screen canvas is
     most of each frame's cost, so it's never drawn sharper than 1.5×
     (the glows hide the difference), and the first time frames run
     slow it drops to 1× for the rest of the flight. */
  const SHARP = 1.5;
  let lowRes = false;
  const skyScale = () => Math.min(window.devicePixelRatio || 1, lowRes ? 1 : SHARP);

  function pace(dt) {
    frameAvg += (dt - frameAvg) * 0.05;
    if (!lowFx && frameAvg > 1 / 40) {
      lowFx = true;
      if (!lowRes && skyScale() > 1) {
        lowRes = true;
        sizeSky();
      }
    } else if (lowFx && frameAvg < 1 / 56) lowFx = false;
  }
  const CALM = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  /** Levels 3 and 4: rattle the view (unless the reader prefers calm). */
  function rattle(px) {
    if (mode().wild && !CALM) shake = Math.min(16 + 4 * level, shake + px);
  }
  let upgrades = []; // weapon upgrades still waiting up the sky
  let labels = []; // little floating notes, like "gun upgraded"
  let score = 0;
  let shownScore = 0; // what the banner reads, rolling up to `score`
  let combo = 0; // kills in a row, each within COMBO_TIME of the last
  let comboUntil = 0;
  let best = 0;
  try {
    best = Number(localStorage.getItem("rocket-best")) || 0;
  } catch {
    /* no storage: no record */
  }
  let stars = [];
  let sparks = []; // embers flung out of explosions
  let starScroll = 0; // px the sky has scrolled
  let scrollVel = 0; // px/s the sky is climbing right now
  let bombs = 0;
  let bombAt = -Infinity;
  let bombHint = false;
  let nextEventAt = 0;
  let lastEvent = null;
  let shower = null; // a meteor shower under way
  let hole = null; // a black hole, open
  let boosts = []; // overdrive orbs floating down
  let strikes = []; // lightning, warning or striking
  let nextStrikeAt = 0;
  let stormSaid = false; // the ion storm's been announced this level
  let settled = { x: 0, y: 0, since: 0, hits: 0 }; // the spot in the view you're holding, since when, and its lock-ons so far
  let lock = null; // a target closing in on it
  let lockSaid = false; // lock-on's been announced this level
  let overdriveUntil = 0; // just unlocked and not tried yet: the HUD shows them off
  let unlockTimer = 0;
  let hp = MAX_HP;
  let alive = true;
  let shieldUntil = 0;
  let chipped = false; // that shield is only a chip's, which a lock-on goes through
  let hurtAt = -Infinity;
  let wreckedAt = 0;
  let nextEnemyAt = 0;
  let nextAidAt = 0; // the next heart sent in during the mothership fight
  let glideFrom = 0; // where the view was when a reset started
  let glideAt = -Infinity;
  let respawnAt = 0;
  let lastT = 0;
  let raf = 0;
  let missionTimer = 0;
  let worldW = 1;
  let colors = {};
  const keys = new Set();
  // touch: where the drag began, where the ship was in the view then, how far it's gone
  const stick = { id: null, ox: 0, oy: 0, sx: 0, sy: 0, dx: 0, dy: 0 };

  /* ── DOM ──────────────────────────────────────────────────────────── */
  const sky = document.createElement("canvas");
  sky.className = "rocket-sky";
  sky.setAttribute("aria-hidden", "true");
  sky.hidden = true;
  const ctx = sky.getContext("2d");

  const hud = document.createElement("div");
  hud.className = "rocket-hud";
  hud.setAttribute("aria-hidden", "true");
  hud.hidden = true;

  function hudRow(className) {
    const row = document.createElement("div");
    row.className = `rocket-hud-row ${className}`;
    return row;
  }

  function stat(label, value) {
    const item = document.createElement("span");
    item.className = "rocket-stat";
    const name = document.createElement("span");
    name.className = "rocket-stat-label";
    name.textContent = label;
    item.append(name, " ", value);
    return item;
  }

  // the hull, as big hearts, and from level 3 the bombs left
  const pips = document.createElement("span");
  pips.className = "rocket-pips";
  const hull = stat(HUD.hp, pips);
  const bombPips = document.createElement("span");
  bombPips.className = "rocket-bombs";
  const bombStat = stat(HUD.bomb, bombPips);
  bombStat.classList.add("is-bomb");
  const stats = hudRow("rocket-stats");
  stats.append(hull, bombStat);

  /** A HUD button for touch screens: tap, or hold while `hold` is given. */
  function touchButton(label, onTap, hold) {
    const button = document.createElement("button");
    button.type = "button";
    button.className = "rocket-touch";
    button.tabIndex = -1; // the keyboard has its own keys
    button.textContent = label;
    if (hold) {
      button.addEventListener("pointerdown", (e) => {
        e.preventDefault();
        hold(true);
      });
      for (const type of ["pointerup", "pointercancel", "pointerleave"]) {
        button.addEventListener(type, () => hold(false));
      }
    } else {
      button.addEventListener("click", onTap);
    }
    return button;
  }

  // the keys on a keyboard; on a touch screen, how to fly and buttons.
  // The bomb's only there from level 3.
  const controls = hudRow("rocket-controls");
  let bombControl;
  if (TOUCH) {
    const hint = document.createElement("span");
    hint.textContent = HUD.drag;
    const buttons = document.createElement("span");
    buttons.className = "rocket-touch-row";
    bombControl = touchButton(HUD.bomb, () => dropBomb(gameTime()));
    bombControl.classList.add("is-bomb");
    buttons.append(
      bombControl,
      touchButton(HUD.quit, () => (alive ? quit() : dock())),
      touchButton(HUD.reset, () => restart(gameTime())),
      touchButton(HUD.music, toggleMusic),
    );
    controls.append(hint, buttons);
  } else {
    for (const [key, label] of [
      ["←↑↓→", HUD.fly],
      ["b", HUD.bomb],
      ["shift+r", HUD.reset],
      ["esc", HUD.quit],
      ["m", HUD.music],
    ]) {
      const item = document.createElement("span");
      const kbd = document.createElement("kbd");
      kbd.textContent = key;
      item.append(kbd, ` ${label}`);
      controls.append(item);
      if (key === "b") bombControl = item;
    }
    const auto = document.createElement("span");
    auto.textContent = HUD.autofire;
    controls.append(auto);
  }

  const wreckNote = hudRow("rocket-wreck");
  wreckNote.textContent = HUD.wrecked;
  wreckNote.hidden = true;

  // after a win, a note in place of the controls (what's next is on the card)
  const winNote = hudRow("rocket-win");
  winNote.hidden = true;
  const winText = document.createElement("span");
  winNote.append(winText);

  hud.append(stats, controls, winNote, wreckNote);

  /** An element with a class, holding whatever's given. */
  function el(tag, className, ...children) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    node.append(...children);
    return node;
  }

  /* The readout, top left and apart from the controls, kept to three
     lines: the level and the best score, the score (with the combo
     while one's going), and how far up the sky you've climbed toward
     the boss. */
  const objective = el("div", "rocket-objective");
  objective.setAttribute("aria-hidden", "true");
  objective.hidden = true;
  const objectiveLabel = el("p", "rocket-objective-label");
  const bestValue = el("b");
  const objectiveHead = el(
    "div",
    "rocket-objective-head",
    objectiveLabel,
    el("span", "rocket-best", `${HUD.best} `, bestValue),
  );
  const scoreValue = el("b", "rocket-score-value", "0000000");
  const comboChip = el("span", "rocket-combo");
  comboChip.hidden = true;
  const scoreRow = el("div", "rocket-score", scoreValue, comboChip);
  const progress = el("div", "rocket-objective-bar", el("i"));
  const track = el("div", "rocket-objective-track", progress, el("span", "rocket-objective-boss", HUD.bossTag));
  objective.append(objectiveHead, scoreRow, track);

  /** A centred card: the call to action at takeoff, or the victory. */
  function card(extraClass, label, title, body = [], actions) {
    const el = document.createElement("div");
    el.className = `rocket-mission ${extraClass}`;
    el.setAttribute("aria-hidden", "true");
    el.hidden = true;
    for (const [className, phrases] of [
      ["rocket-mission-label", [label]],
      ["rocket-mission-title", [title]],
      ["rocket-mission-body", body],
    ]) {
      if (!phrases.length) continue; // a card with no body line
      const line = document.createElement("p");
      line.className = className;
      phrases.forEach((phrase, i) => {
        if (i) line.append(JA ? document.createElement("wbr") : " ");
        const span = document.createElement("span");
        span.className = "nowrap";
        span.textContent = phrase;
        line.append(span);
      });
      el.append(line);
    }
    if (actions) el.append(actions);
    return el;
  }

  /** A big button on a win card, with the key that does the same. */
  function cardButton(className, key, label, onClick) {
    const button = document.createElement("button");
    button.type = "button";
    button.className = `rocket-card-button ${className}`;
    button.tabIndex = -1; // the keyboard has its own keys
    if (!TOUCH && key) {
      const kbd = document.createElement("kbd");
      kbd.textContent = key;
      button.append(kbd, " ");
    }
    button.append(label);
    button.addEventListener("click", onClick);
    return button;
  }

  /** What's next after winning level `i`: on to the next level, front and
      centre, or another go; the card stays up until you pick. */
  function winActions(i) {
    const row = document.createElement("div");
    row.className = "rocket-mission-actions";
    const next = () => {
      if (won && alive && level === i) nextLevel(gameTime());
    };
    // after the finale: one button to close the card and end the game
    if (i === LAST_LEVEL) {
      row.append(cardButton("is-next", "Esc", HUD.close, () => quit()));
      return row;
    }
    row.append(cardButton("is-next", "Enter", `${HUD.levels[i + 1].label} ▶`, next));
    row.append(cardButton("is-again", "Shift+R", HUD.again, () => restart(gameTime())));
    return row;
  }

  // per level: the card at its start and the card at its win
  const LEVEL_CARDS = HUD.levels.map((lv, i) => ({
    start: card(i ? "is-victory" : "is-mission", lv.label, ...lv.start),
    victory: card("is-victory is-win", ...lv.win, winActions(i)),
  }));
  // the level bombs first turn up: a card of its own, after the start card
  const unlockCard = card("is-unlock", ...HUD.unlock);
  // and the tips some levels give the same way: grab the hearts, meet your wingmen
  const HINT_CARDS = Object.fromEntries(
    Object.entries(HUD.hints).map(([name, text]) => [name, card(`is-hint is-${name}`, ...text)]),
  );
  const cards = [...LEVEL_CARDS.flatMap((c) => [c.start, c.victory]), unlockCard, ...Object.values(HINT_CARDS)];

  host.append(sky, objective, hud, ...cards);

  /** How much of the sky you've climbed so far, 0 → 1. */
  const climbed = () => (camStart > 0 ? clamp(1 - cam / camStart, 0, 1) : 1);

  /* One heart per point of hull, rebuilt when the hull's size changes;
     past PIP_MAX hearts, one heart and a count instead. */
  const PIP_MAX = 15;
  const hpCount = document.createElement("b");

  let pipsHp = MAX_HP; // the hull the hearts last showed

  function buildPips() {
    if (maxHp > PIP_MAX) pips.replaceChildren(document.createElement("i"), hpCount);
    else pips.replaceChildren(...Array.from({ length: maxHp }, () => document.createElement("i")));
    pipsHp = hp;
  }

  /** Each heart full, empty, or (chipped by a bolt, or mending) partly
      filled; past PIP_MAX, the count, to the quarter heart. */
  function paintPips() {
    if (maxHp > PIP_MAX) hpCount.textContent = `${Math.floor(hp * 4) / 4}/${maxHp}`;
    else {
      [...pips.children].forEach((pip, i) => {
        const fill = clamp(hp - i, 0, 1);
        pip.classList.toggle("is-empty", fill <= 0);
        pip.classList.toggle("is-part", fill > 0 && fill < 1);
        if (fill > 0 && fill < 1) pip.style.setProperty("--fill", `${Math.round(fill * 100)}%`);
      });
    }
    hull.classList.toggle("is-low", hp <= Math.max(2, maxHp / 5));
  }

  /** Hearts lost burst and the row shudders; a heart patched pops back in. */
  function animatePips() {
    const was = pipsHp;
    pipsHp = hp;
    if (CALM || hp === was || maxHp > PIP_MAX) return;
    const lo = Math.floor(Math.min(hp, was));
    const hi = Math.ceil(Math.max(hp, was));
    for (let i = lo; i < hi; i++) {
      pips.children[i]?.animate(
        hp < was
          ? [{ transform: "scale(1.9)", background: "#fff" }, { transform: "scale(1)" }]
          : [{ transform: "scale(0.2)" }, { transform: "scale(1.5)" }, { transform: "scale(1)" }],
        { duration: 420, easing: "cubic-bezier(0.2, 0.7, 0.2, 1)" },
      );
    }
    if (hp < was) {
      hull.animate(
        [
          { transform: "translateX(0)" },
          { transform: "translateX(-6px)" },
          { transform: "translateX(5px)" },
          { transform: "translateX(-3px)" },
          { transform: "translateX(0)" },
        ],
        { duration: 320 },
      );
    }
  }

  function updateHud() {
    paintPips();
    animatePips();
    const armed = mode().bombs > 0;
    bombStat.hidden = !armed;
    bombControl.hidden = !armed;
    if (bombPips.children.length !== mode().bombs) {
      bombPips.replaceChildren(...Array.from({ length: mode().bombs }, () => document.createElement("i")));
    }
    [...bombPips.children].forEach((pip, i) => pip.classList.toggle("is-empty", i >= bombs));
    bombControl.disabled = bombs <= 0;
    bombStat.classList.toggle("is-new", bombHint);
    bombControl.classList.toggle("is-new", bombHint);
    const ui = HUD.levels[level];
    objective.dataset.level = level + 1;
    objective.classList.toggle("is-won", won);
    objectiveLabel.textContent = ui.short ?? ui.label; // the readout's narrow
    showProgress(true);
    winText.textContent = ui.cleared;
    controls.hidden = !alive || won;
    winNote.hidden = !alive || !won;
    wreckNote.hidden = alive;
  }

  /** The climb on the banner's bar, touched only when it's visibly moved. */
  function showProgress(force) {
    const done = Math.round(climbed() * 200) / 200;
    if (!force && done === shownDone) return;
    shownDone = done;
    progress.style.setProperty("--done", done);
  }

  /* ── Score ─────────────────────────────────────────────────────────── */
  const comboMult = () => Math.min(COMBO_MAX, 1 + Math.floor(combo / COMBO_STEP));

  /** Points, times the level and the combo; with a spot given, a little
      "+points" floats up from it. */
  function addScore(points, now, at) {
    const gained = Math.round(points * (level + 1) * comboMult());
    score += gained;
    if (at && labels.length < 40) {
      labels.push({ x: at.x, y: at.y, text: `+${gained}`, color: at.color, t0: now, dur: 800, small: true });
    }
  }

  /** A kill keeps the combo going if it came quick enough after the last. */
  function bumpCombo(now) {
    combo = now < comboUntil ? combo + 1 : 1;
    comboUntil = now + COMBO_TIME;
  }

  /** A new best is kept for next time. */
  function saveBest() {
    if (score <= best) return;
    best = score;
    try {
      localStorage.setItem("rocket-best", String(best));
    } catch {
      /* not remembered, then */
    }
  }

  const digits = (n) => String(Math.floor(n)).padStart(7, "0");
  let shownText = "";
  let shownBest = "";
  let shownMult = 1;
  let lastBump = 0;

  /** Each frame: the score rolls up to what it is, the combo counts down. */
  function showScore(dt, now) {
    shownScore += (score - shownScore) * Math.min(1, dt * 9);
    if (score - shownScore < 1) shownScore = score;
    const text = digits(shownScore);
    if (text !== shownText) {
      shownText = text;
      scoreValue.textContent = text;
      if (!CALM && now - lastBump > 120) {
        lastBump = now;
        scoreValue.animate([{ transform: "scale(1.14)" }, { transform: "scale(1)" }], { duration: 160 });
      }
    }
    const record = digits(Math.max(best, score));
    if (record !== shownBest) {
      shownBest = record;
      bestValue.textContent = record;
      objective.classList.toggle("is-record", score > best && best > 0);
    }
    if (combo && now >= comboUntil) combo = 0;
    const mult = comboMult();
    if (mult !== shownMult) {
      shownMult = mult;
      comboChip.textContent = `×${mult}`;
      comboChip.hidden = mult < 2;
      if (mult > 1 && !CALM)
        comboChip.animate([{ transform: "scale(1.6)" }, { transform: "scale(1)" }], { duration: 260 });
    }
  }

  /** Show a card, restarting its fade, and hide it after `ms` (if given). */
  function flashCard(el, ms, timer) {
    clearTimeout(timer);
    // hide and show again so the fade starts over on a quick reset
    el.hidden = true;
    void el.offsetWidth;
    el.hidden = false;
    return ms ? setTimeout(() => (el.hidden = true), ms) : 0;
  }

  /** Show one card, hiding whichever was up. */
  function showCard(el, ms) {
    clearTimeout(missionTimer);
    for (const c of cards) c.hidden = true;
    missionTimer = flashCard(el, ms, missionTimer);
  }

  const showMission = () => showCard(LEVEL_CARDS[0].start, MISSION_TIME);

  /** A tip card (bombs unlocked, grab the upgrades, …) once the start card's gone. */
  function queueTip(tip) {
    clearTimeout(unlockTimer);
    if (!tip) return;
    unlockTimer = setTimeout(() => {
      if (!driving || won) return;
      showCard(tip, MISSION_TIME);
      powerUp();
    }, MISSION_TIME);
  }

  /* ── Geometry ─────────────────────────────────────────────────────── */
  // Read at most once a frame: asking the page mid-frame, after the HUD's
  // text has changed, forces the browser to lay it all out again.
  // Out of flight it's always read fresh.
  let viewSize = null;
  const readView = () => ({ w: host.clientWidth, h: host.clientHeight });
  const measureView = () => (driving ? (viewSize ??= readView()) : readView());
  const viewW = () => measureView().w;
  const viewH = () => measureView().h;
  const worldH = () => viewH() + SKY_HEIGHT;
  const wrap = (v, max) => ((v % max) + max) % max;
  const clamp = (v, lo, hi) => Math.min(Math.max(v, lo), hi);
  // the shorter way round an angle
  const turnDelta = (d, full) => wrap(d + full / 2, full) - full / 2;
  const gap = (ax, ay, bx, by) => Math.hypot(ax - bx, ay - by);
  // the lowest the camera goes: the launch pad in view
  const camFloor = () => Math.max(0, worldH() - viewH());
  // how far the ship goes in the view: clear of the HUD at the bottom and,
  // where it spans the view (a phone), the objective banner at the top, so
  // it's never flying blind behind them (measured when flight starts and
  // on a resize)
  let hudTop = 0;
  let bannerBottom = 0;
  function measureHud() {
    hudTop = hud.hidden ? viewH() : hud.getBoundingClientRect().top;
    const banner = objective.hidden ? null : objective.getBoundingClientRect();
    bannerBottom = banner && banner.width > viewW() * 0.6 ? banner.bottom : 0;
  }
  const floor = () => Math.max(viewH() * 0.5, Math.min(viewH(), hudTop) - FLOOR);
  const ceiling = () => Math.min(viewH() * 0.3, Math.max(EDGE, bannerBottom + FLOOR));
  // how much a narrow view hems you and a boss in: 1 with room to spare
  const cramped = () => clamp(ROOMY / viewW(), 1, CRAMPED);
  // the boss hovers a little lower on a tall view
  const bossY = () => clamp(viewH() * 0.3, 150, BOSS.y);

  function sizeSky() {
    const dpr = skyScale();
    const w = viewW();
    const h = viewH();
    sky.width = Math.round(w * dpr);
    sky.height = Math.round(h * dpr);
    sky.style.width = `${w}px`;
    sky.style.height = `${h}px`;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  function readColors() {
    const css = getComputedStyle(host);
    const token = (name) => css.getPropertyValue(name).trim();
    colors = {
      accent: token("--accent"),
      bg: token("--bg"),
      surface: token("--surface"),
      muted: token("--muted"),
      text: token("--text"),
    };
  }

  // A quiet star field keeps the focus on the enemies.
  function makeSky() {
    const w = viewW();
    const h = viewH();
    const n = Math.round(clamp((w * h) / (3 * STAR_AREA), 20, 72));
    stars = Array.from({ length: n }, (_, i) => ({
      x: Math.random() * w,
      y: Math.random() * h,
      layer: i % 3 === 2 && Math.random() < 0.5 ? 1 : i % 3, // fewer near ones
    }));
    world = mode().world ? makeWorld(w) : null;
  }

  /** The aliens' home world: a huge planet whose horizon curves across
      the top of the sky, under the overlord. In sky px. */
  function makeWorld(w) {
    const R = Math.max(w * 0.9, 700);
    const limb = bossY() + 110; // its lowest point, just under the overlord
    const rand = (lo, hi) => lo + Math.random() * (hi - lo);
    return {
      R,
      cx: w / 2,
      cy: limb - R,
      limb,
      craters: Array.from({ length: 9 }, () => ({ a: rand(-0.7, 0.7), d: rand(25, 260), r: rand(10, 34) })),
      lights: Array.from({ length: 40 }, () => ({
        a: rand(-0.8, 0.8),
        d: rand(12, 300),
        phase: rand(0, 6),
        hue: Math.random() < 0.7 ? 130 : 290,
      })),
    };
  }

  function updateSky(dt) {
    starScroll += Math.max(0, -ride) + STAR_DRIFT * dt;
    scrollVel = dt > 0 ? Math.max(0, -ride) / dt : 0;
    sparks = sparks.filter((p) => {
      p.life -= dt;
      const drag = 0.9 ** (dt * 60);
      p.vx *= drag;
      p.vy *= drag;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      return p.life > 0;
    });
  }

  function drawBackdrop(w, h, now) {
    ctx.save();
    ctx.strokeStyle = "#8194ab";
    ctx.lineCap = "round";
    STAR_LAYERS.forEach((layer, i) => {
      const len = 0.5 + Math.min(10, scrollVel * layer.depth * 0.035);
      ctx.globalAlpha = layer.alpha * (0.85 + 0.15 * Math.sin(now / 700 + i * 2));
      ctx.lineWidth = layer.r * 2;
      ctx.beginPath();
      for (const s of stars) {
        if (s.layer !== i) continue;
        const sy = wrap(s.y + starScroll * layer.depth, h + 20) - 10;
        ctx.moveTo(s.x, sy);
        ctx.lineTo(s.x, sy - len);
      }
      ctx.stroke();
    });
    ctx.restore();
  }

  /** The finale: the aliens' world, its horizon curving across the top
      of the sky, glowing, banded, cratered and lit up with their cities. */
  function drawWorld(top, now) {
    const wd = world;
    if (wd.limb + 100 - top < 0) return; // not up there yet
    const cx = wd.cx;
    const cy = wd.cy - top;
    const R = wd.R;
    const at = (a, d) => [cx + Math.sin(a) * (R - d), cy + Math.cos(a) * (R - d)];
    ctx.save();
    // the atmosphere, a green glow off the limb
    const haze = ctx.createRadialGradient(cx, cy, R * 0.97, cx, cy, R + 100);
    haze.addColorStop(0, "hsl(130 70% 55% / 0.4)");
    haze.addColorStop(1, "hsl(130 70% 55% / 0)");
    ctx.fillStyle = haze;
    ctx.beginPath();
    ctx.arc(cx, cy, R + 100, 0, Math.PI * 2);
    ctx.fill();
    // the planet, dark, brightening toward its rim
    const body = ctx.createRadialGradient(cx, cy, R * 0.6, cx, cy, R);
    body.addColorStop(0, "#071a12");
    body.addColorStop(0.8, "#0f3323");
    body.addColorStop(1, "#1f6b3c");
    ctx.fillStyle = body;
    ctx.beginPath();
    ctx.arc(cx, cy, R, 0, Math.PI * 2);
    ctx.fill();
    ctx.clip();
    // bands of strange weather
    ctx.lineWidth = 18;
    [40, 95, 170, 260].forEach((d, i) => {
      ctx.strokeStyle = i % 2 ? "hsl(290 50% 45% / 0.16)" : "hsl(160 60% 45% / 0.14)";
      ctx.beginPath();
      ctx.arc(cx + Math.sin(now / 4000 + i) * 30, cy, R - d, 0, Math.PI);
      ctx.stroke();
    });
    // craters, squashed toward the horizon
    for (const c of wd.craters) {
      const [px, py] = at(c.a, c.d);
      ctx.fillStyle = "rgb(0 0 0 / 0.3)";
      ctx.strokeStyle = "hsl(130 50% 50% / 0.3)";
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.ellipse(px, py, c.r, c.r * 0.45, -c.a, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
    // their cities' lights, twinkling
    for (const l of wd.lights) {
      const [px, py] = at(l.a, l.d);
      ctx.globalAlpha = 0.45 + 0.45 * Math.sin(now / 380 + l.phase);
      ctx.fillStyle = `hsl(${l.hue} 90% 72%)`;
      ctx.fillRect(px - 1.5, py - 1.5, 3, 3);
    }
    ctx.restore();
    // a bright rim
    ctx.save();
    ctx.strokeStyle = "#8ce99a";
    ctx.globalAlpha = 0.55;
    ctx.lineWidth = 2;
    ctx.shadowColor = "#69db7c";
    ctx.shadowBlur = glow(16);
    ctx.beginPath();
    ctx.arc(cx, cy, R, 0, Math.PI);
    ctx.stroke();
    ctx.restore();
  }

  /** Embers flung out of a blast. */
  function burst(bx, by, color, n, speed = 300) {
    for (let i = 0; i < n && sparks.length < MAX_SPARKS; i++) {
      const a = Math.random() * Math.PI * 2;
      const v = speed * (0.35 + Math.random() * 0.65);
      const life = 0.35 + Math.random() * 0.45;
      sparks.push({ x: bx, y: by, vx: Math.cos(a) * v, vy: Math.sin(a) * v, life, max: life, color });
    }
  }

  function drawSparks(top) {
    ctx.save();
    ctx.lineCap = "round";
    ctx.lineWidth = 2;
    for (const p of sparks) {
      ctx.globalAlpha = p.life / p.max;
      ctx.strokeStyle = p.color;
      ctx.beginPath();
      ctx.moveTo(p.x, p.y - top);
      ctx.lineTo(p.x - p.vx * 0.03, p.y - top - p.vy * 0.03);
      ctx.stroke();
    }
    ctx.restore();
  }

  /* ── The asteroid field: debris tumbling down the view ──────────────── */
  function makeRock(rx, ry, r) {
    const [lo, hi] = ROCK_FALL;
    const corners = 8 + Math.floor(Math.random() * 4);
    const outline = []; // lumpy polygon, generated once
    for (let i = 0; i < corners; i++) {
      const a = (i / corners) * Math.PI * 2;
      const rr = r * (0.72 + Math.random() * 0.28);
      outline.push(Math.cos(a) * rr, Math.sin(a) * rr);
    }
    return {
      x: rx,
      y: ry,
      vx: (Math.random() - 0.5) * 60,
      vy: (lo + Math.random() * (hi - lo)) * mode().rockSpeed,
      r,
      angle: Math.random() * 360,
      spin: (Math.random() - 0.5) * 90, // deg/s
      outline,
    };
  }

  /** Scatter a fresh field across the view (or, with `above`, in the
      stretch just above it, to fall in): spread out, and clear of the
      pilot. Each rock takes the roomiest of a handful of random spots. */
  function spawnRocks(above = false) {
    const W = viewW();
    const h = viewH();
    const top = above ? cam - h : cam;
    const count = Math.round(clamp(Math.round((W * h) / ROCK_AREA), ROCKS_MIN, ROCKS_MAX) * mode().rocks);
    rocks = [];
    for (let i = 0; i < count; i++) {
      const r = 16 + Math.random() * 20;
      let spot = null;
      let room = -Infinity;
      for (let k = 0; k < 30; k++) {
        const rx = Math.random() * W;
        const ry = top + h * (0.08 + Math.random() * 0.84);
        let free = gap(rx, ry, x, y) - PILOT_CLEAR;
        for (const a of rocks) free = Math.min(free, gap(rx, ry, a.x, a.y) - a.r - r - ROCK_GAP);
        if (free > room) {
          room = free;
          spot = [rx, ry];
        }
      }
      rocks.push(makeRock(spot[0], spot[1], r));
    }
  }

  /** Big rocks split, small ones shatter; shot (not rammed) they score. */
  function breakRock(i, now, scored = true) {
    const [hit] = rocks.splice(i, 1);
    booms.push({ x: hit.x, y: hit.y, r: hit.r * 1.3, t0: now });
    burst(hit.x, hit.y, mode().rockSpeed > 1 ? FLAME : colors.muted, 5, 200);
    if (scored) addScore(ROCK_POINTS, now);
    if (hit.r >= SPLIT_MIN_R) {
      // the halves fly apart in opposite directions
      const r = hit.r * 0.58;
      const dir = Math.random() * Math.PI * 2;
      for (const side of [1, -1]) {
        const half = makeRock(hit.x + side * Math.cos(dir) * r, hit.y + side * Math.sin(dir) * r, r);
        half.thrown = hit.thrown;
        const speed = 55 + Math.random() * 30;
        half.vx = hit.vx * 0.4 + side * Math.cos(dir) * speed;
        half.vy = hit.vy * 0.4 + side * Math.sin(dir) * speed;
        rocks.push(half);
      }
    }
  }

  /** Rocks that drift too close ease apart, so the field stays spread out. */
  function spreadRocks(dt) {
    for (let i = 0; i < rocks.length; i++) {
      for (let j = i + 1; j < rocks.length; j++) {
        const a = rocks[i];
        const b = rocks[j];
        const dx = b.x - a.x;
        const dy = b.y - a.y;
        const d = Math.hypot(dx, dy) || 1;
        const want = a.r + b.r + ROCK_GAP * 0.6;
        if (d >= want) continue;
        const push = ROCK_PUSH * (1 - d / want) * dt;
        a.vx -= (dx / d) * push;
        a.vy -= (dy / d) * push;
        b.vx += (dx / d) * push;
        b.vy += (dy / d) * push;
      }
    }
    for (const a of rocks) {
      if (a.thrown) continue; // hurled ones keep their speed
      const speed = Math.hypot(a.vx, a.vy);
      if (speed > ROCK_TOP_SPEED) {
        a.vx *= ROCK_TOP_SPEED / speed;
        a.vy *= ROCK_TOP_SPEED / speed;
      }
    }
  }

  /* ── Your guns ──────────────────────────────────────────────────── */
  /** A shot from the ship (or, given `from`, a wingman, closer in). */
  function shoot(kind, a, speed = BULLET_SPEED, life = BULLET_LIFE, from = null) {
    if (bullets.length >= MAX_BULLETS) return;
    const cos = Math.cos(a);
    const sin = Math.sin(a);
    const nose = from ? 36 * WING_SCALE : 36;
    bullets.push({
      kind,
      x: (from?.x ?? x) + cos * nose,
      y: (from?.y ?? y) + sin * nose,
      vx: cos * speed,
      vy: sin * speed,
      life,
      dmg: WEAPONS[kind].dmg * mode().power,
      r: WEAPONS[kind].r,
      pierced: kind === "lance" ? new Set() : null, // what a lance has gone through
    });
  }

  /** Every gun fitted fires up the screen as soon as it's reloaded. */
  function fire(now) {
    const rate = mode().fire * (overdrive(now) ? 2 : 1);
    const ready = (w) => weapons.has(w) && now - (lastFired[w] ?? -Infinity) >= WEAPONS[w].cooldown / rate;
    const aim = -Math.PI / 2;
    if (ready("blaster")) {
      lastFired.blaster = now;
      // level 2: ten barrels where there was one; level 3, twenty
      const n = mode().barrels + (overdrive(now) ? 2 : 0);
      const step = Math.min(0.09, 1.8 / n);
      for (let i = 0; i < n; i++) shoot("blaster", aim + (i - (n - 1) / 2) * step);
      if (weapons.has("scatter")) for (const off of [-0.34, -0.17, 0.17, 0.34]) shoot("scatter", aim + off, 820, 0.55);
      // the wingmen fire with you, a tight little fan each
      for (const w of wingmen) {
        for (let i = 0; i < WING_BARRELS; i++)
          shoot("blaster", aim + (i - (WING_BARRELS - 1) / 2) * 0.07, BULLET_SPEED, BULLET_LIFE, w);
      }
      pew();
    }
    if (ready("seeker")) {
      lastFired.seeker = now;
      // a pair, launched out to the sides before they find their marks
      for (const side of [-1, 1]) shoot("seeker", aim + side * 1.1, SEEKER_SPEED, 2.4);
      whoosh();
    }
    if (ready("lance")) {
      lastFired.lance = now;
      shoot("lance", aim, LANCE_SPEED, 0.9);
      zing();
    }
    if (ready("plasma")) {
      lastFired.plasma = now;
      shoot("plasma", aim, PLASMA_SPEED, 1.1);
      whump();
    }
  }

  /** The nearest alien (or boss) to (bx, by) within `reach`, as a point. */
  function nearestTarget(bx, by, reach) {
    let best = null;
    let bestD = reach;
    for (const e of enemies) {
      const d = gap(e.x, e.y, bx, by);
      if (d < bestD) [best, bestD] = [e, d];
    }
    for (const b of bosses) {
      const d = gap(b.x, b.y - 12 * b.k, bx, by);
      if (d < bestD) [best, bestD] = [{ x: b.x, y: b.y - 12 * b.k }, d];
    }
    return best;
  }

  function steerSeeker(b, dt) {
    const target = nearestTarget(b.x, b.y, 900);
    if (!target) return;
    const course = Math.atan2(b.vy, b.vx);
    const want = Math.atan2(target.y - b.y, target.x - b.x);
    const turn = clamp(turnDelta(want - course, Math.PI * 2), -SEEKER_TURN * dt, SEEKER_TURN * dt);
    b.vx = Math.cos(course + turn) * SEEKER_SPEED;
    b.vy = Math.sin(course + turn) * SEEKER_SPEED;
  }

  /** Damage an alien; at zero it's down. */
  function hitEnemy(e, dmg, now) {
    e.hitAt = now;
    e.hp -= dmg;
    if (e.hp > 0) {
      tink();
      return;
    }
    const i = enemies.indexOf(e);
    if (i === -1) return; // already down
    enemies.splice(i, 1);
    downEnemy(e, now);
  }

  /** A plasma burst: everything near takes a pounding. */
  function detonate(b, now) {
    const color = WEAPONS.plasma.color;
    booms.push(
      { x: b.x, y: b.y, r: PLASMA_BLAST, t0: now, color, dur: 600 },
      { x: b.x, y: b.y, r: PLASMA_BLAST * 0.6, t0: now + 60, color: BOOM },
    );
    for (const e of [...enemies]) if (gap(e.x, e.y, b.x, b.y) < PLASMA_BLAST + e.r) hitEnemy(e, b.dmg, now);
    for (const o of [...bosses]) if (hitsBoss(o, b.x, b.y, PLASMA_BLAST)) hitBoss(o, now, b.dmg);
    shots = shots.filter((s) => gap(s.x, s.y, b.x, b.y) > PLASMA_BLAST);
    for (let i = rocks.length - 1; i >= 0; i--) {
      if (gap(rocks[i].x, rocks[i].y, b.x, b.y) < PLASMA_BLAST + rocks[i].r) breakRock(i, now);
    }
    crunch(0.35, 0.1);
  }

  function updateBullets(dt, now) {
    // only missiles and mines can be shot down: check against just those
    let targets = shots.filter((s) => s.type === "missile" || s.type === "mine");
    bullets = bullets.filter((b) => {
      if (b.kind === "seeker") steerSeeker(b, dt);
      b.x += b.vx * dt;
      b.y += b.vy * dt;
      b.life -= dt;
      const plasma = b.kind === "plasma";
      // off the view (plasma still bursts at the end of its run)
      if (!plasma && (b.y < cam - 40 || b.x < -40 || b.x > worldW + 40)) return false;
      if (b.life <= 0) {
        if (plasma) detonate(b, now);
        return false;
      }
      // aliens first: they're the ones shooting back. A lance goes
      // through each once; plasma bursts on whatever it touches.
      const foe = enemies.find((e) => gap(e.x, e.y, b.x, b.y) < e.r + b.r && !b.pierced?.has(e));
      if (foe) {
        if (plasma) {
          detonate(b, now);
          targets = targets.filter((s) => shots.includes(s));
        } else hitEnemy(foe, b.dmg, now);
        if (!b.pierced) return false;
        b.pierced.add(foe);
        return true;
      }
      const big = bosses.find((o) => hitsBoss(o, b.x, b.y, b.r) && !b.pierced?.has(o));
      if (big) {
        if (plasma) detonate(b, now);
        else hitBoss(big, now, b.dmg);
        if (!b.pierced) return false;
        b.pierced.add(big);
        return true;
      }
      // missiles and mines can be shot down
      const gone = targets.find((s) => gap(s.x, s.y, b.x, b.y) < 6 + b.r);
      if (gone) {
        if (plasma) {
          detonate(b, now);
          targets = shots.filter((s) => s.type === "missile" || s.type === "mine");
          return false;
        }
        targets.splice(targets.indexOf(gone), 1);
        const i = shots.indexOf(gone);
        if (i !== -1) shots.splice(i, 1);
        booms.push({ x: gone.x, y: gone.y, r: 16, t0: now, color: HOSTILE });
        addScore(SHOT_POINTS, now);
        tink();
        return Boolean(b.pierced);
      }
      const i = rocks.findIndex((a) => gap(a.x, a.y, b.x, b.y) < a.r + b.r);
      if (i === -1) return true;
      if (plasma) detonate(b, now);
      else breakRock(i, now);
      return Boolean(b.pierced); // only a lance carries on
    });
  }

  /** Where the drones are right now. */
  function dronePositions() {
    if (!weapons.has("drones") || !alive) return [];
    const n = mode().drones;
    return Array.from({ length: n }, (_, i) => {
      const a = droneSpin + (i / n) * Math.PI * 2;
      return { x: x + Math.cos(a) * DRONE_ORBIT, y: y + Math.sin(a) * DRONE_ORBIT };
    });
  }

  /** Drones bite whatever alien they touch and block the shots they meet. */
  function updateDrones(dt, now) {
    droneSpin += DRONE_SPIN * dt * (level ? 1.5 : 1);
    for (const d of dronePositions()) {
      for (const e of [...enemies]) {
        if (gap(e.x, e.y, d.x, d.y) < e.r + DRONE_R && now - (e.bittenAt || 0) > DRONE_BITE) {
          e.bittenAt = now;
          hitEnemy(e, WEAPONS.drones.dmg * mode().power, now);
        }
      }
      for (const o of [...bosses]) {
        if (hitsBoss(o, d.x, d.y, DRONE_R) && now - (o.bittenAt || 0) > DRONE_BITE) {
          o.bittenAt = now;
          hitBoss(o, now, WEAPONS.drones.dmg * mode().power);
        }
      }
      shots = shots.filter((s) => {
        if (gap(s.x, s.y, d.x, d.y) > DRONE_R + 5) return true;
        booms.push({ x: s.x, y: s.y, r: 10, t0: now, color: WEAPONS.drones.color });
        return false;
      });
    }
  }

  /** The wingmen hold formation either side of you, a beat behind, and
      tilt the way they're sliding. They can't be hurt. */
  function updateWingmen(dt, W) {
    const k = 1 - Math.exp(-WING_FOLLOW * dt);
    for (const w of wingmen) {
      const tx = clamp(x + w.side * WING_GAP, 14, W - 14);
      const ty = y + WING_DROP;
      const was = w.x;
      w.y += ride; // riding along with the view
      w.x += (tx - w.x) * k;
      w.y += (ty - w.y) * k;
      const slide = dt > 0 ? (w.x - was) / dt : 0;
      w.heading += (clamp(slide / SHIP_SPEED, -1, 1) * BANK - w.heading) * Math.min(1, dt * 12);
    }
  }

  /** Two wingmen, starting tucked in behind the ship and fanning out. */
  const makeWingmen = () => (mode().wingmen ? [-1, 1].map((side) => ({ side, x, y, heading: 0 })) : []);

  /* ── Weapon upgrades, spread along the way up ───────────────────────── */
  /** One per stretch of the climb, between the view you take off in and
      the boss's arena at the top, so they drift down past you one at a
      time; which weapon waits where is shuffled each run. */
  function hideUpgrades() {
    const h = viewH();
    const lo = h * 0.9; // below the arena
    const span = Math.max(1, cam - lo); // up to the top of the takeoff view
    // only the guns not found yet
    const kinds = UPGRADE_KINDS.filter((w) => !weapons.has(w)).sort(() => Math.random() - 0.5);
    upgrades = kinds.map((weapon, i) => ({
      weapon,
      x: viewW() * (0.1 + Math.random() * 0.8),
      y: lo + span * ((i + 0.2 + Math.random() * 0.6) / kinds.length),
      phase: Math.random() * 6,
    }));
  }

  function updateUpgrades(dt, now) {
    if (!alive) return;
    const h = viewH();
    upgrades = upgrades.filter((u) => {
      // waiting up the sky until the view reaches it, then floating down
      // the view (and above it, drifting down, so the arena gets them too)
      if (u.y > cam) u.y += 70 * dt + ride;
      else u.y += 30 * dt;
      // slipped past the bottom of the view: it comes round again a little later
      if (u.y > cam + h + 30) {
        u.x = viewW() * (0.1 + Math.random() * 0.8);
        u.y = cam - 40 - Math.random() * h * 0.3;
      }
      if (gap(u.x, u.y, x, y) > SHIP_R + 16) return true;
      weapons.add(u.weapon);
      const color = WEAPONS[u.weapon].color;
      booms.push({ x: u.x, y: u.y, r: 30, t0: now, color }, { x: u.x, y: u.y, r: 60, t0: now + 100, color: FLAME });
      labels.push({ x: u.x, y: u.y, text: `${HUD.weapons[u.weapon]}!`, color, t0: now });
      powerUp();
      return false;
    });
    labels = labels.filter((l) => {
      if (l.ride) l.y += ride; // announcements stay put on the screen
      return now - l.t0 < labelTime(l);
    });
  }

  function updateField(dt, now, W) {
    spreadRocks(dt);
    updateUpgrades(dt, now);
    const h = viewH();
    for (const a of rocks) {
      a.x += a.vx * dt;
      a.y += a.vy * dt + ride;
      a.angle += a.spin * dt;
      // the sides turn rocks back in
      if ((a.x < a.r && a.vx < 0) || (a.x > W - a.r && a.vx > 0)) a.vx = -a.vx;
      // fallen past the bottom of the view: round again from above it
      if (a.y > cam + h + a.r + 20 && !a.thrown) {
        a.x = Math.random() * W;
        a.y = cam - a.r - 20 - Math.random() * h * 0.6;
      }
    }
    // hurled rocks are gone once they're past
    rocks = rocks.filter((a) => !a.thrown || a.y < cam + h + a.r + 20);
    // flying into a rock breaks it, and dents the hull
    if (alive && now >= shieldUntil) {
      const i = rocks.findIndex((a) => gap(a.x, a.y, x, y) < a.r * 0.85 + SHIP_R);
      if (i !== -1) {
        knock(rocks[i].x, rocks[i].y);
        breakRock(i, now, false);
        hurt(ROCK_DAMAGE, now);
      }
    }
    updateBullets(dt, now);
    updateDrones(dt, now);
    booms = booms.filter((b) => now - b.t0 < (b.dur || BOOM_TIME));
    if (booms.length > MAX_BOOMS) booms.splice(0, booms.length - MAX_BOOMS); // oldest first
    // field shot clear: a new one falls in after a beat
    if (rocks.length === 0) {
      if (!respawnAt) respawnAt = now + RESPAWN_DELAY;
      else if (now >= respawnAt) {
        respawnAt = 0;
        spawnRocks(true);
      }
    }
  }

  /* ── Enemies ──────────────────────────────────────────────────────── */
  /** A weighted pick among the kinds unlocked so far and not at their
      limit. On level 1 they unlock by the time you're three quarters up. */
  function pickKind(heavy = false) {
    const pool = Object.entries(ENEMIES).filter(
      ([kind, spec]) =>
        spec.weight > 0 &&
        HEAVIES.includes(kind) === heavy &&
        (!mode().roster || mode().roster.includes(kind)) && // each level its own aliens
        (level > 0 || climbed() * 13 >= spec.from) &&
        enemies.filter((e) => e.kind === kind).length < (spec.max ?? Infinity),
    );
    let roll = Math.random() * pool.reduce((sum, [, spec]) => sum + spec.weight, 0);
    for (const [kind, spec] of pool) {
      roll -= spec.weight;
      if (roll < 0) return kind;
    }
    return pool[0]?.[0] ?? null;
  }

  // the heavies only come in their own formation, from above
  const HEAVIES = ["tank", "dreadnought"];

  /** How much room (x, y) has from the enemies already out. */
  const roomAt = (ex, ey) => Math.min(Infinity, ...enemies.map((o) => gap(ex, ey, o.x, o.y)));

  /** The roomiest of a few random spots that `place` comes up with. */
  function roomiest(place) {
    let best = place();
    for (let k = 0; k < 7; k++) {
      const spot = place();
      if (roomAt(...spot) > roomAt(...best)) best = spot;
    }
    return best;
  }

  /** One alien: a kind picked by the climb so far unless `kind` is given,
      flying a formation's `script` for a while first if there is one. It
      sticks around a while, then peels off down the view and is gone. */
  function spawnEnemy(now, kind = pickKind(), script = null) {
    if (!kind) return; // none of this level's kinds free right now
    const top = cam;
    const h = viewH();
    const spec = ENEMIES[kind];
    /* No two quite alike: a bigger one is tougher and slower, a smaller
       one frailer and quicker. A formation's members match, so they line
       up; the heavies vary less, so they never rival the boss. */
    const heft = script ? 0.4 + Math.random() * 0.15 : Math.random();
    const size = ENEMY_GROW * (spec.big ? 0.9 + heft * 0.3 : 0.7 + heft * 0.8);
    const hull = spec.hp * (0.6 + heft * 0.9) * (spec.big ? 1 + BIG_HP * level : 1);
    const e = {
      kind,
      x: 0,
      y: 0,
      vx: 0,
      vy: 0,
      size,
      r: spec.r * size,
      hp: Math.max(1, Math.round(hull * (mode().frail ?? 1))) + mode().armour,
      speed: spec.speed * mode().speed * (1.2 - heft * 0.4),
      phase: Math.random() * 6,
      dir: Math.random() < 0.5 ? 1 : -1, // which way it swings
      hitAt: -Infinity,
      // the later levels open fire sooner after arriving
      nextShot: now + (1200 + Math.random() * 1200) / mode().enemyFire,
      salvo: spec.burst || 1, // shots left in the current burst
      cruise: 0, // saucers: height to hold above or below the pilot
      retarget: 0,
      // when it gives up and leaves; a V just flies on through
      leaveAt: script?.exit ? script.until : (script?.until ?? now) + STAY[0] + Math.random() * (STAY[1] - STAY[0]),
    };
    e.maxHp = e.hp;
    if (script) {
      e.script = script;
      [e.x, e.y] = scriptPos(e, now);
    } else if (spec.look === "saucer") {
      // saucers slide in from a side edge, high up and clear of the others
      const dir = Math.random() < 0.5 ? 1 : -1;
      [e.x, e.y] = roomiest(() => [dir > 0 ? -e.r : worldW + e.r, top + h * (0.1 + Math.random() * 0.4)]);
      e.vx = dir * e.speed;
    } else {
      // invaders drop in from just above the view, clear of the others
      [e.x, e.y] = roomiest(() => [worldW * (0.08 + Math.random() * 0.84), top - e.r - 10]);
    }
    enemies.push(e);
  }

  /* ── Formations ───────────────────────────────────────────────────────
     Aliens arrive as a formation: each member flies a scripted path for
     a while, then breaks off and fights as its kind does. Most paths are
     pinned to the view, so they arrive wherever you are. */
  const tri = (p) => 1 - 4 * Math.abs(((((p + 0.25) % 1) + 1) % 1) - 0.5); // -1…1, a triangle wave
  const smooth = (t) => t * t * (3 - 2 * t);

  /** Where a scripted alien should be right now. */
  function scriptPos(e, now) {
    const s = e.script;
    const t = (now - s.t0) / 1000;
    const top = cam;
    const W = worldW;
    const h = viewH();
    switch (s.type) {
      case "march": {
        // space invaders: a grid across the top of the view, marching side
        // to side and stepping down at each turn
        const amp = Math.max(0, (W - s.width) / 2 - 30);
        const p = (t * 75) / (2 * amp || 1);
        const drop = Math.min(h * 0.3, 16 * Math.floor(p * 2));
        const enter = (1 - Math.min(1, t)) * 200;
        return [W / 2 + s.hx + amp * tri(p), top + s.hy + drop - enter];
      }
      case "vee": {
        // a V flying straight across the view
        const along = s.from + s.dir * s.speed * t;
        return [along + s.ox, top + s.y + s.oy + Math.sin(t * 3 + s.oy) * 8];
      }
      case "pincer": {
        // columns sliding in from both sides at once
        const k = smooth(Math.min(1, t / 1.6));
        const from = s.side < 0 ? -30 : W + 30;
        const to = s.side < 0 ? W * 0.2 : W * 0.8;
        return [from + (to - from) * k, top + h * 0.38 + s.oy];
      }
      case "snake": {
        // a chain weaving down from the top, each a beat behind the last
        const tt = Math.max(0, t - s.delay);
        return [s.cx + Math.sin(tt * 2.3) * s.amp, top - 40 + tt * 120];
      }
      case "rain": {
        // kamikazes dropping straight down in a staggered curtain
        const tt = Math.max(0, t - s.delay);
        return [s.x, top - 40 + tt * 280];
      }
    }
    return [e.x, e.y];
  }

  const pickFrom = (kinds) => kinds[Math.floor(Math.random() * kinds.length)];

  /** Send in a formation of up to `room` aliens, picked from this level's list. */
  function launchWave(now, room) {
    const W = worldW;
    const h = viewH();
    let type = pickFrom(mode().waves);
    // (capped, so the biggest still fit a view)
    const sizes = {
      trickle: 3,
      invaders: Math.min(18, 10 + 2 * level),
      vee: 7 + 2 * Math.min(level, 2),
      pincer: Math.min(12, 6 + 2 * level),
      snake: 8 + level,
      rain: Math.min(14, 6 + 2 * level),
      tanks: 3 + Math.min(level, 4),
      horde: Math.min(32, 16 + 2 * level) * (mode().army ?? 1),
    };
    const n = Math.min(room, sizes[type]);
    if (n < 3 && type !== "tanks") type = "trickle"; // too few for a formation
    const t0 = now;
    const each = (count, make) => {
      for (let i = 0; i < count; i++) {
        const [kind, script] = make(i);
        spawnEnemy(now, kind, script && { t0, ...script });
      }
    };
    switch (type) {
      case "invaders": {
        const cols = Math.min(n, W < 600 ? 4 : 6);
        const gapX = W < 600 ? 60 : 72;
        const width = (cols - 1) * gapX;
        const rows = ["octopus", "crab", "squid"];
        each(n, (i) => [
          rows[Math.floor(i / cols) % rows.length],
          {
            type: "march",
            until: t0 + 15000,
            width,
            hx: (i % cols) * gapX - width / 2,
            hy: 80 + Math.floor(i / cols) * 58,
          },
        ]);
        break;
      }
      case "horde": {
        // the finale: a huge invader grid, rank on rank, packed in tight
        // (wider still when the whole army's out)
        const wide = (mode().army ?? 1) > 1;
        const cols = Math.min(n, W < 600 ? (wide ? 6 : 5) : wide ? 10 : 8);
        const gapX = W < 600 ? (wide ? 48 : 56) : wide ? 56 : 64;
        const width = (cols - 1) * gapX;
        const rows = ["squid", "crab", "octopus", "crab"];
        each(n, (i) => [
          rows[Math.floor(i / cols) % rows.length],
          {
            type: "march",
            until: t0 + 14000,
            width,
            hx: (i % cols) * gapX - width / 2,
            hy: 70 + Math.floor(i / cols) * (wide ? 44 : 50),
          },
        ]);
        break;
      }
      case "vee": {
        const dir = Math.random() < 0.5 ? 1 : -1;
        const speed = 170 * mode().speed;
        const kinds = level ? ["ufo", "scout", "bomber", "grabber"] : ["ufo", "scout"];
        const yLine = h * (0.18 + Math.random() * 0.3);
        each(n, (i) => {
          const rank = Math.ceil(i / 2);
          const side = i === 0 ? 0 : i % 2 ? 1 : -1;
          return [
            pickFrom(kinds),
            {
              type: "vee",
              exit: true,
              until: t0 + ((W + 300) / speed) * 1000,
              dir,
              speed,
              from: dir > 0 ? -60 : W + 60,
              ox: -dir * rank * 62,
              oy: side * rank * 46,
              y: yLine,
            },
          ];
        });
        break;
      }
      case "pincer":
        each(n, (i) => [
          pickKind(),
          { type: "pincer", until: t0 + 2200, side: i % 2 ? 1 : -1, oy: (Math.floor(i / 2) - (n / 2 - 1) / 2) * 68 },
        ]);
        break;
      case "snake": {
        const cx = W * (0.3 + Math.random() * 0.4);
        const amp = Math.min(W * 0.3, 260);
        each(n, (i) => [
          i % 3 === 2 ? "scout" : "weaver",
          { type: "snake", exit: true, until: t0 + 6500 + i * 280, delay: i * 0.28, cx, amp },
        ]);
        break;
      }
      case "rain": {
        const lanes = Array.from({ length: n }, (_, i) => W * (0.08 + (0.84 * i) / Math.max(1, n - 1))).sort(
          () => Math.random() - 0.5,
        );
        each(n, (i) => ["kamikaze", { type: "rain", until: t0 + 1800 + i * 180, delay: i * 0.18, x: lanes[i] }]);
        break;
      }
      case "tanks": {
        // the heavies: one (two from level 3) lumbering in, an escort with them
        let sent = 0;
        for (let i = 0; i < Math.min(n, 1 + Math.floor(level / 2)); i++) {
          const kind = pickKind(true); // none yet, or as many as allowed are out
          if (!kind) break;
          spawnEnemy(now, kind);
          sent += 1;
        }
        each(Math.min(n - sent, 2 + level), () => [pickKind(), null]);
        break;
      }
      default:
        each(n, () => [pickKind(), null]);
    }
  }

  /** Where an enemy would like to be going, before keeping its distance.
      Speeds are against the view (enemies ride along with it), and
      nothing circles round you: they hold a spot up ahead, or pass
      through and out the bottom. */
  function wanted(e, spec, dt, now, W) {
    const dx = x - e.x;
    const dy = y - e.y;
    const d = Math.hypot(dx, dy) || 1;
    const top = cam;
    // the heavies grind down the view, swaying, and on out the bottom
    if (spec.move === "descend") return [Math.sin(now / 1400 + e.phase) * 40, e.speed, 2];
    // had enough (or dived past you): peel off down and out of the view
    if (now >= e.leaveAt && !e.fuse) return [e.vx * 0.6, Math.max(e.speed, 110) * 1.8, 2];
    // still arriving from above: come on down toward the pilot
    if (e.y < top - 30) return [(dx / d) * e.speed * 0.6, Math.max(e.speed, 90) * 1.3, 2];
    switch (spec.move) {
      case "strafe":
      case "zigzag": {
        // strafe sideways, settling at a cruising height up ahead of the
        // pilot; scouts weave as they go and sometimes double back
        const zigzag = spec.move === "zigzag";
        if (now >= e.retarget) {
          e.cruise = -(140 + Math.random() * 220);
          e.retarget = now + (zigzag ? 1200 : 2500) * (1 + Math.random());
          if (zigzag && Math.random() < 0.35) e.vx = -e.vx;
        }
        const cruise = Math.max(top + 50 + e.r, y + e.cruise);
        let vy = clamp((cruise - e.y) * 1.2, -120, 120);
        if (zigzag) vy += Math.sin(now / 220 + e.phase) * 170;
        return [Math.sign(e.vx || 1) * e.speed, vy, 1];
      }
      case "keepaway": {
        // hold a stand-off spot up ahead of you, shifting side to side
        if (now >= e.retarget) {
          e.cruise = (Math.random() - 0.5) * 360;
          e.retarget = now + 1800 + Math.random() * 1800;
        }
        const tx = clamp(x + e.cruise, 40, W - 40) - e.x;
        const ty = Math.max(top + 50 + e.r, y - (spec.range || 280)) - e.y;
        const td = Math.hypot(tx, ty) || 1;
        const s = e.speed * Math.min(1, td / 60);
        return [(tx / td) * s, (ty / td) * s, 1.5];
      }
      case "swoop": {
        // dive down the view toward you, weaving, and keep on going
        const weave = Math.sin(now / 380 + e.phase) * e.speed * 0.7;
        return [clamp(dx * 1.2, -e.speed, e.speed) * 0.6 + weave, e.speed * 0.7, 2];
      }
      case "drift": {
        // amble about somewhere up ahead of you
        if (now >= e.retarget) {
          e.cruise = [(Math.random() - 0.5) * 520, -(120 + Math.random() * 200)];
          e.retarget = now + 2500 + Math.random() * 2000;
        }
        const tx = dx + e.cruise[0];
        const ty = Math.max(top + 50 + e.r, y + e.cruise[1]) - e.y;
        const td = Math.hypot(tx, ty) || 1;
        return [(tx / td) * e.speed, (ty / td) * e.speed, 1];
      }
      default: {
        if (e.fuse) return [0, 0, 6]; // a lit kamikaze stops dead
        // invaders dive at you; squids surge forward every second or so.
        // Once one's gone past you it carries on out the bottom rather
        // than turning back up
        if (e.y > y + 60) {
          e.leaveAt = Math.min(e.leaveAt, now);
          return [e.vx, Math.max(e.speed, 110) * 1.8, 2];
        }
        const lunge = spec.move === "lunge";
        let surge = lunge ? 1 + 1.8 * Math.max(0, Math.sin(now / 550 + e.phase)) ** 2 : 1;
        if (spec.prox === "hammer" && d < 260) surge = 1.7; // a brute charges in
        return [(dx / d) * e.speed * surge, (dy / d) * e.speed * surge, lunge ? 2.5 : 1.5];
      }
    }
  }

  function steer(e, spec, dt, now, W) {
    let [wx, wy, k] = wanted(e, spec, dt, now, W);
    // keep clear of the other enemies, so they don't bunch up
    for (const o of enemies) {
      if (o === e) continue;
      const dx = e.x - o.x;
      const dy = e.y - o.y;
      const d = Math.hypot(dx, dy) || 1;
      if (d >= ENEMY_SEP) continue;
      const push = 160 * (1 - d / ENEMY_SEP);
      wx += (dx / d) * push;
      wy += (dy / d) * push;
    }
    if (spec.look === "saucer" && (spec.move === "strafe" || spec.move === "zigzag")) {
      e.vy = wy; // saucers hold their sideways speed
      return;
    }
    k = Math.min(1, dt * k);
    e.vx += (wx - e.vx) * k;
    e.vy += (wy - e.vy) * k;
  }

  /* ── Enemy attacks. `from` is anything with x, y; shots leave from (x, y + dy). */
  const aimFrom = (from, dy = 0) => Math.atan2(y - (from.y + dy), x - from.x);

  /** Aim at where the pilot will be when the shot gets there, as far as
      the level's `lead` goes: hold a course and it meets you. */
  function leadFrom(from, dy = 0) {
    const k = mode().lead;
    if (!k) return aimFrom(from, dy);
    const t = (gap(from.x, from.y + dy, x, y) / (SHOT_SPEED * mode().shotSpeed)) * k;
    return Math.atan2(y + vy * t - (from.y + dy), x + vx * t - from.x);
  }

  function bolt(from, a, type = "bolt", dy = 0, speed = SHOT_SPEED * mode().shotSpeed) {
    if (shots.length >= MAX_SHOTS) return;
    const s = {
      type,
      x: from.x,
      y: from.y + dy,
      vx: Math.cos(a) * speed,
      vy: Math.sin(a) * speed,
      life: SHOT_LIFE,
    };
    if (type === "wave") Object.assign(s, { bx: s.x, by: s.y, t: Math.random() * 6 });
    shots.push(s);
  }

  /** `n` shots fanned round an aim at the pilot, a little off. */
  function fan(from, n, step, spread, type = "bolt", dy = 0) {
    const aim = leadFrom(from, dy) + (Math.random() - 0.5) * spread;
    for (let i = 0; i < n; i++) bolt(from, aim + (i - (n - 1) / 2) * step, type, dy);
  }

  /** `n` bolts every which way, at `pace` of the usual speed. */
  function ring(from, n, dy = 0, pace = 0.75, off = Math.random() * Math.PI * 2) {
    const speed = SHOT_SPEED * mode().shotSpeed * pace;
    for (let i = 0; i < n; i++) bolt(from, off + (i / n) * Math.PI * 2, "bolt", dy, speed);
  }

  /** `n` homing missiles, launched splayed out. */
  function missiles(from, n, dy = 0) {
    const aim = aimFrom(from, dy);
    for (let i = 0; i < n && shots.length < MAX_SHOTS; i++) {
      const a = aim + (i - (n - 1) / 2) * 0.9;
      shots.push({
        type: "missile",
        x: from.x,
        y: from.y + dy,
        vx: Math.cos(a) * MISSILE_SPEED,
        vy: Math.sin(a) * MISSILE_SPEED,
        life: MISSILE_LIFE,
      });
    }
  }

  /** `n` mines tossed out to float. */
  function mines(from, n, dy = 0) {
    for (let i = 0; i < n && shots.length < MAX_SHOTS; i++) {
      const a = Math.random() * Math.PI * 2;
      const speed = 60 + Math.random() * 90;
      shots.push({
        type: "mine",
        x: from.x,
        y: from.y + dy,
        vx: Math.cos(a) * speed,
        vy: Math.sin(a) * speed,
        life: MINE_LIFE,
        phase: Math.random() * 6,
      });
    }
  }

  /** A warning line, then a beam; `sweep` (rad/s) swings it as it fires.
      Every beam stutters: it cuts out at regular spots along its length
      (shown on the warning line too), so a sharp pilot can sit in a gap. */
  function laser(owner, now, { charge, fire, sweep = 0, width, dy = 0, dmg = BEAM_DAMAGE }) {
    beams.push({
      owner,
      dy,
      dmg,
      angle: aimFrom(owner, dy) - (sweep * fire) / 2000,
      sweep,
      t0: now,
      charge,
      fire,
      width,
      offset: Math.random() * BEAM_GAP_EVERY, // where along it the gaps fall
    });
    hum();
  }

  /** A regular enemy fires the way its kind does (a heavy, every other
      volley, its `alt` instead). */
  function attack(e, spec, now) {
    const d = mode().danmaku; // later levels thicken every pattern
    const fresh = e.salvo === (spec.burst || 1); // the first shot of a volley
    if (fresh) e.volleys = (e.volleys || 0) + 1;
    const how = spec.alt && fresh && e.volleys % 2 === 0 ? spec.alt : spec.attack;
    if (how !== spec.attack) e.salvo = 1; // a beam is the whole volley
    switch (how) {
      case "aim":
        fan(e, spec.volley + 2 * d, d ? FAN * 0.7 : FAN, spec.spread);
        break;
      case "wave":
        fan(e, spec.volley + d, 0.35, spec.spread, "wave");
        break;
      case "ring":
        ring(e, spec.ring + 4 * d);
        // and from level 3 a slower second ring, staggered between the first
        if (d >= 2) ring(e, spec.ring + 4 * d, 0, 0.5);
        break;
      case "missile":
        missiles(e, spec.volley + (d >= 2 ? 1 : 0));
        break;
      case "mine":
        mines(e, spec.volley + d);
        break;
      case "laser":
        laser(e, now, { charge: 750, fire: 500, width: spec.big ? 8 : 6 });
        return; // the beam has its own sound
      case "sweep":
        laser(e, now, { charge: 850, fire: 1100, sweep: (Math.random() < 0.5 ? -1 : 1) * 0.7, width: 6 });
        return;
      case "twin":
        for (const turn of [-1, 1]) laser(e, now, { charge: 950, fire: 1300, sweep: turn * 0.6, width: 8 });
        return;
    }
    zap();
  }

  /** An enemy is down: fireworks, a kill, points (unless it blew itself
      up), and maybe a heart. */
  function downEnemy(e, now, scored = true) {
    const spec = ENEMIES[e.kind];
    booms.push(
      { x: e.x, y: e.y, r: e.r * 1.4, t0: now, color: spec.color },
      { x: e.x, y: e.y, r: e.r * 2.2, t0: now + 90, color: BOOM },
    );
    burst(e.x, e.y, spec.color, spec.big ? 26 : 10, spec.big ? 420 : 300);
    if (scored) {
      bumpCombo(now);
      addScore(spec.points ?? spec.hp * (spec.big ? 50 : 10), now, { x: e.x, y: e.y, color: spec.color });
    }
    if (spec.gold) {
      // the jackpot: an overdrive orb, and fireworks
      boosts.push({ x: e.x, y: e.y, vx: e.vx * 0.15, until: now + BOOST_LIFE, phase: Math.random() * 6 });
      announce(HUD.events.jackpot, spec.color, now);
      burst(e.x, e.y, spec.color, 30, 450);
      fanfare();
    }
    rattle(spec.big ? 9 : 2.5);
    kaboom();
    if (Math.random() < spec.heart * mode().hearts * HEART_RATE) dropHeart(e.x, e.y, e.vx * 0.2, now);
    updateHud();
    checkWin(now);
  }

  function dropHeart(hx, hy, hvx, now) {
    if (hearts.length >= MAX_HEARTS) return;
    hearts.push({
      x: hx,
      y: hy,
      vx: hvx,
      vy: (Math.random() - 0.5) * 40,
      until: now + HEART_LIFE,
      phase: Math.random() * 6,
    });
  }

  function updateEnemies(dt, now, W) {
    const top = cam;
    const h = viewH();

    // formation after formation all the way up, until the boss shows:
    // then it's just the two of you
    if (alive && !won && bosses.length && !bossSeen && now >= nextEnemyAt) {
      const { onScreen, waveGap } = mode();
      // level 1 opens gently, then fills out as you climb
      const cap = level ? onScreen : Math.min(onScreen, 8 + Math.floor(climbed() * 8));
      const room = cap - enemies.length;
      if (room > 0) launchWave(now, room);
      nextEnemyAt = now + waveGap * (0.8 + Math.random() * 0.4);
    }

    let rammed = false;
    enemies = enemies.filter((e) => {
      const spec = ENEMIES[e.kind];
      if (e.script && now < e.script.until) {
        // flying in formation
        const [px, py] = scriptPos(e, now);
        if (dt > 0) {
          e.vx = (px - e.x) / dt;
          e.vy = (py - e.y) / dt;
        }
        e.x = px;
        e.y = py;
      } else {
        e.script = null; // broken off: on its own now
        steer(e, spec, dt, now, W);
        e.x += e.vx * dt;
        e.y += e.vy * dt + ride; // riding along with the view
        // gone: out the bottom (nothing comes back up from there), or off
        // a side once it's leaving
        const offSide = e.x < -e.r - 40 || e.x > W + e.r + 40;
        if (e.y > top + h + e.r + 40 || (now >= e.leaveAt && offSide)) return false;
        // otherwise the sides of the view turn it back in
        if ((e.x < e.r && e.vx < 0) || (e.x > W - e.r && e.vx > 0)) {
          if (now < e.leaveAt) e.vx = -e.vx;
        }
      }

      // only fire from on screen, and never the instant it arrives
      const onScreen = e.y > top && e.y < top + h;
      if (!onScreen) e.nextShot = Math.max(e.nextShot, now + 600);
      else if (spec.attack && alive && now >= e.nextShot) {
        attack(e, spec, now);
        e.salvo -= 1;
        if (e.salvo > 0) e.nextShot = now + BURST_GAP;
        else {
          const [lo, hi] = spec.reload;
          e.salvo = spec.burst || 1;
          e.nextShot = now + (lo + Math.random() * (hi - lo)) / mode().enemyFire;
        }
      }

      // up-close attacks; a kamikaze is gone once it blows
      if (spec.prox && !closeIn(e, spec, dt, now, onScreen)) {
        rammed = true;
        return false;
      }

      // ramming hurts you both
      if (alive && now >= shieldUntil && gap(e.x, e.y, x, y) < e.r + SHIP_R) {
        knock(e.x, e.y);
        hurt(RAM_DAMAGE, now);
        e.hitAt = now;
        e.hp -= RAM_DAMAGE;
        if (e.hp <= 0) {
          downEnemy(e, now);
          rammed = true;
          return false;
        }
      }
      return true;
    });
    // downEnemy counted with the rammed one still in the list
    if (rammed) {
      updateHud();
      checkWin(now);
    }

    updateBosses(dt, now, W);
    updateWaves(now);

    shots = shots.filter((s) => {
      s.life -= dt;
      if (s.type !== "mine") {
        s.y += ride;
        if (s.type === "wave") s.by += ride;
      }
      if (s.type === "missile") {
        // turn toward the pilot, a little at a time
        const course = Math.atan2(s.vy, s.vx);
        const want = aimFrom(s);
        const turn = clamp(turnDelta(want - course, Math.PI * 2), -MISSILE_TURN * dt, MISSILE_TURN * dt);
        s.vx = Math.cos(course + turn) * MISSILE_SPEED;
        s.vy = Math.sin(course + turn) * MISSILE_SPEED;
      } else if (s.type === "mine") {
        const drag = 0.96 ** (dt * 60);
        s.vx *= drag;
        s.vy *= drag;
      }
      if (s.type === "wave") {
        // slide along the line, swinging either side of it
        s.bx += s.vx * dt;
        s.by += s.vy * dt;
        s.t += dt;
        const swing = Math.sin(s.t * 9) * WAVE_AMP;
        const speed = Math.hypot(s.vx, s.vy) || 1;
        s.x = s.bx - (s.vy / speed) * swing;
        s.y = s.by + (s.vx / speed) * swing;
      } else {
        s.x += s.vx * dt;
        s.y += s.vy * dt;
      }
      // off the view for good
      if (s.x < -60 || s.x > W + 60 || s.y < top - 120 || s.y > top + h + 60) return false;
      if (s.life <= 0) {
        if (s.type === "mine" || s.type === "missile") booms.push({ x: s.x, y: s.y, r: 12, t0: now, color: HOSTILE });
        return false;
      }
      // bolts only count on the cockpit, so there's room to weave through them
      const reach = s.type === "mine" ? SHIP_R + 9 : s.type === "missile" ? SHIP_R + 6 : SHIP_CORE + 3;
      const armed = s.type !== "mine" || s.life < MINE_LIFE - MINE_ARM;
      if (armed && alive && now >= shieldUntil && gap(s.x, s.y, x, y) < reach) {
        // the little bolts only chip the hull; missiles and mines blow a heart off
        const chip = s.type === "bolt" || s.type === "wave";
        if (!chip) booms.push({ x: s.x, y: s.y, r: 22, t0: now, color: HOSTILE });
        hurt(chip ? CHIP_DAMAGE : SHOT_DAMAGE, now);
        return false;
      }
      return true;
    });

    beams = beams.filter((b) => {
      // a beam dies with whatever fired it
      if (!bosses.includes(b.owner) && !enemies.includes(b.owner)) return false;
      const age = now - b.t0;
      if (age > b.charge + b.fire) return false;
      if (age > b.charge) {
        b.angle += b.sweep * dt;
        if (alive && now >= shieldUntil && beamGap(b) < SHIP_R * 0.7 + b.width / 2) hurt(b.dmg, now);
      }
      return true;
    });

    hearts = hearts.filter((r) => {
      r.x = clamp(r.x + r.vx * dt, 12, W - 12);
      r.y += (r.vy + 45) * dt + ride; // floating gently down the view
      if (now >= r.until || r.y > top + h + 20) return false;
      // left floating if the hull is already full
      if (alive && hp < maxHp && gap(r.x, r.y, x, y) < SHIP_R + 12) {
        hp = Math.min(maxHp, hp + 1);
        addScore(HEART_POINTS, now);
        chime();
        updateHud();
        return false;
      }
      return true;
    });
  }

  /* ── Up close ─────────────────────────────────────────────────────── */
  /** Where a brute's hammer head is. */
  const hammerHead = (e) => ({
    x: e.x + Math.cos(e.swing || 0) * HAMMER_REACH * e.size,
    y: e.y + Math.sin(e.swing || 0) * HAMMER_REACH * e.size,
  });

  /** A blow from something swung at you (a hammer, a flail). */
  function clobber(hx, hy, reach, now) {
    if (!alive || now < shieldUntil || gap(hx, hy, x, y) > reach + SHIP_R) return;
    knock(hx, hy);
    vx *= 1.6; // swung things hit hard
    vy *= 1.6;
    hurt(BLOW_DAMAGE, now);
    thud();
  }

  /** An alien's up-close attack, each frame. False once it's blown itself up. */
  function closeIn(e, spec, dt, now, onScreen) {
    const d = gap(e.x, e.y, x, y);
    switch (spec.prox) {
      case "hammer": {
        // round and round, faster when you're within reach
        e.swing = (e.swing || e.phase) + dt * (d < 200 ? 7 : 3.5) * e.dir;
        const head = hammerHead(e);
        clobber(head.x, head.y, HAMMER_R, now);
        return true;
      }
      case "shockwave": {
        if (!e.charging && onScreen && alive && d < 260 && now >= e.nextShot) {
          e.charging = now;
          hum();
        }
        if (e.charging && now - e.charging >= WAVE_CHARGE) {
          waves.push({ x: e.x, y: e.y, t0: now, color: spec.color, hit: false });
          e.charging = 0;
          const [lo, hi] = spec.reload;
          e.nextShot = now + (lo + Math.random() * (hi - lo)) / mode().enemyFire;
          thump();
        }
        return true;
      }
      case "kamikaze": {
        if (!e.fuse && alive && d < 80) {
          e.fuse = now;
          beep();
        }
        if (!e.fuse || now - e.fuse < FUSE) return true;
        // boom: it takes itself out, and you too if you're close
        booms.push(
          { x: e.x, y: e.y, r: KAMIKAZE_BLAST, t0: now, color: spec.color, dur: 600 },
          { x: e.x, y: e.y, r: KAMIKAZE_BLAST * 0.6, t0: now + 70, color: FLAME },
        );
        if (alive && now >= shieldUntil && d < KAMIKAZE_BLAST + SHIP_R * 0.5) {
          knock(e.x, e.y);
          hurt(KAMIKAZE_DAMAGE, now);
        }
        downEnemy(e, now, false);
        return false;
      }
      case "tractor": {
        // on for a while, then off: fly hard the other way to break free
        if (!e.pullUntil && onScreen && alive && d < TRACTOR_REACH && now >= (e.pullNext || 0)) {
          e.pullUntil = now + 1700;
          e.pullNext = now + 1700 + 2400;
          hum();
        }
        if (e.pullUntil && now > e.pullUntil) e.pullUntil = 0;
        if (e.pullUntil && alive && d < TRACTOR_REACH + 40) {
          const dx = e.x - x;
          const dy = e.y - y;
          vx += (dx / (d || 1)) * TRACTOR_PULL * dt;
          vy += (dy / (d || 1)) * TRACTOR_PULL * dt;
        }
        return true;
      }
    }
    return true;
  }

  /** Shockwave rings spread out; touching the rim hurts, once a ring. */
  function updateWaves(now) {
    waves = waves.filter((w) => {
      w.y += ride;
      const p = (now - w.t0) / WAVE_TIME;
      if (p >= 1) return false;
      const r = WAVE_REACH * easeOut(p);
      if (!w.hit && alive && now >= shieldUntil && Math.abs(gap(w.x, w.y, x, y) - r) < 12 + SHIP_R * 0.5) {
        w.hit = true;
        knock(w.x, w.y);
        hurt(BLOW_DAMAGE, now);
      }
      return true;
    });
  }

  /** A boss's flails once it's angry: two, then three, more on the later levels. */
  function flails(b) {
    if (b.phase === 0 && !level) return [];
    const n = Math.max(2, b.phase + 1) + mode().flails;
    const reach = FLAIL_REACH * Math.min(b.k, MOTHER_K); // the overlord's would sweep the whole view
    return Array.from({ length: n }, (_, i) => {
      const a = b.swing + (i / n) * Math.PI * 2;
      return { x: b.x + Math.cos(a) * reach, y: b.y - 12 * b.k + Math.sin(a) * reach * 0.75 };
    });
  }

  const BEAM_LENGTH = 1400;
  // the stutter: past the first stretch, the beam cuts out for BEAM_GAP px
  // in every BEAM_GAP_EVERY
  const BEAM_SOLID = 110; // px of unbroken beam next to whatever fires it
  const BEAM_GAP_EVERY = 260;
  const BEAM_GAP = 110; // roomy enough to slip into

  /** Where along beam `b` the first gap starts. */
  const firstGap = (b) => b.offset + Math.ceil((BEAM_SOLID - b.offset) / BEAM_GAP_EVERY) * BEAM_GAP_EVERY;

  /** The stretches of beam `b` that are lit, as [from, to] px along it. */
  function beamSegments(b) {
    const segs = [];
    let from = 0;
    for (let at = firstGap(b); at < BEAM_LENGTH; at += BEAM_GAP_EVERY) {
      segs.push([from, at]);
      from = at + BEAM_GAP;
    }
    if (from < BEAM_LENGTH) segs.push([from, BEAM_LENGTH]);
    return segs;
  }

  /** Is a cockpit `along` px down beam `b` safely inside one of its gaps? */
  function inBeamGap(b, along) {
    const p = wrap(along - b.offset, BEAM_GAP_EVERY);
    return along - p >= firstGap(b) && p > SHIP_CORE && p < BEAM_GAP - SHIP_CORE;
  }

  /** How far the pilot is from a beam (Infinity when sitting in one of its gaps). */
  function beamGap(b) {
    const ox = b.owner.x;
    const oy = b.owner.y + b.dy;
    const px = x - ox;
    const py = y - oy;
    const cos = Math.cos(b.angle);
    const sin = Math.sin(b.angle);
    const along = clamp(px * cos + py * sin, 0, BEAM_LENGTH);
    if (inBeamGap(b, along)) return Infinity;
    return Math.hypot(px - cos * along, py - sin * along);
  }

  /* ── The bosses: one at the top of the sky, three for the finale ──── */
  /** Boss `i` of `n`. A trio are each smaller and a little frailer (more
      hull between them, though), each patrolling its own third of the
      view, the outer two hovering lower; they take turns opening fire. */
  function makeBoss(now, i = 0, n = 1) {
    const trio = n > 1;
    const mothership = !trio && mode().bossStyle === "split";
    const overlord = !trio && mode().bossStyle === "overlord";
    const hp = BOSS.hp * mode().bossHp * (trio ? 0.65 : mothership ? MOTHER_HP : overlord ? OVERLORD_HP : cramped());
    return {
      x: (viewW() * (i + 1)) / (n + 1),
      y: bossY(),
      // its size against a lone boss; the mothership and the overlord as
      // big as the view allows
      k: trio
        ? 0.62
        : mothership
          ? Math.min(MOTHER_K, viewW() / (BOSS.rx * 2.4))
          : overlord
            ? Math.min(OVERLORD_K, viewW() / (BOSS.rx * 2.15))
            : 1,
      splits: mothership, // breaks into three at half hull
      overlord,
      lane: [i / n, (i + 1) / n], // its share of the view's width
      // px lower than usual: the outer two of a trio, and the big ones to fit
      lift: trio && i !== (n - 1) / 2 ? 90 : mothership ? 40 : overlord ? 70 : 0,
      seen: false, // scrolled into view yet
      vx: (i % 2 ? -1 : 1) * BOSS.speed[0],
      hp,
      maxHp: hp,
      phase: mode().bossPhase, // angrier from the start on the later levels
      swing: i * 1.3, // its flails' angle
      step: i * 2, // where it is in its phase's list of attacks
      hitAt: -Infinity,
      nextShot: now + i * 700,
    };
  }

  const makeBosses = (now) => Array.from({ length: mode().bosses }, (_, i) => makeBoss(now, i, mode().bosses));

  /** Is (px, py) within `pad` of boss `b`'s hull? */
  function hitsBoss(b, px, py, pad) {
    const dx = (px - b.x) / (BOSS.rx * b.k + pad);
    const dy = (py - (b.y - 12 * b.k)) / (BOSS.ry * b.k + pad);
    return dx * dx + dy * dy < 1;
  }

  const bossPhase = (b) => Math.max(mode().bossPhase, b.hp > (b.maxHp * 2) / 3 ? 0 : b.hp > b.maxHp / 3 ? 1 : 2);

  function bossAttack(b, name, now) {
    const dy = 18 * b.k; // from its belly
    const d = mode().danmaku;
    const n = (Number(name.replace(/\D/g, "")) || 0) + 2 * d;
    if (name.startsWith("fan")) fan(b, n, 0.2, 0.15, "bolt", dy);
    else if (name.startsWith("ring")) ring(b, n + 2 * d, dy);
    else if (name === "flower") {
      // two rings at different speeds, petals between petals
      const off = Math.random() * Math.PI * 2;
      const petals = 12 + 4 * d;
      ring(b, petals, dy, 0.55, off);
      ring(b, petals, dy, 0.85, off + Math.PI / petals);
    } else if (name === "spiral") {
      // arms of bullets wheeling out for a couple of seconds
      b.spiral = {
        until: now + 2200,
        next: now,
        a: Math.random() * Math.PI * 2,
        arms: 3 + d,
        turn: Math.random() < 0.5 ? 1 : -1,
      };
      return 2200;
    } else if (name.startsWith("wave")) fan(b, n, 0.3, 0.15, "wave", dy);
    else if (name.startsWith("missiles")) missiles(b, n, dy);
    else if (name === "mines") mines(b, 5, dy);
    else if (name === "meteors") {
      // the meteor storm's boss hurls burning rocks, fanned at you
      const n = 3 + b.phase;
      const aim = aimFrom(b, dy);
      for (let i = 0; i < n; i++) {
        const rock = makeRock(b.x + (Math.random() - 0.5) * BOSS.rx * b.k, b.y + dy, 14 + Math.random() * 12);
        const a = aim + (i - (n - 1) / 2) * 0.32;
        const speed = 230 + Math.random() * 90;
        rock.vx = Math.cos(a) * speed;
        rock.vy = Math.sin(a) * speed;
        rock.thrown = true; // gone once it's past, not round again
        rocks.push(rock);
      }
      crunch(0.5, 0.15);
    } else if (name === "sweep") {
      laser(b, now, {
        charge: 900,
        fire: 1300,
        sweep: (Math.random() < 0.5 ? -1 : 1) * 0.8,
        width: 10,
        dy,
        dmg: BOSS_BEAM_DAMAGE,
      });
      return 2200; // ms the sweep keeps it busy
    } else if (name === "twinSweep") {
      // the mothership: two beams either side of you, closing in like scissors
      for (const turn of [-1, 1])
        laser(b, now, { charge: 1000, fire: 1600, sweep: turn * 0.9, width: 12, dy, dmg: BOSS_BEAM_DAMAGE });
      return 2600;
    } else if (name === "curtain") {
      // three walls of bolts falling down the whole view, a gap in each to slip through
      b.curtain = { rows: 3, next: now, gap: clamp(x + (Math.random() - 0.5) * 300, 80, viewW() - 80) };
      return 1300;
    } else if (name === "hangar") {
      // the hangar opens: escorts launch out of its belly
      if (enemies.length < 10) {
        HANGAR.forEach((kind, i) => {
          spawnEnemy(now, kind);
          const e = enemies[enemies.length - 1];
          e.x = b.x + (i - (HANGAR.length - 1) / 2) * 50 * b.k;
          e.y = b.y + BOSS.ry * b.k * 0.6;
          e.vx = 0;
          e.vy = 120;
        });
        booms.push({ x: b.x, y: b.y + BOSS.ry * b.k * 0.6, r: 60 * b.k, t0: now, color: FLAME });
        hum();
      }
    }
    zap();
    return 0;
  }

  function updateBosses(dt, now, W) {
    for (const b of bosses) updateBoss(b, dt, now, W);
    // the mothership and the overlord are long fights: hearts keep floating in while they last
    if (mode().aid && bossSeen && bosses.length && alive && !won && now >= nextAidAt) {
      nextAidAt = now + MOTHER_AID;
      dropHeart(
        W * (0.15 + Math.random() * 0.7),
        cam + viewH() * (0.35 + Math.random() * 0.15),
        (Math.random() - 0.5) * 60,
        now,
      );
    }
  }

  function updateBoss(b, dt, now, W) {
    const phase = bossPhase(b);
    if (phase > b.phase) {
      // hurt and angrier: a flare of blasts and a growl
      b.phase = phase;
      b.step = 0;
      for (let i = 0; i < 3; i++) {
        booms.push({ x: b.x + (i - 1) * 60 * b.k, y: b.y, r: 50 * b.k, t0: now + i * 120, color: BOSS.colors[phase] });
      }
      growl();
    }
    // strafe from side to side across its lane, bobbing, at the top of the
    // page; a piece of a split mothership glides out to its lane first
    const lo = W * b.lane[0];
    const hi = W * b.lane[1];
    const margin = Math.min(BOSS.rx * b.k + 20, (hi - lo) / 3);
    const arrived = b.arrive ? smooth(clamp((now - b.arrive) / ARRIVE_TIME, 0, 1)) : 1;
    const hover = bossY() + b.lift + Math.sin(now / 900 + b.swing * 0.1) * 14;
    if (arrived < 1) {
      b.x = b.from[0] + ((lo + hi) / 2 - b.from[0]) * arrived;
      b.y = b.from[1] + (hover - b.from[1]) * arrived;
    } else {
      const speed = BOSS.speed[b.phase] * (b.rage ? 1.5 : b.k < 1 ? 0.8 : 1);
      b.vx = Math.sign(b.vx || 1) * speed;
      b.x += b.vx * dt;
      if (b.x < lo + margin) b.vx = speed;
      if (b.x > hi - margin) b.vx = -speed;
      b.x = clamp(b.x, lo + margin, hi - margin);
      // it holds the top of the sky, bobbing, and the climb brings you to it
      b.y = hover;
    }
    if (!b.seen && b.y + BOSS.ry * b.k > cam) {
      b.seen = true;
      b.nextShot = Math.max(b.nextShot, now + 1500); // a beat to take it in
      if (!bossSeen) {
        // there it is, up ahead: a warning, a growl, and no more formations
        bossSeen = true;
        nextAidAt = now + MOTHER_AID;
        const warn = b.overlord
          ? HUD.overlordWarn
          : b.splits
            ? HUD.motherWarn
            : bosses.length > 1
              ? HUD.bossesWarn
              : HUD.bossWarn;
        labels.push({
          x: viewW() / 2,
          y: cam + viewH() * 0.45,
          text: warn,
          color: BOSS.colors[b.phase],
          t0: now,
          big: true,
        });
        growl();
        updateHud();
      }
    }
    b.swing += dt * (1.4 + 0.5 * b.phase) * (1 + 0.4 * level);
    // a spiral in progress: a volley from every arm, a little further round each time
    const sp = b.spiral;
    if (sp && now < sp.until && now >= sp.next && alive && !won) {
      for (let k = 0; k < sp.arms; k++) {
        bolt(b, sp.a + (k / sp.arms) * Math.PI * 2, "bolt", 18 * b.k, SHOT_SPEED * mode().shotSpeed * 0.7);
      }
      sp.a += 0.21 * sp.turn;
      sp.next = now + 85;
      zap();
    }
    // a curtain in progress: a row across the view every 420 ms, the gap drifting
    const cu = b.curtain;
    if (cu && cu.rows > 0 && now >= cu.next && alive && !won) {
      const W2 = viewW();
      const from = { x: 0, y: cam - 10 };
      for (let px = 12; px < W2; px += 34) {
        if (Math.abs(px - cu.gap) < 75) continue;
        from.x = px;
        bolt(from, Math.PI / 2, "bolt", 0, SHOT_SPEED * mode().shotSpeed * 0.7);
      }
      cu.rows -= 1;
      cu.next = now + 420;
      cu.gap = clamp(cu.gap + (Math.random() - 0.5) * 160, 80, W2 - 80);
      zap();
    }
    for (const f of flails(b)) clobber(f.x, f.y, FLAIL_R, now);

    // it only fights while you can see it
    const top = cam;
    const onScreen = b.y + BOSS.ry * b.k > top && b.y - BOSS.ry * b.k < top + viewH();
    if (!onScreen || !alive || won) b.nextShot = Math.max(b.nextShot, now + 900);
    else if (now >= b.nextShot) {
      // the mothership and the overlord have their own lists; the meteor
      // thrower hurls rocks every other turn
      const list = b.overlord ? OVERLORD_ATTACKS : b.splits ? MOTHER_ATTACKS : BOSS.attacks[b.phase];
      const meteors = mode().bossStyle === "meteors";
      const name = meteors && b.step % 2 === 0 ? "meteors" : list[(meteors ? b.step >> 1 : b.step) % list.length];
      const busy = bossAttack(b, name, now);
      b.step += 1;
      const [lo, hi] = BOSS.reload[b.phase];
      // a trio share the work: each reloads slower than a lone boss would;
      // the mothership and the last piece standing reload faster
      const pace = b.splits || b.overlord ? MOTHER_RELOAD : b.rage ? RAGE_RELOAD : b.k < 1 ? 1.6 : 1;
      b.nextShot = now + busy + ((lo + Math.random() * (hi - lo)) / mode().enemyFire) * pace;
    }

    // ramming it hurts you; it barely notices
    if (alive && now >= shieldUntil && hitsBoss(b, x, y, SHIP_R)) {
      knock(b.x, b.y - 12 * b.k);
      hurt(RAM_DAMAGE, now);
    }
  }

  function hitBoss(b, now, dmg = 1) {
    if (!bosses.includes(b)) return; // already down
    b.hitAt = now;
    b.hp -= dmg;
    if (b.splits && b.hp <= b.maxHp / 2) {
      splitBoss(b, now);
      return;
    }
    if (b.hp > 0) {
      tink();
      return;
    }
    // down it goes: a long string of blasts across the hull
    const { x: bx, y: by, k } = b;
    for (let i = 0; i < 12; i++) {
      booms.push({
        x: bx + (Math.random() - 0.5) * BOSS.rx * 2 * k,
        y: by + (Math.random() - 0.5) * BOSS.ry * 1.6 * k,
        r: (30 + Math.random() * 50) * k,
        t0: now + i * 90,
        color: i % 3 === 0 ? BOSS.color : i % 2 ? FLAME_CORE : FLAME,
        dur: 800,
      });
    }
    booms.push({ x: bx, y: by, r: 220 * k, t0: now + 300, color: BOOM, dur: 1100 });
    bosses.splice(bosses.indexOf(b), 1);
    bumpCombo(now);
    addScore(BOSS_POINTS, now, { x: bx, y: by - 40, color: BOSS.colors[2] });
    burst(bx, by, BOSS.colors[b.phase], 60, 600);
    rattle(16);
    crunch(1.4, 0.3);
    if (Math.random() < HEART_RATE) dropHeart(bx - 30, by, -20, now);
    if (Math.random() < HEART_RATE) dropHeart(bx + 30, by, 20, now);
    if (!bosses.length) {
      // the last of them: its escort goes up with it
      for (const e of enemies) {
        booms.push({ x: e.x, y: e.y, r: e.r * 2, t0: now + 150 + Math.random() * 500, color: ENEMIES[e.kind].color });
        addScore(ENEMIES[e.kind].hp * 10, now);
      }
      enemies = [];
    } else if (mode().bossStyle === "split" && bosses.length === 1 && !bosses[0].rage && bosses[0].arrive) {
      // the mothership's last piece standing: faster, angrier, and it says so
      const last = bosses[0];
      last.rage = true;
      last.nextShot = Math.min(last.nextShot, now + 600);
      announce(HUD.enraged, BOSS.colors[2], now);
      growl();
    }
    updateHud();
    checkWin(now);
  }

  /** The mothership at half hull: it breaks apart, and three bosses
      glide out of the wreck to their own lanes, already furious. */
  function splitBoss(b, now) {
    const at = bosses.indexOf(b);
    if (at === -1) return;
    const parts = Array.from({ length: 3 }, (_, i) => {
      const part = makeBoss(now, i, 3);
      part.hp = part.maxHp = BOSS.hp * mode().bossHp * SPLIT_HP;
      part.from = [b.x, b.y];
      part.arrive = now;
      part.seen = true;
      part.nextShot = now + 1400 + i * 500;
      return part;
    });
    bosses.splice(at, 1, ...parts);
    for (let i = 0; i < 8; i++) {
      booms.push({
        x: b.x + (Math.random() - 0.5) * BOSS.rx * 2 * b.k,
        y: b.y + (Math.random() - 0.5) * BOSS.ry * 1.6 * b.k,
        r: 40 + Math.random() * 60,
        t0: now + i * 70,
        color: i % 2 ? BOSS.colors[2] : FLAME,
        dur: 800,
      });
    }
    burst(b.x, b.y, BOSS.colors[2], 50, 550);
    if (mode().aid)
      for (let i = 0; i < SPLIT_AID; i++)
        if (Math.random() < HEART_RATE) dropHeart(b.x + (i - 1) * 50, b.y + 40, (i - 1) * 40, now);
    announce(HUD.split, BOSS.colors[2], now);
    addScore(BOSS_POINTS / 2, now, { x: b.x, y: b.y - 40, color: BOSS.colors[2] });
    rattle(16);
    crunch(1, 0.25);
    growl();
    updateHud();
  }

  /** Every boss is down: the sky is saved. */
  function checkWin(now) {
    if (won || !alive || bosses.length) return;
    won = true;
    shots = [];
    beams = [];
    const top = cam;
    const w = viewW();
    const h = viewH();
    // a bonus for every heart left
    const before = score;
    combo = 0;
    addScore(hp * HULL_POINTS, now);
    labels.push({
      x: w / 2,
      y: top + h * 0.78,
      text: `${HUD.hullBonus} +${score - before}`,
      color: HEART,
      t0: now,
      big: true,
    });
    saveBest();
    // fireworks all over the view
    const palette = [FLAME, FLAME_CORE, LITTLE_GREEN_MAN, "#4dabf7", "#e599f7", colors.accent];
    for (let i = 0; i < 18; i++) {
      booms.push({
        x: w * (0.1 + Math.random() * 0.8),
        y: top + h * (0.1 + Math.random() * 0.7),
        r: 30 + Math.random() * 45,
        t0: now + 400 + i * 160,
        color: palette[i % palette.length],
        dur: 900,
      });
    }
    showCard(LEVEL_CARDS[level].victory); // up until you pick what's next
    fanfare();
    updateHud();
  }

  /** Enter after a win: on to the next level, taking off from the launch pad
      again, with the guns found so far and the hull the level calls for. */
  function nextLevel(now) {
    level += 1;
    won = false;
    // every level takes off from the launch pad, the whole page to climb
    toLaunchPad(now);
    startClimb(now);
    bosses = makeBosses(now);
    bossSeen = false;
    enemies = [];
    bullets = [];
    shots = [];
    beams = [];
    waves = [];
    hearts = [];
    labels = [];
    trail = [];
    spawnRocks(); // a fresh field around the launch pad
    respawnAt = 0;
    // from level 2 you're a gunship: the level's extra barrels, reload
    // speed and punch, and the hull grows to match. The guns you've found
    // stay fitted; the rest wait up the sky again, coming round until
    // you grab them
    hideUpgrades();
    maxHp = mode().hp;
    hp = maxHp;
    buildPips();
    bombs = mode().bombs;
    resetEvents(now);
    makeSky(); // the new level's nebulae, planet and the rest of its sky
    wingmen = makeWingmen();
    chipped = false;
    shieldUntil = now + SPAWN_SHIELD;
    nextEnemyAt = now + 1000;
    showCard(LEVEL_CARDS[level].start, MISSION_TIME);
    // the first level with bombs, or a level with a tip (grab the hearts,
    // meet your wingmen): once the start card's gone, say so loud
    bombHint = mode().bombs > 0 && !MODES[level - 1].bombs;
    queueTip(bombHint ? unlockCard : HINT_CARDS[mode().hint]);
    growl();
    updateHud();
  }

  /* ── Events ───────────────────────────────────────────────────────── */
  /** A big flashing line across the middle of the view, riding along with it. */
  function announce(text, color, now) {
    const stacked = labels.filter((l) => l.ride).length; // one under another, never on top
    labels.push({
      x: viewW() / 2,
      y: cam + viewH() * 0.42 + stacked * 34,
      text,
      color,
      t0: now,
      big: true,
      ride: true,
    });
  }

  function resetEvents(now) {
    strikes = [];
    nextStrikeAt = now + 5000;
    stormSaid = false;
    settled = { x, y: y - cam, since: now + LOCK_FIRST, hits: 0 };
    lock = null;
    lockSaid = false;
    nextEventAt = now + EVENT_FIRST;
    lastEvent = null;
    shower = null;
    hole = null;
    boosts = [];
    overdriveUntil = 0;
  }

  /** Something unexpected, from the level's own short list, never the
      same thing twice running where it has a choice: mostly a gold UFO,
      the meteor storm's showers, the mothership's black holes. */
  function startEvent(now) {
    const W = viewW();
    const h = viewH();
    const all = mode().events;
    const pool = all.filter((ev) => ev !== lastEvent);
    const ev = pickFrom(pool.length ? pool : all);
    lastEvent = ev;
    const [lo, hi] = EVENT_GAP;
    nextEventAt = now + lo + Math.random() * (hi - lo);
    if (ev === "gold") {
      spawnEnemy(now, "golden");
      enemies[enemies.length - 1].leaveAt = now + GOLD_STAY;
      announce(HUD.events.gold, ENEMIES.golden.color, now);
      chime();
    } else if (ev === "shower") {
      shower = { until: now + 900 + SHOWER_TIME, next: now + 900 }; // a beat's warning first
      announce(HUD.events.shower, FLAME, now);
      growl();
    } else {
      hole = {
        x: W * (0.25 + Math.random() * 0.5),
        y: cam + h * (0.22 + Math.random() * 0.2),
        t0: now,
        until: now + HOLE_TIME,
        spin: Math.random() * 6,
        nextBite: now,
      };
      announce(HUD.events.hole, "#b197fc", now);
      hum();
    }
  }

  /** How open the black hole is, 0 → 1 → 0. */
  const holeSize = (now) => (hole ? clamp(Math.min(now - hole.t0, hole.until - now) / 600, 0, 1) : 0);

  function updateEvents(dt, now) {
    if (alive && !won && !bossSeen && now >= nextEventAt) startEvent(now);

    // a meteor shower: fast burning rocks raining down the view
    if (shower) {
      if (now >= shower.until) shower = null;
      else if (now >= shower.next) {
        shower.next = now + SHOWER_GAP * (0.5 + Math.random());
        const rock = makeRock(viewW() * Math.random(), cam - 40, 12 + Math.random() * 12);
        rock.vx = (Math.random() - 0.5) * 120;
        rock.vy = 380 + Math.random() * 160;
        rock.thrown = true;
        rocks.push(rock);
      }
    }

    // a black hole: it drags in everything near, and swallows what reaches it
    if (hole) {
      hole.y += ride; // it rides along with the view
      hole.spin += dt * 3;
      if (now >= hole.until) hole = null;
      else {
        const size = holeSize(now);
        const reach = HOLE_REACH * size;
        const core = HOLE_CORE * size;
        /** The tug on something at (ox, oy) this frame, and how far off it is. */
        const tug = (ox, oy, k) => {
          const dx = hole.x - ox;
          const dy = hole.y - oy;
          const d = Math.hypot(dx, dy) || 1;
          const a = d > reach ? 0 : HOLE_PULL * k * (1 - d / reach) * dt;
          return [(dx / d) * a, (dy / d) * a, d];
        };
        const pull = (o, k) => {
          const [ax, ay, d] = tug(o.x, o.y, k);
          o.vx += ax;
          o.vy += ay;
          return d;
        };
        if (alive) {
          const [ax, ay, d] = tug(x, y, 1);
          vx += ax;
          vy += ay;
          if (d < core + SHIP_R * 0.5 && now >= shieldUntil) {
            knock(hole.x, hole.y);
            hurt(1, now);
          }
        }
        shots = shots.filter((sh) => pull(sh, 0.6) > core);
        // close in, it burns everyone, you and the bosses included
        const burn = HOLE_BURN * size;
        const bite = now >= hole.nextBite;
        if (bite) hole.nextBite = now + HOLE_BITE;
        if (bite && alive && gap(x, y, hole.x, hole.y) < burn + SHIP_R * 0.5) hurt(1, now);
        for (const e of [...enemies]) {
          if (e.script) continue;
          const d = pull(e, 0.5);
          if (d < core + e.r * 0.5)
            hitEnemy(e, 999, now); // swallowed whole
          else if (bite && d < burn + e.r * 0.5) hitEnemy(e, e.maxHp * HOLE_ALIEN, now);
        }
        if (bite) {
          for (const b of [...bosses]) if (hitsBoss(b, hole.x, hole.y, burn)) hitBoss(b, now, b.maxHp * HOLE_BOSS);
        }
        rocks = rocks.filter((a) => pull(a, 0.4) > core + a.r * 0.5);
      }
    }

    // overdrive orbs float down until you grab one
    boosts = boosts.filter((o) => {
      o.x = clamp(o.x + o.vx * dt, 14, viewW() - 14);
      o.y += 40 * dt + ride;
      if (now >= o.until || o.y > cam + viewH() + 20) return false;
      if (!alive || gap(o.x, o.y, x, y) > SHIP_R + 16) return true;
      overdriveUntil = now + OVERDRIVE_TIME;
      announce(HUD.events.overdrive, "#fcc419", now);
      booms.push({ x: o.x, y: o.y, r: 60, t0: now, color: "#fcc419" });
      powerUp();
      return false;
    });
  }

  const overdrive = (now) => now < overdriveUntil;

  /** The level's hazard, each frame. */
  function updateHazards(dt, now, W) {
    const hazard = mode().hazard;
    const live = alive && !won;
    if (hazard === "lightning") {
      if (live && now >= nextStrikeAt) {
        const [lo, hi] = STRIKE_GAP;
        nextStrikeAt = now + lo + Math.random() * (hi - lo);
        // somewhere near you, so it matters
        strikes.push({ x: clamp(x + (Math.random() - 0.5) * 380, 30, W - 30), t0: now, struck: false });
        if (!stormSaid) {
          stormSaid = true;
          announce(HUD.events.storm, "#a5d8ff", now);
        }
        hum();
      }
      strikes = strikes.filter((st) => {
        const age = now - st.t0;
        if (age >= STRIKE_WARN && !st.struck) {
          st.struck = true;
          const top = cam;
          const h = viewH();
          if (alive && now >= shieldUntil && Math.abs(x - st.x) < STRIKE_R + SHIP_R * 0.5) {
            knock(st.x, y);
            hurt(STRIKE_HURT, now);
          }
          for (const e of [...enemies]) {
            if (Math.abs(e.x - st.x) < STRIKE_R + e.r && e.y > top && e.y < top + h)
              hitEnemy(e, STRIKE_DAMAGE * mode().power, now);
          }
          booms.push({ x: st.x, y: top + h - 30, r: 60, t0: now, color: "#a5d8ff" });
          burst(st.x, top + h - 30, "#d0ebff", 14, 380);
          rattle(8);
          crunch(0.5, 0.2);
        }
        return age < STRIKE_WARN + STRIKE_TIME;
      });
    }
  }

  /** Holding one spot gets it blown up, a closing target first. */
  function updateLock(now) {
    if (!alive || won) {
      lock = null;
      return;
    }
    // where you are in the view, which is what you hold as it climbs
    const vy0 = y - cam;
    const tight = cramped();
    if (gap(x, vy0, settled.x, settled.y) > LOCK_ROAM / tight) {
      settled = { x, y: vy0, since: Math.max(now, settled.since), hits: 0 };
    }
    if (!lock) {
      if (now - settled.since < LOCK_TIME / tight) return;
      lock = { x, y: vy0, t0: now };
      if (!lockSaid) {
        lockSaid = true;
        sayLocked(now);
      }
      beep();
      return;
    }
    if (now - lock.t0 < LOCK_WARN) return;
    const at = { x: lock.x, y: lock.y + cam };
    lock = null;
    settled.since = Math.max(settled.since, now - (LOCK_TIME - LOCK_AGAIN) / tight);
    settled.hits += 1;
    booms.push(
      { ...at, r: LOCK_R, t0: now, color: HOSTILE, dur: 600 },
      { ...at, r: LOCK_R * 0.6, t0: now + 70, color: FLAME },
    );
    burst(at.x, at.y, HOSTILE, 16, 380);
    rattle(8);
    crunch(0.5, 0.2);
    if (gap(at.x, at.y, x, y) > LOCK_R + SHIP_R * 0.5) return;
    if (chipped) shieldUntil = now;
    if (now < shieldUntil) return;
    knock(at.x, at.y);
    hurt(LOCK_HURT + LOCK_MORE * (settled.hits - 1), now);
  }

  /** Said once a level beside the target, above it unless there's no room. */
  function sayLocked(now) {
    const edge = Math.min(viewW() / 2, 220); // keeps the line inside the view
    const off = LOCK_R * 2.6;
    labels.push({
      x: clamp(lock.x, edge, viewW() - edge),
      y: cam + (lock.y - off > viewH() * 0.2 ? lock.y - off : lock.y + off),
      text: HUD.events.lock,
      color: HOSTILE,
      t0: now,
      big: true,
      ride: true,
    });
  }

  /** A lock-on: the ring that'll go up, and a target closing in on it. */
  function drawLock(now) {
    const p = clamp((now - lock.t0) / LOCK_WARN, 0, 1);
    ctx.save();
    ctx.translate(lock.x, lock.y);
    ctx.strokeStyle = HOSTILE;
    ctx.fillStyle = HOSTILE;
    ctx.globalAlpha = 0.08 + 0.16 * p;
    ctx.beginPath();
    ctx.arc(0, 0, LOCK_R, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 0.9;
    ctx.lineWidth = 2;
    ctx.stroke();
    // four brackets, turning as they close in
    const r = LOCK_R * (1 + 1.3 * (1 - easeOut(p)));
    if (!CALM) ctx.rotate((1 - p) * 1.2);
    ctx.lineWidth = 3;
    for (let i = 0; i < 4; i++) {
      const a = Math.PI / 4 + (i * Math.PI) / 2;
      ctx.beginPath();
      ctx.arc(0, 0, r, a - 0.3, a + 0.3);
      ctx.moveTo(Math.cos(a) * r, Math.sin(a) * r);
      ctx.lineTo(Math.cos(a) * (r - 12), Math.sin(a) * (r - 12));
      ctx.stroke();
    }
    ctx.restore();
  }

  /** Lightning: a flickering line where it'll land, then a jagged bolt
      down the whole view. */
  function drawStrikes(h, now) {
    for (const st of strikes) {
      const age = now - st.t0;
      ctx.save();
      if (age < STRIKE_WARN) {
        // clear from the first moment, flickering faster as it builds
        const p = age / STRIKE_WARN;
        const flick = Math.floor(now / (90 - 50 * p)) % 2 ? 1 : 0.55;
        // the danger zone either side
        ctx.globalAlpha = (0.1 + 0.12 * p) * flick;
        ctx.fillStyle = "#a5d8ff";
        ctx.fillRect(st.x - STRIKE_R, 0, STRIKE_R * 2, h);
        // and the line it'll come down
        ctx.globalAlpha = (0.55 + 0.4 * p) * flick;
        ctx.strokeStyle = "#d0ebff";
        ctx.lineWidth = 2;
        ctx.setLineDash([12, 8]);
        ctx.lineDashOffset = -now / 15;
        ctx.beginPath();
        ctx.moveTo(st.x, 0);
        ctx.lineTo(st.x, h);
        ctx.stroke();
      } else {
        const p = (age - STRIKE_WARN) / STRIKE_TIME;
        ctx.globalAlpha = 1 - p;
        ctx.fillStyle = "rgb(208 235 255 / 0.25)";
        ctx.fillRect(st.x - STRIKE_R * 2, 0, STRIKE_R * 4, h);
        ctx.strokeStyle = "#e7f5ff";
        ctx.shadowColor = "#74c0fc";
        ctx.shadowBlur = glow(20);
        ctx.lineWidth = 3.5;
        ctx.lineJoin = "round";
        ctx.beginPath();
        ctx.moveTo(st.x, 0);
        for (let yy = 30; yy < h; yy += 30) ctx.lineTo(st.x + (Math.random() - 0.5) * STRIKE_R * 1.4, yy);
        ctx.lineTo(st.x, h);
        ctx.stroke();
      }
      ctx.restore();
    }
  }

  /** A black hole: a dark heart, a wheeling ring of hot gas, sparks spiralling in. */
  function drawHole(top, now) {
    const size = holeSize(now);
    if (!size) return;
    const sx = hole.x;
    const sy = hole.y - top;
    const r = HOLE_CORE * size;
    ctx.save();
    // the pull's reach, faintly
    const g = ctx.createRadialGradient(sx, sy, r, sx, sy, HOLE_REACH * size);
    g.addColorStop(0, "rgb(151 117 250 / 0.25)");
    g.addColorStop(1, "rgb(151 117 250 / 0)");
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(sx, sy, HOLE_REACH * size, 0, Math.PI * 2);
    ctx.fill();
    // where it burns, a flickering red rim
    ctx.strokeStyle = HOSTILE;
    ctx.globalAlpha = 0.35 + 0.2 * Math.sin(now / 90);
    ctx.lineWidth = 2;
    ctx.setLineDash([6, 8]);
    ctx.lineDashOffset = -hole.spin * 12;
    ctx.beginPath();
    ctx.arc(sx, sy, HOLE_BURN * size, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.globalAlpha = 1;
    // the accretion ring, tilted and wheeling
    ctx.lineCap = "round";
    for (let i = 0; i < 3; i++) {
      ctx.strokeStyle = i === 1 ? FLAME : "#b197fc";
      ctx.globalAlpha = 0.7 - i * 0.15;
      ctx.lineWidth = 4 - i;
      ctx.beginPath();
      ctx.ellipse(sx, sy, r * (2.2 + i * 0.7), r * (0.8 + i * 0.25), 0.4, hole.spin + i, hole.spin + i + Math.PI * 1.3);
      ctx.stroke();
    }
    // sparks spiralling in
    ctx.globalAlpha = 0.8;
    ctx.fillStyle = "#e5dbff";
    for (let i = 0; i < 18; i++) {
      const p = (now / 900 + i / 18) % 1;
      const a = i * 2.4 + p * 6;
      const d = HOLE_REACH * 0.6 * size * (1 - p) + r;
      ctx.beginPath();
      ctx.arc(sx + Math.cos(a) * d, sy + Math.sin(a) * d * 0.6, 1.6, 0, Math.PI * 2);
      ctx.fill();
    }
    // the dark heart
    ctx.globalAlpha = 1;
    ctx.fillStyle = "#000";
    ctx.shadowColor = "#b197fc";
    ctx.shadowBlur = glow(24);
    ctx.beginPath();
    ctx.arc(sx, sy, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  /** An overdrive orb: a spinning rainbow star. */
  function drawBoost(o, sx, sy, now) {
    if (o.until - now < 2000 && Math.floor(now / 120) % 2) return;
    ctx.save();
    ctx.translate(sx, sy);
    ctx.rotate(now / 300 + o.phase);
    ctx.fillStyle = `hsl(${(now / 4) % 360} 95% 62%)`;
    ctx.shadowColor = ctx.fillStyle;
    ctx.shadowBlur = glow(18);
    ctx.beginPath();
    for (let i = 0; i < 10; i++) {
      const rr = i % 2 ? 6 : 15;
      const a = (i / 10) * Math.PI * 2;
      ctx.lineTo(Math.cos(a) * rr, Math.sin(a) * rr);
    }
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  /* ── Bombs ────────────────────────────────────────────────────────── */
  /** B: a white flash and a blast ring from the ship that wipes out
      every enemy shot and beam, pounds every alien and rock in view,
      dents the bosses, and keeps you untouchable for a moment. */
  function dropBomb(now) {
    if (!driving || !alive || won || bombs <= 0) return;
    bombs -= 1;
    bombAt = now;
    bombHint = false;
    shots = [];
    beams = [];
    waves = [];
    lock = null;
    const top = cam;
    const h = viewH();
    const inView = (o, r) => o.y > top - r && o.y < top + h + r;
    for (const e of [...enemies]) if (inView(e, e.r)) hitEnemy(e, BOMB_DAMAGE * mode().power, now);
    for (const b of [...bosses]) if (b.seen) hitBoss(b, now, b.maxHp * BOMB_BOSS);
    for (let i = rocks.length - 1; i >= 0; i--) if (i < rocks.length && inView(rocks[i], rocks[i].r)) breakRock(i, now);
    chipped = false;
    shieldUntil = Math.max(shieldUntil, now + BOMB_SHIELD);
    const reach = Math.hypot(viewW(), h);
    booms.push(
      { x, y, r: reach, t0: now, color: FLAME, dur: 750 },
      { x, y, r: reach * 0.7, t0: now + 80, color: "#fff", dur: 650 },
      { x, y, r: reach * 0.45, t0: now + 160, color: FLAME_CORE, dur: 600 },
    );
    burst(x, y, FLAME, 40, 700);
    rattle(14);
    crunch(1.2, 0.35);
    tone("sawtooth", 80, 30, 0.9, 0.12);
    updateHud();
  }

  /* ── Hull ─────────────────────────────────────────────────────────── */
  /** Shove the ship away from whatever it hit. */
  function knock(fromX, fromY) {
    const dx = x - fromX;
    const dy = y - fromY;
    const d = Math.hypot(dx, dy) || 1;
    vx += (dx / d) * KNOCK;
    vy += (dy / d) * KNOCK;
  }

  /** Take a hit unless the shield's still up; at zero hull the ship is lost. */
  function hurt(damage, now) {
    if (!alive || now < shieldUntil) return;
    hp = Math.max(0, hp - damage);
    hurtAt = now;
    combo = 0; // a hit breaks the combo
    rattle(damage < 1 ? 5 : 12);
    chipped = damage < 1;
    shieldUntil = now + HURT_SHIELD;
    booms.push({ x, y, r: 24, t0: now, color: HOSTILE });
    if (hp <= 0) wreck(now);
    else ouch();
    updateHud();
  }

  /** The hull mends itself, very slowly, while you fly; the hearts show
      it filling in a little at a time. */
  function mend(dt) {
    if (!alive || won || hp >= maxHp) return;
    const was = hp;
    hp = Math.min(maxHp, hp + (dt * 1000) / REGEN_TIME);
    // redrawn only when the fill visibly moves (every 5% of a heart)
    if (Math.floor(hp * 20) === Math.floor(was * 20)) return;
    paintPips();
    pipsHp = hp; // a trickle, not a heart picked up: no pop
  }

  function wreck(now) {
    alive = false;
    saveBest();
    wreckedAt = now;
    thrusting = false;
    keys.clear();
    vx = 0;
    vy = 0;
    // a staggered string of blasts where the rocket was
    for (let i = 0; i < 5; i++) {
      booms.push({
        x: x + (Math.random() - 0.5) * 30,
        y: y + (Math.random() - 0.5) * 30,
        r: 26 + i * 12,
        t0: now + i * 110,
        color: i % 2 ? FLAME_CORE : FLAME,
        dur: 700,
      });
    }
    crunch(1, 0.25);
  }

  /** Full hull, a fresh climb and rock field, the boss back on top. */
  function newRun(now) {
    vx = 0;
    vy = 0;
    maxHp = MAX_HP;
    hp = maxHp;
    alive = true;
    won = false;
    level = 0;
    startClimb(now);
    shake = 0;
    weapons = new Set(["blaster"]);
    lastFired = {};
    labels = [];
    waves = [];
    trail = [];
    wingmen = [];
    score = 0;
    shownScore = 0;
    combo = 0;
    comboUntil = 0;
    sparks = [];
    bombs = mode().bombs;
    bombAt = -Infinity;
    bombHint = false;
    clearTimeout(unlockTimer);
    resetEvents(now);
    bosses = makeBosses(now);
    bossSeen = false;
    bullets = [];
    booms = [];
    enemies = [];
    shots = [];
    beams = [];
    hearts = [];
    respawnAt = 0;
    hurtAt = -Infinity;
    chipped = false;
    shieldUntil = now + SPAWN_SHIELD;
    nextEnemyAt = now + ENEMY_FIRST;
    spawnRocks();
    hideUpgrades();
    buildPips();
    makeSky();
    updateHud();
    showMission();
    queueTip(HINT_CARDS[mode().hint]); // grab the upgrades on the way up
  }

  /** Shift+R: a fresh run taking off from the launch pad, the camera gliding
      down the sky to meet it. */
  function restart(now) {
    toLaunchPad(now);
    newRun(now);
  }

  /** Shift+1…7 (and Shift+F for the finale): straight to level `i`, from
      the dock, as if the one before it had just been won with every gun
      found on the way (all of them, past level 1). Even after a wreck,
      while the fireworks are still going. */
  function jumpTo(i) {
    const now = gameTime();
    if (!alive) {
      // a fresh ship first, so the jump has someone to fly it
      alive = true;
      wreckNote.hidden = true;
    }
    if (i === 0) return restart(now);
    weapons = new Set(["blaster", ...UPGRADE_KINDS]);
    lastFired = {};
    level = i - 1;
    nextLevel(now);
  }

  /** Line the camera up for a climb from wherever the rocket is: the view
      as low as it goes with the rocket in it, the rocket inside the view
      (on touch, above the buttons), and the scroll paced to take about the
      level's `climb` in seconds, starting once takeoff (and any glide down
      the sky) is done. */
  function startClimb(now) {
    cam = clamp(y - floor(), 0, camFloor());
    y = clamp(y, cam + ceiling(), cam + floor());
    camStart = cam;
    scrollSpeed = clamp(cam / mode().climb, SCROLL_MIN, SCROLL_MAX);
    scrollAt = now + SCROLL_DELAY + (now - glideAt < GLIDE_TIME ? GLIDE_TIME : 0);
    shownDone = -1;
  }

  /** Back to the bottom of the sky, in the middle, nose up and still,
      the camera gliding down to meet the rocket. */
  function toLaunchPad(now) {
    x = clamp(pad.x, EDGE, viewW() - EDGE);
    y = pad.y + camFloor();
    vx = 0;
    vy = 0;
    heading = 0;
    launchFrom = ICON_SCALE / SCALE;
    launchT = 0;
    keys.clear();
    glideFrom = shown;
    glideAt = now;
  }

  /* ── Drawing ──────────────────────────────────────────────────────── */
  const easeOut = (t) => 1 - (1 - t) ** 3;
  const easeInOut = (t) => (t < 0.5 ? 4 * t ** 3 : 1 - (-2 * t + 2) ** 3 / 2);

  /** The rocket; a wingman is the same ship, smaller (`k`), in its own
      colour and lean, and never blinks with your shield. */
  function drawRocket(sx, sy, now, wing = null) {
    const s = SCALE * (wing ? WING_SCALE : 1) * (launchFrom + (1 - launchFrom) * easeOut(launchT));
    const tint = wing ? WING_COLOR : colors.accent;
    ctx.save();
    ctx.translate(sx, sy);
    ctx.rotate(((wing ? wing.heading : heading) * Math.PI) / 180);
    ctx.scale(s, s);
    ctx.translate(-14, -22);
    ctx.lineJoin = "round";
    ctx.lineCap = "round";
    // blinks while the shield is up
    if (!wing && launchT === 1 && now < shieldUntil && Math.floor(now / 90) % 2) ctx.globalAlpha = 0.3;

    ctx.fillStyle = ctx.strokeStyle = tint;
    ctx.lineWidth = 1;
    ctx.fill(SHAPES.fins);
    ctx.stroke(SHAPES.fins);

    ctx.fillStyle = colors.bg;
    ctx.shadowColor = tint;
    ctx.shadowBlur = glow(12);
    ctx.fill(SHAPES.hull);
    ctx.shadowBlur = 0;
    ctx.lineWidth = 1.6;
    ctx.stroke(SHAPES.hull);

    ctx.fillStyle = tint;
    ctx.fill(SHAPES.nose);
    ctx.beginPath();
    ctx.arc(PORTHOLE.cx, PORTHOLE.cy, PORTHOLE.r, 0, Math.PI * 2);
    const alpha = ctx.globalAlpha;
    ctx.globalAlpha = alpha * 0.25;
    ctx.fill();
    ctx.globalAlpha = alpha;
    ctx.lineWidth = 1.2;
    ctx.stroke();

    // landing gear folds up during takeoff
    if (launchT < 1) {
      ctx.save();
      ctx.globalAlpha = 1 - launchT;
      ctx.translate(14, 30 - 5 * launchT);
      ctx.scale(1, 1 - 0.85 * launchT);
      ctx.translate(-14, -30);
      ctx.lineWidth = 1.4;
      ctx.stroke(SHAPES.gear);
      ctx.restore();
    }

    ctx.fillStyle = colors.muted;
    ctx.fill(SHAPES.nozzle);

    if (thrusting) {
      ctx.translate(14, 38);
      ctx.scale(1, 0.7 + Math.random() * 0.6); // flicker
      ctx.translate(-14, -38);
      ctx.fillStyle = FLAME;
      ctx.fill(SHAPES.flame);
      ctx.fillStyle = FLAME_CORE;
      ctx.fill(SHAPES.flameCore);
    }
    ctx.restore();
  }

  function drawSaucer(e, spec, sx, sy, now) {
    const scale = spec.scale * (e.size || 1);
    ctx.save();
    ctx.translate(sx, sy + Math.sin(now / 260 + e.phase) * 2.5 * scale);
    ctx.rotate(Math.sin(now / 420 + e.phase) * (spec.huge ? 0.03 : 0.08)); // a lazy wobble
    ctx.scale(scale, scale);

    // the pilot, then the glass over him
    ctx.fillStyle = LITTLE_GREEN_MAN;
    ctx.beginPath();
    ctx.ellipse(0, -9.5, 3.6, 4, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#151514";
    for (const side of [-1, 1]) {
      ctx.beginPath();
      ctx.ellipse(side * 1.5, -10, 0.9, 1.5, side * 0.5, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.beginPath();
    ctx.ellipse(0, -4, 10, 11, 0, Math.PI, 0);
    ctx.fillStyle = "rgb(39 201 63 / 0.14)";
    ctx.fill();
    ctx.strokeStyle = spec.color;
    ctx.lineWidth = 1.3;
    ctx.stroke();

    // the saucer flashes when hit
    ctx.beginPath();
    ctx.ellipse(0, 0, 22, 7, 0, 0, Math.PI * 2);
    ctx.fillStyle = colors.surface;
    ctx.shadowColor = spec.color;
    ctx.shadowBlur = glow(10);
    ctx.fill();
    ctx.shadowBlur = 0;
    const struck = now - e.hitAt < 120;
    ctx.strokeStyle = struck ? FLAME : spec.color;
    ctx.lineWidth = struck ? 3 : 1.6;
    ctx.stroke();

    // running lights chase round the rim
    for (let i = -2; i <= 2; i++) {
      ctx.fillStyle = (Math.floor(now / 160) + i) % 2 ? FLAME : colors.muted;
      ctx.beginPath();
      ctx.arc(i * 8, 1, 1.6, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();

    if (!spec.huge) drawHull(e, spec, sx, sy);
  }

  /** The tough ones show how much fight is left: a bar over them, wider
      and thicker the bigger they are. */
  function drawHull(e, spec, sx, sy) {
    if (e.maxHp < 4 || e.hp >= e.maxHp) return;
    const w = clamp(e.r * 1.6, 36, 120);
    const t = spec.big ? 5 : 3;
    const barY = sy - e.r - 10 - t;
    ctx.save();
    ctx.globalAlpha = 0.35;
    ctx.fillStyle = colors.muted;
    ctx.fillRect(sx - w / 2, barY, w, t);
    ctx.globalAlpha = 1;
    ctx.fillStyle = spec.color;
    ctx.fillRect(sx - w / 2, barY, (w * e.hp) / e.maxHp, t);
    ctx.restore();
  }

  function drawInvader(e, spec, sx, sy, now) {
    ctx.save();
    ctx.translate(sx, sy);
    const scale = e.size * (spec.scale || 1);
    ctx.scale(scale, scale);
    if (spec.spin) ctx.rotate(now / 600 + e.phase);
    const fused = e.fuse && Math.floor(now / 70) % 2;
    ctx.fillStyle = now - e.hitAt < 120 || fused ? FLAME : spec.color;
    ctx.shadowColor = spec.color;
    // a pulser glows brighter as its shockwave builds
    ctx.shadowBlur = glow(e.charging ? 8 + 30 * ((now - e.charging) / WAVE_CHARGE) : 8);
    if (e.fuse) ctx.scale(1.25, 1.25);
    ctx.fill(SPRITES[spec.look][Math.floor(now / 380 + Math.abs(e.phase)) % 2]);
    ctx.restore();
    drawHull(e, spec, sx, sy);
  }

  /** A brute's arm and hammer. */
  function drawHammer(e, spec, top) {
    const head = hammerHead(e);
    ctx.save();
    ctx.strokeStyle = colors.muted;
    ctx.lineWidth = 3;
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(e.x, e.y - top);
    ctx.lineTo(head.x, head.y - top);
    ctx.stroke();
    ctx.translate(head.x, head.y - top);
    ctx.rotate(e.swing || 0);
    ctx.fillStyle = spec.color;
    ctx.shadowColor = spec.color;
    ctx.shadowBlur = glow(10);
    ctx.fillRect(-7, -12, 14, 24);
    ctx.fillStyle = colors.bg;
    ctx.fillRect(-2, -12, 4, 24);
    ctx.restore();
  }

  /** A grabber's tractor beam: a widening cone of light reaching for you. */
  function drawTractor(e, spec, top, now) {
    const dx = x - e.x;
    const dy = y - e.y;
    const d = Math.hypot(dx, dy) || 1;
    if (d > TRACTOR_REACH + 40) return;
    const nx = -dy / d;
    const ny = dx / d;
    ctx.save();
    ctx.globalAlpha = 0.18 + 0.08 * Math.sin(now / 60);
    ctx.fillStyle = spec.color;
    ctx.beginPath();
    ctx.moveTo(e.x + nx * 6, e.y - top + ny * 6);
    ctx.lineTo(e.x + dx + nx * 26, e.y + dy - top + ny * 26);
    ctx.lineTo(e.x + dx - nx * 26, e.y + dy - top - ny * 26);
    ctx.lineTo(e.x - nx * 6, e.y - top - ny * 6);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  function drawWave(w, top, now) {
    const p = (now - w.t0) / WAVE_TIME;
    ctx.save();
    ctx.globalAlpha = 1 - p;
    ctx.strokeStyle = w.color;
    ctx.shadowColor = w.color;
    ctx.shadowBlur = glow(16);
    ctx.lineWidth = 6 * (1 - p) + 2;
    ctx.beginPath();
    ctx.arc(w.x, w.y - top, WAVE_REACH * easeOut(p), 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }

  /** A boss's flails: a chain of links out to a spiked ball. */
  function drawFlails(b, top, now) {
    const hubY = b.y - 12 * b.k;
    for (const f of flails(b)) {
      ctx.save();
      ctx.fillStyle = colors.muted;
      for (let i = 1; i < 8; i++) {
        const t = i / 8;
        ctx.beginPath();
        ctx.arc(b.x + (f.x - b.x) * t, hubY + (f.y - hubY) * t - top, 2.2, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.translate(f.x, f.y - top);
      ctx.rotate(now / 200);
      const color = BOSS.colors[b.phase];
      ctx.fillStyle = color;
      ctx.shadowColor = color;
      ctx.shadowBlur = glow(14);
      ctx.beginPath();
      for (let i = 0; i < 16; i++) {
        const r = i % 2 ? FLAIL_R * 0.7 : FLAIL_R * 1.25;
        const a = (i / 16) * Math.PI * 2;
        ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
      }
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }
  }

  /** Lots of little round shots in one path, so the glow is drawn once. */
  /* A canvas shadow blurs everything it's drawn under, every frame, and
     with hundreds of shots in flight that blur was most of the frame. So
     each glowing dot is drawn once, glow and all, into a little sprite,
     and every shot of that colour is a stamp of it. */
  const DOT_GLOW = 9;
  const dotSprites = new Map();
  function dotSprite(color, r) {
    const scale = skyScale();
    const key = `${color}|${r}|${scale}`;
    let sprite = dotSprites.get(key);
    if (!sprite) {
      const half = Math.ceil(r + DOT_GLOW * 1.5);
      const canvas = document.createElement("canvas");
      canvas.width = canvas.height = Math.ceil(half * 2 * scale);
      const g = canvas.getContext("2d");
      g.scale(scale, scale);
      g.fillStyle = g.shadowColor = color;
      g.shadowBlur = DOT_GLOW * scale; // shadows ignore the transform
      g.beginPath();
      g.arc(half, half, r, 0, Math.PI * 2);
      g.fill();
      sprite = { canvas, half };
      dotSprites.set(key, sprite);
    }
    return sprite;
  }

  function drawDots(list, color, r, top) {
    if (!list.length) return;
    const { canvas, half } = dotSprite(color, r);
    const size = half * 2;
    for (const d of list) ctx.drawImage(canvas, d.x - half, d.y - top - half, size, size);
  }

  /** Your shots, each gun its own look. */
  function drawBullet(b, sx, sy, now) {
    const color = WEAPONS[b.kind].color || colors.accent;
    ctx.save();
    ctx.fillStyle = ctx.strokeStyle = ctx.shadowColor = color;
    ctx.shadowBlur = glow(10);
    switch (b.kind) {
      case "lance": {
        // a long streak along its path
        const speed = Math.hypot(b.vx, b.vy) || 1;
        ctx.lineWidth = 4;
        ctx.lineCap = "round";
        ctx.beginPath();
        ctx.moveTo(sx, sy);
        ctx.lineTo(sx - (b.vx / speed) * 46, sy - (b.vy / speed) * 46);
        ctx.stroke();
        ctx.strokeStyle = "#e3fafc";
        ctx.lineWidth = 1.5;
        ctx.stroke();
        break;
      }
      case "seeker": {
        ctx.translate(sx, sy);
        ctx.rotate(Math.atan2(b.vy, b.vx));
        ctx.beginPath();
        ctx.moveTo(8, 0);
        ctx.lineTo(-5, -3.5);
        ctx.lineTo(-5, 3.5);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = FLAME;
        ctx.beginPath();
        ctx.moveTo(-5, -2);
        ctx.lineTo(-9 - Math.random() * 6, 0);
        ctx.lineTo(-5, 2);
        ctx.fill();
        break;
      }
      case "plasma": {
        const s = 1 + Math.sin(now / 50) * 0.15;
        ctx.globalAlpha = 0.35;
        ctx.beginPath();
        ctx.arc(sx, sy, 13 * s, 0, Math.PI * 2);
        ctx.fill();
        ctx.globalAlpha = 1;
        ctx.beginPath();
        ctx.arc(sx, sy, 7 * s, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = "#f8f0fc";
        ctx.beginPath();
        ctx.arc(sx, sy, 3, 0, Math.PI * 2);
        ctx.fill();
        break;
      }
      default:
        ctx.beginPath();
        ctx.arc(sx, sy, b.kind === "scatter" ? 2.2 : 2.5, 0, Math.PI * 2);
        ctx.fill();
    }
    ctx.restore();
  }

  function drawDrones(top, now) {
    const color = WEAPONS.drones.color;
    for (const d of dronePositions()) {
      ctx.save();
      ctx.translate(d.x, d.y - top);
      ctx.rotate(now / 120);
      ctx.fillStyle = colors.bg;
      ctx.strokeStyle = ctx.shadowColor = color;
      ctx.shadowBlur = glow(12);
      ctx.lineWidth = 2;
      ctx.beginPath();
      for (let i = 0; i < 4; i++) {
        const a = (i / 4) * Math.PI * 2;
        ctx.lineTo(Math.cos(a) * DRONE_R, Math.sin(a) * DRONE_R);
      }
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.arc(0, 0, 2.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }

  /** Levels 2 and 3: a rainbow exhaust. */
  function drawTrail(top, now) {
    for (const t of trail) {
      const p = (now - t.t) / 450;
      ctx.globalAlpha = 0.5 * (1 - p);
      ctx.fillStyle = `hsl(${(t.t / 3) % 360} 90% 60%)`;
      ctx.beginPath();
      ctx.arc(t.x, t.y - top, 7 * (1 - p) + 2, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  function drawBoss(b, sx, sy, now) {
    const color = BOSS.colors[b.phase];
    if (b.overlord) drawTentacles(b, sx, sy, color, now);
    if (b.splits || b.rage || b.overlord) {
      // the mothership's energy shield (and the enraged piece's): a dashed
      // ring wheeling round it
      ctx.save();
      ctx.strokeStyle = b.rage ? FLAME_CORE : color;
      ctx.globalAlpha = 0.5 + 0.2 * Math.sin(now / 150);
      ctx.lineWidth = 2;
      ctx.setLineDash([14, 10]);
      ctx.lineDashOffset = -now / 20;
      ctx.beginPath();
      ctx.ellipse(sx, sy - 10 * b.k, (BOSS.rx + 34) * b.k, (BOSS.ry + 26) * b.k, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }
    // an angry glow that pulses faster as it weakens
    ctx.save();
    ctx.globalAlpha = 0.18 + 0.1 * Math.sin(now / (300 - b.phase * 80));
    ctx.fillStyle = color;
    ctx.shadowColor = color;
    ctx.shadowBlur = glow(40);
    ctx.beginPath();
    ctx.ellipse(sx, sy - 10 * b.k, (BOSS.rx + 14) * b.k, (BOSS.ry + 10) * b.k, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    drawSaucer(b, { ...BOSS, scale: BOSS.scale * b.k, color, huge: true }, sx, sy, now);

    // its health bar, always showing, with a name tag
    const w = Math.min(220 * b.k, viewW() * (b.lane[1] - b.lane[0]) - 24);
    const barY = sy - BOSS.ry * b.k - 30 - 14 * b.k;
    ctx.globalAlpha = 0.35;
    ctx.fillStyle = colors.muted;
    ctx.fillRect(sx - w / 2, barY, w, 6);
    ctx.globalAlpha = 1;
    ctx.fillStyle = color;
    ctx.fillRect(sx - w / 2, barY, (w * b.hp) / b.maxHp, 6);
    ctx.font = "600 11px ui-monospace, SFMono-Regular, Menlo, monospace";
    ctx.textAlign = "center";
    ctx.fillText(b.overlord ? HUD.overlord : b.splits ? HUD.mother : HUD.boss, sx, barY - 6);
  }

  /** The overlord: a fringe of tentacles hanging from its belly, writhing. */
  function drawTentacles(b, sx, sy, color, now) {
    const n = 8;
    const span = BOSS.rx * b.k * 1.4;
    ctx.save();
    ctx.strokeStyle = color;
    ctx.lineCap = "round";
    ctx.globalAlpha = 0.65; // just for show: they don't hurt
    for (let i = 0; i < n; i++) {
      const rootX = sx + (i / (n - 1) - 0.5) * span;
      const rootY = sy + 5 * BOSS.scale * b.k; // from just inside the rim
      const len = (40 + 18 * Math.sin(i * 1.7)) * b.k;
      const sway = Math.sin(now / 420 + i * 0.9) * 12 * b.k;
      ctx.lineWidth = 3.2 * b.k;
      ctx.beginPath();
      ctx.moveTo(rootX, rootY);
      ctx.quadraticCurveTo(rootX - sway, rootY + len * 0.55, rootX + sway, rootY + len);
      ctx.stroke();
    }
    ctx.restore();
  }

  /** A gun upgrade: a glowing chip with three little bullets on it. */
  /** A weapon upgrade: a glowing chip in the weapon's colour, with a
      little picture of what it fires. */
  function drawUpgrade(u, sx, sy, now) {
    const color = WEAPONS[u.weapon].color;
    const pulse = 0.5 + 0.5 * Math.sin(now / 260 + u.phase);
    ctx.save();
    ctx.translate(sx, sy);
    ctx.rotate(Math.sin(now / 900 + u.phase) * 0.3);
    ctx.globalAlpha = 0.75 + 0.25 * pulse;
    ctx.fillStyle = colors.bg;
    ctx.strokeStyle = ctx.shadowColor = color;
    ctx.shadowBlur = glow(10 + 12 * pulse);
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2 + Math.PI / 6;
      ctx.lineTo(Math.cos(a) * 15, Math.sin(a) * 15);
    }
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.shadowBlur = 0;
    ctx.fillStyle = color;
    ctx.lineWidth = 2;
    ctx.lineCap = "round";
    ctx.beginPath();
    switch (u.weapon) {
      case "scatter": // three shots fanning out
        for (const a of [-0.5, 0, 0.5]) {
          ctx.moveTo(0, 6);
          ctx.lineTo(Math.sin(a) * 11, 6 - Math.cos(a) * 11);
        }
        ctx.stroke();
        break;
      case "seeker": // a missile curving round
        ctx.arc(0, 4, 7, Math.PI, Math.PI * 1.9);
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(7, -4);
        ctx.lineTo(1, -6);
        ctx.lineTo(5, 1);
        ctx.fill();
        break;
      case "lance": // one long beam
        ctx.lineWidth = 3;
        ctx.moveTo(0, 8);
        ctx.lineTo(0, -9);
        ctx.stroke();
        break;
      case "plasma": // an orb
        ctx.arc(0, 0, 6, 0, Math.PI * 2);
        ctx.fill();
        break;
      case "drones": // two satellites round a dot
        ctx.arc(0, 0, 2, 0, Math.PI * 2);
        ctx.fill();
        ctx.beginPath();
        ctx.arc(0, 0, 8, 0, Math.PI * 2);
        ctx.lineWidth = 1;
        ctx.stroke();
        for (const a of [now / 300, now / 300 + Math.PI]) {
          ctx.beginPath();
          ctx.arc(Math.cos(a) * 8, Math.sin(a) * 8, 2.6, 0, Math.PI * 2);
          ctx.fill();
        }
        break;
    }
    ctx.restore();
  }

  const labelTime = (l) => l.dur || (l.big ? 2600 : 1400);

  function drawLabel(l, sx, sy, now) {
    const p = (now - l.t0) / labelTime(l);
    ctx.save();
    // a big one (the boss warning) flashes before it fades
    ctx.globalAlpha = l.big && p < 0.6 ? (Math.floor(now / 160) % 2 ? 1 : 0.35) : 1 - p * p;
    ctx.font = `700 ${l.big ? Math.min(22, viewW() / 22) : l.small ? 11 : 13}px ui-monospace, SFMono-Regular, Menlo, monospace`;
    ctx.textAlign = "center";
    ctx.fillStyle = l.color || LITTLE_GREEN_MAN;
    ctx.shadowColor = colors.bg;
    ctx.shadowBlur = glow(6);
    ctx.fillText(l.text, sx, sy - 24 - p * 40);
    ctx.restore();
  }

  /** A heart: two lobes and a point. */
  const HEART_SHAPE = new Path2D("M0 8 C-14 -1 -7 -12 0 -4.5 C7 -12 14 -1 0 8 Z");

  function drawHeart(r, sx, sy, now) {
    // blinks out over its last two seconds
    if (r.until - now < 2000 && Math.floor(now / 120) % 2) return;
    const s = 1 + Math.max(0, Math.sin(now / 160 + r.phase)) ** 4 * 0.25; // a heartbeat
    ctx.save();
    ctx.translate(sx, sy);
    ctx.rotate(Math.sin(now / 500 + r.phase) * 0.15);
    ctx.scale(s, s);
    ctx.fillStyle = HEART;
    ctx.shadowColor = HEART;
    ctx.shadowBlur = glow(14);
    ctx.fill(HEART_SHAPE);
    ctx.shadowBlur = 0;
    ctx.strokeStyle = colors.bg;
    ctx.lineWidth = 1.2;
    ctx.stroke(HEART_SHAPE);
    // a glint on the left lobe
    ctx.fillStyle = "rgb(255 255 255 / 0.7)";
    ctx.beginPath();
    ctx.ellipse(-4.5, -3.5, 1.8, 1.1, -0.6, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  function drawShot(s, sx, sy, now) {
    if (s.type === "missile") {
      ctx.save();
      ctx.translate(sx, sy);
      ctx.rotate(Math.atan2(s.vy, s.vx));
      ctx.fillStyle = FLAME;
      ctx.beginPath(); // exhaust
      ctx.moveTo(-5, -2);
      ctx.lineTo(-9 - Math.random() * 6, 0);
      ctx.lineTo(-5, 2);
      ctx.fill();
      ctx.fillStyle = HOSTILE;
      ctx.shadowColor = HOSTILE;
      ctx.shadowBlur = glow(10);
      ctx.beginPath();
      ctx.moveTo(8, 0);
      ctx.lineTo(-5, -4);
      ctx.lineTo(-5, 4);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    } else if (s.type === "mine") {
      // fades in while arming, then blinks
      const armed = s.life < MINE_LIFE - MINE_ARM;
      ctx.save();
      ctx.translate(sx, sy);
      ctx.rotate(now / 700 + s.phase);
      ctx.globalAlpha = armed ? 1 : 0.4;
      ctx.strokeStyle = HOSTILE;
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.arc(0, 0, 6, 0, Math.PI * 2);
      for (let i = 0; i < 4; i++) {
        const a = (i * Math.PI) / 2;
        ctx.moveTo(Math.cos(a) * 6, Math.sin(a) * 6);
        ctx.lineTo(Math.cos(a) * 10, Math.sin(a) * 10);
      }
      ctx.stroke();
      ctx.fillStyle = armed && Math.floor(now / 250 + s.phase) % 2 ? HOSTILE : colors.surface;
      ctx.beginPath();
      ctx.arc(0, 0, 3, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    } else {
      ctx.fillStyle = ctx.shadowColor = s.type === "wave" ? WAVY : HOSTILE;
      ctx.shadowBlur = glow(10);
      ctx.beginPath();
      ctx.arc(sx, sy, 3.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.shadowBlur = 0;
    }
  }

  /** A beam, broken where it stutters: the warning line already shows
      the gaps, and once it fires their edges spit and flicker. */
  function drawBeam(b, top, now) {
    const ox = b.owner.x;
    const oy = b.owner.y + b.dy - top;
    const cos = Math.cos(b.angle);
    const sin = Math.sin(b.angle);
    const age = now - b.t0;
    const firing = age >= b.charge;
    const segs = beamSegments(b);
    const path = () => {
      ctx.beginPath();
      for (const [from, to] of segs) {
        ctx.moveTo(ox + cos * from, oy + sin * from);
        ctx.lineTo(ox + cos * to, oy + sin * to);
      }
    };
    ctx.save();
    ctx.lineCap = "butt"; // so the gaps look exactly as wide as they are
    ctx.strokeStyle = HOSTILE;
    if (!firing) {
      // the warning: a thin flickering line that firms up
      ctx.globalAlpha = 0.25 + 0.45 * (age / b.charge) * (Math.floor(now / 70) % 2 ? 1 : 0.6);
      ctx.lineWidth = 1;
      ctx.setLineDash([8, 6]);
    } else {
      ctx.shadowColor = HOSTILE;
      ctx.shadowBlur = glow(18);
      ctx.lineWidth = b.width * (0.85 + Math.random() * 0.3);
    }
    path();
    ctx.stroke();
    if (firing) {
      // a hot core
      ctx.shadowBlur = 0;
      ctx.strokeStyle = "#fff4e6";
      ctx.lineWidth = b.width * 0.35;
      ctx.stroke();
    }
    // the stutter: the ends either side of each gap sputter
    ctx.setLineDash([]);
    ctx.fillStyle = firing ? "#fff4e6" : HOSTILE;
    const flick = Math.floor(now / 60) % 2;
    for (let i = 1; i < segs.length; i++) {
      for (const at of [segs[i - 1][1], segs[i][0]]) {
        const r = firing ? b.width * (flick ? 0.75 : 0.5) : 2;
        ctx.globalAlpha = firing ? 0.9 : 0.5;
        ctx.beginPath();
        ctx.arc(ox + cos * at, oy + sin * at, r, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.restore();
  }

  function draw(now) {
    const w = viewW();
    const h = viewH();
    const top = shown;
    const inView = (o, r) => o.y - top > -r && o.y - top < h + r;
    ctx.clearRect(0, 0, w, h);
    drawBackdrop(w, h, now);
    ctx.save();
    if (shake > 0.3) ctx.translate((Math.random() - 0.5) * shake, (Math.random() - 0.5) * shake);
    if (world) drawWorld(top, now);
    if (hole) drawHole(top, now);

    // meteors trail fire: the meteor storm's rocks, and any hurled or showering one
    const meteors = mode().rockSpeed > 1;
    const hot = (a) => meteors || a.thrown;
    {
      ctx.save();
      ctx.lineCap = "round";
      for (const a of rocks) {
        if (!hot(a) || !inView(a, a.r + 80)) continue;
        const speed = Math.hypot(a.vx, a.vy) || 1;
        const tx = a.x - (a.vx / speed) * a.r * 3.2;
        const ty = a.y - top - (a.vy / speed) * a.r * 3.2;
        ctx.globalAlpha = 0.35 + 0.1 * Math.sin(now / 60 + a.r);
        ctx.strokeStyle = FLAME;
        ctx.lineWidth = a.r * 1.3;
        ctx.beginPath();
        ctx.moveTo(a.x, a.y - top);
        ctx.lineTo(tx, ty);
        ctx.stroke();
        ctx.globalAlpha = 0.6;
        ctx.strokeStyle = FLAME_CORE;
        ctx.lineWidth = a.r * 0.5;
        ctx.stroke();
      }
      ctx.restore();
    }

    ctx.fillStyle = colors.surface;
    ctx.lineWidth = 1.4;
    ctx.lineJoin = "round";
    for (const a of rocks) {
      if (!inView(a, a.r)) continue;
      ctx.strokeStyle = hot(a) ? FLAME : colors.muted;
      ctx.save();
      ctx.translate(a.x, a.y - top);
      ctx.rotate((a.angle * Math.PI) / 180);
      ctx.beginPath();
      for (let i = 0; i < a.outline.length; i += 2) ctx.lineTo(a.outline[i], a.outline[i + 1]);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }

    for (const u of upgrades) if (inView(u, 20)) drawUpgrade(u, u.x, u.y - top, now);
    for (const r of hearts) if (inView(r, 16)) drawHeart(r, r.x, r.y - top, now);
    for (const o of boosts) if (inView(o, 20)) drawBoost(o, o.x, o.y - top, now);
    for (const b of beams) drawBeam(b, top, now);
    for (const wv of waves) drawWave(wv, top, now);
    for (const e of enemies) {
      if (e.pullUntil) drawTractor(e, ENEMIES[e.kind], top, now);
    }
    for (const b of bosses) {
      if (!inView(b, FLAIL_REACH * b.k + 40)) continue;
      drawFlails(b, top, now);
      drawBoss(b, b.x, b.y - top, now);
    }
    for (const e of enemies) {
      if (!inView(e, e.r + 80)) continue;
      const spec = ENEMIES[e.kind];
      if (spec.prox === "hammer") drawHammer(e, spec, top);
      if (spec.gold) {
        // a shimmering halo, so it can't be missed
        ctx.save();
        ctx.globalAlpha = 0.25 + 0.15 * Math.sin(now / 90);
        ctx.fillStyle = spec.color;
        ctx.beginPath();
        ctx.arc(e.x, e.y - top, e.r * 2.2, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
      if (spec.look === "saucer") drawSaucer(e, spec, e.x, e.y - top, now);
      else drawInvader(e, spec, e.x, e.y - top, now);
    }

    // the many plain shots go in one glowing pass per colour; the fancy
    // ones are drawn one by one
    const fancy = [];
    const blaster = [];
    const scatter = [];
    for (const b of bullets) {
      if (!inView(b, 50)) continue;
      if (b.kind === "blaster") blaster.push(b);
      else if (b.kind === "scatter") scatter.push(b);
      else fancy.push(b);
    }
    drawDots(blaster, colors.accent, 2.5, top);
    drawDots(scatter, WEAPONS.scatter.color, 2.2, top);
    for (const b of fancy) drawBullet(b, b.x, b.y - top, now);
    ctx.shadowBlur = 0;
    const bolts = [];
    const wavy = [];
    for (const s of shots) {
      if (!inView(s, 12)) continue;
      if (s.type === "bolt") bolts.push(s);
      else if (s.type === "wave") wavy.push(s);
      else drawShot(s, s.x, s.y - top, now);
    }
    drawDots(bolts, HOSTILE, 3.2, top);
    drawDots(wavy, WAVY, 3.2, top);

    ctx.lineWidth = 2;
    for (const b of booms) {
      const p = (now - b.t0) / (b.dur || BOOM_TIME);
      if (p < 0) continue; // a staggered blast that hasn't gone off yet
      ctx.strokeStyle = b.color || BOOM;
      ctx.globalAlpha = 1 - p;
      ctx.beginPath();
      ctx.arc(b.x, b.y - top, b.r * (0.2 + 0.95 * easeOut(p)), 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.globalAlpha = 1;
    drawSparks(top);

    if (trail.length) drawTrail(top, now);
    drawDrones(top, now);
    if (alive) {
      for (const wm of wingmen) drawRocket(wm.x, wm.y - top, now, wm);
      drawRocket(x, y - top, now);
    }
    for (const l of labels) drawLabel(l, l.x, l.y - top, now);
    ctx.restore();

    if (strikes.length) drawStrikes(h, now);
    if (lock) drawLock(now);

    // a bomb: the whole view flashes white
    const blast = 1 - (now - bombAt) / BOMB_FLASH;
    if (blast > 0) {
      ctx.globalAlpha = (CALM ? 0.2 : 0.6) * blast;
      ctx.fillStyle = "#fff";
      ctx.fillRect(0, 0, w, h);
      ctx.globalAlpha = 1;
    }

    // the edges of the view glow red after a hit
    const flash = 1 - (now - hurtAt) / FLASH_TIME;
    if (flash > 0) {
      ctx.globalAlpha = 0.45 * flash;
      ctx.strokeStyle = HOSTILE;
      ctx.lineWidth = 14;
      ctx.strokeRect(0, 0, w, h);
      ctx.globalAlpha = 1;
    }
  }

  /* ── Flight ───────────────────────────────────────────────────────── */
  function loop(now) {
    now -= pausedFor;
    if (!driving || pausedAt !== null) return;
    viewSize = null; // measured afresh, once, this frame
    const dt = Math.min(0.05, (now - lastT) / 1000);
    lastT = now;
    pace(dt);

    // out of hull: let the fireworks play, then a fresh rocket waits at home
    if (!alive && now - wreckedAt > WRECK_TIME) {
      dock();
      return;
    }

    const W = viewW();
    worldW = W;

    // the sky scrolls up on its own, easing in after takeoff, and stops
    // at the top for the boss; the rocket rides along with the view
    const before = cam;
    if (now >= scrollAt) {
      const ease = Math.min(1, (now - scrollAt) / 1000 / SCROLL_EASE);
      cam -= scrollSpeed * ease * dt;
    }
    cam = clamp(cam, 0, camFloor());
    ride = cam - before;
    y += ride;
    updateSky(dt);

    // the speed you're asking for: the arrow keys push the ship around the
    // view at a steady clip; a drag puts it where your finger says
    let wx = 0;
    let wy = 0;
    let grip = GRIP;
    if (alive && stick.id !== null) {
      const tx = clamp(stick.sx + stick.dx * TOUCH_GAIN, EDGE, W - EDGE);
      const ty = clamp(stick.sy + stick.dy * TOUCH_GAIN, ceiling(), floor());
      wx = (tx - x) * TOUCH_CHASE;
      wy = (ty - (y - cam)) * TOUCH_CHASE;
      const want = Math.hypot(wx, wy);
      if (want > TOUCH_SPEED) {
        wx *= TOUCH_SPEED / want;
        wy *= TOUCH_SPEED / want;
      }
      grip = TOUCH_GRIP;
    } else if (alive) {
      const ix = keys.has("ArrowRight") - keys.has("ArrowLeft");
      const iy = keys.has("ArrowDown") - keys.has("ArrowUp");
      const n = Math.hypot(ix, iy) || 1; // diagonals no faster
      wx = (ix / n) * SHIP_SPEED;
      wy = (iy / n) * SHIP_SPEED;
    }
    // no drift: the ship takes up that speed almost at once (a knock still
    // shoves it for a moment)
    const k = 1 - Math.exp(-grip * dt);
    vx += (wx - vx) * k;
    vy += (wy - vy) * k;
    x += vx * dt;
    y += vy * dt;
    // the view is the cockpit's whole world
    const left = EDGE;
    const right = W - EDGE;
    const high = cam + ceiling();
    const low = cam + floor();
    if (x < left || x > right) {
      x = clamp(x, left, right);
      vx = 0;
    }
    if (y < high || y > low) {
      y = clamp(y, high, low);
      vy = 0;
    }
    // a lean into sideways moves
    heading += (clamp(vx / SHIP_SPEED, -1, 1) * BANK - heading) * Math.min(1, dt * 12);
    thrusting = alive; // always burning: it's flying
    launchT = Math.min(1, launchT + dt / LAUNCH_TIME);

    updateWingmen(dt, W);
    mend(dt);
    if (alive) fire(now); // the guns fire on their own
    if ((level || overdrive(now)) && alive) trail.push({ x, y: y + 30, t: now });
    shake *= 0.88 ** (dt * 60);
    trail = trail.filter((t) => now - t.t < 450);
    updateField(dt, now, W);
    updateEnemies(dt, now, W);
    updateEvents(dt, now);
    updateHazards(dt, now, W);
    updateLock(now);
    setRumble(alive && Math.hypot(vx, vy) > 60);

    // the view follows the camera, gliding there after a reset
    const glide = (now - glideAt) / GLIDE_TIME;
    shown = glide < 1 ? glideFrom + (cam - glideFrom) * easeInOut(glide) : cam;
    showProgress();
    showScore(dt, now);
    draw(now);
    raf = requestAnimationFrame(loop);
  }

  function board(fromX, fromY, fromScale) {
    if (driving) return;
    driving = true;
    x = fromX;
    y = fromY;
    worldW = viewW();
    launchFrom = fromScale;
    launchT = 0;
    glideAt = -Infinity;
    keys.clear(); // no stale input from a previous flight
    lowRes = false;
    frameAvg = 1 / 60;

    viewSize = null;
    readColors();
    sizeSky();
    // the HUD as it'll stand in flight, measured before the climb is lined up
    hud.hidden = false;
    objective.hidden = false;
    alive = true;
    won = false;
    updateHud();
    measureHud();
    newRun(gameTime());
    sky.hidden = false;
    // keep space from re-pressing whatever was clicked to board
    if (document.activeElement instanceof HTMLElement) document.activeElement.blur();
    startAudio();
    startMusic();
    lastT = gameTime();
    raf = requestAnimationFrame(loop);
  }

  /** Stop flying: input, sound, the sky and everything in it. */
  function endFlight() {
    saveBest();
    clearTimeout(unlockTimer);
    driving = false;
    thrusting = false;
    keys.clear();
    stick.id = null;
    cancelAnimationFrame(raf);
    stopMusic();
    stopAudio();
    clearTimeout(missionTimer);
    // the field disperses when the pilot disembarks
    rocks = [];
    bullets = [];
    booms = [];
    enemies = [];
    shots = [];
    beams = [];
    hearts = [];
    bosses = [];
    upgrades = [];
    labels = [];
    waves = [];
    trail = [];
    wingmen = [];
    sparks = [];
    hole = null;
    shower = null;
    boosts = [];
    strikes = [];
    lock = null;
    sky.hidden = true;
    hud.hidden = true;
    objective.hidden = true;
    for (const c of cards) c.hidden = true;
  }

  /** Esc: the game's over. */
  function quit() {
    endFlight();
    heading = 0;
    onLanding("quit");
  }

  /** The ship was lost. */
  function dock() {
    endFlight();
    heading = 0;
    onLanding("wrecked");
  }

  /* ── Sound: a thruster rumble while you move, lasers, blasts ──────── */
  let audio = null;
  let rumble = null;
  let noise = null;
  let rumbling = false;

  function startAudio() {
    try {
      if (!audio) {
        const Ctx = window.AudioContext || window.webkitAudioContext;
        if (!Ctx) return;
        audio = new Ctx();
        // looped low-passed noise
        noise = audio.createBuffer(1, audio.sampleRate, audio.sampleRate);
        const data = noise.getChannelData(0);
        for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
        const src = audio.createBufferSource();
        src.buffer = noise;
        src.loop = true;
        const filter = audio.createBiquadFilter();
        filter.type = "lowpass";
        filter.frequency.value = 200;
        rumble = audio.createGain();
        rumble.gain.value = 0;
        src.connect(filter);
        filter.connect(rumble);
        rumble.connect(audio.destination);
        src.start();
      }
      audio.resume().catch(() => {});
    } catch {
      audio = null;
      rumble = null;
      noise = null;
    }
  }

  function setRumble(on) {
    if (!audio || !rumble || on === rumbling) return;
    rumbling = on;
    rumble.gain.setTargetAtTime(on ? 0.055 : 0, audio.currentTime, 0.06);
  }

  function stopAudio() {
    setRumble(false);
    audio?.suspend().catch(() => {});
  }

  // one oscillator sliding from one pitch to another
  function tone(type, from, to, dur, vol) {
    if (!audio || audio.state !== "running") return;
    try {
      const t = audio.currentTime;
      const osc = audio.createOscillator();
      const gain = audio.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(from, t);
      osc.frequency.exponentialRampToValueAtTime(to, t + dur * 0.9);
      gain.gain.setValueAtTime(vol, t);
      gain.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      osc.connect(gain);
      gain.connect(audio.destination);
      osc.start(t);
      osc.stop(t + dur + 0.01);
    } catch {
      /* silence is acceptable in space */
    }
  }

  // a burst of noise whose filter closes as it fades
  function crunch(dur, vol) {
    if (!audio || !noise || audio.state !== "running") return;
    try {
      const t = audio.currentTime;
      const src = audio.createBufferSource();
      const filter = audio.createBiquadFilter();
      const gain = audio.createGain();
      src.buffer = noise;
      filter.type = "lowpass";
      filter.frequency.setValueAtTime(2400, t);
      filter.frequency.exponentialRampToValueAtTime(90, t + dur);
      gain.gain.setValueAtTime(vol, t);
      gain.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      src.connect(filter);
      filter.connect(gain);
      gain.connect(audio.destination);
      src.start(t);
      src.stop(t + dur);
    } catch {
      /* silence is acceptable in space */
    }
  }

  // a quick falling chirp, held back to a few a second now the guns fire
  // on their own
  let lastPew = 0;
  function pew() {
    const now = gameTime();
    if (now - lastPew < 140) return;
    lastPew = now;
    tone("sawtooth", 760, 120, 0.12, 0.03);
  }
  /* Each sound plays at most every `ms`: a packed level can trigger
     dozens a second, and that many voices bog the audio (and the page)
     down without sounding any better. */
  function limited(ms, play) {
    let last = 0;
    return () => {
      const now = gameTime();
      if (now - last < ms) return;
      last = now;
      play();
    };
  }
  const zap = limited(70, () => tone("square", 300, 900, 0.12, 0.02)); // enemy fire rises
  const tink = limited(60, () => tone("triangle", 1400, 900, 0.06, 0.04)); // armour holds
  const chime = limited(80, () => tone("sine", 660, 1320, 0.2, 0.06)); // hull patched
  const hum = limited(150, () => tone("sawtooth", 90, 180, 0.5, 0.03)); // a laser charging
  const whoosh = limited(120, () => tone("sawtooth", 300, 1200, 0.18, 0.02)); // seekers away
  const zing = limited(120, () => tone("sine", 2400, 600, 0.12, 0.04)); // the lance
  const whump = limited(150, () => tone("triangle", 180, 70, 0.25, 0.08)); // a plasma orb
  const thump = limited(120, () => tone("sine", 120, 40, 0.3, 0.12)); // a shockwave
  const thud = limited(120, () => crunch(0.18, 0.12)); // a hammer blow
  const beep = limited(150, () => tone("square", 1200, 1250, 0.35, 0.03)); // a kamikaze's fuse
  function growl() {
    // the boss gets angrier
    tone("sawtooth", 140, 45, 0.7, 0.08);
    crunch(0.6, 0.12);
  }
  const powerUp = () => {
    tone("square", 440, 880, 0.12, 0.04);
    setTimeout(() => tone("square", 660, 1320, 0.16, 0.04), 90);
  };
  function fanfare() {
    // a rising major arpeggio
    [523, 659, 784, 1047].forEach((f, i) => setTimeout(() => tone("triangle", f, f * 1.01, 0.32, 0.07), i * 140));
  }
  const kaboom = limited(90, () => crunch(0.45, 0.12));
  function ouch() {
    tone("triangle", 240, 60, 0.28, 0.14);
    crunch(0.2, 0.06);
  }

  /* ── Music: arcade chip music, the same on every level ──────────────
     Every level plays "Swarm", a driving A minor tune at 160 in the
     Namco wavetable style (the Galaxian and Galaga family): 4-bit,
     32-step wavetable voices for the lead (with its "echo", the lead
     again a dotted eighth late and quieter, the trick chip composers
     used for an echo the hardware didn't have), a bouncing bass and a
     rippling arpeggio, over NES noise-channel drums played four on the
     floor: a kick on every beat, an open hat on every off-beat. While a
     boss is on screen its theme takes over, a little faster. Notes open
     with a few ms of attack (no clicks), and it all goes through a
     low-pass the way a cabinet's amp softened the chips. M mutes it,
     and that sticks. */
  const NOTE = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
  /** "C#5" → 73. */
  function midi(name) {
    const [, letter, accidental, octave] = /^([A-G])([#b]?)(\d)$/.exec(name);
    return 12 * (Number(octave) + 1) + NOTE[letter] + (accidental === "#" ? 1 : accidental === "b" ? -1 : 0);
  }
  const notes = (text) => text.trim().split(/\s+/).map(midi);
  /** A melody, a token per sixteenth: a note name plays, "=" holds it, "-" rests. */
  function tune(text) {
    const steps = [];
    let held = null;
    for (const token of text.trim().split(/\s+/)) {
      if (token === "=" && held) {
        held.len += 1;
        steps.push(null);
      } else if (token === "=" || token === "-") {
        held = null;
        steps.push(null);
      } else {
        held = { n: midi(token), len: 1 };
        steps.push(held);
      }
    }
    return steps;
  }
  const blips = (list) => list.map((n) => (n == null ? null : { n, len: 1 }));

  const TRACKS = {
    // A minor, i–VI–III–VII, landing on E major for the turnaround
    swarm: {
      roots: notes("A2 F2 C3 G2 A2 F2 G2 E2"),
      chords: ["A3 C4 E4", "F3 A3 C4", "G3 C4 E4", "G3 B3 D4", "A3 C4 E4", "F3 A3 C4", "G3 B3 D4 F4", "E3 G#3 B3"].map(
        notes,
      ),
      bass: [0, null, 12, null, 0, null, 12, null, 0, null, 12, null, 0, null, 12, null],
      lead: tune(`
        A5 = C6 = E6 = C6 = A5 = E5 = A5 = B5 =
        C6 = A5 = F5 = A5 = C6 = = - A5 = F5 =
        G5 = E5 = C5 = E5 = G5 = C6 = E6 = D6 =
        D6 = = - B5 = G5 = D6 = = - B5 = = -
        A5 = C6 = E6 = = - E6 = D6 = C6 = B5 =
        A5 = = - F5 = A5 = C6 = = - F6 = E6 =
        D6 = = - B5 = D6 = G6 = = - F6 = D6 =
        E6 = = - B5 = G#5 = E5 = G#5 = B5 = D6 =`),
      kick: "x.....x...x.....",
      snare: "....x.......x...",
      hat: ".x.x.x.x.x.x.x.x",
    },
    // the boss: i–VI–i–V in E minor, arpeggios racing
    boss: {
      roots: notes("E2 C2 E2 B1"),
      chords: [notes("E3 G3 B3 E4"), notes("C3 E3 G3 C4"), notes("E3 G3 B3 E4"), notes("B2 D#3 F#3 B3")],
      bass: [0, null, 12, 0, null, 12, 0, null, 12, 0, null, 12, 0, 12, 0, 12],
      lead: blips([
        64, 67, 71, 76, 64, 67, 71, 76, 64, 67, 71, 76, 75, 76, 75, 71, 64, 67, 72, 76, 64, 67, 72, 76, 64, 67, 72, 76,
        74, 76, 74, 72, 64, 67, 71, 76, 79, 76, 71, 67, 64, 67, 71, 76, 79, 83, 79, 76, 63, 66, 71, 75, 63, 66, 71, 75,
        75, 78, 75, 71, 66, 63, 66, 71,
      ]),
      kick: "x...x...x...x.x.",
      snare: "....x.......x...",
      hat: "x.x.x.x.x.x.x.x.",
    },
  };
  /* The band, on every level. `chip` is the sound chip it's modelled on
     (for the reader; the voices are what count). `bpm` its tempo
     (`bossBpm` for the boss), `swing` how far the off-beat sixteenths
     lag (0 is straight), `kit` its drums (and `drums` its own patterns,
     in place of the song's). `lead` is the lead's voice, with `vib` (a
     little vibrato on held notes), `slide` (semitones it slides up into
     a long note) and `echo` (how many sixteenths late its echo plays,
     quieter, on another channel; 0 for none). `harmony` is a voice
     doubling it an octave below and `double` one an octave above.
     `bassVoice` and `bassStyle` ("song": the song's line, "bounce":
     octaves on every eighth, "chug": muted eighths, "drone": one long
     note a bar), `arp` a voice rippling the chord a note a step
     underneath, `pad` a held chord each bar (or `stabs`, chords on those
     steps), and `fills` how many loops between snare rolls. */
  const BAND = {
    chip: "Namco WSG",
    song: "swarm",
    boss: "boss",
    bpm: 160,
    bossBpm: 164,
    swing: 0,
    kit: "nes",
    // four on the floor: a kick on every beat, the snare on two and four, open hats on the off-beats
    drums: { kick: "x...x...x...x...", snare: "....x.......x...", hat: "..x...x...x...x." },
    lead: "wsg",
    vib: 0.3,
    slide: 0,
    echo: 3,
    harmony: null,
    double: null,
    bassVoice: "wsgBass",
    bassStyle: "bounce",
    arp: "wsg",
    pad: null,
    stabs: null,
    fills: 2,
  };
  /* The wavetable voices, 32 steps a cycle like the real chips: the NES
     triangle's 4-bit staircase, a Namco-style 4-bit organ tone (and a
     rounder one for its bass), and a bright Konami SCC-style 8-bit one. */
  const TABLES = {
    tri4: [15, 14, 13, 12, 11, 10, 9, 8, 7, 6, 5, 4, 3, 2, 1, 0, 0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15],
    wsg: [8, 11, 13, 14, 15, 15, 14, 13, 11, 10, 9, 9, 10, 11, 12, 12, 11, 9, 7, 5, 4, 3, 3, 4, 5, 6, 6, 5, 4, 2, 1, 0],
    wsgBass: [
      8, 10, 12, 13, 14, 15, 15, 15, 14, 13, 12, 10, 9, 8, 8, 8, 8, 7, 6, 5, 3, 2, 1, 0, 0, 0, 1, 2, 3, 5, 6, 7,
    ],
    scc: Array.from({ length: 32 }, (_, i) =>
      Math.round(127 * (0.65 * (1 - i / 16) + 0.35 * Math.sin((i / 32) * Math.PI * 4))),
    ),
  };
  /* The FM voices: two operators, a modulator wobbling the carrier's
     pitch. `ratio` is the modulator's frequency against the note's, and
     `index` how hard it modulates [at the start, where it settles, s to
     get there]: a bright attack mellowing out is what gives FM bass its
     slap and its keys their bell. */
  const FM = {
    fmBass: { ratio: 1, index: [3.5, 0.6, 0.15] }, // the slap bass of every FM shmup
    fmLead: { ratio: 1, index: [2.6, 1.5, 0.4] }, // a gritty, guitar-ish lead
    fmKeys: { ratio: 1, index: [2.2, 0.3, 0.35] }, // an electric piano
    fmFlute: { ratio: 1, index: [0.8, 0.35, 0.2] },
    fmBrass: { ratio: 1, index: [0.6, 2.2, 0.12] }, // brass: it brightens as it blows
    fmBell: { ratio: 3.5, index: [3, 0.1, 0.6] },
    fmTheremin: { ratio: 2, index: [0.3, 0.3, 0.1] },
  };
  // the voices against each other, so none drowns out the rest
  const VOICE_GAIN = {
    pulse12: 0.9,
    pulse25: 1,
    pulse50: 0.85,
    tri4: 1.5,
    triangle: 1.6,
    sine: 1.7,
    wsg: 1.1,
    wsgBass: 1.3,
    scc: 0.75,
    fmBass: 1.2,
    fmLead: 0.9,
    fmKeys: 1.1,
    fmFlute: 1.4,
    fmBrass: 1,
    fmBell: 0.9,
    fmTheremin: 1.5,
  };
  /* The drum kits: each kick's pitch sweep, length and punch; each
     snare's (or tom's) noise colour, length and level; the hats; and
     whether every fourth bar opens on a crash cymbal or a gong. The
     "nes" kit plays the NES noise channel's way instead: raw LFSR noise,
     long mode for the snare and the short, metallic mode for the hats,
     over a triangle kick. Kept under the tune: the drums back it, they
     don't bury it. */
  const KITS = {
    nes: { kick: [180, 45, 0.16, 0.85], snare: [0.6, 0.12, 0.22], hat: [2.5, 0.03, 0.05], lfsr: true },
    brush: { kick: [110, 45, 0.12, 0.35], snare: [3200, 0.18, 0.12], hat: [6000, 0.07, 0.045] },
    heavy: { kick: [130, 40, 0.18, 0.65], snare: [1500, 0.2, 0.36], hat: [7000, 0.035, 0.06], crash: true },
    toms: { kick: [100, 40, 0.18, 0.55], toms: true, hat: [9000, 0.02, 0.05] },
    doom: { kick: [80, 30, 0.4, 0.7], snare: [1100, 0.3, 0.32], hat: [6000, 0.05, 0.04], gong: true },
    epic: { kick: [140, 40, 0.16, 0.6], snare: [2000, 0.18, 0.34], hat: [8000, 0.03, 0.06], crash: true },
  };
  const MUSIC_VOLUME = 0.11;
  const MUSIC_TONE = 6000; // Hz: the cabinet's low-pass, taking the fizz off the chips
  const ECHO_VOL = 0.32; // the lead's echo against the lead
  const LOOKAHEAD = 0.12; // s of music scheduled ahead
  let musicOn = true;
  try {
    musicOn = localStorage.getItem("rocket-music") !== "off";
  } catch {
    /* no storage: music on */
  }
  let musicBus = null;
  let musicTimer = 0;
  let musicStep = 0;
  let musicAt = 0; // audio-clock time of the next step (before any swing)
  let chipWaves = null; // the chips' own waveforms, built once
  let lfsr = null; // the NES noise channel's two modes, as sample buffers

  const hz = (midi) => 440 * 2 ** ((midi - 69) / 12);

  /** A periodic wave from its harmonics' sine and cosine parts. */
  function periodic(real, imag) {
    return audio.createPeriodicWave(real, imag);
  }

  /** A pulse wave of the given duty, built from its harmonics. */
  function pulseWave(duty) {
    const n = 48;
    const real = new Float32Array(n);
    const imag = new Float32Array(n);
    for (let k = 1; k < n; k++) real[k] = (2 / (k * Math.PI)) * Math.sin(k * Math.PI * duty);
    return periodic(real, imag);
  }

  /** A wavetable chip's 32-step cycle as a periodic wave (its harmonics, by DFT). */
  function tableWave(table) {
    const n = table.length;
    const mean = table.reduce((a, b) => a + b, 0) / n;
    const real = new Float32Array(n / 2);
    const imag = new Float32Array(n / 2);
    for (let k = 1; k < n / 2; k++) {
      for (let j = 0; j < n; j++) {
        const a = (2 * Math.PI * k * j) / n;
        real[k] += ((table[j] - mean) * Math.cos(a) * 2) / n;
        imag[k] += ((table[j] - mean) * Math.sin(a) * 2) / n;
      }
    }
    return periodic(real, imag);
  }

  /** The NES noise channel: a 15-bit shift register, tapped at bit 1
      (long mode, a hiss) or bit 6 (short mode, a 93-step metallic buzz),
      each step held `hold` samples. */
  function lfsrBuffer(tap, hold) {
    const buf = audio.createBuffer(1, audio.sampleRate, audio.sampleRate);
    const data = buf.getChannelData(0);
    let reg = 1;
    for (let i = 0; i < data.length; i++) {
      if (i % hold === 0) {
        const bit = (reg ^ (reg >> tap)) & 1;
        reg = (reg >> 1) | (bit << 14);
      }
      data[i] = reg & 1 ? 1 : -1;
    }
    return buf;
  }

  /** A voice's oscillator for `note`: a chip waveform, or for an FM voice
      a carrier with its modulator already wired in. Returns the carrier
      (for vibrato and its output) and everything to start and stop. */
  function voiceSource(wave, note, t, dur, bend) {
    const f = hz(note);
    const car = audio.createOscillator();
    const patch = FM[wave];
    if (patch) car.type = "sine";
    else if (chipWaves?.[wave]) car.setPeriodicWave(chipWaves[wave]);
    else
      car.type =
        { tri4: "triangle", wsg: "triangle", wsgBass: "triangle", scc: "sawtooth" }[wave] ??
        (wave.startsWith("pulse") ? "square" : wave);
    car.frequency.setValueAtTime(hz(note - bend), t);
    if (bend) car.frequency.exponentialRampToValueAtTime(f, t + Math.min(0.05 * bend, dur / 3));
    const oscs = [car];
    if (patch) {
      const mod = audio.createOscillator();
      const depth = audio.createGain();
      const fm = f * patch.ratio;
      const [from, to, fall] = patch.index;
      mod.frequency.value = fm;
      depth.gain.setValueAtTime(from * fm, t);
      depth.gain.linearRampToValueAtTime(to * fm, t + Math.min(fall, dur));
      mod.connect(depth);
      depth.connect(car.frequency);
      oscs.push(mod);
    }
    return { car, oscs };
  }

  /** One note: a quick attack (no clicks), held, then a fade. `bend`
      slides up into it (in semitones) and `vib` wobbles it a little once
      it's sounded a moment. */
  function chip(wave, note, t, dur, vol, bend = 0, vib = 0) {
    const { car, oscs } = voiceSource(wave, note, t, dur, bend);
    const gain = audio.createGain();
    if (vib && dur > 0.25) {
      // vibrato that comes in a beat after the note starts, the way a singer's does
      const lfo = audio.createOscillator();
      const depth = audio.createGain();
      lfo.frequency.value = 5.5;
      depth.gain.setValueAtTime(0, t);
      depth.gain.setValueAtTime(0, t + 0.12);
      depth.gain.linearRampToValueAtTime(hz(note) * 0.006 * vib, t + Math.min(0.3, dur * 0.6));
      lfo.connect(depth);
      depth.connect(car.frequency);
      oscs.push(lfo);
    }
    const attack = Math.min(0.006, dur / 4);
    gain.gain.setValueAtTime(0.0001, t);
    gain.gain.linearRampToValueAtTime(vol, t + attack);
    gain.gain.setValueAtTime(vol, t + Math.max(attack, dur * 0.55));
    gain.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    car.connect(gain);
    gain.connect(musicBus);
    for (const o of oscs) {
      o.start(t);
      o.stop(t + dur + 0.02);
    }
  }

  /** A held chord note that swells in and fades out: pads and choirs. */
  function swell(wave, note, t, dur, vol, detune = 0) {
    const osc = audio.createOscillator();
    const gain = audio.createGain();
    if (chipWaves?.[wave]) osc.setPeriodicWave(chipWaves[wave]);
    else osc.type = wave;
    osc.frequency.value = hz(note);
    osc.detune.value = detune;
    gain.gain.setValueAtTime(0.0001, t);
    gain.gain.linearRampToValueAtTime(vol, t + dur * 0.25);
    gain.gain.setValueAtTime(vol, t + dur * 0.7);
    gain.gain.linearRampToValueAtTime(0.0001, t + dur);
    osc.connect(gain);
    gain.connect(musicBus);
    osc.start(t);
    osc.stop(t + dur + 0.02);
  }

  /** A burst of noise: filtered for snares, hats and cymbals, or raw
      shift-register noise played at `rate` for the NES kit. */
  function hiss(type, freq, t, len, vol, buffer = noise, rate = 1) {
    const src = audio.createBufferSource();
    const gain = audio.createGain();
    src.buffer = buffer;
    src.playbackRate.value = rate;
    gain.gain.setValueAtTime(vol, t);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + len);
    if (type) {
      const filter = audio.createBiquadFilter();
      filter.type = type;
      filter.frequency.value = freq;
      src.connect(filter);
      filter.connect(gain);
    } else src.connect(gain);
    gain.connect(musicBus);
    src.start(t, Math.random() * 0.3);
    src.stop(t + len);
  }

  /** A pitched thump that drops: kicks, toms and a snare's body. */
  function drumTone(from, to, t, len, vol, wave = "sine") {
    const osc = audio.createOscillator();
    const gain = audio.createGain();
    if (chipWaves?.[wave]) osc.setPeriodicWave(chipWaves[wave]);
    else osc.type = wave === "tri4" ? "triangle" : wave;
    osc.frequency.setValueAtTime(from, t);
    osc.frequency.exponentialRampToValueAtTime(to, t + len * 0.8);
    gain.gain.setValueAtTime(vol, t);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + len);
    osc.connect(gain);
    gain.connect(musicBus);
    osc.start(t);
    osc.stop(t + len + 0.01);
  }

  /** One hit on the level's kit; `i` is the step in the bar (toms tune by it). */
  function drum(kind, t, kitName, i = 0) {
    const kit = KITS[kitName];
    const nes = kit.lfsr && lfsr;
    if (kind === "kick") {
      const [from, to, len, vol] = kit.kick;
      drumTone(from, to, t, len, vol, kit.lfsr ? "tri4" : "sine");
    } else if (kind === "snare") {
      if (kit.toms) drumTone([220, 185, 155, 130][i % 4], 80, t, 0.2, 0.35);
      else if (nes) {
        const [rate, len, vol] = kit.snare;
        hiss(null, 0, t, len, vol, lfsr.long, rate);
        drumTone(220, 140, t, 0.06, vol, "tri4");
      } else {
        const [freq, len, vol] = kit.snare;
        hiss("bandpass", freq, t, len, vol);
        drumTone(200, 150, t, 0.07, vol * 0.5, "triangle"); // the body under the rattle
      }
    } else if (kind === "hat") {
      const [freq, len, vol] = kit.hat;
      if (nes) hiss(null, 0, t, len, vol, lfsr.short, freq);
      else hiss("highpass", freq, t, len, vol);
    } else if (kind === "crash") {
      hiss("highpass", 5000, t, 0.8, 0.07);
    } else if (kind === "gong") {
      // two low tones a fifth apart and a wash of noise, ringing a long while
      for (const f of [98, 147]) drumTone(f, f * 0.98, t, 2.2, 0.08);
      hiss("lowpass", 600, t, 1.4, 0.06);
    }
  }

  /** Is the boss on screen? Then its theme plays. */
  function bossNear() {
    const top = cam;
    return !won && bosses.some((b) => b.y + BOSS.ry * b.k > top && b.y - BOSS.ry * b.k < top + viewH());
  }

  /** Everything that plays on one sixteenth-note step. */
  function playStep(track, how, boss, step, t, stepLen) {
    const bars = track.roots.length;
    const i = step % 16;
    const bar = Math.floor(step / 16) % bars;
    const loop = Math.floor(step / (16 * bars));
    const lastBar = bar === bars - 1;
    const root = track.roots[bar];
    const chord = track.chords[bar];
    const barLen = stepLen * 16;
    const leadVol = 0.22 * (VOICE_GAIN[how.lead] ?? 1);

    // the lead; a harmony an octave down, a double an octave up
    const lead = track.lead[step % track.lead.length];
    if (lead) {
      const dur = stepLen * (lead.len - 0.15);
      const slide = lead.len > 2 ? how.slide : 0; // only into the long notes
      chip(how.lead, lead.n, t, dur, leadVol, slide, how.vib);
      if (how.harmony) chip(how.harmony, lead.n - 12, t, dur, 0.1 * (VOICE_GAIN[how.harmony] ?? 1) * 0.6);
      if (how.double) chip(how.double, lead.n + 12, t, dur, 0.035);
    }
    // its echo: the same line, a few sixteenths late and quieter, on its own channel
    if (how.echo && step >= how.echo) {
      const back = track.lead[(step - how.echo) % track.lead.length];
      if (back) chip(how.lead, back.n, t, stepLen * (back.len - 0.15), leadVol * ECHO_VOL);
    }

    // the bass, played the level's way
    const bassVol = 0.2 * (VOICE_GAIN[how.bassVoice] ?? 1);
    if (how.bassStyle === "drone") {
      if (i === 0) chip(how.bassVoice, root, t, barLen * 0.95, bassVol * 0.8);
      if (i === 8 && boss) chip(how.bassVoice, root + 12, t, barLen * 0.45, bassVol * 0.5);
    } else if (how.bassStyle === "chug") {
      // palm-muted eighths, an octave up to close the bar
      if (i % 2 === 0) chip(how.bassVoice, root + (i === 14 ? 12 : 0), t, stepLen * 0.8, bassVol);
    } else if (how.bassStyle === "bounce") {
      if (i % 2 === 0) chip(how.bassVoice, root + (i % 4 ? 12 : 0), t, stepLen * 1.6, bassVol);
    } else {
      const bass = track.bass[i];
      if (bass != null) chip(how.bassVoice, root + bass, t, stepLen * (how.swing ? 3.6 : 1.8), bassVol);
    }

    // arpeggios: the bar's chord, a note a step, up and back down
    if (how.arp) {
      const run = [...chord, chord[1]]; // e.g. C E G E, C E G E…
      chip(how.arp, run[i % run.length] + 12, t, stepLen * 0.9, 0.05 * (VOICE_GAIN[how.arp] ?? 1));
    }
    // a held chord each bar: a pad, or a choir (two voices, a hair apart)
    if (how.pad && i === 0) {
      for (const n of chord) {
        swell(how.pad.voice, n, t, barLen, how.pad.vol);
        if (how.pad.choir) swell(how.pad.voice, n + 12, t, barLen, how.pad.vol * 0.5, 6);
      }
    }
    // chord stabs on the off-beats
    if (how.stabs?.at.includes(i)) {
      for (const n of chord)
        chip(how.stabs.voice, n, t, stepLen * 1.4, how.stabs.vol * (VOICE_GAIN[how.stabs.voice] ?? 1));
    }

    // drums: the level's own patterns on its song, the theme's on the boss;
    // a roll closes out the loop now and then, and the big kits crash in
    const pat = (!boss && how.drums) || track;
    const fill = lastBar && i >= 12 && loop % how.fills === how.fills - 1;
    if (pat.kick[i] === "x") drum("kick", t, how.kit);
    if (pat.snare[i] === "x" || fill) drum("snare", t, how.kit, i);
    if (pat.hat[i] === "x") drum("hat", t, how.kit);
    if (i === 0 && KITS[how.kit].crash && bar % 4 === 0) drum("crash", t, how.kit);
    if (i === 0 && KITS[how.kit].gong && bar % 4 === 0) drum("gong", t, how.kit);
  }

  let lastTrack = null;

  function scheduleMusic() {
    if (!audio || !musicBus || audio.state !== "running") return;
    // fell behind (a background tab, say): pick up from now
    if (musicAt < audio.currentTime) musicAt = audio.currentTime + 0.05;
    while (musicAt < audio.currentTime + LOOKAHEAD) {
      const how = BAND;
      const boss = bossNear();
      const track = TRACKS[boss ? how.boss : how.song];
      const stepLen = 60 / (boss ? how.bossBpm : how.bpm) / 4; // sixteenths
      if (track !== lastTrack) {
        // a new song starts from its first bar
        lastTrack = track;
        musicStep = 0;
      }
      // swing: the off-beat sixteenths lag a little (the song only, not the boss)
      const lag = !boss && how.swing && musicStep % 2 ? how.swing * stepLen : 0;
      try {
        playStep(track, how, boss, musicStep, musicAt + lag, stepLen);
      } catch {
        /* silence is acceptable in space */
      }
      musicStep += 1;
      musicAt += stepLen;
    }
  }

  function startMusic() {
    if (!audio || musicTimer) return;
    if (!musicBus) {
      // everything through one gain (the volume, and M) and the cabinet's low-pass
      musicBus = audio.createGain();
      const cabinet = audio.createBiquadFilter();
      cabinet.type = "lowpass";
      cabinet.frequency.value = MUSIC_TONE;
      cabinet.Q.value = 0.5;
      musicBus.connect(cabinet);
      cabinet.connect(audio.destination);
      try {
        chipWaves = {
          pulse12: pulseWave(0.125),
          pulse25: pulseWave(0.25),
          pulse50: pulseWave(0.5),
          ...Object.fromEntries(Object.entries(TABLES).map(([name, table]) => [name, tableWave(table)])),
        };
      } catch {
        chipWaves = null; // the browser's own waves will do
      }
      try {
        lfsr = { long: lfsrBuffer(1, 2), short: lfsrBuffer(6, 2) };
      } catch {
        lfsr = null; // filtered noise, then
      }
    }
    lastTrack = null;
    musicBus.gain.value = musicOn ? MUSIC_VOLUME : 0;
    musicStep = 0;
    musicAt = audio.currentTime + 0.1;
    musicTimer = setInterval(scheduleMusic, 25);
  }

  function stopMusic() {
    clearInterval(musicTimer);
    musicTimer = 0;
  }

  /** M: music on or off, remembered for next time. */
  function toggleMusic() {
    musicOn = !musicOn;
    try {
      localStorage.setItem("rocket-music", musicOn ? "on" : "off");
    } catch {
      /* not remembered, then */
    }
    if (audio && musicBus) musicBus.gain.setTargetAtTime(musicOn ? MUSIC_VOLUME : 0, audio.currentTime, 0.05);
  }

  /* ── Wiring ───────────────────────────────────────────────────────── */
  /** Where the ship takes off from, in the view. */
  let pad = { x: 0, y: 0 };

  /** Take off from `from`, the middle of the rocket on the page, or from
      the middle of the view, low down. */
  function fly(from) {
    if (driving) return;
    pad = from ?? { x: viewW() / 2, y: viewH() * 0.9 };
    cam = camFloor();
    shown = cam;
    onTakeoff();
    board(clamp(pad.x, EDGE, viewW() - EDGE), pad.y + cam, ICON_SCALE / SCALE);
  }

  /** Asks before the game starts, with a button to press: a browser plays
      sound only once the page has been clicked. */
  function ask() {
    const { label, title, body, play, cancel } = HUD.ask;
    const asked = el("h2", "rocket-ask-title", title);
    asked.id = "rocket-ask-title";
    const buttons = el("div", "rocket-mission-actions");
    const dialog = el("dialog", "rocket-ask", el("p", "rocket-mission-label", label), asked);
    dialog.append(el("p", "rocket-ask-body", body), buttons);
    dialog.setAttribute("aria-labelledby", asked.id);
    const button = (className, words, onClick) => {
      const it = el("button", `rocket-card-button ${className}`, words);
      it.type = "button";
      it.addEventListener("click", () => {
        dialog.close();
        onClick?.();
      });
      return it;
    };
    buttons.append(
      button("is-next", play, () => fly()),
      button("is-again", cancel),
    );
    dialog.addEventListener("close", () => dialog.remove());
    host.append(dialog);
    dialog.showModal();
  }

  // Stop both clocks while the tab is hidden. Preserve the current level.
  function updatePlayback() {
    const sleeping = document.hidden;
    if (sleeping && pausedAt === null) {
      pausedAt = performance.now();
      keys.clear();
      cancelAnimationFrame(raf);
      stopMusic();
    } else if (!sleeping && pausedAt !== null) {
      pausedFor += performance.now() - pausedAt;
      pausedAt = null;
      if (driving) {
        viewSize = null;
        sizeSky();
        measureHud();
        lastT = gameTime();
        raf = requestAnimationFrame(loop);
        startMusic();
      }
    }
    if (!audio || !driving) return;
    if (sleeping) audio.suspend().catch(() => {});
    else audio.resume().catch(() => {});
  }
  document.addEventListener("visibilitychange", updatePlayback);

  // Heard first, and in flight only here: the page under the game has keys of its own.
  const KEYS_FIRST = { capture: true };
  const onKeyDown = (e) => {
    if (!driving || pausedAt !== null) return;
    e.stopPropagation();
    if (e.key === "Escape") {
      e.preventDefault();
      // Esc ends the game; after a wreck the replacement is already waiting at home
      if (alive) quit();
      else dock();
    } else if (e.key === "Enter" && won && alive && level < LAST_LEVEL) {
      // after a win, Enter brings on the next level
      e.preventDefault();
      if (!e.repeat) nextLevel(gameTime());
    } else if (e.code === "KeyB" && !e.shiftKey && !e.ctrlKey && !e.metaKey && !e.altKey) {
      e.preventDefault();
      if (!e.repeat) dropBomb(gameTime());
    } else if (e.code === "KeyM" && !e.shiftKey && !e.ctrlKey && !e.metaKey && !e.altKey) {
      e.preventDefault();
      if (!e.repeat) toggleMusic();
    } else if (e.code === "KeyF" && e.shiftKey && !e.ctrlKey && !e.metaKey && !e.altKey) {
      // Shift+F skips straight to the final level (left off the key hints)
      e.preventDefault();
      if (!e.repeat) jumpTo(LAST_LEVEL);
    } else if (
      /^Digit[1-9]$/.test(e.code) &&
      e.shiftKey &&
      !e.ctrlKey &&
      !e.metaKey &&
      !e.altKey &&
      Number(e.code.slice(5)) <= MODES.length
    ) {
      // Shift+1…Shift+7 jump straight to that level (also left off the key hints)
      e.preventDefault();
      if (!e.repeat) jumpTo(Number(e.code.slice(5)) - 1);
    } else if (e.code === "KeyR" && e.shiftKey && !e.ctrlKey && !e.metaKey && !e.altKey) {
      // Shift+R starts over from the launch pad (Ctrl/⌘+Shift+R still hard-reloads)
      e.preventDefault();
      if (!e.repeat) restart(gameTime());
    } else if (alive && (e.key.startsWith("Arrow") || e.key === " ")) {
      e.preventDefault();
      keys.add(e.key);
    }
  };
  window.addEventListener("keydown", onKeyDown, KEYS_FIRST);
  // touch: drag anywhere on the sky and the ship follows the drag
  sky.addEventListener("pointerdown", (e) => {
    if (e.pointerType === "mouse" || stick.id !== null) return;
    e.preventDefault();
    Object.assign(stick, { id: e.pointerId, ox: e.clientX, oy: e.clientY, sx: x, sy: y - cam, dx: 0, dy: 0 });
    sky.setPointerCapture(e.pointerId);
  });
  sky.addEventListener("pointermove", (e) => {
    if (e.pointerId !== stick.id) return;
    stick.dx = e.clientX - stick.ox;
    stick.dy = e.clientY - stick.oy;
  });
  for (const type of ["pointerup", "pointercancel"]) {
    sky.addEventListener(type, (e) => {
      if (e.pointerId === stick.id) stick.id = null;
    });
  }
  window.addEventListener("keyup", (e) => keys.delete(e.key), KEYS_FIRST);
  window.addEventListener("blur", () => {
    keys.clear();
    stick.id = null;
  });

  window.addEventListener("resize", () => {
    viewSize = null;
    if (!driving || pausedAt !== null || !viewW() || !viewH()) return;
    sizeSky();
    measureHud();
    makeSky();
  });

  return { ask, fly };
}
