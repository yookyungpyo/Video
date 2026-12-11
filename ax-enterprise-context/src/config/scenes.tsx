// ── Scene table ────────────────────────────────────────────────────────────────────────────────────────────────
// One entry per scene. Times come from src/data/timing.json (generated from the narration):
//   c(n, "a")      the frame the narrator starts line a of scene n
//   w(n, "a", 2)   the frame he starts the third word of that line
// Two kinds of scene:
//   band    the picture of the storyboard in a full-width band with a 2D camera (cam), things inside the picture
//           (under — light, cut-out marks, lines; p.P(x, y) = a point of the picture in 0–1) and typography (front)
//   stage   the objects of the picture cut free (scripts/make_layers.py) and laid out anew on the picture's own
//           backdrop, each with its own motion (stage), and typography (front)
// The first half (scenes 1–6: agents apart) moves in steps and irregularly; the second half (7–9: shared context)
// moves slowly and evenly.
import React from "react";
import { Img, staticFile } from "remotion";
import { Glow, Layer, P, Placement, Pose, Ring, Sprite, place, track } from "../components/Stage";
import { Chip, Head, Parts } from "../components/Type";
import { Cut, LAYERS, SCENE_T, cue as c, word as w } from "../data";
import { BAND, CX, DARK, KR, LIME, W, WHITE, easeExpo, easeInOut, easeOut, easeSine, hit, linear, mix, ramp, rnd, spring, stepped, wobble } from "../theme";

export type SceneCfg = {
  kind: "band" | "stage";
  src?: string;                                              // band: another file than the scene's picture (a plate)
  cam?: (g: number) => Pose;
  under?: (g: number, p: Placement) => React.ReactNode;
  bg?: string;                                               // stage: the backdrop
  stage?: (g: number) => React.ReactNode;
  front?: (g: number) => React.ReactNode;
  hide?: string[];                                           // lines that are not shown as a subtitle (they are the headline)
  sheet?: (g: number) => React.ReactNode;                    // more on the dark sheet
};

const T = SCENE_T;
const F = (n: number) => T[n].from;
const cuts = (n: number) => LAYERS[String(n)].cuts;
type Pt = [number, number];

/** a cut-out object, free on the stage: centre x, y (px), k = px per pixel of the cut */
const Obj: React.FC<{ cut: Cut; x: number; y: number; k: number; s?: number; alpha?: number; rot?: number }> = ({ cut, x, y, k, s = 1, alpha = 1, rot = 0 }) =>
  alpha <= 0.004 || s <= 0.004 ? null : <Img src={staticFile(cut.file)} style={{ position: "absolute", left: x - (cut.pw * k) / 2, top: y - (cut.ph * k) / 2, width: cut.pw * k, height: cut.ph * k, maxWidth: "none", opacity: alpha, transform: `rotate(${rot.toFixed(3)}deg) scale(${s.toFixed(4)})` }} />;

const quad = (a: Pt, b: Pt, d: Pt, t: number): Pt => [(1 - t) * (1 - t) * a[0] + 2 * t * (1 - t) * b[0] + t * t * d[0], (1 - t) * (1 - t) * a[1] + 2 * t * (1 - t) * b[1] + t * t * d[1]];
/** point at fraction t of a polyline */
const along = (pts: Pt[], t: number): Pt => {
  const len = pts.slice(1).map((q, i) => Math.hypot(q[0] - pts[i][0], q[1] - pts[i][1]));
  let d = Math.max(0, Math.min(1, t)) * len.reduce((a, b) => a + b, 0);
  for (let i = 0; i < len.length; i++) { if (d <= len[i] || i === len.length - 1) { const u = len[i] ? d / len[i] : 0; return [mix(pts[i][0], pts[i + 1][0], u), mix(pts[i][1], pts[i + 1][1], u)]; } d -= len[i]; }
  return pts[pts.length - 1];
};
const Dot: React.FC<{ x: number; y: number; r: number; color?: string; alpha?: number; glow?: number }> = ({ x, y, r, color = LIME, alpha = 1, glow = 14 }) =>
  alpha <= 0.004 ? null : <div style={{ position: "absolute", left: x - r, top: y - r, width: 2 * r, height: 2 * r, borderRadius: "50%", background: color, opacity: alpha, boxShadow: glow ? `0 0 ${glow}px ${glow / 3}px rgba(226,240,40,0.75)` : undefined }} />;
const glowLine = "drop-shadow(0 0 7px rgba(226,240,40,0.95)) drop-shadow(0 0 18px rgba(217,230,0,0.6))";

// ── scene 2 ─────────────────────────────────────────────────────────────────────────────────────────────────────
const ROLES: [string, string, string][] = [["sales", "a", "Sales Agent"], ["planning", "b", "Planning Agent"], ["design", "c", "Design Agent"], ["dev", "d", "Development Agent"]];
const S2_POS: Record<string, Pt> = { sales: [272, 655], planning: [738, 655], design: [272, 985], dev: [738, 985] };
// ── scene 3 ─────────────────────────────────────────────────────────────────────────────────────────────────────
const S3_POS: Record<string, Pt> = { sales: [258, 668], planning: [822, 668], design: [258, 1004], dev: [822, 1004] };
const S3_SMART: Record<string, number> = { sales: 0, dev: 7, planning: 13, design: 21 };
// ── scene 5: the line that should carry the context from the sales agent to the planning agent ───────────────────
const L5 = { a: [0.485, 0.2] as Pt, b: [0.6, 0.06] as Pt, d: [0.735, 0.29] as Pt, cut: 0.3 };      // cut = where it meets the divider
// ── scene 6: the lines from the four platforms into the knot (0–1 of the picture) ────────────────────────────────
const L6: Pt[][] = [
  [[0.3, 0.41], [0.345, 0.455], [0.4, 0.47], [0.455, 0.45]],
  [[0.75, 0.405], [0.73, 0.44], [0.67, 0.475], [0.6, 0.455]],
  [[0.335, 0.615], [0.36, 0.56], [0.4, 0.545], [0.44, 0.565]],
  [[0.695, 0.69], [0.7, 0.62], [0.66, 0.575], [0.6, 0.55]],
];
// ── scene 7: the layers, bottom to top, then the base: key word, the frame it is named, its place (% of the picture) ─
const L7: { k: string; at: number; e: [number, number, number, number] }[] = [
  { k: "Strategy", at: w(7, "a", 1), e: [68, 77, 24, 11] },
  { k: "Goals", at: w(7, "b", 0), e: [68, 56, 24, 10] },
  { k: "History", at: w(7, "c", 1), e: [69, 35, 23, 10] },
  { k: "Decisions", at: w(7, "d", 0), e: [71, 13, 22, 12] },
  { k: "Context", at: w(7, "e", 1), e: [68, 93, 28, 8] },
];
// ── scene 8: the hub and the four agents around it ────────────────────────────────────────────────────────────────
const HUB: Pt = [540, 786];
const S8: { k: string; label: string; pos: Pt; at: number }[] = [
  { k: "sales", label: "Sales", pos: [222, 548], at: F(8) + 12 },
  { k: "planning", label: "Planning", pos: [858, 548], at: F(8) + 24 },
  { k: "design", label: "Design", pos: [222, 1008], at: F(8) + 37 },
  { k: "dev", label: "Development", pos: [858, 1008], at: F(8) + 50 },
];
const s8pos = (g: number, i: number): Pt => {                    // a slow orbit around the hub
  const a = 0.05 * Math.sin((g - F(8)) * 0.036 + 0.6), [x, y] = [S8[i].pos[0] - HUB[0], S8[i].pos[1] - HUB[1]];
  return [HUB[0] + x * Math.cos(a) - y * Math.sin(a) * 1.1, HUB[1] + (x * Math.sin(a)) / 1.1 + y * Math.cos(a) + 5 * Math.sin((g - F(8)) * 0.07 + i * 1.6)];
};
const s8line = (g: number, i: number): [Pt, Pt, Pt] => {
  const [x, y] = s8pos(g, i), left = x < HUB[0], top = y < HUB[1];
  const a: Pt = [HUB[0] + (left ? -178 : 178), HUB[1] + (top ? -22 : 100)];
  const d: Pt = [x + (left ? 136 : -136), y + (top ? 60 : 46)];
  return [a, [(a[0] + d[0]) / 2 + (left ? -30 : 30), a[1]], d];
};

export const CFG: Record<number, SceneCfg> = {
  // 01 질문 — the character and the question are there from the first frame; a fast push in, the question mark glows
  1: {
    kind: "band", src: LAYERS["1"].plate,
    cam: (g) => track(g, [[0, P(1.0, 0.5, 0.5)], [13, P(1.1, 0.54, 0.5), easeExpo], [T[1].to, P(1.17, 0.56, 0.5), linear]]),
    under: (g, p) => {
      const q = cuts(1).question, [gx, gy] = p.P(q.x + q.w / 2, q.y + q.h * 0.42);
      const ax = w(1, "b", 1), ag = w(1, "a", 3), fl = Math.sin(g * 0.11);
      return (
        <>
          <Glow x={gx} y={gy} r={p.wi * 0.2 * (1 + 0.06 * fl) + 70 * hit(g, ax, 18)} alpha={0.4 + 0.14 * fl + 0.5 * hit(g, ax, 20) + 0.3 * hit(g, ag, 14)} />
          <Sprite p={p} cut={q} dy={-0.012 * fl - 0.03 * hit(g, ax, 14)} scale={1 + 0.02 * Math.sin(g * 0.11 + 1) + 0.12 * hit(g, ax, 14) + 0.07 * hit(g, 0, 10)} rot={2 * Math.sin(g * 0.07) + 6 * wobble(g, ax)} origin={[0.5, 0.9]} />
        </>
      );
    },
    front: (g) => {
      const ax = w(1, "b", 1), ag = w(1, "a", 3), out = c(1, "b") - 6;
      return (
        <>
          <Head g={g} at={0} kind="now" y={388} size={96} bump={1 + 0.18 * hit(g, ax, 12)}>{"왜 {AX}는 안 될까?"}</Head>
          {[0, 1, 2, 3, 4].map((i) => <Chip key={i} g={g} at={ag + i * 5} out={out} x={CX + (i - 2) * 166} y={530 + (i % 2 ? 6 : 0)} size={40}>Agent</Chip>)}
        </>
      );
    },
  },

  // 02 Agent의 증가 — the four agent cards pop one by one (a short scale-up and a click), the role names add up
  2: {
    kind: "stage", bg: LAYERS["2"].bg,
    stage: (g) => (
      <div style={{ position: "absolute", inset: 0, transformOrigin: "540px 815px", transform: `scale(${(1 + 0.035 * ramp(g, F(2), T[2].to)).toFixed(4)})` }}>
        {ROLES.map(([k, q], i) => {
          const at = c(2, q);
          if (g < at) return null;
          const [x, y] = S2_POS[k], cut = cuts(2)[k], bob = Math.sin(stepped(g, 3) * 0.085 + i * 1.7) * 4;
          const fl = ramp(g, at, at + 12, easeOut);
          return (
            <React.Fragment key={k}>
              <Glow x={x} y={y} r={330} alpha={0.6 * hit(g, at, 16)} />
              <Obj cut={cut} x={x} y={y + bob} k={0.655} s={spring(g, at, 0.3)} />
              <div style={{ position: "absolute", left: x - 205, top: y + bob - 128, width: 410, height: 256, borderRadius: 44, border: `5px solid ${LIME}`, boxSizing: "border-box", opacity: 0.9 * (1 - fl), transform: `scale(${(1 + 0.16 * fl).toFixed(4)})` }} />
            </React.Fragment>
          );
        })}
      </div>
    ),
    front: (g) => {
      const n = ROLES.filter(([, q]) => g >= c(2, q)).length, last = n ? c(2, ROLES[n - 1][1]) : 0;
      return (
        <>
          {n > 0 && <Head g={g} at={c(2, "a")} kind="pop" y={392} size={92} bump={1 + 0.2 * hit(g, last, 10)}>{`Agent {×${n}}`}</Head>}
          {ROLES.map(([k, q, label]) => <Chip key={k} g={g} at={w(2, q, 1) - 2} x={S2_POS[k][0]} y={S2_POS[k][1] + 124} size={36}>{label}</Chip>)}
        </>
      );
    },
  },

  // 03 개별 지능의 한계 — four platforms, each on its own; a slow pull out; each one gets smarter alone
  3: {
    kind: "stage", bg: LAYERS["3"].bg,
    stage: (g) => {
      const t = ramp(g, F(3), T[3].to, easeSine), iso = w(3, "b", 1);
      return (
        <div style={{ position: "absolute", inset: 0, transformOrigin: "540px 840px", transform: `scale(${mix(1.09, 0.95, t).toFixed(4)})` }}>
          {Object.entries(S3_POS).map(([k, [x0, y0]], i) => {
            const x = x0 + (x0 < 540 ? -1 : 1) * 16 * t, y = y0 + (y0 < 840 ? -1 : 1) * 6 * t + Math.sin(stepped(g, 3) * 0.07 * (1 + i * 0.23) + i * 2.1) * 7;
            const sm = w(3, "a", 2) + S3_SMART[k], up = ramp(g, sm, sm + 22, easeOut);
            const ring = ramp(g, iso + i * 3, iso + i * 3 + 12, easeOut);
            return (
              <React.Fragment key={k}>
                {ring > 0 && <div style={{ position: "absolute", left: x - 218, top: y - 172, width: 436, height: 344, borderRadius: "50%", border: "3px dashed rgba(248,247,242,0.6)", boxSizing: "border-box", opacity: ring, transform: `scale(${(1.1 - 0.1 * ring).toFixed(4)})` }} />}
                <Glow x={x} y={y - 40} r={230} alpha={0.75 * hit(g, sm, 16)} />
                <Obj cut={cuts(3)[k]} x={x} y={y} k={0.6} s={1 + 0.07 * hit(g, sm, 10)} />
                {g >= sm && up < 1 && (
                  <svg width={60} height={70} style={{ position: "absolute", left: x + 78, top: y - 150 - 46 * up, opacity: 1 - up * up, filter: glowLine }}>
                    <path d="M8 34 L30 12 L52 34 M8 58 L30 36 L52 58" fill="none" stroke={LIME} strokeWidth={9} strokeLinecap="round" strokeLinejoin="round" />
                  </svg>
                )}
              </React.Fragment>
            );
          })}
        </div>
      );
    },
    front: (g) => <Parts g={g} y={392} size={82} color={WHITE} parts={[{ t: "개별 지능", at: w(3, "a", 2) }, { t: "≠", at: c(3, "b"), chip: true, bump: 1 + 0.15 * hit(g, w(3, "b", 5), 10) }, { t: "조직 지능", at: w(3, "b", 1) }]} />,
  },

  // 04 빠진 핵심 — a slow push in on the puzzle piece; everything around it dims; lime light when "맥락의 연결" is said
  4: {
    kind: "band", hide: ["key"],
    cam: (g) => track(g, [[F(4), P(1.0, 0.5, 0.5)], [T[4].to, P(1.1, 0.56, 0.54), easeSine]]),
    under: (g, p) => {
      const key = c(4, "key"), dim = ramp(g, F(4) + 14, F(4) + 72, easeSine), [px, py] = p.P(0.5, 0.635);
      return (
        <>
          <div style={{ position: "absolute", inset: 0, background: "rgb(24,21,17)", opacity: 0.5 * dim, WebkitMaskImage: "linear-gradient(to bottom, transparent 0%, #000 42%)", maskImage: "linear-gradient(to bottom, transparent 0%, #000 42%)" }} />
          <Layer p={p} mask="radial-gradient(ellipse 30% 42% at 60% 60%, #000 45%, transparent 100%)" alpha={dim} />
          <Glow x={px} y={py} r={150 + 190 * hit(g, key, 24) + 14 * Math.sin(g * 0.2)} alpha={g < key ? 0.3 * ramp(g, F(4) + 20, key) : 0.55 + 0.14 * Math.sin((g - key) * 0.22) + 0.45 * hit(g, key, 26)} />
          <Ring x={px} y={py} r={70 + 300 * ramp(g, key, key + 18, easeOut)} w={5} color={LIME} alpha={hit(g, key, 18)} />
          <Ring x={px} y={py} r={70 + 300 * ramp(g, key + 7, key + 27, easeOut)} w={3} color={LIME} alpha={0.7 * hit(g, key + 7, 20)} />
        </>
      );
    },
    front: (g) => {
      const key = c(4, "key");
      return (
        <>
          <Chip g={g} at={key} x={CX} y={368} size={38}><span style={{ letterSpacing: "0.32em", marginRight: "-0.32em" }}>CONTEXT</span></Chip>
          <Head g={g} at={key + 3} kind="settle" y={448} size={116}>맥락의 연결</Head>
        </>
      );
    },
  },

  // 05 맥락의 단절 — from the sales agent to the planning agent; the line that should carry the promise breaks at the wall
  5: {
    kind: "band", src: LAYERS["5"].plate,
    cam: (g) => track(g - F(5), [[0, P(1.18, 0.34, 0.48)], [112, P(1.26, 0.4, 0.48), linear], [172, P(1.24, 0.66, 0.48), easeInOut], [202, P(1.28, 0.68, 0.48), linear], [240, P(1.0, 0.5, 0.5), easeInOut], [T[5].to - F(5), P(1.07, 0.52, 0.5), linear]]),
    under: (g, p) => {
      const br = w(5, "b", 4), q = cuts(5).question;
      const A = p.P(...L5.a), B = p.P(...L5.b), D = p.P(...L5.d);
      const grow = ramp(g, w(5, "a", 3), w(5, "a", 6), easeOut) * L5.cut;
      const push = g >= c(5, "b") && g < br ? 0.012 * Math.sin(stepped(g, 2) * 1.9) : 0;              // it pushes against the wall
      const ghost = ramp(g, c(5, "b"), w(5, "b", 3), easeOut);
      const dead = ramp(g, br, br + 10);
      const seg = (t0: number, t1: number) => { const n = 14; return Array.from({ length: n + 1 }, (_, i) => quad(A, B, D, mix(t0, t1, i / n))).map((pt, i) => `${i ? "L" : "M"}${pt[0].toFixed(1)} ${pt[1].toFixed(1)}`).join(" "); };
      const X = quad(A, B, D, L5.cut);
      const [bx, by] = p.P(0.345, 0.25);
      // the work itself does arrive: a second, lower line from laptop to laptop
      const la = p.P(0.405, 0.8), lb = p.P(0.553, 0.742), lt = ramp(g, w(5, "c", 2), w(5, "c", 2) + 16, easeInOut), ok = w(5, "c", 2) + 16;
      const lx = mix(la[0], lb[0], lt), ly = mix(la[1], lb[1], lt);
      const again = w(5, "d", 2), at2 = ramp(g, again, again + 20, easeInOut), miss = again + 20;
      const P2 = quad(A, B, D, L5.cut * at2);
      return (
        <>
          <Glow x={bx} y={by} r={p.wi * 0.17} alpha={0.14 + 0.12 * Math.sin(stepped(g, 2) * 0.16) + 0.55 * hit(g, w(5, "a", 2), 30) + 0.3 * hit(g, w(5, "a", 4), 24)} />
          <svg width={W} height={BAND.h} style={{ position: "absolute", left: 0, top: 0, overflow: "visible" }}>
            {ghost > 0 && <path d={seg(L5.cut + 0.03, L5.cut + 0.03 + (0.97 - L5.cut) * ghost)} fill="none" stroke="rgba(248,247,242,0.75)" strokeWidth={5} strokeLinecap="round" strokeDasharray="3 15" opacity={1 - 0.45 * dead} />}
            {grow > 0 && <path d={seg(0, grow + push)} fill="none" stroke={dead > 0.5 ? "#8E8A84" : LIME} strokeWidth={7} strokeLinecap="round" strokeDasharray={dead > 0 ? "10 13" : undefined} opacity={1 - 0.3 * dead} style={{ filter: dead > 0.5 ? undefined : glowLine }} />}
            {lt > 0 && <path d={`M${la[0]} ${la[1]} L${lx} ${ly}`} fill="none" stroke={LIME} strokeWidth={7} strokeLinecap="round" style={{ filter: glowLine }} />}
            {g >= br && (
              <g transform={`translate(${X[0]} ${X[1]}) scale(${spring(g, br, 0.4).toFixed(3)})`} opacity={1 - 0.35 * ramp(g, br + 20, br + 40)}>
                <circle r={25} fill={DARK} />
                <path d="M-10 -10 L10 10 M10 -10 L-10 10" stroke={LIME} strokeWidth={6} strokeLinecap="round" />
              </g>
            )}
          </svg>
          <Ring x={X[0]} y={X[1]} r={20 + 150 * ramp(g, br, br + 14, easeOut)} w={5} color={WHITE} alpha={hit(g, br, 14)} />
          <Ring x={X[0]} y={X[1]} r={20 + 90 * ramp(g, miss, miss + 12, easeOut)} w={4} color={WHITE} alpha={0.8 * hit(g, miss, 12)} />
          {grow > 0 && g < br && <Dot x={quad(A, B, D, grow + push)[0]} y={quad(A, B, D, grow + push)[1]} r={9} />}
          {g >= again && g < miss && <Dot x={P2[0]} y={P2[1]} r={10} color={WHITE} />}
          {lt > 0 && lt < 1 && (
            <svg width={44} height={54} style={{ position: "absolute", left: lx - 22, top: ly - 50 }}>
              <rect x={3} y={3} width={38} height={48} rx={8} fill={WHITE} stroke={DARK} strokeWidth={3} />
              <path d="M12 18 H32 M12 28 H32 M12 38 H24" stroke={DARK} strokeWidth={4} strokeLinecap="round" />
            </svg>
          )}
          {g >= ok && (
            <svg width={64} height={64} style={{ position: "absolute", left: lb[0] - 32, top: lb[1] - 62, transform: `scale(${spring(g, ok, 0.4).toFixed(3)})` }}>
              <circle cx={32} cy={32} r={26} fill={DARK} />
              <path d="M19 33 L28 42 L45 23" fill="none" stroke={LIME} strokeWidth={7} strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          )}
          <Glow x={p.P(q.x + q.w / 2, q.y + q.h / 2)[0]} y={p.P(q.x + q.w / 2, q.y + q.h / 2)[1]} r={p.wi * 0.1} alpha={0.7 * hit(g, br, 20) + 0.6 * hit(g, w(5, "d", 4), 20)} />
          <Sprite p={p} cut={q} dy={0.012 * Math.sin(g * 0.13)} scale={spring(g, br, 0.4) * (1 + 0.16 * hit(g, w(5, "d", 4), 12))} rot={9 * wobble(g, br) + 7 * wobble(g, w(5, "d", 4)) + 3 * Math.sin(g * 0.09)} origin={[0.5, 0.9]} />
        </>
      );
    },
    front: (g) => {
      const p = place(5, CFG[5].cam!(g), W, BAND.h), br = w(5, "b", 4);
      const x1 = Math.max(250, Math.min(700, p.P(0.345, 0)[0])), y1 = BAND.y + p.P(0, 0.075)[1];
      const x2 = 748, t2 = w(5, "d", 2) - 6;
      const a1 = (g >= br ? 0.5 : 1) * (1 - ramp(g, c(5, "c") - 4, c(5, "c") + 2));
      return (
        <>
          {g >= w(5, "a", 2) && a1 > 0 && <div style={{ position: "absolute", left: x1 - 2, top: 606, width: 4, height: Math.max(0, y1 - 606), background: DARK, opacity: a1 * ramp(g, w(5, "a", 2) + 4, w(5, "a", 2) + 10) }} />}
          <Chip g={g} at={w(5, "a", 2)} x={x1} y={544} size={42} alpha={a1} tone={g >= br + 6 ? "mute" : "lime"}>고객과의 약속</Chip>
          <Chip g={g} at={t2} x={x2} y={634} size={42}>의사결정의 이유</Chip>
          <Head g={g} at={w(5, "c", 2)} kind="rise" y={386} size={68}>{"업무는 {전달된다.}"}</Head>
          <Head g={g} at={w(5, "d", 2) + 8} kind="pop" y={478} size={68} bump={1 + 0.12 * hit(g, w(5, "d", 4), 10)}>{"맥락은 {전달되지 않는다.}"}</Head>
        </>
      );
    },
  },

  // 06 자동화의 한계 — the knot in the middle: the data runs in and stops; flicker, an uneven pulse
  6: {
    kind: "band",
    cam: (g) => {
      const b = track(g - F(6), [[0, P(1.0, 0.5, 0.5)], [150, P(1.14, 0.5, 0.5), easeSine], [T[6].to - F(6), P(1.19, 0.5, 0.5), linear]]);
      const j = g >= w(6, "b", 2) ? (rnd(Math.floor(g / 5)) < 0.22 ? (rnd(g) - 0.5) * 0.012 : 0) : 0;                 // it twitches
      return { z: b.z, x: b.x + j, y: b.y };
    },
    under: (g, p) => {
      const f0 = F(6), stop = w(6, "b", 2), [cx, cy] = p.P(0.52, 0.5);
      const flick = g < stop ? 0.22 + 0.08 * Math.sin(g * 0.3) : 0.12 + 0.55 * (rnd(Math.floor(g / 3) + 40) ** 2);
      const GL = [stop, stop + 1, stop + 16, stop + 17, c(6, "c") + 4, c(6, "c") + 30, c(6, "c") + 31, c(6, "d") + 8, c(6, "d") + 34, c(6, "d") + 35, c(6, "d") + 52];
      const dots: React.ReactNode[] = [];
      L6.forEach((path, i) => {
        for (let j = 0; j < 22; j++) {
          const born = f0 + 4 + i * 4 + j * 13, k = g - born;
          if (k < 0 || k > 44) continue;
          const jam = born + 12 > stop;                                                     // after the cut: it never arrives
          if (jam && rnd(i * 31 + j) < 0.3) continue;
          const reach = jam ? 0.5 + 0.35 * rnd(i * 7 + j * 3) : 1;
          const t = Math.min(reach, (k / 24) * (jam ? 0.8 : 1));
          const stuck = jam && t >= reach;
          const [x, y] = p.P(...along(path, t));
          const a = jam ? (stuck ? Math.max(0, 1 - (k - (reach * 24) / 0.8) / 12) : 1) : 1 - ramp(k, 20, 27);
          dots.push(<Dot key={`${i}-${j}`} x={x + (stuck ? (rnd(g + j) - 0.5) * 7 : 0)} y={y + (stuck ? (rnd(g * 3 + j) - 0.5) * 7 : 0)} r={stuck ? 7 : 8} color={stuck ? "#C9C5BD" : "#F6FF8A"} alpha={a} glow={stuck ? 0 : 16} />);
        }
      });
      return (
        <>
          <Glow x={cx} y={cy} r={p.wi * 0.17} alpha={flick} />
          {GL.includes(g) && [0, 1, 2].map((s) => {
            const y0 = 26 + rnd(g * 7 + s) * 40, hh = 4 + rnd(g * 13 + s) * 9, dx = (rnd(g * 5 + s) - 0.5) * 90;
            return <Img key={s} src={staticFile(`scenes/scene_06.png`)} style={{ position: "absolute", left: p.ox + dx, top: p.oy, width: p.wi, height: p.hi, maxWidth: "none", clipPath: `inset(${y0.toFixed(1)}% 27% ${(100 - y0 - hh).toFixed(1)}% 29%)` }} />;
          })}
          {dots}
        </>
      );
    },
    front: (g) => {
      const out = c(6, "c") - 2;
      return (
        <>
          <Head g={g} at={w(6, "a", 0)} out={out} kind="rise" y={384} size={74} color={WHITE}>{"{업무}는 연결"}</Head>
          <Head g={g} at={w(6, "b", 1)} out={out} kind="pop" y={474} size={74} color={WHITE} bump={1 + 0.15 * hit(g, w(6, "b", 2), 10)}>{"{맥락}은 단절"}</Head>
          <Head g={g} at={w(6, "d", 2)} kind="rise" y={382} size={80} color={WHITE}>Automation</Head>
          <Parts g={g} y={474} size={80} color={WHITE} parts={[{ t: "≠", at: w(6, "c", 3), chip: true, bump: 1 + 0.15 * hit(g, w(6, "d", 2), 10) }, { t: "Transformation", at: w(6, "c", 2) }]} />
        </>
      );
    },
  },

  // 07 해결책 — calm and ordered: the layers light up from the bottom to the top, a key word for each
  7: {
    kind: "band",
    cam: (g) => track(g - F(7), [[0, P(1.0, 0.5, 0.5)], [277, P(1.09, 0.57, 0.5), easeSine], [314, P(1.0, 0.5, 0.5), easeInOut], [T[7].to - F(7), P(1.035, 0.5, 0.5), linear]]),
    under: (g, p) => {
      const sweep = w(7, "f", 0), st = ramp(g, sweep, sweep + 44, easeInOut), gm = c(7, "g");
      return (
        <>
          {L7.slice(0, 4).map((l) => {
            const a = 1 - ramp(g, l.at, l.at + 9, easeOut);
            return a <= 0 ? null : <div key={l.k} style={{ position: "absolute", left: p.ox, top: p.oy, width: p.wi, height: p.hi, background: "rgba(196,186,180,0.66)", opacity: a * ramp(g, F(7) + 2, F(7) + 10), WebkitMaskImage: `radial-gradient(ellipse ${l.e[2] + 2}% ${l.e[3] + 1}% at ${l.e[0]}% ${l.e[1]}%, #000 62%, transparent 100%)`, maskImage: `radial-gradient(ellipse ${l.e[2] + 2}% ${l.e[3] + 1}% at ${l.e[0]}% ${l.e[1]}%, #000 62%, transparent 100%)` }} />;
          })}
          {L7.map((l, i) => {
            const [x, y] = p.P(l.e[0] / 100, l.e[1] / 100);
            return <Glow key={l.k} x={x} y={y} r={p.wi * 0.2} squash={0.5} alpha={0.85 * hit(g, l.at, 20) + (g >= l.at ? 0.16 + 0.12 * Math.sin(g * 0.1 + i * 0.9) : 0)} />;
          })}
          {st > 0 && st < 1 && <Glow x={p.P(0.68, 0)[0]} y={p.P(0, mix(0.95, 0.08, st))[1]} r={p.wi * 0.2} squash={0.45} alpha={0.6 * Math.sin(Math.PI * st)} />}
          <Glow x={p.P(0.68, 0.5)[0]} y={p.P(0, 0.5)[1]} r={p.wi * 0.34} alpha={0.5 * hit(g, gm + 8, 34)} />
        </>
      );
    },
    front: (g) => {
      const gm = c(7, "g"), away = ramp(g, gm, gm + 8, easeIn2);
      const chip = (l: (typeof L7)[number]) => (
        <span key={l.k} style={{ display: "inline-block", visibility: g < l.at ? "hidden" : "visible", transform: `scale(${(g < l.at ? 0 : spring(g, l.at, 0.3)).toFixed(4)})`, background: DARK, color: LIME, borderRadius: 22, padding: "9px 26px 13px", fontFamily: KR, fontWeight: 800, fontSize: 54, lineHeight: 1.1, letterSpacing: "-0.02em", boxShadow: "0 10px 26px rgba(20,20,10,0.2)" }}>{l.k}</span>
      );
      const row = (ls: typeof L7, y: number, dy: number) => <div style={{ position: "absolute", left: CX, top: y, transform: `translateX(-50%) translateY(${(dy * away).toFixed(1)}px) scale(${(1 - 0.3 * away).toFixed(4)})`, opacity: 1 - away, display: "flex", columnGap: 14, whiteSpace: "pre" }}>{ls.map(chip)}</div>;
      return (
        <>
          {away < 1 && g >= L7[0].at && row(L7.slice(0, 3), 386, 46)}
          {away < 1 && g >= L7[3].at && row(L7.slice(3), 484, -46)}
          <Head g={g} at={gm + 6} kind="settle" y={374} size={92}>Enterprise</Head>
          <Head g={g} at={gm + 12} kind="pop" y={482} size={92}>{"{Context Layer}"}</Head>
        </>
      );
    },
  },

  // 08 핵심 구조 — the peak: the shared context in the middle, every agent connected to it; waves, data both ways
  8: {
    kind: "stage", bg: LAYERS["8"].bg,
    stage: (g) => {
      const f0 = F(8), wv = w(8, "b", 1), k = g - f0;
      const hubS = spring(g, f0, 0.25) * (1 + 0.025 * Math.sin(k * 0.12) + 0.06 * hit(g, wv, 14));
      const ring = ramp(g, c(8, "b"), c(8, "b") + 14, easeOut);
      return (
        <div style={{ position: "absolute", inset: 0, transformOrigin: `${HUB[0]}px ${HUB[1]}px`, transform: `scale(${(1 + 0.045 * ramp(g, f0, T[8].to, easeSine)).toFixed(4)})` }}>
          <Glow x={HUB[0]} y={HUB[1]} r={430 + 30 * Math.sin(k * 0.1)} alpha={0.5 * ramp(g, f0, f0 + 10) + 0.12 * Math.sin(k * 0.1) + 0.3 * hit(g, wv, 24) + S8.reduce((a, s) => a + 0.22 * hit(g, s.at + 8, 14), 0)} />
          <svg width={W} height={1300} style={{ position: "absolute", left: 0, top: 0, overflow: "visible" }}>
            {[0, 1, 2, 3, 4, 5].map((j) => {
              const born = wv + j * 19, t = ramp(g, born, born + 52, easeOut);
              return g < born || t >= 1 ? null : <ellipse key={j} cx={HUB[0]} cy={HUB[1] + 40} rx={150 + 560 * t} ry={(150 + 560 * t) * 0.62} fill="none" stroke={LIME} strokeWidth={5 - 3 * t} opacity={0.75 * (1 - t)} />;
            })}
            {ring > 0 && <ellipse cx={HUB[0]} cy={HUB[1] + 6} rx={372 * (1.06 - 0.06 * ring)} ry={318 * (1.06 - 0.06 * ring)} fill="none" stroke={LIME} strokeWidth={4} strokeDasharray="3 17" strokeLinecap="round" strokeDashoffset={-k * 0.9} opacity={0.75 * ring} />}
            {S8.map((s, i) => {
              const pr = ramp(g, s.at, s.at + 10, easeOut);
              if (pr <= 0) return null;
              const [a, b, d] = s8line(g, i), dd = `M${a[0].toFixed(1)} ${a[1].toFixed(1)} Q${b[0].toFixed(1)} ${b[1].toFixed(1)} ${d[0].toFixed(1)} ${d[1].toFixed(1)}`;
              return (
                <g key={s.k}>
                  <path d={dd} pathLength={1} strokeDasharray={`${pr.toFixed(3)} 2`} fill="none" stroke={LIME} strokeWidth={14} strokeLinecap="round" opacity={0.35 + 0.3 * hit(g, s.at + 8, 12)} />
                  <path d={dd} pathLength={1} strokeDasharray={`${pr.toFixed(3)} 2`} fill="none" stroke="#F7FF9A" strokeWidth={5} strokeLinecap="round" style={{ filter: glowLine }} />
                </g>
              );
            })}
          </svg>
          {S8.map((s, i) => {
            const at = f0 + 2 + i * 3, [x, y] = s8pos(g, i), inn = ramp(g, at, at + 12, easeExpo);
            const ox = (x - HUB[0]) * 0.5 * (1 - inn), oy = (y - HUB[1]) * 0.5 * (1 - inn);
            return (
              <React.Fragment key={s.k}>
                <Glow x={x} y={y + 30} r={210} alpha={0.55 * hit(g, s.at + 8, 16)} />
                <Obj cut={cuts(3)[s.k]} x={x + ox} y={y + oy} k={0.58} alpha={ramp(g, at, at + 6)} s={1 + 0.06 * hit(g, s.at + 8, 10)} />
              </React.Fragment>
            );
          })}
          <Obj cut={cuts(8).hub} x={HUB[0]} y={HUB[1]} k={0.85} s={hubS} alpha={ramp(g, f0, f0 + 4)} />
          {S8.map((s, i) => {                                                               // data both ways: out to the agent, and back into the context
            if (g < s.at + 10) return null;
            const [a, b, d] = s8line(g, i), kk = g - s.at - 10;
            return (
              <React.Fragment key={s.k}>
                {[0, 1, 2].map((j) => { const t = (kk * 0.024 + j / 3) % 1; const [x, y] = quad(a, b, d, t); return <Dot key={`o${j}`} x={x} y={y} r={8} color="#FAFFC0" alpha={Math.min(1, t * 8, (1 - t) * 8)} />; })}
                {[0, 1].map((j) => { const t = 1 - ((kk * 0.018 + j / 2 + 0.27) % 1); const [x, y] = quad(a, b, d, t); return <Dot key={`i${j}`} x={x} y={y} r={5.5} color={WHITE} alpha={0.9 * Math.min(1, t * 8, (1 - t) * 8)} glow={8} />; })}
              </React.Fragment>
            );
          })}
        </div>
      );
    },
    front: (g) => (
      <>
        {g >= F(8) + 5 && (
          <div style={{ position: "absolute", left: HUB[0], top: 452, transform: `translateX(-50%) scale(${spring(g, F(8) + 5, 0.3).toFixed(4)})`, background: DARK, color: LIME, borderRadius: 22, padding: "10px 22px 14px", textAlign: "center", whiteSpace: "pre", fontFamily: KR, fontWeight: 800, fontSize: 38, lineHeight: 1.08, letterSpacing: "-0.02em", boxShadow: "0 12px 30px rgba(20,20,10,0.25)" }}>{"Enterprise\nContext"}</div>
        )}
        {S8.map((s, i) => {
          const [x, y] = s8pos(g, i), top = y < HUB[1], right = x > HUB[0];
          return <Chip key={s.k} g={g} at={s.at + 6} x={right ? 926 : x} y={top ? Math.max(360, y - 190) : Math.min(1150, y + 136)} anchor={right ? "right" : "center"} size={34}>{s.label}</Chip>;
        })}
      </>
    ),
    sheet: (g) => (
      <>
        <Head g={g} at={w(8, "b", 2)} kind="rise" y={1378} size={66} color={WHITE}>Shared Context.</Head>
        <Head g={g} at={w(8, "b", 3)} kind="rise" y={1462} size={66} color={LIME}>Connected Intelligence.</Head>
      </>
    ),
  },

  // 09 결론 — everyone together: a gentle crane up and pull out, the rising graph; then the final message (composition)
  9: {
    kind: "band",
    cam: (g) => track(g - F(9), [[0, P(1.15, 0.5, 0.7)], [80, P(1.0, 0.5, 0.5), easeInOut], [T[9].to - F(9), P(1.06, 0.5, 0.46), linear]]),
    under: (g, p) => {
      const A = p.P(0.45, 0.42), B = p.P(0.63, 0.37), D = p.P(0.728, 0.125);
      const runs = [w(9, "b", 0) + 12, w(9, "c", 0) + 6];
      const bars: Pt[] = [[0.575, 0.455], [0.64, 0.43], [0.715, 0.4]];
      return (
        <>
          <Glow x={p.P(0.5, 0)[0]} y={p.P(0, 0.3)[1]} r={p.wi * 0.36} squash={0.62} alpha={0.2 * ramp(g, F(9) + 40, F(9) + 80) * (1 + 0.4 * Math.sin(g * 0.09))} />
          {runs.map((r, j) => (
            <React.Fragment key={j}>
              {bars.map(([x, y], i) => <Glow key={i} x={p.P(x, 0)[0]} y={p.P(0, y)[1]} r={p.wi * 0.055} squash={1.5} alpha={0.9 * hit(g, r + i * 5, 16)} />)}
              {(() => { const t = ramp(g, r + 12, r + 34, easeInOut); const [x, y] = quad(A, B, D, t); return t > 0 && t < 1 ? <Glow x={x} y={y} r={p.wi * 0.075} alpha={Math.sin(Math.PI * t)} /> : null; })()}
              <Glow x={D[0]} y={D[1]} r={p.wi * 0.09} alpha={0.9 * hit(g, r + 33, 18)} />
            </React.Fragment>
          ))}
        </>
      );
    },
    front: (g) => {
      const at = w(9, "b", 0), no = w(9, "b", 3), s = ramp(g, no, no + 9, easeOut), end = c(9, "end");
      if (g < at || g >= end + 8) return null;
      const t = ramp(g, at, at + 11, easeExpo), o = 1 - ramp(g, end, end + 6);
      return (
        <>
          <div style={{ position: "absolute", left: CX, top: 388, transform: `translateX(-50%) translateY(${((1 - t) * 40).toFixed(1)}px)`, opacity: ramp(g, at, at + 5) * o * (1 - 0.5 * s), fontFamily: KR, fontWeight: 800, fontSize: 76, lineHeight: 1.15, letterSpacing: "-0.035em", color: DARK, whiteSpace: "pre" }}>
            Agent 만들기
            <div style={{ position: "absolute", left: "-3%", top: "54%", width: `${(106 * s).toFixed(1)}%`, height: 8, borderRadius: 4, background: DARK }} />
          </div>
          <div style={{ opacity: o }}><Head g={g} at={w(9, "c", 2)} kind="pop" y={482} size={84}>{"{맥락 설계}부터"}</Head></div>
        </>
      );
    },
  },
};
const easeIn2 = (t: number) => t * t;
