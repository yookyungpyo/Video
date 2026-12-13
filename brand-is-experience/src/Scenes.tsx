import React from "react";
import { Img, staticFile } from "remotion";
import { CARDS, S, TILE, nat, part } from "./data";
import { Bokeh, Glow, Layer, Ring, SAFE_MASK, Stage, cam, camMix, onScreen, zoomAt } from "./components/Stage";
import { Word } from "./components/Type";
import { KR, LIME, LIME_RGB, PY, TX, WHITE, easeExpo, easeIn, easeInOut, easeOut, hit, mix, pulse, ramp, spring, wobble } from "./theme";

/** S01 — who makes a brand? The camera travels from the face to the question mark; the mark glows. */
export const Scene1: React.FC<{ g: number }> = ({ g }) => {
  const s = S(1);
  if (g > s.to + 4) return null;
  const GLOW = s.cues.glow;
  const t = ramp(g, s.cues.pan, 64, easeInOut), ex = ramp(g, s.to - 6, s.to + 4, easeIn);
  const c = zoomAt(cam(mix(1520, 1600, ramp(g, 0, s.to)), mix(0.345, 0.655, t), 0.5), 1 + 1.6 * ex, 0.77, 0.45);
  const lit = 0.55 + 0.45 * ramp(g, 40, GLOW) + 0.25 * hit(g, GLOW, 16) + 0.1 * Math.sin(g * 0.2);
  return (
    <Stage n={1} c={c} y={PY - 20} plate="layers/plate_01.png" opacity={1 - ramp(g, s.to, s.to + 4)}>
      <Glow x={0.77 * nat(1).w} y={0.5 * nat(1).h} r={nat(1).w * (0.16 + 0.1 * lit)} a={0.2 * lit + 0.35 * hit(g, GLOW, 18)} />
      <Layer n={1} name="mark" origin={[0.77, 0.5]} transform={`translateX(${(0.5 - t) * 70}px) translateY(${Math.sin(g * 0.09) * 8}px) rotate(${wobble(g, GLOW) * 5}deg) scale(${1 + 0.07 * wobble(g, GLOW) + 0.02 * t})`} filter={`brightness(${0.82 + 0.22 * lit}) drop-shadow(0 0 ${18 + 46 * lit}px rgba(${LIME_RGB},${0.35 + 0.4 * lit}))`} />
    </Stage>
  );
};

/** S02 — the logo? A fast push-in; a light runs once around the tile, then the whole rim is lit. */
export const Scene2: React.FC<{ g: number }> = ({ g }) => {
  const s = S(2);
  if (g < s.from - 1 || g > s.to + 5) return null;
  const N = nat(2), e = part(2, "edge"), TR = s.cues.trace, LIT = s.cues.lit;
  const out = ramp(g, s.to - 5, s.to + 5, easeIn);
  const c = cam(mix(1100, 1680, ramp(g, s.from, s.from + 13, easeExpo)) + 90 * ramp(g, s.from + 13, s.to), TILE[0], TILE[1] + 0.02);
  const a = ramp(g, TR, LIT) * 360 - 90;
  const cx = (TILE[0] - e.x) * N.w, cy = (TILE[1] - e.y) * N.h;
  return (
    <>
      <Stage n={2} c={c} y={PY + 40} dx={-out * 1250} opacity={ramp(g, s.from - 1, s.from + 2)}>
        <Glow x={TILE[0] * N.w} y={TILE[1] * N.h} r={N.w * 0.3} a={0.3 * hit(g, LIT, 20)} />
        {g >= TR && g < LIT + 2 ? <Layer n={2} name="edge" mask={`conic-gradient(from ${a}deg at ${cx}px ${cy}px, transparent 0deg, transparent 285deg, #000 352deg, transparent 360deg)`} filter={`drop-shadow(0 0 14px rgba(${LIME_RGB},0.9))`} /> : null}
        <Layer n={2} name="edge" opacity={g >= LIT ? 0.35 + 0.65 * hit(g, LIT, 18) : 0} filter={`drop-shadow(0 0 16px rgba(${LIME_RGB},0.8))`} />
      </Stage>
      <Word text={s.word!} y={404} size={240} g={g} at={s.from + 2} mode="track" dx={-out * 1250} />
    </>
  );
};

/** S03 — the design? Bag, box and cup stand in front of the word; the camera drifts sideways and the layers part. */
export const Scene3: React.FC<{ g: number }> = ({ g }) => {
  const s = S(3);
  if (g < s.from - 5 || g > s.to + 5) return null;
  const N = nat(3);
  const en = ramp(g, s.from - 5, s.from + 7, easeExpo), out = ramp(g, s.to - 5, s.to + 5, easeIn);
  const t = ramp(g, s.from - 5, s.to + 5, easeInOut);
  const c = cam(1460, mix(0.43, 0.57, t), 0.5);
  const dx = (1 - en) * 1250 - out * 1250, k = c.w / N.w;
  return (
    <>
      <Stage n={3} c={c} dx={dx} plate="layers/plate_03.png" />
      <div style={{ position: "absolute", inset: 0, WebkitMaskImage: SAFE_MASK, maskImage: SAFE_MASK }}>
        <Word text={s.word!} y={612} size={220} g={g} at={s.cues.word} mode="wipe" dx={dx + mix(20, -80, t)} />
      </div>
      <Stage n={3} c={c} dx={dx} plate="layers/blank.png" fade={[0, 16]}>
        <Layer n={3} name="objects" transform={`translateX(${mix(46, -46, t) / k}px)`} />
      </Stage>
    </>
  );
};

/** S04 — the slogan? The camera tilts up to the billboard; its five lamps come on one after the other. */
export const Scene4: React.FC<{ g: number }> = ({ g }) => {
  const s = S(4);
  if (g < s.from - 5 || g >= s.to) return null;
  const N = nat(4), L0 = s.cues.lamps, STEP = s.cues.lampStep;
  const up = ramp(g, s.from - 5, s.from + 34, easeOut);
  const lamps = [[0.165, 0.245], [0.305, 0.185], [0.452, 0.115], [0.6, 0.048], [0.748, 0.004]];
  const xs = [0.125, 0.24, 0.38, 0.525, 0.675, 0.9];
  const topY = (x: number) => mix(0.345, 0.04, (x - 0.145) / 0.74), botY = (x: number) => mix(0.9, 0.85, (x - 0.13) / 0.765);
  const P = (x: number, y: number) => `${x * N.w}px ${y * N.h}px`;
  return (
    <>
      <Stage n={4} c={cam(1400 + 40 * ramp(g, s.from, s.to), 0.5, 0.5)} y={mix(PY + 150, PY - 10, up)} dy={(1 - ramp(g, s.from - 5, s.from + 6, easeExpo)) * 900} tilt={`rotateX(${mix(24, 0, up)}deg)`}>
        <div style={{ position: "absolute", inset: 0, filter: "blur(10px)" }}>
          {lamps.map((_, i) => {
            const on = ramp(g, L0 + i * STEP, L0 + i * STEP + 4);
            return <div key={i} style={{ position: "absolute", inset: 0, background: "rgba(13,15,20,0.86)", opacity: 1 - on, clipPath: `polygon(${P(xs[i], topY(xs[i]) - 0.02)}, ${P(xs[i + 1], topY(xs[i + 1]) - 0.02)}, ${P(xs[i + 1], botY(xs[i + 1]) + 0.02)}, ${P(xs[i], botY(xs[i]) + 0.02)})` }} />;
          })}
        </div>
        {lamps.map((p, i) => {
          const t0 = L0 + i * STEP, on = g >= t0 ? 1 : 0;
          return (
            <React.Fragment key={i}>
              <div style={{ position: "absolute", left: (p[0] - 0.03) * N.w, top: (p[1] - 0.045) * N.h, width: 0.06 * N.w, height: 0.09 * N.h, borderRadius: "50%", background: "radial-gradient(ellipse, rgba(13,15,20,0.95) 0%, rgba(13,15,20,0.8) 50%, rgba(13,15,20,0) 75%)", opacity: 1 - on }} />
              <Glow x={p[0] * N.w} y={p[1] * N.h} r={N.w * (0.035 + 0.05 * hit(g, t0, 10))} a={on * (0.55 + 0.45 * hit(g, t0, 10))} colour="255,250,235" />
            </React.Fragment>
          );
        })}
      </Stage>
      <Word text={s.word!} y={410} size={200} g={g} at={s.cues.word} mode="flip" />
    </>
  );
};

/** S05 — what you said … A slow push towards the face; LOGO, DESIGN, SLOGAN are struck out behind him and go. */
export const Scene5: React.FC<{ g: number }> = ({ g }) => {
  const s = S(5);
  if (g < s.from || g > s.to + 8) return null;
  const ST = s.cues.strike, STEP = s.cues.strikeStep;
  const out = ramp(g, s.to - 4, s.to + 8, easeInOut);
  const c = camMix(cam(1360, 0.43, 0.44), cam(1580, 0.4, 0.4), ramp(g, s.from, s.to));
  return (
    <>
      <Stage n={5} c={c} y={PY + 110} opacity={1 - out} />
      {["LOGO", "DESIGN", "SLOGAN"].map((w, i) => {
        const t0 = ST + i * STEP, cut = ramp(g, t0, t0 + 6, easeExpo), gone = ramp(g, t0 + 5, t0 + 20, easeIn);
        const inn = ramp(g, s.from + i * 3, s.from + i * 3 + 8, easeExpo);
        if (gone >= 1) return null;
        return (
          <div key={w} style={{ position: "absolute", left: 0, width: 2 * TX, top: 388 + i * 104, height: 104, lineHeight: "104px", textAlign: "center", fontFamily: KR, fontWeight: 800, fontSize: 96, letterSpacing: "-0.02em", color: "transparent", WebkitTextStroke: `2.5px ${WHITE}`, opacity: inn * (1 - gone) * mix(0.95, 0.5, cut), transform: `translateY(${(1 - inn) * 30}px) translateX(${gone * -46}px)`, filter: gone > 0.02 ? `blur(${gone * 9}px)` : undefined }}>
            <span style={{ position: "relative" }}>
              {w}
              <span style={{ position: "absolute", left: "-6%", top: "52%", width: `${cut * 112}%`, height: 6, background: WHITE, borderRadius: 3 }} />
            </span>
          </div>
        );
      })}
    </>
  );
};

/** S06 — what they experienced. The light turns warm; her face; EXPERIENCE in lime. */
export const Scene6: React.FC<{ g: number }> = ({ g }) => {
  const s = S(6);
  if (g < s.from - 6 || g > s.to + 6) return null;
  const AT = s.cues.word;
  const inn = ramp(g, s.from - 6, s.from + 8, easeOut), out = ramp(g, s.to - 6, s.to + 6, easeIn);
  const c = camMix(cam(1240, 0.56, 0.48), cam(1400, 0.57, 0.46), ramp(g, s.from - 6, s.to + 6));
  const v = ramp(g, AT, AT + 16, easeExpo);
  return (
    <>
      <div style={{ position: "absolute", inset: 0, WebkitMaskImage: SAFE_MASK, maskImage: SAFE_MASK, opacity: inn * (1 - out) }}><Bokeh g={g} amount={1} /></div>
      <Stage n={6} c={c} opacity={inn * (1 - out)} dy={-out * 120} fade={[18, 18]} filter={`brightness(${0.8 + 0.2 * inn})`} />
      {g >= AT ? (
        <div style={{ position: "absolute", left: 0, width: 2 * TX, top: 412, height: 150, opacity: 1 - ramp(g, s.to - 12, s.to - 3), transform: `translateY(${-ramp(g, s.to - 12, s.to - 3, easeIn) * 30}px)` }}>
          <div style={{ height: 150, lineHeight: "150px", textAlign: "center", fontFamily: KR, fontWeight: 800, fontSize: 140, letterSpacing: "-0.02em", color: LIME, clipPath: `inset(-20% ${(1 - v) * 100}% -20% 0)`, textShadow: `0 0 ${30 + 40 * hit(g, AT + 10, 20)}px rgba(${LIME_RGB},${0.35 + 0.4 * hit(g, AT + 10, 20)})`, transform: `translateY(${(1 - v) * 16}px)` }}>{s.word}</div>
          <div style={{ position: "absolute", left: TX - 411, top: 160, width: 822 * ramp(g, AT + 6, AT + 24, easeExpo), height: 6, borderRadius: 3, background: LIME }} />
        </div>
      ) : null}
    </>
  );
};

const ROW_Y = [380, 800, 1220], CARD = 340;
const cardRect = (i: number) => ({ x: i === 1 ? 590 : 96, y: ROW_Y[i], w: CARD, h: CARD });
const KEYS = ["phone", "barista", "agent"] as const;
/** a card that waits is never quite still */
const idle = (g: number, i: number) => Math.sin(g * 0.09 + i * 2.1) * 6;
/** how each moment is framed inside its square card (where the middle of the card lies in the picture) */
const FOCUS: Record<string, string> = { phone: "50% 45%", barista: "50% 30%", agent: "50% 30%", cup: "50% 50%" };

const Moment: React.FC<{ name: string; x: number; y: number; w: number; h: number; opacity?: number; transform?: string; glow?: number; clip?: string }> = ({ name, x, y, w, h, opacity = 1, transform, glow = 0, clip }) => (
  <div style={{ position: "absolute", left: x, top: y, width: w, height: h, opacity, transform, clipPath: clip, borderRadius: 26, boxShadow: `0 22px 50px rgba(0,0,0,0.5), 0 0 ${10 + 40 * glow}px rgba(${LIME_RGB},${0.12 + 0.5 * glow})` }}>
    <div style={{ position: "absolute", inset: 0, borderRadius: 26, overflow: "hidden" }}>
      <Img src={staticFile(CARDS[name].file)} style={{ position: "absolute", inset: 0, width: "100%", height: "100%", objectFit: "cover", objectPosition: FOCUS[name] }} />
      <div style={{ position: "absolute", inset: 0, background: "linear-gradient(135deg, rgba(255,255,255,0.14) 0%, rgba(255,255,255,0) 40%)" }} />
    </div>
    <div style={{ position: "absolute", inset: 0, borderRadius: 26, border: `2px solid rgba(${LIME_RGB},${0.3 + 0.6 * glow})`, boxSizing: "border-box" }} />
  </div>
);

/** S07 — three moments, one on every third beat, joined by a lime line. */
export const Scene7: React.FC<{ g: number }> = ({ g }) => {
  const s = S(7), s8 = S(8);
  const GO = s8.cues.stack;                                   // from here on the cards belong to S08
  if (g < s.from - 2 || g >= GO + 6) return null;
  const at = [s.cues.card1, s.cues.card2, s.cues.card3];
  const fade = 1 - ramp(g, GO - 4, GO + 4);
  const c = (i: number) => ({ x: cardRect(i).x + CARD / 2, top: ROW_Y[i], bottom: ROW_Y[i] + CARD });
  const link = (a: number, b: number) => `M ${c(a).x} ${c(a).bottom + 6} C ${c(a).x} ${c(a).bottom + 56}, ${c(b).x} ${c(b).top - 56}, ${c(b).x} ${c(b).top - 6}`;
  return (
    <>
      <svg width={1080} height={1920} style={{ position: "absolute", left: 0, top: 0, opacity: fade }}>
        {[0, 1].map((i) => {
          const v = ramp(g, at[i + 1] - 14, at[i + 1], easeInOut);
          return v <= 0 ? null : (
            <React.Fragment key={i}>
              <path d={link(i, i + 1)} fill="none" stroke={`rgba(${LIME_RGB},0.35)`} strokeWidth={12} strokeLinecap="round" pathLength={1} strokeDasharray="1 1" strokeDashoffset={1 - v} style={{ filter: "blur(6px)" }} />
              <path d={link(i, i + 1)} fill="none" stroke={LIME} strokeWidth={4} strokeLinecap="round" pathLength={1} strokeDasharray="1 1" strokeDashoffset={1 - v} />
              <circle cx={c(i).x} cy={c(i).bottom + 6} r={7} fill={LIME} />
              {v >= 1 ? <circle cx={c(i + 1).x} cy={c(i + 1).top - 6} r={7 + 8 * hit(g, at[i + 1], 10)} fill={LIME} /> : null}
              {v >= 1 ? <circle r={6} fill="#F6FFC0" style={{ offsetPath: `path("${link(i, i + 1)}")`, offsetDistance: `${(((g - at[i + 1]) % 36) / 36) * 100}%`, opacity: Math.sin(Math.PI * (((g - at[i + 1]) % 36) / 36)) }} /> : null}
            </React.Fragment>
          );
        })}
      </svg>
      {KEYS.map((name, i) => {
        if (g < at[i] - 1) return null;
        const r = cardRect(i), side = i === 1 ? 1 : -1;
        const v = ramp(g, at[i] - 1, at[i] + 11, easeExpo);
        return (
          <React.Fragment key={name}>
            {g < GO ? <Moment name={name} {...r} y={r.y + idle(g, i)} transform={`translateX(${side * (1 - v) * 160}px) scale(${1.18 - 0.18 * v})`} opacity={Math.min(1, v * 2)} glow={hit(g, at[i], 16) + 0.22 * pulse(g, at[i] + 15, GO)} /> : null}
            <div style={{ position: "absolute", top: r.y + CARD / 2 - 76, ...(i === 1 ? { right: 1080 - 546, textAlign: "right" as const } : { left: 482 }), fontFamily: KR, fontWeight: 700, fontSize: s.size, lineHeight: "76px", letterSpacing: "-0.02em", color: WHITE, whiteSpace: "nowrap", opacity: fade }}>
              {s.rows![i].map((line, li) => { const u = ramp(g, at[i] + 5 + li * 7, at[i] + 14 + li * 7, easeExpo); return <div key={li} style={{ opacity: u, transform: `translateX(${-side * (1 - u) * 26}px)`, fontWeight: li ? 800 : 700 }}>{line}</div>; })}
            </div>
          </React.Fragment>
        );
      })}
    </>
  );
};

/** S08 — the moments pile up. The three cards leave their rows and stand behind one another, a fourth joins in
 *  front; when it lands, lime light spreads and the pile is one thing: the picture of the stacked cards. */
export const Scene8: React.FC<{ g: number }> = ({ g }) => {
  const s = S(8);
  const T0 = s.cues.stack, STEP = s.cues.stackStep, TRAVEL = s.cues.travel, FL = s.cues.flash;
  if (g < T0 || g > s.to + 6) return null;
  const out = ramp(g, s.to - 5, s.to + 5, easeIn);
  const melt = ramp(g, FL + 1, FL + 9);
  const order = ["agent", "barista", "phone", "cup"];        // the order they leave their rows; the cup comes last and stands in front
  const depth = [2, 1, 3, 0];                                // 0 = front
  const from = (name: string) => { if (name === "cup") return { x: 1180, y: 900, w: CARD, h: CARD }; const i = KEYS.indexOf(name as (typeof KEYS)[number]); return { ...cardRect(i), y: cardRect(i).y + idle(Math.min(g, T0 + order.indexOf(name) * STEP), i) }; };
  const c8 = camMix(cam(1250, 0.5, 0.5), cam(1380, 0.5, 0.5), ramp(g, FL, s.to));
  const N = nat(8), hp = onScreen(8, c8, 0.5, 0.55);
  return (
    <>
      <Stage n={8} c={zoomAt(c8, 1 + 1.4 * out, 0.42, 0.6)} opacity={melt * (1 - ramp(g, s.to, s.to + 5))}>
        <Glow x={0.42 * N.w} y={0.6 * N.h} r={N.w * 0.4} a={0.5 * hit(g, FL, 26)} />
      </Stage>
      <div style={{ position: "absolute", inset: 0, perspective: 1500, perspectiveOrigin: "50% 46%", opacity: 1 - melt }}>
        {order.map((_, k) => order.length - 1 - k).map((zi) => {
          const i = depth.indexOf(zi), name = order[i], t0 = T0 + i * STEP, f = from(name);
          if (g < t0 && name === "cup") return null;
          const v = ramp(g, t0, t0 + TRAVEL, easeInOut), land = hit(g, t0 + TRAVEL, 10);
          const tx = 190 + zi * 132, ty = 770 - zi * 38, size = 380;
          return <Moment key={name} name={name} x={mix(f.x, tx, v)} y={mix(f.y, ty, v) - Math.sin(v * Math.PI) * 50} w={mix(f.w, size, v)} h={mix(f.h, size, v)} glow={0.25 * v + 0.75 * land} transform={`rotateY(${-34 * v}deg) rotateX(${5 * v}deg) translateZ(${-zi * 60 * v}px)`} />;
        })}
      </div>
      <div style={{ position: "absolute", inset: 0, WebkitMaskImage: SAFE_MASK, maskImage: SAFE_MASK }}>
        <Glow x={hp.x} y={hp.y} r={200 + 700 * ramp(g, FL, FL + 14, easeExpo)} a={hit(g, FL, 18) * 0.75} />
        <Ring x={hp.x} y={hp.y} r={80 + 760 * ramp(g, FL, FL + 22, easeOut)} a={hit(g, FL, 22) * 0.8} width={5} />
      </div>
    </>
  );
};

/** S09 — defined by the company, completed by the customer. The camera moves around the glass cube; light comes out of it. */
export const Scene9: React.FC<{ g: number }> = ({ g }) => {
  const s = S(9);
  if (g < s.from - 4 || g > s.to + 6) return null;
  const N = nat(9), LT = s.cues.light;
  const t = ramp(g, s.from - 4, s.to + 6, easeInOut), out = ramp(g, s.to - 8, s.to + 4, easeIn);
  const c = zoomAt(cam(mix(1280, 1520, t), 0.5, 0.5), 1 + 0.9 * out, 0.49, 0.52);
  const lit = ramp(g, LT - 30, LT + 30);
  return (
    <Stage n={9} c={c} dx={mix(46, -46, t)} tilt={`rotateY(${mix(-11, 11, t)}deg) rotateX(${mix(3, -2, t)}deg)`} opacity={ramp(g, s.from - 4, s.from + 4) * (1 - ramp(g, s.to, s.to + 6))} fade={[10, 10]}>
      <Glow x={0.49 * N.w} y={0.55 * N.h} r={N.w * (0.18 + 0.3 * lit + 0.5 * out)} a={0.16 + 0.3 * lit + 0.12 * Math.sin(g * 0.16) + 0.5 * out} />
      {[0, 22, 44].map((d) => <Ring key={d} x={0.49 * N.w} y={0.55 * N.h} r={N.w * (0.12 + 0.42 * ramp(g, LT + d, LT + d + 40, easeOut))} a={hit(g, LT + d, 40) * 0.5} width={5} />)}
    </Stage>
  );
};

/** S10 — Brand is Experience. The lime light rises over the dark horizon; the words land on the climax of the music. */
export const Scene10: React.FC<{ g: number }> = ({ g }) => {
  const s = S(10);
  if (g < s.from - 6) return null;
  const N = nat(10), BR = s.cues.brand, EX = s.cues.experience;
  const rise = ramp(g, s.from - 6, s.from + 100, easeOut);
  const c = cam(1420 + 60 * ramp(g, s.from, s.to), 0.5, 0.5);
  const b = ramp(g, BR, BR + 12, easeExpo);
  return (
    <>
      <Stage n={10} c={c} y={mix(1500, 1262, rise)} plate="layers/plate_10.png" opacity={ramp(g, s.from - 6, s.from + 8)} fade={[26, 8]}>
        <Glow x={0.455 * N.w} y={0.66 * N.h} r={N.w * (0.2 + 0.22 * rise + 0.05 * hit(g, EX, 24))} a={0.22 + 0.3 * rise + 0.3 * hit(g, EX, 24) + 0.07 * Math.sin(g * 0.14)} />
      </Stage>
      <div style={{ position: "absolute", left: 0, width: 2 * TX, top: 470, fontFamily: KR, fontWeight: 800, fontSize: 150, letterSpacing: "-0.02em", lineHeight: "168px", textAlign: "center", whiteSpace: "nowrap" }}>
        <div style={{ height: 168, color: WHITE, opacity: b, transform: `translateY(${(1 - b) * 46}px)`, clipPath: "inset(-10% 0 -6% 0)" }}>Brand is</div>
        <div style={{ height: 168, color: LIME, textShadow: `0 0 ${24 + 50 * hit(g, EX + 6, 24)}px rgba(${LIME_RGB},${0.3 + 0.45 * hit(g, EX + 6, 24)})` }}>
          {[..."Experience."].map((ch, i) => { const v = spring(g, EX + i * 1.2, 0.26, 1.15); return <span key={i} style={{ display: "inline-block", opacity: Math.min(1, v * 3), transform: `translateY(${(1 - Math.min(1, v)) * 70}px) scale(${0.86 + 0.14 * v})` }}>{ch}</span>; })}
        </div>
      </div>
      <div style={{ position: "absolute", left: TX - 60, top: 826, width: 120 * ramp(g, EX + 14, EX + 30, easeExpo), height: 5, borderRadius: 3, background: `rgba(244,245,247,0.5)` }} />
    </>
  );
};
