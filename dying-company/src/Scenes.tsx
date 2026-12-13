import React from "react";
import { Img, staticFile } from "remotion";
import { LIGHTS, S, TL, nat, plate, warp } from "./data";
import { shake } from "./components/Cracks";
import { Glow, Layer, Patch, Shade, Stage, cam, camMix, winMask, zoomAt } from "./components/Stage";
import { H, LIME_RGB, W, easeExpo, easeIn, easeInOut, easeOut, hit, mix, pulse, ramp, rnd } from "./theme";

/** the window of the last scene: taller, because its sentence stands in the middle of the screen */
export const WIN7: [number, number] = [356, 1456];
const PY7 = 906;

/** S01 — which company is on its way down? A fast push-in on the building; a lime line flashes along its cracks. */
export const Scene1: React.FC<{ g: number }> = ({ g }) => {
  const s = S(1);
  if (g > s.to + 3) return null;
  const N = nat(1), FL = s.cues.flash, F2 = s.cues.flash2, [sx, sy] = shake(g);
  const push = ramp(g, 0, 24, easeExpo), drift = ramp(g, 24, s.to), ex = ramp(g, s.to - 6, s.to + 3, easeIn);
  const c = zoomAt(cam(mix(1170, 1440, push) + 70 * drift, mix(0.5, 0.6, push), mix(0.5, 0.44, push)), 1 + 1.5 * ex, 0.6, 0.68);   // out through the lit entrance
  const sweep = ramp(g, FL, FL + 10, easeOut), lit = hit(g, FL, 22) + 0.8 * hit(g, F2, 14);
  return (
    <Stage n={1} c={c} dx={sx} dy={sy} plate={plate(1)} opacity={ramp(g, -3, 5)} tilt={[mix(5, 0, push), mix(-3, 0, push), 0]} filter={`brightness(${1 - 0.1 * ramp(g, 24, FL) + 0.3 * hit(g, FL, 9) + 0.15 * hit(g, F2, 8)}) contrast(1.06)`}>
      <Shade css={`radial-gradient(ellipse 60% 55% at 76% 46%, rgba(0,0,0,0) 30%, rgba(0,0,0,0.5) 100%)`} opacity={ramp(g, 20, FL) * (1 - 0.6 * ramp(g, F2, s.to))} />
      <Glow x={0.78 * N.w} y={0.48 * N.h} r={N.w * 0.34} a={0.4 * hit(g, FL, 18) + 0.28 * hit(g, F2, 12)} />
      {g >= FL ? <Layer n={1} name="cracks" opacity={Math.min(1, 0.2 + lit + 0.06 * Math.sin(g * 0.6))} mask={`linear-gradient(to bottom, #000 ${sweep * 112 - 12}%, transparent ${sweep * 112}%)`} filter={`drop-shadow(0 0 ${8 + 22 * Math.min(1, lit)}px rgba(${LIME_RGB},0.95)) brightness(${1 + 0.25 * Math.min(1, lit)})`} /> : null}
      <Layer n={1} name="fg" origin={[0.15, 0.98]} transform={`translate(${-30 * push - 12 * drift}px, ${18 * push + 4 * drift}px) scale(${1 + 0.06 * push + 0.015 * drift})`} />
    </Stage>
  );
};

/** S02 — every time someone leaves, the ones who stay talk behind their back. From the one who leaves to the whisperers. */
export const Scene2: React.FC<{ g: number }> = ({ g }) => {
  const s = S(2);
  if (g < s.from - 2 || g > s.to + 4) return null;
  const N = nat(2), [sx, sy] = shake(g);
  const en = ramp(g, s.from - 2, s.from + 9, easeExpo), out = ramp(g, s.to - 6, s.to + 4, easeIn);
  const t = ramp(g, s.cues.pan, s.cues.panEnd, easeInOut);
  const a = cam(1560 + 40 * ramp(g, s.from, s.cues.pan), 0.64, 0.3), b = cam(1400 + 70 * ramp(g, s.cues.panEnd, s.to), 0.42, 0.6);
  const c = zoomAt(camMix(a, b, t), 1 + 0.3 * (1 - en), 0.8, 0.32);
  const hush = pulse(g, s.cues.panEnd, s.to, 15, 11);
  return (
    <Stage n={2} c={c} dx={sx - out * 1300} dy={sy} plate={plate(2)} opacity={ramp(g, s.from - 2, s.from + 2)} tilt={[0, mix(4, -4, t), 0]} blur={22 * Math.sin(Math.PI * out)}>
      <Shade css="linear-gradient(to bottom, rgba(0,0,0,0) 40%, rgba(0,0,0,0.42) 100%)" opacity={1 - t} />
      <Shade css="linear-gradient(to top, rgba(0,0,0,0) 46%, rgba(0,0,0,0.5) 100%)" opacity={t * 0.8} />
      <Glow x={0.28 * N.w} y={0.36 * N.h} r={N.w * 0.2} a={0.1 * t + 0.22 * hush} />
      <Layer n={2} name="fg" origin={[0.5, 1]} transform={`translate(${mix(-26, 18, t)}px, ${mix(14, -6, t) - 3 * hush}px) scale(${1.03 + 0.012 * hush})`} />
    </Stage>
  );
};

/** S03 — long meetings, late decisions, nobody responsible. A slow zoom on the hourglass; the scene stands still for a moment. */
export const Scene3: React.FC<{ g: number }> = ({ g }) => {
  const s = S(3);
  if (g < s.from - 5 || g > s.to + 4) return null;
  const N = nat(3), tw = warp(g), [sx, sy] = shake(g);
  const en = ramp(g, s.from - 5, s.from + 6, easeExpo), out = ramp(g, s.to - 5, s.to + 4, easeIn);
  const z = ramp(tw, s.from - 5, s.to - 18, easeInOut);
  const frozen = g >= TL.freeze[0] && g < TL.freeze[1];
  const c = camMix(cam(1240, 0.5, 0.5), cam(1650, 0.515, 0.6), z);
  const tick = frozen ? 0 : pulse(g, s.from, s.to, 15, 8);
  return (
    <Stage n={3} c={c} dx={sx + (1 - en) * 1300} dy={sy + out * 1150} tilt={[2, 0, mix(0, -1.6, z)]} blur={22 * Math.sin(Math.PI * en) + 16 * Math.sin(Math.PI * out)} filter={frozen ? "saturate(0.35) contrast(1.12) brightness(0.9)" : `saturate(${1 - 0.25 * z}) contrast(${1 + 0.06 * z})`}>
      <Shade css="radial-gradient(ellipse 46% 42% at 51.5% 64%, rgba(0,0,0,0) 40%, rgba(0,0,0,0.6) 100%)" opacity={0.25 + 0.6 * z} />
      <Glow x={0.515 * N.w} y={0.745 * N.h} r={N.w * (0.11 + 0.02 * tick)} a={0.2 + 0.3 * tick} />
      {/* the sand: a thin line of lime running through the neck of the glass */}
      <div style={{ position: "absolute", left: 0.515 * N.w - 2.5, top: 0.655 * N.h, width: 5, height: 0.075 * N.h, background: `repeating-linear-gradient(to bottom, rgba(${LIME_RGB},0.95) 0px, rgba(${LIME_RGB},0.25) 9px, rgba(${LIME_RGB},0.95) 18px)`, backgroundPositionY: tw * 7, filter: "blur(1.2px)", opacity: 0.9 }} />
    </Stage>
  );
};

/** S04 — the floor is worn out, the management looks at numbers. Up from the sleeping worker to the chart. */
export const Scene4: React.FC<{ g: number }> = ({ g }) => {
  const s = S(4);
  if (g < s.from - 4 || g > s.to + 3) return null;
  const N = nat(4), GL = s.cues.glow, [sx, sy] = shake(g);
  const en = ramp(g, s.from - 4, s.from + 7, easeExpo), ex = ramp(g, s.to - 6, s.to + 3, easeIn);
  const t = ramp(g, s.cues.rise, s.cues.riseEnd, easeInOut), u = ramp(g, s.cues.riseEnd + 2, s.to, easeInOut);
  const a = cam(1500 + 50 * ramp(g, s.from, s.cues.rise), 0.46, 0.7), b = cam(1560, 0.64, 0.3), e = cam(1240, 0.555, 0.44);
  const c = zoomAt(camMix(camMix(a, b, t), e, u), 1 + 1.6 * ex, 0.86, 0.24);                    // out through the chart
  const grey = ramp(g, s.from + 8, GL + 16), on = ramp(g, GL - 10, GL + 6);
  return (
    <Stage n={4} c={c} dx={sx} dy={sy - (1 - en) * 1150} tilt={[mix(-5, 4, t) * (1 - u), 0, 0]} blur={16 * Math.sin(Math.PI * en)}>
      <Patch n={4} filter="saturate(0.04) brightness(0.74) contrast(1.08)" mask="linear-gradient(to bottom, transparent 36%, #000 54%)" opacity={0.92 * grey} />
      <Shade css="linear-gradient(to bottom, rgba(0,0,0,0) 38%, rgba(0,0,0,0.5) 100%)" opacity={t} />
      <Patch n={4} filter="brightness(1.28) saturate(1.5) contrast(1.1)" mask="radial-gradient(ellipse 24% 22% at 84% 23%, #000 45%, transparent 100%)" opacity={on} />
      <Glow x={0.86 * N.w} y={0.24 * N.h} r={N.w * 0.24} a={on * (0.3 + 0.12 * Math.sin(g * 0.4)) + 0.35 * hit(g, GL, 14) + 0.8 * ex} />
    </Stage>
  );
};

/** S05 — a grand vision, and a floor that has gone cold. Down from the flag to the tired faces; the lime light dies. */
export const Scene5: React.FC<{ g: number }> = ({ g }) => {
  const s = S(5);
  if (g < s.from - 2 || g >= s.to) return null;
  const N = nat(5), DR = s.cues.drain, [sx, sy] = shake(g);
  const en = ramp(g, s.from - 2, s.from + 10, easeExpo);
  const t = ramp(g, s.cues.tilt, s.cues.tiltEnd, easeInOut), cold = ramp(g, s.from + 16, s.to - 8);
  const c = zoomAt(camMix(cam(1760 + 36 * ramp(g, s.from, s.cues.tilt), 0.57, 0.31), cam(1420 + 50 * ramp(g, s.cues.tiltEnd, s.to), 0.5, 0.61), t), 1 + 0.25 * (1 - en), 0.68, 0.2);   // down, and back a little: all the tired faces
  const red = [0, 1, 2].reduce((v, i) => v + hit(g, DR + i * s.cues.drainStep, 11), 0);
  return (
    <Stage n={5} c={c} dx={sx} dy={sy} opacity={ramp(g, s.from - 2, s.from + 2) * (1 - ramp(g, s.to - 8, s.to - 1))} tilt={[mix(5, -5, t), 0, 0]}>
      <Glow x={0.36 * N.w} y={0.3 * N.h} r={N.w * 0.3} a={0.22 * (1 - cold)} />
      <Patch n={5} filter="saturate(0.08) brightness(0.6) contrast(1.05)" mask="radial-gradient(ellipse 15% 13% at 86% 50%, transparent 55%, #000 100%)" opacity={0.9 * cold} />
      <Shade css="linear-gradient(to bottom, rgba(0,0,0,0.55) 0%, rgba(0,0,0,0) 60%)" opacity={cold * 0.6} />
      <Glow x={0.86 * N.w} y={0.5 * N.h} r={N.w * 0.13} a={0.55 * red} colour="255,58,48" />
    </Stage>
  );
};

/** S06 — the ones who work hard leave, the complaints of the rest grow. The camera walks along with the one who leaves. */
export const Scene6: React.FC<{ g: number }> = ({ g }) => {
  const s = S(6);
  if (g < s.from - 1 || g >= s.to) return null;
  const N = nat(6), [sx, sy] = shake(g);
  const t = ramp(g, s.from, s.to), stepT = (g - s.cues.step) / s.cues.stepEvery, foot = Math.abs(Math.sin(Math.PI * stepT));
  const c = cam(1420, mix(0.52, 0.39, t), 0.53 - 0.004 * foot);
  const A = 1.5 + 5 * ramp(g, s.from + 20, s.to - 10), loud = pulse(g, s.from, s.to, 15, 10);
  return (
    <Stage n={6} c={c} dx={sx} dy={sy} plate={plate(6)} opacity={ramp(g, s.from - 1, s.from + 7)} tilt={[0, mix(4, -4, t), 0]} filter={`contrast(${1 + 0.1 * t})`}>
      {/* the ones who stay, once more on top of themselves: they shake, more and more */}
      <Patch n={6} src={plate(6)} mask="radial-gradient(ellipse 29% 25% at 77% 37%, #000 58%, transparent 100%)" transform={`translate(${A * Math.sin(g * 2.9)}px, ${A * Math.cos(g * 3.7)}px) scale(${1 + 0.012 * loud * t})`} origin={[0.77, 0.4]} />
      <Glow x={0.7 * N.w} y={0.16 * N.h} r={N.w * 0.2} a={(0.08 + 0.2 * loud) * (0.4 + 0.6 * t)} />
      <Shade css="linear-gradient(to right, rgba(0,0,0,0.4) 0%, rgba(0,0,0,0) 45%)" opacity={0.3 + 0.5 * t} />
      <Layer n={6} name="fg" origin={[0.35, 0.95]} transform={`translate(${mix(40, -40, t)}px, ${-7 * foot}px) rotate(${1.1 * Math.sin(Math.PI * stepT)}deg)`} />
    </Stage>
  );
};

/** S07 — a company does not go under all of a sudden. Silence; a slow pull-out from the broken building; its lights go out. */
export const Scene7: React.FC<{ g: number }> = ({ g }) => {
  const s = S(7);
  if (g < s.cues.in - 2) return null;
  const t = ramp(g, s.cues.in - 2, s.to - 8, easeInOut);
  const c = camMix(cam(2050, 0.66, 0.36), cam(1370, 0.5, 0.5), t);
  const N = nat(7), [sx, sy] = [4 * hit(g, s.cues.lights, 8) * Math.sin(g * 2.3), 0];
  const dark = 0.1 + 0.32 * ramp(g, s.caption[0].at - 6, s.caption[1].at + 30) + 0.3 * ramp(g, s.cues.hold, s.cues.out);
  return (
    <>
      <Stage n={7} c={c} y={PY7} win={WIN7} dx={sx} dy={sy} plate={plate(7)} opacity={ramp(g, s.cues.in - 2, s.cues.in + 14, easeOut) * (1 - ramp(g, s.cues.out, s.to - 2))} tilt={[mix(-4, 0, t), 0, 0]}>
        {LIGHTS.map((p, i) => {                               // window by window: a flicker, then dark
          const at = s.cues.lights + i * s.cues.lightStep;
          const o = g < at - 6 ? 0 : g < at ? ((g - at) % 2 === 0 ? 0.75 : 0.1) : ramp(g, at, at + 5);
          return o <= 0.002 ? null : <Img key={i} src={staticFile(p.file)} style={{ position: "absolute", left: p.x * N.w, top: p.y * N.h, width: p.w * N.w, height: p.h * N.h, opacity: o }} />;
        })}
        <Shade css="#000" opacity={dark} />
        <Layer n={7} name="fg" origin={[0.2, 1]} transform={`translate(${mix(-28, 0, t)}px, ${mix(16, 0, t)}px) scale(${mix(1.07, 1, t)})`} filter={`brightness(${1 - 0.7 * dark})`} />
      </Stage>
      <Debris g={g} from={s.cues.in - 2} opacity={1 - ramp(g, s.cues.out - 10, s.to - 4)} />
    </>
  );
};

/** Small pieces and dust come down slowly in front of the building (they fall on their own: the picture moves behind them). */
const Debris: React.FC<{ g: number; from: number; opacity: number }> = ({ g, from, opacity }) => {
  if (opacity <= 0.003) return null;
  const m = winMask(WIN7), floor = WIN7[1] - 120;
  return (
    <div style={{ position: "absolute", left: 0, top: 0, width: W, height: H, opacity, WebkitMaskImage: m, maskImage: m }}>
      {Array.from({ length: 9 }, (_, i) => {                  // dust
        const t = g - (from + i * 14 - 20), r = 90 + 90 * rnd(i * 3 + 70);
        if (t < 0) return null;
        const x = 240 + 660 * rnd(i * 5 + 71) + Math.sin(t * 0.02 + i) * 26, y = WIN7[0] + 120 + 520 * rnd(i * 7 + 72) + 0.75 * t;
        return <div key={`d${i}`} style={{ position: "absolute", left: x - r, top: y - r, width: 2 * r, height: 2 * r, borderRadius: "50%", background: "radial-gradient(circle, rgba(196,186,190,0.2) 0%, rgba(196,186,190,0) 70%)", opacity: Math.min(1, t / 30) * (1 - ramp(t, 90, 150)) }} />;
      })}
      {Array.from({ length: 30 }, (_, i) => {                 // pieces
        const t = g - (from + rnd(i * 3 + 40) * 118 - 12), near = rnd(i * 5 + 41);
        if (t < 0) return null;
        const sz = 5 + 20 * near * near, x = 250 + 640 * rnd(i * 7 + 42) + (rnd(i * 11 + 43) - 0.5) * 0.7 * t;
        const y = WIN7[0] + 40 + 420 * rnd(i * 13 + 44) + (1.3 + 2.1 * near) * t + 0.011 * (1 + near) * t * t;
        const o = Math.min(1, t / 6) * (1 - ramp(y, floor - 140, floor));
        return o <= 0.01 ? null : <div key={`p${i}`} style={{ position: "absolute", left: x - sz / 2, top: y - sz / 2, width: sz, height: sz * (0.6 + 0.4 * rnd(i + 45)), background: "linear-gradient(135deg, #9a979d 0%, #5a5860 55%, #3b3a41 100%)", clipPath: "polygon(12% 0%, 88% 8%, 100% 70%, 62% 100%, 0% 78%)", transform: `rotate(${rnd(i + 46) * 360 + t * (1.2 + 3 * rnd(i + 47))}deg)`, opacity: o, filter: near > 0.75 ? "blur(1.5px)" : undefined }} />;
      })}
    </div>
  );
};
