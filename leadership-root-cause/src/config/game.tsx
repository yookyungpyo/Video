// The game layer. All of it is drawn in code, on layers of its own above the pictures.
//   FX[n]     belongs to a place in the picture (cursor, red X, shields, magnifier, check marks …) and moves with
//             the camera
//   hudAt(g)  the state of the HUD: game mode, HP and TRUST gauges, the issue icon, the system line
// The gauges are a visual metaphor for the situation — they are not measured data and carry no numbers.
// Cue points are the narration's own (src/data/timing.json); scripts/build_audio.py puts the effects on the same ones.
import React from "react";
import { Img, interpolate, staticFile } from "remotion";
import { Fx, Placement } from "../components/Stage";
import { Glow, Ping, Sparkles } from "../components/Pixel";
import { IMAGES, LAST, SCENE_T, cue, sceneAt } from "../data";
import { GOLD, INK, MINT, RED, clamp, easeBack, easeInOut, easeOut, ramp, rand } from "../theme";

const RED_RGB = "255,77,94", MINT_RGB = "75,227,176";
const pop = (g: number, at: number, d = 8) => ({ opacity: interpolate(g, [at, at + 3], [0, 1], clamp), scale: interpolate(g, [at, at + d], [0.5, 1], { ...clamp, easing: easeBack }) });
const fade = (g: number, a: number, z: number, i = 6, o = 7) => interpolate(g, [a, a + i], [0, 1], clamp) * interpolate(g, [z - o, z], [1, 0], clamp);
/** a short camera jolt that dies away */
const jolt = (g: number, at: number, amp: number, life = 5): [number, number] => {
  if (g < at) return [0, 0];
  const k = amp * Math.exp(-(g - at) / life);
  return [k * (rand(g * 1.7 + at) - 0.5) * 2, k * (rand(g * 2.3 + at + 9) - 0.5) * 2];
};
const add = (a: [number, number], b: [number, number]): [number, number] => [a[0] + b[0], a[1] + b[1]];

// ── cue points shared with the sound ──────────────────────────────────────────────────────────────────────
export const CUES = {
  denyX: () => cue(2, 0) + 9,                                  // the red X lands on "culprit"
  select: () => cue(2, 1) + 1,                                 // the cursor selects "cause"
  hits: () => [cue(4, 0), cue(4, 1), cue(4, 2)],               // three questions
  shields: () => [0, 1, 2].map((i) => cue(5, 2) + 3 + i * 5),
  hide: () => cue(6, 2) + 8,
  magnify: () => cue(7, 1) + 2,
  bulb: () => cue(8, 3) + 3,
  questClear: () => SCENE_T[8].voiceEnd + 1,
  scale: () => [cue(9, 1) + 2, cue(9, 2) + 2],
  checks: () => [cue(10, 2) + 2, Math.round((cue(10, 2) + cue(10, 3)) / 2), cue(10, 3) + 3],
  stageClear: () => SCENE_T[LAST].voiceEnd + 5,
};

// ── small pixel graphics ──────────────────────────────────────────────────────────────────────────────────
/** corner brackets around a box: the selection cursor of the game */
const Brackets: React.FC<{ x0: number; y0: number; x1: number; y1: number; color: string; a?: number; grow?: number; len?: number }> = ({ x0, y0, x1, y1, color, a = 1, grow = 0, len = 30 }) => {
  const T = 7;
  const c = (left: boolean, top: boolean): React.CSSProperties => ({ position: "absolute", width: len, height: len, [left ? "left" : "right"]: 0, [top ? "top" : "bottom"]: 0,
    [`border${top ? "Top" : "Bottom"}`]: `${T}px solid ${color}`, [`border${left ? "Left" : "Right"}`]: `${T}px solid ${color}`, filter: `drop-shadow(3px 3px 0 ${INK})` } as React.CSSProperties);
  return (
    <div style={{ position: "absolute", left: x0 - grow, top: y0 - grow, width: x1 - x0 + 2 * grow, height: y1 - y0 + 2 * grow, opacity: a }}>
      <div style={c(true, true)} /><div style={c(false, true)} /><div style={c(true, false)} /><div style={c(false, false)} />
    </div>
  );
};
/** the arrow cursor */
const Cursor: React.FC<{ x: number; y: number; size?: number }> = ({ x, y, size = 64 }) => (
  <svg width={size} height={size} viewBox="0 0 16 16" shapeRendering="crispEdges" style={{ position: "absolute", left: x, top: y, filter: `drop-shadow(3px 3px 0 rgba(7,6,26,0.7))` }}>
    <polygon points="1,1 1,13 4,10 6,15 9,14 7,9 11,9" fill="#fff" stroke={INK} strokeWidth={1.2} strokeLinejoin="miter" />
  </svg>
);
const BigX: React.FC<{ x: number; y: number; size: number; g: number; at: number }> = ({ x, y, size, g, at }) => {
  if (g < at) return null;
  const t = interpolate(g, [at, at + 6], [2.2, 1], { ...clamp, easing: easeOut });
  return (
    <svg width={size} height={size} viewBox="0 0 20 20" shapeRendering="crispEdges" style={{ position: "absolute", left: x - size / 2, top: y - size / 2, transform: `scale(${t}) rotate(${(t - 1) * -14}deg)`, opacity: interpolate(g, [at, at + 2], [0, 1], clamp), filter: `drop-shadow(0 0 12px ${RED})` }}>
      <path d="M3 5 L5 3 L10 8 L15 3 L17 5 L12 10 L17 15 L15 17 L10 12 L5 17 L3 15 L8 10 Z" fill={RED} stroke={INK} strokeWidth={1.2} strokeLinejoin="miter" />
    </svg>
  );
};
const Shield: React.FC<{ x: number; y: number; size: number; g: number; at: number }> = ({ x, y, size, g, at }) => {
  if (g < at) return null;
  const t = pop(g, at, 9);
  return (
    <svg width={size} height={size * 1.15} viewBox="0 0 20 23" shapeRendering="crispEdges" style={{ position: "absolute", left: x - size / 2, top: y - size * 0.55, opacity: t.opacity * (0.82 + 0.1 * Math.sin(g * 0.3)), transform: `scale(${t.scale})`, filter: "drop-shadow(0 0 14px rgba(127,212,255,0.9))" }}>
      <path d="M10 1 L18 4 L18 11 L16 16 L13 20 L10 22 L7 20 L4 16 L2 11 L2 4 Z" fill="rgba(127,212,255,0.3)" stroke="#BDEBFF" strokeWidth={1.6} strokeLinejoin="miter" />
      <path d="M10 5 L10 18 M5 10 L15 10" stroke="#EAF8FF" strokeWidth={1.6} />
    </svg>
  );
};

// ───────────────────────────────────────────── in the picture ─────────────────────────────────────────────
const CHECKS: [number, number, number, number][] = [[0.435, 0.33, 0.525, 0.53], [0.575, 0.3, 0.675, 0.52], [0.75, 0.26, 0.865, 0.5]];

export const FX: Record<number, (g: number) => Fx> = {
  // 01 — the alarm: the screen jolts, the monitor's warning light blinks
  1: (g) => {
    const blink = Math.floor(g / 7) % 2 === 0 ? 1 : 0.25;
    return { shake: add(jolt(g, 5, 16, 4), jolt(g, 16, 10, 4)), overlay: (p: Placement) => {
      const [x, y] = p.P(0.33, 0.55);
      return (
        <>
          <Glow x={x} y={y} r={0.24 * p.wi} a={0.55 * blink} color={RED_RGB} />
          <div style={{ position: "absolute", inset: 0, background: RED, mixBlendMode: "screen", opacity: 0.22 * interpolate(g, [4, 8, 20, 30], [0, 1, 0.5, 0], clamp) * blink }} />
        </>
      );
    } };
  },
  // 02 — two options: a red X on "who", the cursor walks to the gears and selects them
  2: (g) => ({ overlay: (p: Placement) => {
    const [dx, dy] = p.P(0.335, 0.52);
    const sel = CUES.select();
    const k = ramp(g, sel - 14, sel - 1, easeInOut);
    const from = p.P(0.2, 0.55), to = p.P(0.74, 0.5);
    const [cx, cy] = [from[0] + (to[0] - from[0]) * k, from[1] + (to[1] - from[1]) * k - 30 * Math.sin(Math.PI * k)];
    const [ax, ay] = p.P(0.585, 0.02), [bx, by] = p.P(0.975, 0.66);
    const on = g >= sel;
    return (
      <>
        <div style={{ position: "absolute", left: p.P(0.04, 0)[0], top: 0, width: 0.4 * p.wi, height: 0.7 * p.hi, background: "rgba(7,6,26,0.45)", opacity: ramp(g, CUES.denyX(), CUES.denyX() + 8) }} />
        <BigX x={dx} y={dy} size={0.2 * p.wi} g={g} at={CUES.denyX()} />
        {on && <Glow x={(ax + bx) / 2} y={(ay + by) / 2} r={0.3 * p.wi} a={0.3 + 0.12 * Math.sin((g - sel) * 0.3)} color={MINT_RGB} />}
        {on && <Brackets x0={ax} y0={ay} x1={bx} y1={by} color={MINT} grow={(1 - pop(g, sel, 7).scale) * 50 + 4 * Math.sin(g * 0.35)} len={38} />}
        <Ping x={(ax + bx) / 2} y={(ay + by) / 2} t={(g - sel) / 16} size={0.2 * p.wi} color={MINT} />
        {g >= SCENE_T[2].from + 6 && <Cursor x={cx} y={cy + (on ? 3 * Math.sin(g * 0.4) : 0)} />}
      </>
    );
  } }),
  // 03 — a complaint call: the warning on the monitor pulses, the picture trembles
  3: (g) => {
    const { from } = SCENE_T[3];
    return { shake: [1.6 * Math.sin(g * 2.1), 1.2 * Math.sin(g * 2.9 + 1)], overlay: (p: Placement) => {
      const [x, y] = p.P(0.79, 0.66);
      return (
        <>
          <Glow x={x} y={y} r={0.2 * p.wi} a={0.4 + 0.3 * Math.sin((g - from) * 0.5)} color={RED_RGB} />
          {[0, 1].map((j) => <Ping key={j} x={x} y={y} t={(((g - from - j * 12) % 24) + 24) % 24 / 24} size={0.14 * p.wi} color={RED} />)}
        </>
      );
    } };
  },
  // 04 — who? who? why? — every question hits the picture; a red warning frame comes on
  4: (g) => {
    const hits = CUES.hits();
    const shake = hits.reduce((s, h) => add(s, jolt(g, h, 18, 4)), [0, 0] as [number, number]);
    const flash = Math.max(...hits.map((h) => (g >= h ? Math.exp(-(g - h) / 4) : 0)));
    return { shake, overlay: () => (
      <>
        <div style={{ position: "absolute", inset: 0, background: RED, mixBlendMode: "screen", opacity: 0.3 * flash }} />
        <div style={{ position: "absolute", inset: 0, boxShadow: `inset 0 0 0 ${8}px ${RED}, inset 0 0 70px 10px rgba(255,40,60,${0.35 + 0.3 * flash})`, opacity: 0.55 + 0.45 * Math.abs(Math.sin(g * 0.25)) }} />
      </>
    ) };
  },
  // 05 — everyone raises a guard
  5: (g) => ({ overlay: (p: Placement) => {
    const at = CUES.shields();
    const spots: [number, number][] = [[0.2, 0.72], [0.53, 0.76], [0.84, 0.7]];
    return (
      <>
        <div style={{ position: "absolute", inset: 0, boxShadow: "inset 0 0 90px 10px rgba(255,40,60,0.28)" }} />
        {spots.map(([sx, sy], i) => { const [x, y] = p.P(sx, sy); return <React.Fragment key={i}><Ping x={x} y={y} t={(g - at[i]) / 14} size={0.11 * p.wi} color="#BDEBFF" /><Shield x={x} y={y} size={0.13 * p.wi} g={g} at={at[i]} /></React.Fragment>; })}
      </>
    );
  } }),
  // 06 — hidden, not solved: the room gets darker and the warning mark sinks into the dark
  6: (g) => {
    const { from, to } = SCENE_T[6];
    const k = ramp(g, from, to, easeInOut);
    const gone = ramp(g, CUES.hide() - 6, CUES.hide() + 26, easeInOut);
    return { filter: `brightness(${(1 - 0.34 * k).toFixed(3)}) saturate(${(1 - 0.3 * k).toFixed(3)})`, overlay: (p: Placement) => {
      const [x, y] = p.P(0.69, 0.72);
      return (
        <>
          <div style={{ position: "absolute", inset: -40, background: `radial-gradient(ellipse ${0.5 * p.wi}px ${0.75 * p.hi}px at ${x}px ${y}px, rgba(0,0,0,0) 40%, rgba(0,0,0,${(0.55 * k).toFixed(3)}) 100%)` }} />
          <div style={{ position: "absolute", left: x - 0.09 * p.wi, top: y - 0.2 * p.hi, width: 0.18 * p.wi, height: 0.4 * p.hi, background: `radial-gradient(ellipse at center, rgba(8,7,22,${(0.8 * gone).toFixed(3)}) 20%, rgba(8,7,22,0) 70%)` }} />
        </>
      );
    } };
  },
  // 07 — cause mode: selection brackets on the step that failed; the magnifying glass on the board shows it enlarged
  7: (g) => ({ overlay: (p: Placement) => {
    const at = CUES.magnify();
    const [nx, ny] = [0.652, 0.445];                               // the crossed-out step
    const [x, y] = p.P(nx, ny);
    const [ax, ay] = p.P(0.558, 0.34), [bx, by] = p.P(0.735, 0.545);
    const t = pop(g, at + 8, 10);
    const R = 0.092 * p.wi, Z = 1.75;
    const [lx, ly] = p.P(0.775, 0.235);                            // over the glass of the magnifier drawn on the board
    return (
      <>
        {g >= at && <Brackets x0={ax} y0={ay} x1={bx} y1={by} color={MINT} grow={(1 - pop(g, at, 7).scale) * 40 + 3 * Math.sin(g * 0.35)} len={24} />}
        <Ping x={x} y={y} t={(g - at) / 16} size={0.12 * p.wi} color={MINT} />
        {g >= at + 8 && (
          <div style={{ position: "absolute", left: lx - R, top: ly - R, width: 2 * R, height: 2 * R, transform: `scale(${t.scale})`, opacity: t.opacity }}>
            <div style={{ position: "absolute", left: R * 1.6, top: R * 1.6, width: R * 0.85, height: 18, background: INK, border: `3px solid ${MINT}`, transformOrigin: "left center", transform: "rotate(45deg)", boxSizing: "border-box" }} />
            <div style={{ position: "absolute", inset: 0, borderRadius: "50%", overflow: "hidden", border: `8px solid ${INK}`, boxSizing: "border-box", boxShadow: `0 0 0 5px ${MINT}, 0 0 26px rgba(${MINT_RGB},0.7)`, background: "#fff" }}>
              <Img src={staticFile(IMAGES[7].file)} style={{ position: "absolute", width: p.wi * Z, height: p.hi * Z, maxWidth: "none", left: R - 8 - nx * p.wi * Z, top: R - 8 - ny * p.hi * Z }} />
            </div>
          </div>
        )}
      </>
    );
  } }),
  // 08 — the idea: the bulb lights up
  8: (g) => {
    const at = CUES.bulb();
    const k = ramp(g, at, at + 8, easeOut);
    return { overlay: (p: Placement) => {
      const [x, y] = p.P(0.552, 0.2);
      return (
        <>
          <Glow x={x} y={y} r={0.22 * p.wi} a={k * (0.6 + 0.18 * Math.sin((g - at) * 0.3)) + 0.5 * fade(g, at, at + 12, 2, 10)} />
          <Ping x={x} y={y} t={(g - at) / 16} size={0.15 * p.wi} />
          <Sparkles g={g} x={x} y={y} spread={[0.3 * p.wi, 0.2 * p.hi]} count={16} seed={31} strength={k} rise={90} />
        </>
      );
    } };
  },
  // 09 — the two pans of the scale, one after the other; nothing else moves
  9: (g) => ({ overlay: (p: Placement) => {
    const [a, b] = CUES.scale();
    const pans: [number, number, number, number, number, string, string][] = [[0.365, 0.2, 0.565, 0.66, a, RED, RED_RGB], [0.69, 0.2, 0.905, 0.66, b, MINT, MINT_RGB]];
    return (
      <>
        {pans.map(([x0, y0, x1, y1, at, col, rgb], i) => {
          if (g < at) return null;
          const [ax, ay] = p.P(x0, y0), [bx, by] = p.P(x1, y1);
          return (
            <React.Fragment key={i}>
              <Glow x={(ax + bx) / 2} y={(ay + by) / 2} r={0.17 * p.wi} a={0.3 * fade(g, at, at + 40, 3, 30) + 0.1} color={rgb} />
              <Brackets x0={ax} y0={ay} x1={bx} y1={by} color={col} grow={(1 - pop(g, at, 7).scale) * 40} len={26} />
            </React.Fragment>
          );
        })}
      </>
    );
  } }),
  // 10 — the new process: the three checks switch on one by one, the gear turns
  10: (g) => ({ overlay: (p: Placement) => {
    const at = CUES.checks();
    const [gx, gy] = p.P(0.622, 0.135);
    const R = 0.062 * p.wi;
    return (
      <>
        <svg width={R * 2.6} height={R * 2.6} viewBox="-50 -50 100 100" style={{ position: "absolute", left: gx - R * 1.3, top: gy - R * 1.3, transform: `rotate(${g * 2.2}deg)`, opacity: 0.9 }}>
          <circle r={44} fill="none" stroke={MINT} strokeWidth={5} strokeDasharray="14 9.03" />
        </svg>
        {CHECKS.map(([x0, y0, x1, y1], i) => {
          const [ax, ay] = p.P(x0, y0), [bx, by] = p.P(x1, y1);
          const k = ramp(g, at[i], at[i] + 4);
          return (
            <React.Fragment key={i}>
              <div style={{ position: "absolute", left: ax - 4, top: ay - 4, width: bx - ax + 8, height: by - ay + 8, background: "rgba(214,216,232,0.86)", opacity: 1 - k }} />
              <Glow x={(ax + bx) / 2} y={(ay + by) / 2} r={(bx - ax) * 1.3} a={0.75 * fade(g, at[i], at[i] + 16, 2, 13) + 0.12 * k} color={MINT_RGB} />
              <Ping x={(ax + bx) / 2} y={(ay + by) / 2} t={(g - at[i]) / 15} size={(bx - ax) * 1.1} color={MINT} />
            </React.Fragment>
          );
        })}
        <Sparkles g={g} x={p.P(0.64, 0.4)[0]} y={p.P(0.64, 0.4)[1]} spread={[0.24 * p.wi, 0.2 * p.hi]} count={18} seed={55} strength={ramp(g, at[2], at[2] + 10)} rise={80} color={MINT_RGB} />
      </>
    );
  } }),
};

// ───────────────────────────────────────────────── HUD state ────────────────────────────────────────────────
export type Mode = "issue" | "blame" | "cause";
export type HudState = {
  scene: number; mode: Mode; accent: string;
  hp: number; trust: number; hpJolt: number; trustJolt: number;
  issue: { kind: "warn" | "found" | "solved"; a: number };
  ticker: { text: string; from: number; color: string };
};
const TICKER: Record<number, (n: number) => [number, string, string][]> = {
  1: (n) => [[SCENE_T[n].from + 6, "WARNING! ISSUE DETECTED", RED]],
  2: (n) => [[SCENE_T[n].from + 4, "SELECT: CULPRIT / CAUSE ?", GOLD], [CUES.select(), "CAUSE SELECTED!", MINT]],
  3: (n) => [[SCENE_T[n].from + 4, "INCOMING CALL: CLIENT", RED]],
  4: (n) => [[SCENE_T[n].from + 2, "BLAME MODE: ON", RED], [cue(4, 2) + 12, "TEAM HP DOWN!", RED]],
  5: (n) => [[SCENE_T[n].from + 4, "TRUST DOWN...", RED], [CUES.shields()[0], "GUARD UP! GUARD UP!", "#BDEBFF"]],
  6: (n) => [[SCENE_T[n].from + 4, "NEXT ISSUE...", DIMC], [CUES.hide(), "HIDDEN. NOT SOLVED.", RED]],
  7: (n) => [[SCENE_T[n].from + 2, "MODE CHANGE!", MINT], [CUES.magnify(), "CAUSE MODE: ANALYZING...", MINT]],
  8: (n) => [[SCENE_T[n].from + 4, "CAUSE FOUND", MINT], [CUES.bulb(), "QUEST CLEAR! TRUST UP", GOLD]],
  9: (n) => [[SCENE_T[n].from + 4, "BLAME != SOLVE", GOLD]],
  10: (n) => [[SCENE_T[n].from + 4, "PROCESS UPDATED", MINT], [CUES.checks()[2], "NO MORE REPEAT", MINT]],
};
const DIMC = "#8E8AB5";

export const hudAt = (g: number): HudState => {
  const scene = sceneAt(g);
  const mode: Mode = scene <= 3 ? "issue" : scene <= 6 ? "blame" : "cause";
  const hits = CUES.hits();
  // HP: full → a dent when the issue lands → three blows → recovers with the solution → full at the end
  let hp = 1 - 0.12 * ramp(g, cue(3, 1), cue(3, 1) + 10);
  hits.forEach((h) => { hp -= 0.21 * ramp(g, h + 2, h + 9, easeOut); });
  hp += 0.5 * ramp(g, CUES.bulb() + 4, CUES.bulb() + 34, easeOut) + (1 - 0.75) * ramp(g, CUES.checks()[2], CUES.checks()[2] + 16, easeOut);
  // TRUST: full → drains while people defend themselves → a little more when things get hidden → recovers
  let trust = 1 - 0.62 * ramp(g, cue(5, 0) + 4, SCENE_T[5].voiceEnd, easeInOut) - 0.2 * ramp(g, CUES.hide(), CUES.hide() + 24);
  trust += 0.7 * ramp(g, CUES.bulb() + 10, CUES.bulb() + 44, easeOut) + 0.12 * ramp(g, CUES.checks()[2], CUES.checks()[2] + 16, easeOut);
  const hpJolt = Math.max(...hits.map((h) => (g >= h ? Math.exp(-(g - h) / 5) : 0)));
  const trustJolt = scene === 5 ? 0.35 + 0.25 * Math.sin(g * 0.9) : 0;
  const issue: HudState["issue"] = g >= CUES.bulb() ? { kind: "solved", a: 1 }
    : g >= CUES.magnify() ? { kind: "found", a: 1 }
    : scene === 7 ? { kind: "warn", a: 0 }
    : { kind: "warn", a: (1 - ramp(g, CUES.hide() - 4, CUES.hide() + 30)) * (scene <= 3 ? (Math.floor(g / 9) % 2 === 0 ? 1 : 0.35) : 1) };
  const list = TICKER[scene](scene);
  let cur = list[0];
  for (const e of list) if (g >= e[0]) cur = e;
  return { scene, mode, accent: mode === "cause" ? MINT : RED, hp: Math.max(0.06, Math.min(1, hp)), trust: Math.max(0.06, Math.min(1, trust)), hpJolt, trustJolt, issue, ticker: { text: cur[1], from: cur[0], color: cur[2] } };
};
