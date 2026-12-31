import { Script, Widget } from "scripting";

// Running Burly inside Scripting refreshes home-screen widgets and previews the medium widget.
async function main() {
  Widget.reloadAll();
  await Widget.preview({ family: "systemMedium" });
  Script.exit();
}

main();
