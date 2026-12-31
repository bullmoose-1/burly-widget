# Burly widget

An 8-bit iPhone home-screen widget for [Scriptable](https://scriptable.app/). Burly, a cinnamon black bear, spends the day in the Arizona desert and the night in a cabin. The widget changes with the time of day in America/Phoenix and shows how much weekly energy is left.

## Setup

1. Install Scriptable on your iPhone.
2. Create a new script named **Burly Widget**, paste in the contents of [`burly-widget.js`](burly-widget.js), and save it.
3. Add a small or medium Scriptable widget to your home screen, edit the widget, and choose **Burly Widget**.

The same script automatically supports both sizes. No widget parameter or access token is needed.

## Files

- `tiles/{time}-{activity}.png`: 16 medium scenes, 1016×472
- `tiles-small/{time}-{activity}.png`: 16 small scenes, 472×472
- `status.json`: `{"energy": 0.9, "activity": null, "updated": "..."}`. `energy` is a fraction from 0 to 1. `activity` can be `napping`, `sorting-mail`, `working`, `eating`, or `null` to use the default schedule. An activity override lasts three hours.

## Credits

- Fonts: Nokia Cellphone FC by Zeh Fernando (free for use, not for sale) and Pixeloid Sans by GGBotNet (SIL Open Font License 1.1).
- Art based on a Shutterstock image licensed by Josh (ID 2771994337).
