import React from "react";
import { SCENE_T, cue } from "../data";
import { Key, Look, Placement, Pose, track } from "../components/Stage";
import { Box, T } from "../components/Type";
import { BLACK, IVORY, ORANGE, PANEL, SAFE, easeExpo, easeIn, easeInOut, easeOut, easeSine, linear, ramp, rand } from "../theme";
import { CUE } from "./cues";

// One entry per scene: where the camera is (CAM), what happens to the picture (LOOK) and which words appear (TEXT).
// g is always the global frame. Every moment is tied to the narration through cue() / CUE.
const S = SCENE_T;
const P = (z: number, x: number, y: number): Pose => ({ z, x, y });
const L = SAFE.left;
const R = SAFE.right;
const O: React.CSSProperties = { color: ORANGE };
const SUB = 56;

// ------------------------------------------------------------------ camera ----
/** S05: the camera moves like the belt — one step every 12 frames — and is stopped in the middle of a step. */
const beltX = (g: number) => {
  const x0 = 0.3, dx = 0.058, f0 = S[5].from + 1;
  const k = Math.floor((Math.min(g, CUE.stop5) - f0) / CUE.step5);
  if (k < 0) return x0;
  const local = Math.min(g, CUE.stop5) - (f0 + k * CUE.step5);
  return x0 + dx * (k + ramp(local, 0, 5, easeOut));
};

export const CAM: Record<number, (g: number) => Pose> = {
  // impact zoom: from the lit tower, in one whip, onto the face; then a slow creep
  1: (g) => track(g, [[0, P(1.55, 0.86, 0.27)], [CUE.impact1 - 1, P(1.72, 0.86, 0.27), linear], [CUE.impact1 + 6, P(1.34, 0.47, 0.53), easeExpo], [S[1].to, P(1.5, 0.47, 0.53), linear]]),
  // from the back of his head up to the faces, face to face, then back out — and it freezes
  2: (g) => {
    const a = S[2].from, f = CUE.freeze2, d = (f - 14 - (a + 12)) / 4;
    const keys: Key[] = [[a, P(1.5, 0.52, 0.64)], [a + 12, P(1.56, 0.52, 0.6), linear]];
    [0.294, 0.44, 0.58, 0.706].forEach((x, i) => keys.push([Math.round(a + 12 + d * (i + 1)), P(1.7, x, 0.2), i ? easeInOut : easeInOut]));
    keys.push([f - 1, P(1.15, 0.5, 0.42), easeExpo]);
    return track(g, keys);
  },
  // slow push in
  3: (g) => track(g, [[S[3].from, P(1.0, 0.5, 0.5)], [S[3].to, P(1.28, 0.54, 0.4), easeSine]]),
  // whips between the binders, the scales and the checklist, then everything at once — and stop
  4: (g) => {
    const [h1, h2, h3] = CUE.hits4;
    return track(g, [
      [S[4].from, P(1.3, 0.42, 0.56)], [h1 - 6, P(1.34, 0.42, 0.56), linear],
      [h1, P(1.9, 0.27, 0.27), easeExpo], [h2 - 6, P(2.0, 0.3, 0.3), linear],
      [h2, P(2.0, 0.74, 0.17), easeExpo], [h3 - 6, P(2.08, 0.72, 0.19), linear],
      [h3, P(1.75, 0.76, 0.55), easeExpo], [CUE.ask4 - 5, P(1.8, 0.74, 0.7), linear],
      [CUE.freeze4, P(1.0, 0.5, 0.5), easeExpo],
    ]);
  },
  // stepped pan along the belt, a dead stop, then the pull-out that shows who is watching
  5: (g) => {
    if (g < CUE.stop5 + 22) return P(1.7, beltX(g), 0.5);
    const t = ramp(g, CUE.stop5 + 22, S[5].to - 4, easeSine);
    const x = beltX(CUE.stop5);
    return P(1.7 - 0.7 * t, x + (0.5 - x) * t, 0.5);
  },
  // slow zoom on the tired man
  6: (g) => track(g, [[S[6].from, P(1.06, 0.58, 0.48)], [S[6].to, P(1.42, 0.6, 0.46), linear]]),
  // crash zoom into the gears, a creep while they turn, then — after the jam — down to him
  7: (g) => track(g, [
    [S[7].from, P(1.0, 0.5, 0.5)], [S[7].from + 9, P(1.72, 0.5, 0.43), easeExpo], [CUE.glitch7, P(1.86, 0.5, 0.43), linear],
    [CUE.leader7 - 4, P(1.86, 0.5, 0.43)], [CUE.leader7 + 14, P(1.5, 0.5, 0.82), easeInOut], [S[7].to, P(1.72, 0.5, 0.8), linear],
  ]),
  // slow pull-out from the signpost to the whole crossroads
  8: (g) => track(g, [[S[8].from, P(1.5, 0.5, 0.28)], [CUE.ask8 + 34, P(1.0, 0.5, 0.5), easeSine]]),
};

// ------------------------------------------------------------------ picture ----
/** a soft light at a point of the picture (window px) */
const glow = (p: Placement, x: number, y: number, r: number, color: string, a: number) => {
  const [cx, cy] = p.P(x, y);
  const rr = r * p.wi;
  return <div style={{ position: "absolute", left: cx - rr, top: cy - rr, width: rr * 2, height: rr * 2, borderRadius: "50%", mixBlendMode: "screen", opacity: a,
    background: `radial-gradient(circle, ${color} 0%, ${color}66 35%, transparent 70%)` }} />;
};
const weave = (g: number): [number, number] => [(rand(Math.floor(g / 2) * 1.7) - 0.5) * 1.8, (rand(Math.floor(g / 2) * 2.3 + 5) - 0.5) * 1.8];
const add = (a: [number, number], b: [number, number]): [number, number] => [a[0] + b[0], a[1] + b[1]];

export const LOOK: Record<number, (g: number) => Look> = {
  1: (g) => {
    const land = CUE.impact1 + 6;
    const whip = g < land ? 1 - Math.abs(ramp(g, CUE.impact1 - 1, land) * 2 - 1) : 0;
    const hit = g >= land ? 1 - ramp(g, land, land + 9, easeOut) : 0;
    const beat = 1 - ramp(g, cue(1, 1), cue(1, 1) + 10, easeOut);          // a second, smaller push on the question
    return { blur: whip * 22, boost: 1 + 0.07 * hit + (g >= cue(1, 1) ? 0.035 * beat : 0), pivot: [0.5, 0.45],
      shake: add(weave(g), [hit * (rand(g) - 0.5) * 26, hit * (rand(g + 3) - 0.5) * 26]),
      filter: `contrast(${1.06 + 0.3 * hit}) brightness(${1 + 0.25 * hit})`,
      overlay: (p) => glow(p, 0.85, 0.3, 0.3, ORANGE, 0.25 + 0.2 * Math.sin(g / 5)) };
  },
  2: (g) => {
    const frozen = g >= CUE.freeze2;
    return { plate: "plates/scene_02_bg.jpg", patch: { cx: 0.53, cy: 0.6, rx: 0.3, ry: 0.4, cutout: "plates/scene_02_fg.png", k: 0.02, kx: 0.07 }, shake: frozen ? [0, 0] : weave(g),
      filter: frozen ? "contrast(1.28) brightness(0.94)" : undefined, boost: frozen ? 1.035 : 1, pivot: [0.5, 0.3] };
  },
  3: (g) => {
    const t = ramp(g, S[3].from, S[3].to);
    const ask = g >= cue(3, 2) ? 0.5 + 0.5 * Math.sin((g - cue(3, 2)) / 3.2) : 0;
    return { shake: weave(g), filter: `contrast(${1 + 0.14 * t})`,
      overlay: (p) => (
        <>
          {glow(p, 0.8, 0.25, 0.3, IVORY, 0.12 + 0.2 * t + 0.25 * ask)}
          <div style={{ position: "absolute", inset: 0, background: `radial-gradient(ellipse 66% 52% at 52% 38%, transparent ${70 - 40 * t}%, rgba(16,16,16,${0.3 + 0.62 * t}) 100%)` }} />
        </>
      ) };
  },
  4: (g) => {
    const marks = [...CUE.hits4, CUE.ask4];
    let blur = 0, hit = 0;
    for (const h of CUE.hits4) { blur = Math.max(blur, 1 - Math.abs(ramp(g, h - 6, h) * 2 - 1)); if (g >= h) hit = Math.max(hit, 1 - ramp(g, h, h + 7, easeOut)); }
    blur = Math.max(blur, 1 - Math.abs(ramp(g, CUE.ask4 - 5, CUE.freeze4) * 2 - 1));
    const n = marks.filter((h) => g >= h).length;
    const frozen = g >= CUE.freeze4;
    return { blur: frozen ? 0 : blur * 20, boost: 1 + 0.05 * hit, shake: frozen ? [0, 0] : add(weave(g), [hit * (rand(g) - 0.5) * 16, hit * (rand(g + 7) - 0.5) * 16]),
      filter: `brightness(${[0.95, 0.74, 0.6, 0.48, 0.4][n]}) contrast(${frozen ? 1.2 : 1.05})` };
  },
  5: (g) => {
    const stopped = g >= CUE.stop5;
    const k = g - CUE.stop5;
    const jolt: [number, number] = stopped && k < 5 ? [[-14, 9, -5, 2, 0][k], 0] : [0, 0];
    const off = ramp(g, CUE.stop5, CUE.stop5 + 10);
    const tick = (g - S[5].from - 1) % CUE.step5;
    return { shake: stopped ? jolt : add(weave(g), [0, tick < 2 ? 3 : 0]),
      filter: `saturate(${1 - 0.55 * off}) brightness(${1 - 0.2 * off}) contrast(${1.05 + 0.1 * off})`,
      overlay: (p) => glow(p, 0.85, 0.2, 0.2, ORANGE, stopped ? 0.4 * (1 - off) : tick < 5 ? 0.55 : 0.12) };
  },
  6: (g) => {
    const t = ramp(g, S[6].from + 6, S[6].to - 12, easeSine);
    return { shake: weave(g), filter: `saturate(${1 - 0.8 * t}) brightness(${1 - 0.34 * t})`,
      overlay: (p) => <div style={{ position: "absolute", inset: 0, background: `radial-gradient(ellipse 70% 60% at 60% 45%, transparent 30%, rgba(16,16,16,${0.75 * t}) 100%)` }} /> };
  },
  7: (g) => {
    const a = S[7].from;
    const jam = CUE.glitch7;
    // the gears turn in ratchet steps, slower and slower, and jam
    const turn = Math.floor(ramp(g, a + 8, jam, easeOut) * 14) / 14 * 4.6;
    const back = ramp(g, CUE.leader7 - 4, CUE.leader7 + 14, easeInOut);
    const recoil = g >= jam && g < jam + 6 ? [-0.7, 0.45, -0.25, 0.12, -0.05, 0][g - jam] : 0;
    const crash = 1 - ramp(g, a, a + 9, easeOut);
    const on = g >= jam ? ramp(g, jam, jam + 6) : 0;
    const pulse = g >= jam ? 0.6 + 0.4 * Math.sin((g - jam) / 2.6) : 0;
    const solve = g >= CUE.solve7 ? 1 - ramp(g, CUE.solve7, CUE.solve7 + 10, easeOut) : 0;
    const glitching = g >= jam && g < jam + 9 && (g - jam) % 3 !== 2;
    return { rot: (g < jam ? turn : 4.6 + recoil) * (1 - back), pivot: [0.5, 0.45], blur: crash * 16, boost: 1 + 0.045 * solve,
      shake: g >= jam && g < jam + 9 ? [(rand(g) - 0.5) * 30, (rand(g + 1) - 0.5) * 12] : weave(g), glitch: glitching ? g : 0,
      bgFilter: `saturate(${1 - 0.85 * on * (1 - back * 0.6)}) brightness(${1 - 0.28 * on})`,
      patch: { cx: 0.5, cy: 0.45, rx: 0.24, ry: 0.18, filter: `saturate(${1 + 0.4 * on}) brightness(${1 + 0.1 * on * pulse})` },
      overlay: (p) => glow(p, 0.5, 0.45, 0.46, ORANGE, on * (0.16 + 0.22 * pulse) * (1 - 0.5 * back)) };
  },
  8: (g) => {
    const hold = ramp(g, S[8].voiceEnd, S[8].to, easeSine);
    return { shake: weave(g), filter: `contrast(${1.12 + 0.1 * hold}) brightness(${1 - 0.3 * hold}) saturate(${1.1 - 0.25 * hold})` };
  },
};

// ------------------------------------------------------------------ words ----
/** a dark wash behind a block of words (window px, y in frame px) */
const Scrim: React.FC<{ a: number; from: "top" | "bottom"; size?: number }> = ({ a, from, size = 720 }) => (
  <div style={{ position: "absolute", left: 0, width: PANEL.w, height: size, ...(from === "bottom" ? { top: PANEL.y + PANEL.h - size } : { top: PANEL.y }),
    background: `linear-gradient(${from === "bottom" ? "to top" : "to bottom"}, rgba(16,16,16,0.86) 0%, rgba(16,16,16,0.6) 45%, transparent 100%)`, opacity: a }} />
);
/** orange check mark that is drawn in 6 frames; `doubt` (0–1) drains its colour */
const Check: React.FC<{ g: number; at: number; size: number; doubt?: number }> = ({ g, at, size, doubt = 0 }) => {
  if (g < at) return <div style={{ width: size, height: size }} />;
  const t = ramp(g, at + 2, at + 8, easeOut);
  const c = doubt > 0.5 ? "#8A8780" : ORANGE;
  return (
    <svg width={size} height={size} viewBox="0 0 100 100" style={{ overflow: "visible", transform: `scale(${1 + 0.5 * (1 - ramp(g, at, at + 5, easeExpo))})`, opacity: ramp(g, at, at + 2) }}>
      <rect x={10} y={16} width={74} height={74} fill={BLACK} stroke={IVORY} strokeWidth={6} />
      <path d="M24 52 L44 74 L98 6" fill="none" stroke={c} strokeWidth={15} strokeLinecap="square" pathLength={100} strokeDasharray={100} strokeDashoffset={100 * (1 - t)} />
    </svg>
  );
};
const Row: React.FC<{ children: React.ReactNode; gap?: number; base?: boolean }> = ({ children, gap = 0, base }) => (
  <div style={{ display: "flex", alignItems: base ? "baseline" : "center", gap }}>{children}</div>
);

export const TEXT: Record<number, (g: number) => React.ReactNode> = {
  1: (g) => {
    const at = CUE.impact1, out = S[1].to;
    const line = ramp(g, at + 8, at + 17, easeExpo);
    return (
      <>
        <Scrim a={ramp(g, at, at + 6)} from="bottom" size={620} />
        <Box x={L} y={1272}>
          <T g={g} at={at} kind="slam" size={164} weight={900} origin="30% 50%">조직의 문제</T>
          {g >= at + 8 && <div style={{ width: 742 * line, height: 13, background: ORANGE, marginTop: 6 }} />}
        </Box>
        <Box x={L} y={1496}><T g={g} at={cue(1, 1)} kind="wipe" size={SUB} weight={700} out={out} outDur={1}>끝까지 파고들어 본 적 있는가?</T></Box>
      </>
    );
  },
  2: (g) => (
    <>
      <Scrim a={ramp(g, cue(2, 0), cue(2, 0) + 8)} from="bottom" />
      <Box x={L} y={1206}><T g={g} at={cue(2, 0)} kind="rise" size={SUB} weight={700}>가장 밑바닥에는</T></Box>
      <Box x={L} y={1278}><T g={g} at={cue(2, 1)} kind="left" size={136} weight={900}>결국,</T></Box>
      <Box x={L} y={1420}>
        <Row base gap={14}>
          <T g={g} at={cue(2, 2)} kind="slam" size={132} weight={900} inline origin="20% 50%" style={O}>사람의 문제</T>
          <T g={g} at={cue(2, 2) + 16} kind="rise" size={SUB} weight={700} inline>가 있다.</T>
        </Row>
      </Box>
    </>
  ),
  3: (g) => {
    const q = cue(3, 2), out = S[3].to - 4;
    const pulse = g >= q + 24 ? 1.18 + 0.2 * Math.sin((g - q - 24) / 3.4) : 1 + 0.18 * ramp(g, q + 14, q + 24, easeOut);
    return (
      <>
        <Scrim a={ramp(g, cue(3, 0), cue(3, 0) + 8) * (1 - ramp(g, out - 4, out))} from="bottom" />
        <Box x={L} y={1212}>
          <Row>
            <T g={g} at={cue(3, 0)} out={out} kind="rise" size={SUB} weight={700} inline>그런데 </T>
            <T g={g} at={cue(3, 1)} out={out} kind="rise" size={SUB} weight={700} inline>사람의 문제를</T>
          </Row>
        </Box>
        <Box x={L} y={1288}><T g={g} at={q} out={out} kind="left" size={132} weight={900} style={O}>사람이</T></Box>
        <Box x={L} y={1432}>
          <Row base>
            <T g={g} at={q + 12} out={out} kind="rise" size={104} weight={900} inline>해결할 수 있을까</T>
            <T g={g} at={q + 14} out={out} kind="cut" size={104} weight={900} inline origin="30% 80%" style={{ transform: `scale(${pulse.toFixed(3)})`, marginLeft: 6 }}>?</T>
          </Row>
        </Box>
      </>
    );
  },
  4: (g) => {
    const rows: [string, string][] = [["제도", "를 만들고,"], ["원칙", "을 세우고,"], ["기준", "을 정하면,"]];
    const ask = CUE.ask4;
    // during the freeze the check marks lose their colour, one by one
    const doubt = (i: number) => ramp(g, CUE.freeze4 + 10 + i * 8, CUE.freeze4 + 11 + i * 8);
    const pulse = g >= CUE.freeze4 + 8 ? 1.15 + 0.2 * Math.sin((g - CUE.freeze4 - 8) / 3.2) : 1;
    return (
      <>
        {rows.map(([w, s], i) => {
          const at = CUE.hits4[i] - 2;
          return (
            <Box key={i} x={L} y={440 + i * 236}>
              <Row gap={26}>
                <Check g={g} at={at + 2} size={150} doubt={doubt(i)} />
                <Row base gap={12}>
                  <T g={g} at={at} kind="slam" size={196} weight={900} inline origin="0% 50%">{w}</T>
                  <T g={g} at={at + 12} kind="rise" size={60} weight={700} inline>{s}</T>
                </Row>
              </Row>
            </Box>
          );
        })}
        <Box x={L} y={1236}>
          <Row base>
            <T g={g} at={ask} kind="slam" size={168} weight={900} inline origin="10% 50%">해결될까</T>
            <T g={g} at={ask} kind="slam" size={168} weight={900} inline origin="50% 80%" style={{ ...O, marginLeft: 16, ...(g >= CUE.freeze4 + 8 ? { transform: `scale(${pulse.toFixed(3)})` } : {}) }}>?</T>
          </Row>
        </Box>
      </>
    );
  },
  5: (g) => {
    const out = S[5].to - 1;
    const at = CUE.stop5 + 3;
    return (
      <>
        <Scrim a={ramp(g, cue(5, 0), cue(5, 0) + 8) * (1 - ramp(g, out - 6, out))} from="top" size={640} />
        <Box x={L} y={382}><T g={g} at={cue(5, 0)} out={out} outDur={6} kind="wipe" size={52} weight={700} style={{ opacity: g >= at ? 0.7 : 1 }}>제도는 행동을 통제할 수 있지만,</T></Box>
        <Box x={L} y={452}>
          <Row base>
            <T g={g} at={at} out={out} outDur={6} kind="slam" size={144} weight={900} inline origin="20% 50%" style={O}>마음</T>
            <T g={g} at={at + 5} out={out} outDur={6} kind="rise" size={144} weight={900} inline>까지</T>
          </Row>
        </Box>
        <Box x={L} y={612}><T g={g} at={at + 17} out={out} outDur={6} kind="rise" size={82} weight={800}>통제할 수는 없다.</T></Box>
      </>
    );
  },
  6: (g) => {
    const out1 = cue(6, 2) - 3, out2 = S[6].voiceEnd + 10;
    const scrim = Math.max(ramp(g, cue(6, 0), cue(6, 0) + 8) * (1 - ramp(g, out1 - 5, out1)), ramp(g, cue(6, 2), cue(6, 2) + 6) * (1 - ramp(g, out2 - 8, out2)));
    return (
      <>
        <Scrim a={scrim} from="bottom" size={640} />
        <Box x={L} y={1262}>
          <Row base>
            <T g={g} at={cue(6, 0)} out={out1} kind="left" size={128} weight={900} inline style={O}>설득</T>
            <T g={g} at={cue(6, 0)} out={out1} kind="left" size={128} weight={900} inline>한다고?</T>
          </Row>
        </Box>
        <Box x={L} y={1416}><T g={g} at={cue(6, 1)} out={out1} kind="rise" size={SUB} weight={700}>바뀌는 것도 아니고,</T></Box>
        <Box x={R} y={1262} align="right">
          <Row base>
            <T g={g} at={cue(6, 2)} out={out2} outDur={8} kind="right" size={128} weight={900} inline style={O}>강요</T>
            <T g={g} at={cue(6, 2)} out={out2} outDur={8} kind="right" size={128} weight={900} inline>한다고?</T>
          </Row>
        </Box>
        <Box x={R} y={1416} align="right"><T g={g} at={cue(6, 3)} out={out2} outDur={8} kind="rise" size={SUB} weight={700}>달라지는 것도 아니다.</T></Box>
      </>
    );
  },
  7: (g) => {
    const jam = CUE.glitch7, out1 = jam + 8, at2 = CUE.leader7, out2 = S[7].to - 8;
    const tear = g >= jam && g < out1 ? (rand(g * 1.9) - 0.5) * 60 : 0;
    return (
      <>
        <Scrim a={ramp(g, cue(7, 0), cue(7, 0) + 8) * (1 - ramp(g, out2 - 4, out2))} from="bottom" size={560} />
        <Scrim a={ramp(g, cue(7, 1), cue(7, 1) + 6) * (1 - ramp(g, out1 - 3, out1))} from="top" size={480} />
        <div style={{ transform: `translateX(${tear.toFixed(1)}px)` }}>
          <Box x={L} y={392}>
            <Row base>
              <T g={g} at={cue(7, 1)} out={out1} outDur={2} kind="slam" size={118} weight={900} inline origin="0% 50%">시스템의 </T>
              <T g={g} at={cue(7, 1) + 4} out={out1} outDur={2} kind="slam" size={118} weight={900} inline origin="50% 50%" style={O}>한계</T>
            </Row>
          </Box>
          <Box x={L} y={1404}><T g={g} at={cue(7, 0)} out={out1} outDur={2} kind="rise" size={SUB} weight={700}>사람의 문제는</T></Box>
          <Box x={L} y={1476}><T g={g} at={cue(7, 1)} out={out1} outDur={2} kind="wipe" size={SUB} weight={700}>시스템만으로 해결할 수 없다.</T></Box>
        </div>
        <Box x={L} y={1236}>
          <Row base>
            <T g={g} at={at2 + 8} out={out2} kind="left" size={128} weight={900} inline>리더의 </T>
            <T g={g} at={at2 + 12} out={out2} kind="slam" size={128} weight={900} inline origin="50% 50%" style={O}>책임</T>
          </Row>
        </Box>
        <Box x={L} y={1404}>
          <Row>
            <T g={g} at={at2} out={out2} kind="rise" size={SUB} weight={700} inline>그런데 리더는 </T>
            <T g={g} at={cue(7, 3)} out={out2} kind="rise" size={SUB} weight={700} inline>결국</T>
          </Row>
        </Box>
        <Box x={L} y={1476}><T g={g} at={CUE.solve7} out={out2} kind="wipe" size={SUB} weight={700}>이 문제를 해결해야 한다.</T></Box>
      </>
    );
  },
  8: (g) => {
    const live = 1 + 0.03 * ramp(g, CUE.ask8, S[8].to);
    return (
      <>
        <Scrim a={ramp(g, CUE.word8 - 6, CUE.word8 + 10)} from="bottom" size={760} />
        <div style={{ position: "absolute", inset: 0, transformOrigin: "540px 1300px", transform: `scale(${live.toFixed(4)})` }}>
          <Box x={540} y={1176} align="center"><T g={g} at={CUE.word8} kind="fade" size={92} weight={800} origin="center">도대체</T></Box>
          <Box x={540} y={1296} align="center">
            <Row base>
              <T g={g} at={CUE.ask8} kind="fade" size={104} weight={900} inline>어떻게 해야 할까</T>
              <T g={g} at={CUE.ask8 + 8} kind="fade" size={104} weight={900} inline style={O}>?</T>
            </Row>
          </Box>
        </div>
      </>
    );
  },
};

// ------------------------------------------------------------------ cuts ----
// How each scene arrives. No two neighbouring cuts are the same.
export type Cut = "flash" | "burn" | "whip" | "slip" | "dissolve" | "impact" | "black";
export const CUT_IN: Record<number, Cut> = { 2: "flash", 3: "burn", 4: "whip", 5: "slip", 6: "dissolve", 7: "impact", 8: "black" };
export const easings = { easeIn, easeOut, easeInOut };
