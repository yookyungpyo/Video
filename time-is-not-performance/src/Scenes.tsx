import React from "react";
import { BEAM, MARKS, PIVOT, S, clock, plate } from "./data";
import { Card, ClockFace, Layer, cam, camMix, onScreen, rect, rectMix } from "./components/Stage";
import { Big, Cap } from "./components/Type";
import { INK, INK_RGB, KR, LIME, LIME_RGB, MUTE, TX, W, WHITE, easeExpo, easeIn, easeInOut, easeOut, hit, mix, pulse, ramp, rnd, spring, wobble } from "./theme";

const label = (size: number, colour: string = INK): React.CSSProperties => ({ fontFamily: KR, fontSize: size, fontWeight: 800, letterSpacing: "0.08em", color: colour, whiteSpace: "nowrap" });

/** S01 — is the one who works long the one who works well? A fast push-in on the face; the question marks pop up. */
export const Scene1: React.FC<{ g: number }> = ({ g }) => {
  const s = S(1);
  if (g > s.to + 3) return null;
  const push = ramp(g, 0, 20, easeExpo), drift = ramp(g, 20, s.to), inn = ramp(g, -2, 7, easeExpo), out = ramp(g, s.to - 6, s.to + 3, easeIn);
  const c = cam(mix(1440, 1640, push) + 60 * drift + 12 * pulse(g, 30, s.to), 0.5, mix(0.5, 0.44, push));
  return (
    <Card r={rect(48, 400, 984, 800)} n={1} c={c} plate={plate(1)} opacity={ramp(g, -3, 4) * (1 - out)} transform={`scale(${mix(0.9, 1, inn) * (1 + 0.3 * out)})`}>
      {MARKS.map((p, i) => {
        const at = i === 0 ? s.cues.q1 : s.cues.q2, v = spring(g, at, 0.5, 1.1);
        return <Layer key={i} n={1} p={p} origin={[p.x + p.w / 2, p.y + p.h]} opacity={Math.min(1, v * 2)} transform={`scale(${v * (1 + 0.05 * pulse(g, at + 15, s.to))}) rotate(${wobble(g, at) * (i ? -14 : 14) + Math.sin(g * 0.11 + i * 2) * 3}deg)`} />;
      })}
    </Card>
  );
};

/** S02 — "I spent this much time, so I did well." The camera swings over to the clock; its hands race, the lime grows. */
export const Scene2: React.FC<{ g: number }> = ({ g }) => {
  const s = S(2);
  if (g < s.from - 3 || g > s.to + 3) return null;
  const en = ramp(g, s.from - 3, s.from + 8, easeExpo), out = ramp(g, s.to - 6, s.to + 3, easeIn);
  const t = ramp(g, s.cues.move, s.cues.moveEnd, easeInOut), arc = Math.sin(Math.PI * t);
  const a = cam(1560 + 40 * ramp(g, s.from, s.cues.move), 0.4, 0.52), b = cam(1340 + 50 * ramp(g, s.cues.moveEnd, s.to), 0.585, 0.5);
  const c = camMix(a, b, t);
  const T = Math.max(0, g - s.cues.spin), grow = ramp(g, s.cues.spin, s.cues.spin + 80, easeInOut);
  return (
    <Card r={rect(48, 400, 984, 740)} n={2} c={{ ...c, cy: c.cy - 0.05 * arc }} turn={2.2 * arc} opacity={ramp(g, s.from - 3, s.from + 3)} transform={`translateX(${-out * 1150}px) rotate(${-out * 4}deg) scale(${mix(0.82, 1, en) * (1 + 0.008 * pulse(g, s.from, s.to))})`}>
      <ClockFace n={2} k={clock(2, "clock")} minute={T * 21} hour={mix(120, 330, grow)} sector={mix(120, 330, grow)} />
    </Card>
  );
};

/** S03 — time put in, mistaken for performance. TIME = PERFORMANCE; the equals sign is struck through. */
export const Scene3: React.FC<{ g: number }> = ({ g }) => {
  const s = S(3);
  if (g < s.from - 4 || g > s.to + 4) return null;
  const en = ramp(g, s.from - 4, s.from + 7, easeExpo), out = ramp(g, s.to - 6, s.to + 4, easeIn);
  const k = hit(g, s.cues.shock, 12), sx = 16 * k * Math.sin(g * 2.6), sy = 10 * k * Math.cos(g * 3.3);
  const no = ramp(g, s.cues.not, s.cues.not + 6, easeExpo), eq = spring(g, s.cues.equal, 0.4, 1.1), fade = 1 - ramp(g, s.to - 5, s.to);
  return (
    <>
      <Card r={rect(48, 800, 984, 440)} n={3} c={cam(1040 + 50 * ramp(g, s.from, s.to), 0.55, 0.5)} transform={`translate(${(1 - en) * 1150 + sx}px, ${out * 900 + sy}px) rotate(${out * 6}deg)`}>
        <ClockFace n={3} k={clock(3, "clock")} minute={(g - s.from) * 9} hour={240} sector={240} />
      </Card>
      <div style={{ position: "absolute", inset: 0, opacity: fade, transform: `translate(${sx * 1.4}px, ${sy}px)` }}>
        <Big text="TIME" y={392 - 12 * k} size={150} v={ramp(g, s.cues.time, s.cues.time + 8, easeExpo)} />
        <Big text="PERFORMANCE" y={646 + 12 * k} size={104} v={ramp(g, s.cues.perf, s.cues.perf + 8, easeExpo)} />
        {eq > 0 ? (
          <div style={{ position: "absolute", left: TX - 50, top: 548, width: 100, height: 100, borderRadius: 50, background: `rgba(${LIME_RGB},${no})`, transform: `scale(${eq * (1 + 0.35 * hit(g, s.cues.not, 9) + 0.2 * k)})` }}>
            <div style={{ position: "absolute", left: 22, top: 34, width: 56, height: 10, borderRadius: 5, background: INK }} />
            <div style={{ position: "absolute", left: 22, top: 56, width: 56, height: 10, borderRadius: 5, background: INK }} />
            <div style={{ position: "absolute", left: 12, top: 45, width: 76, height: 10, borderRadius: 5, background: INK, transform: `rotate(-58deg) scaleX(${no})` }} />
          </div>
        ) : null}
      </div>
    </>
  );
};

/** S04 — what could be done in one hour takes two, three. The number grows; the output does not. (picture 5) */
export const Scene4: React.FC<{ g: number }> = ({ g }) => {
  const s = S(4);
  if (g < s.from - 4 || g > s.to + 8) return null;
  const { one, two, three } = s.cues, cues = [one, two, three];
  const en = ramp(g, s.from - 4, s.from + 8, easeExpo), m = ramp(g, one - 9, one + 5, easeInOut), gone = 1 - ramp(g, s.to - 4, s.to + 6);
  const r = rectMix(rect(48, 400, 984, 800), rect(48, 770, 984, 460), m);
  const c = camMix(cam(1440, mix(0.345, 0.655, ramp(g, s.from + 4, one - 12, easeInOut)), 0.5), cam(984, 0.5, 0.46), m);
  const hours = cues.reduce((v, at) => v + ramp(g, at, at + 10, easeExpo), 0), T = Math.max(0, g - one);
  const tense = ramp(g, three, s.to), jx = 3 * tense * Math.sin(g * 2.9), n = g < two ? 1 : g < three ? 2 : 3;
  const bump = cues.reduce((v, at) => v + hit(g, at, 9), 0), show = ramp(g, one - 3, one + 5, easeExpo);
  const SEG = 126, X0 = 512;
  return (
    <div style={{ position: "absolute", inset: 0, opacity: gone }}>
      <Card r={r} n={5} c={c} transform={`translate(${jx}px, ${-(1 - en) * 950}px)`}>
        <ClockFace n={5} k={clock(5, "slow")} minute={T * 6 + T * T * 0.16} hour={120 * hours} sector={120 * hours} opacity={m} />
      </Card>
      {show > 0 ? (
        <div style={{ position: "absolute", inset: 0, opacity: show, transform: `translateY(${(1 - show) * -60}px)` }}>
          <Big text={`${n}H`} cx={300} y={410} size={250} v={1} scale={1 + 0.22 * bump} dx={jx * 2} />
          <div style={{ position: "absolute", left: X0, top: 420, ...label(32) }}>TIME</div>
          {cues.map((at, i) => { const v = ramp(g, at, at + 8, easeExpo); return <div key={i} style={{ position: "absolute", left: X0 + i * (SEG + 12), top: 468, width: SEG * v, height: 46, borderRadius: 12, background: INK }} />; })}
          <div style={{ position: "absolute", left: X0, top: 560, ...label(32) }}>OUTPUT</div>
          <div style={{ position: "absolute", left: X0, top: 608, width: SEG * ramp(g, one + 4, one + 12, easeExpo), height: 46, borderRadius: 12, background: LIME, transform: `scale(${1 + 0.06 * (hit(g, two, 8) + hit(g, three, 8))})` }} />
          {[1, 2].map((i) => <div key={i} style={{ position: "absolute", left: X0 + i * (SEG + 12), top: 608, width: SEG, height: 46, borderRadius: 12, boxSizing: "border-box", border: `3px dashed rgba(${INK_RGB},${0.16 + 0.5 * hit(g, cues[i], 14)})` }} />)}
        </div>
      ) : null}
    </div>
  );
};

/** S05 — "I am busy": no other work gets through. The hand goes up, BUSY stands like a shield, the papers bounce off. (picture 4) */
export const Scene5: React.FC<{ g: number }> = ({ g }) => {
  const s = S(5);
  if (g < s.from - 2 || g > s.to + 3) return null;
  const R = rect(48, 400, 984, 760), { shield, hits, hitStep } = s.cues, H0 = s.cues.hit;
  const rv = ramp(g, s.from - 2, s.from + 11, easeInOut), out = ramp(g, s.to - 6, s.to + 3, easeIn);
  const t = ramp(g, s.cues.zoom, s.cues.zoomEnd, easeInOut);
  const c = camMix(cam(1500, mix(0.34, 0.38, ramp(g, s.from, s.cues.zoom)), 0.5), cam(1750 + 40 * ramp(g, s.cues.zoomEnd, s.to), 0.55, 0.5), t);
  const P = onScreen(R, 4, c, 0.4, 0.5), v = 0.9 * spring(g, shield, 0.35, 1);
  const knock = Array.from({ length: hits }, (_, i) => hit(g, H0 + i * hitStep, 9)).reduce((a, b) => a + b, 0);
  const flip = `perspective(1600px) translateY(${-out * 260}px) rotateX(${out * 70}deg)`;
  return (
    <div style={{ position: "absolute", inset: 0, opacity: 1 - out }}>
      <Card r={R} n={4} c={c} clip={rv < 1 ? `inset(0 ${(1 - rv) * 100}% 0 0 round 46px)` : undefined} transform={`${flip} translateX(${4 * knock * Math.sin(g * 3)}px)`} />
      {rv > 0 && rv < 1 ? <div style={{ position: "absolute", left: R.x + rv * R.w - 10, top: R.y, width: 20, height: R.h, borderRadius: 10, background: LIME }} /> : null}
      {v > 0 ? (
        <div style={{ position: "absolute", left: P.x - 170, top: P.y - 200, width: 340, height: 400, transformOrigin: "50% 60%", transform: `${flip} scale(${v * (1 + 0.06 * knock)}) rotate(${-4 + 3 * knock * Math.sin(g * 2.4)}deg)`, filter: `drop-shadow(0 18px 30px rgba(${INK_RGB},0.28)) brightness(${1 + 0.12 * knock})` }}>
          <svg width={340} height={400} viewBox="0 0 340 400"><path d="M170 6 L328 60 V204 C328 300 256 362 170 394 C84 362 12 300 12 204 V60 Z" fill={LIME} stroke={INK} strokeWidth={10} strokeLinejoin="round" /></svg>
          <div style={{ position: "absolute", left: 0, top: 118, width: 340, textAlign: "center", fontFamily: KR, fontSize: 100, fontWeight: 800, letterSpacing: "-0.01em", color: INK }}>BUSY</div>
        </div>
      ) : null}
      {Array.from({ length: hits }, (_, i) => {                // the work that is handed over: it flies in, hits the shield, falls back
        const at = H0 + i * hitStep, d = g - at, yi = P.y - 90 + (i % 3) * 70, xi = P.x - 214;
        if (d < -13 || d > 22) return null;
        const fly = ramp(g, at - 13, at, easeIn), x = d < 0 ? mix(-160, xi, fly) : xi - 20 * d - 0.3 * d * d, y = d < 0 ? yi - 80 * (1 - fly) * (1 - fly) : yi + 1.1 * d * d - 6 * d;
        return (
          <div key={i} style={{ position: "absolute", left: x - 46, top: y - 58, width: 92, height: 116, borderRadius: 14, background: WHITE, border: `5px solid ${INK}`, boxSizing: "border-box", transform: `rotate(${d < 0 ? mix(-30, 6, fly) : 6 - 14 * d}deg)`, opacity: d < 0 ? Math.min(1, fly * 4) : 1 - ramp(d, 10, 22), boxShadow: `0 10px 20px rgba(${INK_RGB},0.18)` }}>
            {[0, 1, 2].map((q) => <div key={q} style={{ position: "absolute", left: 14, top: 22 + q * 24, width: q === 2 ? 34 : 54, height: 8, borderRadius: 4, background: q === 0 ? LIME : MUTE }} />)}
          </div>
        );
      })}
      {Array.from({ length: hits }, (_, i) => {                // a few sparks where it hits
        const at = H0 + i * hitStep, k = hit(g, at, 8);
        if (k <= 0.01) return null;
        return [0, 1, 2].map((q) => <div key={`${i}${q}`} style={{ position: "absolute", left: P.x - 196 - 46 * (1 - k), top: P.y - 90 + (i % 3) * 70 + (q - 1) * 30 * (1.4 - k), width: 34 * k, height: 8, borderRadius: 4, background: INK, transform: `rotate(${(q - 1) * 28}deg)`, opacity: k }} />);
      })}
    </div>
  );
};

/** S06 — ten hours and no value; one hour and the customer's problem solved. Two cards: grey above, lime below. (picture 6) */
export const Scene6: React.FC<{ g: number }> = ({ g }) => {
  const s = S(6);
  if (g < s.from - 4 || g > s.to + 6) return null;
  const { count, countEnd, none, lower, solved } = s.cues, GREY = "#6C6A66";
  const out = ramp(g, s.to - 6, s.to + 5, easeIn), up = ramp(g, lower - 8, lower + 8, easeInOut);
  const inA = ramp(g, s.from - 4, s.from + 9, easeExpo), inB = ramp(g, lower - 5, lower + 9, easeExpo);
  const ya = mix(668, 376, up) - (1 - inA) * 1000 - out * 800 + 5 * Math.sin(g * 0.09), yb = 992 + (1 - inB) * 760 + out * 800 + 5 * Math.sin(g * 0.09 + 2);
  const zoom = ramp(g, s.from, s.to), beat = pulse(g, s.from, s.to);
  const n = Math.round(mix(1, 10, ramp(g, count, countEnd, easeOut)));
  const stamp = (at: number) => ({ v: ramp(g, at, at + 6, easeExpo), k: hit(g, at, 10) });
  const A = stamp(none), B = stamp(solved);
  const panel = (y: number, bg: string, pic: React.ReactNode, body: React.ReactNode, opacity = 1) => (
    <div style={{ position: "absolute", left: 48, top: y, width: 984, height: 584, borderRadius: 46, background: bg, boxShadow: `0 26px 70px rgba(${INK_RGB},0.13)`, opacity }}>
      {pic}
      {body}
    </div>
  );
  const tag = (text: string, mark: string, st: { v: number; k: number }, colour: string, fill?: string) => st.v <= 0 ? null : (
    <div style={{ position: "absolute", left: 366, top: 214, padding: "6px 22px 8px 16px", borderRadius: 18, border: `5px solid ${colour}`, background: fill, fontFamily: KR, fontSize: 50, fontWeight: 800, letterSpacing: "-0.02em", color: fill ? LIME : colour, whiteSpace: "nowrap", opacity: st.v, transformOrigin: "20% 50%", transform: `scale(${mix(2.1, 1, st.v) * (1 + 0.08 * st.k + 0.025 * beat)}) rotate(${-5 + 1.2 * Math.sin(g * 0.12)}deg)` }}>{mark} {text}</div>
  );
  return (
    <>
      {panel(ya, "#E2E0DB",
        <Card r={rect(34, 34, 300, 300)} n={6} c={cam(1150 + 130 * zoom, 0.225, 0.55)} radius={34} shadow={0.4} filter="grayscale(1) contrast(0.96)" />,
        <>
          <div style={{ position: "absolute", left: 362, top: 22, fontFamily: KR, fontSize: 176, lineHeight: "190px", fontWeight: 800, letterSpacing: "-0.03em", color: GREY, transform: `scale(${1 + 0.05 * pulse(g, count, countEnd, 3, 3) + 0.02 * beat})`, transformOrigin: "0 60%" }}>{n}H</div>
          {tag("결과 없음", "✕", A, GREY)}
          <Cap b={s.caps[0]} g={g} yc={466} align="left" left={40} colour="#4A4845" hold />
        </>, ramp(g, s.from - 4, s.from + 2))}
      {inB > 0 ? panel(yb, LIME,
        <Card r={rect(34, 34, 300, 300)} n={6} c={cam(800 + 110 * zoom + 14 * beat, 0.68, 0.5)} radius={34} shadow={0.4} transform={`scale(${1 + 0.05 * B.k + 0.012 * beat})`} />,
        <>
          <div style={{ position: "absolute", left: 362, top: 22, fontFamily: KR, fontSize: 176, lineHeight: "190px", fontWeight: 800, letterSpacing: "-0.03em", color: INK, transform: `scale(${spring(g, lower + 2, 0.4, 1) * (1 + 0.03 * beat)})`, transformOrigin: "0 60%" }}>1H</div>
          {tag("문제 해결", "✓", B, INK, INK)}
          <Cap b={s.caps[1]} g={g} yc={466} align="left" left={40} hold />
        </>) : null}
    </>
  );
};

/** S07 — effort deserves respect; performance is judged coldly. The scale tips towards the chart. */
export const Scene7: React.FC<{ g: number }> = ({ g }) => {
  const s = S(7), R8 = rect(48, 790, 984, 450);
  if (g < s.from - 3 || g > s.to + 5) return null;
  const en = ramp(g, s.from - 3, s.from + 10, easeExpo), mo = ramp(g, s.to - 8, s.to + 6, easeInOut);
  const tip = ramp(g, s.cues.tip, s.cues.tip + 18, easeInOut);
  const a = mix(-3 + 0.7 * Math.sin(g * 0.13), 8, tip) + 2.4 * wobble(g, s.cues.tip + 15, 0.45);
  return (
    <Card r={rectMix(rect(48, 430, 984, 760), R8, mo)} n={7} c={cam(984, 0.5, 0.5)} plate={plate(7)} opacity={ramp(g, s.from - 3, s.from + 3) * (1 - ramp(g, s.to - 4, s.to + 4))} transform={`scale(${mix(0.86, 1, en)})`}>
      <Layer n={7} p={BEAM} origin={[PIVOT[0], PIVOT[1]]} transform={`rotate(${a}deg)`} />
    </Card>
  );
};

/** a slot of S08: the old word shrinks aside and is struck out, the new one arrives in a lime block */
const Slot: React.FC<{ g: number; y: number; old: string; neu: string; neuEm: number; at0: number; at1: number; beatTo: number }> = ({ g, y, old, neu, neuEm, at0, at1, beatTo }) => {
  const v0 = ramp(g, at0, at0 + 8, easeExpo), k = ramp(g, at1 - 3, at1 + 5, easeExpo), v1 = ramp(g, at1, at1 + 7, easeExpo);
  if (v0 <= 0) return null;
  const SIZE = 150, full = (neuEm + 0.32) * SIZE, slam = mix(0.6, 1, ramp(g, at1, at1 + 5, easeExpo)) + 0.05 * hit(g, at1 + 4, 8) + 0.03 * pulse(g, at1 + 15, beatTo);
  return (
    <div style={{ position: "absolute", left: 0, width: 2 * TX, top: y, height: 172, display: "flex", justifyContent: "center", alignItems: "center", gap: 22 * k, opacity: v0, transform: `translateY(${(1 - v0) * 40}px)` }}>
      <div style={{ position: "relative", fontFamily: KR, fontSize: mix(SIZE, 54, k), fontWeight: 800, letterSpacing: "-0.02em", color: k > 0.5 ? MUTE : INK, whiteSpace: "nowrap" }}>
        {old}
        <div style={{ position: "absolute", left: "-5%", top: "52%", width: `${110 * k}%`, height: 6, borderRadius: 3, background: MUTE }} />
      </div>
      <div style={{ width: full * v1, height: 172, overflow: "visible", position: "relative" }}>
        {v1 > 0 ? (
          <div style={{ position: "absolute", left: 0, top: 6, width: full, height: 160, borderRadius: 22, background: LIME, transformOrigin: "50% 50%", transform: `scale(${slam})`, opacity: Math.min(1, v1 * 2), textAlign: "center", fontFamily: KR, fontSize: SIZE, lineHeight: "160px", fontWeight: 800, letterSpacing: "-0.02em", color: INK, whiteSpace: "nowrap" }}>{neu}</div>
        ) : null}
      </div>
    </div>
  );
};

/** S08 — prove it by the result, not the time; by the value, not the effort. TIME → RESULT, EFFORT → VALUE, on the beat. */
export const Scene8: React.FC<{ g: number }> = ({ g }) => {
  const s = S(8), R7 = rect(48, 430, 984, 760), R8 = rect(48, 790, 984, 450);
  if (g < s.from - 8 || g > s.to + 2) return null;
  const mo = ramp(g, s.from - 8, s.from + 6, easeInOut), out = ramp(g, s.to - 7, s.to + 1, easeIn);
  const slam = hit(g, s.cues.result, 9) + hit(g, s.cues.value, 9);
  return (
    <div style={{ position: "absolute", inset: 0, opacity: 1 - ramp(g, s.to - 2, s.to + 2) }}>
      <Card r={rectMix(R7, R8, mo)} n={8} c={cam(1020 + 120 * ramp(g, s.from, s.to) + 16 * pulse(g, s.cues.result, s.to), 0.5, 0.46)} opacity={ramp(g, s.from - 6, s.from + 2)} transform={`scale(${1 + 0.02 * slam - 0.08 * out})`} filter={`brightness(${1 + 0.06 * slam})`} />
      <Slot g={g} y={396} old="TIME" neu="RESULT" neuEm={3.66} at0={s.cues.time} at1={s.cues.result} beatTo={s.to} />
      <Slot g={g} y={584} old="EFFORT" neu="VALUE" neuEm={3.23} at0={s.cues.effort} at1={s.cues.value} beatTo={s.to} />
    </div>
  );
};

/** S09 — the one who wants the hours counted. A slow pull-out from the one who leaves; the screen turns dark; the last line. */
export const Scene9: React.FC<{ g: number }> = ({ g }) => {
  const s = S(9), b = s.caps[1], { night, last, out } = s.cues;
  if (g < s.from - 1) return null;
  const t = ramp(g, s.from, night, easeInOut), dim = ramp(g, s.from + 20, night);
  const end = 1 - ramp(g, out, s.to - 1), L1 = b.lines[0], L2 = b.lines[1];
  return (
    <>
      <Card r={rect(48, 400, 984, 780)} n={9} c={camMix(cam(2000, 0.74, 0.52), cam(1420, 0.62, 0.5), t)} opacity={ramp(g, s.from - 1, s.from + 5) * (1 - ramp(g, night - 10, night + 2))} shadow={1 - dim} filter={`brightness(${mix(1, 0.32, dim)}) saturate(${mix(1, 0.55, dim)})`}
        over={<div style={{ position: "absolute", inset: 0, background: "linear-gradient(to right, rgba(12,12,13,0.8) 0%, rgba(12,12,13,0.45) 30%, rgba(12,12,13,0) 58%)", opacity: ramp(g, s.from + 6, s.from + 50) }} />} />
      <Big text={L1.text} y={836} size={b.size} colour={LIME} v={ramp(g, L1.at, L1.at + 9, easeExpo)} scale={0.97 + 0.03 * ramp(g, L1.at, out)} opacity={end} />
      <Big text={L2.text} y={950} size={118} colour={LIME} v={ramp(g, last, last + 5, easeExpo)} scale={mix(0.72, 0.96, ramp(g, last, last + 5, easeExpo)) + 0.04 * ramp(g, last + 5, s.to)} opacity={end} />
    </>
  );
};

/** small shapes drifting behind the cards: they answer the beat, and the cards move in front of them */
export const Deco: React.FC<{ g: number; opacity: number }> = ({ g, opacity }) => {
  if (opacity <= 0.003) return null;
  const b = pulse(g, 0, 1e6, 15, 8);
  return (
    <div style={{ position: "absolute", inset: 0, opacity }}>
      {Array.from({ length: 12 }, (_, i) => {
        const r = 10 + 34 * rnd(i * 3 + 1), x = ((rnd(i * 7 + 2) * W + g * (0.25 + 0.5 * rnd(i + 9)) * (i % 2 ? 1 : -1)) % (W + 120) + W + 120) % (W + 120) - 60;
        const y = 400 + 1140 * rnd(i * 5 + 3) + Math.sin(g * 0.02 + i) * 18, ring = i % 4 === 3;
        return <div key={i} style={{ position: "absolute", left: x - r, top: y - r, width: 2 * r, height: 2 * r, borderRadius: "50%", boxSizing: "border-box", background: ring ? undefined : i % 3 === 0 ? `rgba(${LIME_RGB},0.55)` : `rgba(${INK_RGB},0.035)`, border: ring ? `4px solid rgba(${LIME_RGB},0.7)` : undefined, transform: `scale(${1 + 0.16 * b})` }} />;
      })}
    </div>
  );
};
