import React from "react";
import { SCENE_T, cue } from "../data";
import { Look, Panel, Placement, Pose, panelOf, track } from "../components/Stage";
import { Box, Row, T } from "../components/Type";
import { GREY, MAX_H, ORANGE, SANS, WHITE, WORDS, easeExpo, easeIn, easeInOut, easeOut, easeSine, linear, ramp } from "../theme";
import { CUE } from "./cues";

// One entry per scene: where the camera is (CAM), what happens to the picture (LOOK) and which words appear (TEXT).
// g is the global frame. Every moment is tied to the narration through cue() / CUE.
const S = SCENE_T;
const P = (z: number, x: number, y: number): Pose => ({ z, x, y });
const X = WORDS.x;
const O: React.CSSProperties = { color: ORANGE };
const BASE = 62;

// ------------------------------------------------------------------ window ----
/** Scene 11 is twice as wide as it is high: its window closes from a tall close-up to the whole picture. */
const pull11 = (g: number) => ramp(g, S[11].from + 2, S[11].from + 62, easeInOut);
export const PANEL = (n: number, g: number): Panel => (n === 11 ? panelOf(11, MAX_H - (MAX_H - 552) * pull11(g)) : panelOf(n));

// ------------------------------------------------------------------ camera ----
export const CAM: Record<number, (g: number) => Pose> = {
  // fast push in towards the question mark
  1: (g) => track(g, [[0, P(1.0, 0.5, 0.5)], [11, P(1.2, 0.52, 0.46), easeExpo], [S[1].to, P(1.3, 0.53, 0.45), linear]]),
  // tilt up, floor by floor
  2: (g) => track(g, [[S[2].from, P(1.3, 0.56, 0.74)], [S[2].to - 6, P(1.3, 0.56, 0.3), easeSine]]),
  // the four rooms, one after another: plan → organise → hand over → manage
  3: (g) => {
    const [, b, c, d] = CUE.jobs3;
    return track(g, [[S[3].from, P(1.6, 0.27, 0.3)], [b - 7, P(1.68, 0.27, 0.3), linear], [b + 6, P(1.6, 0.74, 0.28), easeInOut], [c - 7, P(1.68, 0.74, 0.28), linear],
      [c + 6, P(1.6, 0.27, 0.72), easeInOut], [d - 7, P(1.68, 0.27, 0.72), linear], [d + 6, P(1.6, 0.75, 0.72), easeInOut], [S[3].to, P(1.7, 0.75, 0.72), linear]]);
  },
  // the icons first, then fast into the chip
  4: (g) => track(g, [[S[4].from, P(1.0, 0.5, 0.5)], [CUE.mid4 - 4, P(1.06, 0.5, 0.5), linear], [CUE.mid4 + 10, P(1.5, 0.5, 0.72), easeExpo], [S[4].to, P(1.62, 0.5, 0.72), linear]]),
  // a slow slide past the two at work
  5: (g) => track(g, [[S[5].from, P(1.2, 0.4, 0.5)], [S[5].to, P(1.2, 0.6, 0.5), easeSine]]),
  // slowly into the centre of the target
  6: (g) => track(g, [[S[6].from, P(1.0, 0.5, 0.5)], [S[6].to, P(1.42, 0.57, 0.45), easeSine]]),
  // the one who makes → the one who sells → both
  7: (g) => track(g, [[S[7].from, P(1.45, 0.27, 0.44)], [CUE.and7 - 6, P(1.52, 0.27, 0.44), linear], [CUE.and7 + 14, P(1.45, 0.75, 0.44), easeInOut], [CUE.connect7 - 14, P(1.5, 0.75, 0.44), linear],
    [CUE.connect7 + 2, P(1.0, 0.5, 0.5), easeInOut], [S[7].to, P(1.04, 0.5, 0.52), linear]]),
  // everyone first, then the one who is picked
  8: (g) => track(g, [[S[8].from, P(1.0, 0.5, 0.5)], [CUE.value8 - 6, P(1.08, 0.5, 0.5), linear], [CUE.value8 + 10, P(1.45, 0.47, 0.5), easeInOut], [S[8].to, P(1.55, 0.47, 0.5), linear]]),
  // from the hands and the blocks up to his face
  9: (g) => track(g, [[S[9].from, P(1.4, 0.7, 0.64)], [S[9].to, P(1.4, 0.5, 0.36), easeSine]]),
  // from the seller across to the customer
  10: (g) => track(g, [[S[10].from, P(1.35, 0.3, 0.36)], [S[10].to, P(1.35, 0.7, 0.4), easeSine]]),
  // close on the two, then out to the whole stage
  11: (g) => { const t = pull11(g); return P(1.66 - 0.66 * t - 0.0, 0.5, 0.34 + 0.16 * t); },
};

// ------------------------------------------------------------------ picture ----
/** a soft light at a point of the picture (window px) */
const glow = (p: Placement, x: number, y: number, r: number, a: number, color = ORANGE) => {
  if (a <= 0.003) return null;
  const [cx, cy] = p.P(x, y);
  const rr = r * p.wi;
  return <div style={{ position: "absolute", left: cx - rr, top: cy - rr, width: rr * 2, height: rr * 2, borderRadius: "50%", mixBlendMode: "screen", opacity: a,
    background: `radial-gradient(circle, ${color} 0%, ${color}66 35%, transparent 70%)` }} />;
};
/** a ring that opens around a point and fades */
const ring = (p: Placement, x: number, y: number, r: number, t: number, w = 6) => {
  if (t <= 0 || t >= 1) return null;
  const [cx, cy] = p.P(x, y);
  const rr = r * p.wi * (0.3 + 0.9 * easeOut(t));
  return <div style={{ position: "absolute", left: cx - rr, top: cy - rr, width: rr * 2, height: rr * 2, borderRadius: "50%", border: `${(w * (1 - t) + 1.5).toFixed(1)}px solid ${ORANGE}`, opacity: 1 - t, mixBlendMode: "screen" }} />;
};
/** a dark patch over a part of the picture */
const shade = (p: Placement, x: number, y: number, rx: number, ry: number, a: number) => {
  const [cx, cy] = p.P(x, y);
  return <div style={{ position: "absolute", left: cx - rx * p.wi, top: cy - ry * p.hi, width: 2 * rx * p.wi, height: 2 * ry * p.hi, background: `radial-gradient(ellipse, rgba(16,16,16,${a}) 0%, rgba(16,16,16,${a * 0.8}) 45%, transparent 72%)` }} />;
};
/** thin orange corner marks that close in on what the camera is looking at (window px) */
const Corners: React.FC<{ w: number; h: number; t: number; a: number }> = ({ w, h, t, a }) => {
  const m = 46 + 60 * (1 - easeOut(Math.min(1, t)));
  const len = 64;
  const c = (sx: number, sy: number, k: number) => (
    <div key={k} style={{ position: "absolute", left: sx < 0 ? m : w - m - len, top: sy < 0 ? h * 0.1 + m : h * 0.9 - m - len, width: len, height: len, opacity: a,
      borderLeft: sx < 0 ? `5px solid ${ORANGE}` : undefined, borderRight: sx > 0 ? `5px solid ${ORANGE}` : undefined, borderTop: sy < 0 ? `5px solid ${ORANGE}` : undefined, borderBottom: sy > 0 ? `5px solid ${ORANGE}` : undefined }} />
  );
  return <>{[c(-1, -1, 0), c(1, -1, 1), c(-1, 1, 2), c(1, 1, 3)]}</>;
};
const ICONS4: [number, number][] = [[0.14, 0.52], [0.26, 0.3], [0.5, 0.2], [0.76, 0.3], [0.86, 0.55]];

export const LOOK: Record<number, (g: number) => Look> = {
  1: (g) => {
    const hit = 1 - ramp(g, 0, 16, easeOut);
    const pulse = 0.5 + 0.5 * Math.sin(g / 5);
    return { boost: 1 + 0.05 * hit, blur: (1 - ramp(g, 0, 9)) * 7, layers: { n: 1, k: 0.35 }, filter: `brightness(${(1 + 0.25 * hit).toFixed(3)})`,
      overlay: (p) => <>{glow(p, 0.63, 0.36, 0.34, 0.18 + 0.2 * pulse + 0.4 * hit)}{ring(p, 0.63, 0.4, 0.32, (g - CUE.who1) / 18)}</> };
  },
  2: (g) => {
    const many = ramp(g, CUE.many2, CUE.many2 + 12);
    return { filter: `brightness(${(1 + 0.12 * many).toFixed(3)}) saturate(${(1 + 0.2 * many).toFixed(3)})`,
      overlay: (p) => <>{[0.24, 0.52, 0.8].map((y, i) => <React.Fragment key={i}>{glow(p, 0.6, y, 0.3, 0.16 * many * (0.6 + 0.4 * Math.sin(g / 4 + i * 2)))}</React.Fragment>)}</> };
  },
  3: (g) => {
    let k = 99;
    for (const f of CUE.jobs3) if (g >= f) k = g - f;
    const moving = CUE.jobs3.slice(1).some((f) => g > f - 7 && g < f + 6);
    return { blur: moving ? 5 : 0, boost: 1 + 0.03 * (1 - ramp(k, 0, 8, easeOut)),
      overlay: (p) => {
        const w = 1080, h = PANEL(3, g).h;
        return <div style={{ position: "absolute", left: 0, top: 0, width: w, height: h }}><Corners w={w} h={h} t={k / 9} a={moving ? 0.25 : 0.9} /></div>;
      } };
  },
  4: (g) => {
    const squeeze = g >= CUE.squeeze4 ? 1 - ramp(g, CUE.squeeze4, CUE.squeeze4 + 16, easeOut) : 0;
    const press = ramp(g, CUE.squeeze4, CUE.squeeze4 + 14, easeInOut);
    const chip = 0.5 + 0.5 * Math.sin(g / 3.4);
    const inward = ramp(g, CUE.mid4 - 4, CUE.mid4 + 10);
    return { blur: (1 - Math.abs(inward * 2 - 1)) * (inward > 0 && inward < 1 ? 8 : 0), boost: 1 + 0.05 * squeeze - 0.03 * press, pivot: [0.5, 0.72],
      overlay: (p) => (
        <>
          {ICONS4.map(([x, y], i) => {
            const k = g - CUE.icons4[i];
            return <React.Fragment key={i}>{glow(p, x, y, 0.13, k < 0 ? 0 : 0.65 * Math.exp(-k / 9) + 0.22 * (1 - press))}{ring(p, x, y, 0.1, k / 12, 4)}</React.Fragment>;
          })}
          {glow(p, 0.5, 0.74, 0.3, 0.12 + 0.18 * chip + 0.5 * squeeze)}{ring(p, 0.5, 0.74, 0.3, (g - CUE.squeeze4 - 12) / 16)}
        </>
      ) };
  },
  5: (g) => {
    const more = g >= CUE.more5 ? 1 - ramp(g, CUE.more5, CUE.more5 + 20, easeOut) : 0;
    return { layers: { n: 5, kx: 0.22 }, bgFilter: "brightness(0.9)", overlay: (p) => <>{glow(p, 0.56, 0.62, 0.22, 0.1 + 0.4 * more)}{ring(p, 0.56, 0.62, 0.24, (g - CUE.more5) / 18)}</> };
  },
  6: (g) => {
    const t = ramp(g, S[6].from, S[6].to);
    return { filter: `brightness(${(1 - 0.06 * t).toFixed(3)})`,
      overlay: (p) => <>{glow(p, 0.57, 0.45, 0.2, 0.1 + 0.25 * t)}{ring(p, 0.57, 0.45, 0.3, (g - CUE.core6) / 22)}{ring(p, 0.57, 0.45, 0.3, (g - CUE.core6 - 9) / 22, 3)}</> };
  },
  7: (g) => {
    const k = g - CUE.connect7;
    const on = k < 0 ? 0 : Math.exp(-k / 16);
    const pan = g > CUE.and7 - 6 && g < CUE.and7 + 14 ? 1 - Math.abs(ramp(g, CUE.and7 - 6, CUE.and7 + 14) * 2 - 1) : 0;
    return { blur: pan * 6, boost: 1 + 0.04 * on, pivot: [0.52, 0.63], filter: `brightness(${(1 + 0.18 * on).toFixed(3)})`,
      overlay: (p) => <>{glow(p, 0.52, 0.64, 0.42, k < 0 ? 0 : 0.2 + 0.75 * on)}{ring(p, 0.52, 0.64, 0.34, k / 18, 8)}{ring(p, 0.52, 0.64, 0.5, (k - 5) / 20, 4)}</> };
  },
  8: (g) => {
    const k = g - CUE.value8;
    const on = k < 0 ? 0 : 1;
    const pulse = 0.5 + 0.5 * Math.sin(k / 3.2);
    const dim = ramp(g, CUE.value8, CUE.value8 + 12);
    return { boost: 1 + 0.04 * (k < 0 ? 0 : 1 - ramp(k, 0, 10, easeOut)), pivot: [0.47, 0.55],
      overlay: (p) => (
        <>
          {shade(p, 0.2, 0.68, 0.24, 0.36, 0.5 * dim)}{shade(p, 0.82, 0.68, 0.24, 0.36, 0.5 * dim)}
          {glow(p, 0.47, 0.6, 0.2, on * (0.25 + 0.25 * pulse))}{ring(p, 0.47, 0.6, 0.2, k / 16, 7)}
        </>
      ) };
  },
  9: (g) => {
    const hit = 1 - ramp(g, S[9].from, S[9].from + 12, easeOut);
    const key = g >= CUE.key9 ? 1 - ramp(g, CUE.key9, CUE.key9 + 14, easeOut) : 0;
    return { boost: 1 + 0.08 * hit + 0.03 * key, filter: `brightness(${(1 + 0.3 * hit + 0.1 * key).toFixed(3)})`, overlay: (p) => glow(p, 0.78, 0.6, 0.3, 0.3 * hit + 0.25 * key) };
  },
  10: (g) => {
    const hit = 1 - ramp(g, S[10].from, S[10].from + 12, easeOut);
    const key = g >= CUE.key10 ? 1 - ramp(g, CUE.key10, CUE.key10 + 14, easeOut) : 0;
    return { boost: 1 + 0.08 * hit + 0.03 * key, filter: `brightness(${(1 + 0.3 * hit + 0.1 * key).toFixed(3)})`, overlay: (p) => glow(p, 0.58, 0.72, 0.3, 0.3 * hit + 0.25 * key) };
  },
  11: (g) => {
    const hit = 1 - ramp(g, S[11].from, S[11].from + 14, easeOut);
    const t = pull11(g);
    const pulse = 0.5 + 0.5 * Math.sin((g - S[11].from) / 7);
    const last = g >= CUE.last11 ? 1 - ramp(g, CUE.last11, CUE.last11 + 18, easeOut) : 0;
    return { layers: { n: 11, k: 0.07, filter: `brightness(${(1.06 + 0.1 * last).toFixed(3)})` }, boost: 1 + 0.05 * hit, pivot: [0.5, 0.4],
      overlay: (p) => (
        <>
          {/* the ones in the back recede; the two in the light stay */}
          {shade(p, 0.16, 0.66, 0.26, 0.38, 0.62 * t)}{shade(p, 0.84, 0.66, 0.26, 0.38, 0.62 * t)}
          {glow(p, 0.5, 0.42, 0.34, 0.14 + 0.14 * pulse + 0.35 * hit + 0.3 * last)}{ring(p, 0.5, 0.45, 0.42, (g - CUE.last11) / 24, 6)}
        </>
      ) };
  },
};

// ------------------------------------------------------------------ words ----
/** big outlined English word — a label, not the message */
const Ghost: React.FC<{ g: number; at: number; text: string; y: number }> = ({ g, at, text, y }) => {
  if (g < at) return null;
  const t = ramp(g, at, at + 12, easeOut);
  return (
    <div style={{ position: "absolute", left: X - 4, top: y, fontFamily: SANS, fontWeight: 900, fontSize: 136, lineHeight: 1, letterSpacing: `${(0.3 - 0.24 * t).toFixed(3)}em`, color: "transparent",
      WebkitTextStroke: `2.5px ${ORANGE}`, opacity: 0.85 * t, whiteSpace: "pre", clipPath: `inset(0 ${((1 - t) * 60).toFixed(1)}% 0 0)` }}>{text}</div>
  );
};

export const TEXT: Record<number, (g: number) => React.ReactNode> = {
  1: (g) => (
    <>
      <Box x={X} y={1226}><T g={g} at={-6} kind="rise" size={66}>앞으로 기업에는</T></Box>
      <Box x={X} y={1308}>
        <Row>
          <T g={g} at={CUE.who1} kind="slam" size={100} weight={900} inline origin="20% 60%" style={O}>어떤 사람</T>
          <T g={g} at={CUE.who1 + 5} kind="rise" size={66} inline>이</T>
        </Row>
      </Box>
      <Box x={X} y={1432}><T g={g} at={CUE.who1 + 16} kind="wipe" size={88} weight={900}>중요해질까?</T></Box>
    </>
  ),
  2: (g) => {
    const dim = g >= CUE.many2 ? 0.5 : 1;
    return (
      <>
        <Box x={X} y={1224}><T g={g} at={cue(2, 0)} kind="rise" size={BASE} dim={dim}>지금까지 기업은</T></Box>
        <Box x={X} y={1298}><T g={g} at={cue(2, 1)} kind="wipe" size={60} dim={dim}>무언가를 만들고 판매하기 위해</T></Box>
        <Box x={X} y={1378}>
          <Row>
            <T g={g} at={CUE.many2} kind="slam" size={100} weight={900} inline origin="20% 60%" style={O}>수많은 사람</T>
            <T g={g} at={CUE.many2 + 6} kind="rise" size={BASE} inline>을</T>
          </Row>
        </Box>
        <Box x={X} y={1498}><T g={g} at={CUE.many2 + 24} kind="rise" size={66}>필요로 했다.</T></Box>
      </>
    );
  },
  3: (g) => {
    const rows: [string, string][] = [["기획", "하고,"], ["정리", "하고,"], ["전달", "하고,"], ["관리", "했다."]];
    const active = CUE.jobs3.filter((f) => g >= f).length - 1;
    return (
      <>
        {rows.map(([w, s], i) => {
          const at = CUE.jobs3[i];
          const on = i === active;
          return (
            <Box key={i} x={X} y={1226 + i * 86}>
              <Row gap={16}>
                <T g={g} at={at} kind="left" size={54} weight={700} inline dim={on ? 0.85 : 0.4} style={{ color: WHITE }}>누군가는</T>
                <Row>
                  <T g={g} at={at + 3} kind="slam" size={74} weight={900} inline origin="20% 60%" dim={on ? 1 : 0.5} style={{ color: on ? ORANGE : WHITE }}>{w}</T>
                  <T g={g} at={at + 6} kind="rise" size={74} weight={800} inline dim={on ? 1 : 0.5}>{s}</T>
                </Row>
              </Row>
            </Box>
          );
        })}
      </>
    );
  },
  4: (g) => {
    // "중간 과정" is pressed together between two bars while he says it is getting shorter
    const press = ramp(g, CUE.squeeze4, CUE.squeeze4 + 14, easeInOut);
    const full = 372, small = 196;
    const w = full - (full - small) * press;
    const bars = ramp(g, CUE.squeeze4 - 4, CUE.squeeze4 + 2);
    return (
      <>
        <Box x={X} y={1220}>
          <Row>
            <T g={g} at={cue(4, 0)} kind="rise" size={66} inline>하지만 </T>
            <T g={g} at={cue(4, 0) + 6} kind="pop" size={100} weight={900} inline origin="50% 70%" style={O}>AI</T>
            <T g={g} at={cue(4, 0) + 10} kind="rise" size={66} inline>는</T>
          </Row>
        </Box>
        <Box x={X} y={1336}>
          <Row>
            <T g={g} at={CUE.mid4} kind="rise" size={60} inline>이러한  </T>
            {g >= CUE.mid4 + 8 && (
              <div style={{ position: "relative", width: w + 28, height: 112, alignSelf: "center" }}>
                <div style={{ position: "absolute", left: 14, top: 0, width: full, transformOrigin: "0 50%", transform: `scaleX(${(w / full).toFixed(4)})` }}>
                  <T g={g} at={CUE.mid4 + 8} kind="slam" size={96} weight={900} origin="0% 60%" style={{ color: press > 0.5 ? GREY : WHITE }}>중간 과정</T>
                </div>
                <div style={{ position: "absolute", left: 0, top: 6, width: 7, height: 100, background: ORANGE, opacity: bars }} />
                <div style={{ position: "absolute", left: w + 21, top: 6, width: 7, height: 100, background: ORANGE, opacity: bars }} />
              </div>
            )}
          </Row>
        </Box>
        <Box x={X} y={1462}><T g={g} at={CUE.squeeze4} kind="wipe" size={68}>점점 줄여가고 있다.</T></Box>
      </>
    );
  },
  5: (g) => {
    const second = g >= CUE.more5;
    return (
      <>
        <Box x={X} y={1222}>
          <Row>
            <T g={g} at={cue(5, 0)} kind="slam" size={90} weight={900} inline origin="20% 60%" style={{ color: second ? WHITE : ORANGE }}>적은 인원</T>
            <T g={g} at={cue(5, 0) + 8} kind="rise" size={BASE} inline>으로도</T>
          </Row>
        </Box>
        <Box x={X} y={1322}>
          <Row>
            <T g={g} at={CUE.more5} kind="pop" size={90} weight={900} inline origin="20% 70%" style={O}>더 많은 것</T>
            <T g={g} at={CUE.more5 + 8} kind="rise" size={BASE} inline>을</T>
          </Row>
        </Box>
        <Box x={X} y={1426}><T g={g} at={CUE.more5 + 24} kind="wipe" size={58}>만들어낼 수 있는</T></Box>
        <Box x={X} y={1496}><T g={g} at={CUE.era5} kind="rise" size={66}>시대가 오고 있다.</T></Box>
      </>
    );
  },
  6: (g) => (
    <>
      <Box x={X} y={1234}><T g={g} at={cue(6, 0)} kind="rise" size={64}>그렇다고</T></Box>
      <Box x={X} y={1316}>
        <Row>
          <T g={g} at={CUE.core6} kind="wipe" size={96} weight={900} inline style={O}>비즈니스의 본질</T>
          <T g={g} at={CUE.core6 + 14} kind="rise" size={BASE} inline>까지</T>
        </Row>
      </Box>
      <Box x={X} y={1440}><T g={g} at={cue(6, 2) - 4} kind="rise" size={68}>바뀌는 것은 아니다.</T></Box>
    </>
  ),
  7: (g) => {
    const dim = g >= CUE.and7 ? 0.55 : 1;
    const R = 930;
    return (
      <>
        {/* the maker's sentence stands on his side, the seller's on hers */}
        <Box x={X} y={1224}><T g={g} at={cue(7, 0)} kind="left" size={60} dim={dim}>고객이 원하는 것을</T></Box>
        <Box x={X} y={1294}><T g={g} at={cue(7, 0) + 38} kind="slam" size={92} weight={900} origin="20% 60%" dim={dim} style={O}>만드는 것.</T></Box>
        <Box x={R} y={1410} align="right"><T g={g} at={CUE.and7} out={CUE.sell7} outDur={3} kind="rise" size={60} origin="right center" style={{ color: GREY }}>그리고</T></Box>
        <Box x={R} y={1410} align="right"><T g={g} at={CUE.sell7} kind="right" size={60} origin="right center">고객이 그것을</T></Box>
        <Box x={R} y={1480} align="right"><T g={g} at={CUE.sell7 + 24} kind="slam" size={84} weight={900} origin="80% 60%" style={O}>선택하게 만드는 것.</T></Box>
      </>
    );
  },
  8: (g) => {
    const out = CUE.value8;
    const up = ramp(g, out - 6, out, easeIn) * -36;
    return (
      <>
        <Box x={X} y={1224}><T g={g} at={cue(8, 0)} kind="rise" size={BASE} dim={g >= CUE.value8 ? 0.55 : 1}>앞으로 기업은</T></Box>
        <div style={{ transform: `translateY(${up.toFixed(1)}px)` }}>
          <Box x={X} y={1300}><T g={g} at={CUE.split8} out={out} outDur={6} kind="wipe" size={76} weight={800} style={{ color: GREY }}>일을 나누기 위해</T></Box>
          <Box x={X} y={1392}><T g={g} at={CUE.split8 + 36} out={out} outDur={6} kind="rise" size={58} weight={700} style={{ color: GREY }}>사람을 뽑는 것이 아니라,</T></Box>
        </div>
        <Box x={X} y={1296}><T g={g} at={CUE.value8} kind="slam" size={100} weight={900} origin="20% 60%" style={O}>가치를 만들기 위해</T></Box>
        <Box x={X} y={1424}><T g={g} at={CUE.hire8} kind="rise" size={74}>사람을 뽑을 것이다.</T></Box>
      </>
    );
  },
  9: (g) => (
    <>
      <Ghost g={g} at={S[9].from + 2} text="MAKER" y={1206} />
      <Box x={X} y={1352}><T g={g} at={cue(9, 0)} kind="rise" size={BASE}>고객이 원하는 것을</T></Box>
      <Box x={X} y={1426}><T g={g} at={CUE.key9} kind="slam" size={100} weight={900} origin="20% 60%" style={O}>만드는 사람.</T></Box>
    </>
  ),
  10: (g) => (
    <>
      <Ghost g={g} at={S[10].from + 2} text="SELLER" y={1206} />
      <Box x={X} y={1352}><T g={g} at={cue(10, 0)} kind="rise" size={BASE}>고객이 그것을</T></Box>
      <Box x={X} y={1426}><T g={g} at={CUE.key10} kind="slam" size={88} weight={900} origin="20% 60%" style={O}>선택하게 만드는 사람.</T></Box>
    </>
  ),
  11: (g) => {
    const C = WORDS.cx;
    const live = 1 + 0.025 * ramp(g, CUE.last11, S[11].to);
    // the words ride up with the lower edge of the closing window and end near the middle of the screen
    const p = PANEL(11, g);
    const ride = p.y + p.h - (PANEL(11, S[11].to).y + PANEL(11, S[11].to).h);
    return (
      <div style={{ position: "absolute", inset: 0, transformOrigin: `${C}px 1250px`, transform: `translateY(${ride.toFixed(1)}px) scale(${live.toFixed(4)})` }}>
        <Box x={C} y={1066} align="center"><T g={g} at={cue(11, 0)} kind="rise" size={72} origin="center">기업은</T></Box>
        <Box x={C} y={1152} align="center">
          <Row>
            <T g={g} at={CUE.two11} kind="slam" size={104} weight={900} inline origin="50% 60%" style={O}>이 두 사람</T>
            <T g={g} at={CUE.two11 + 8} kind="rise" size={66} inline>을 중심으로</T>
          </Row>
        </Box>
        <Box x={C} y={1282} align="center"><T g={g} at={CUE.last11} kind="slam" size={124} weight={900} origin="center">재편될 것이다.</T></Box>
      </div>
    );
  },
};

// ------------------------------------------------------------------ cuts ----
// How each scene arrives. Neighbouring cuts are never the same kind.
export type Cut = "push" | "tilt" | "flash" | "whip" | "dissolve" | "through" | "sweep" | "impact" | "bloom";
export const CUT_IN: Record<number, Cut> = { 2: "push", 3: "tilt", 4: "flash", 5: "whip", 6: "dissolve", 7: "through", 8: "sweep", 9: "impact", 10: "whip", 11: "bloom" };
