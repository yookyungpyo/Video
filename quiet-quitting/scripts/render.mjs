// Render the film.   node scripts/render.mjs [preview|final|no_bgm|all] [extra remotion args]
//
//   preview  output/quiet_quitting_preview.mp4   540×960, fast — look at this first
//   final    output/quiet_quitting_final.mp4     1080×1920, 30 fps, H.264 yuv420p + AAC, faststart (narration + music + effects)
//   no_bgm   output/quiet_quitting_no_bgm.mp4    the same picture, narration + effects (music switched off)
//   all      preview, final, no_bgm
//
// no_bgm reuses the picture of the final render (copied, not re-encoded) and takes the sound from a render with the
// prop bgm=false, so the two files are frame-identical. Extra args go to `remotion render`, e.g. --concurrency=4
import { execFileSync } from "node:child_process";
import { existsSync, mkdirSync, rmSync } from "node:fs";

const ENTRY = "src/index.ts", COMP = "QuietQuitting", OUT = "output";
const FINAL = `${OUT}/quiet_quitting_final.mp4`, NOBGM = `${OUT}/quiet_quitting_no_bgm.mp4`, PREVIEW = `${OUT}/quiet_quitting_preview.mp4`;
const [mode = "all", ...extra] = process.argv.slice(2);
const npx = (args) => execFileSync("npx", args, { stdio: "inherit", shell: process.platform === "win32" });
const props = (o) => `--props=${process.platform === "win32" ? JSON.stringify(JSON.stringify(o)) : JSON.stringify(o)}`;
const common = ["--public-dir=assets", "--codec=h264", "--pixel-format=yuv420p", "--color-space=bt709", "--audio-codec=aac", "--audio-bitrate=256k"];
const faststart = (src, dst) => { npx(["remotion", "ffmpeg", "-loglevel", "error", "-y", "-i", src, "-c", "copy", "-movflags", "+faststart", dst]); rmSync(src, { force: true }); };

mkdirSync(OUT, { recursive: true });
if (mode === "preview" || mode === "all") {
  npx(["remotion", "render", ENTRY, COMP, `${OUT}/.preview.mp4`, ...common, "--scale=0.5", "--crf=23", ...extra]);
  faststart(`${OUT}/.preview.mp4`, PREVIEW);
  console.log(`✔ ${PREVIEW}`);
}
if (mode === "final" || mode === "all") {
  npx(["remotion", "render", ENTRY, COMP, `${OUT}/.final.mp4`, ...common, "--crf=20", ...extra]);
  faststart(`${OUT}/.final.mp4`, FINAL);
  console.log(`✔ ${FINAL}`);
}
if (mode === "no_bgm" || mode === "all") {
  if (!existsSync(FINAL)) { console.error(`${FINAL} is missing — run: node scripts/render.mjs final`); process.exit(1); }
  // the sound alone, with the music switched off (the same mix Remotion makes for the final film, minus the bgm track)
  npx(["remotion", "render", ENTRY, COMP, `${OUT}/.sfx.m4a`, "--public-dir=assets", "--codec=aac", "--audio-bitrate=256k", props({ bgm: false, sfx: true }), ...extra.filter((a) => !a.startsWith("--scale"))]);
  npx(["remotion", "ffmpeg", "-loglevel", "error", "-y", "-i", FINAL, "-i", `${OUT}/.sfx.m4a`, "-map", "0:v:0", "-map", "1:a:0", "-c", "copy", "-movflags", "+faststart", NOBGM]);
  rmSync(`${OUT}/.sfx.m4a`, { force: true });
  console.log(`✔ ${NOBGM}`);
}
console.log("\ncheck the result with: npm run verify");
