import React, { useEffect, useLayoutEffect, useRef, useState } from "react";
import { continueRender, delayRender, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import { createLook } from "../real/look";
import { LAYERS, Layer, REWIND, Shot } from "./config";
import { Quality, Set3D, build, draw, smooth } from "./scene";
export type { Quality } from "./scene";

/** 실제 사진들. 파일이 없으면 그 자리는 비워 둔다 (저장소에는 직원 사진을 올리지 않는다) */
type Photos = Record<string, HTMLImageElement | null | undefined>;
/** 영상 장면은 한 장씩 이어진 사진으로 다룬다 */
const still = (l: Extract<Layer, { photo: string } | { clip: string }>, f: number) => ("photo" in l ? l.photo : `${l.clip}/${String(Math.floor(f) - l.from + 1).padStart(4, "0")}`);
const NAMES = [...new Set(LAYERS.flatMap((l) => ("photo" in l ? [l.photo] : "photos" in l ? l.photos.map((p) => p[0]) : "clip" in l ? Array.from({ length: l.to - l.from }, (_, i) => still(l, l.from + i)) : [])))];
const load = (name: string) => new Promise<[string, HTMLImageElement | null]>((ok) => { const im = new Image(); im.onload = () => im.decode().catch(() => {}).then(() => ok([name, im])); im.onerror = () => ok([name, null]); im.src = staticFile(`photos/${name}.jpg`); });

let ready: Set3D | null = null, photos: Photos | null = null;
const looks: Record<string, Set3D["look"]> = {};
const tune = (st: Set3D, { w, h, samples }: Quality) => {
  const k = `${w}x${h}`; st.samples = samples;
  if (st.look !== looks[k]) { st.gl.setSize(w, h, false); st.look = looks[k] ??= createLook(st.gl, w, h, true); }
};
/** 미리보기 페이지: 재생하다가 멈칫하지 않도록 거리를 미리 짓고, 장면마다 한 번씩 그려 둔다. say: 진행 정도(0~1) */
export const prepare = async (q: Quality, shadow: number, say: (p: number) => void) => {
  const rest = () => new Promise((r) => requestAnimationFrame(() => setTimeout(r, 0))), shots: [number, Shot][] = [[30, "start"], [420, "start"], [600, "street"], [860, "street"], [1120, "street"], [2300, "rise"], [2420, "rise"], [2775, "dawn"]];
  photos = {}; await rest(); const st = build(q.w, q.h); st.gl.debug.checkShaderErrors = false; st.sun.shadow.mapSize.set(shadow, shadow); tune(st, q); say(0.3);
  for (const [i, [f, shot]] of shots.entries()) { await rest(); draw(st, f, shot); st.gl.getContext().finish(); say(0.3 + (0.7 * (i + 1)) / shots.length); }
  ready = st; return st.gl;
};

/** 사진을 화면에 꽉 차게, 천천히 다가가며 그린다. 사진 자체는 고치지 않는다 */
const paste = (out: CanvasRenderingContext2D, im: HTMLImageElement, l: Extract<Layer, { photo: string } | { clip: string }>, f: number) => {
  const { width: W, height: H } = out.canvas, [a, b, cx, cy] = "clip" in l ? [1, 1, 0.5, 0.5] : l.zoom ?? [1, 1.05, 0.5, 0.5], z = a + (b - a) * ((f - l.from) / (l.to - l.from)), k = Math.max(W / im.width, H / im.height) * z, w = im.width * k, h = im.height * k;
  out.imageSmoothingQuality = "high"; out.drawImage(im, (W - w) * cx, (H - h) * cy, w, h);
};
/** 넷으로 나눈 화면. 한 칸씩 나타나고, 같은 칸에 다음 사진이 오면 겹쳐 바뀐다 */
const GAP = 6;
const grid = (out: CanvasRenderingContext2D, pics: Photos, l: Extract<Layer, { photos: unknown }>, f: number) => {
  const { width: W, height: H } = out.canvas, g = (GAP * W) / 1920, w = W / 2, h = H / 2;
  for (const [name, cell, at] of l.photos) { const im = pics[name], a = smooth((f - at + 1) / (l.fade + 1)); if (!im || a <= 0) continue; const x = (cell % 2) * w, y = (cell >> 1) * h, z = 1 + 0.035 * ((f - at) / 75), k = Math.max(w / im.width, h / im.height) * z, iw = im.width * k, ih = im.height * k;
    out.save(); out.globalAlpha = a; out.imageSmoothingQuality = "high"; out.beginPath(); out.rect(x, y, w, h); out.clip(); out.drawImage(im, x + (w - iw) / 2, y + (h - ih) / 2, iw, ih); out.restore(); }
  out.globalAlpha = filled(l, f); out.fillStyle = "#0b0c10"; out.fillRect(w - g / 2, 0, g, H); out.fillRect(0, h - g / 2, W, g);
};
/** 네 칸이 다 찬 정도 */
const filled = (l: Extract<Layer, { photos: unknown }>, f: number) => smooth((f - Math.max(...[0, 1, 2, 3].map((c) => Math.min(...l.photos.filter((p) => p[1] === c).map((p) => p[2])))) + 1) / (l.fade + 1));
const compose = (out: CanvasRenderingContext2D, st: Set3D, pics: Photos, f: number, again = 0, go = 0) => {
  const alpha = (l: Layer) => ("photos" in l ? filled(l, f) : l.fade ? smooth((f - l.from + 1) / (l.fade + 1)) : 1);
  let on = LAYERS.filter((l) => f >= l.from && f < l.to && (!("photo" in l || "clip" in l) || pics[still(l, f)])); const top = on.map((l) => alpha(l) >= 1).lastIndexOf(true); on = on.slice(Math.max(0, top)); // 다 덮인 장면은 그리지 않는다
  out.globalAlpha = 1; out.fillStyle = "#0b0c10"; out.fillRect(0, 0, out.canvas.width, out.canvas.height);
  for (const l of on) if ("photo" in l || "clip" in l) { out.globalAlpha = alpha(l); paste(out, pics[still(l, f)]!, l, f); } else if ("photos" in l) grid(out, pics, l, f); else if ("rewind" in l) rewind(out, st, pics, f); else { draw(st, f, l.shot, again, go); out.globalAlpha = alpha(l); out.drawImage(st.gl.domElement, 0, 0); }
  out.globalAlpha = 1;
};
/** 되감기: 지나간 장면을 다시 그려, 뒤로 물러나며 겹쳐 지나가게 한다. 빠른 동안은 그 사이의 순간들을 겹쳐 번지게 한다 */
let spare: CanvasRenderingContext2D | null = null, tiny: CanvasRenderingContext2D | null = null;
const rewind = (out: CanvasRenderingContext2D, st: Set3D, pics: Photos, f: number) => {
  const { width: W, height: H } = out.canvas, { stops, street, first, launch } = REWIND, full = st.samples, n = Math.max(3, full);
  if (!spare || spare.canvas.width !== W || spare.canvas.height !== H) { const c = document.createElement("canvas"); c.width = W; c.height = H; spare = c.getContext("2d")!; }
  tiny ??= Object.assign(document.createElement("canvas"), { width: 16, height: 9 }).getContext("2d", { willReadFrequently: true })!;
  const old = spare, calm = smooth((f - stops[0][0]) / 9);
  // 밝은 사진과 어두운 사진이 번갈아 지나가도 번쩍이지 않게 밝기를 고르게 누른다
  const even = () => { tiny!.drawImage(old.canvas, 0, 0, 16, 9); const d = tiny!.getImageData(0, 0, 16, 9).data; let y = 0; for (let i = 0; i < d.length; i += 4) y += (0.21 * d[i] + 0.72 * d[i + 1] + 0.07 * d[i + 2]) / 255 / 144; old.globalAlpha = calm * Math.max(0, 1 - 0.3 / Math.max(y, 0.01)); old.fillStyle = "#07080c"; old.fillRect(0, 0, W, H); old.globalAlpha = 1; };
  if (f < street.from + 3) stops.forEach(([at, src], k) => {
    const next = stops[k + 1]?.[0] ?? street.from, d = k ? 3 : 1, u = (f - at) / (next + 3 - at); if (u < 0 || u >= 1) return;
    compose(old, st, pics, src - (f - at) * (k ? 1 : 0)); even(); const z = k ? 1.01 + 0.3 * (1 - u) ** 1.6 : 1, a = smooth((f - at + 1) / (d + 1)); out.imageSmoothingQuality = "high";
    for (let i = 0; i < 6; i++) { const q = z * (1 + (k ? 0.05 * (1 - u) : 0) * (i / 5)); out.globalAlpha = a / (i * a + 1); out.drawImage(old.canvas, (W * (1 - q)) / 2, (H * (1 - q)) / 2, W * q, H * q); }
  });
  if (f >= street.from) {
    const back = (g: number) => { const u = Math.min(1, Math.max(0, (g - street.from) / (street.to - street.from))); return first + (street.at - first) * (1 - u) ** 1.7; }, go = (g: number) => first + 0.2 * Math.max(0, Math.min(g, launch.from) - street.to) + (launch.at - first) * Math.max(0, (g - launch.from) / (launch.to - launch.from)) ** 1.8;
    const at = (g: number) => (g < street.to ? back(g) : go(g)), again = smooth((f - street.to - 4) / 12), fast = Math.abs(at(f + 0.5) - at(f - 0.5)) > 2 || f > launch.from, m = fast ? n : 1, over = smooth((f - street.from + 1) / 4);
    st.samples = fast ? 1 : full;
    for (let i = 0; i < m; i++) { const g = f + (fast ? 0.8 * ((i + 0.5) / m - 0.5) : 0); compose(old, st, pics, at(g), again, Math.min(1, Math.max(0, (g - launch.from) / (launch.to - launch.from))) ** 1.5); even(); out.globalAlpha = over / (i * over + 1); out.drawImage(old.canvas, 0, 0); }
    st.samples = full;
  }
  out.globalAlpha = 1;
};

export const Flight: React.FC<{ live?: Quality }> = ({ live }) => {
  const f = useCurrentFrame(), { width, height } = useVideoConfig(), ref = useRef<HTMLCanvasElement>(null), stage = useRef<Set3D | null>(null);
  const [pics, setPics] = useState<Photos | null>(photos), [handle] = useState(() => (photos ? null : delayRender("Loading photos")));
  useEffect(() => { if (!pics) Promise.all(NAMES.map(load)).then((l) => setPics((photos = Object.fromEntries(l)))); }, [pics]);
  useLayoutEffect(() => {
    if (!pics) return; const st = (stage.current ??= ready ?? build(width, height)); if (live) tune(st, live);
    compose(ref.current!.getContext("2d")!, st, pics, f);
  }, [f, width, height, live, pics]);
  useEffect(() => { if (pics && handle !== null) continueRender(handle); }, [pics, handle]);
  return <canvas ref={ref} width={live?.w ?? width} height={live?.h ?? height} style={{ position: "absolute", inset: 0, width: "100%", height: "100%" }} />;
};
