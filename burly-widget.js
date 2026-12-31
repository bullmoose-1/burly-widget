// Burly widget for Scriptable.
// Medium is 127x59 and small is 59x59, both displayed at 8x.
// The status and empty energy track are baked into each scene; the percentage is live.
// The phone picks the time of day in America/Phoenix, picks the activity,
// and draws the energy fill onto the empty bar.

const BASE = "https://raw.githubusercontent.com/bullmoose-1/burly-widget/main/";
const TZ = "America/Phoenix";
const SCALE = 8;
const FRESH_MS = 3 * 60 * 60 * 1000;
const REFRESH_MIN = 15;
// grokbot:// is the scheme used by Grok Bot links. Set to "" to disable tapping.
const TAP_URL = "grokbot://";

const ACTS = ["napping", "sorting-mail", "working", "eating"];
const DEFAULT_ACT = {
  morning: "sorting-mail",
  midday: "working",
  sunset: "eating",
  night: "napping",
};

// Inner energy meters on the native art grid. Space is reserved for "100%".
const MEDIUM = { width: 127, height: 59, x: 80, y: 50, w: 16, h: 6, textX: 100, textY: 48 };
const SMALL = { width: 59, height: 59, x: 12, y: 51, w: 17, h: 5, textX: 32, textY: 50 };
const RED = new Color("#d85b48");
const REDD = new Color("#a83e35");
const CREAM = new Color("#f7e6bf");

// Pixeloid Sans 9, thresholded to native pixels to avoid anti-aliasing.
const PERCENT_GLYPHS = {
  "0": [
    ".###.",
    "#...#",
    "#...#",
    "#.#.#",
    "#...#",
    "#...#",
    ".###."
  ],
  "1": [
    "###..",
    "..#..",
    "..#..",
    "..#..",
    "..#..",
    "..#..",
    "#####"
  ],
  "2": [
    ".###.",
    "#...#",
    "....#",
    "...#.",
    "..#..",
    ".#...",
    "#####"
  ],
  "3": [
    ".###.",
    "#...#",
    "....#",
    "..##.",
    "....#",
    "#...#",
    ".###."
  ],
  "4": [
    "...#.",
    "..##.",
    ".#.#.",
    "#..#.",
    "#####",
    "...#.",
    "...#."
  ],
  "5": [
    "#####",
    "#....",
    "#....",
    "####.",
    "....#",
    "#...#",
    ".###."
  ],
  "6": [
    ".###.",
    "#...#",
    "#....",
    "####.",
    "#...#",
    "#...#",
    ".###."
  ],
  "7": [
    "#####",
    "....#",
    "....#",
    "...#.",
    "..#..",
    ".#...",
    "#...."
  ],
  "8": [
    ".###.",
    "#...#",
    "#...#",
    ".###.",
    "#...#",
    "#...#",
    ".###."
  ],
  "9": [
    ".###.",
    "#...#",
    "#...#",
    ".####",
    "....#",
    "#...#",
    ".###."
  ],
  "%": [
    "##..#",
    "##..#",
    "...#.",
    "..#..",
    ".#...",
    "#..##",
    "#..##"
  ]
};

const fm = FileManager.local();
const DIR = fm.joinPath(fm.documentsDirectory(), "burly-widget");
if (!fm.fileExists(DIR)) fm.createDirectory(DIR, true);

function cachePath(name) {
  return fm.joinPath(DIR, name === "status.json" ? name : "v9-" + name);
}

function phoenixHour(date) {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone: TZ,
    hour: "numeric",
    hourCycle: "h23",
  }).formatToParts(date);
  const hour = parts.find((p) => p.type === "hour");
  return parseInt(hour.value, 10) % 24;
}

function timeBucket(date) {
  const h = phoenixHour(date);
  if (h >= 5 && h <= 10) return "morning";
  if (h >= 11 && h <= 16) return "midday";
  if (h >= 17 && h <= 19) return "sunset";
  return "night";
}

async function download(path) {
  const req = new Request(BASE + path + "?t=" + Date.now());
  req.timeoutInterval = 15;
  const data = await req.load();
  const code = req.response && req.response.statusCode;
  if (code && code !== 200) throw new Error("HTTP " + code);
  if (!data || data.getBytes().length < 2) throw new Error("empty");
  return data;
}

async function loadStatus() {
  const cached = cachePath("status.json");
  try {
    const data = await download("status.json");
    const parsed = JSON.parse(data.toRawString());
    fm.write(cached, data);
    return parsed;
  } catch (e) {
    if (fm.fileExists(cached)) {
      try {
        return JSON.parse(fm.readString(cached));
      } catch (e2) {}
    }
    return null;
  }
}

async function loadTile(folder, name) {
  const cacheName = folder + "-" + name;
  const cached = cachePath(cacheName);
  try {
    const data = await download(folder + "/" + name);
    Image.fromData(data); // reject a bad download before it replaces the cache
    fm.write(cached, data);
    return Image.fromData(data);
  } catch (e) {
    if (fm.fileExists(cached)) {
      try {
        return Image.fromData(fm.read(cached));
      } catch (e2) {}
    }
    return null;
  }
}

function chooseActivity(status, bucket, nowMs) {
  if (status && ACTS.indexOf(status.activity) !== -1 && status.updated) {
    const t = Date.parse(status.updated);
    if (!isNaN(t) && Math.abs(nowMs - t) < FRESH_MS) return status.activity;
  }
  return DEFAULT_ACT[bucket];
}

function energyOf(status) {
  if (!status || typeof status.energy !== "number" || isNaN(status.energy)) return null;
  return Math.max(0, Math.min(1, status.energy));
}

function drawEnergy(ctx, energy, layout) {
  if (energy == null) return;
  const pct = Math.round(Math.max(0, Math.min(1, energy)) * 100);
  const fill = Math.round(layout.w * pct / 100);
  const s = SCALE;
  if (fill > 0) {
    ctx.setFillColor(RED);
    ctx.fillRect(new Rect(layout.x * s, layout.y * s, fill * s, (layout.h - 1) * s));
    ctx.setFillColor(REDD);
    ctx.fillRect(new Rect(layout.x * s, (layout.y + layout.h - 1) * s, fill * s, s));
  }

  ctx.setFillColor(CREAM);
  const text = String(pct) + "%";
  for (let i = 0; i < text.length; i++) {
    const glyph = PERCENT_GLYPHS[text[i]];
    for (let y = 0; y < glyph.length; y++) {
      const row = glyph[y];
      let x = 0;
      while (x < row.length) {
        if (row[x] !== "#") {
          x++;
          continue;
        }
        const start = x;
        while (x < row.length && row[x] === "#") x++;
        ctx.fillRect(new Rect(
          (layout.textX + i * 6 + start) * s,
          (layout.textY + y) * s,
          (x - start) * s,
          s
        ));
      }
    }
  }
}

function compose(tile, energy, small) {
  const layout = small ? SMALL : MEDIUM;
  const ctx = new DrawContext();
  ctx.opaque = false;
  ctx.respectScreenScale = false;
  const width = layout.width * SCALE;
  const height = layout.height * SCALE;
  ctx.size = new Size(width, height);
  ctx.drawImageInRect(tile, new Rect(0, 0, width, height));
  drawEnergy(ctx, energy, layout);
  return ctx.getImage();
}

async function build() {
  const now = new Date();
  const small = config.widgetFamily === "small";
  const bucket = timeBucket(now);
  const status = await loadStatus();
  let energy = energyOf(status);
  const energyCache = cachePath("energy.txt");
  if (energy == null) {
    if (fm.fileExists(energyCache)) {
      const v = parseFloat(fm.readString(energyCache));
      if (!isNaN(v)) energy = Math.max(0, Math.min(1, v));
    }
  } else {
    fm.writeString(energyCache, String(energy));
  }

  const activity = chooseActivity(status, bucket, now.getTime());
  const name = bucket + "-" + activity + ".png";
  const tile = await loadTile(small ? "tiles-small" : "tiles", name);

  const widget = new ListWidget();
  widget.setPadding(0, 0, 0, 0);
  widget.refreshAfterDate = new Date(now.getTime() + REFRESH_MIN * 60 * 1000);
  if (TAP_URL) widget.url = TAP_URL;

  if (!tile) {
    widget.backgroundColor = new Color("#f7e6bf");
    const label = widget.addText("burly");
    label.font = Font.boldSystemFont(16);
    label.textColor = new Color("#3a2a22");
    label.centerAlignText();
    return widget;
  }
  widget.backgroundImage = compose(tile, energy, small);
  return widget;
}

const widget = await build();
if (config.runsInWidget) {
  Script.setWidget(widget);
} else if (config.widgetFamily === "small") {
  await widget.presentSmall();
} else {
  await widget.presentMedium();
}
Script.complete();
