// Burly widget for Scripting. Shared by widget.tsx and the in-app preview.
// v12 (Jan 2, 2027): Buck's v12 art. Full-scene tiles with no bottom bar; only the battery and %
// are drawn, top-right on small and medium. Scenes follow America/Phoenix time of day.
// The % is weekly Grok usage used, from status.json.
import { Image, ZStack, Widget, fetch, Text } from "scripting";

const BASE = "https://raw.githubusercontent.com/bullmoose-1/burly-widget/main/";
// America/Phoenix is UTC-7 all year.
const PHOENIX_OFFSET_MS = 7 * 60 * 60 * 1000;
const SLOT_MS = 30 * 60 * 1000;
// grokbot:// is the scheme used by Grok Bot links. Set to "" to disable tapping.
const TAP_URL = "grokbot://";

// Built from /workspace/creative/burly-pixel-32/v12/SCHEDULE.md.
// Phoenix time slot -> tile filename, the same in v12-small/ and v12-medium/.
// "13" covers 1:00-1:59 PM. "13:00" covers 1:00-1:29 PM; "13:30" covers 1:30-1:59 PM.
// A half-hour entry wins over its hour entry. Padded hours ("01", "01:30") also work.
// To add a scene, put its tiles in widget-assets/v12-small/ and v12-medium/, add a table entry,
// and run publish_widget.py (it publishes every tile listed here). One entry per line.
// A filename uses METER_COLORS below (default #241810). For a different color, write the entry as
// "13:30": { file: "new-scene.png", meter: "#ffffff" }. Up to 48 half-hour slots are supported.
type SlotEntry = string | { file: string; meter: "#241810" | "#ffffff" };
const SCENE_SLOTS: Record<string, SlotEntry> = {
  "0": "night-creek-night.png",
  "1": "napping-night.png",
  "2": "napping-night.png",
  "3": "midnight-snack-night.png",
  "4": "midnight-snack-night.png",
  "5": "dawn-day.png",
  "6": "dawn-day.png",
  "7": "fishing-day.png",
  "8": "sniffing-day.png",
  "9": "standing-day.png",
  "10": "mail-day.png",
  "11": "eating-pear-day.png",
  "12": "steak-day.png",
  "13": "lounging-day.png",
  "14": "lounging-day.png",
  "15": "swimming-day.png",
  "16": "swimming-day.png",
  "17": "watermelon-day.png",
  "18": "steak-day.png",
  "19": "dusk-porch-day.png",
  "20": "dusk-porch-day.png",
  "21": "stargazing-night.png",
  "22": "stargazing-night.png",
  "23": "night-creek-night.png",
};
// White meter ink on these scenes; near-black #241810 everywhere else (v12 SCHEDULE.md).
const METER_COLORS: Record<string, string> = {
  "dawn-day.png": "#241810",
  "fishing-day.png": "#241810",
  "sniffing-day.png": "#ffffff",
  "standing-day.png": "#241810",
  "mail-day.png": "#241810",
  "eating-pear-day.png": "#241810",
  "steak-day.png": "#ffffff",
  "lounging-day.png": "#241810",
  "swimming-day.png": "#241810",
  "watermelon-day.png": "#241810",
  "dusk-porch-day.png": "#ffffff",
  "stargazing-night.png": "#ffffff",
  "night-creek-night.png": "#ffffff",
  "napping-night.png": "#ffffff",
  "midnight-snack-night.png": "#ffffff",
};

type MeterPos = { x0: number; x1: number; tx: number };
type Layout = {
  width: number; height: number; unit: number;
  folder: string;
  // Battery fill box, inclusive, in meter pixels. y is 5-9 on every size.
  fill: { one: MeterPos; two: MeterPos; three: MeterPos };
};

// Positions from /workspace/creative/burly-pixel-32/v11/README.md.
// Small and medium: native pixels, 8 output pixels each.
const SMALL: Layout = {
  width: 472, height: 472, unit: 8, folder: "v12-small",
  fill: { one: { x0: 16, x1: 37, tx: 44 }, two: { x0: 10, x1: 31, tx: 38 }, three: { x0: 4, x1: 25, tx: 32 } },
};
const MEDIUM: Layout = {
  width: 1016, height: 472, unit: 8, folder: "v12-medium",
  fill: { one: { x0: 74, x1: 105, tx: 112 }, two: { x0: 68, x1: 99, tx: 106 }, three: { x0: 62, x1: 93, tx: 100 } },
};
// Square: output pixels / 12. iPhone has no square family besides small, so this is for previews only.
const SQUARE: Layout = {
  width: 1080, height: 1080, unit: 12, folder: "v11-square",
  fill: { one: { x0: 23, x1: 50, tx: 57 }, two: { x0: 20, x1: 47, tx: 54 }, three: { x0: 17, x1: 44, tx: 51 } },
};

type RGB = [number, number, number];
const RED: RGB = [0xd8, 0x5b, 0x48];
const REDD: RGB = [0xa8, 0x3e, 0x35];
const INK_DARK: RGB = [0x24, 0x18, 0x10];
const INK_WHITE: RGB = [0xff, 0xff, 0xff];
const CREAM: RGB = [0xf7, 0xe6, 0xbf];

// Pixeloid Sans 9, thresholded to native pixels to avoid anti-aliasing.
const PERCENT_GLYPHS: Record<string, string[]> = {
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




// Widgets can read the shared App Group directory; they cannot read the normal Documents directory.
const fm = FileManager;
const DIR = fm.appGroupDocumentsDirectory + "/burly-widget";
if (!fm.existsSync(DIR)) fm.createDirectorySync(DIR, true);

function cachePath(name: string): string {
  return DIR + "/" + (name === "status.json" ? name : "v11-" + name);
}

function slotEntry(date: Date): SlotEntry {
  // Phoenix local hour and minute, independent of the phone's own time zone.
  const local = new Date(date.getTime() - PHOENIX_OFFSET_MS);
  const hour = local.getUTCHours();
  const h = String(hour);
  const padded = hour < 10 ? "0" + h : h;
  const half = local.getUTCMinutes() >= 30 ? ":30" : ":00";
  const entry = SCENE_SLOTS[h + half] || SCENE_SLOTS[padded + half] || SCENE_SLOTS[h] || SCENE_SLOTS[padded];
  if (!entry) throw new Error("no scene for Phoenix hour " + h);
  return entry;
}

function sceneFor(date: Date): string {
  const entry = slotEntry(date);
  return typeof entry === "string" ? entry : entry.file;
}

// Next hour or half-hour boundary, strictly after now.
function nextSlotBoundary(date: Date): Date {
  const t = date.getTime();
  return new Date(Math.floor(t / SLOT_MS) * SLOT_MS + SLOT_MS);
}

async function download(path: string): Promise<Data> {
  const response = await fetch(BASE + path + "?t=" + Date.now(), { timeout: 15 });
  const code = response.status;
  if (code && code !== 200) throw new Error("HTTP " + code);
  const data = await response.data();
  if (!data || data.size < 2) throw new Error("empty");
  return data;
}

async function loadStatus(): Promise<any> {
  const cached = cachePath("status.json");
  try {
    const data = await download("status.json");
    const parsed = JSON.parse(data.toRawString() as string);
    fm.writeAsDataSync(cached, data);
    return parsed;
  } catch (e) {
    if (fm.existsSync(cached)) {
      try {
        return JSON.parse(fm.readAsStringSync(cached));
      } catch (e2) {}
    }
    return null;
  }
}

function decode(data: Data): UIImage {
  const image = UIImage.fromData(data);
  if (!image) throw new Error("bad image");
  return image;
}

async function loadTile(folder: string, name: string): Promise<UIImage | null> {
  const cached = cachePath(folder + "-" + name);
  try {
    const data = await download(folder + "/" + name);
    const image = decode(data); // reject a bad download before it replaces the cache
    fm.writeAsDataSync(cached, data);
    return image;
  } catch (e) {
    if (fm.existsSync(cached)) {
      try {
        return decode(fm.readAsDataSync(cached));
      } catch (e2) {}
    }
    return null;
  }
}

function energyOf(status: any): number | null {
  if (!status || typeof status.energy !== "number" || isNaN(status.energy)) return null;
  return Math.max(0, Math.min(1, status.energy));
}

type Bitmap = { width: number; height: number; bytes: Uint8Array };

function rect(b: Bitmap, x: number, y: number, w: number, h: number, c: RGB): void {
  for (let yy = y; yy < y + h; yy++) {
    let i = (yy * b.width + x) * 4;
    for (let xx = 0; xx < w; xx++) {
      b.bytes[i++] = c[0];
      b.bytes[i++] = c[1];
      b.bytes[i++] = c[2];
      b.bytes[i++] = 255;
    }
  }
}

// One meter pixel.
function cell(b: Bitmap, mx: number, my: number, u: number, c: RGB): void {
  rect(b, mx * u, my * u, u, u, c);
}

function hline(b: Bitmap, x0: number, x1: number, y: number, u: number, c: RGB): void {
  for (let x = x0; x <= x1; x++) cell(b, x, y, u, c);
}

function vline(b: Bitmap, x: number, y0: number, y1: number, u: number, c: RGB): void {
  for (let y = y0; y <= y1; y++) cell(b, x, y, u, c);
}

// Battery outline, terminal, fill and percentage, matching Buck's v11 meter drawing.
function drawMeter(b: Bitmap, energy: number | null, layout: Layout, scene: string, meter?: string): void {
  if (energy == null) return;
  const pct = Math.round(Math.max(0, Math.min(1, energy)) * 100);
  const text = String(pct) + "%";
  const pos = text.length <= 2 ? layout.fill.one : text.length === 3 ? layout.fill.two : layout.fill.three;
  const ink = (meter || METER_COLORS[scene]) === "#ffffff" ? INK_WHITE : INK_DARK;
  const u = layout.unit;
  const x0 = pos.x0, x1 = pos.x1, y0 = 5, y1 = 9;

  hline(b, x0 - 1, x1 + 1, y0 - 1, u, ink);
  hline(b, x0 - 1, x1 + 1, y1 + 1, u, ink);
  vline(b, x0 - 1, y0, y1, u, ink);
  vline(b, x1 + 1, y0, y1, u, ink);
  vline(b, x1 + 2, y0 + 1, y1 - 1, u, ink);

  const filled = Math.round((x1 - x0 + 1) * pct / 100);
  if (filled > 0) {
    for (let x = x0; x < x0 + filled; x++) {
      for (let y = y0; y < y1; y++) cell(b, x, y, u, RED);
      cell(b, x, y1, u, REDD);
    }
  }

  for (let i = 0; i < text.length; i++) {
    const glyph = PERCENT_GLYPHS[text[i]];
    for (let y = 0; y < glyph.length; y++) {
      const row = glyph[y];
      for (let x = 0; x < row.length; x++) {
        if (row[x] === "#") cell(b, pos.tx + i * 6 + x, 4 + y, u, ink);
      }
    }
  }
}

function bytesOf(data: Data | null): Uint8Array {
  const bytes = data ? data.toUint8Array() : null;
  if (!bytes) throw new Error("empty data");
  return bytes;
}

let crcTable: Uint32Array | null = null;
function chunk(type: string, body: Uint8Array): Uint8Array {
  if (!crcTable) {
    crcTable = new Uint32Array(256);
    for (let n = 0; n < 256; n++) {
      let c = n;
      for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
      crcTable[n] = c >>> 0;
    }
  }
  const out = new Uint8Array(body.length + 12);
  const view = new DataView(out.buffer);
  view.setUint32(0, body.length);
  for (let i = 0; i < 4; i++) out[4 + i] = type.charCodeAt(i);
  out.set(body, 8);
  let crc = 0xffffffff;
  for (let i = 4; i < body.length + 8; i++) crc = crcTable[(crc ^ out[i]) & 255] ^ (crc >>> 8);
  view.setUint32(body.length + 8, (crc ^ 0xffffffff) >>> 0);
  return out;
}

// Minimal zlib encoder using one fixed-Huffman deflate block.
function deflate(raw: Uint8Array): Uint8Array {
  let out = new Uint8Array(Math.max(1024, raw.length >> 3));
  let pos = 0;
  let bits = 0;
  let count = 0;
  function putByte(v: number): void {
    if (pos >= out.length) {
      const next = new Uint8Array(out.length * 2);
      next.set(out);
      out = next;
    }
    out[pos++] = v;
  }
  function bitsLSB(v: number, n: number): void {
    bits |= v << count;
    count += n;
    while (count >= 8) {
      putByte(bits & 255);
      bits >>>= 8;
      count -= 8;
    }
  }
  function huff(code: number, n: number): void {
    let rev = 0;
    for (let i = 0; i < n; i++) {
      rev = (rev << 1) | (code & 1);
      code >>>= 1;
    }
    bitsLSB(rev, n);
  }
  function symbol(s: number): void {
    if (s < 144) huff(0x30 + s, 8);
    else if (s < 256) huff(0x190 + s - 144, 9);
    else if (s < 280) huff(s - 256, 7);
    else huff(0xc0 + s - 280, 8);
  }
  const lenBase = [3,4,5,6,7,8,9,10,11,13,15,17,19,23,27,31,35,43,51,59,67,83,99,115,131,163,195,227,258];
  const lenExtra = [0,0,0,0,0,0,0,0,1,1,1,1,2,2,2,2,3,3,3,3,4,4,4,4,5,5,5,5,0];

  bitsLSB(1, 1);
  bitsLSB(1, 2);
  let i = 0;
  while (i < raw.length) {
    // Pixel art repeats neighboring pixels (4 bytes apart).
    let run = 0;
    if (i >= 4) {
      const max = Math.min(258, raw.length - i);
      while (run < max && raw[i + run] === raw[i + run - 4]) run++;
    }
    if (run >= 3) {
      let k = 28;
      if (run !== 258) {
        k = 0;
        while (k + 1 < 28 && lenBase[k + 1] <= run) k++;
      }
      symbol(257 + k);
      if (lenExtra[k]) bitsLSB(run - lenBase[k], lenExtra[k]);
      huff(3, 5); // distance 4
      i += run;
    } else {
      symbol(raw[i]);
      i++;
    }
  }
  symbol(256);
  if (count > 0) putByte(bits & 255);

  let a = 1;
  let b = 0;
  for (let start = 0; start < raw.length; start += 5552) {
    const end = Math.min(raw.length, start + 5552);
    for (let j = start; j < end; j++) {
      a += raw[j];
      b += a;
    }
    a %= 65521;
    b %= 65521;
  }
  const adler = ((b << 16) | a) >>> 0;
  const result = new Uint8Array(pos + 6);
  result[0] = 0x78;
  result[1] = 0x01;
  result.set(out.subarray(0, pos), 2);
  new DataView(result.buffer).setUint32(pos + 2, adler);
  return result;
}

// Lossless RGBA PNG, used on Scripting versions without UIImage.fromPixels.
function encodePNG(b: Bitmap): UIImage {
  const stride = b.width * 4;
  const raw = new Uint8Array((stride + 1) * b.height);
  for (let y = 0; y < b.height; y++) {
    raw.set(b.bytes.subarray(y * stride, (y + 1) * stride), y * (stride + 1) + 1);
  }
  const compressed = deflate(raw);
  const header = new Uint8Array(13);
  const hv = new DataView(header.buffer);
  hv.setUint32(0, b.width);
  hv.setUint32(4, b.height);
  header[8] = 8; // bit depth
  header[9] = 6; // RGBA
  const parts = [
    new Uint8Array([137, 80, 78, 71, 13, 10, 26, 10]),
    chunk("IHDR", header),
    chunk("IDAT", compressed),
    chunk("IEND", new Uint8Array(0)),
  ];
  let length = 0;
  for (const p of parts) length += p.length;
  const png = new Uint8Array(length);
  let offset = 0;
  for (const p of parts) {
    png.set(p, offset);
    offset += p.length;
  }
  return decode(Data.fromUint8Array(png)!);
}

function toImage(b: Bitmap): UIImage {
  const api = UIImage as any;
  if (typeof api.fromPixels === "function") {
    return api.fromPixels({
      width: b.width,
      height: b.height,
      data: b.bytes,
      format: "rgba8",
      alphaMode: "straight",
      colorSpace: "sRGB",
      scale: 1,
    });
  }
  return encodePNG(b);
}

function readBitmap(tile: UIImage, layout: Layout): Bitmap {
  const px = tile.getPixelData();
  if (!px) throw new Error("could not read tile pixels");
  const bytes = bytesOf(px.data);
  const width = layout.width;
  const height = layout.height;
  if (px.width === width && px.height === height) {
    return { width, height, bytes };
  }
  // Match Scriptable's DrawContext if a tile has different dimensions.
  const out = new Uint8Array(width * height * 4);
  for (let y = 0; y < height; y++) {
    const sy = Math.min(px.height - 1, Math.floor(y * px.height / height));
    for (let x = 0; x < width; x++) {
      const sx = Math.min(px.width - 1, Math.floor(x * px.width / width));
      const from = (sy * px.width + sx) * 4;
      const to = (y * width + x) * 4;
      out[to] = bytes[from];
      out[to + 1] = bytes[from + 1];
      out[to + 2] = bytes[from + 2];
      out[to + 3] = bytes[from + 3];
    }
  }
  return { width, height, bytes: out };
}

function layoutFor(family: string): Layout {
  return family === "systemSmall" ? SMALL : MEDIUM;
}

export async function presentBurly(): Promise<void> {
  const now = new Date();
  const layout = layoutFor(Widget.family);
  const entry = slotEntry(now);
  const scene = sceneFor(now);
  const status = await loadStatus();
  let energy = energyOf(status);
  const energyCache = cachePath("energy.txt");
  if (energy == null) {
    if (fm.existsSync(energyCache)) {
      const v = parseFloat(fm.readAsStringSync(energyCache));
      if (!isNaN(v)) energy = Math.max(0, Math.min(1, v));
    }
  } else {
    fm.writeAsStringSync(energyCache, String(energy));
  }

  const tile = await loadTile(layout.folder, scene);
  const size = Widget.displaySize;
  const frame = size && size.width > 0 && size.height > 0
    ? { width: size.width, height: size.height }
    : undefined;

  let content;
  if (tile) {
    const bitmap = readBitmap(tile, layout);
    drawMeter(bitmap, energy, layout, scene, typeof entry === "string" ? undefined : entry.meter);
    content = (
      <Image
        image={toImage(bitmap)}
        resizable
        scaleToFill
        interpolation="none"
        renderingMode="original"
        widgetAccentedRenderingMode="fullColor"
        frame={frame}
      />
    );
  } else {
    const bytes = new Uint8Array(4);
    bytes.set([CREAM[0], CREAM[1], CREAM[2], 255]);
    const cream = toImage({ width: 1, height: 1, bytes });
    content = (
      <ZStack>
        <Image
          image={cream}
          resizable
          scaleToFill
          widgetAccentedRenderingMode="fullColor"
          frame={frame}
        />
        <Text font={16} fontWeight="bold" foregroundStyle="#3a2a22">burly</Text>
      </ZStack>
    );
  }

  const view = (
    <ZStack
      frame={frame}
      clipped
      ignoresSafeArea
      widgetURL={TAP_URL ? TAP_URL : undefined}
    >
      {content}
    </ZStack>
  );
  // Ask iOS to reload at the next hour or half hour, when the scene or usage may have changed.
  Widget.present(view, {
    policy: "after",
    date: nextSlotBoundary(now),
  });
}
