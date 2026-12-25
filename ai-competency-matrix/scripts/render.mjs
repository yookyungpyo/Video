// Render the film.   node scripts/render.mjs [preview|final|all] [extra remotion args]
//
//   preview  output/ai-competency-matrix-preview.mp4   540×960, fast — look at this first
//   final    output/ai-competency-matrix-final.mp4     1080×1920, 30 fps, 1200 frames, H.264 yuv420p + AAC 48 kHz, faststart
//
// The faststart pass also writes the full Rec.709 colour tags (primaries, transfer, matrix) without re-encoding.
// Extra args go to `remotion render`, e.g.  node scripts/render.mjs final --concurrency=4
// Sound off:  --props='{"music":false}'  or  --props='{"sfx":false}'
import { execFileSync } from "node:child_process";
import { mkdirSync, rmSync } from "node:fs";

const ENTRY = "src/index.ts", COMP = "AiCompetencyMatrix", OUT = "output";
const [mode = "final", ...extra] = process.argv.slice(2);
const npx = (args) => execFileSync("npx", args, { stdio: "inherit", shell: process.platform === "win32" });
const common = ["--codec=h264", "--pixel-format=yuv420p", "--color-space=bt709", "--audio-codec=aac", "--audio-bitrate=256k"];
const faststart = (src, dst) => { npx(["remotion", "ffmpeg", "-loglevel", "error", "-y", "-i", src, "-c", "copy", "-bsf:v", "h264_metadata=colour_primaries=1:transfer_characteristics=1:matrix_coefficients=1", "-color_primaries", "bt709", "-color_trc", "bt709", "-colorspace", "bt709", "-movflags", "+faststart", dst]); rmSync(src, { force: true }); };

mkdirSync(OUT, { recursive: true });
if (mode === "preview" || mode === "all") {
  npx(["remotion", "render", ENTRY, COMP, `${OUT}/.preview.mp4`, ...common, "--scale=0.5", "--crf=22", ...extra]);
  faststart(`${OUT}/.preview.mp4`, `${OUT}/ai-competency-matrix-preview.mp4`);
  console.log(`✔ ${OUT}/ai-competency-matrix-preview.mp4`);
}
if (mode === "final" || mode === "all") {
  npx(["remotion", "render", ENTRY, COMP, `${OUT}/.final.mp4`, ...common, "--crf=15", ...extra]);
  faststart(`${OUT}/.final.mp4`, `${OUT}/ai-competency-matrix-final.mp4`);
  console.log(`✔ ${OUT}/ai-competency-matrix-final.mp4`);
}
console.log("\ncheck the result with: npm run verify");
