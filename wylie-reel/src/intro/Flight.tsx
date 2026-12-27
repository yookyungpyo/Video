import React, { useEffect, useLayoutEffect, useRef, useState } from "react";
import { continueRender, delayRender, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import { createLook } from "../real/look";
import { LAYERS, Layer, Shot } from "./config";
import { Quality, Set3D, build, draw, smooth } from "./scene";
export type { Quality } from "./scene";

/** 실제 사진들. 파일이 없으면 그 자리는 비워 둔다 (저장소에는 직원 사진을 올리지 않는다) */
type Photos = Record<string, HTMLImageElement | null | undefined>;
const NAMES = [...new Set(LAYERS.flatMap((l) => ("photo" in l ? [l.photo] : "photos" in l ? l.photos.map((p) => p[0]) : [])))];
const load = (name: string) => new Promise<[string, HTMLImageElement | null]>((ok) => { const im = new Image(); im.onload = () => im.decode().catch(() => {}).then(() => ok([name, im])); im.onerror = () => ok([name, null]); im.src = staticFile(`photos/${name}.jpg`); });

let ready: Set3D | null = null, photos: Photos | null = null;
const looks: Record<string, Set3D["look"]> = {};
const tune = (st: Set3D, { w, h, samples }: Quality) => {
  const k = `${w}x${h}`; st.samples = samples;
  if (st.look !== looks[k]) { st.gl.setSize(w, h, false); st.look = looks[k] ??= createLook(st.gl, w, h, true); }
};
/** 미리보기 페이지: 재생하다가 멈칫하지 않도록 거리를 미리 짓고, 장면마다 한 번씩 그려 둔다. say: 진행 정도(0~1) */
export const prepare = async (q: Quality, shadow: number, say: (p: number) => void) => {
  const rest = () => new Promise((r) => requestAnimationFrame(() => setTimeout(r, 0))), shots: [number, Shot][] = [[30, "start"], [420, "start"], [600, "street"], [860, "street"], [1120, "street"], [2284, "rise"], [2420, "rise"], [2675, "dawn"]];
  photos = {}; await rest(); const st = build(q.w, q.h); st.gl.debug.checkShaderErrors = false; st.sun.shadow.mapSize.set(shadow, shadow); tune(st, q); say(0.3);
  for (const [i, [f, shot]] of shots.entries()) { await rest(); draw(st, f, shot); st.gl.getContext().finish(); say(0.3 + (0.7 * (i + 1)) / shots.length); }
  ready = st; return st.gl;
};

/** 사진을 화면에 꽉 차게, 천천히 다가가며 그린다. 사진 자체는 고치지 않는다 */
const paste = (out: CanvasRenderingContext2D, im: HTMLImageElement, l: Extract<Layer, { photo: string }>, f: number) => {
  const { width: W, height: H } = out.canvas, [a, b, cx, cy] = l.zoom ?? [1, 1.05, 0.5, 0.5], z = a + (b - a) * ((f - l.from) / (l.to - l.from)), k = Math.max(W / im.width, H / im.height) * z, w = im.width * k, h = im.height * k;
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
const compose = (out: CanvasRenderingContext2D, st: Set3D, pics: Photos, f: number) => {
  const alpha = (l: Layer) => ("photos" in l ? filled(l, f) : l.fade ? smooth((f - l.from + 1) / (l.fade + 1)) : 1);
  let on = LAYERS.filter((l) => f >= l.from && f < l.to && (!("photo" in l) || pics[l.photo])); const top = on.map((l) => alpha(l) >= 1).lastIndexOf(true); on = on.slice(Math.max(0, top)); // 다 덮인 장면은 그리지 않는다
  out.globalAlpha = 1; out.fillStyle = "#0b0c10"; out.fillRect(0, 0, out.canvas.width, out.canvas.height);
  for (const l of on) if ("photo" in l) { out.globalAlpha = alpha(l); paste(out, pics[l.photo]!, l, f); } else if ("photos" in l) grid(out, pics, l, f); else { draw(st, l.at === undefined ? f : l.at + f - l.from, l.shot); out.globalAlpha = alpha(l); out.drawImage(st.gl.domElement, 0, 0); }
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
