import React, { useEffect, useLayoutEffect, useRef, useState } from "react";
import { continueRender, delayRender, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import { createLook } from "../real/look";
import { LAYERS, Layer, Shot } from "./config";
import { Photos, Quality, Set3D, build, draw, drawHero, smooth } from "./scene";
export type { Quality } from "./scene";

/** 실제 사진들. 파일이 없으면 그 자리는 3D 장면이 대신한다 */
const NAMES = [...new Set([...LAYERS.flatMap((l) => (l.photo ? [l.photo] : [])), "poster", "card"])];
const load = (name: string) => new Promise<[string, HTMLImageElement | null]>((ok) => { const im = new Image(); im.onload = () => im.decode().catch(() => {}).then(() => ok([name, im])); im.onerror = () => ok([name, null]); im.src = staticFile(`photos/${name}.jpg`); });

let ready: Set3D | null = null, photos: Photos | null = null;
const looks: Record<string, Set3D["look"]> = {};
const tune = (st: Set3D, { w, h, samples }: Quality) => {
  const k = `${w}x${h}`; st.samples = samples;
  if (st.look !== looks[k]) { st.gl.setSize(w, h, false); st.look = looks[k] ??= createLook(st.gl, w, h, true); }
};
/** 미리보기 페이지: 재생하다가 멈칫하지 않도록 거리를 미리 짓고, 장면마다 한 번씩 그려 둔다. say: 진행 정도(0~1) */
export const prepare = async (q: Quality, shadow: number, say: (p: number) => void) => {
  const rest = () => new Promise((r) => requestAnimationFrame(() => setTimeout(r, 0))), shots: [number, Shot][] = [[30, "start"], [250, "street"], [440, "street"], [590, "street"], [780, "table"], [880, "sofa"], [940, "wall"], [1100, "lift"], [1215, "lift"], [1300, "lift"], [1480, "lift"], [1650, "dawn"]];
  photos = {}; await rest(); const st = build(q.w, q.h); st.gl.debug.checkShaderErrors = false; st.sun.shadow.mapSize.set(shadow, shadow); tune(st, q); say(0.3);
  for (const [i, [f, shot]] of shots.entries()) { await rest(); draw(st, f, shot); st.gl.getContext().finish(); say(0.3 + (0.7 * (i + 1)) / shots.length); }
  ready = st; return st.gl;
};

/** 사진을 화면에 꽉 차게, 천천히 다가가며 그린다. 사진 자체는 고치지 않는다 */
const paste = (out: CanvasRenderingContext2D, im: HTMLImageElement, l: Layer, f: number) => {
  const { width: W, height: H } = out.canvas, [a, b, cx, cy] = l.zoom ?? [1, 1, 0.5, 0.5], z = a + (b - a) * ((f - l.from) / (l.to - l.from)), k = Math.max(W / im.width, H / im.height) * z, w = im.width * k, h = im.height * k;
  out.imageSmoothingQuality = "high"; out.drawImage(im, (W - w) * cx, (H - h) * cy, w, h);
};
/** 지난 해들의 사진이 하나라도 없으면 4층에서 바로 아침 하늘로 넘어간다 */
const plan = (pics: Photos) => (LAYERS.some((l) => l.shot === "past" && !pics[l.photo!]) ? LAYERS.filter((l) => l.shot !== "past").map((l) => (l.shot === "dawn" ? { ...l, from: 1520 } : l)) : LAYERS);
const compose = (out: CanvasRenderingContext2D, st: Set3D, pics: Photos, f: number) => {
  const alpha = (l: Layer) => (l.fade ? smooth((f - l.from + 1) / (l.fade + 1)) : 1);
  let on = plan(pics).filter((l) => f >= l.from && f < l.to && (!l.photo || pics[l.photo])); const top = on.map((l) => alpha(l) >= 1).lastIndexOf(true); on = on.slice(Math.max(0, top)); // 다 덮인 장면은 그리지 않는다
  let cover = 0, over: Shot | null = null;
  const plane = () => { if (over) { drawHero(st, f, over); out.globalAlpha = cover; out.drawImage(st.gl.domElement, 0, 0); } cover = 0; over = null; }; // 사진 위로 노란 비행기가 지나간다
  for (const l of on) {
    if (!l.photo || (over && over !== l.shot)) plane();
    out.globalAlpha = alpha(l);
    if (l.photo) { paste(out, pics[l.photo]!, l, f); cover = 1 - (1 - cover) * (1 - alpha(l)); over = l.shot; } else { draw(st, f, l.shot); out.globalAlpha = alpha(l); out.drawImage(st.gl.domElement, 0, 0); }
  }
  plane(); out.globalAlpha = 1;
};

export const Flight: React.FC<{ live?: Quality }> = ({ live }) => {
  const f = useCurrentFrame(), { width, height } = useVideoConfig(), ref = useRef<HTMLCanvasElement>(null), stage = useRef<Set3D | null>(null);
  const [pics, setPics] = useState<Photos | null>(photos), [handle] = useState(() => (photos ? null : delayRender("Loading photos")));
  useEffect(() => { if (!pics) Promise.all(NAMES.map(load)).then((l) => setPics((photos = Object.fromEntries(l)))); }, [pics]);
  useLayoutEffect(() => {
    if (!pics) return; const st = (stage.current ??= ready ?? build(width, height, pics)); if (live) tune(st, live);
    compose(ref.current!.getContext("2d")!, st, pics, f);
  }, [f, width, height, live, pics]);
  useEffect(() => { if (pics && handle !== null) continueRender(handle); }, [pics, handle]);
  return <canvas ref={ref} width={live?.w ?? width} height={live?.h ?? height} style={{ position: "absolute", inset: 0, width: "100%", height: "100%" }} />;
};
