import React from "react";
import { Img, staticFile } from "remotion";
import { BARS, BASE, FINGERS, HANDS, PLATE6, PLATE8, S, nat } from "./data";
import { Cam, Glow, Layer, Stage, cam, camMix, onScreen, winMask, zoomAt } from "./components/Stage";
import { Copy, Row } from "./components/Type";
import { H, KR, LX, MUTE, RED, RED_RGB, TX, W, WHITE, WIN, easeExpo, easeIn, easeInOut, easeOut, hit, mix, ramp, rnd, spring } from "./theme";

const MASK = winMask();
type G = { g: number };
const pic = (n: number) => `scenes/scene_${String(n).padStart(2, "0")}.png`;
/** the picture once more, far behind itself: enlarged, dark and out of focus — the colour of the scene fills the window */
const Back: React.FC<{ n: number; c: Cam; a?: number; plate?: string }> = ({ n, c, a = 0.6, plate }) => <Stage n={n} c={cam(c.w * 2.1, c.cx, c.cy)} blur={46} filter="brightness(0.5) saturate(1.3)" opacity={a} plate={plate} />;
/** graphics over the picture in screen pixels, kept inside the picture's window */
const Hud: React.FC<{ children: React.ReactNode; opacity?: number; style?: React.CSSProperties }> = ({ children, opacity = 1, style }) => <div style={{ position: "absolute", left: 0, top: 0, width: W, height: H, opacity, WebkitMaskImage: MASK, maskImage: MASK, ...style }}>{children}</div>;
/** a red cross */
const Cross: React.FC<{ x: number; y: number; s: number; v: number; rot?: number; a?: number }> = ({ x, y, s, v, rot = 0, a = 1 }) => v <= 0.01 ? null : (
  <div style={{ position: "absolute", left: x - s / 2, top: y - s / 2, width: s, height: s, opacity: Math.min(1, v * 1.6) * a, transform: `rotate(${rot + (1 - Math.min(1, v)) * 40}deg) scale(${mix(0.3, 1, Math.min(1.15, v))})`, filter: `drop-shadow(0 6px 14px rgba(0,0,0,0.6))` }}>
    {[45, -45].map((r) => <div key={r} style={{ position: "absolute", left: 0, top: s * 0.4, width: s, height: s * 0.2, borderRadius: s * 0.05, background: RED, transform: `rotate(${r}deg)` }} />)}
  </div>
);
const shake = (g: number, at: number, amp = 16, len = 12): [number, number] => { const k = hit(g, at, len); return [amp * k * Math.sin(g * 2.9), amp * 0.7 * k * Math.cos(g * 3.7)]; };

/** S01 — the hook: red slashes cut the black, a hard push in, a giant 5. */
export const Scene1: React.FC<G> = ({ g }) => {
  const s = S(1), q = s.cues;
  if (g >= s.to) return null;
  const push = ramp(g, 4, 26, easeExpo), drift = ramp(g, 26, s.to), [sx, sy] = shake(g, q.five, 26, 14), five = ramp(g, q.five, q.five + 9, easeExpo), c = zoomAt(camMix(cam(1150, 0.6, 0.52), cam(1640 + 90 * drift, 0.64, 0.45), push), 1 + 0.06 * hit(g, q.five, 10), 0.64, 0.4);
  const h = s.caps[0];
  return (
    <>
      <Back n={1} c={c} a={0.6 * ramp(g, 4, 14)} />
      <Stage n={1} c={c} dx={sx} dy={sy} opacity={ramp(g, 3, 9)} filter={`brightness(${1 + 0.25 * hit(g, q.five, 10)})`} />
      <Hud>
        {[0, 1, 2].map((i) => { const p = ramp(g, i * 3, 13 + i * 3, easeInOut); return p <= 0 || p >= 1 ? null : <div key={i} style={{ position: "absolute", left: mix(-1500, 1300, p), top: 200 + i * 60, width: 1100 - i * 300, height: 1500, background: i === 1 ? "#A80015" : RED, transform: "skewX(-32deg)", opacity: 0.95 }} />; })}
        <div style={{ position: "absolute", left: 0, width: W, top: 330, height: 900, lineHeight: "900px", textAlign: "center", fontFamily: KR, fontSize: 880, fontWeight: 900, color: RED, opacity: five * (1 - ramp(g, q.line2 - 2, q.line2 + 8)), transform: `scale(${mix(0.2, 1, five) + 0.25 * ramp(g, q.five + 9, q.line2 + 8)})`, textShadow: "0 20px 80px rgba(0,0,0,0.7)" }}>5</div>
      </Hud>
      <Row text={h.lines[0].text} g={g} at={h.lines[0].at} step={5} y={1372} size={92} centre />
      <Row text={h.lines[1].text} g={g} at={h.lines[1].at} step={5} y={1500} size={140} weight={900} centre />
    </>
  );
};

/** S02 — look how busy I am: the clock spins, papers fly, the camera cannot hold still; then everything stops dead. */
export const Scene2: React.FC<G> = ({ g }) => {
  const s = S(2), q = s.cues, N = nat(2);
  if (g < s.from || g >= s.to) return null;
  const t = Math.min(g, q.freeze), frozen = g >= q.freeze, whip = ramp(t, q.whip - 6, q.whip + 8, easeInOut);
  const c = zoomAt(camMix(cam(1380, 0.36, 0.44), cam(1620, 0.67, 0.5), whip), 1 + 0.05 * hit(g, q.freeze, 8), 0.62, 0.45);
  const hx = 13 * Math.sin(t * 0.83) + 9 * Math.sin(t * 1.9 + 1), hy = 10 * Math.cos(t * 1.07) + 7 * Math.sin(t * 2.3), rz = 0.7 * Math.sin(t * 0.61);
  const cx = 0.15 * N.w, cy = 0.17 * N.h;
  return (
    <>
      <Back n={2} c={c} />
      <Stage n={2} c={c} dx={hx} dy={hy} tilt={[0, 0, rz]} filter={frozen ? `saturate(${1 - 0.75 * ramp(g, q.freeze, q.freeze + 4)}) contrast(1.1)` : undefined}>
        <svg width={N.w} height={N.h} style={{ position: "absolute", left: 0, top: 0, opacity: 0.85 }}>
          <line x1={cx} y1={cy} x2={cx + Math.sin(t * 0.55) * 0.085 * N.w} y2={cy - Math.cos(t * 0.55) * 0.085 * N.w} stroke="#F2F2F2" strokeWidth={14} strokeLinecap="round" />
          <line x1={cx} y1={cy} x2={cx + Math.sin(t * 0.046) * 0.055 * N.w} y2={cy - Math.cos(t * 0.046) * 0.055 * N.w} stroke="#F2F2F2" strokeWidth={18} strokeLinecap="round" />
          <circle cx={cx} cy={cy} r={16} fill={RED} />
        </svg>
      </Stage>
      <Hud>
        {Array.from({ length: 8 }, (_, i) => { const k = ((t - s.from) * (0.012 + 0.012 * rnd(i)) + rnd(i + 3)) % 1, x = mix(-160, 1240, k), y = (i % 2 ? 400 : 960) + rnd(i + 7) * 230 + Math.sin(k * 9 + i) * 50, sz = 46 + 50 * rnd(i + 11); return <div key={i} style={{ position: "absolute", left: x, top: y, width: sz, height: sz * 1.3, background: "linear-gradient(160deg, #FFFFFF, #CFCFCF)", borderRadius: 4, transform: `rotate(${k * 720 * (i % 2 ? 1 : -1) + i * 40}deg) skewX(${20 * Math.sin(k * 14 + i)}deg)`, opacity: 0.92, boxShadow: "0 10px 24px rgba(0,0,0,0.5)" }} />; })}
        <div style={{ position: "absolute", inset: 0, background: WHITE, opacity: 0.55 * hit(g, q.freeze, 7) }} />
      </Hud>
      <Copy s={s} g={g} />
    </>
  );
};

const XS = [[150, 520], [900, 470], [240, 980], [860, 900], [540, 430], [120, 760], [960, 700], [420, 1130], [720, 1140]];
/** S03 — good at reasons why not: a cross for every excuse, the camera whips from side to side; the crosses close the scene. */
export const Scene3: React.FC<G> = ({ g }) => {
  const s = S(3), q = s.cues;
  if (g < s.from || g >= s.to) return null;
  const keys = [[s.from, 0.5], [q.x, 0.5], [q.x + 9, 0.34], [q.x + 30, 0.34], [q.x + 39, 0.66], [q.how - 8, 0.66], [q.how + 2, 0.42], [q.why - 8, 0.42], [q.why + 2, 0.6], [s.to, 0.54]];
  let cx = 0.5; for (let i = 1; i < keys.length; i++) if (g <= keys[i][0]) { cx = mix(keys[i - 1][1], keys[i][1], easeInOut((g - keys[i - 1][0]) / (keys[i][0] - keys[i - 1][0]))); break; }
  const c = cam(1560 + 60 * ramp(g, s.from, s.to), cx, 0.5), cover = ramp(g, q.cover, s.to - 2);
  return (
    <>
      <Back n={3} c={c} />
      <Stage n={3} c={c} tilt={[0, (cx - 0.5) * -16, 0]} filter={`brightness(${1 - 0.25 * cover})`} />
      <Hud>
        {XS.map(([x, y], i) => <Cross key={i} x={x} y={y} s={120 + 70 * rnd(i)} v={spring(g, q.x + i * q.xStep, 0.3)} rot={(rnd(i + 5) - 0.5) * 30} />)}
      </Hud>
      <div style={{ position: "absolute", left: 0, top: 0, width: W, height: H, clipPath: `inset(${WIN[0]}px 0 ${H - 1575}px 0)` }}>
        {cover > 0 ? Array.from({ length: 60 }, (_, i) => { const col = i % 6, row = Math.floor(i / 6), at = q.cover + ((i * 7) % 60) * 0.26; return <Cross key={i} x={90 + col * 180 + (row % 2) * 60} y={420 + row * 124} s={230 + 60 * rnd(i)} v={spring(g, at, 0.2, 1.3)} rot={(rnd(i) - 0.5) * 40} />; }) : null}
      </div>
      <Copy s={s} g={g} />
    </>
  );
};

/** S04 — the task, not the purpose: the target behind him drifts out of focus while he types on (a dolly zoom); the word goes with it. */
export const Scene4: React.FC<G> = ({ g }) => {
  const s = S(4), q = s.cues, h = s.caps[0];
  if (g < s.from || g >= s.to) return null;
  const d = ramp(g, q.dolly, q.dollyEnd, easeInOut), c0 = cam(1540, 0.52, 0.52), bg = zoomAt(c0, 1 + 0.42 * d, 0.56, 0.62), bob = 3.2 * Math.sin(g * 0.95) * (0.4 + 0.6 * ramp(g, s.from + 10, s.from + 30));
  const gone = ramp(g, q.gone, q.gone + 16), grow = ramp(g, q.gone + 4, q.gone + 18, easeExpo), burst = 1 - ramp(g, s.from, s.from + 9, easeExpo);
  return (
    <>
      <Back n={4} c={c0} />
      <Stage n={4} c={bg} blur={2 + 16 * d} filter={`brightness(${1 - 0.3 * d})`} />
      <Stage n={4} c={c0} dy={bob} imgMask="radial-gradient(ellipse 34% 52% at 56% 68%, #000 62%, transparent 100%)" />
      <Hud opacity={burst}>{XS.map(([x, y], i) => <Cross key={i} x={540 + (x - 540) * (1 + 3 * (1 - burst))} y={800 + (y - 800) * (1 + 3 * (1 - burst))} s={260} v={1} rot={i * 37} />)}</Hud>
      <Copy s={s} g={g} head={false} />
      {g < h.to ? <>
        <div style={{ position: "absolute", left: LX, top: 1298 + 57 - 57, height: 114, lineHeight: "114px", whiteSpace: "nowrap", fontFamily: KR, fontSize: 88, fontWeight: 800, letterSpacing: "-0.03em", color: WHITE, opacity: ramp(g, h.lines[0].at, h.lines[0].at + 5) * (1 - ramp(g, h.to - 6, h.to - 1)) }}>
          <span style={{ opacity: 1 - 0.55 * gone }}>일의 </span>
          <span style={{ display: "inline-block", opacity: 1 - gone, filter: `blur(${14 * gone}px)`, letterSpacing: `${0.5 * gone}em`, transform: `translateY(${-30 * gone}px)` }}>목적</span>
          <span style={{ opacity: 1 - 0.55 * gone }}>보다</span>
        </div>
        <Row text={h.lines[1].text} g={g} at={h.lines[1].at} out={h.to} y={1298 + 57 + 118 + 20 * grow} size={88} scale={1 + 0.2 * grow} />
      </> : null}
    </>
  );
};

type Seg = { a: number[]; b: number[]; d: number };
const TREE: { segs: Seg[]; boxes: { p: number[]; d: number }[] } = (() => {
  const segs: Seg[] = [], boxes: { p: number[]; d: number }[] = [];
  const grow = (p: number[], d: number, spread: number, k: number) => {
    boxes.push({ p, d });
    if (d >= 4) return;
    for (const dir of d === 0 ? [0] : [-1, 1]) {
      const q = [p[0] + (d === 0 ? 250 : 170) + 30 * rnd(k + d), p[1] + dir * spread - (d === 0 ? 0 : 70) + (rnd(k * 3 + d) - 0.5) * 40], mid = [q[0] - 70, p[1]];
      segs.push({ a: p, b: mid, d }, { a: mid, b: [mid[0], q[1]], d }, { a: [mid[0], q[1]], b: q, d });
      grow(q, d + 1, spread * 0.52, k * 2 + (dir > 0 ? 1 : 0) + 1);
    }
  };
  grow([60, 1080], 0, 300, 1);
  return { segs, boxes };
})();
/** S05 — making it complicated: one straight line splits and splits, boxes multiply, the camera pulls back; then it all comes down. */
export const Scene5: React.FC<G> = ({ g }) => {
  const s = S(5), q = s.cues, h = s.caps[0];
  if (g < s.from || g >= s.to) return null;
  const t = ramp(g, s.from, q.collapse, easeInOut), fall = Math.max(0, g - q.collapse), [sx, sy] = shake(g, q.collapse, 22, 14);
  const c = camMix(cam(1980, 0.36, 0.44), cam(1330, 0.5, 0.5), t), per = 30, at = (d: number) => q.grow + d * per;
  const drop = (i: number) => fall > 0 ? `translate(${(rnd(i) - 0.5) * 60 * fall * 0.3}px, ${0.5 * (1.6 + 1.4 * rnd(i + 2)) * fall * fall}px) rotate(${(rnd(i + 4) - 0.5) * 9 * fall}deg)` : undefined;
  const kx = h.lines[1].at;
  return (
    <>
      <Back n={5} c={c} />
      <Stage n={5} c={c} dx={sx} dy={sy + 0.4 * fall * fall * (fall > 14 ? 1 : 0)} />
      <Hud>
        <svg width={W} height={H} style={{ position: "absolute", left: 0, top: 0, overflow: "visible" }}>
          {TREE.segs.map((sg, i) => { const k = ramp(g, at(sg.d) + (i % 3) * 5, at(sg.d) + (i % 3) * 5 + 7, easeOut); return k <= 0 ? null : <line key={i} x1={sg.a[0]} y1={sg.a[1]} x2={mix(sg.a[0], sg.b[0], k)} y2={mix(sg.a[1], sg.b[1], k)} stroke={RED} strokeWidth={9} strokeLinecap="round" style={{ transform: drop(i), transformBox: "fill-box", transformOrigin: "center" }} />; })}
        </svg>
        {TREE.boxes.map((b, i) => { const v = spring(g, at(b.d) + 16 * (b.d > 0 ? 1 : 0) - (b.d === 0 ? 4 : 0), 0.3), w_ = 150 - b.d * 16; return v <= 0.01 ? null : <div key={i} style={{ position: "absolute", left: b.p[0] - w_ / 2, top: b.p[1] - 30, width: w_, height: 60, borderRadius: 8, background: "rgba(245,245,245,0.94)", border: "5px solid #151515", boxSizing: "border-box", opacity: Math.min(1, v * 1.6), transform: `${drop(i + 50) ?? ""} scale(${mix(0.3, 1, Math.min(1.15, v))})`, boxShadow: "0 8px 18px rgba(0,0,0,0.5)" }} />; })}
      </Hud>
      <Copy s={s} g={g} />
      {g < h.to ? [4, 3, 2, 1].map((i) => <Row key={i} text="{복잡하게}" g={g} at={kx + 6 + i * 5} out={h.to} x={LX + i * 13} y={1298 + 57 + 118 - i * 11} size={88} opacity={0.5 / i} />) : null}
    </>
  );
};

/** S06 — not my fault: the fingers come in one by one, the light flashes, the frame tips; at 'responsibility' he backs away. Then silence. */
export const Scene6: React.FC<G> = ({ g }) => {
  const s = S(6), q = s.cues, N = nat(6);
  if (g < s.from || g >= s.to) return null;
  const t = Math.min(g, q.cut), cut = g >= q.cut, back = spring(t, q.key, 0.3, 0.8), k = FINGERS.reduce((a, f) => a + hit(t, f, 10), 0);
  const c = zoomAt(cam(1640, 0.5, 0.5), 1 - 0.13 * Math.min(1.1, back), 0.6, 0.55), alarm = cut ? 0 : (Math.sin(t * 0.55) > 0 ? 1 : 0) * ramp(t, FINGERS[0], FINGERS[0] + 6);
  const rz = cut ? -3 : -5 + 2.2 * Math.sin(t * 0.09) + 3 * k * Math.sin(t * 2.4), sx = 12 * k * Math.sin(t * 3.1), sy = 9 * k * Math.cos(t * 2.7);
  return (
    <>
      <Back n={6} c={c} plate={PLATE6} />
      <Stage n={6} c={c} plate={PLATE6} dx={sx} dy={sy} tilt={[0, 0, rz]} filter={cut ? "saturate(0.35) brightness(0.8)" : `brightness(${1 + 0.12 * alarm})`}>
        {HANDS.map((p, i) => { const v = ramp(t, FINGERS[i], FINGERS[i] + 7, easeExpo), jab = hit(t, FINGERS[i] + 7, 8) + 0.25 * Math.sin(t * 0.5 + i) * (v >= 1 ? 1 : 0); return <Layer key={i} n={6} p={p} opacity={v > 0 ? 1 : 0} transform={`translateX(${(p.side ?? 1) * ((1 - v) * 0.34 * N.w - jab * 26)}px)`} />; })}
        <Glow x={0.6 * N.w} y={0.45 * N.h} r={N.w * 0.5} a={0.22 * alarm} />
      </Stage>
      <Hud><div style={{ position: "absolute", inset: 0, background: `radial-gradient(ellipse at 50% 42%, rgba(${RED_RGB},0) 30%, rgba(${RED_RGB},0.55) 100%)`, opacity: alarm * 0.8 }} /></Hud>
      <Copy s={s} g={g} />
    </>
  );
};

/** S07 — the contrast: nothing moves but the camera, slowly; the lines come one sentence at a time. */
export const Scene7: React.FC<G> = ({ g }) => {
  const s = S(7), b = s.caps[0];
  if (g < s.from || g >= s.to) return null;
  const t = ramp(g, s.from, s.to), c = camMix(cam(1420, 0.5, 0.5), cam(1620, 0.52, 0.46), easeInOut(t)), in_ = ramp(g, s.from + 4, s.from + 26);
  return (
    <>
      <Stage n={7} c={c} opacity={in_} filter="brightness(0.94) saturate(0.92)" />
      {b.lines.map((l, i) => <Row key={i} text={l.text} g={g} at={l.at} step={0} y={1340 + i * 92} size={i === 2 ? 74 : b.size} colour={i === 2 ? WHITE : i === 1 ? MUTE : WHITE} centre calm out={s.to - 2} />)}
    </>
  );
};

/** S08 — black; then the answer in red, the bars rising one after the other, the arrow, and the last line. It stays. */
export const Scene8: React.FC<G> = ({ g }) => {
  const s = S(8), q = s.cues, N = nat(8), b = s.caps[0];
  if (g < s.from) return null;
  const t = ramp(g, q.result, s.to, easeOut), c = camMix(cam(1560, 0.6, 0.52), cam(1420, 0.57, 0.47), t), arrow = ramp(g, q.arrow, q.arrow + 16, easeInOut), last = hit(g, q.last, 16), [sx, sy] = shake(g, q.last, 14, 10);
  const img: React.CSSProperties = { position: "absolute", left: 0, top: 0, width: N.w, height: N.h };
  const res = spring(g, q.result, 0.25, 0.9);
  return (
    <>
      <Back n={8} c={c} a={0.5 * ramp(g, q.bars, q.arrow)} />
      <Stage n={8} c={c} plate={PLATE8} opacity={ramp(g, q.result + 2, q.result + 12)} dx={sx} dy={sy} filter={`brightness(${1 + 0.2 * last})`}>
        {BARS.map(([x0, x1, top], i) => { const k = ramp(g, q.bars + i * q.barStep, q.bars + i * q.barStep + 12, easeExpo), y = mix(BASE, top - 0.07, k); return k <= 0 ? null : <Img key={i} src={staticFile(pic(8))} style={{ ...img, clipPath: `inset(${y * 100}% ${(1 - x1) * 100}% ${(1 - 0.97) * 100}% ${x0 * 100}%)` }} />; })}
        {arrow > 0 ? <Img src={staticFile(pic(8))} style={{ ...img, clipPath: `polygon(40.5% 0%, ${mix(40.5, 100, arrow)}% 0%, ${mix(40.5, 100, arrow)}% 100%, 47.5% 100%, 47.5% 50%, 40.5% 50%)`, opacity: ramp(g, q.arrow, q.arrow + 6) }} /> : null}
        <Glow x={0.8 * N.w} y={0.3 * N.h} r={N.w * 0.45} a={0.3 * last} />
      </Stage>
      <Row text={b.lines[0].text} g={g} at={q.result} y={1326} size={b.size} weight={900} centre scale={mix(1.6, 1, Math.min(1, res))} />
      <Row text={b.lines[1].text} g={g} at={q.last} step={0} y={1508} size={100} weight={900} centre scale={1 + 0.06 * last} />
    </>
  );
};
export { TX, easeIn };
