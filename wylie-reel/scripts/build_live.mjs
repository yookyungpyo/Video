// 렌더링 없이 보는 미리보기 페이지를 output/live/ 에 만든다: npm run build:live
import { build } from "esbuild";
import fs from "node:fs";
import path from "node:path";
const root = path.resolve(import.meta.dirname, ".."), out = path.join(root, "output/live"), read = (d) => fs.readdirSync(d, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? read(path.join(d, e.name)) : /\.(tsx?|js)$/.test(e.name) ? [fs.readFileSync(path.join(d, e.name), "utf8")] : []));
const glyphs = [...new Set([...read(path.join(root, "src/intro")), ...read(path.join(root, "src/real")), fs.readFileSync(path.join(root, "../wylie-building/model.js"), "utf8")].join("").replace(/\s/g, ""))].sort().join("");
fs.mkdirSync(path.join(out, "audio"), { recursive: true });
await build({ entryPoints: [path.join(root, "src/live/live.tsx")], outfile: path.join(out, "live.js"), bundle: true, minify: true, format: "iife", target: "es2020", jsx: "automatic", legalComments: "eof", nodePaths: [path.join(root, "node_modules")],
  define: { "process.env.NODE_ENV": '"production"', GLYPHS: JSON.stringify(glyphs) }, loader: { ".css": "empty" } }); // 글꼴은 페이지가 Google Fonts에서 받는다
fs.copyFileSync(path.join(root, "live/index.html"), path.join(out, "index.html"));
for (const f of ["intro_music.mp3", "intro_sfx.mp3"]) fs.copyFileSync(path.join(root, "public/audio", f), path.join(out, "audio", f));
console.log(`글자 ${glyphs.length}개, live.js ${(fs.statSync(path.join(out, "live.js")).size / 1024).toFixed(0)}KB → ${out}`);
