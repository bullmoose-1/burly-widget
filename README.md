# Burly widget

An 8-bit iPhone home-screen widget for [Scripting](https://scriptingapp.github.io) (recommended) and [Scriptable](https://scriptable.app/). Use Scripting if your Home Screen is set to Clear or Tinted: it keeps the whole scene, energy bar, and percentage in full color. Burly, a cinnamon black bear, spends the day in the Arizona desert and the night in a cabin. The widget changes with the time of day in America/Phoenix and shows how much weekly energy is left.

## Install with Scripting

1. Install [Scripting](https://apps.apple.com/us/app/scripting-ai-agent-tools/id6479691128) from the App Store (a different app from Scriptable), and open it once.
2. On the iPhone, open this **[Install Burly in Scripting](https://scripting.fun/import_scripts?urls=%5B%22https%3A%2F%2Fgithub.com%2Fbullmoose-1%2Fburly-widget%2Fraw%2Frefs%2Fheads%2Fmain%2Fscripting%2FBurly.scripting%22%5D)** link, preferably in Safari. Tap **Open** if asked, and confirm the import in Scripting. This installs every file at once; nothing needs to be copied or pasted.
3. In Scripting, tap the imported **Burly** script to preview it. Close the preview.
4. On the Home Screen, touch and hold an empty area, tap **Edit** → **Add Widget**, and search for **Scripting**. Swipe to the small or medium size, tap **Add Widget**, then tap **Done**.
5. Touch and hold the new widget, tap **Edit Widget**, and select **Burly** as its script. Leave **Parameter** empty, and leave any transparent or blur background option off.
6. Your Home Screen already uses Clear mode, so you can leave that setting as it is. If you ever need to check it: touch and hold an empty area → **Edit** → **Customize** → **Clear**.
7. Once Burly shows in color, remove the old Scriptable widget by touching and holding it and choosing **Remove Widget**.

The widget detects small and medium sizes automatically. Tapping it opens Grok Bot.

Scripting is free to download and offers optional in-app purchases. Update it to the latest version before installing; this widget uses image features added in Scripting 3.2.1.

## Legacy setup with Scriptable

Scriptable still works in the default Home Screen appearance, but its widget appears blank in Clear mode.

1. Install Scriptable on your iPhone.
2. Create a new script named **Burly Widget**, paste in the contents of [`burly-widget.js`](burly-widget.js), and save it.
3. Add a small or medium Scriptable widget to your home screen, edit the widget, and choose **Burly Widget**.

The same script automatically supports both sizes. No widget parameter or access token is needed.

## Files

- scripting/Burly/: Scripting project (script.json, index.tsx, widget.tsx, shared burly.tsx)
- scripting/Burly.scripting: packaged Scripting project used by the import link
- burly-widget.js: original Scriptable script
- `tiles/{time}-{activity}.png`: 16 medium scenes, 1016×472
- `tiles-small/{time}-{activity}.png`: 16 small scenes, 472×472
- `status.json`: `{"energy": 0.9, "activity": null, "updated": "..."}`. `energy` is a fraction from 0 to 1. `activity` can be `napping`, `sorting-mail`, `working`, `eating`, or `null` to use the default schedule. An activity override lasts three hours.

## Credits

- Fonts: Nokia Cellphone FC by Zeh Fernando (free for use, not for sale) and Pixeloid Sans by GGBotNet (SIL Open Font License 1.1).
- Art based on a Shutterstock image licensed by Josh (ID 2771994337).
