// Render the film.   node scripts/render.mjs [--3d | --fx] [extra remotion args]
//   --flow renders the separate object film "흐름을 바꾸는 한 사람" (composition LeaderFlow, sound: public/audio/flow.m4a)
//   --fx renders the particle edition (composition LeadershipFX) to output/LeadershipFX_*, the same way as --3d
//   --3d renders the Three.js edition instead (composition Leadership3D, software WebGL) to output/Leadership3D_*
//   output/Leadership_Final.mp4      1080×1920, 30 fps, 900 frames, H.264 yuv420p (Rec.709) + AAC 48 kHz stereo, fast start
//   output/Leadership_NoText.mp4     the same without the subtitles
//   output/Leadership_Silent.mp4     the final picture without its sound
//   output/Leadership_Thumbnail.png  the cover (the last scene, "한 사람의 힘")
import { execFileSync } from "node:child_process";
import { existsSync, mkdirSync, rmSync, writeFileSync } from "node:fs";

const ED = process.argv.includes("--flow") ? "Flow" : process.argv.includes("--fx") ? "FX" : process.argv.includes("--3d") ? "3D" : "", is3d = ED !== "", ENTRY = "src/index.ts", COMP = ED === "Flow" ? "LeaderFlow" : `Leadership${ED}`, NAME = `output/${COMP}`, extra = process.argv.slice(2).filter((a) => !["--3d", "--fx", "--flow"].includes(a));
const SOUND = ED === "Flow" ? "public/audio/flow.m4a" : "output/Leadership_Final.mp4", COVER = ED === "Flow" ? 704 : 784, FRAMES = ED === "Flow" ? 1020 : 900;   // where the WebGL editions take their sound from; the cover frame
const PART = 150;   // frames per browser in the 3D render
const npx = (args) => execFileSync("npx", args, { stdio: "inherit", shell: process.platform === "win32" });
const shell = process.env.CHROME ?? "/opt/pw-browsers/chromium_headless_shell-1243/chrome-headless-shell-linux64/chrome-headless-shell";
const browser = [...(existsSync(shell) ? [`--browser-executable=${shell}`] : []), ...(is3d ? ["--gl=swangle", "--timeout=300000"] : [])];   // software WebGL keeps every core busy: give a fresh tab time to load its fonts
const common = [...browser, "--codec=h264", "--pixel-format=yuv420p", "--color-space=bt709", "--audio-codec=aac", "--audio-bitrate=256k", "--crf=16"];
const ff = (args) => npx(["remotion", "ffmpeg", "-loglevel", "error", "-y", ...args]);
const META = ["-bsf:v", "h264_metadata=colour_primaries=1:transfer_characteristics=1:matrix_coefficients=1", "-movflags", "+faststart"];
const film = async (out, props) => {
  if (!is3d) {
    npx(["remotion", "render", ENTRY, COMP, "work/.tmp.mp4", ...common, `--props=${JSON.stringify(props)}`, ...extra]);
    ff(["-i", "work/.tmp.mp4", "-c", "copy", ...META, out]); rmSync("work/.tmp.mp4"); return;
  }
  // The 3D picture is rendered in parts, each in a fresh browser: software WebGL holds on to memory frame after frame,
  // and a 900-frame run ends with the tab killed. The parts are joined without re-encoding; the sound (the same mix)
  // is taken from the 2D film, so render that one first. (The renderer is called directly: the CLI's progress bar
  // throws when a frame is rendered twice.)
  if (!existsSync(SOUND)) throw new Error(`missing ${SOUND}: ${ED === "Flow" ? "run scripts/build_audio_flow.py" : "render the 2D film first (npm run render); the 3D editions take its sound track"}`);
  const { bundle } = await import("@remotion/bundler"), { renderMedia, selectComposition } = await import("@remotion/renderer");
  serveUrl ??= await bundle({ entryPoint: ENTRY });
  const chrome = { browserExecutable: existsSync(shell) ? shell : undefined, chromiumOptions: { gl: "swangle" }, timeoutInMilliseconds: 300000, logLevel: "error" }, conc = Number((extra.find((a) => a.startsWith("--concurrency=")) ?? "=2").split("=")[1]), parts = [];
  for (let a = 0; a < FRAMES; a += PART) {
    const p = `work/.part${String(a).padStart(3, "0")}.mp4`, t0 = Date.now(), composition = await selectComposition({ serveUrl, id: COMP, inputProps: props, ...chrome });
    await renderMedia({ composition, serveUrl, codec: "h264", outputLocation: p, inputProps: props, frameRange: [a, Math.min(FRAMES - 1, a + PART - 1)], muted: true, crf: 16, pixelFormat: "yuv420p", colorSpace: "bt709", concurrency: conc, ...chrome });
    console.log(`  frames ${a}–${Math.min(FRAMES - 1, a + PART - 1)}: ${((Date.now() - t0) / 1000).toFixed(0)} s`); parts.push(p);
  }
  writeFileSync("work/.parts.txt", parts.map((p) => `file '${p.replace("work/", "")}'`).join("\n") + "\n");
  execFileSync("ffmpeg", ["-loglevel", "error", "-y", "-f", "concat", "-safe", "0", "-i", "work/.parts.txt", "-i", SOUND, "-map", "0:v", "-map", "1:a", "-c", "copy", "-t", String(FRAMES / 30), ...META, out], { stdio: "inherit" });
  for (const p of [...parts, "work/.parts.txt"]) rmSync(p);
};
let serveUrl;
mkdirSync("output", { recursive: true }); mkdirSync("work", { recursive: true });
await film(`${NAME}_Final.mp4`, { sound: true, text: true, cover: false });
ff(["-i", `${NAME}_Final.mp4`, "-c:v", "copy", "-an", "-movflags", "+faststart", `${NAME}_Silent.mp4`]);
await film(`${NAME}_NoText.mp4`, { sound: true, text: false, cover: false });
npx(["remotion", "still", ENTRY, COMP, `${NAME}_Thumbnail.png`, `--frame=${COVER}`, `--props=${JSON.stringify({ sound: false, text: false, cover: true })}`, ...browser]);
console.log(`✔ ${NAME}_Final.mp4, _NoText.mp4, _Silent.mp4, _Thumbnail.png\n\ncheck with: npm run verify${ED ? ` -- --${ED.toLowerCase()}` : ""}`);
