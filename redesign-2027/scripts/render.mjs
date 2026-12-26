// Render the film.   node scripts/render.mjs [preview|final] [extra remotion args]
//
//   preview  output/preview.mp4                          960×540, fast — look at this first
//   final    output/2027_REDESIGN_Brand_Film_v1.1.mp4    1920×1080, 60 fps, 3900 frames (65 s), H.264 yuv420p + AAC 48 kHz, faststart
//
// Without sound:  --props='{"music":false}'
import { execFileSync } from "node:child_process";
import { existsSync, mkdirSync, rmSync } from "node:fs";

const ENTRY = "src/index.ts", COMP = "Redesign2027", OUT = "output";
const [mode = "final", ...extra] = process.argv.slice(2);
const npx = (args) => execFileSync("npx", args, { stdio: "inherit", shell: process.platform === "win32" });
// a Chrome that is already on the machine (CHROME=/path/to/chrome-headless-shell), otherwise Remotion fetches its own
const shell = process.env.CHROME ?? "/opt/pw-browsers/chromium_headless_shell-1243/chrome-headless-shell-linux64/chrome-headless-shell";
const browser = existsSync(shell) ? [`--browser-executable=${shell}`] : [];
const common = [...browser, "--codec=h264", "--pixel-format=yuv420p", "--color-space=bt709", "--audio-codec=aac", "--audio-bitrate=256k"];
const faststart = (src, dst) => { npx(["remotion", "ffmpeg", "-loglevel", "error", "-y", "-i", src, "-c", "copy", "-bsf:v", "h264_metadata=colour_primaries=1:transfer_characteristics=1:matrix_coefficients=1", "-movflags", "+faststart", dst]); rmSync(src); };

mkdirSync(OUT, { recursive: true });
if (mode === "preview") {
  npx(["remotion", "render", ENTRY, COMP, `${OUT}/.preview.mp4`, ...common, "--scale=0.5", "--crf=24", ...extra]);
  faststart(`${OUT}/.preview.mp4`, `${OUT}/preview.mp4`);
  console.log(`✔ ${OUT}/preview.mp4`);
} else {
  npx(["remotion", "render", ENTRY, COMP, `${OUT}/.final.mp4`, ...common, "--crf=18", ...extra]);
  faststart(`${OUT}/.final.mp4`, `${OUT}/2027_REDESIGN_Brand_Film_v1.1.mp4`);
  console.log(`✔ ${OUT}/2027_REDESIGN_Brand_Film_v1.1.mp4\n\ncheck the result with: npm run verify`);
}
