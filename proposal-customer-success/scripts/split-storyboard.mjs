// Cut the combined storyboard (storyboard.png, 2 columns x 5 rows) into its ten scenes with sharp.
//
//   npm run split
//
// Writes  scenes/scene_01.png … scene_10.png      the scenes, original pixels (left to right, top to bottom)
//         public/scenes/scene_01.jpg … _10.jpg    working copies for the film, enlarged 3x (Lanczos)
//         src/data/scenes.json                     sizes
//
// Nothing is divided evenly: the white separators are found in the pixels: first the horizontal ones across the
// whole sheet (rows), then, inside every row on its own, the vertical ones (columns). Each scene is then trimmed
// until neither a rest of a white line nor the black hairline beside it is left on any edge. Nothing is redrawn.
// A replacement picture for one scene can be put in scenes-hires/scene_XX.png.
import { existsSync, mkdirSync, writeFileSync } from "node:fs";
import sharp from "sharp";

const SRC = "storyboard.png";
const ROWS = [2, 2, 2];             // scenes per row — only the counts; the positions come from the pixels
const UPSCALE = 3, PANEL_W = 1080;
const WHITE = 205;                  // a separator pixel is at least this bright
const { data, info } = await sharp(SRC).removeAlpha().greyscale().raw().toBuffer({ resolveWithObject: true });
const { width: W, height: H } = info;
const px = (x, y) => data[y * W + x];

/** share of near-white pixels of a row (y) between x0..x1, or of a column (x) between y0..y1 */
const whiteRow = (y, x0, x1) => { let n = 0; for (let x = x0; x <= x1; x++) n += px(x, y) >= WHITE; return n / (x1 - x0 + 1); };
const whiteCol = (x, y0, y1) => { let n = 0; for (let y = y0; y <= y1; y++) n += px(x, y) >= WHITE; return n / (y1 - y0 + 1); };
/** runs of consecutive indices for which test() holds */
const runs = (from, to, test) => {
  const out = [];
  for (let i = from; i <= to; i++) if (test(i)) (out.length && i - out.at(-1)[1] <= 2 ? (out.at(-1)[1] = i) : out.push([i, i]));
  return out;
};
/** content spans between separator runs (the sheet edge counts as a separator) */
const between = (from, to, seps) => {
  const edges = [from - 1, ...seps.flatMap(([a, b]) => [a, b]), to + 1];
  const spans = [];
  for (let i = 0; i < edges.length; i += 2) if (edges[i + 1] - edges[i] > 40) spans.push([edges[i] + 1, edges[i + 1] - 1]);
  return spans;
};

// a separator row is mostly white; the lowest one is thinner and not perfectly straight, hence the low bar
const rowSeps = runs(0, H - 1, (y) => whiteRow(y, 0, W - 1) > 0.45);
const rows = between(0, H - 1, rowSeps);
if (rows.length !== ROWS.length) throw new Error(`found ${rows.length} rows instead of ${ROWS.length}`);
const meanRow = (y, x0, x1) => { let v = 0; for (let x = x0; x <= x1; x++) v += px(x, y); return v / (x1 - x0 + 1); };
const meanCol = (x, y0, y1) => { let v = 0; for (let y = y0; y <= y1; y++) v += px(x, y); return v / (y1 - y0 + 1); };
mkdirSync("scenes", { recursive: true });
mkdirSync("public/scenes", { recursive: true });
console.log(`storyboard: ${SRC}  ${W}x${H}  →  rows of ${ROWS.join(" + ")}`);
const scenes = [];
let n = 0;
for (let r = 0; r < rows.length; r++) {
  const [y0, y1] = rows[r];
  const colSeps = runs(0, W - 1, (x) => whiteCol(x, y0 + 6, y1 - 6) > 0.9);
  const cols = between(0, W - 1, colSeps);
  if (cols.length !== ROWS[r]) throw new Error(`row ${r + 1}: found ${cols.length} scenes instead of ${ROWS[r]}`);
  for (const [cx0, cx1] of cols) {
    n++;
    let [l, t, rt, b] = [cx0, y0, cx1, y1];
    // trim every edge until it is neither a rest of the white separator (clearly brighter than the picture just
    // inside it) nor the black hairline that frames the separators (clearly darker than the picture just inside it)
    const off = (edge, inner) => edge > inner + 14 || (edge < 9 && inner > edge + 5);
    for (let k = 0; k < 14; k++) {
      if (off(meanRow(t, l + 8, rt - 8), meanRow(t + 12, l + 8, rt - 8))) t++;
      if (off(meanRow(b, l + 8, rt - 8), meanRow(b - 12, l + 8, rt - 8))) b--;
      if (off(meanCol(l, t + 8, b - 8), meanCol(l + 12, t + 8, b - 8))) l++;
      if (off(meanCol(rt, t + 8, b - 8), meanCol(rt - 12, t + 8, b - 8))) rt--;
    }
    [l, t, rt, b] = [l + 1, t + 1, rt - 1, b - 1];     // one more pixel of safety on every side
    const id = `scene_${String(n).padStart(2, "0")}`;
    const box = { left: l, top: t, width: rt - l + 1, height: b - t + 1 };
    await sharp(SRC).extract(box).png().toFile(`scenes/${id}.png`);
    const hires = `scenes-hires/${id}.png`;
    const from = existsSync(hires) ? hires : `scenes/${id}.png`;
    const meta = await sharp(from).metadata();
    const pipe = existsSync(hires) ? sharp(from) : sharp(from).resize({ width: meta.width * UPSCALE, kernel: "lanczos3" }).sharpen({ sigma: 0.7, m1: 0.5, m2: 0.5 });
    await pipe.jpeg({ quality: 94 }).toFile(`public/scenes/${id}.jpg`);
    // colours along the top and the bottom edge (16 columns, left to right) — the dark continuation above and
    // below the picture window is built from them (src/components/Stage.tsx, Backdrop)
    const edge = async (top) => {
      const hh = Math.max(4, Math.round(box.height * 0.05));
      const { data: px } = await sharp(SRC).extract({ left: box.left, top: top ? box.top : box.top + box.height - hh, width: box.width, height: hh }).removeAlpha().blur(3).resize(16, 1, { fit: "fill", kernel: "cubic" }).raw().toBuffer({ resolveWithObject: true });
      return Array.from({ length: 16 }, (_, i) => "#" + [0, 1, 2].map((c) => px[i * 3 + c].toString(16).padStart(2, "0")).join(""));
    };
    const [topEdge, bottomEdge] = [await edge(true), await edge(false)];
    scenes.push({ n, file: `scenes/${id}.jpg`, srcW: meta.width, srcH: meta.height, aspect: +(meta.width / meta.height).toFixed(4),
      source: existsSync(hires) ? "scenes-hires" : "storyboard", magnification: +(PANEL_W / meta.width).toFixed(2), topEdge, bottomEdge });
    console.log(`${id}  x ${l}–${rt}  y ${t}–${b}  →  ${box.width}x${box.height}  aspect ${(box.width / box.height).toFixed(3)}  (on screen x${(PANEL_W / meta.width).toFixed(2)})`);
  }
}
writeFileSync("src/data/scenes.json", JSON.stringify({ storyboard: SRC, scenes }, null, 1) + "\n");
