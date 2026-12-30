// Render the film.   node scripts/render.mjs [preview|final|clean|all] [extra remotion args]
//
//   preview  work/preview.mp4           540×960, fast — look at this first
//   final    out/AI_Reels_Final.mp4     1080×1920, 30 fps, 990 frames (33 s), H.264 yuv420p (Rec.709) + AAC 48 kHz, CRF 17, faststart
//   clean    out/AI_Reels_Clean.mp4     the same without captions
//   all      final + clean + out/AI_Reels_Captions.srt + out/AI_Reels_Preview.jpg
import { execFileSync } from "node:child_process";
import { existsSync, mkdirSync, rmSync, writeFileSync } from "node:fs";

const ENTRY = "src/index.ts", COMP = "AIReels";
const [mode = "all", ...extra] = process.argv.slice(2);
const npx = (args) => execFileSync("npx", args, { stdio: "inherit", shell: process.platform === "win32" });
// a Chrome that is already on the machine (CHROME=/path/to/chrome-headless-shell), otherwise Remotion fetches its own
const shell = process.env.CHROME ?? "/opt/pw-browsers/chromium_headless_shell-1243/chrome-headless-shell-linux64/chrome-headless-shell";
const browser = existsSync(shell) ? [`--browser-executable=${shell}`] : [];
const common = [...browser, "--codec=h264", "--pixel-format=yuv420p", "--color-space=bt709", "--audio-codec=aac", "--audio-bitrate=256k"];
const faststart = (src, dst) => { npx(["remotion", "ffmpeg", "-loglevel", "error", "-y", "-i", src, "-c", "copy", "-bsf:v", "h264_metadata=colour_primaries=1:transfer_characteristics=1:matrix_coefficients=1", "-movflags", "+faststart", dst]); rmSync(src); };
const film = (dst, props, more = []) => { npx(["remotion", "render", ENTRY, COMP, dst + ".tmp.mp4", ...common, `--props=${JSON.stringify(props)}`, ...more, ...extra]); faststart(dst + ".tmp.mp4", dst); console.log(`✔ ${dst}`); };

/** the captions exactly as the brief times them */
const SRT = [
  ["00:00:00,000", "00:00:02,400", "AI가 못하는 일이\n점점 없어진다."], ["00:00:02,400", "00:00:04,000", "그런데 이상하다."],
  ["00:00:04,000", "00:00:06,600", "내가 못하는 일은\n여전히 그대로다."], ["00:00:06,600", "00:00:08,400", "나도 매일 AI를 쓴다."],
  ["00:00:08,400", "00:00:10,000", "기획서도 더 빨리 쓰고,"], ["00:00:10,000", "00:00:11,600", "자료도 더 빨리 찾는다."],
  ["00:00:11,600", "00:00:13,800", "그런데 디자이너인\n내 친구는"], ["00:00:13,800", "00:00:16,400", "자기가 그린 캐릭터로\n게임을 만들어 왔다."],
  ["00:00:16,400", "00:00:18,600", "“야, 너 코딩 못하잖아?”"], ["00:00:18,800", "00:00:19,400", "“응."], ["00:00:19,400", "00:00:21,000", "그래서 AI 썼는데?”"],
  ["00:00:21,200", "00:00:22,800", "그 순간 깨달았다."], ["00:00:22,800", "00:00:24,400", "나는 AI한테도"], ["00:00:24,400", "00:00:27,200", "내가 할 줄 아는 일만\n시키고 있었다."],
  ["00:00:27,200", "00:00:29,800", "AI가 못하는 일은\n점점 줄어드는데,"], ["00:00:29,800", "00:00:33,000", "당신이 못하는 일도\n줄어들고 있는가?"],
];

mkdirSync("out", { recursive: true }); mkdirSync("work", { recursive: true });
if (mode === "preview") film("work/preview.mp4", { sound: true, captions: true }, ["--scale=0.5", "--crf=24"]);
if (mode === "final" || mode === "all") film("out/AI_Reels_Final.mp4", { sound: true, captions: true }, ["--crf=17"]);
if (mode === "clean" || mode === "all") film("out/AI_Reels_Clean.mp4", { sound: true, captions: false }, ["--crf=17"]);
if (mode === "all" || mode === "final") {
  writeFileSync("out/AI_Reels_Captions.srt", SRT.map(([a, b, t], i) => `${i + 1}\n${a} --> ${b}\n${t}\n`).join("\n"));
  npx(["remotion", "ffmpeg", "-loglevel", "error", "-y", "-ss", "30.6", "-i", "out/AI_Reels_Final.mp4", "-frames:v", "1", "-q:v", "2", "out/AI_Reels_Preview.jpg"]);
  console.log("✔ out/AI_Reels_Captions.srt, out/AI_Reels_Preview.jpg");
}
