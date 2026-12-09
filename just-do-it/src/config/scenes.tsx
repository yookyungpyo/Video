// ── Scene table ────────────────────────────────────────────────────────────────────────────────────────────────
// One entry per scene: where the picture sits, the camera, what moves inside the picture, and the typography.
// Times come from src/data/timing.json:  c("name") = the frame of that cue;  the wording comes from its `lines`
// (line(n, i)) — the approved text is not retyped here.
//   box      the band of the screen the picture lives in (full width). Text may float over its empty backdrop.
//   src      another file than the scene's picture (a plate from scripts/make_layers.py)
//   cam      camera inside the picture (zoom, centre x, centre y in 0–1 of the picture)
//   below    colour of the page under the picture (above it the page has the colour of the picture's top edge)
//   dy       the picture moves up / down as a whole (px)
//   under    inside the picture: cut-out objects (Sprite), parts of the picture (Layer), light (Glow). p.P(x, y) = a point of the picture
//   front    typography and graphics, screen coordinates (safe area: y 356–1590, x 64–930)
import React from "react";
import { Box, Glow, Layer, P, Placement, Pose, Sprite, track } from "../components/Stage";
import { Hae, Tx } from "../components/Type";
import { IMAGES, LAYERS, SCENE_T, cue, line } from "../data";
import { BLACK, GRAY, KR, W, YELLOW, easeBack, easeExpo, easeInOut, easeOut, hit, linear, mix, ramp, spring, wobble } from "../theme";

export type SceneCfg = {
  box: Box;
  src?: string;
  cam: (g: number) => Pose;
  below?: string;
  dy?: (g: number) => number;
  under?: (g: number, p: Placement) => React.ReactNode;
  front: (g: number) => React.ReactNode;
};

const S = SCENE_T;
const C = (n: number) => (name: string) => cue(n, name);
const [c1, c2, c3, c4, c5, c6, c7, c8] = [1, 2, 3, 4, 5, 6, 7, 8].map(C);
const pct = (v: number) => `${(v * 100).toFixed(2)}%`;

export const CFG: Record<number, SceneCfg> = {
  // 01 — the alarm shakes and rings; a fast push in; "해." lands, the alarm is off
  1: {
    box: { y: 830, h: 680 },
    src: LAYERS["1"].plate,
    cam: (g) => track(g, [[0, P(1.0, 0.57, 0.5)], [10, P(1.05, 0.585, 0.5), easeExpo], [c1("hae"), P(1.06, 0.585, 0.5), linear], [S[1].to, P(1.08, 0.585, 0.5), linear]]),
    under: (g, p) => {
      const ringing = g < c1("hae"), off = ramp(g, c1("hae"), c1("hae") + 5);
      return (
        <>
          <Sprite p={p} cut={LAYERS["1"].clock} dx={ringing ? 0.0035 * Math.sin(g * 2.7) : 0} dy={ringing ? 0.003 * Math.cos(g * 3.3) : 0.012 * wobble(g, c1("hae"))} rot={ringing ? 1.6 * Math.sin(g * 3.1) : 0} />
          {LAYERS["1"].marks.map((m, i) => <Sprite key={i} p={p} cut={m} origin={[0.1, 0.95]} scale={(0.8 + 0.35 * Math.abs(Math.sin((g + i * 3) * Math.PI / 8))) * (1 - off)} alpha={1 - off} />)}
        </>
      );
    },
    front: (g) => (
      <>
        <Tx g={g} at={-5} kind="rise" x={64} y={384} size={156}>{line(1, 0)}</Tx>
        <Hae g={g} at={c1("hae")} x={700} y={716} size={390}>{line(1, 1)}</Hae>
      </>
    ),
  },
  // 02 — at the desk: the lamp and the screen give light; the text sits on the desk
  2: {
    box: { y: 356, h: 660 },
    below: "#E6E0DF",
    cam: (g) => track(g, [[S[2].from, P(1.0, 0.5, 0.5)], [S[2].to, P(1.07, 0.54, 0.5), linear]]),
    under: (g, p) => {
      const fl = 0.5 + 0.5 * Math.sin(g * 0.9) * Math.sin(g * 0.37);
      return (
        <>
          <Glow x={p.P(0.745, 0.36)[0]} y={p.P(0.745, 0.36)[1]} r={p.wi * 0.2} color="#F6FFC4" alpha={0.42 + 0.1 * Math.sin(g * 0.22) + 0.3 * hit(g, c2("hae"), 10)} />
          <Glow x={p.P(0.5, 0.62)[0]} y={p.P(0.5, 0.62)[1]} r={p.wi * 0.19} color={YELLOW} blend="soft-light" alpha={0.5 + 0.25 * fl} />
        </>
      );
    },
    front: (g) => (
      <>
        <Tx g={g} at={c2("l1")} kind="rise" x={64} y={1040} size={150}>{line(2, 0)}</Tx>
        <Hae g={g} at={c2("hae")} x={700} y={1392} size={360}>{line(2, 1)}</Hae>
      </>
    ),
  },
  // 03 — push-ups: the picture goes down and up with every rep, the sweat marks pop at the top of each one
  3: {
    box: { y: 940, h: 600 },
    src: LAYERS["3"].plate,
    below: "#DED6D5",
    cam: () => P(1.0, 0.5, 0.5),
    dy: (g) => 13 * (1 - Math.cos(((g - S[3].from) / 32) * 2 * Math.PI)) / 2,
    under: (g, p) => {
      const k = g - S[3].from, rep = Math.floor((k + 16) / 32) * 32 - 16 + S[3].from;      // the last time the body was at the top
      return <>{LAYERS["3"].marks.map((m, i) => <Sprite key={i} p={p} cut={m} origin={[0.9, 0.9]} scale={k < 16 ? 1 : spring(g, rep + i * 2, 0.4)} />)}</>;
    },
    front: (g) => (
      <>
        <Tx g={g} at={c3("l1")} kind="rise" x={64} y={380} size={124}>{line(3, 0)}</Tx>
        <Hae g={g} at={c3("hae")} x={730} y={790} size={330} rot={5}>{line(3, 1)}</Hae>
      </>
    ),
  },
  // 04 — writing alone: nothing around moves, the pencil does; a slow approach. "아무도" is the big word.
  4: {
    box: { y: 356, h: 660 },
    src: LAYERS["4"].plate,
    below: "#E9E1DF",
    cam: (g) => track(g, [[S[4].from, P(1.0, 0.5, 0.5)], [S[4].to, P(1.1, 0.48, 0.55), linear]]),
    under: (g, p) => <Sprite p={p} cut={LAYERS["4"].pencil} origin={[0.96, 0.98]} rot={2.4 * Math.sin(g * 0.85) * (0.6 + 0.4 * Math.sin(g * 0.21))} />,
    front: (g) => (
      <>
        <Tx g={g} at={c4("l1")} kind="slam" x={64} y={1046} size={200}>{line(4, 0)}</Tx>
        <Tx g={g} at={c4("l2")} kind="rise" x={64} y={1356} size={98} weight={800}>{line(4, 1)}</Tx>
        <Hae g={g} at={c4("hae")} x={776} y={1166} size={290}>{line(4, 2)}</Hae>
      </>
    ),
  },
  // 05 — walking on: the after-images appear one after the other and fade again, the walker stays sharp; the camera goes with him
  5: {
    box: { y: 900, h: 600 },
    src: LAYERS["5"].plate,
    below: "#E6FA2E",
    cam: (g) => track(g, [[S[5].from, P(1.15, 0.47, 0.5)], [c5("l2"), P(1.15, 0.535, 0.5), easeOut], [c5("hae"), P(1.15, 0.55, 0.5), linear], [S[5].to, P(1.15, 0.62, 0.5), easeOut]]),
    under: (g, p) => {
      const c = mix(-0.14, 0.5, ramp(g, S[5].from + 2, c5("hae") - 6, easeInOut));           // where the trail is, in 0–1 of the picture
      const win = `linear-gradient(to right, transparent ${pct(c - 0.2)}, #000 ${pct(c - 0.08)}, #000 ${pct(c + 0.07)}, transparent ${pct(c + 0.17)})`;
      return (
        <>
          <Layer p={p} mask={win} alpha={1 - 0.55 * ramp(g, c5("hae"), c5("hae") + 20)} />
          <Layer p={p} mask={`linear-gradient(to right, transparent ${pct(0.5)}, #000 ${pct(0.585)})`} />
        </>
      );
    },
    front: (g) => (
      <>
        <Tx g={g} at={c5("l1")} kind="rise" x={64} y={380} size={90} weight={800}>{line(5, 0)}</Tx>
        <Tx g={g} at={c5("l2")} kind="rise" dur={14} x={64} y={492} size={110}>{line(5, 1)}</Tx>
        <Hae g={g} at={c5("hae")} x={300} y={790} size={320} rot={-6}>{line(5, 2)}</Hae>
      </>
    ),
  },
  // 06 — the stairs: with each sentence the camera climbs one step and the next step lights up
  6: {
    box: { y: 596, h: 640 },
    below: "#C4DC0B",
    cam: (g) => track(g, [[S[6].from, P(1.25, 0.36, 0.62)], [c6("step1"), P(1.25, 0.37, 0.61), linear], [c6("step1") + 12, P(1.25, 0.47, 0.5), easeBack], [c6("step2"), P(1.25, 0.48, 0.49), linear], [c6("step2") + 12, P(1.25, 0.535, 0.39), easeBack], [S[6].to, P(1.25, 0.545, 0.38), linear]]),
    dy: (g) => 10 * (wobble(g, c6("step1") + 8, 1.2) + wobble(g, c6("step2") + 8, 1.2)),
    under: (g, p) => (
      <>
        {([[0.445, 0.7, "step1", 0], [0.59, 0.58, "step1", 6], [0.74, 0.42, "step2", 0], [0.9, 0.21, "step2", 6]] as [number, number, string, number][]).map(([x, y, k, d], i) => (
          <Glow key={i} x={p.P(x, y)[0]} y={p.P(x, y)[1]} r={p.wi * 0.085} squash={0.42} color="#FFFFFF" alpha={0.95 * hit(g, c6(k) + d, 16) + 0.25 * ramp(g, c6(k) + d, c6(k) + d + 4)} />
        ))}
      </>
    ),
    front: (g) => (
      <>
        <Tx g={g} at={c6("l1")} kind="rise" x={64} y={372} size={92}>{line(6, 0)}</Tx>
        <Tx g={g} at={c6("l2")} kind="rise" x={64} y={1290} size={88}>{line(6, 1)}</Tx>
      </>
    ),
  },
  // 07 — "그냥 해." in the largest type; a good day and a bad day, the same size; then, slowly closer: "그래도 그냥 해."
  7: {
    box: { y: 744, h: 560 },
    cam: (g) => track(g, [[S[7].from, P(1.0, 0.5, 0.5)], [c7("still"), P(1.03, 0.5, 0.5), linear], [S[7].to, P(1.13, 0.53, 0.42), easeInOut]]),
    front: (g) => {
      const chip = (i: number, at: number, y: number, bg: string, fg: string, kind: "left" | "right") => {
        const t = ramp(g, at, at + 10, easeExpo);
        return g < at ? null : (
          <div style={{ position: "absolute", left: 64 + (kind === "left" ? -1 : 1) * (1 - t) * 700, top: y, width: 866, height: 112, borderRadius: 26, background: bg, opacity: ramp(g, at, at + 3), display: "flex", alignItems: "center", paddingLeft: 40, boxSizing: "border-box",
            fontFamily: KR, fontWeight: 900, fontSize: 68, letterSpacing: "-0.03em", color: fg, whiteSpace: "pre", transform: `scale(${(1 + 0.04 * wobble(g, at + 8)).toFixed(4)})` }}>{line(7, i)}</div>
        );
      };
      return (
        <>
          <Tx g={g} at={c7("still")} kind="rise" x={64} y={372} size={100}>{"그래도"}</Tx>
          <Tx g={g} at={c7("l1")} kind="slam" x={64} y={486} size={210} scale={1 + 0.05 * wobble(g, c7("still") + 6)}>{line(7, 0)}</Tx>
          <Hae g={g} at={c7("hae")} out={c7("hae2")} x={690} y={590} size={330}>{line(7, 1)}</Hae>
          <Hae g={g} at={c7("hae2")} x={690} y={590} size={330}>{line(7, 5)}</Hae>
          {chip(2, c7("good"), 1330, YELLOW, BLACK, "left")}
          {chip(3, c7("bad"), 1462, BLACK, "#D8D8D8", "right")}
        </>
      );
    },
  },
  // 08 — the pull-out: city and sun come into view, the sun rises; the words stack up on a rising field of yellow
  8: {
    box: { y: 356, h: 640 },
    src: LAYERS["8"].plate,
    cam: (g) => track(g, [[S[8].from, P(1.3, 0.44, 0.45)], [S[8].to - 20, P(1.0, 0.5, 0.5), easeOut]]),
    under: (g, p) => {
      const up = ramp(g, S[8].from, S[8].to - 40, easeOut), [sx, sy] = p.P(0.8, 0.62);
      return (
        <>
          <Glow x={sx} y={sy} r={p.wi * (0.2 + 0.12 * up)} color="#FFF9B8" alpha={0.25 + 0.4 * up} />
          <div style={{ position: "absolute", left: 0, top: 0, width: p.w, height: p.P(0, 0.669)[1], overflow: "hidden" }}>
            <Sprite p={p} cut={LAYERS["8"].sun} dy={0.1 * (1 - up)} />
          </div>
        </>
      );
    },
    front: (g) => {
      const t0 = c8("then"), rise = ramp(g, t0 - 10, t0 + 14, easeOut), top = mix(1940, 1006, rise);
      const words: [number, string, number, number, number][] = [[3, "w1", 64, 1112, 112], [4, "w2", 146, 1236, 134], [5, "w3", 228, 1376, 170]];
      return (
        <>
          <Tx g={g} at={c8("l1")} kind="slam" x={64} y={1046} size={190}>{line(8, 0)}</Tx>
          <Hae g={g} at={c8("hae")} out={t0 + 6} x={590} y={1180} size={300}>{line(8, 1)}</Hae>
          {rise > 0 && (
            <svg width={W} height={1920} style={{ position: "absolute", left: 0, top: 0 }}>
              <path d={`M 0 ${top + 46} Q ${W * 0.3} ${top - 34} ${W * 0.62} ${top + 8} T ${W} ${top - 20} V 1920 H 0 Z`} fill={YELLOW} />
            </svg>
          )}
          <Tx g={g} at={t0} kind="rise" x={66} y={1040} size={60} weight={800}>{line(8, 2)}</Tx>
          {words.map(([i, k, x, y, size], j) => <Tx key={k} g={g} at={c8(k)} kind="pop" x={x} y={y} size={size} dy={-7 * words.slice(j + 1).reduce((a, w) => a + ramp(g, c8(w[1]), c8(w[1]) + 6, easeOut), 0) + 26 * (1 - ramp(g, c8(k), c8(k) + 7, easeExpo))}>{line(8, i)}</Tx>)}
        </>
      );
    },
  },
};
export { GRAY, IMAGES };
