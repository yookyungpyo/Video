// Render the film.   node scripts/render.mjs [preview|all] [extra remotion args]
//
//   preview  output/preview.mp4      540×960, fast — look at this first
//   all      output/final.mp4        1080×1920, 30 fps, 750 frames (25 s), H.264 yuv420p (Rec.709) + AAC 48 kHz, CRF 17, faststart
//            output/preview.mp4, output/thumbnail.png (the ending), and for the checks work/notype.mp4 (the film without type, half size)
import { execFileSync } from "node:child_process";
import { existsSync, mkdirSync, rmSync } from "node:fs";

const ENTRY = "src/index.ts", COMP = "SmartUs";
const [mode = "all", ...extra] = process.argv.slice(2);
const npx = (args) => execFileSync("npx", args, { stdio: "inherit", shell: process.platform === "win32" });
// a Chrome that is already on the machine (CHROME=/path/to/chrome-headless-shell), otherwise Remotion fetches its own
const shell = process.env.CHROME ?? "/opt/pw-browsers/chromium_headless_shell-1243/chrome-headless-shell-linux64/chrome-headless-shell";
const browser = existsSync(shell) ? [`--browser-executable=${shell}`] : [];
const common = [...browser, "--codec=h264", "--pixel-format=yuv420p", "--color-space=bt709", "--audio-codec=aac", "--audio-bitrate=256k"];
const ff = (args) => npx(["remotion", "ffmpeg", "-loglevel", "error", "-y", ...args]);
const preview = () => npx(["remotion", "render", ENTRY, COMP, "output/preview.mp4", ...common, "--scale=0.5", "--crf=24", ...extra]);

mkdirSync("output", { recursive: true }); mkdirSync("work", { recursive: true });
if (mode === "preview") preview();
else {
  npx(["remotion", "render", ENTRY, COMP, "work/.final.mp4", ...common, "--crf=17", ...extra]);
  ff(["-i", "work/.final.mp4", "-c", "copy", "-bsf:v", "h264_metadata=colour_primaries=1:transfer_characteristics=1:matrix_coefficients=1", "-movflags", "+faststart", "output/final.mp4"]);
  rmSync("work/.final.mp4");
  preview();
  npx(["remotion", "still", ENTRY, COMP, "output/thumbnail.png", "--frame=726", ...browser]);
  npx(["remotion", "render", ENTRY, COMP, "work/notype.mp4", ...common, "--scale=0.5", "--crf=24", `--props=${JSON.stringify({ sound: false, type: false })}`, ...extra]);
  console.log("✔ output/final.mp4, preview.mp4, thumbnail.png\n\ncheck with: npm run verify");
}
