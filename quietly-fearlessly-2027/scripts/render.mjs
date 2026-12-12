// Render the film (H.264 yuv420p + AAC, 60 fps, MP4 faststart).
//   npm run render            → 2027_Quietly_Fearlessly_Final.mp4 (9:16, 1080×1920) + 2027_Cover.png
//   npm run render:wide       → 2027_Quietly_Fearlessly_Final_16x9.mp4 (16:9, 1920×1080)
// The video is rendered muted, then the premixed track (public/audio/track.mp4) is copied in unchanged — both
// formats carry the same sound. Other args go to `remotion render`, e.g.  npm run render -- --concurrency=4
import { execFileSync } from "node:child_process";
import { existsSync, mkdirSync, rmSync } from "node:fs";

const ENTRY = "src/index.ts";
const TMP = "output/.video-muted.mp4";
const TRACK = "public/audio/track.mp4";
const wide = process.argv.includes("--wide");
const extra = process.argv.slice(2).filter((a) => a !== "--wide");
const OUT = wide ? "2027_Quietly_Fearlessly_Final_16x9.mp4" : "2027_Quietly_Fearlessly_Final.mp4";
const npx = (args) => execFileSync("npx", args, { stdio: "inherit", shell: process.platform === "win32" });

if (!existsSync(TRACK)) {
  console.error(`${TRACK} is missing — run: npm run audio`);
  process.exit(1);
}
mkdirSync("output", { recursive: true });
npx(["remotion", "render", ENTRY, wide ? "FilmWide" : "Film", TMP, "--codec=h264", "--crf=16", "--pixel-format=yuv420p", "--color-space=bt709", "--muted", "--timeout=120000", ...extra]);
npx(["remotion", "ffmpeg", "-loglevel", "error", "-y", "-i", TMP, "-i", TRACK, "-map", "0:v:0", "-map", "1:a:0",
  "-c", "copy", "-movflags", "+faststart", OUT]); // no -shortest: the track is built to the exact length
rmSync(TMP, { force: true });
if (!wide) npx(["remotion", "still", ENTRY, "Cover", "2027_Cover.png", ...extra.filter((a) => a.startsWith("--browser-executable") || a.startsWith("--log"))]);
console.log(`\n✔ ${OUT}${wide ? "" : " · 2027_Cover.png"}   (check with: npm run verify${wide ? ":wide" : ""})`);
