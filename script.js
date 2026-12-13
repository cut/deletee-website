"use strict";

/* =====================================================================
 * deletee
 *
 *  1. Settings       the things you're most likely to change
 *  2. Helpers
 *  3. Glitch field   cursor glitch and hidden art (the canvas over the art)
 *  4. Text glitch    scrambling text, link decode, tab title
 *  5. Beat sensor    lets the glitch move with the music
 *  6. Music player   the cassette deck (it's drawn by walkman.js)
 *  7. Lyrics
 *  8. Scary sound
 *  9. Start
 * ===================================================================== */

/* ---------------------------------------------------------------------
 * 1. Settings
 * --------------------------------------------------------------------- */

/* Every glitch on the page is made of these characters */
const GLITCH_CHARS =
  "!^*()+=[]{}终命威死愛廉%&$#@<>?/~░▒&%$&@";

/*
 * Songs, in play order.
 *   src     the audio file
 *   cover   the picture your phone or computer shows as "now playing"
 *   lyrics  a timed .lrc file (leave it out for a song with no lyrics)
 */
const PLAYLIST = [
  {
    src: "songs/deletee.mp3",
    title: "Deletee",
    artist: "Bladee",
    cover: "covers/deletee.jpg",
    lyrics: "lyrics/deletee.lrc"
  },
  {
    src: "songs/mineral-audio.mp3",
    title: "mineral audio",
    artist: "SYSTEM SEOUL",
    cover: "covers/mineral-audio.jpg",
    lyrics: "lyrics/mineral-audio.lrc"
  },
  {
    src: "songs/infinitude-uroboros.mp3",
    title: "INFINITUDE // UROBOROS",
    artist: "Lucy Bedroque",
    cover: "covers/infinitude-uroboros.jpg",
    lyrics: "lyrics/infinitude-uroboros.lrc"
  }
];

const STARTING_VOLUME = 50;        // 0-100, until the visitor picks their own

/* The picture hidden under the ASCII art */
const REVEAL_SRC = "reveal.jpg";

/* The glitch around the cursor */
const GLITCH = {
  tickMs: 15,        // how often it reshuffles (the original site's rate); higher is calmer
  spread: 1,         // how far it reaches from the cursor
  core: 9,           // characters added to the dense centre each tick
  cracks: 6,         // lightning cracks drawn each tick
  runs: 2,           // sideways smears added each tick
  artShare: 0.7,     // 0-1: how much of the art's own text lights up (the rest gets glitch characters)
  bigChance: 0.12,   // 0-1: chance each tick of an oversized character
  tearChance: 0.3,   // 0-1: chance each tick that a line of the art slides sideways
  shadow: 0.6,       // 0-1: dark edge that keeps characters readable over pale parts of the hidden art
  ambient: true,     // small glitches on their own, every few seconds
  beat: 0.6          // 0-1: how much the glitch moves with the music (Chrome and Edge only; 0 = off)
};

/*
 * The art's character grid, in ascii_art.png's own pixels: the size of one
 * character cell and where the first full cell starts. Glitch characters
 * snap to it, so they sit on the art's own characters. Measure again if
 * you swap the art.
 */
const ART_GRID = { cellW: 34.9005, cellH: 31.7025, x: 23.28, y: 21.81 };

/* Delete / Backspace: the hidden art takes over the page */
const FULL_REVEAL_MS = 1000;       // how long the wipe takes to cross the page
const FULL_RETREAT_MS = 650;       // how long it takes to pull back
const SCARY_MUSIC_RATE = 0.82;     // the music slows and drops in pitch while revealed

/* Once it fills the page the hidden art doesn't sit still: it tears,
   its colours come apart, it sways (the deck and lyrics are in style.css) */
const DISTORTION = {
  amount: 1,         // how busy it is: 0 = still, 1 = normal, 2 = wild
  lines: 0.16        // 0-1: how dark the screen lines over it are (0 = none)
};

/*
 * Some visitors set their computer or phone to cut down on animation (on
 * Windows: Settings > Accessibility > Visual effects > Animation effects,
 * off). With this true the page goes easy on them: the cursor glitch
 * slows down, nothing glitches by itself, the deck's reels stay still and
 * the Delete dimension holds still. With it false everyone gets the whole
 * page, whatever their setting.
 */
const CALM_FOR_REDUCED_MOTION = false;

/* Text */
const TEXT_GLITCH_INTERVAL_MS = 45;
const TITLE_TEXT = "deletee";
const TITLE_GLITCH_GAP_MS = [1800, 5000];   // shortest and longest wait between title glitches

/* Lyrics */
const LYRIC_TYPE_MS = 55;          // per character, sped up when a line is short on time
const LYRIC_SCRAMBLE_STEPS = 3;    // glitch characters shown before each real one settles
const LYRIC_HISTORY = 3;           // older lines kept on screen, fading

/* ---------------------------------------------------------------------
 * 2. Helpers
 * --------------------------------------------------------------------- */

const TAU = Math.PI * 2;
const GLYPHS = Array.from(GLITCH_CHARS);
const isWide = (ch) => ch.codePointAt(0) >= 0x2e80;   // CJK characters fill a whole cell
const NARROW_GLYPHS = GLYPHS.filter((ch) => !isWide(ch));

const clamp = (value, min, max) => Math.min(max, Math.max(min, value));
const rand = (min, max) => min + Math.random() * (max - min);
const randInt = (min, max) => Math.floor(rand(min, max + 1));
const pick = (list) => list[Math.floor(Math.random() * list.length)];
const randChar = () => pick(GLYPHS);

/* Should the page hold back its animation for this visitor?
   (See CALM_FOR_REDUCED_MOTION in the settings.) */
const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
const isCalm = () => CALM_FOR_REDUCED_MOTION && reducedMotion.matches;

/* Swaps some of a text's letters for glitch characters; spaces and line breaks stay */
function scramble(text, intensity) {
  let out = "";

  for (const ch of text) {
    out += /\s/.test(ch) || Math.random() >= intensity ? ch : randChar();
  }

  return out;
}

/* ---------------------------------------------------------------------
 * 3. Glitch field
 *
 * One canvas sits over the ASCII art. The art is treated as a grid of
 * character cells, and each tick some cells near the cursor glitch:
 *
 *   ART   the art's own character lights up
 *   CHAR  glitch characters are written over the cell
 *
 * Whatever is drawn is then coloured with the hidden art, so the
 * glitching text is the only place the hidden picture shows through.
 * Lines of the art also slide sideways ("tears"), and now and then an
 * oversized character flashes up. Everything is reshuffled every tick.
 * --------------------------------------------------------------------- */

const CHAR = 1;
const ART = 2;

const GLITCH_FONT = '"Courier New", Courier, monospace';
const GLITCH_INK = "#353535";       // the dark edge behind glitch characters
const LINK_FADE_PX = 200;           // the glitch fades within this distance of the links
const STENCIL_GAIN = 6;             // how solid the art's characters are when lit up
const MAX_CANVAS_PIXELS = 5e6;      // keeps the canvas light on very large screens
const MAX_COPY_PIXELS = 2.6e6;      // and the working copy of the art
const FAULT_ROWS = 8;               // the tallest fault on the hidden picture, in rows of the art
const SNOW_TILE = 128;              // px: the size of the tile of snow
const ROLL_HEIGHT = 140;            // px: how tall the band of light rolling down the screen is

function createGlitchField({ canvas, art, links, quiet, over, sense }) {
  const ctx = canvas.getContext("2d");
  const phone = window.matchMedia("(max-width: 768px)");

  /* Pictures */
  const hidden = new Image();
  let copy = null;           // the art as it lies on the canvas: quick to draw pieces from
  let copyMap = null;        // where the copy lands on the canvas
  let artMap = null;         // where the art itself lands on the canvas
  let stencil = null;        // the copy's characters, cut out of a clear sheet
  let recopy = 0;            // timer: the copy is remade a moment after the page changes size
  let inked = null;          // which cells of the art hold a character: { cols, rows, cells }
  let paper = "#fefefe";     // the art's background colour

  /* Geometry, in canvas pixels */
  let W = 0;
  let H = 0;
  let hiddenMap = null;      // where the hidden image lands on the canvas
  let grid = null;           // the art's character cells: { x, y, w, h }
  let font = "";

  /* Pointer */
  const pointer = {
    clientX: null,
    clientY: null,
    x: 0,
    y: 0,
    inside: false,
    down: false,
    quiet: false             // over something the glitch should leave alone
  };
  let linkFade = 1;
  let shownOpacity = "";

  /* The live glitch */
  const cells = new Map();   // cell key -> { col, row, kind, until, text }
  let tears = [];            // { x, y, w, h, shift, tint, until }
  let bigs = [];             // oversized characters: { col, row, span, ch, until }
  let dirty = null;          // what was drawn last tick, cleared on the next
  let energy = 0;            // 0-1, jumps with the music and falls back
  let nextAmbient = performance.now() + 3000;
  let lastKick = 0;
  let lastTick = 0;

  /* Full reveal (Delete / Backspace) */
  const full = {
    on: false,
    last: 0,                 // when it last moved
    amount: 0,               // 0 = normal page, 1 = hidden art fills it
    x: 0,                    // where the wipe starts
    y: 0,
    far: 0,                  // how far it has to travel to cover everything in view
    ragged: null,            // a random number per row, so its edge is uneven
    stale: true,
    kick: 0,                 // a beat just landed: how hard

    /* What it does once it fills the page (see "The hidden picture, distorted") */
    faults: [],              // what's wrong with it right now: { kind, y, h, until, ... }
    settled: false,          // has the wipe finished?
    storm: 0,                // faults come thick and fast until this time
    nextStorm: 0,            // when the next storm starts by itself
    sway: 0,                 // the whole picture sways until this time
    swing: 0,                // how far it sways, in px
    jolt: 0,                 // px it's knocked sideways for one picture
    drawn: 0                 // when it was last drawn
  };

  /* A spare sheet, as wide as the canvas and a few rows tall, for pulling
     a band's colours apart; and two patterns to lay over the picture */
  const spare = document.createElement("canvas");
  const sparePen = spare.getContext("2d");
  let screenLines = null;
  let snow = null;

  const tickMs = () => (isCalm() ? GLITCH.tickMs * 3 : GLITCH.tickMs);

  /* ----- Set-up ----- */

  /* Fits an image over the canvas the way the art is fitted: cover, top-centred */
  function coverMap(width, height) {
    const scale = Math.max(W / width, H / height);

    return { scale, width, height, x: (W - width * scale) / 2, y: 0 };
  }

  function measure() {
    W = art.offsetWidth;
    H = art.offsetHeight;

    if (!W || !H || !art.naturalWidth) return;

    const density = Math.min(
      window.devicePixelRatio || 1,
      2,
      Math.sqrt(MAX_CANVAS_PIXELS / (W * H))
    );

    canvas.width = Math.round(W * density);
    canvas.height = Math.round(H * density);
    canvas.style.width = `${W}px`;
    canvas.style.height = `${H}px`;
    ctx.setTransform(canvas.width / W, 0, 0, canvas.height / H, 0, 0);

    artMap = coverMap(art.naturalWidth, art.naturalHeight);
    hiddenMap = hidden.naturalWidth
      ? coverMap(hidden.naturalWidth, hidden.naturalHeight)
      : null;

    grid = {
      x: artMap.x + ART_GRID.x * artMap.scale,
      y: artMap.y + ART_GRID.y * artMap.scale,
      w: ART_GRID.cellW * artMap.scale,
      h: ART_GRID.cellH * artMap.scale
    };
    font = `bold ${Math.round(grid.h * 1.05)}px ${GLITCH_FONT}`;

    spare.width = canvas.width;
    spare.height = Math.ceil(FAULT_ROWS * grid.h * density) + 2;

    clearGlitch();
    dirty = null;
    full.stale = true;

    /* The copy has to match the new size, but not on every step of a window resize */
    copy = null;
    stencil = null;
    inked = null;
    window.clearTimeout(recopy);
    recopy = window.setTimeout(copyArt, 120);
  }

  function clearGlitch() {
    cells.clear();
    tears = [];
    bigs = [];
  }

  /* Draws the art onto a canvas the size of the glitch canvas (or a little
     smaller on very big screens), so pieces of it can be copied across
     quickly, then cuts the stencil */
  function copyArt() {
    const density =
      (canvas.width / W) * Math.min(1, Math.sqrt(MAX_COPY_PIXELS / (canvas.width * canvas.height)));

    copy = document.createElement("canvas");
    copy.width = Math.round(W * density);
    copy.height = Math.round(H * density);
    copy.getContext("2d").drawImage(
      art,
      artMap.x * density,
      artMap.y * density,
      artMap.width * artMap.scale * density,
      artMap.height * artMap.scale * density
    );
    copyMap = coverMap(copy.width, copy.height);

    cutStencil(density);
  }

  /*
   * Turns the copy into a stencil: clear where the paper is, solid where
   * the characters are. Drawing the stencil and then colouring it with
   * the hidden art makes the art's own text show the hidden picture.
   */
  function cutStencil(density) {
    try {
      const cut = {
        x: grid.x * density,
        y: grid.y * density,
        cellW: grid.w * density,
        cellH: grid.h * density
      };
      const sheet = document.createElement("canvas");

      sheet.width = copy.width;
      sheet.height = copy.height;

      const pen = sheet.getContext("2d");
      const image = copy.getContext("2d").getImageData(0, 0, sheet.width, sheet.height);
      const px = image.data;

      /* The most common brightness is the paper */
      const counts = new Uint32Array(256);

      for (let i = 0; i < px.length; i += 4) {
        counts[Math.round((px[i] + px[i + 1] + px[i + 2]) / 3)] += 1;
      }

      let level = 255;

      for (let v = 0, most = 0; v < 256; v += 1) {
        if (counts[v] > most) {
          most = counts[v];
          level = v;
        }
      }

      /* While cutting, add up how much ink each character cell holds */
      const cols = Math.floor((sheet.width - cut.x) / cut.cellW);
      const rows = Math.floor((sheet.height - cut.y) / cut.cellH);
      const ink = new Float32Array(cols * rows);

      for (let y = 0, i = 0; y < sheet.height; y += 1) {
        const row = Math.floor((y - cut.y) / cut.cellH);

        for (let x = 0; x < sheet.width; x += 1, i += 4) {
          const darkness = level - (px[i] + px[i + 1] + px[i + 2]) / 3;
          const col = Math.floor((x - cut.x) / cut.cellW);

          px[i] = px[i + 1] = px[i + 2] = 0;
          px[i + 3] = darkness * STENCIL_GAIN;

          if (darkness > 0 && col >= 0 && col < cols && row >= 0 && row < rows) {
            ink[row * cols + col] += darkness;
          }
        }
      }

      pen.putImageData(image, 0, 0);

      /* A cell counts as inked once it holds more than a faint dot */
      const enough = cut.cellW * cut.cellH * 4;

      stencil = sheet;
      inked = { cols, rows, cells: ink.map((sum) => (sum > enough ? 1 : 0)) };
      paper = `rgb(${level}, ${level}, ${level})`;
    } catch (error) {
      /* Opened straight from disk, browsers block reading the image.
         The glitch still works, just without the art's own characters. */
      stencil = null;
      inked = null;
    }
  }

  /* ----- Pointer ----- */

  /* Works out where the pointer is on the canvas (also right after scrolling) */
  function locate() {
    pointer.inside = false;

    if (pointer.clientX === null) return;

    const box = art.getBoundingClientRect();

    if (
      pointer.clientX < box.left ||
      pointer.clientX > box.right ||
      pointer.clientY < box.top ||
      pointer.clientY > box.bottom
    ) {
      return;
    }

    pointer.x = (pointer.clientX - box.left) * (W / box.width);
    pointer.y = (pointer.clientY - box.top) * (H / box.height);
    pointer.inside = true;
  }

  function showFade() {
    const opacity = String(full.on ? 1 : linkFade);

    if (opacity !== shownOpacity) {
      shownOpacity = opacity;
      canvas.style.opacity = opacity;
    }
  }

  function forgetPointer() {
    pointer.clientX = null;
    pointer.clientY = null;
    pointer.down = false;
  }

  function notePointer(event) {
    pointer.clientX = event.clientX;
    pointer.clientY = event.clientY;
    pointer.quiet =
      event.target instanceof Element && event.target.closest(quiet) !== null;
  }

  document.addEventListener("pointermove", (event) => {
    notePointer(event);

    /* Fade the glitch near the social links so they stay readable */
    const box = links.getBoundingClientRect();
    const dx = Math.max(box.left - event.clientX, 0, event.clientX - box.right);
    const dy = Math.max(box.top - event.clientY, 0, event.clientY - box.bottom);

    linkFade = Math.min(1, Math.hypot(dx, dy) / LINK_FADE_PX);
    showFade();
  }, { passive: true });

  document.addEventListener("pointerdown", (event) => {
    notePointer(event);
    pointer.down = true;
  }, { passive: true });

  ["pointerup", "pointercancel"].forEach((name) => {
    document.addEventListener(name, (event) => {
      pointer.down = false;

      /* A lifted finger is gone; a mouse is still hovering */
      if (event.pointerType !== "mouse") forgetPointer();
    }, { passive: true });
  });

  document.documentElement.addEventListener("pointerleave", forgetPointer);
  window.addEventListener("blur", forgetPointer);

  /* ----- Cells and tears ----- */

  const cellAt = (x, y) => [
    Math.floor((x - grid.x) / grid.w),
    Math.floor((y - grid.y) / grid.h)
  ];

  /* Does the art have a character in this cell? */
  const hasInk = (col, row) =>
    inked !== null &&
    col >= 0 &&
    row >= 0 &&
    col < inked.cols &&
    row < inked.rows &&
    inked.cells[row * inked.cols + col] === 1;

  /* Lights up the art's character if the cell has one (most of the time),
     otherwise writes glitch characters there */
  function glitchCell(col, row, until) {
    const lit = hasInk(col, row) && Math.random() < GLITCH.artShare;

    setCell(col, row, lit ? ART : CHAR, until);
  }

  /* What a CHAR cell shows: one wide character, or one or two narrow ones */
  function glitchPair() {
    const first = randChar();

    if (isWide(first) || !NARROW_GLYPHS.length) return [first, null];

    return [first, Math.random() < 0.75 ? pick(NARROW_GLYPHS) : null];
  }

  function setCell(col, row, kind, until) {
    const key = (row + 64) * 4096 + col + 64;
    const cell = cells.get(key);

    if (cell && cell.kind === kind) {
      cell.until = Math.max(cell.until, until);
    } else {
      cells.set(key, {
        col,
        row,
        kind,
        until,
        text: kind === CHAR ? glitchPair() : null
      });
    }
  }

  /* A line of the art, `cellsWide` long, slides sideways by `shiftCells` */
  function addTear(col, row, cellsWide, rows, shiftCells, tint, until) {
    let x = grid.x + col * grid.w;
    let w = cellsWide * grid.w;
    const y = grid.y + row * grid.h;
    const h = rows * grid.h;

    if (x < 0) {
      w += x;
      x = 0;
    }

    w = Math.min(w, W - x);

    if (w <= 0 || y < 0 || y + h > H) return;

    tears.push({
      x,
      y,
      w,
      h,
      shift: (Math.random() < 0.5 ? -1 : 1) * shiftCells * grid.w,
      tint,     // true: its characters show the hidden art; false: it just slides
      until
    });
  }

  /* An oversized character covering `span` x `span` cells */
  function addBig(col, row, span, until) {
    bigs.push({ col, row, span, until, ch: randChar() });
  }

  /* A lightning crack: the cells along a wobbly line running out from the
     cursor, with shorter cracks forking off it */
  function crackCells(spread) {
    const angle = Math.random() * TAU;
    const step = grid.h * 0.95;
    const start = step * rand(0.8, 1.8);
    const length = step * rand(3, 8) * spread;
    const path = [];

    for (let d = start; d < start + length; d += step) {
      const x = pointer.x + Math.cos(angle) * d + rand(-0.25, 0.25) * step;
      const y = pointer.y + Math.sin(angle) * d + rand(-0.25, 0.25) * step;

      path.push(cellAt(x, y));

      if (d > start + step && Math.random() < 0.3) {
        const side = Math.random() < 0.5 ? -1 : 1;
        const forkAngle = angle + side * rand(0.35, 0.9);
        const forkLength = step * rand(1, 3.5);

        for (let e = step; e <= forkLength; e += step) {
          path.push(cellAt(
            x + Math.cos(forkAngle) * e,
            y + Math.sin(forkAngle) * e
          ));
        }
      }
    }

    return path;
  }

  /* The glitch that follows the cursor */
  function glitchAtPointer(now) {
    const step = GLITCH.tickMs;
    const boost = 1 + energy * GLITCH.beat * 0.9;   // the music makes it swell
    const spread = GLITCH.spread * boost;
    const [col, row] = cellAt(pointer.x, pointer.y);

    /* Dense centre */
    for (let i = 0; i < GLITCH.core * boost; i += 1) {
      const angle = Math.random() * TAU;
      const reach = Math.sqrt(Math.random());

      glitchCell(
        col + Math.round(Math.cos(angle) * reach * 2.5 * spread),
        row + Math.round(Math.sin(angle) * reach * 1.6 * spread),
        now + step * rand(1, 3.5)
      );
    }

    /* Lightning cracks, new ones every tick */
    for (let i = 0; i < Math.round(GLITCH.cracks * boost); i += 1) {
      crackCells(spread).forEach(([c, r]) => setCell(c, r, CHAR, now + step));
    }

    /* Sideways smears */
    for (let i = 0; i < GLITCH.runs; i += 1) {
      const length = Math.round(rand(4, 16) * spread);
      const r = row + randInt(-2, 2);
      const from = col - Math.round(length * Math.random());
      const until = now + step * rand(1, 3);

      for (let c = from; c < from + length; c += 1) {
        if (Math.random() < 0.85) glitchCell(c, r, until);
      }
    }

    /* Now and then, one oversized character */
    if (Math.random() < GLITCH.bigChance * boost) {
      addBig(col + randInt(-5, 4), row + randInt(-4, 2), randInt(2, 3), now + step * rand(1, 3));
    }

    /* A nearby line of the art slides sideways */
    if (!isCalm() && Math.random() < GLITCH.tearChance) {
      const wide = randInt(8, 30);

      addTear(
        col - Math.round(wide * Math.random()),
        row + randInt(-4, 4),
        wide,
        Math.random() < 0.7 ? 1 : 2,
        randInt(1, 5),
        Boolean(stencil) && Math.random() < 0.6,
        now + step * rand(2, 4)
      );
    }
  }

  /* A small glitch on its own: a few lines of the art slide, a line
     lights up, and stray characters appear */
  function blip(now, x, y, power) {
    const [col, row] = cellAt(x, y);
    const soon = () => now + rand(60, 170);
    const lines = 1 + Math.round(power * rand(1, 4));

    for (let i = 0; i < lines; i += 1) {
      const wide = Math.round(rand(8, 44) * (0.5 + power));

      addTear(
        col - Math.round(wide * Math.random()),
        row + randInt(-5, 5),
        wide,
        Math.random() < 0.75 ? 1 : 2,
        randInt(1, 7),
        Boolean(stencil) && Math.random() < 0.65,
        soon()
      );
    }

    const length = Math.round(rand(6, 22) * (0.5 + power));
    const from = col - Math.round(length * Math.random());
    const until = soon();

    for (let c = from; c < from + length; c += 1) {
      if (Math.random() < 0.85) glitchCell(c, row, until);
    }

    const strays = Math.round(power * rand(4, 14));

    for (let i = 0; i < strays; i += 1) {
      glitchCell(col + randInt(-12, 12), row + randInt(-4, 4), soon());
    }

    if (Math.random() < power * 0.5) {
      addBig(col + randInt(-8, 6), row + randInt(-4, 2), randInt(2, 4), soon());
    }
  }

  /* A random spot in the part of the art that's on screen,
     on the art's text when it can find some */
  function somewhereVisible() {
    const box = art.getBoundingClientRect();
    const top = Math.max(0, -box.top);
    const bottom = Math.min(H, window.innerHeight - box.top);
    let spot = null;

    for (let tries = 0; tries < 8; tries += 1) {
      spot = {
        x: W * rand(0.05, 0.95),
        y: top + (bottom - top) * rand(0.05, 0.95)
      };

      if (hasInk(...cellAt(spot.x, spot.y))) break;
    }

    return spot;
  }

  /* ----- Drawing ----- */

  /* Draws `image` into the box (x, y, w, h), slid sideways by `shift` */
  function strip(image, map, x, y, w, h, shift, pen = ctx) {
    pen.drawImage(
      image,
      (x - shift - map.x) / map.scale,
      (y - map.y) / map.scale,
      w / map.scale,
      h / map.scale,
      x,
      y,
      w,
      h
    );
  }

  function drawChars(dx, dy) {
    const quarter = grid.w / 4;

    ctx.font = font;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";

    for (const cell of cells.values()) {
      if (cell.kind !== CHAR) continue;

      const x = grid.x + (cell.col + 0.5) * grid.w + dx;
      const y = grid.y + (cell.row + 0.5) * grid.h + dy;
      const [first, second] = cell.text;

      if (second === null) {
        ctx.fillText(first, x, y);
      } else {
        ctx.fillText(first, x - quarter, y);
        ctx.fillText(second, x + quarter, y);
      }
    }

    bigs.forEach((big) => {
      const size = big.span * grid.h;

      ctx.font = `bold ${Math.round(size * 1.05)}px ${GLITCH_FONT}`;
      ctx.fillText(
        big.ch,
        grid.x + (big.col + big.span / 2) * grid.w + dx,
        grid.y + big.row * grid.h + size / 2 + dy
      );
    });
  }

  function draw() {
    if (dirty) {
      ctx.clearRect(dirty.x, dirty.y, dirty.w, dirty.h);
      dirty = null;
    }

    if (!hiddenMap || (!cells.size && !tears.length && !bigs.length)) return;

    /* The area everything fits in */
    let left = W;
    let top = H;
    let right = 0;
    let bottom = 0;

    const include = (x, y, w, h) => {
      left = Math.min(left, x);
      top = Math.min(top, y);
      right = Math.max(right, x + w);
      bottom = Math.max(bottom, y + h);
    };

    for (const cell of cells.values()) {
      include(grid.x + cell.col * grid.w, grid.y + cell.row * grid.h, grid.w, grid.h);
    }

    tears.forEach((tear) => include(tear.x, tear.y, tear.w, tear.h));

    bigs.forEach((big) => include(
      grid.x + big.col * grid.w,
      grid.y + big.row * grid.h,
      big.span * grid.w,
      big.span * grid.h
    ));

    const box = {
      x: Math.max(0, Math.floor(left - grid.w)),
      y: Math.max(0, Math.floor(top - grid.w))
    };

    box.w = Math.min(W, Math.ceil(right + grid.w)) - box.x;
    box.h = Math.min(H, Math.ceil(bottom + grid.w)) - box.y;

    if (box.w <= 0 || box.h <= 0) return;

    ctx.save();

    /* 1. The shapes: glitch characters, lit cells of the art, tinted tears */
    ctx.fillStyle = "#000";
    drawChars(0, 0);

    if (stencil) {
      for (const cell of cells.values()) {
        if (cell.kind !== ART) continue;

        strip(
          stencil,
          copyMap,
          grid.x + cell.col * grid.w,
          grid.y + cell.row * grid.h,
          grid.w,
          grid.h,
          0
        );
      }

      tears.forEach((tear) => {
        if (tear.tint) {
          strip(stencil, copyMap, tear.x, tear.y, tear.w, tear.h, tear.shift);
        }
      });
    }

    /* 2. Colour the shapes with the hidden art */
    ctx.globalCompositeOperation = "source-in";
    strip(hidden, hiddenMap, box.x, box.y, box.w, box.h, 0);

    /* 3. Everything that goes behind the shapes */
    ctx.globalCompositeOperation = "destination-over";

    /* A dark edge, so characters stay readable where the hidden art is pale */
    if (GLITCH.shadow > 0) {
      ctx.globalAlpha = GLITCH.shadow;
      ctx.fillStyle = GLITCH_INK;
      drawChars(1, 1);
      ctx.globalAlpha = 1;
    }

    /* Tinted tears get blank paper behind them, so the line they slid
       over doesn't show through. Plain tears are the art itself, moved. */
    ctx.fillStyle = paper;

    tears.forEach((tear) => {
      if (tear.tint) {
        ctx.fillRect(tear.x, tear.y, tear.w, tear.h);
      } else if (copy) {
        strip(copy, copyMap, tear.x, tear.y, tear.w, tear.h, tear.shift);
      }
    });

    ctx.restore();

    dirty = box;
  }

  /* ----- Full reveal -----
   * Delete / Backspace wipes the page like text being erased: row by row,
   * spreading out from the cursor, the art gives way to the hidden picture,
   * with glitch characters along the ragged edge. */

  function drawHidden() {
    ctx.drawImage(
      hidden,
      hiddenMap.x,
      hiddenMap.y,
      hiddenMap.width * hiddenMap.scale,
      hiddenMap.height * hiddenMap.scale
    );
  }

  /* How far along a row the wipe has got: the hidden picture shows this far
     either side of where the wipe started (below 0: not on this row yet) */
  function wipeReach(row) {
    if (full.amount >= 1) return Infinity;

    const eased = 1 - (1 - full.amount) ** 2;      // quick at first, then easing in
    const slack = full.far * 0.14;
    const radius = eased * (full.far + slack) - full.ragged[row & 255] * slack;
    const dy = Math.abs(grid.y + (row + 0.5) * grid.h - full.y);

    return radius > dy ? Math.sqrt(radius * radius - dy * dy) : -1;
  }

  /* Part-way: the rows the wipe has reached, and the glitch on their ends */
  function drawWipe() {
    const rows = Math.ceil((H - grid.y) / grid.h);
    const ends = [];

    ctx.clearRect(0, 0, W, H);
    ctx.save();
    ctx.fillStyle = "#000";
    ctx.beginPath();

    for (let row = -1; row < rows; row += 1) {
      let reach = wipeReach(row);

      if (reach < 0) continue;

      /* Now and then a row darts ahead */
      if (!isCalm() && Math.random() < 0.1) reach += grid.w * rand(2, 12);

      const first = Math.floor((full.x - reach - grid.x) / grid.w);
      const last = Math.ceil((full.x + reach - grid.x) / grid.w);

      ctx.rect(
        grid.x + first * grid.w,
        grid.y + row * grid.h,
        (last - first) * grid.w,
        grid.h + 1
      );
      ends.push([first - 1, row, -1], [last, row, 1]);
    }

    ctx.fill();

    ctx.font = font;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";

    /* Calm: a plain edge, without the flicker */
    (isCalm() ? [] : ends).forEach(([col, row, side]) => {
      for (let i = 0; i < 4; i += 1) {
        if (Math.random() < 0.75 - i * 0.2) {
          ctx.fillText(
            randChar(),
            grid.x + (col + side * i + 0.5) * grid.w,
            grid.y + (row + 0.5) * grid.h
          );
        }
      }
    });

    /* Everything drawn so far becomes a window onto the hidden picture */
    ctx.globalCompositeOperation = "source-in";
    drawHidden();
    ctx.restore();

    full.stale = true;
  }

  /* ----- The hidden picture, distorted -----
   * Once it fills the page it doesn't sit still. Faults come and go on
   * it: rows that slide sideways, rows whose colours come apart or flip,
   * pieces from the wrong place, runs of glitch characters, snow. Now and
   * then, and on a beat, they come in a storm and the whole picture
   * sways. Over it all lie the lines of a screen, with a band of light
   * rolling down it. */

  /* Listed more than once = picked more often */
  const FAULT_KINDS = [
    "tear", "tear", "tear", "split", "split", "split",
    "piece", "piece", "chars", "chars", "negative", "hue", "snow"
  ];

  function addFault(now) {
    const kind = FAULT_KINDS[randInt(0, FAULT_KINDS.length - 1)];
    const rows = Math.max(1, Math.floor(H / grid.h));
    const size = kind === "chars" ? randInt(1, 3) : 1;      // glitch characters come in three sizes
    const tall = kind === "chars" ? size : randInt(1, Math.random() < 0.2 ? FAULT_ROWS : 3);
    const fault = {
      kind,
      y: grid.y + randInt(0, Math.max(0, rows - tall)) * grid.h,
      h: tall * grid.h,
      until: now + rand(45, 240),
      shift: rand(20, 110) * (Math.random() < 0.5 ? -1 : 1)
    };

    if (kind === "piece") {
      fault.w = rand(0.08, 0.4) * W;
      fault.x = rand(0, W - fault.w);
      fault.drop = rand(-0.3, 0.3) * H;
    }

    if (kind === "chars") {
      fault.size = size;
      fault.count = randInt(4, 30);
      fault.x = grid.x + randInt(0, Math.floor(W / grid.w)) * grid.w;
    }

    if (kind === "hue") fault.colour = `hsl(${randInt(90, 300)}, 100%, 50%)`;

    full.faults.push(fault);
  }

  const paintFault = {
    /* A band slides sideways */
    tear({ y, h, shift }) {
      strip(hidden, hiddenMap, 0, y, W, h, shift);
    },

    /* A band's colours come apart: its red slides one way, the rest the other */
    split({ y, h, shift }) {
      const slide = shift / 5;
      const density = canvas.width / W;

      /* On the spare sheet: the band without its red */
      sparePen.setTransform(density, 0, 0, density, 0, -y * density);
      sparePen.globalCompositeOperation = "source-over";
      sparePen.fillStyle = "#000";
      sparePen.fillRect(0, y, W, h);
      strip(hidden, hiddenMap, 0, y, W, h, slide, sparePen);
      sparePen.globalCompositeOperation = "multiply";
      sparePen.fillStyle = "#0ff";
      sparePen.fillRect(0, y, W, h);

      /* On the page: the band's red alone, then the sheet added to it */
      strip(hidden, hiddenMap, 0, y, W, h, -slide);
      ctx.globalCompositeOperation = "multiply";
      ctx.fillStyle = "#f00";
      ctx.fillRect(0, y, W, h);
      ctx.globalCompositeOperation = "lighter";
      ctx.drawImage(spare, 0, 0, spare.width, h * density, 0, y, W, h);
    },

    /* A piece of the picture from the wrong place */
    piece({ x, y, w, h, shift, drop }) {
      const { scale } = hiddenMap;

      ctx.drawImage(
        hidden,
        (x - shift - hiddenMap.x) / scale,
        (y - drop - hiddenMap.y) / scale,
        w / scale,
        h / scale,
        x,
        y,
        w,
        h
      );
    },

    /* A run of glitch characters, cut out of the picture in negative */
    chars({ x, y, h, size, count }) {
      ctx.globalCompositeOperation = "difference";
      ctx.fillStyle = "#fff";
      ctx.font = `bold ${Math.round(h * 1.05)}px ${GLITCH_FONT}`;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";

      for (let i = 0; i < count; i += 1) {
        if (Math.random() < 0.85) {
          ctx.fillText(randChar(), x + (i + 0.5) * grid.w * size, y + h / 2);
        }
      }
    },

    /* A band flips to its negative */
    negative({ y, h }) {
      ctx.globalCompositeOperation = "difference";
      ctx.fillStyle = "#fff";
      ctx.fillRect(0, y, W, h);
    },

    /* A band turns another colour */
    hue({ y, h, colour }) {
      ctx.globalCompositeOperation = "hue";
      ctx.fillStyle = colour;
      ctx.fillRect(0, y, W, h);
    },

    /* A band of snow, different every time it's drawn */
    snow({ y, h }) {
      const across = rand(0, SNOW_TILE);
      const down = rand(0, SNOW_TILE);

      ctx.translate(across, down);
      ctx.fillStyle = snow;
      ctx.fillRect(-across, y - down, W, h);
    }
  };

  /* The two patterns: one dark line in every three, and a tile of snow */
  function makePatterns() {
    const lines = document.createElement("canvas");

    lines.width = 1;
    lines.height = 3;

    const linePen = lines.getContext("2d");

    linePen.fillStyle = `rgba(0, 0, 0, ${DISTORTION.lines})`;
    linePen.fillRect(0, 0, 1, 1);
    screenLines = ctx.createPattern(lines, "repeat");

    const tile = document.createElement("canvas");

    tile.width = SNOW_TILE;
    tile.height = SNOW_TILE;

    const tilePen = tile.getContext("2d");
    const speckle = tilePen.createImageData(SNOW_TILE, SNOW_TILE);

    for (let i = 0; i < speckle.data.length; i += 4) {
      const grey = randInt(0, 255);

      speckle.data[i] = grey;
      speckle.data[i + 1] = grey;
      speckle.data[i + 2] = grey;
      speckle.data[i + 3] = Math.random() < 0.55 ? randInt(60, 230) : 0;
    }

    tilePen.putImageData(speckle, 0, 0);
    snow = ctx.createPattern(tile, "repeat");
  }

  /* The lines of a screen, and (when it's moving) the band of light
     that rolls down it */
  function drawScreen(now, rolling) {
    ctx.fillStyle = screenLines;
    ctx.fillRect(0, 0, W, H);

    if (!rolling) return;

    const top = (now * 0.07) % (H + ROLL_HEIGHT * 2) - ROLL_HEIGHT;
    const light = ctx.createLinearGradient(0, top, 0, top + ROLL_HEIGHT);

    light.addColorStop(0, "rgba(255, 255, 255, 0)");
    light.addColorStop(0.5, "rgba(255, 255, 255, 0.07)");
    light.addColorStop(1, "rgba(255, 255, 255, 0)");
    ctx.fillStyle = light;
    ctx.fillRect(0, top, W, ROLL_HEIGHT);
  }

  /* All the way: the whole hidden picture, with everything that's wrong with it */
  function drawWhole(now) {
    if (!screenLines) makePatterns();

    /* Calm, or switched off: the picture, still */
    if (isCalm() || !DISTORTION.amount) {
      if (full.stale) {
        drawHidden();
        drawScreen(now, false);
        full.stale = false;
      }

      return;
    }

    /* About thirty pictures a second is plenty */
    if (!full.stale && !full.kick && now - full.drawn < 30) return;

    /* A storm when the wipe lands, on a beat, and every few seconds by itself */
    if (!full.settled || now > full.nextStorm) {
      full.storm = now + rand(250, 650);
      full.nextStorm = now + rand(2500, 7000) / DISTORTION.amount;

      if (!full.settled || Math.random() < 0.4) {
        full.sway = full.storm;
        full.swing = rand(5, 16);
      }

      full.settled = true;
    }

    if (full.kick) {
      full.storm = Math.max(full.storm, now + 90 + 40 * full.kick);
      full.jolt = rand(2, 2 + 2 * full.kick) * (Math.random() < 0.5 ? -1 : 1);
      full.kick = 0;
    }

    const stormy = now < full.storm;
    const chance = (stormy ? 0.8 : 0.07) * DISTORTION.amount;

    for (let i = stormy ? 3 : 1; i > 0; i -= 1) {
      if (Math.random() < chance && full.faults.length < 40) addFault(now);
    }

    full.faults = full.faults.filter((fault) => fault.until > now);

    /* The picture itself: knocked sideways on a beat, swaying in a storm */
    ctx.save();
    ctx.translate(full.jolt, 0);
    drawHidden();
    ctx.restore();
    full.jolt = 0;

    if (now < full.sway) {
      const band = grid.h * 2;

      for (let y = 0; y < H; y += band) {
        strip(hidden, hiddenMap, 0, y, W, band + 1, full.swing * Math.sin(now / 90 + y / 46));
      }
    }

    full.faults.forEach((fault) => {
      ctx.save();
      paintFault[fault.kind](fault);
      ctx.restore();
    });

    drawScreen(now, true);

    full.drawn = now;
    full.stale = false;
  }

  /* Text and the player change colour as the wipe passes under them:
     each gets the class "on-art" while the hidden picture is behind it */
  function markOver() {
    const box = art.getBoundingClientRect();

    over.forEach((el) => {
      const at = el.getBoundingClientRect();
      const x = (at.left + at.width / 2 - box.left) * (W / box.width);
      const y = (at.top + at.height / 2 - box.top) * (H / box.height);
      const row = Math.floor((y - grid.y) / grid.h);

      el.classList.toggle("on-art", Math.abs(x - full.x) <= wipeReach(row));
    });
  }

  /* Runs the full reveal. Returns true while it owns the canvas. */
  function takeover(now) {
    if (!full.on && full.amount === 0) return false;

    const step = (now - full.last) / (full.on ? FULL_REVEAL_MS : -FULL_RETREAT_MS);

    full.amount = clamp(full.amount + step, 0, 1);
    full.last = now;

    /* Once the picture has settled there's nothing left to mark */
    if (hiddenMap && (full.amount < 1 || full.stale)) markOver();

    /* Pulled all the way back: hand the canvas over to the cursor glitch */
    if (full.amount === 0) {
      ctx.clearRect(0, 0, W, H);
      dirty = null;
      return false;
    }

    /* Still waiting for the hidden picture to download */
    if (!hiddenMap) return true;

    if (full.amount >= 1) {
      drawWhole(now);
    } else {
      full.settled = false;
      full.faults = [];
      drawWipe();
    }

    dirty = { x: 0, y: 0, w: W, h: H };

    return true;
  }

  /* ----- The loop ----- */

  /* Follows the music: louder moments swell the glitch, beats set off blips */
  function listen(now) {
    const sound = sense(now);

    energy = Math.max(sound ? sound.punch : 0, energy * 0.85);

    if (
      !sound ||
      !sound.beat ||
      isCalm() ||
      now - lastKick < 240 ||
      Math.random() >= GLITCH.beat * (0.5 + sound.punch * 0.5)
    ) {
      return;
    }

    lastKick = now;

    if (full.on) {
      full.kick = 2 + Math.round(sound.punch * 4);
    } else {
      const spot = somewhereVisible();

      blip(now, spot.x, spot.y, 0.35 + sound.punch * 0.65);
    }
  }

  function update(now) {
    listen(now);

    if (takeover(now)) return;

    /* Old cells go; the glitch characters that stay change every tick */
    for (const [key, cell] of cells) {
      if (cell.until <= now) {
        cells.delete(key);
      } else if (cell.kind === CHAR) {
        cell.text = glitchPair();
      }
    }

    tears = tears.filter((tear) => tear.until > now);
    bigs = bigs.filter((big) => big.until > now);

    /* On a phone the glitch follows a finger held on the art */
    const touching = pointer.inside && (!phone.matches || pointer.down);

    if (touching && !pointer.quiet && linkFade > 0.02) glitchAtPointer(now);

    if (GLITCH.ambient && !isCalm() && now >= nextAmbient) {
      const spot = somewhereVisible();

      blip(now, spot.x, spot.y, rand(0.4, 0.9));
      nextAmbient = now + rand(2500, 8000);
    }

    draw();
  }

  function frame(now) {
    if (grid && now - lastTick >= tickMs()) {
      lastTick = now;
      locate();
      update(now);
    }

    requestAnimationFrame(frame);
  }

  /* ----- Start ----- */

  hidden.addEventListener("load", () => {
    if (W) hiddenMap = coverMap(hidden.naturalWidth, hidden.naturalHeight);
  });

  hidden.src = REVEAL_SRC;

  if (art.complete && art.naturalWidth) {
    measure();
  } else {
    art.addEventListener("load", measure, { once: true });
  }

  new ResizeObserver(measure).observe(art);

  requestAnimationFrame(frame);

  return {
    /* Fills the page with the hidden art, or lets it go */
    setFull(on) {
      if (on === full.on) return;

      full.on = on;
      full.last = performance.now();
      full.stale = true;

      if (on) {
        /* A fresh wipe starts at the cursor (or the middle of the screen)
           and has to reach the furthest corner of what's in view */
        if (full.amount === 0) {
          const box = art.getBoundingClientRect();
          const top = Math.max(0, -box.top);
          const bottom = Math.min(H, window.innerHeight - box.top);

          full.x = pointer.inside ? pointer.x : window.innerWidth / 2 - box.left;
          full.y = pointer.inside ? pointer.y : (top + bottom) / 2;
          full.far = Math.max(
            Math.hypot(full.x, full.y - top),
            Math.hypot(W - full.x, full.y - top),
            Math.hypot(full.x, bottom - full.y),
            Math.hypot(W - full.x, bottom - full.y)
          );
          full.ragged = Float32Array.from({ length: 256 }, Math.random);
        }

        clearGlitch();
      }

      showFade();
    },

    /* A burst of glitches across the page, e.g. when the song changes */
    burst() {
      if (!grid || full.on || isCalm()) return;

      const now = performance.now();

      for (let i = 0; i < 6; i += 1) {
        const spot = somewhereVisible();

        blip(now, spot.x, spot.y, rand(0.7, 1));
      }
    }
  };
}

/* ---------------------------------------------------------------------
 * 4. Text glitch
 * --------------------------------------------------------------------- */

/*
 * Text marked data-glitch scrambles while the mouse is over it.
 * style.css adds the torn red and dark copies (it reads data-text).
 * hold(true) keeps everything glitching, for the full reveal.
 */
function createTextGlitch() {
  const items = Array.from(document.querySelectorAll("[data-glitch]")).map((el) => {
    const original = el.textContent.trim();
    let timer = 0;
    let hovered = false;
    let held = false;

    function paint(text) {
      el.textContent = text;
      el.dataset.text = text;
    }

    function refresh() {
      const on = hovered || held;

      if (on && !timer) {
        el.classList.add("is-glitching");

        timer = window.setInterval(() => {
          paint(scramble(original, hovered ? 0.18 : 0.1));
        }, TEXT_GLITCH_INTERVAL_MS);
      } else if (!on && timer) {
        window.clearInterval(timer);
        timer = 0;
        el.classList.remove("is-glitching");
        paint(original);
      }
    }

    paint(original);

    el.addEventListener("mouseenter", () => {
      hovered = true;
      refresh();
    });

    el.addEventListener("mouseleave", () => {
      hovered = false;
      refresh();
    });

    return {
      hold(on) {
        held = on;
        refresh();
      }
    };
  });

  return {
    hold(on) {
      items.forEach((item) => item.hold(on));
    }
  };
}

/* Links scramble for a moment on hover, then settle from left to right */
function decodeOnHover(link) {
  const original = link.textContent.trim();
  const chars = Array.from(original);
  let timer = 0;

  link.textContent = original;

  link.addEventListener("mouseenter", () => {
    if (timer) return;

    let settled = 0;

    /* Hold the width so the link doesn't wobble out from under the cursor */
    link.style.width = `${link.offsetWidth}px`;

    timer = window.setInterval(() => {
      settled += 1;

      if (settled >= chars.length) {
        window.clearInterval(timer);
        timer = 0;
        link.textContent = original;
        link.style.width = "";
        return;
      }

      link.textContent =
        chars.slice(0, settled).join("") +
        scramble(chars.slice(settled).join(""), 0.7);
    }, 34);
  });
}

/* The tab title scrambles every few seconds, and much more while deleted */
function glitchTitle(page) {
  const [shortest, longest] = TITLE_GLITCH_GAP_MS;

  function burst() {
    let frames = randInt(4, 9);

    const timer = window.setInterval(() => {
      frames -= 1;

      if (frames > 0) {
        document.title = scramble(TITLE_TEXT, page.deleted ? 0.8 : 0.45);
        return;
      }

      window.clearInterval(timer);
      document.title = page.deleted ? scramble(TITLE_TEXT, 0.5) : TITLE_TEXT;
      wait();
    }, 70);
  }

  function wait() {
    window.setTimeout(
      burst,
      page.deleted ? rand(200, 800) : rand(shortest, longest)
    );
  }

  document.title = TITLE_TEXT;
  wait();
}

/* ---------------------------------------------------------------------
 * 5. Beat sensor
 *
 * Listens to the music so the glitch can move with it. It taps the
 * sound with captureStream(), which leaves normal playback untouched.
 * Only Chrome and Edge have that; elsewhere this returns null and the
 * glitch simply doesn't react to the music.
 * --------------------------------------------------------------------- */

const BEAT_JUMP = 1.5;      // how many times its usual strength the bass must reach
const BEAT_FLOOR = 1e-5;    // ignore jumps in near-silence

function createBeatSensor(audio) {
  if (typeof audio.captureStream !== "function") return null;

  let context = null;
  let analyser = null;
  let spectrum = null;      // loudness of each frequency band, in decibels
  let source = null;        // the tap on the song that's playing
  let usual = 0;            // how strong the bass has been lately
  let previous = 0;
  let lastBeat = 0;

  /* Each song needs a fresh tap */
  audio.addEventListener("emptied", () => {
    if (source) source.disconnect();

    source = null;
  });

  audio.addEventListener("playing", () => {
    if (source) return;

    try {
      if (!context) {
        context = new AudioContext();
        analyser = context.createAnalyser();
        analyser.fftSize = 2048;
        analyser.smoothingTimeConstant = 0;
        spectrum = new Float32Array(analyser.frequencyBinCount);

        /* A silent path to the speakers keeps the analyser running */
        const silent = context.createGain();

        silent.gain.value = 0;
        analyser.connect(silent);
        silent.connect(context.destination);
      }

      if (context.state === "suspended") context.resume();

      source = context.createMediaStreamSource(audio.captureStream());
      source.connect(analyser);
    } catch (error) {
      source = null;
    }
  });

  return {
    /* { beat: true on a hit, punch: 0-1 how far above its usual strength the bass is } */
    read(now) {
      if (audio.paused || !source) return null;

      analyser.getFloatFrequencyData(spectrum);

      /* Add up the power between 40 and 200 Hz, where kicks and 808s live */
      const bandHz = context.sampleRate / analyser.fftSize;
      let bass = 0;

      for (let i = Math.round(40 / bandHz); i <= Math.round(200 / bandHz); i += 1) {
        bass += Math.pow(10, spectrum[i] / 10);
      }

      /* A beat is the bass jumping well above its usual strength */
      const ratio = usual > 0 ? bass / usual : 0;
      const beat =
        bass > BEAT_FLOOR &&
        ratio > BEAT_JUMP &&
        bass > previous &&
        now - lastBeat > 220;

      if (beat) lastBeat = now;

      usual += (bass - usual) * 0.07;
      previous = bass;

      return { beat, punch: clamp((ratio - 1) / 2, 0, 1) };
    }
  };
}

/* ---------------------------------------------------------------------
 * 6. Music player
 * The cassette deck at the right of the page. The deck itself (how it
 * looks, its keys, the tape noises) is a ready-made part, <wm-501>, kept
 * in walkman.js. This section gives it the songs and joins it to the
 * rest of the page.
 * --------------------------------------------------------------------- */

const VOLUME_KEY = "deletee:volume";

/* The deck lies on its side (style.css), so the labels that pop up on it
   are turned back upright. They live inside the deck, out of reach of
   style.css, so they're handed to it here. */
const DECK_LABELS = `
  .key::after, .mute::after, .wheel::after {
    transform: translateX(-100%) rotate(90deg);
    transform-origin: 100% 50%;
  }

  .notice {
    max-width: 56%;
    transform: translate(-50%, -50%) rotate(90deg);
  }
`;

/*
 * Sets up the deck. `onTrack(track, isFirst)` is called whenever a song
 * is put on. Nothing loads until load() is called.
 */
function createDeck({ onTrack }) {
  const deck = document.getElementById("deck");

  /* If walkman.js didn't load there's no deck, but the page still works */
  if (!deck || !deck.audio) {
    return { audio: new Audio(), load() {}, setRate() {} };
  }

  const audio = deck.audio;
  const labels = document.createElement("style");

  labels.textContent = DECK_LABELS;
  deck.shadowRoot.append(labels);

  let started = false;      // has playback ever begun?
  let rate = 1;
  let failures = 0;         // songs in a row that wouldn't load
  let isFirst = true;

  /* ----- Songs ----- */

  deck.addEventListener("trackchange", (event) => {
    const track = PLAYLIST[event.detail.index];

    describeToSystem(track);
    onTrack(track, isFirst);
    isFirst = false;
  });

  audio.addEventListener("playing", () => {
    failures = 0;

    if (!started) {
      started = true;
      stopWaitingForFirstTouch();
    }
  });

  /* A song that won't load is skipped, unless none of them will */
  audio.addEventListener("error", () => {
    failures += 1;

    if (failures >= PLAYLIST.length) return;

    deck.select((deck.index + 1) % PLAYLIST.length);

    if (started) deck.start();
  });

  /* A newly loaded song starts at normal speed, so set the speed again */
  function applyRate() {
    audio.preservesPitch = rate === 1;
    audio.playbackRate = rate;
  }

  audio.addEventListener("loadedmetadata", applyRate);

  /* ----- Volume (remembered between visits) ----- */

  function rememberVolume() {
    try {
      localStorage.setItem(VOLUME_KEY, JSON.stringify({
        volume: Math.round(deck.volume * 100),
        muted: deck.muted
      }));
    } catch (error) {
      /* Storage can be switched off; the volume just won't be remembered */
    }
  }

  function recallVolume() {
    try {
      const saved = JSON.parse(localStorage.getItem(VOLUME_KEY));

      if (saved && isFinite(saved.volume)) {
        return {
          volume: clamp(saved.volume, 0, 100),
          muted: Boolean(saved.muted)
        };
      }
    } catch (error) {
      /* fall through */
    }

    return { volume: STARTING_VOLUME, muted: false };
  }

  const saved = recallVolume();

  deck.volume = saved.volume / 100;
  deck.muted = saved.muted;
  deck.changeVolume();

  audio.addEventListener("volumechange", rememberVolume);

  /* ----- Reels -----
     They turn while a song plays and spin fast while the tape winds to
     another song, unless the page is being calm. */

  const reels = deck.shadowRoot.querySelector(".motion");

  function setReels() {
    reels.checked = !isCalm();
    deck.syncReels();
  }

  reducedMotion.addEventListener("change", setReels);
  setReels();

  /* ----- First touch -----
     Browsers block autoplay, so the music starts on the first click or
     key press anywhere outside the deck (the deck handles its own). */

  const firstTouchEvents = ["pointerdown", "keydown", "touchstart"];

  function onFirstTouch(event) {
    if (!started && !deck.contains(event.target)) deck.start();
  }

  function stopWaitingForFirstTouch() {
    firstTouchEvents.forEach((name) => {
      window.removeEventListener(name, onFirstTouch);
    });
  }

  firstTouchEvents.forEach((name) => {
    window.addEventListener(name, onFirstTouch, { passive: true });
  });

  /* ----- Media keys and the system's "now playing" panel ----- */

  function describeToSystem(track) {
    if (!("mediaSession" in navigator)) return;

    try {
      navigator.mediaSession.metadata = new MediaMetadata({
        title: track.title,
        artist: track.artist,
        artwork: [{ src: track.cover }]
      });
    } catch (error) {
      /* not supported */
    }
  }

  if ("mediaSession" in navigator) {
    const actions = {
      play: () => deck.start(),
      pause: () => audio.pause(),
      nexttrack: () => deck.skip(1),
      previoustrack: () => deck.skip(-1),
      seekto: (details) => {
        if (isFinite(details.seekTime)) audio.currentTime = details.seekTime;
      }
    };

    Object.entries(actions).forEach(([action, handler]) => {
      try {
        navigator.mediaSession.setActionHandler(action, handler);
      } catch (error) {
        /* this browser doesn't offer that key */
      }
    });
  }

  return {
    audio,

    /* Puts the songs in the deck, ready to play */
    load() {
      deck.tracks = PLAYLIST.map(({ src, title, artist }) => ({ src, title, artist }));
    },

    /* Slows the music down (and drops its pitch); 1 is normal */
    setRate(value) {
      rate = value;
      applyRate();
    }
  };
}

/* ---------------------------------------------------------------------
 * 7. Lyrics
 * --------------------------------------------------------------------- */

/* Reads .lrc text into [{ time, text }], earliest first */
function parseLRC(text) {
  const lines = [];

  text.split(/\r?\n/).forEach((raw) => {
    const stamps = Array.from(raw.matchAll(/\[(\d+):(\d+(?:\.\d+)?)\]/g));
    const words = raw.replace(/\[[^\]]*\]/g, "").trim();

    stamps.forEach((stamp) => {
      lines.push({
        time: Number(stamp[1]) * 60 + Number(stamp[2]),
        text: words
      });
    });
  });

  return lines.sort((a, b) => a.time - b.time);
}

/* A song's timed lyrics, from its .lrc file ([] if it has none) */
async function loadLyrics(track) {
  if (!track.lyrics) return [];

  try {
    const response = await fetch(track.lyrics, { cache: "no-cache" });

    return response.ok ? parseLRC(await response.text()) : [];
  } catch (error) {
    return [];
  }
}

/* Types the current line out on the left, in time with `audio` */
function createLyrics(audio) {
  const box = document.getElementById("lyrics");

  let lines = [];
  let current = -1;
  let loadId = 0;
  let typing = null;

  function clear() {
    if (typing) typing.cancel();

    typing = null;
    current = -1;
    box.replaceChildren();
  }

  /* Types `text` into `element`: each character flickers through a few
     glitch characters before it settles */
  function typeLine(element, text, duration) {
    const chars = Array.from(text);
    const perChar = clamp(duration / Math.max(chars.length, 1), 18, LYRIC_TYPE_MS);
    let settled = 0;
    let step = 0;
    let last = 0;
    let cancelled = false;

    function frame(now) {
      if (cancelled) return;

      if (now - last >= perChar / (LYRIC_SCRAMBLE_STEPS + 1)) {
        last = now;
        step += 1;

        if (step > LYRIC_SCRAMBLE_STEPS) {
          step = 0;
          settled += 1;
        }

        if (settled >= chars.length) {
          element.textContent = text;
          element.classList.remove("typing");
          return;
        }

        element.textContent =
          chars.slice(0, settled).join("") +
          (chars[settled].trim() ? randChar() : "");
        element.classList.add("typing");
      }

      requestAnimationFrame(frame);
    }

    requestAnimationFrame(frame);

    return {
      cancel() {
        cancelled = true;
        element.textContent = text;
        element.classList.remove("typing");
      }
    };
  }

  function show(i) {
    if (typing) typing.cancel();

    /* Older lines age and eventually drop off the top */
    Array.from(box.children).forEach((element) => {
      const age = Number(element.dataset.age || 0) + 1;

      element.dataset.age = String(age);

      if (age > LYRIC_HISTORY) element.remove();
    });

    const line = lines[i];

    /* A timestamp with no words is a pause in the singing */
    if (!line.text) return;

    const element = document.createElement("div");

    element.className = "lyric-line";
    element.dataset.age = "0";
    box.appendChild(element);

    const next = lines[i + 1];
    const duration = next ? (next.time - line.time) * 1000 * 0.7 : 3000;

    typing = typeLine(element, line.text, duration);
  }

  function update() {
    if (lines.length) {
      const time = audio.currentTime;
      let i = -1;

      /* The last line whose time has come */
      while (i + 1 < lines.length && lines[i + 1].time <= time) i += 1;

      if (i !== current) {
        /* A jump (seek or new song) starts the history over */
        if (i !== current + 1) clear();

        current = i;

        if (i >= 0) show(i);
      }
    }

    requestAnimationFrame(update);
  }

  requestAnimationFrame(update);

  return {
    async load(track) {
      const id = ++loadId;

      clear();
      lines = [];

      const found = await loadLyrics(track);

      /* A newer song was picked while this one was loading */
      if (id !== loadId) return;

      clear();
      lines = found;
    }
  };
}

/* ---------------------------------------------------------------------
 * 8. Scary sound
 * Plays while the hidden art fills the page. It's generated in the
 * browser: a low drone that slowly opens and closes, with something
 * breathing over it.
 * --------------------------------------------------------------------- */

function createScarySound() {
  let context = null;
  let master = null;       // everything plays through this, so it can fade as one
  let running = [];        // sounds that keep going until stopped

  function noise(seconds) {
    const buffer = context.createBuffer(
      1,
      Math.floor(context.sampleRate * seconds),
      context.sampleRate
    );
    const data = buffer.getChannelData(0);

    for (let i = 0; i < data.length; i += 1) {
      data[i] = Math.random() * 2 - 1;
    }

    return buffer;
  }

  function silence(output, sounds) {
    sounds.forEach((sound) => {
      try {
        sound.stop();
      } catch (error) {
        /* already stopped */
      }
    });

    output.disconnect();
  }

  function start() {
    if (!context) context = new AudioContext();
    if (context.state === "suspended") context.resume();

    if (master) silence(master, running);

    const now = context.currentTime;

    master = context.createGain();
    master.gain.setValueAtTime(0.0001, now);
    master.gain.exponentialRampToValueAtTime(0.9, now + 0.05);
    master.connect(context.destination);

    /* 1. A low drone, slowly opening and closing */
    const droneFilter = context.createBiquadFilter();
    const droneGain = context.createGain();
    const sweep = context.createOscillator();
    const sweepDepth = context.createGain();

    droneFilter.type = "lowpass";
    droneFilter.frequency.value = 320;
    droneFilter.Q.value = 6;
    sweep.frequency.value = 0.13;
    sweepDepth.gain.value = 180;
    sweep.connect(sweepDepth).connect(droneFilter.frequency);
    sweep.start(now);

    droneGain.gain.setValueAtTime(0.0001, now);
    droneGain.gain.exponentialRampToValueAtTime(0.35, now + 0.3);
    droneFilter.connect(droneGain).connect(master);

    const droneNotes = [55, 58.27, 82.41, 87.31].map((frequency) => {
      const note = context.createOscillator();

      note.type = "sawtooth";
      note.frequency.value = frequency;
      note.detune.value = rand(-7, 7);
      note.connect(droneFilter);
      note.start(now);

      return note;
    });

    /* 2. Breathing: quiet noise that swells and fades */
    const breath = context.createBufferSource();
    const breathFilter = context.createBiquadFilter();
    const breathGain = context.createGain();
    const swell = context.createOscillator();
    const swellDepth = context.createGain();

    breath.buffer = noise(4);
    breath.loop = true;
    breathFilter.type = "bandpass";
    breathFilter.frequency.value = 700;
    breathFilter.Q.value = 1.2;
    breathGain.gain.value = 0.04;
    swell.frequency.value = 0.22;
    swellDepth.gain.value = 0.035;
    swell.connect(swellDepth).connect(breathGain.gain);
    breath.connect(breathFilter).connect(breathGain).connect(master);
    breath.start(now);
    swell.start(now);

    running = [sweep, breath, swell, ...droneNotes];
  }

  function stop() {
    if (!context || !master) return;

    const fading = master;
    const sounds = running;
    const now = context.currentTime;

    master = null;
    running = [];

    fading.gain.cancelScheduledValues(now);
    fading.gain.setValueAtTime(fading.gain.value, now);
    fading.gain.exponentialRampToValueAtTime(0.0001, now + 0.8);

    window.setTimeout(() => silence(fading, sounds), 900);
  }

  return { start, stop };
}

/* ---------------------------------------------------------------------
 * 9. Start
 * --------------------------------------------------------------------- */

function init() {
  const page = { deleted: false };

  const player = createDeck({
    onTrack(track, isFirst) {
      lyrics.load(track);

      /* The page glitches when the song changes */
      if (!isFirst) field.burst();
    }
  });
  const lyrics = createLyrics(player.audio);
  const sensor = GLITCH.beat > 0 ? createBeatSensor(player.audio) : null;

  const field = createGlitchField({
    canvas: document.getElementById("reveal-layer"),
    art: document.getElementById("ascii-image"),
    links: document.querySelector(".social-links"),
    quiet: "wm-501",
    over: document.querySelectorAll(".social-links, .girl-textbox, .loved-message, #lyrics, wm-501"),
    sense: (now) => (sensor ? sensor.read(now) : null)
  });
  const text = createTextGlitch();
  const scary = createScarySound();

  document.querySelectorAll(".social-links a").forEach(decodeOnHover);
  glitchTitle(page);
  player.load();

  /* style.css holds its own animation back while body has the class "calm" */
  const setCalm = () => document.body.classList.toggle("calm", isCalm());

  reducedMotion.addEventListener("change", setCalm);
  setCalm();

  /* Delete / Backspace fills the page with the hidden art; again, or Escape, undoes it */

  function setDeleted(on) {
    if (on === page.deleted) return;

    page.deleted = on;
    document.body.classList.toggle("deleted", on);

    field.setFull(on);
    player.setRate(on ? SCARY_MUSIC_RATE : 1);

    text.hold(on);

    if (on) {
      scary.start();
    } else {
      scary.stop();
    }
  }

  window.addEventListener("keydown", (event) => {
    if (event.key === "Escape") {
      setDeleted(false);
      return;
    }

    if (event.key !== "Delete" && event.key !== "Backspace") return;
    if (event.repeat) return;

    /* Leave real typing alone */
    const target = event.target;

    if (
      target &&
      (target.isContentEditable ||
        target.tagName === "TEXTAREA" ||
        (target.tagName === "INPUT" && target.type === "text"))
    ) {
      return;
    }

    event.preventDefault();
    setDeleted(!page.deleted);
  });
}

/* index.html loads this file with "defer", so the page is ready by now */
init();
