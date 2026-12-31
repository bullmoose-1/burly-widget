// Burly widget for Scripting. Shared by widget.tsx and the in-app preview.
// Port of burly-widget.js (Scriptable): same tiles, time buckets, energy drawing, and caching.
import { Image, ZStack, Widget, fetch, Text } from "scripting";

const BASE = "https://raw.githubusercontent.com/bullmoose-1/burly-widget/main/";
const TZ = "America/Phoenix";
const SCALE = 8;
const FRESH_MS = 3 * 60 * 60 * 1000;
const REFRESH_MIN = 15;
// grokbot:// is the scheme used by Grok Bot links. Set to "" to disable tapping.
const TAP_URL = "grokbot://";

const ACTS = ["napping", "sorting-mail", "working", "eating"];
const DEFAULT_ACT: Record<string, string> = {
  morning: "sorting-mail",
  midday: "working",
  sunset: "eating",
  night: "napping",
};

type Layout = { width: number; height: number; x: number; y: number; w: number; h: number; textX: number; textY: number };
// Inner energy meters on the native art grid. Space is reserved for "100%".
const MEDIUM: Layout = { width: 127, height: 59, x: 80, y: 50, w: 16, h: 6, textX: 100, textY: 48 };
const SMALL: Layout = { width: 59, height: 59, x: 12, y: 51, w: 17, h: 5, textX: 32, textY: 50 };
type RGB = [number, number, number];
const RED: RGB = [0xd8, 0x5b, 0x48];
const REDD: RGB = [0xa8, 0x3e, 0x35];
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
  return DIR + "/" + (name === "status.json" ? name : "v9-" + name);
}

function phoenixHour(date: Date): number {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone: TZ,
    hour: "numeric",
    hourCycle: "h23",
  }).formatToParts(date);
  const hour = parts.find((p) => p.type === "hour");
  return parseInt(hour!.value, 10) % 24;
}

function timeBucket(date: Date): string {
  const h = phoenixHour(date);
  if (h >= 5 && h <= 10) return "morning";
  if (h >= 11 && h <= 16) return "midday";
  if (h >= 17 && h <= 19) return "sunset";
  return "night";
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

function chooseActivity(status: any, bucket: string, nowMs: number): string {
  if (status && ACTS.indexOf(status.activity) !== -1 && status.updated) {
    const t = Date.parse(status.updated);
    if (!isNaN(t) && Math.abs(nowMs - t) < FRESH_MS) return status.activity;
  }
  return DEFAULT_ACT[bucket];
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

function drawEnergy(b: Bitmap, energy: number | null, layout: Layout): void {
  if (energy == null) return;
  const pct = Math.round(Math.max(0, Math.min(1, energy)) * 100);
  const fill = Math.round(layout.w * pct / 100);
  const s = SCALE;
  if (fill > 0) {
    rect(b, layout.x * s, layout.y * s, fill * s, (layout.h - 1) * s, RED);
    rect(b, layout.x * s, (layout.y + layout.h - 1) * s, fill * s, s, REDD);
  }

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
        rect(b,
          (layout.textX + i * 6 + start) * s,
          (layout.textY + y) * s,
          (x - start) * s,
          s,
          CREAM
        );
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
  const width = layout.width * SCALE;
  const height = layout.height * SCALE;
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

export async function presentBurly(): Promise<void> {
  const now = new Date();
  const small = Widget.family === "systemSmall";
  const bucket = timeBucket(now);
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

  const activity = chooseActivity(status, bucket, now.getTime());
  const name = bucket + "-" + activity + ".png";
  const tile = await loadTile(small ? "tiles-small" : "tiles", name);
  const size = Widget.displaySize;
  const frame = size && size.width > 0 && size.height > 0
    ? { width: size.width, height: size.height }
    : undefined;

  let content;
  if (tile) {
    const layout = small ? SMALL : MEDIUM;
    const bitmap = readBitmap(tile, layout);
    drawEnergy(bitmap, energy, layout);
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
  Widget.present(view, {
    policy: "after",
    date: new Date(now.getTime() + REFRESH_MIN * 60 * 1000),
  });
}
