// Burly widget for Scripting. Shared by widget.tsx and the in-app preview.
// v14 (Jan 2, 2027): Buck's v14 art. Full-scene tiles with no bottom bar; only the battery and %
// are drawn, centered at the top at 6x (25% smaller than v12) on small and medium.
// Scenes follow America/Phoenix time of day in 30-minute slots, plus season and live Phoenix weather.
// The % is weekly Grok usage used, from status.json.
import { Image, ZStack, Widget, fetch, Text } from "scripting";

const BASE = "https://raw.githubusercontent.com/bullmoose-1/burly-widget/main/";
// America/Phoenix is UTC-7 all year.
const PHOENIX_OFFSET_MS = 7 * 60 * 60 * 1000;
const SLOT_MS = 30 * 60 * 1000;
// grokbot:// is the scheme used by Grok Bot links. Set to "" to disable tapping.
const TAP_URL = "grokbot://";

// Built from /workspace/creative/burly-pixel-32/v14/PLAN.md ("Slugs").
// Phoenix time floored to 30 minutes -> scene slug.
const SLUGS: Record<string, string> = {
  "0000": "night-creek", "0030": "meteor-watch", "0100": "napping", "0130": "ember-doze",
  "0200": "moonlit-walk", "0230": "owl-listen", "0300": "midnight-snack", "0330": "lantern-cocoa",
  "0400": "den-doorway", "0430": "cold-night-stretch", "0500": "dawn", "0530": "morning-stretch",
  "0600": "coffee-lantern", "0630": "trail-map", "0700": "fishing", "0730": "grub-dig",
  "0800": "sniffing", "0830": "roadrunner-chase", "0900": "standing", "0930": "carrying-stick",
  "1000": "mail", "1030": "desert-lookout", "1100": "eating-pear", "1130": "creek-drink",
  "1200": "steak", "1230": "pine-scratch", "1300": "lounging", "1330": "hammock-nap",
  "1400": "berry-snack", "1430": "ridge-walk", "1500": "swimming", "1530": "monsoon-dance",
  "1600": "monsoon-watch", "1630": "after-the-rain", "1700": "watermelon", "1730": "golden-hour-sit",
  "1800": "sunset-watch", "1830": "sunset-creek", "1900": "dusk-porch", "1930": "firefly-evening",
  "2000": "lantern-evening", "2030": "night-prowl", "2100": "stargazing", "2130": "star-sit",
  "2200": "moonlit-drink", "2230": "standing-tall", "2300": "cabin-wind-down", "2330": "late-stretch",
};

// Tiles whose approved v14 meter is white; every other tile uses #241810.
// Read from the meter ink in each approved file in v14/medium and v14/small.
const WHITE_INK: Record<string, boolean> = {};
for (const name of [
  "A-big-medium-0000-night-creek-summer-clear", "A-big-medium-0000-night-creek-summer-cloudy", "A-big-medium-0000-night-creek-summer-rain",
  "A-big-medium-0000-night-creek-winter-clear", "A-big-medium-0000-night-creek-winter-cloudy", "A-big-medium-0000-night-creek-winter-rain",
  "A-big-medium-0030-meteor-watch-summer-clear", "A-big-medium-0030-meteor-watch-summer-cloudy", "A-big-medium-0030-meteor-watch-summer-rain",
  "A-big-medium-0030-meteor-watch-winter-clear", "A-big-medium-0030-meteor-watch-winter-cloudy", "A-big-medium-0030-meteor-watch-winter-rain",
  "A-big-medium-0100-napping-summer-clear", "A-big-medium-0100-napping-summer-cloudy", "A-big-medium-0100-napping-summer-rain",
  "A-big-medium-0100-napping-winter-clear", "A-big-medium-0100-napping-winter-cloudy", "A-big-medium-0100-napping-winter-rain",
  "A-big-medium-0130-ember-doze-summer-clear", "A-big-medium-0130-ember-doze-summer-cloudy", "A-big-medium-0130-ember-doze-summer-rain",
  "A-big-medium-0130-ember-doze-winter-clear", "A-big-medium-0130-ember-doze-winter-cloudy", "A-big-medium-0130-ember-doze-winter-rain",
  "A-big-medium-0200-moonlit-walk-summer-clear", "A-big-medium-0200-moonlit-walk-summer-cloudy", "A-big-medium-0200-moonlit-walk-summer-rain",
  "A-big-medium-0200-moonlit-walk-winter-clear", "A-big-medium-0200-moonlit-walk-winter-cloudy", "A-big-medium-0200-moonlit-walk-winter-rain",
  "A-big-medium-0230-owl-listen-summer-clear", "A-big-medium-0230-owl-listen-summer-cloudy", "A-big-medium-0230-owl-listen-summer-rain",
  "A-big-medium-0230-owl-listen-winter-clear", "A-big-medium-0230-owl-listen-winter-cloudy", "A-big-medium-0230-owl-listen-winter-rain",
  "A-big-medium-0300-midnight-snack-summer-clear", "A-big-medium-0300-midnight-snack-summer-cloudy", "A-big-medium-0300-midnight-snack-summer-rain",
  "A-big-medium-0300-midnight-snack-winter-clear", "A-big-medium-0300-midnight-snack-winter-cloudy", "A-big-medium-0300-midnight-snack-winter-rain",
  "A-big-medium-0330-lantern-cocoa-summer-clear", "A-big-medium-0330-lantern-cocoa-summer-cloudy", "A-big-medium-0330-lantern-cocoa-summer-rain",
  "A-big-medium-0330-lantern-cocoa-winter-clear", "A-big-medium-0330-lantern-cocoa-winter-cloudy", "A-big-medium-0330-lantern-cocoa-winter-rain",
  "A-big-medium-0400-den-doorway-summer-clear", "A-big-medium-0400-den-doorway-summer-cloudy", "A-big-medium-0400-den-doorway-summer-rain",
  "A-big-medium-0400-den-doorway-winter-clear", "A-big-medium-0400-den-doorway-winter-cloudy", "A-big-medium-0400-den-doorway-winter-rain",
  "A-big-medium-0430-cold-night-stretch-summer-clear", "A-big-medium-0430-cold-night-stretch-summer-cloudy", "A-big-medium-0430-cold-night-stretch-summer-rain",
  "A-big-medium-0430-cold-night-stretch-winter-clear", "A-big-medium-0430-cold-night-stretch-winter-cloudy", "A-big-medium-0430-cold-night-stretch-winter-rain",
  "A-big-medium-0500-dawn-summer-clear", "A-big-medium-0500-dawn-summer-rain", "A-big-medium-0500-dawn-winter-clear",
  "A-big-medium-0500-dawn-winter-cloudy", "A-big-medium-0500-dawn-winter-rain", "A-big-medium-0530-morning-stretch-winter-clear",
  "A-big-medium-0530-morning-stretch-winter-cloudy", "A-big-medium-0530-morning-stretch-winter-rain", "A-big-medium-0600-coffee-lantern-winter-clear",
  "A-big-medium-0600-coffee-lantern-winter-cloudy", "A-big-medium-0600-coffee-lantern-winter-rain", "A-big-medium-0630-trail-map-winter-clear",
  "A-big-medium-0630-trail-map-winter-cloudy", "A-big-medium-0630-trail-map-winter-rain", "A-big-medium-0700-fishing-winter-clear",
  "A-big-medium-0700-fishing-winter-rain", "A-big-medium-0730-grub-dig-winter-clear", "A-big-medium-0730-grub-dig-winter-rain",
  "A-big-medium-0800-sniffing-summer-clear", "A-big-medium-0800-sniffing-summer-cloudy", "A-big-medium-0800-sniffing-summer-rain",
  "A-big-medium-0800-sniffing-winter-clear", "A-big-medium-0800-sniffing-winter-cloudy", "A-big-medium-0800-sniffing-winter-rain",
  "A-big-medium-1200-steak-summer-clear", "A-big-medium-1200-steak-summer-cloudy", "A-big-medium-1200-steak-summer-rain",
  "A-big-medium-1200-steak-winter-clear", "A-big-medium-1200-steak-winter-cloudy", "A-big-medium-1200-steak-winter-rain",
  "A-big-medium-1300-lounging-summer-cloudy", "A-big-medium-1300-lounging-winter-cloudy", "A-big-medium-1530-monsoon-dance-summer-rain",
  "A-big-medium-1530-monsoon-dance-winter-rain", "A-big-medium-1600-monsoon-watch-summer-rain", "A-big-medium-1600-monsoon-watch-winter-rain",
  "A-big-medium-1800-sunset-watch-winter-clear", "A-big-medium-1800-sunset-watch-winter-cloudy", "A-big-medium-1800-sunset-watch-winter-rain",
  "A-big-medium-1830-sunset-creek-winter-clear", "A-big-medium-1830-sunset-creek-winter-cloudy", "A-big-medium-1830-sunset-creek-winter-rain",
  "A-big-medium-1900-dusk-porch-winter-clear", "A-big-medium-1900-dusk-porch-winter-cloudy", "A-big-medium-1900-dusk-porch-winter-rain",
  "A-big-medium-1930-firefly-evening-summer-clear", "A-big-medium-1930-firefly-evening-summer-cloudy", "A-big-medium-1930-firefly-evening-summer-rain",
  "A-big-medium-1930-firefly-evening-winter-clear", "A-big-medium-1930-firefly-evening-winter-cloudy", "A-big-medium-1930-firefly-evening-winter-rain",
  "A-big-medium-2000-lantern-evening-summer-clear", "A-big-medium-2000-lantern-evening-summer-cloudy", "A-big-medium-2000-lantern-evening-summer-rain",
  "A-big-medium-2000-lantern-evening-winter-clear", "A-big-medium-2000-lantern-evening-winter-cloudy", "A-big-medium-2000-lantern-evening-winter-rain",
  "A-big-medium-2030-night-prowl-summer-clear", "A-big-medium-2030-night-prowl-summer-cloudy", "A-big-medium-2030-night-prowl-summer-rain",
  "A-big-medium-2030-night-prowl-winter-clear", "A-big-medium-2030-night-prowl-winter-cloudy", "A-big-medium-2030-night-prowl-winter-rain",
  "A-big-medium-2100-stargazing-summer-clear", "A-big-medium-2100-stargazing-summer-cloudy", "A-big-medium-2100-stargazing-summer-rain",
  "A-big-medium-2100-stargazing-winter-clear", "A-big-medium-2100-stargazing-winter-cloudy", "A-big-medium-2100-stargazing-winter-rain",
  "A-big-medium-2130-star-sit-summer-clear", "A-big-medium-2130-star-sit-summer-cloudy", "A-big-medium-2130-star-sit-summer-rain",
  "A-big-medium-2130-star-sit-winter-clear", "A-big-medium-2130-star-sit-winter-cloudy", "A-big-medium-2130-star-sit-winter-rain",
  "A-big-medium-2200-moonlit-drink-summer-clear", "A-big-medium-2200-moonlit-drink-summer-cloudy", "A-big-medium-2200-moonlit-drink-summer-rain",
  "A-big-medium-2200-moonlit-drink-winter-clear", "A-big-medium-2200-moonlit-drink-winter-cloudy", "A-big-medium-2200-moonlit-drink-winter-rain",
  "A-big-medium-2230-standing-tall-summer-clear", "A-big-medium-2230-standing-tall-summer-cloudy", "A-big-medium-2230-standing-tall-summer-rain",
  "A-big-medium-2230-standing-tall-winter-clear", "A-big-medium-2230-standing-tall-winter-cloudy", "A-big-medium-2230-standing-tall-winter-rain",
  "A-big-medium-2300-cabin-wind-down-summer-clear", "A-big-medium-2300-cabin-wind-down-summer-cloudy", "A-big-medium-2300-cabin-wind-down-summer-rain",
  "A-big-medium-2300-cabin-wind-down-winter-clear", "A-big-medium-2300-cabin-wind-down-winter-cloudy", "A-big-medium-2300-cabin-wind-down-winter-rain",
  "A-big-medium-2330-late-stretch-summer-clear", "A-big-medium-2330-late-stretch-summer-cloudy", "A-big-medium-2330-late-stretch-summer-rain",
  "A-big-medium-2330-late-stretch-winter-clear", "A-big-medium-2330-late-stretch-winter-cloudy", "A-big-medium-2330-late-stretch-winter-rain",
  "A-big-small-0000-night-creek-summer-clear", "A-big-small-0000-night-creek-summer-cloudy", "A-big-small-0000-night-creek-summer-rain",
  "A-big-small-0000-night-creek-winter-clear", "A-big-small-0000-night-creek-winter-cloudy", "A-big-small-0000-night-creek-winter-rain",
  "A-big-small-0030-meteor-watch-summer-clear", "A-big-small-0030-meteor-watch-summer-cloudy", "A-big-small-0030-meteor-watch-summer-rain",
  "A-big-small-0030-meteor-watch-winter-clear", "A-big-small-0030-meteor-watch-winter-cloudy", "A-big-small-0030-meteor-watch-winter-rain",
  "A-big-small-0100-napping-summer-clear", "A-big-small-0100-napping-summer-cloudy", "A-big-small-0100-napping-summer-rain",
  "A-big-small-0100-napping-winter-clear", "A-big-small-0100-napping-winter-cloudy", "A-big-small-0100-napping-winter-rain",
  "A-big-small-0130-ember-doze-summer-clear", "A-big-small-0130-ember-doze-summer-cloudy", "A-big-small-0130-ember-doze-summer-rain",
  "A-big-small-0130-ember-doze-winter-clear", "A-big-small-0130-ember-doze-winter-cloudy", "A-big-small-0130-ember-doze-winter-rain",
  "A-big-small-0200-moonlit-walk-summer-clear", "A-big-small-0200-moonlit-walk-summer-cloudy", "A-big-small-0200-moonlit-walk-summer-rain",
  "A-big-small-0200-moonlit-walk-winter-clear", "A-big-small-0200-moonlit-walk-winter-cloudy", "A-big-small-0200-moonlit-walk-winter-rain",
  "A-big-small-0230-owl-listen-summer-clear", "A-big-small-0230-owl-listen-summer-cloudy", "A-big-small-0230-owl-listen-summer-rain",
  "A-big-small-0230-owl-listen-winter-clear", "A-big-small-0230-owl-listen-winter-cloudy", "A-big-small-0230-owl-listen-winter-rain",
  "A-big-small-0300-midnight-snack-summer-clear", "A-big-small-0300-midnight-snack-summer-cloudy", "A-big-small-0300-midnight-snack-summer-rain",
  "A-big-small-0300-midnight-snack-winter-clear", "A-big-small-0300-midnight-snack-winter-cloudy", "A-big-small-0300-midnight-snack-winter-rain",
  "A-big-small-0330-lantern-cocoa-summer-clear", "A-big-small-0330-lantern-cocoa-summer-cloudy", "A-big-small-0330-lantern-cocoa-summer-rain",
  "A-big-small-0330-lantern-cocoa-winter-clear", "A-big-small-0330-lantern-cocoa-winter-cloudy", "A-big-small-0330-lantern-cocoa-winter-rain",
  "A-big-small-0400-den-doorway-summer-clear", "A-big-small-0400-den-doorway-summer-cloudy", "A-big-small-0400-den-doorway-summer-rain",
  "A-big-small-0400-den-doorway-winter-clear", "A-big-small-0400-den-doorway-winter-cloudy", "A-big-small-0400-den-doorway-winter-rain",
  "A-big-small-0430-cold-night-stretch-summer-clear", "A-big-small-0430-cold-night-stretch-summer-cloudy", "A-big-small-0430-cold-night-stretch-summer-rain",
  "A-big-small-0430-cold-night-stretch-winter-clear", "A-big-small-0430-cold-night-stretch-winter-cloudy", "A-big-small-0430-cold-night-stretch-winter-rain",
  "A-big-small-0500-dawn-summer-clear", "A-big-small-0500-dawn-summer-rain", "A-big-small-0500-dawn-winter-clear",
  "A-big-small-0500-dawn-winter-cloudy", "A-big-small-0500-dawn-winter-rain", "A-big-small-0530-morning-stretch-winter-clear",
  "A-big-small-0530-morning-stretch-winter-cloudy", "A-big-small-0530-morning-stretch-winter-rain", "A-big-small-0600-coffee-lantern-summer-cloudy",
  "A-big-small-0600-coffee-lantern-winter-clear", "A-big-small-0600-coffee-lantern-winter-cloudy", "A-big-small-0600-coffee-lantern-winter-rain",
  "A-big-small-0630-trail-map-winter-clear", "A-big-small-0630-trail-map-winter-cloudy", "A-big-small-0630-trail-map-winter-rain",
  "A-big-small-0700-fishing-winter-clear", "A-big-small-0700-fishing-winter-rain", "A-big-small-0730-grub-dig-winter-clear",
  "A-big-small-0730-grub-dig-winter-rain", "A-big-small-0800-sniffing-summer-clear", "A-big-small-0800-sniffing-summer-cloudy",
  "A-big-small-0800-sniffing-summer-rain", "A-big-small-0800-sniffing-winter-clear", "A-big-small-0800-sniffing-winter-cloudy",
  "A-big-small-0800-sniffing-winter-rain", "A-big-small-1200-steak-summer-clear", "A-big-small-1200-steak-summer-cloudy",
  "A-big-small-1200-steak-summer-rain", "A-big-small-1200-steak-winter-clear", "A-big-small-1200-steak-winter-cloudy",
  "A-big-small-1200-steak-winter-rain", "A-big-small-1530-monsoon-dance-summer-rain", "A-big-small-1530-monsoon-dance-winter-rain",
  "A-big-small-1600-monsoon-watch-summer-rain", "A-big-small-1600-monsoon-watch-winter-rain", "A-big-small-1800-sunset-watch-winter-clear",
  "A-big-small-1800-sunset-watch-winter-cloudy", "A-big-small-1800-sunset-watch-winter-rain", "A-big-small-1830-sunset-creek-winter-clear",
  "A-big-small-1830-sunset-creek-winter-cloudy", "A-big-small-1830-sunset-creek-winter-rain", "A-big-small-1900-dusk-porch-winter-clear",
  "A-big-small-1900-dusk-porch-winter-cloudy", "A-big-small-1900-dusk-porch-winter-rain", "A-big-small-1930-firefly-evening-summer-clear",
  "A-big-small-1930-firefly-evening-summer-cloudy", "A-big-small-1930-firefly-evening-summer-rain", "A-big-small-1930-firefly-evening-winter-clear",
  "A-big-small-1930-firefly-evening-winter-cloudy", "A-big-small-1930-firefly-evening-winter-rain", "A-big-small-2000-lantern-evening-summer-clear",
  "A-big-small-2000-lantern-evening-summer-cloudy", "A-big-small-2000-lantern-evening-summer-rain", "A-big-small-2000-lantern-evening-winter-clear",
  "A-big-small-2000-lantern-evening-winter-cloudy", "A-big-small-2000-lantern-evening-winter-rain", "A-big-small-2030-night-prowl-summer-clear",
  "A-big-small-2030-night-prowl-summer-cloudy", "A-big-small-2030-night-prowl-summer-rain", "A-big-small-2030-night-prowl-winter-clear",
  "A-big-small-2030-night-prowl-winter-cloudy", "A-big-small-2030-night-prowl-winter-rain", "A-big-small-2100-stargazing-summer-clear",
  "A-big-small-2100-stargazing-summer-cloudy", "A-big-small-2100-stargazing-summer-rain", "A-big-small-2100-stargazing-winter-clear",
  "A-big-small-2100-stargazing-winter-cloudy", "A-big-small-2100-stargazing-winter-rain", "A-big-small-2130-star-sit-summer-clear",
  "A-big-small-2130-star-sit-summer-cloudy", "A-big-small-2130-star-sit-summer-rain", "A-big-small-2130-star-sit-winter-clear",
  "A-big-small-2130-star-sit-winter-cloudy", "A-big-small-2130-star-sit-winter-rain", "A-big-small-2200-moonlit-drink-summer-clear",
  "A-big-small-2200-moonlit-drink-summer-cloudy", "A-big-small-2200-moonlit-drink-summer-rain", "A-big-small-2200-moonlit-drink-winter-clear",
  "A-big-small-2200-moonlit-drink-winter-cloudy", "A-big-small-2200-moonlit-drink-winter-rain", "A-big-small-2230-standing-tall-summer-clear",
  "A-big-small-2230-standing-tall-summer-cloudy", "A-big-small-2230-standing-tall-summer-rain", "A-big-small-2230-standing-tall-winter-clear",
  "A-big-small-2230-standing-tall-winter-cloudy", "A-big-small-2230-standing-tall-winter-rain", "A-big-small-2300-cabin-wind-down-summer-clear",
  "A-big-small-2300-cabin-wind-down-summer-cloudy", "A-big-small-2300-cabin-wind-down-summer-rain", "A-big-small-2300-cabin-wind-down-winter-clear",
  "A-big-small-2300-cabin-wind-down-winter-cloudy", "A-big-small-2300-cabin-wind-down-winter-rain", "A-big-small-2330-late-stretch-summer-clear",
  "A-big-small-2330-late-stretch-summer-cloudy", "A-big-small-2330-late-stretch-summer-rain", "A-big-small-2330-late-stretch-winter-clear",
  "A-big-small-2330-late-stretch-winter-cloudy", "A-big-small-2330-late-stretch-winter-rain",
]) WHITE_INK[name] = true;

type MeterPos = { x0: number; x1: number; tx: number };
type Layout = {
  width: number; height: number; unit: number;
  folder: string;
  size: "small" | "medium";
  // Battery fill box, inclusive, in meter pixels. y is 5-9 on every size.
  fill: { one: MeterPos; two: MeterPos; three: MeterPos };
};

// v14 meter: Buck's medium meter (native pixels on a 127-wide canvas, see bar_layout in v10 build_v10.py),
// drawn at 6 output pixels per meter pixel and placed by the crop (67,4)-(122,10) centered at the top,
// top edge at y 32. Small uses the exact same meter. Positions depend on the digit count.
const METER_FILL = { one: { x0: 74, x1: 105, tx: 112 }, two: { x0: 68, x1: 99, tx: 106 }, three: { x0: 62, x1: 93, tx: 100 } };
const SMALL: Layout = {
  width: 472, height: 472, unit: 6, folder: "v14-small", size: "small", fill: METER_FILL,
};
const MEDIUM: Layout = {
  width: 1016, height: 472, unit: 6, folder: "v14-medium", size: "medium", fill: METER_FILL,
};
// Square: output pixels / 12. iPhone has no square family besides small, so this is for previews only.
const SQUARE: Layout = {
  width: 1080, height: 1080, unit: 12, folder: "v11-square", size: "medium",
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

function pad2(n: number): string {
  return n < 10 ? "0" + n : String(n);
}

function phoenixLocal(date: Date): Date {
  return new Date(date.getTime() - PHOENIX_OFFSET_MS);
}

// Phoenix date as YYYY-MM-DD.
function phoenixDateKey(date: Date): string {
  const l = phoenixLocal(date);
  return l.getUTCFullYear() + "-" + pad2(l.getUTCMonth() + 1) + "-" + pad2(l.getUTCDate());
}

// Phoenix time floored to 30 minutes, as HHMM.
function slotFor(date: Date): string {
  const l = phoenixLocal(date);
  return pad2(l.getUTCHours()) + (l.getUTCMinutes() >= 30 ? "30" : "00");
}

// Local sunrise in minutes after midnight, NOAA sunrise equation, Phoenix 33.45 N, 112.07 W.
// Used when Open-Meteo cannot be reached. Agrees with Open-Meteo within about 2 minutes.
function localSunriseMinutes(date: Date): number {
  const l = phoenixLocal(date);
  const dayNumber = Math.floor(Date.UTC(l.getUTCFullYear(), l.getUTCMonth(), l.getUTCDate()) / 86400000);
  const rad = Math.PI / 180;
  const n = dayNumber - Date.UTC(2000, 0, 1) / 86400000 + 0.5 + 7 / 24;
  const g = ((357.5291 + 0.98560028 * n) % 360) * rad;
  const q = (280.459 + 0.98564736 * n) % 360;
  const L = ((q + 1.915 * Math.sin(g) + 0.020 * Math.sin(2 * g)) % 360) * rad;
  const e = (23.439 - 0.00000036 * n) * rad;
  const dec = Math.asin(Math.sin(e) * Math.sin(L));
  let eqt = q - Math.atan2(Math.cos(e) * Math.sin(L), Math.cos(L)) / rad;
  eqt = ((eqt + 540) % 360) - 180;
  const lat = 33.45 * rad;
  const cosH = (Math.sin(-0.833 * rad) - Math.sin(lat) * Math.sin(dec)) / (Math.cos(lat) * Math.cos(dec));
  const H = Math.acos(Math.max(-1, Math.min(1, cosH))) / rad;
  return 720 - 4 * -112.07 - 4 * eqt - 4 * H - 7 * 60;
}

// WMO weather code -> clear | cloudy | rain.
function weatherFromCode(code: any): "clear" | "cloudy" | "rain" {
  if (typeof code !== "number") return "clear";
  if (code === 2 || code === 3 || code === 45 || code === 48) return "cloudy";
  if ((code >= 51 && code <= 67) || (code >= 80 && code <= 82) || code === 95 || code === 96 || code === 99) return "rain";
  return "clear";
}

const WEATHER_URL = "https://api.open-meteo.com/v1/forecast?latitude=33.45&longitude=-112.07&current=weather_code&daily=sunrise&timezone=America%2FPhoenix&forecast_days=1";

// Live Phoenix weather and today's sunrise from Open-Meteo (free, no key).
// Weather falls back to clear, and sunrise to the local calculation, if the fetch fails.
async function loadSky(date: Date): Promise<{ weather: "clear" | "cloudy" | "rain"; sunrise: number }> {
  const today = phoenixDateKey(date);
  try {
    const response = await fetch(WEATHER_URL, { timeout: 10 });
    if (response.status && response.status !== 200) throw new Error("HTTP " + response.status);
    const data = await response.data();
    const parsed = JSON.parse(data.toRawString() as string);
    const weather = weatherFromCode(parsed && parsed.current ? parsed.current.weather_code : undefined);
    let sunrise: number | null = null;
    const daily = parsed && parsed.daily;
    if (daily && Array.isArray(daily.time) && Array.isArray(daily.sunrise)) {
      const i = daily.time.indexOf(today);
      const s = i >= 0 ? daily.sunrise[i] : null;
      if (typeof s === "string" && s.length >= 16 && s.slice(0, 10) === today) {
        sunrise = parseInt(s.slice(11, 13), 10) * 60 + parseInt(s.slice(14, 16), 10);
        if (isNaN(sunrise)) sunrise = null;
      }
    }
    if (sunrise == null) sunrise = localSunriseMinutes(date);
    return { weather, sunrise };
  } catch (e) {
    return { weather: "clear", sunrise: localSunriseMinutes(date) };
  }
}

// file = v14/{size}/A-big-{size}-{HHMM}-{slug}-{season}-{weather}.png
async function sceneFor(date: Date, size: "small" | "medium"): Promise<{ file: string; white: boolean }> {
  const slot = slotFor(date);
  const slug = SLUGS[slot];
  if (!slug) throw new Error("no scene for Phoenix slot " + slot);
  const sky = await loadSky(date);
  const season = sky.sunrise < 6 * 60 + 20 ? "summer" : "winter";
  const stem = "A-big-" + size + "-" + slot + "-" + slug + "-" + season + "-" + sky.weather;
  return { file: stem + ".png", white: WHITE_INK[stem] === true };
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

// One 6x6 meter pixel at meter-pixel coordinates (mx, my), relative to the v14 crop origin (67, 4).
function meterCell(b: Bitmap, left: number, mx: number, my: number, c: RGB): void {
  rect(b, left + (mx - 67) * 6, 32 + (my - 4) * 6, 6, 6, c);
}

// Battery outline, terminal, fill and percentage, same shapes as v12, at 6x and centered at the top.
function drawMeter(b: Bitmap, energy: number | null, layout: Layout, white: boolean): void {
  if (energy == null) return;
  const pct = Math.round(Math.max(0, Math.min(1, energy)) * 100);
  const text = String(pct) + "%";
  const pos = text.length <= 2 ? layout.fill.one : text.length === 3 ? layout.fill.two : layout.fill.three;
  const ink = white ? INK_WHITE : INK_DARK;
  const left = Math.floor((layout.width - 56 * 6) / 2);
  const x0 = pos.x0, x1 = pos.x1, y0 = 5, y1 = 9;
  const put = (mx: number, my: number, c: RGB) => meterCell(b, left, mx, my, c);

  for (let x = x0 - 1; x <= x1 + 1; x++) { put(x, y0 - 1, ink); put(x, y1 + 1, ink); }
  for (let y = y0; y <= y1; y++) { put(x0 - 1, y, ink); put(x1 + 1, y, ink); }
  for (let y = y0 + 1; y <= y1 - 1; y++) put(x1 + 2, y, ink);

  const filled = Math.round((x1 - x0 + 1) * pct / 100);
  if (filled > 0) {
    for (let x = x0; x < x0 + filled; x++) {
      for (let y = y0; y < y1; y++) put(x, y, RED);
      put(x, y1, REDD);
    }
  }

  for (let i = 0; i < text.length; i++) {
    const glyph = PERCENT_GLYPHS[text[i]];
    for (let y = 0; y < glyph.length; y++) {
      const row = glyph[y];
      for (let x = 0; x < row.length; x++) {
        if (row[x] === "#") put(pos.tx + i * 6 + x, 4 + y, ink);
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
  const picked = await sceneFor(now, layout.size);
  const scene = picked.file;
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
    drawMeter(bitmap, energy, layout, picked.white);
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
  // Ask iOS to reload at the next hour or half hour, when the scene, weather or usage may have changed.
  Widget.present(view, {
    policy: "after",
    date: nextSlotBoundary(now),
  });
}
