// Render the film.   node scripts/render.mjs [extra remotion args]
//   output/Leadership_Final.mp4      1080×1920, 30 fps, 900 frames, H.264 yuv420p (Rec.709) + AAC 48 kHz stereo, fast start
//   output/Leadership_NoText.mp4     the same without the subtitles
//   output/Leadership_Silent.mp4     the final picture without its sound
//   output/Leadership_Thumbnail.png  the cover (the last scene, "한 사람의 힘")
import { execFileSync } from "node:child_process";
import { existsSync, mkdirSync, rmSync } from "node:fs";

const ENTRY = "src/index.ts", COMP = "Leadership", extra = process.argv.slice(2);
const npx = (args) => execFileSync("npx", args, { stdio: "inherit", shell: process.platform === "win32" });
const shell = process.env.CHROME ?? "/opt/pw-browsers/chromium_headless_shell-1243/chrome-headless-shell-linux64/chrome-headless-shell";
const browser = existsSync(shell) ? [`--browser-executable=${shell}`] : [];
const common = [...browser, "--codec=h264", "--pixel-format=yuv420p", "--color-space=bt709", "--audio-codec=aac", "--audio-bitrate=256k", "--crf=16"];
const ff = (args) => npx(["remotion", "ffmpeg", "-loglevel", "error", "-y", ...args]);
const film = (out, props) => {
  npx(["remotion", "render", ENTRY, COMP, "work/.tmp.mp4", ...common, `--props=${JSON.stringify(props)}`, ...extra]);
  ff(["-i", "work/.tmp.mp4", "-c", "copy", "-bsf:v", "h264_metadata=colour_primaries=1:transfer_characteristics=1:matrix_coefficients=1", "-movflags", "+faststart", out]);
  rmSync("work/.tmp.mp4");
};
mkdirSync("output", { recursive: true }); mkdirSync("work", { recursive: true });
film("output/Leadership_Final.mp4", { sound: true, text: true, cover: false });
ff(["-i", "output/Leadership_Final.mp4", "-c:v", "copy", "-an", "-movflags", "+faststart", "output/Leadership_Silent.mp4"]);
film("output/Leadership_NoText.mp4", { sound: true, text: false, cover: false });
npx(["remotion", "still", ENTRY, COMP, "output/Leadership_Thumbnail.png", "--frame=784", `--props=${JSON.stringify({ sound: false, text: false, cover: true })}`, ...browser]);
console.log("✔ output/Leadership_Final.mp4, _NoText.mp4, _Silent.mp4, _Thumbnail.png\n\ncheck with: npm run verify");
