// ── Scene table ────────────────────────────────────────────────────────────────────────────────────────────────
// One entry per scene: the camera, the look of the picture, light on the picture, and the typography.
// Times come from src/data/timing.json (generated from the narration):  c("name") = the frame of that cue of the scene —
// a line's cue is the frame the narrator starts it;  the wording comes from its `lines` — the approved text is not retyped here.
//   cam     camera inside the picture (zoom, centre x, centre y in 0–1 of the picture); zoom stays ≤ 1.35 (the source is 540 px wide)
//   look    the picture: dim (brightness), sat (saturation), blur
//   under   light inside the picture layer (p.P(x, y) = a point of the picture): Lit = an object lights up, Dodge = light runs over metal
//   over    light / marks on top of the picture
//   front   the typography (screen coordinates; safe area y 356–1590, x 64–930; text is centred on x 497)
//   shake   amplitude of the impact shake, px
import React from "react";
import { Dodge, Glow, Lit, Look, P, Placement, Pose, Ring, Zone, track } from "../components/Stage";
import { Tx } from "../components/Type";
import { SCENE_T, cue, line } from "../data";
import { CX, GOLD, GOLD_LIGHT, PLATE, TY, W, easeExpo, easeIn, easeInOut, easeOut, hit, linear, mix, ramp } from "../theme";

export type SceneCfg = {
  cam: (g: number) => Pose;
  look?: (g: number) => Look;
  under?: (g: number, p: Placement) => React.ReactNode;
  over?: (g: number, p: Placement) => React.ReactNode;
  front: (g: number) => React.ReactNode;
  shake?: (g: number) => number;
};

const S = SCENE_T;
const C = (n: number) => (name: string) => cue(n, name);
const [c1, c2, c3, c4, c5, c6, c7, c8] = [1, 2, 3, 4, 5, 6, 7, 8].map(C);
/** the spotlight comes on: a short flicker, then full */
const lightOn = (g: number, at: number) => { const k = g - at; return k < 0 ? 0 : k < 3 ? 0.35 : k < 5 ? 0.12 : 0.12 + 0.88 * ramp(g, at + 5, at + 16, easeOut); };
/** the closing line of the film — the same three lines in scene 1 and scene 8 */
const Verdict: React.FC<{ g: number; n: number; i: number; t1: number; t2: number; hitAt: number; dy?: number }> = ({ g, n, i, t1, t2, hitAt, dy = 0 }) => (
  <>
    <Tx g={g} at={t1} kind="focus" x={CX} y={TY - 6} dy={dy} size={96}>{line(n, i)}</Tx>
    <Tx g={g} at={t2} kind="mask" x={CX} y={TY + 120} dy={dy} size={72}>{line(n, i + 1)}</Tx>
    <Tx g={g} at={hitAt} kind="impact" x={CX} y={TY + 222} dy={dy} size={204} em={1} spacing={-0.04} lineHeight={1.2}>{line(n, i + 2)}</Tx>
  </>
);

// scene 6: how far the belts have run (in "items") k frames into the scene — it speeds up. The sound uses the same formula.
export const beltPhase = (k: number) => 0.022 * k + 0.00011 * k * k;

export const CFG: Record<number, SceneCfg> = {
  // 01 — the hook: darkness, a gold spotlight comes on, a slow push in, light runs over the foil; the verdict lands on the bass
  1: {
    cam: (g) => track(g, [[0, P(1.0, 0.5, 0.5)], [S[1].to, P(1.14, 0.5, 0.5), linear]]),
    look: (g) => ({ dim: 0.05 + 0.95 * lightOn(g, 0) + 0.25 * hit(g, c1("hit"), 10) }),
    under: (g, p) => (
      <>
        <Dodge t={ramp(g, 16, 58)} alpha={0.95} />
        <Dodge t={ramp(g, c1("hit") + 2, c1("hit") + 40)} alpha={0.95} angle={72} />
        <Glow x={p.P(0.5, 0.5)[0]} y={p.P(0.5, 0.5)[1]} r={p.wi * 0.5} color={GOLD} alpha={0.4 * hit(g, c1("hit"), 22)} />
      </>
    ),
    front: (g) => <Verdict g={g} n={1} i={0} t1={-6} t2={c1("l2")} hitAt={c1("hit")} />,
    shake: (g) => 12 * hit(g, c1("hit"), 9),
  },
  // 02 — the age of AI: the panels around the figure light up one by one; the camera drifts in a small arc
  2: {
    cam: (g) => { const t = ramp(g, S[2].from, S[2].to); return P(1.08 + 0.05 * t, 0.5 + 0.05 * Math.sin((t - 0.5) * Math.PI), 0.5 - 0.02 * Math.cos((t - 0.5) * Math.PI)); },
    look: (g) => ({ dim: 0.42 + 0.58 * ramp(g, c2("p4") + 4, c2("l2") + 24, easeOut) }),
    under: (g, p) => (
      <>
        <Lit n={2} p={p} x={0.4} y={0.62} rx={0.27} ry={0.5} alpha={ramp(g, S[2].from + 2, S[2].from + 10)} />
        {([[0.2, 0.36, 0.16, 0.26, "p1"], [0.55, 0.2, 0.2, 0.24, "p2"], [0.83, 0.45, 0.14, 0.3, "p3"], [0.68, 0.72, 0.16, 0.26, "p4"]] as [number, number, number, number, string][]).map(([x, y, rx, ry, k]) => (
          <React.Fragment key={k}>
            <Lit n={2} p={p} x={x} y={y} rx={rx} ry={ry} alpha={ramp(g, c2(k), c2(k) + 5, easeOut)} boost={1 + 0.5 * hit(g, c2(k), 10)} />
            <Glow x={p.P(x, y)[0]} y={p.P(x, y)[1]} r={p.wi * 0.2} color="#FFFFFF" alpha={0.28 * hit(g, c2(k), 12)} />
          </React.Fragment>
        ))}
      </>
    ),
    front: (g) => (
      <>
        <Tx g={g} at={c2("l1")} kind="track" x={CX} y={TY} size={64} weight={700}>{line(2, 0)}</Tx>
        <Tx g={g} at={c2("l2")} kind="mask" x={CX} y={TY + 98} size={84} em={1.2}>{line(2, 1)}</Tx>
        <Tx g={g} at={c2("l3")} kind="focus" x={CX} y={TY + 246} size={66}>{line(2, 2)}</Tx>
      </>
    ),
  },
  // 03 — click: design, video, service appear in quick succession; then the hand, one click — flash, punch, the word in the middle of the screen
  3: {
    cam: (g) => track(g, [[S[3].from, P(1.12, 0.38, 0.46)], [c3("c") + 10, P(1.12, 0.6, 0.46), easeInOut], [c3("l4") + 14, P(1.14, 0.58, 0.6), easeInOut], [c3("click"), P(1.16, 0.58, 0.62), linear], [c3("click") + 3, P(1.32, 0.6, 0.72), easeExpo], [c3("click") + 16, P(1.22, 0.6, 0.68), easeOut], [S[3].to, P(1.24, 0.6, 0.68), linear]]),
    look: (g) => ({ dim: 0.16 + 0.5 * hit(g, c3("click"), 6) }),
    under: (g, p) => {
      const back = 1 - 0.62 * ramp(g, c3("clear"), c3("clear") + 10), after = 1 - 0.8 * ramp(g, c3("click") + 2, c3("click") + 9);
      return (
        <>
          {([[0.2, 0.44, 0.21, 0.36, "a"], [0.48, 0.5, 0.19, 0.3, "b"], [0.82, 0.38, 0.17, 0.3, "c"]] as [number, number, number, number, string][]).map(([x, y, rx, ry, k]) => (
            <React.Fragment key={k}>
              <Lit n={3} p={p} x={x} y={y} rx={rx} ry={ry} alpha={ramp(g, c3(k), c3(k) + 4, easeOut) * back * after} boost={1 + 0.6 * hit(g, c3(k), 8)} />
              <Glow x={p.P(x, y)[0]} y={p.P(x, y)[1]} r={p.wi * 0.24} color="#FFFFFF" alpha={0.3 * hit(g, c3(k), 10)} />
            </React.Fragment>
          ))}
          <Lit n={3} p={p} x={0.66} y={0.88} rx={0.36} ry={0.24} alpha={ramp(g, c3("l4") - 4, c3("l4") + 8) * after} />
          <Glow x={p.P(0.42, 0.9)[0]} y={p.P(0.42, 0.9)[1]} r={p.wi * 0.26} color={GOLD_LIGHT} alpha={0.9 * hit(g, c3("click"), 12)} />
        </>
      );
    },
    front: (g) => {
      const k = c3("click");
      return (
        <>
          {[0, 1, 2].map((i) => <Tx key={i} g={g} at={c3("abc"[i])} out={c3("clear") - 8 + i * 2} outKind="mask" kind="mask" dur={8} x={CX} y={TY + 4 + i * 112} size={74} em={1.14}>{line(3, i)}</Tx>)}
          <Tx g={g} at={c3("l4")} kind="focus" x={CX} y={PLATE.y + 300} size={62} shadow>{line(3, 3)}</Tx>
          <Tx g={g} at={k} kind="impact" dur={6} x={CX} y={PLATE.y + 400} size={150} em={2.1} spacing={-0.04} lineHeight={1.1} shadow>{line(3, 4)}</Tx>
          <Ring x={CX} y={PLATE.y + 580} r={120 + 620 * ramp(g, k, k + 16, easeOut)} w={3} alpha={0.8 * hit(g, k, 16)} glow={false} color={GOLD_LIGHT} />
          {g >= k && g < k + 4 && <div style={{ position: "absolute", inset: 0, background: "#FFF6DC", opacity: [0.7, 0.4, 0.18, 0.06][g - k] }} />}
        </>
      );
    },
    shake: (g) => 9 * hit(g, c3("click"), 7),
  },
  // 04 — the questions: everything slows down, the picture loses colour and light; each question lights its object and moves the camera one step closer
  4: {
    cam: (g) => track(g, [[S[4].from, P(1.1, 0.5, 0.5)], [S[4].from + 10, P(1.0, 0.5, 0.5), easeExpo], [c4("q1") + 22, P(1.05, 0.48, 0.5), easeOut], [c4("q2"), P(1.06, 0.48, 0.5), linear], [c4("q2") + 22, P(1.11, 0.52, 0.5), easeOut], [c4("q3"), P(1.12, 0.52, 0.5), linear], [c4("q3") + 22, P(1.17, 0.52, 0.53), easeOut], [S[4].to, P(1.19, 0.52, 0.53), linear]]),
    look: (g) => ({ dim: 1 - 0.56 * ramp(g, S[4].from + 2, S[4].from + 18, easeOut), sat: 1 - 0.6 * ramp(g, S[4].from + 2, S[4].from + 18, easeOut) }),
    under: (g, p) => {
      const obj: [number, number, number, number, string, string | null][] = [[0.15, 0.33, 0.17, 0.3, "q1", "q2"], [0.82, 0.3, 0.16, 0.3, "q2", "q3"], [0.75, 0.74, 0.16, 0.28, "q3", null]];
      return (
        <>
          <Lit n={4} p={p} x={0.38} y={0.68} rx={0.26} ry={0.46} alpha={0.75} sat={0.8} />
          {obj.map(([x, y, rx, ry, k, nx]) => {
            const on = ramp(g, c4(k), c4(k) + 10, easeOut) * (nx ? 1 - 0.7 * ramp(g, c4(nx) - 4, c4(nx) + 8) : 1);
            return (
              <React.Fragment key={k}>
                <Lit n={4} p={p} x={x} y={y} rx={rx} ry={ry} alpha={on} boost={1.15 + 0.4 * hit(g, c4(k), 14)} />
                <Glow x={p.P(x, y)[0]} y={p.P(x, y)[1]} r={p.wi * 0.2} color={GOLD} alpha={0.3 * on + 0.35 * hit(g, c4(k), 18)} />
              </React.Fragment>
            );
          })}
        </>
      );
    },
    front: (g) => (
      <>
        {["q1", "q2", "q3"].map((k, i) => <Tx key={k} g={g} at={c4(k)} out={i < 2 ? c4(["q2", "q3"][i]) - 5 : undefined} outKind="blur" kind="focus" dur={16} x={CX} y={TY + 26} size={i === 2 ? 58 : 66} em={i === 2 ? 1.9 : 1.7} lineHeight={1.34}>{line(4, i)}</Tx>)}
      </>
    ),
  },
  // 05 — maker and user: the split picture; first the warm, satisfied maker, then the eye moves right to the cold, indifferent user
  5: {
    cam: (g) => track(g, [[S[5].from, P(1.1, 0.4, 0.48)], [c5("shift") - 6, P(1.12, 0.42, 0.48), linear], [c5("shift") + 22, P(1.12, 0.6, 0.5), easeInOut], [S[5].to, P(1.15, 0.6, 0.5), linear]]),
    under: (g, p) => {
      const t = ramp(g, c5("shift"), c5("shift") + 18, easeInOut);
      const L: [number, number][] = [[-0.01, -0.01], [0.6, -0.01], [0.42, 1.01], [-0.01, 1.01]], R: [number, number][] = [[0.612, -0.01], [1.01, -0.01], [1.01, 1.01], [0.432, 1.01]];
      return (
        <>
          <Zone p={p} pts={L} color="#E9B24A" alpha={0.3 * (1 - t)} blend="soft-light" />
          <Zone p={p} pts={L} color="#000000" alpha={0.62 * t} />
          <Zone p={p} pts={R} color="#808080" alpha={0.55} blend="saturation" />
          <Zone p={p} pts={R} color="#5A78A8" alpha={0.28} blend="soft-light" />
          <Zone p={p} pts={R} color="#000000" alpha={0.6 * (1 - t)} />
        </>
      );
    },
    front: (g) => {
      const t = ramp(g, c5("shift"), c5("shift") + 14);
      return (
        <>
          <Tx g={g} at={c5("l1")} kind="mask" x={CX} y={TY + 2} size={72} em={1.24} alpha={1 - 0.6 * t}>{line(5, 0)}</Tx>
          <Tx g={g} at={c5("l2")} kind="slideL" x={CX} y={TY + 146} size={64} weight={700}>{line(5, 1)}</Tx>
          <Tx g={g} at={c5("l3")} kind="focus" dur={18} x={CX} y={TY + 244} size={62} em={1.1}>{line(5, 2)}</Tx>
        </>
      );
    },
  },
  // 06 — mass production: light runs down both belts, faster and faster; the robots spark on every item. First the diamonds, then the trash.
  6: {
    cam: (g) => track(g, [[S[6].from, P(1.0, 0.5, 0.5)], [S[6].to, P(1.1, 0.5, 0.52), linear]]),
    look: () => ({ dim: 0.62 }),
    under: (g, p) => {
      const k = g - S[6].from, ph = beltPhase(k), t = ramp(g, c6("l3") - 6, c6("l3") + 10, easeInOut);
      const beat = 1 - (ph % 1), spark = Math.max(0, 1 - (ph % 1) * 5);
      const belt = (far: [number, number], near: [number, number], color: string, level: number, n: number) => Array.from({ length: n }, (_, i) => {
        const u = (ph + i / n) % 1, e = u * u, [x, y] = p.P(mix(far[0], near[0], e), mix(far[1], near[1], e));
        return <Glow key={i} x={x} y={y} r={p.wi * (0.03 + 0.1 * e)} squash={0.62} color={color} alpha={level * Math.sin(Math.PI * u) * 0.9} />;
      });
      return (
        <>
          <Lit n={6} p={p} x={0.24} y={0.58} rx={0.3} ry={0.5} alpha={0.95 - 0.5 * t} boost={1.1 + 0.25 * beat * (1 - t)} />
          <Lit n={6} p={p} x={0.78} y={0.58} rx={0.3} ry={0.5} alpha={0.3 + 0.65 * t} boost={1.05 + 0.25 * beat * t} sat={0.7} />
          {belt([0.42, 0.37], [0.06, 0.8], GOLD_LIGHT, 0.9 - 0.45 * t, 4)}
          {belt([0.6, 0.4], [0.93, 0.78], "#FFFFFF", 0.3 + 0.5 * t, 4)}
          <Glow x={p.P(0.325, 0.36)[0]} y={p.P(0.325, 0.36)[1]} r={p.wi * 0.07} color={GOLD_LIGHT} alpha={spark * (1 - 0.5 * t)} />
          <Glow x={p.P(0.675, 0.34)[0]} y={p.P(0.675, 0.34)[1]} r={p.wi * 0.07} color="#FFFFFF" alpha={spark * (0.4 + 0.6 * t)} />
          <Glow x={p.P(0.78, 0.6)[0]} y={p.P(0.78, 0.6)[1]} r={p.wi * 0.4} color="#FFFFFF" alpha={0.3 * hit(g, c6("l3"), 16)} />
        </>
      );
    },
    front: (g) => {
      const t = ramp(g, c6("l3") - 6, c6("l3") + 8);
      return (
        <>
          <Tx g={g} at={c6("l1")} kind="mask" x={CX} y={TY} size={70} em={1.22} alpha={1 - 0.55 * t}>{line(6, 0)}</Tx>
          <Tx g={g} at={c6("l2")} kind="slideL" dur={9} x={CX} y={TY + 104} size={70} alpha={1 - 0.55 * t}>{line(6, 1)}</Tx>
          <Tx g={g} at={c6("l3")} kind="impact" x={CX} y={TY + 234} size={70} em={1.22}>{line(6, 2)}</Tx>
          <Tx g={g} at={c6("l4")} kind="slideR" dur={9} x={CX} y={TY + 338} size={70}>{line(6, 3)}</Tx>
        </>
      );
    },
    shake: (g) => 1.5 * ramp(g, S[6].from + 60, S[6].to) + 8 * hit(g, c6("l3"), 8),
  },
  // 07 — judgement: a slow push in from behind the figure at the fork; the two signs light up for "what" and "why"; the conclusion is the largest line
  7: {
    cam: (g) => track(g, [[S[7].from, P(1.0, 0.5, 0.5)], [S[7].to, P(1.24, 0.52, 0.44), easeInOut]]),
    look: (g) => ({ dim: 0.8 + 0.2 * ramp(g, c7("judge"), c7("judge") + 14) }),
    under: (g, p) => (
      <>
        <Lit n={7} p={p} x={0.41} y={0.31} rx={0.17} ry={0.12} alpha={ramp(g, c7("what"), c7("what") + 6)} boost={1.25 + 0.45 * hit(g, c7("what"), 16)} />
        <Lit n={7} p={p} x={0.7} y={0.19} rx={0.19} ry={0.13} alpha={ramp(g, c7("why"), c7("why") + 6)} boost={1.25 + 0.45 * hit(g, c7("why"), 16)} />
        <Glow x={p.P(0.41, 0.31)[0]} y={p.P(0.41, 0.31)[1]} r={p.wi * 0.2} color={GOLD_LIGHT} alpha={0.5 * hit(g, c7("what"), 20)} />
        <Glow x={p.P(0.7, 0.19)[0]} y={p.P(0.7, 0.19)[1]} r={p.wi * 0.22} color={GOLD_LIGHT} alpha={0.5 * hit(g, c7("why"), 20)} />
        <Glow x={p.P(0.6, 0.6)[0]} y={p.P(0.6, 0.6)[1]} r={p.wi * 0.5} color={GOLD_LIGHT} alpha={0.35 * hit(g, c7("judge"), 30)} />
      </>
    ),
    front: (g) => {
      const out = c7("judge") - 8;
      return (
        <>
          <Tx g={g} at={c7("l1")} out={out} outKind="blur" kind="track" x={CX} y={TY} size={60} weight={700}>{line(7, 0)}</Tx>
          <Tx g={g} at={c7("what")} out={out + 2} outKind="blur" kind="slideL" x={CX} y={TY + 100} size={58} em={2.3} lineHeight={1.1}>{line(7, 1)}</Tx>
          <Tx g={g} at={c7("why")} out={out + 4} outKind="blur" kind="slideR" x={CX} y={TY + 262} size={58} em={2.3} lineHeight={1.1}>{line(7, 2)}</Tx>
          <Tx g={g} at={c7("judge")} kind="impact" dur={10} x={CX} y={TY + 30} size={72} em={1.8} lineHeight={1.36}>{line(7, 3)}</Tx>
        </>
      );
    },
    shake: (g) => 6 * hit(g, c7("judge"), 8),
  },
  // 08 — the reveal: the same gold spotlight as in scene 1, now on the open wrapping; the camera moves into the trash.
  //      The music stops, a short silence, the verdict — then the light goes out and the line stays on black.
  8: {
    cam: (g) => track(g, [[S[8].from, P(1.0, 0.5, 0.5)], [c8("hit"), P(1.26, 0.52, 0.68), easeInOut], [S[8].to, P(1.3, 0.52, 0.7), linear]]),
    look: (g) => { const d = c8("dark"), k = g - d; const off = k < 0 ? 1 : k < 2 ? 0.45 : k < 4 ? 0.8 : k < 6 ? 0.2 : 0.2 * (1 - ramp(g, d + 6, d + 16, easeOut)); return { dim: (0.05 + 0.95 * lightOn(g, S[8].from)) * off + 0.25 * hit(g, c8("hit"), 8) * (k < 0 ? 1 : 0) }; },
    under: (g, p) => (
      <>
        <Dodge t={ramp(g, S[8].from + 14, S[8].from + 56)} alpha={0.95} />
        <Dodge t={ramp(g, c8("t1") - 20, c8("t1") + 26)} alpha={0.9} angle={72} />
        <Glow x={p.P(0.5, 0.75)[0]} y={p.P(0.5, 0.75)[1]} r={p.wi * 0.5} color={GOLD} alpha={0.4 * hit(g, c8("hit"), 20)} />
      </>
    ),
    front: (g) => {
      const dy = -250 * ramp(g, c8("dark") + 8, c8("dark") + 44, easeInOut);
      return (
        <>
          <Tx g={g} at={c8("l1")} out={c8("clear") - 6} outKind="blur" kind="mask" x={CX} y={TY + 2} size={68}>{line(8, 0)}</Tx>
          <Tx g={g} at={c8("l2")} out={c8("clear") - 4} outKind="blur" kind="mask" x={CX} y={TY + 100} size={68} em={1.24}>{line(8, 1)}</Tx>
          <Tx g={g} at={c8("l3")} out={c8("clear") - 2} outKind="blur" kind="focus" x={CX} y={TY + 224} size={90}>{line(8, 2)}</Tx>
          <Verdict g={g} n={8} i={3} t1={c8("t1")} t2={c8("t2")} hitAt={c8("hit")} dy={dy} />
        </>
      );
    },
    shake: (g) => 14 * hit(g, c8("hit"), 10),
  },
};
