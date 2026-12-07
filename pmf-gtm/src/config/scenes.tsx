import React from "react";
import { SCENE_T, word } from "../data";
import { Arrow, Box, Burst, K, Mini, Placement, Pose, SpeedLines, Sticker, track } from "../components/Comic";
import { CREAM, INK, KEYS, ORANGE, PANEL, PAPER, SANS, TEAL, easeBack, easeExpo, easeInOut, easeOut, hit, linear, pop, ramp } from "../theme";

// What every scene does, in one place:
//   cam    where the camera is inside the panel
//   box    how the panel itself moves (shake, rock, pressure)
//   fx     what is drawn over the picture, inside the panel (light, lines, stamps)
//   keys   the keywords under the panel — they land on the word the narrator says: word(scene, index)
// The narration subtitle (the caption box) is not here: it comes from src/data/script.json → timing.json.
// g is the global frame.
const S = SCENE_T;
const P = (z: number, x: number, y: number): Pose => ({ z, x, y });
const Y = KEYS.top;
export type SceneCfg = {
  shadow: string;
  tag?: "PMF" | "GTM";
  cam: (g: number) => Pose;
  box?: (g: number) => Partial<Box>;
  filter?: (g: number) => string | undefined;
  fx?: (g: number, p: Placement) => React.ReactNode;
  keys: (g: number) => React.ReactNode;
};

/** something at a place on the page */
const At: React.FC<{ x: number; y: number; children: React.ReactNode }> = ({ x, y, children }) => <div style={{ position: "absolute", left: x, top: y }}>{children}</div>;
/** shake of the panel on a hit */
const shake = (g: number, ...hits: number[]): Partial<Box> => {
  const k = Math.max(0, ...hits.map((h) => hit(g, h, 9)));
  return { x: PANEL.x + 16 * k * Math.sin(g * 2.3), y: PANEL.y + 11 * k * Math.cos(g * 2.9) };
};
/** a word that slides in from the side (dir −1 = from the left) */
const slideX = (g: number, at: number, dir: number, dist = 620) => dir * dist * (1 - ramp(g, at, at + 7, easeExpo));

// ------------------------------------------------------------------ PMF / GTM blocks ----
/** The title card of a section. Same build for both: PMF in deep teal, GTM in orange. */
export const TitleCard: React.FC<{ g: number; at: number; kind: "PMF" | "GTM"; cross?: boolean }> = ({ g, at, kind, cross }) => {
  if (g < at) return null;
  const pmf = kind === "PMF";
  const s = cross ? 1 : 2.3 - 1.3 * ramp(g, at, at + 6, easeExpo);
  const x = cross ? 1150 * (1 - ramp(g, at, at + 9, easeBack)) : 0;
  return (
    <div style={{ position: "absolute", left: 56 + x, top: Y - 2, width: 874, height: 258, transform: `rotate(-2deg) scale(${s.toFixed(4)})`, opacity: ramp(g, at, at + 2), filter: cross && g < at + 6 ? "blur(3px)" : undefined }}>
      <div style={{ position: "absolute", left: 14, top: 14, width: "100%", height: "100%", background: INK }} />
      <div style={{ position: "absolute", inset: 0, background: pmf ? TEAL : ORANGE, border: `8px solid ${INK}`, boxSizing: "border-box",
        backgroundImage: `radial-gradient(circle, ${pmf ? "rgba(255,248,230,0.16)" : "rgba(23,19,15,0.14)"} 3px, transparent 3.6px)`, backgroundSize: "20px 20px" }} />
      <div style={{ position: "absolute", left: 30, top: 38 }}><K size={156} fill={PAPER} spacing="0.01em">{kind}</K></div>
      <div style={{ position: "absolute", left: 446, top: 44, fontFamily: SANS, fontWeight: 800, fontSize: 42, color: pmf ? PAPER : INK, letterSpacing: "-0.01em", whiteSpace: "pre", opacity: ramp(g, at + 6, at + 10) }}>{pmf ? "Product-Market Fit" : "Go-to-Market"}</div>
      <div style={{ position: "absolute", left: 440, top: 118 }}><Sticker size={52} bg={PAPER} rot={1.5} scale={pop(g, at + 10)} origin="left center">{pmf ? "기획하는 능력" : "판매하는 능력"}</Sticker></div>
    </div>
  );
};
/** Four numbered caption panels that arrive one after another (2 × 2); the last one gets the check. */
const Steps: React.FC<{ g: number; items: [string, number][]; color: string; done: number }> = ({ g, items, color, done }) => (
  <>
    {items.map(([label, at], i) => {
      const x = 56 + (i % 2) * 446, y = Y + Math.floor(i / 2) * 132;
      const s = pop(g, at, 1.2);
      if (g < at) return null;
      const dark = color === TEAL;
      return (
        <div key={i} style={{ position: "absolute", left: x, top: y, width: 428, height: 112, transform: `rotate(${i % 2 ? 1 : -1}deg) scale(${s.toFixed(4)})`, transformOrigin: "left center" }}>
          <div style={{ position: "absolute", left: 8, top: 8, width: "100%", height: "100%", background: INK }} />
          <div style={{ position: "absolute", inset: 0, background: i === 3 && g >= done ? color : PAPER, border: `6px solid ${INK}`, boxSizing: "border-box" }} />
          <div style={{ position: "absolute", left: 14, top: 22, width: 62, height: 62, borderRadius: "50%", background: color, border: `5px solid ${INK}`, boxSizing: "border-box", fontFamily: SANS, fontWeight: 800, fontSize: 38, lineHeight: "50px", textAlign: "center", color: dark ? PAPER : INK }}>{i + 1}</div>
          <div style={{ position: "absolute", left: 88, top: 0, height: 112, display: "flex", alignItems: "center", fontFamily: SANS, fontWeight: 800, fontSize: 40, letterSpacing: "-0.03em", whiteSpace: "pre", color: i === 3 && g >= done && dark ? PAPER : INK }}>{label}</div>
        </div>
      );
    })}
    {g >= done && (
      <>
        <Burst cx={56 + 446 + 380} cy={Y + 132 + 20} r={62} fill={color === TEAL ? ORANGE : TEAL} scale={pop(g, done, 1.3)} rot={g * 0.6} points={12} />
        <At x={56 + 446 + 352} y={Y + 132 - 22}><K size={70} fill={PAPER} scale={pop(g, done + 2, 1.3)}>✓</K></At>
      </>
    )}
  </>
);
/** light that pulses at a point of the picture */
const glow = (p: Placement, x: number, y: number, r: number, a: number, color = "#FFE2A8") => {
  if (a <= 0.01) return null;
  const [cx, cy] = p.P(x, y);
  const rr = r * p.wi;
  return <div style={{ position: "absolute", left: cx - rr, top: cy - rr, width: rr * 2, height: rr * 2, borderRadius: "50%", mixBlendMode: "screen", opacity: Math.min(1, a), background: `radial-gradient(circle, ${color} 0%, ${color}88 35%, transparent 70%)` }} />;
};
/** a ring that opens around a point and fades (t 0 → 1) */
const ring = (p: Placement, x: number, y: number, r: number, t: number, color = ORANGE, w = 12) => {
  if (t <= 0 || t >= 1) return null;
  const [cx, cy] = p.P(x, y);
  const rr = r * p.wi * (0.3 + 0.8 * easeOut(t));
  return <div style={{ position: "absolute", left: cx - rr, top: cy - rr, width: rr * 2, height: rr * 2, borderRadius: "50%", border: `${(w * (1 - t) + 3).toFixed(1)}px solid ${color}`, boxSizing: "border-box", opacity: 1 - t * t }} />;
};

// ------------------------------------------------------------------ the scenes ----
const w1 = (i: number) => word(1, i), w2 = (i: number) => word(2, i), w3 = (i: number) => word(3, i), w4 = (i: number) => word(4, i), w5 = (i: number) => word(5, i), w6 = (i: number) => word(6, i);
const w7 = (i: number) => word(7, i), w8 = (i: number) => word(8, i), w9 = (i: number) => word(9, i), w10 = (i: number) => word(10, i), w11 = (i: number) => word(11, i), w12 = (i: number) => word(12, i);
const MINIS4: [number[], number, number, number, number][] = [   // crop, x, y, width, tilt
  [[0.02, 0.24, 0.27, 0.56], 30, Y - 6, 172, -5], [[0.27, 0.1, 0.5, 0.42], 60, Y + 138, 150, 4], [[0.57, 0.1, 0.83, 0.44], 726, Y - 8, 160, 5],
  [[0.76, 0.28, 1.0, 0.62], 892, Y + 22, 158, -6], [[0.0, 0.6, 0.24, 1.0], 764, Y + 136, 142, -4], [[0.78, 0.64, 1.0, 1.0], 912, Y + 150, 140, 6]];

export const CFG: Record<number, SceneCfg> = {
  // 01  공급 vs 수요 — a punch zoom on the first frame; the two words run into each other
  1: {
    shadow: TEAL,
    cam: (g) => track(g, [[0, P(1.0, 0.5, 0.5)], [8, P(1.4, 0.44, 0.38), easeExpo], [w1(5), P(1.48, 0.45, 0.38), linear], [w1(6) + 7, P(1.12, 0.6, 0.4), easeInOut], [S[1].to, P(1.07, 0.58, 0.42), linear]]),
    box: (g) => ({ ...shake(g, 0, w1(1), w1(6) + 3), scale: 1 + 0.06 * hit(g, 0, 8) }),
    fx: (g, p) => <SpeedLines cx={p.P(0.44, 0.4)[0]} cy={p.P(0.44, 0.4)[1]} w={p.w} h={p.h} g={g} alpha={0.5 - 0.3 * ramp(g, 20, 70) + 0.3 * hit(g, w1(6) + 3, 14)} />,
    keys: (g) => {
      const clash = w1(6) + 3;
      return (
        <>
          <Burst cx={214} cy={Y + 112} r={196} fill={PAPER} scale={pop(g, w1(2), 1.1)} rot={g * 0.5} points={16} />
          <At x={70 + slideX(g, w1(1), -1)} y={Y + 26}><K size={156} fill={ORANGE} alpha={g >= w1(1) ? 1 : 0} scale={1 + 0.1 * hit(g, w1(2), 10)}>공급</K></At>
          {g >= w1(3) && g < w1(6) && <div style={{ position: "absolute", left: 600, top: Y + 60, fontFamily: SANS, fontWeight: 800, fontSize: 104, color: "transparent", WebkitTextStroke: `5px ${TEAL}`, opacity: 0.5 * ramp(g, w1(3), w1(3) + 8), transform: `rotate(4deg) scale(${(0.9 + 0.05 * Math.sin(g / 5)).toFixed(3)})` }}>수요?</div>}
          <At x={512 + slideX(g, w1(6), 1)} y={Y + 26}><K size={156} fill={TEAL} alpha={g >= w1(6) ? 1 : 0}>수요</K></At>
          <Burst cx={446} cy={Y + 118} r={78} fill={INK} stroke={PAPER} sw={5} scale={pop(g, clash, 1.4)} rot={-g * 0.8} points={10} inner={0.6} />
          <At x={404} y={Y + 86}><K size={56} fill={PAPER} sw={0} shadow={0} scale={pop(g, clash + 1, 1.4)}>VS</K></At>
          <At x={818} y={Y + 10}><K size={150} fill={ORANGE} rot={10} scale={pop(g, w1(8) + 4, 1.1)} origin="center bottom">?</K></At>
        </>
      );
    },
  },
  // 02  time and cost fall — a fast pan along the conveyor; the same box again and again
  2: {
    shadow: TEAL,
    cam: (g) => track(g, [[S[2].from, P(1.5, 0.26, 0.4)], [S[2].from + 16, P(1.5, 0.48, 0.52), easeOut], [S[2].to, P(1.5, 0.76, 0.68), linear]]),
    keys: (g) => {
      const f = S[2].from;
      return (
        <>
          {Array.from({ length: 9 }, (_, k) => {
            const born = f + 4 + k * 13;
            const x = -150 + (g - born) * 9.2;
            return g >= born && x < 1100 ? <Mini key={k} n={2} crop={[0.6, 0.6, 0.87, 0.99]} x={x} y={Y - 6 + 4 * Math.sin((g + k * 9) / 3)} w={112} rot={-3 + 6 * ((k * 37) % 5) / 5} scale={pop(g, born, 1.6)} shadow={ORANGE} /> : null;
          })}
          <At x={70} y={Y + 140 - 70 * (1 - ramp(g, w2(2), w2(2) + 6, easeBack))}><K size={104} fill={TEAL} alpha={g >= w2(2) ? 1 : 0}>시간</K></At>
          <Arrow x0={316} y0={Y + 132} x1={316} y1={Y + 250} t={ramp(g, w2(2) + 3, w2(2) + 11, easeOut)} color={TEAL} width={30} />
          <At x={486} y={Y + 140 - 70 * (1 - ramp(g, w2(4), w2(4) + 6, easeBack))}><K size={104} fill={ORANGE} alpha={g >= w2(4) ? 1 : 0}>비용</K></At>
          <Arrow x0={732} y0={Y + 132} x1={732} y1={Y + 250} t={ramp(g, w2(4) + 3, w2(4) + 11, easeOut)} color={ORANGE} width={30} />
        </>
      );
    },
  },
  // 03  limited customers — a spotlight on the few; three words, then the stamp
  3: {
    shadow: INK,
    cam: (g) => track(g, [[S[3].from, P(1.0, 0.5, 0.5)], [S[3].to, P(1.18, 0.56, 0.44), linear]]),
    fx: (g, p) => {
      const [cx, cy] = p.P(0.72, 0.38);
      const r = 1000 - 760 * ramp(g, S[3].from + 4, S[3].from + 26, easeOut) + 14 * Math.sin(g / 6);
      return (
        <>
          <div style={{ position: "absolute", inset: 0, background: `radial-gradient(circle ${r.toFixed(0)}px at ${cx.toFixed(0)}px ${cy.toFixed(0)}px, transparent 0%, transparent 62%, rgba(12,9,6,0.8) 100%)` }} />
          {glow(p, 0.72, 0.38, 0.2, 0.25 + 0.2 * Math.sin(g / 5) ** 2)}
        </>
      );
    },
    keys: (g) => (
      <>
        {([["시간", 60, -4, 2], ["관심", 318, 3, 3], ["구매력", 576, -2, 4]] as [string, number, number, number][]).map(([t, x, r, i]) => (
          <At key={t} x={x} y={Y + 4}><Sticker bg={TEAL} color={PAPER} size={72} rot={r} scale={pop(g, w3(i), 1.3)}>{t}</Sticker></At>
        ))}
        <Burst cx={788} cy={Y + 314} r={96} fill={PAPER} scale={pop(g, w3(5), 1.2)} rot={g * 0.4} />
        <At x={640} y={Y + 252}><K size={108} fill={ORANGE} rot={-5} scale={g >= w3(5) ? 2.2 - 1.2 * ramp(g, w3(5), w3(5) + 6, easeExpo) : 0}>한정!</K></At>
      </>
    ),
  },
  // 04  hard to be chosen — a dolly into the aisle; product panels crowd in from all sides
  4: {
    shadow: ORANGE,
    cam: (g) => track(g, [[S[4].from, P(1.0, 0.5, 0.55)], [S[4].to, P(1.6, 0.5, 0.6), easeIn2]]),
    box: (g) => ({ ...shake(g, w4(3)), scale: 1 + 0.03 * ramp(g, w4(3), S[4].to) }),
    keys: (g) => {
      const f = S[4].from;
      const sq = ramp(g, w4(3), w4(3) + 10, easeOut);
      return (
        <>
          {MINIS4.map(([crop, x, y, w, r], i) => (
            <Mini key={i} n={4} crop={crop} x={x + (470 - x) * 0.06 * sq} y={y + 3 * Math.sin((g + i * 11) / 4)} w={w} rot={r + 2 * Math.sin((g + i * 7) / 6)} scale={pop(g, f + 3 + i * 8, 1.4) * (1 + 0.1 * sq)} shadow={i % 2 ? TEAL : ORANGE} />
          ))}
          <At x={248} y={Y + 44}><K size={116} fill={PAPER} scale={g >= w4(3) ? 2.1 - 1.1 * ramp(g, w4(3), w4(3) + 6, easeExpo) : 0}>선택받기</K></At>
          <At x={292} y={Y + 180}><Sticker bg={INK} color={PAPER} size={50} rot={-2} scale={pop(g, w4(4), 1.3)}>더욱 어려워진다</Sticker></At>
        </>
      );
    },
  },
  // 05  PMF — the page turns; planning grows; the title card lands on "PMF"
  5: {
    shadow: TEAL,
    cam: (g) => track(g, [[S[5].from, P(1.12, 0.42, 0.5)], [w5(5), P(1.3, 0.6, 0.42), easeOut], [S[5].to, P(1.38, 0.66, 0.4), linear]]),
    box: (g) => shake(g, w5(6)),
    fx: (g, p) => glow(p, 0.76, 0.34, 0.22, 0.2 + 0.5 * hit(g, w5(1), 16) + 0.5 * hit(g, w5(6), 16)),
    keys: (g) => {
      const card = w5(6);
      const out = ramp(g, card - 3, card + 2);
      return (
        <>
          <At x={70} y={Y + 30}><K size={160} fill={TEAL} origin="left center" scale={(g >= w5(1) ? 0.55 + 0.45 * ramp(g, w5(1), w5(1) + 6, easeBack) + 0.14 * ramp(g, w5(3), card) : 0) * (1 - out)}>기획</K></At>
          <Arrow x0={470} y0={Y + 236} x1={470} y1={Y + 40} t={ramp(g, w5(2), w5(3) + 6, easeOut) * (1 - out)} color={TEAL} width={34} />
          <At x={540} y={Y + 96}><Sticker size={50} rot={2} scale={pop(g, w5(2), 1.3) * (1 - out)}>중요성 UP</Sticker></At>
          <Burst cx={500} cy={Y + 104} r={262} fill={PAPER} scale={pop(g, card, 1.5) * (1 - ramp(g, card + 8, card + 20) * 0.25)} rot={g * 0.5} points={18} alpha={0.9} />
          <TitleCard g={g} at={card} kind="PMF" />
        </>
      );
    },
  },
  // 06  what the customer needs — a push into the screen, a magnifier searching it
  6: {
    shadow: TEAL, tag: "PMF",
    cam: (g) => track(g, [[S[6].from, P(1.0, 0.5, 0.5)], [w6(5) + 6, P(1.55, 0.68, 0.62), easeInOut], [S[6].to, P(1.66, 0.68, 0.62), linear]]),
    fx: (g, p) => {
      const k = g - S[6].from;
      const home = ramp(g, w6(5) - 8, w6(5) + 2, easeInOut);          // it scans the screen, then stops on the customers
      const [cx, cy] = p.P((0.78 + 0.07 * Math.sin(k / 6)) * (1 - home) + 0.5 * home, (0.56 + 0.1 * Math.sin(k / 9 + 1)) * (1 - home) + 0.56 * home);
      const r = 0.085 * p.wi * (1 + 0.06 * Math.sin(k / 3));
      return (
        <>
          <svg width={p.w} height={p.h} style={{ position: "absolute", left: 0, top: 0, opacity: ramp(g, S[6].from + 8, S[6].from + 16) }}>
            <circle cx={cx} cy={cy} r={r} fill="rgba(255,248,230,0.2)" stroke={INK} strokeWidth={16} />
            <circle cx={cx} cy={cy} r={r} fill="none" stroke={ORANGE} strokeWidth={7} strokeDasharray="26 14" strokeDashoffset={-k * 3} />
          </svg>
          <Burst cx={p.P(0.5, 0.4)[0]} cy={p.P(0.5, 0.4)[1]} r={46} fill={ORANGE} scale={pop(g, w6(5) + 2, 1.4)} points={10} />
          <div style={{ position: "absolute", left: p.P(0.5, 0.4)[0] - 16, top: p.P(0.5, 0.4)[1] - 42 }}><K size={64} fill={PAPER} sw={0} shadow={0} scale={pop(g, w6(5) + 3, 1.4)}>!</K></div>
        </>
      );
    },
    keys: (g) => {
      const no = w6(4);
      const off = ramp(g, no, no + 8, easeOut);
      return (
        <>
          <At x={70} y={Y + 8}><K size={74} fill={CREAM} origin="left center" alpha={g >= w6(0) ? 1 - 0.5 * off : 0} scale={(0.9 + 0.1 * ramp(g, w6(0), w6(0) + 5)) * (1 - 0.16 * off)}>만들 수 있는 것</K></At>
          {g >= no && <svg width={560} height={110} style={{ position: "absolute", left: 60, top: Y, overflow: "visible" }}>
            <line x1={0} y1={56} x2={470 * ramp(g, no, no + 6, easeOut)} y2={44} stroke={INK} strokeWidth={20} strokeLinecap="round" />
            <line x1={0} y1={56} x2={470 * ramp(g, no, no + 6, easeOut)} y2={44} stroke={ORANGE} strokeWidth={10} strokeLinecap="round" />
          </svg>}
          <At x={66} y={Y + 104}><K size={132} fill={TEAL} origin="left center" scale={g >= w6(5) ? 2 - ramp(g, w6(5), w6(5) + 6, easeExpo) : 0}>고객의 필요</K></At>
          <At x={742} y={Y + 150}><Sticker bg={ORANGE} size={46} rot={5} scale={pop(g, w6(7), 1.3)}>부터!</Sticker></At>
        </>
      );
    },
  },
  // 07  validate the demand — A, then B; four steps; the check freezes the frame
  7: {
    shadow: TEAL, tag: "PMF",
    cam: (g) => track(g, [[S[7].from, P(1.2, 0.4, 0.48)], [w7(3), P(1.26, 0.44, 0.47), linear], [w7(6) - 2, P(1.28, 0.46, 0.47), linear], [w7(6) + 6, P(1.28, 0.8, 0.47), easeInOut], [w7(10), P(1.33, 0.8, 0.47), linear], [w7(10) + 6, P(1.14, 0.62, 0.5), easeOut], [S[7].to, P(1.14, 0.62, 0.5)]]),
    box: (g) => shake(g, w7(10)),
    filter: (g) => (hit(g, w7(10), 10) > 0 ? `brightness(${(1 + 0.6 * hit(g, w7(10), 10)).toFixed(3)}) contrast(${(1 + 0.3 * hit(g, w7(10), 10)).toFixed(3)})` : undefined),
    fx: (g, p) => {
      const d = w7(10);
      const [cx, cy] = p.P(0.82, 0.5);
      return (
        <>
          {ring(p, 0.42, 0.5, 0.2, (g - w7(1)) / 16, TEAL)}{ring(p, 0.42, 0.5, 0.2, (g - w7(3)) / 16, TEAL)}{ring(p, 0.82, 0.5, 0.2, (g - w7(6) - 6) / 16)}
          <Burst cx={cx} cy={cy} r={110} fill={ORANGE} scale={pop(g, d, 1.3)} rot={g * 0.5} points={14} />
          <div style={{ position: "absolute", left: cx - 54, top: cy - 78 }}><K size={130} fill={PAPER} scale={pop(g, d + 2, 1.3)}>✓</K></div>
        </>
      );
    },
    keys: (g) => <Steps g={g} color={TEAL} done={w7(10)} items={[["시장 분석", w7(1)], ["고객 문제 발견", w7(3)], ["빠른 프로토타이핑", w7(6)], ["실제 수요 검증", w7(8)]]} />,
  },
  // 08  GTM — the megaphone; selling grows; the title card crosses the page on "GTM"
  8: {
    shadow: ORANGE,
    cam: (g) => track(g, [[S[8].from, P(1.0, 0.5, 0.5)], [w8(1) + 6, P(1.1, 0.48, 0.44), easeInOut], [S[8].to, P(1.17, 0.47, 0.42), linear]]),
    box: (g) => shake(g, S[8].from, w8(6)),
    fx: (g, p) => {
      const [cx, cy] = p.P(0.9, 0.3);
      return (
        <>
          <svg width={p.w} height={p.h} style={{ position: "absolute", left: 0, top: 0 }}>
            {[0, 1, 2, 3].map((i) => {
              const t = ((g * 0.045 + i / 4) % 1);
              const r = 40 + t * 0.42 * p.wi;
              const a0 = -1.0, a1 = 0.8;
              const d = `M ${cx + Math.cos(a0) * r},${cy + Math.sin(a0) * r} A ${r} ${r} 0 0 1 ${cx + Math.cos(a1) * r},${cy + Math.sin(a1) * r}`;
              return <g key={i} opacity={Math.sin(Math.PI * t)}><path d={d} fill="none" stroke={INK} strokeWidth={20} strokeLinecap="round" /><path d={d} fill="none" stroke={PAPER} strokeWidth={10} strokeLinecap="round" /></g>;
            })}
          </svg>
          <SpeedLines cx={cx} cy={cy} w={p.w} h={p.h} g={g} alpha={0.3 * hit(g, S[8].from, 20) + 0.45 * hit(g, w8(6), 20)} />
        </>
      );
    },
    keys: (g) => {
      const card = w8(6);
      const out = ramp(g, card - 3, card + 2);
      return (
        <>
          <At x={70} y={Y + 30}><K size={160} fill={ORANGE} origin="left center" scale={(g >= w8(1) ? 0.55 + 0.45 * ramp(g, w8(1), w8(1) + 6, easeBack) + 0.14 * ramp(g, w8(3), card) : 0) * (1 - out)}>판매</K></At>
          <Arrow x0={470} y0={Y + 236} x1={470} y1={Y + 40} t={ramp(g, w8(2), w8(3) + 6, easeOut) * (1 - out)} color={ORANGE} width={34} />
          <At x={540} y={Y + 96}><Sticker size={50} rot={2} scale={pop(g, w8(2), 1.3) * (1 - out)}>중요성 UP</Sticker></At>
          <Burst cx={500} cy={Y + 104} r={262} fill={PAPER} scale={pop(g, card + 4, 1.5) * (1 - ramp(g, card + 12, card + 24) * 0.25)} rot={-g * 0.5} points={18} alpha={0.9} />
          <TitleCard g={g} at={card} kind="GTM" cross />
        </>
      );
    },
  },
  // 09  not the feature — the value: the camera closes on the target customer; 기능 shrinks, 가치 grows
  9: {
    shadow: ORANGE, tag: "GTM",
    cam: (g) => track(g, [[S[9].from, P(1.0, 0.5, 0.5)], [w9(5), P(1.1, 0.48, 0.5), linear], [w9(8) + 4, P(1.24, 0.46, 0.5), easeInOut], [S[9].to, P(1.28, 0.46, 0.5), linear]]),
    box: (g) => shake(g, w9(8)),
    fx: (g, p) => <>{[0, 1].map((i) => <React.Fragment key={i}>{ring(p, 0.555, 0.5, 0.26, ((g - w9(5)) / 26 + i / 2) % 1, ORANGE, 14)}</React.Fragment>)}</>,
    keys: (g) => {
      const no = w9(4);
      const off = ramp(g, no, no + 9, easeInOut);
      return (
        <>
          <At x={76} y={Y + 44}><K size={132} fill={CREAM} origin="left top" alpha={g >= w9(1) ? 1 - 0.45 * off : 0} scale={(g >= w9(1) ? 0.6 + 0.4 * ramp(g, w9(1), w9(1) + 5, easeBack) : 0) * (1 - 0.56 * off)}>기능</K></At>
          {g >= no && <svg width={300} height={120} style={{ position: "absolute", left: 60, top: Y + 30, overflow: "visible" }}>
            <line x1={0} y1={60} x2={170 * ramp(g, no + 4, no + 10, easeOut)} y2={36} stroke={INK} strokeWidth={16} strokeLinecap="round" /><line x1={0} y1={60} x2={170 * ramp(g, no + 4, no + 10, easeOut)} y2={36} stroke={ORANGE} strokeWidth={8} strokeLinecap="round" />
          </svg>}
          <Burst cx={610} cy={Y + 132} r={210} fill={PAPER} scale={pop(g, w9(8), 1.2)} rot={g * 0.5} points={16} />
          <At x={420} y={Y + 26}><K size={200} fill={ORANGE} scale={g >= w9(8) ? 0.25 + 0.75 * pop(g, w9(8), 1.1) : 0}>가치</K></At>
          <At x={86} y={Y + 176}><Sticker size={44} bg={INK} color={PAPER} rot={-3} scale={pop(g, w9(5), 1.3)}>고객이 얻게 될</Sticker></At>
        </>
      );
    },
  },
  // 10  sell, test, verify — the channels light up one by one and connect to the customer's cart
  10: {
    shadow: ORANGE, tag: "GTM",
    cam: (g) => track(g, [[S[10].from, P(1.0, 0.5, 0.5)], [S[10].to, P(1.14, 0.5, 0.52), linear]]),
    box: (g) => shake(g, w10(12)),
    fx: (g, p) => {
      const ends: [number, number, number][] = [[0.2, 0.22, w10(1)], [0.82, 0.22, w10(6)], [0.17, 0.8, w10(9)], [0.82, 0.84, w10(12)]];
      const [cx, cy] = p.P(0.52, 0.56);
      return (
        <>
          <svg width={p.w} height={p.h} style={{ position: "absolute", left: 0, top: 0 }}>
            {ends.map(([x, y, at], i) => {
              if (g < at) return null;
              const [ex, ey] = p.P(x, y);
              const t = ramp(g, at, at + 10, easeOut);
              const mx = cx + (ex - cx) * t, my = cy + (ey - cy) * t;
              const dot = ((g - at) * 0.05) % 1;
              return (
                <g key={i}>
                  <line x1={cx} y1={cy} x2={mx} y2={my} stroke={INK} strokeWidth={16} strokeLinecap="round" />
                  <line x1={cx} y1={cy} x2={mx} y2={my} stroke={PAPER} strokeWidth={8} strokeLinecap="round" strokeDasharray="4 18" strokeDashoffset={-(g - at) * 2.4} />
                  {t >= 1 && <circle cx={cx + (ex - cx) * dot} cy={cy + (ey - cy) * dot} r={15} fill={ORANGE} stroke={INK} strokeWidth={6} />}
                </g>
              );
            })}
          </svg>
          {ends.map(([x, y, at], i) => <React.Fragment key={i}>{ring(p, x, y, 0.16, (g - at - 8) / 16, i === 3 ? TEAL : PAPER, 14)}</React.Fragment>)}
          <Burst cx={p.P(0.82, 0.84)[0] + 70} cy={p.P(0.82, 0.84)[1] - 80} r={70} fill={TEAL} scale={pop(g, w10(12) + 6, 1.3)} rot={g * 0.6} points={12} />
          <div style={{ position: "absolute", left: p.P(0.82, 0.84)[0] + 36, top: p.P(0.82, 0.84)[1] - 130 }}><K size={84} fill={PAPER} scale={pop(g, w10(12) + 8, 1.3)}>✓</K></div>
        </>
      );
    },
    keys: (g) => <Steps g={g} color={ORANGE} done={w10(12)} items={[["잠재 고객 발굴", w10(1)], ["고객별 가치 제안", w10(6)], ["판매 전략 실험", w10(9)], ["구매 전환 검증", w10(12)]]} />,
  },
  // 11  making = planning + selling — the scale rocks; the three names are pinned on its pans
  11: {
    shadow: INK,
    cam: (g) => track(g, [[S[11].from, P(1.0, 0.5, 0.5)], [S[11].to, P(1.1, 0.5, 0.48), linear]]),
    box: (g) => ({ ...shake(g, w11(6), w11(8)), rot: 1.2 * Math.sin((g - S[11].from) / 10) * (1 - 0.6 * ramp(g, w11(6), S[11].to)) }),
    fx: (g, p) => (
      <>
        <div style={{ position: "absolute", left: p.P(0.05, 0.8)[0], top: p.P(0.05, 0.8)[1] }}><Sticker size={38} rot={-4} scale={pop(g, w11(3), 1.3)} origin="left center">MAKING</Sticker></div>
        <div style={{ position: "absolute", left: p.P(0.4, 0.84)[0], top: p.P(0.4, 0.84)[1] }}><Sticker size={38} bg={TEAL} color={PAPER} rot={-3} scale={pop(g, w11(6), 1.3)} origin="left center">PLANNING</Sticker></div>
        <div style={{ position: "absolute", left: p.P(0.7, 0.76)[0], top: p.P(0.7, 0.76)[1] }}><Sticker size={38} bg={ORANGE} rot={4} scale={pop(g, w11(8), 1.3)} origin="left center">SELLING</Sticker></div>
        {glow(p, 0.75, 0.5, 0.26, 0.5 * hit(g, w11(6), 16) + 0.5 * hit(g, w11(8), 16))}
      </>
    ),
    keys: (g) => (
      <>
        <At x={60} y={Y}><Sticker size={46} rot={-2} scale={pop(g, w11(2), 1.3)} origin="left center">잘 만드는 능력만큼,</Sticker></At>
        <At x={84} y={Y + 96}><K size={156} fill={TEAL} scale={g >= w11(6) ? 2 - ramp(g, w11(6), w11(6) + 6, easeExpo) : 0}>기획</K></At>
        <At x={416} y={Y + 128}><K size={96} fill={PAPER} scale={pop(g, w11(7), 1.4)}>+</K></At>
        <At x={520} y={Y + 96}><K size={156} fill={ORANGE} scale={g >= w11(8) ? 2 - ramp(g, w11(8), w11(8) + 6, easeExpo) : 0}>판매</K></At>
      </>
    ),
  },
  // 12  what to make, how to sell — a slow move towards the road and the summit; PMF × GTM lands at the end
  12: {
    shadow: INK,
    cam: (g) => track(g, [[S[12].from, P(1.0, 0.45, 0.5)], [S[12].to, P(1.16, 0.47, 0.43), linear]]),
    box: (g) => shake(g, w12(10)),
    fx: (g, p) => <>{glow(p, 0.82, 0.2, 0.2, 0.25 + 0.2 * Math.sin(g / 6) ** 2 + 0.5 * hit(g, w12(10), 16))}<SpeedLines cx={p.P(0.82, 0.3)[0]} cy={p.P(0.82, 0.3)[1]} w={p.w} h={p.h} g={g} alpha={0.4 * hit(g, w12(10), 24)} /></>,
    keys: (g) => {
      const x = w12(10);
      const out = ramp(g, x - 3, x + 2);
      return (
        <>
          <At x={56 + slideX(g, w12(4), -1)} y={Y + 6}><Sticker bg={TEAL} color={PAPER} size={60} rot={-2} alpha={g >= w12(4) ? 1 : 0} scale={1 - out} origin="left center">무엇을 만들 것인가</Sticker></At>
          <At x={376 + slideX(g, w12(7), 1)} y={Y + 132}><Sticker bg={ORANGE} size={60} rot={2} alpha={g >= w12(7) ? 1 : 0} scale={1 - out} origin="right center">어떻게 팔 것인가</Sticker></At>
          <Burst cx={500} cy={Y + 104} r={266} fill={PAPER} scale={pop(g, x, 1.5)} rot={g * 0.5} points={18} alpha={0.92} />
          <At x={88 - 700 * (1 - ramp(g, x, x + 6, easeExpo))} y={Y + 44}><K size={150} fill={TEAL} spacing="0.01em" alpha={g >= x ? 1 : 0}>PMF</K></At>
          <At x={436} y={Y + 70}><K size={110} fill={PAPER} scale={pop(g, x + 5, 1.5)}>×</K></At>
          <At x={556 + 700 * (1 - ramp(g, x, x + 6, easeExpo))} y={Y + 44}><K size={150} fill={ORANGE} spacing="0.01em" alpha={g >= x ? 1 : 0}>GTM</K></At>
        </>
      );
    },
  },
};
function easeIn2(t: number) { return t * t; }
