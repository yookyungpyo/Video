// ── Scene table ────────────────────────────────────────────────────────────────────────────────────────────────
// One entry per scene: the camera, the look of the picture, light on the picture, and the key typography.
// Everything is timed on the narration: w(i) is the frame the narrator says word i of the scene (src/data/timing.json).
//   cam      camera inside the picture (zoom, centre x, centre y in 0–1 of the picture); zoom stays ≤ 1.5 — the source is small
//   look     the picture: dim (brightness), sat, blur, edge (blur of the rim = depth of field);  fgLook: the cut-out figure
//   under    light / marks on the picture, below the figure (plate coordinates, p.P(x, y) = a point of the picture)
//   behind   typography between picture and figure (screen coordinates)
//   over     light / marks on top of the picture
//   front    the key typography (screen coordinates; safe area: y 356–1590, x ≤ 930)
import React from "react";
import { Box, Draw, Glow, Look, P, Placement, Pose, Ring, Spot, Sweep, track } from "../components/Stage";
import { Arrow, Tx } from "../components/Type";
import { SCENE_T, word } from "../data";
import { BLUE, DEEP, GRAY, KEYS, KR, PLATE, W, WHITE, easeExpo, easeIn, easeInOut, easeOut, hit, linear, mix, ramp } from "../theme";

export type SceneCfg = {
  cam: (g: number) => Pose;
  box?: Box;                    // another plate than the usual one (the how-to scenes: a lower picture, more room for the steps)
  parallax?: number;
  look?: (g: number) => Look;
  fgLook?: (g: number) => Look;
  under?: (g: number, p: Placement) => React.ReactNode;
  behind?: (g: number) => React.ReactNode;
  over?: (g: number, p: Placement) => React.ReactNode;
  front: (g: number) => React.ReactNode;
};

const S = SCENE_T;
const X = 64, Y = KEYS.top;
const wf = (n: number) => (i: number) => word(n, i);
const [w1, w2, w3, w4, w5, w6, w7, w8, w9, w10, w11, w12] = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12].map(wf);
const At: React.FC<{ x: number; y: number; children: React.ReactNode }> = ({ x, y, children }) => <div style={{ position: "absolute", left: x, top: y }}>{children}</div>;
/** small caps label in cool grey */
const Label: React.FC<{ g: number; at: number; out?: number; x?: number; y: number; color?: string; align?: "left" | "right"; children: string }> = ({ g, at, out, x = X + 2, y, color = GRAY, align = "left", children }) =>
  <Tx g={g} at={at} out={out} kind="track" x={x} y={y} size={28} weight={700} color={color} spacing={0.3} align={align}>{children}</Tx>;
const Rule: React.FC<{ g: number; at: number; x?: number; y: number; w: number; h?: number; color?: string; out?: number }> = ({ g, at, x = X, y, w, h = 4, color = BLUE, out }) => {
  const k = ramp(g, at, at + 14, easeExpo) * (out !== undefined ? 1 - ramp(g, out, out + 6) : 1);
  return k <= 0.003 ? null : <div style={{ position: "absolute", left: x, top: y, width: w * k, height: h, background: color }} />;
};

/** a short flash of light on the freeze frame — only inside the safe area, the top and bottom of the screen stay black */
export const Flash: React.FC<{ a: number }> = ({ a }) => a <= 0.004 ? null : <div style={{ position: "absolute", left: 0, top: 330, width: W, height: 1290, background: "#DDEEFF", opacity: a, WebkitMaskImage: "linear-gradient(to bottom, transparent, #000 9%, #000 90%, transparent)", maskImage: "linear-gradient(to bottom, transparent, #000 9%, #000 90%, transparent)" }} />;
/** PMF / GTM: the acronym far larger than anything else. Solid behind the figure, a hairline in front of it — so it reads through the figure. */
const Acronym: React.FC<{ g: number; at: number; text: string; layer: "solid" | "line"; kind: "impact" | "slideR"; size: number }> = ({ g, at, text, layer, kind, size }) => (
  <>
    {layer === "solid" && <Glow x={470} y={1010} r={520} squash={0.5} alpha={0.42 * ramp(g, at, at + 8)} color={DEEP} />}
    <Tx g={g} at={at} kind={kind} dur={kind === "impact" ? 8 : 13} x={54} y={792} size={size} weight={900} spacing={-0.02} color={WHITE} outline={layer === "line" ? 2.5 : undefined} alpha={layer === "line" ? 0.9 : 1}>{text}</Tx>
    {layer === "solid" && <Sweep t={ramp(g, at + 4, at + 34)} y={820} h={360} alpha={0.75} color="rgba(0,157,255,1)" width={0.22} />}
  </>
);
const Meaning: React.FC<{ g: number; at: number; en: string; kr: string }> = ({ g, at, en, kr }) => (
  <>
    <Tx g={g} at={at + 5} kind="track" x={X + 2} y={Y + 8} size={50} weight={700} spacing={0.01}>{en}</Tx>
    <Rule g={g} at={at + 9} y={Y + 84} w={470} h={3} />
    <Tx g={g} at={at + 11} kind="mask" x={X} y={Y + 102} size={84} weight={800} font={KR} color={BLUE} spacing={-0.02}>{kr}</Tx>
  </>
);
/** the sentence before the acronym: label, the Korean keyword, a bar that grows ("its importance grows") */
const Rising: React.FC<{ g: number; at: number; grow: number; out: number; en: string; kr: string }> = ({ g, at, grow, out, en, kr }) => (
  <>
    <Label g={g} at={at} out={out} y={Y + 2}>{en}</Label>
    <Tx g={g} at={at} out={out} outKind="mask" kind="mask" x={X - 4} y={Y + 34} size={168} weight={900} font={KR} spacing={-0.03}>{kr}</Tx>
    <Rule g={g} at={grow} out={out} y={Y + 244} w={mix(90, 620, ramp(g, grow, grow + 34, easeOut))} h={8} />
    <Arrow x={X + mix(90, 620, ramp(g, grow, grow + 34, easeOut)) + 44} y={Y + 232} len={64} dir="up" w={8} t={g >= out ? 0 : ramp(g, grow, grow + 8)} />
  </>
);
/** four steps on a line that grows from step to step, under a three-word strip */
const HOWTO: Box = { y: PLATE.y, h: 700 };
const Steps: React.FC<{ g: number; strip: string[]; lit: number[]; rows: string[]; at: number[]; done: number }> = ({ g, strip, lit, rows, at, done }) => {
  const top = HOWTO.y + HOWTO.h + 22, y0 = top + 62, pitch = 76, nx = X + 13;
  return (
    <>
      <div style={{ position: "absolute", left: X + 2, top: top, display: "flex", gap: 18, alignItems: "center", fontFamily: "'Inter Display', sans-serif", fontWeight: 800, fontSize: 31, letterSpacing: "0.16em", whiteSpace: "pre", opacity: ramp(g, at[0] - 6, at[0]) }}>
        {strip.map((s, i) => (
          <React.Fragment key={i}>
            {i > 0 && <span style={{ color: g >= lit[i] ? BLUE : "#3A424D", letterSpacing: 0 }}>→</span>}
            <span style={{ color: i === strip.length - 1 && g >= done ? BLUE : g >= lit[i] ? WHITE : "#4A5360" }}>{s}</span>
          </React.Fragment>
        ))}
      </div>
      {rows.map((r, i) => {
        const y = y0 + i * pitch, on = g >= at[i], last = i === rows.length - 1, fin = last ? g >= done : g >= at[i + 1];
        return (
          <React.Fragment key={i}>
            {i > 0 && <Draw d={`M ${nx} ${y - pitch + 34} V ${y + 34}`} t={ramp(g, at[i] - 7, at[i] + 1, easeOut)} w={3} glow={5} />}
            {on && <div style={{ position: "absolute", left: nx - 11, top: y + 23, width: 22, height: 22, borderRadius: 11, boxSizing: "border-box", border: `3px solid ${BLUE}`, background: fin ? BLUE : "#08090B", transform: `scale(${(1 + 0.8 * hit(g, at[i], 8)).toFixed(3)})` }} />}
            <Tx g={g} at={at[i]} kind="focus" dur={8} x={X + 44} y={y + 15} size={28} weight={700} color={fin && last ? BLUE : GRAY} spacing={0.06}>{`0${i + 1}`}</Tx>
            <Tx g={g} at={at[i]} kind="mask" dur={9} x={X + 100} y={y - 2} size={56} weight={last && fin ? 800 : 700} font={KR} color={last && fin ? BLUE : WHITE} spacing={-0.01}>{r}</Tx>
          </React.Fragment>
        );
      })}
      <Ring x={nx} y={y0 + 3 * pitch + 34} r={12 + 80 * ramp(g, done, done + 16, easeOut)} w={3} alpha={hit(g, done, 16)} />
      <Sweep t={ramp(g, done, done + 14)} y={y0 + 3 * pitch - 12} h={96} w={800} x={X} alpha={0.6} color="rgba(0,157,255,1)" />
    </>
  );
};

export const CFG: Record<number, SceneCfg> = {
  // 01 — supply and demand: face, whip to the blue question mark; SUPPLY fills the width, DEMAND stays small
  1: {
    parallax: 0.84,
    cam: (g) => track(g, [[0, P(1.5, 0.3, 0.3)], [9, P(1.36, 0.31, 0.32), easeExpo], [w1(5) - 2, P(1.3, 0.34, 0.34), linear], [w1(5) + 12, P(1.22, 0.72, 0.42), easeInOut], [S[1].to, P(1.06, 0.6, 0.47), linear]]),
    look: (g) => ({ blur: 3.5 * (1 - ramp(g, w1(5), w1(5) + 10)), dim: 0.8 + 0.25 * ramp(g, w1(5), w1(5) + 10) }),      // rack focus: the question mark comes into focus
    fgLook: (g) => ({ blur: 2.2 * ramp(g, w1(5) + 4, w1(5) + 14) * (1 - ramp(g, S[1].to - 30, S[1].to - 10)) }),
    under: (g, p) => <Glow x={p.P(0.76, 0.4)[0]} y={p.P(0.76, 0.4)[1]} r={360} alpha={0.5 * hit(g, w1(6), 26)} />,
    front: (g) => {
      const fill = w1(1), grow = 1 + 0.03 * ramp(g, fill, S[1].to, linear), dem = ramp(g, w1(6), w1(6) + 8);
      return (
        <>
          {g < fill && <Tx g={g} at={3} kind="track" dur={20} x={X - 6} y={Y - 34} size={196} weight={900} spacing={-0.025} outline={2} alpha={0.75}>SUPPLY</Tx>}
          <Tx g={g} at={fill} kind="impact" x={X - 6} y={Y - 34} size={196} weight={900} spacing={-0.025} scale={grow}>SUPPLY</Tx>
          <Arrow x={884} y={Y + 80} len={mix(84, 108, ramp(g, fill + 4, fill + 40, easeOut))} dir="up" w={14} t={ramp(g, fill + 3, fill + 11)} />
          <Rule g={g} at={fill + 24} y={Y + 196} w={866} h={1} color="#3A424D" />
          <Tx g={g} at={fill + 26} kind="focus" x={X + 2} y={Y + 208} size={54} weight={700} spacing={0.3} color={GRAY} hi="?" alpha={0.4 + 0.6 * dem} scale={1 + 0.05 * hit(g, w1(6), 10)}>DEMAND ?</Tx>
        </>
      );
    },
  },
  // 02 — production: a tracking shot along the line, a blue light runs along the belt; TIME and COST shrink
  2: {
    cam: (g) => track(g, [[S[2].from, P(1.3, 0.385, 0.56)], [S[2].from + 16, P(1.3, 0.46, 0.56), easeOut], [S[2].to, P(1.3, 0.615, 0.54), linear]]),
    look: () => ({ edge: 5 }),
    over: (g, p) => {
      const k = ((g - S[2].from) % 34) / 34;
      const [x, y] = p.P(mix(0.02, 1.02, k), mix(0.83, 0.64, k));
      return <><Glow x={x} y={y} r={190} squash={0.4} alpha={0.75 * Math.sin(Math.PI * k)} /><Glow x={x} y={y} r={46} squash={0.5} color="#BFE6FF" alpha={0.9 * Math.sin(Math.PI * k)} /></>;
    },
    front: (g) => {
      const tS = ramp(g, w2(3), w2(3) + 11, easeInOut), cS = ramp(g, w2(5), w2(5) + 11, easeInOut);
      const n = Math.min(4096, 2 ** Math.floor(Math.max(0, g - S[2].from - 4) / 8));
      return (
        <>
          <Tx g={g} at={w2(2)} kind="impact" x={X - 4} y={Y - 22} size={150} weight={900} spacing={-0.02} scale={1 - 0.42 * tS} alpha={1 - 0.3 * tS} origin="0% 50%">TIME</Tx>
          <Arrow x={X + 300} y={Y + 66} len={80} dir="down" w={11} t={ramp(g, w2(3) + 8, w2(3) + 15)} />
          <Tx g={g} at={w2(4)} kind="impact" x={X - 4} y={Y + 112} size={150} weight={900} spacing={-0.02} scale={1 - 0.42 * cS} alpha={1 - 0.3 * cS} origin="0% 50%">COST</Tx>
          <Arrow x={X + 300} y={Y + 200} len={80} dir="down" w={11} t={ramp(g, w2(5) + 8, w2(5) + 15)} />
          <Label g={g} at={S[2].from + 6} x={928} y={Y + 2} align="right">OUTPUT</Label>
          <Tx g={g} at={S[2].from + 8} kind="focus" x={930} y={Y + 36} size={72} weight={800} color={BLUE} align="right" spacing={-0.01}>{`×${n.toLocaleString("en-US")}`}</Tx>
        </>
      );
    },
  },
  // 03 — limited demand: the whole crowd, then a fast push into the blue spotlight; three words, closed into a frame
  3: {
    cam: (g) => track(g, [[S[3].from + 6, P(1.0, 0.5, 0.5)], [S[3].from + 26, P(1.4, 0.5, 0.56), easeInOut], [S[3].to, P(1.5, 0.5, 0.57), linear]]),
    over: (g, p) => {
      const [x, y] = p.P(0.5, 0.56), k = ramp(g, S[3].from + 8, S[3].from + 28, easeOut);
      return <><Spot x={x} y={y} rx={mix(900, 330, k)} ry={mix(700, 300, k)} alpha={k} /><Glow x={x} y={y + 60} r={300} squash={0.5} alpha={0.35 * k + 0.4 * hit(g, w3(5), 20)} /></>;
    },
    front: (g) => (
      <>
        {["TIME", "ATTENTION", "PURCHASING POWER"].map((t, i) => <Tx key={t} g={g} at={w3(2 + i)} kind="mask" x={X + 30} y={Y + 4 + i * 84} size={74} weight={900} spacing={-0.01}>{t}</Tx>)}
        <Draw d={`M ${X + 2} ${Y + 2} V ${Y + 262} H 900 V ${Y + 2} Z`} t={ramp(g, w3(5), w3(5) + 22, easeInOut)} w={4} glow={7} />
        <Label g={g} at={w3(5) + 6} x={896} y={Y - 34} color={BLUE} align="right">LIMITED</Label>
      </>
    ),
  },
  // 04 — the competition to be chosen: the camera moves in between the boxes; one product turns blue
  4: {
    cam: (g) => track(g, [[S[4].from, P(1.0, 0.5, 0.55)], [S[4].to, P(1.36, 0.5, 0.6), easeIn]]),
    look: (g) => ({ edge: 9 * ramp(g, S[4].from, S[4].to, easeIn) }),
    over: (g, p) => {
      const [x0, y0] = p.P(0.302, 0.262), [x1, y1] = p.P(0.428, 0.405), k = ramp(g, w4(3), w4(3) + 8, easeOut);
      const c = 22;
      return k <= 0 ? null : (
        <>
          <div style={{ position: "absolute", left: x0, top: y0, width: x1 - x0, height: y1 - y0, background: BLUE, opacity: 0.86 * k, mixBlendMode: "multiply" }} />
          <Glow x={(x0 + x1) / 2} y={(y0 + y1) / 2} r={(x1 - x0) * 1.5} alpha={0.22 * k + 0.5 * hit(g, w4(3), 14)} />
          <svg width={1} height={1} style={{ position: "absolute", left: 0, top: 0, overflow: "visible", opacity: k }}>
            <path d={`M ${x0 - 8} ${y0 - 8 + c} V ${y0 - 8} H ${x0 - 8 + c} M ${x1 + 8 - c} ${y0 - 8} H ${x1 + 8} V ${y0 - 8 + c} M ${x1 + 8} ${y1 + 8 - c} V ${y1 + 8} H ${x1 + 8 - c} M ${x0 - 8 + c} ${y1 + 8} H ${x0 - 8} V ${y1 + 8 - c}`} fill="none" stroke="#fff" strokeWidth={3} />
          </svg>
        </>
      );
    },
    front: (g) => (
      <>
        <Label g={g} at={w4(1)} y={Y + 2}>MORE PRODUCTS</Label>
        <Tx g={g} at={w4(1) + 2} kind="focus" x={928} y={Y - 4} size={34} weight={800} color={BLUE} align="right">{`+${Math.min(9999, Math.round(3 ** ((g - w4(1)) / 11))).toLocaleString("en-US")}`}</Tx>
        <Tx g={g} at={w4(3)} kind="stagger" x={X - 4} y={Y + 44} size={112} weight={900} spacing={-0.025}>BEING CHOSEN</Tx>
        <Tx g={g} at={w4(4)} kind="mask" x={X} y={Y + 178} size={72} weight={800} font={KR} color={BLUE} spacing={-0.02}>선택받는 것</Tx>
      </>
    ),
  },
  // 05 — PMF: the frame freezes on the word, the picture goes dark around the figure, PMF lands in the middle
  5: {
    cam: (g) => track(g, [[S[5].from, P(1.1, 0.42, 0.48)], [w5(6), P(1.2, 0.46, 0.48), linear]]),
    look: (g) => ({ dim: 1 - 0.68 * ramp(g, w5(6), w5(6) + 5), sat: 1 - 0.4 * ramp(g, w5(6), w5(6) + 5) }),
    fgLook: (g) => ({ dim: 1 + 0.1 * ramp(g, w5(6), w5(6) + 5) }),
    under: (g, p) => <Glow x={p.P(0.78, 0.32)[0]} y={p.P(0.78, 0.32)[1]} r={300} alpha={0.3 * hit(g, w5(1), 30) + 0.25 * ramp(g, w5(3), w5(3) + 20) * (g < w5(6) ? 1 : 0)} />,
    behind: (g) => <Acronym g={g} at={w5(6)} text="PMF" layer="solid" kind="impact" size={380} />,
    front: (g) => (
      <>
        <Rising g={g} at={w5(1)} grow={w5(3)} out={w5(6) - 5} en="PLANNING" kr="기획" />
        <Acronym g={g} at={w5(6)} text="PMF" layer="line" kind="impact" size={380} />
        <Meaning g={g} at={w5(6)} en="Product-Market Fit" kr="기획하는 능력" />
        <Flash a={0.3 * hit(g, w5(6), 5)} />
      </>
    ),
  },
  // 06 — the essence of planning: to the analysis screen, something is found under the lens; CAN MAKE blurs, CUSTOMER NEEDS comes into focus
  6: {
    cam: (g) => track(g, [[S[6].from, P(1.0, 0.5, 0.5)], [w6(5), P(1.2, 0.6, 0.55), easeInOut], [w6(8), P(1.45, 0.66, 0.66), easeInOut], [S[6].to, P(1.5, 0.66, 0.67), linear]]),
    look: (g) => ({ edge: 6 * ramp(g, w6(5), w6(8)) }),
    over: (g, p) => {
      const [x, y] = p.P(0.657, 0.683), r = p.wi * 0.072, f = w6(7);
      return (
        <>
          <Glow x={x} y={y} r={r * 2.4} alpha={0.5 * ramp(g, w6(5), w6(7)) + 0.5 * hit(g, f, 18)} />
          <Ring x={x} y={y} r={r + 90 * ramp(g, f, f + 18, easeOut)} alpha={hit(g, f, 18)} />
          <Ring x={x} y={y} r={r + 90 * ramp(g, f + 9, f + 27, easeOut)} alpha={hit(g, f + 9, 18)} w={2} />
        </>
      );
    },
    front: (g) => {
      const k = ramp(g, w6(4), w6(4) + 12, easeInOut);
      return (
        <>
          <Tx g={g} at={w6(1)} kind="impact" x={X - 4} y={Y - 14} size={112} weight={900} spacing={-0.02} alpha={1 - 0.74 * k} blur={9 * k} scale={1 - 0.22 * k} origin="0% 50%">CAN MAKE</Tx>
          <Arrow x={X + 36} y={Y + 128} len={56} dir="down" w={8} t={ramp(g, w6(5), w6(5) + 8)} />
          <Tx g={g} at={w6(7)} kind="focus" dur={14} x={X - 2} y={Y + 150} size={90} weight={900} spacing={-0.02} hi="NEEDS">CUSTOMER NEEDS</Tx>
          <Rule g={g} at={w6(7) + 8} y={Y + 258} w={806} h={4} />
        </>
      );
    },
  },
  // 07 — PMF, how to: A against B; four steps joined by a blue line, the last one — validation with real demand — lands hard
  7: {
    box: HOWTO,
    cam: (g) => track(g, [[S[7].from, P(1.0, 0.5, 0.5)], [w7(1) + 8, P(1.26, 0.52, 0.46), easeInOut], [w7(6) - 2, P(1.3, 0.54, 0.46), linear], [w7(6) + 9, P(1.3, 0.8, 0.46), easeInOut], [w7(10), P(1.34, 0.8, 0.47), linear], [w7(10) + 8, P(1.08, 0.62, 0.48), easeExpo], [S[7].to, P(1.05, 0.6, 0.49), linear]]),
    over: (g, p) => {
      const [x, y] = p.P(0.855, 0.628), [cx, cy] = p.P(0.8, 0.38), f = w7(10);
      return (
        <>
          <Glow x={cx} y={cy} r={330} alpha={0.3 * ramp(g, w7(6), w7(6) + 12) + 0.6 * hit(g, f, 22)} />
          <Ring x={x} y={y} r={22 + 120 * ramp(g, f, f + 16, easeOut)} alpha={hit(g, f, 16)} w={4} />
          <Ring x={x} y={y} r={26} alpha={ramp(g, f, f + 4)} w={4} />
        </>
      );
    },
    front: (g) => (
      <>
        <Steps g={g} strip={["DISCOVER", "BUILD", "VALIDATE"]} lit={[w7(1), w7(6), w7(8)]} rows={["시장 분석", "고객 문제 발견", "빠른 프로토타이핑", "실제 수요 검증"]} at={[w7(1), w7(4), w7(6), w7(8)]} done={w7(10)} />
        <Label g={g} at={S[7].from + 8} x={928} y={HOWTO.y + HOWTO.h + 104} align="right" color={BLUE}>PMF · HOW TO</Label>
      </>
    ),
  },
  // 08 — GTM: light waves leave the megaphone; GTM crosses the screen — the same build as PMF
  8: {
    cam: (g) => track(g, [[S[8].from, P(1.08, 0.5, 0.44)], [w8(6), P(1.18, 0.5, 0.44), linear]]),
    look: (g) => ({ dim: 1 - 0.68 * ramp(g, w8(6), w8(6) + 5), sat: 1 - 0.4 * ramp(g, w8(6), w8(6) + 5) }),
    fgLook: (g) => ({ dim: 1 + 0.1 * ramp(g, w8(6), w8(6) + 5) }),
    under: (g, p) => {
      const [x, y] = p.P(0.74, 0.2);
      return (
        <>
          {[0, 1, 2, 3, 4].map((i) => { const f = w8(1) + i * 15, k = ramp(g, f, f + 40, easeOut); return g < w8(6) + 3 ? <Ring key={i} x={x} y={y} r={90 + 820 * k} w={mix(5, 1.5, k)} alpha={(1 - k) * 0.85 * ramp(g, f, f + 3)} /> : null; })}
          <Glow x={x} y={y} r={300} alpha={0.35 * hit(g, w8(1), 30)} />
        </>
      );
    },
    behind: (g) => <Acronym g={g} at={w8(6)} text="GTM" layer="solid" kind="slideR" size={364} />,
    front: (g) => (
      <>
        <Rising g={g} at={w8(1)} grow={w8(3)} out={w8(6) - 5} en="SELLING" kr="판매" />
        <Acronym g={g} at={w8(6)} text="GTM" layer="line" kind="slideR" size={364} />
        <Meaning g={g} at={w8(6) + 4} en="Go-to-Market" kr="판매하는 능력" />
        <Flash a={0.3 * hit(g, w8(6) + 9, 5)} />
      </>
    ),
  },
  // 09 — the essence of selling: a fast zoom onto the target; FEATURE dissolves, CUSTOMER VALUE arrives
  9: {
    cam: (g) => track(g, [[S[9].from, P(1.0, 0.5, 0.5)], [w9(5) - 2, P(1.08, 0.52, 0.48), linear], [w9(5) + 10, P(1.2, 0.6, 0.47), easeInOut], [S[9].to, P(1.27, 0.6, 0.47), linear]]),
    look: (g) => ({ edge: 7 * ramp(g, w9(5), w9(5) + 10) }),
    over: (g, p) => {
      const [x, y] = p.P(0.68, 0.43), [bx, by] = p.P(0.572, 0.6), r = p.wi * 0.285, f = w9(8);
      return (
        <>
          <Ring x={x} y={y} r={r} w={2} dash="6 22" rot={g * 0.7} alpha={0.8 * ramp(g, w9(5), w9(5) + 10)} glow={false} color="#BFE6FF" />
          <Glow x={bx} y={by} r={p.wi * 0.13} alpha={0.45 * ramp(g, w9(5), w9(5) + 12) + 0.55 * hit(g, f, 22)} />
          <Ring x={bx} y={by} r={40 + 130 * ramp(g, f, f + 18, easeOut)} alpha={hit(g, f, 18)} />
        </>
      );
    },
    front: (g) => (
      <>
        <Tx g={g} at={w9(1)} out={w9(4)} outKind="blur" kind="mask" x={X - 4} y={Y - 16} size={130} weight={900} spacing={-0.02}>FEATURE</Tx>
        <Rule g={g} at={w9(3)} out={w9(4) + 2} y={Y + 62} w={600} h={5} color={GRAY} />
        <Tx g={g} at={w9(5)} kind="track" x={X + 2} y={Y - 2} size={52} weight={700} spacing={0.2}>CUSTOMER</Tx>
        <Tx g={g} at={w9(8)} kind="impact" x={X - 8} y={Y + 36} size={226} weight={900} spacing={-0.03} color={BLUE}>VALUE</Tx>
      </>
    ),
  },
  // 10 — GTM, how to: from the product, blue lines reach one channel after the other; the cart — the purchase — is the point
  10: {
    box: HOWTO,
    cam: (g) => track(g, [[S[10].from, P(1.0, 0.5, 0.49)], [S[10].to, P(1.04, 0.5, 0.49), linear]]),
    over: (g, p) => {
      const c = p.P(0.5, 0.6);
      const ends: [number, number, number][] = [[0.24, 0.36, w10(4)], [0.76, 0.36, w10(7)], [0.2, 0.72, w10(9)], [0.78, 0.76, w10(12)]];
      return (
        <>
          {ends.map(([ex, ey, f], i) => {
            const e = p.P(ex, ey), last = i === 3, t = ramp(g, f - 4, f + 12, easeInOut);
            const d = `M ${c[0]} ${c[1]} Q ${(c[0] + e[0]) / 2} ${last || i === 2 ? e[1] + 40 : e[1] - 40} ${e[0]} ${e[1]}`;
            return (
              <React.Fragment key={i}>
                <Draw d={d} t={t} w={last ? 6 : 4} head color={last ? "#7CCBFF" : BLUE} />
                <Ring x={e[0]} y={e[1]} r={20 + (last ? 150 : 80) * ramp(g, f + 10, f + 28, easeOut)} alpha={hit(g, f + 10, 18)} w={last ? 5 : 3} />
                {last && <Glow x={e[0]} y={e[1]} r={280} alpha={0.75 * hit(g, f + 10, 26)} />}
              </React.Fragment>
            );
          })}
          <Glow x={c[0]} y={c[1]} r={260} alpha={0.25 + 0.12 * Math.sin(g / 7)} />
        </>
      );
    },
    front: (g) => (
      <>
        <Steps g={g} strip={["TARGET", "POSITION", "CONVERT"]} lit={[w10(4), w10(7), w10(11)]} rows={["잠재 고객 발굴", "고객별 가치 제안", "판매 전략 실험", "구매 전환 검증"]} at={[w10(4), w10(7), w10(9), w10(11)]} done={w10(12)} />
        <Label g={g} at={S[10].from + 8} x={928} y={HOWTO.y + HOWTO.h + 104} align="right" color={BLUE}>GTM · HOW TO</Label>
      </>
    ),
  },
  // 11 — what makes the difference now: the camera drifts past the scale; MAKING stays white, PLANNING and SELLING are blue — and joined
  11: {
    parallax: 0.4,
    cam: (g) => track(g, [[S[11].from, P(1.08, 0.46, 0.49)], [S[11].to, P(1.08, 0.54, 0.49), linear]]),
    under: (g, p) => <><Glow x={p.P(0.5, 0.42)[0]} y={p.P(0.5, 0.42)[1]} r={520} color={DEEP} alpha={0.5} /><Glow x={p.P(0.22, 0.56)[0]} y={p.P(0.22, 0.56)[1]} r={260} color="#C9D2DC" alpha={0.3 * hit(g, w11(3), 30)} /><Glow x={p.P(0.8, 0.5)[0]} y={p.P(0.8, 0.5)[1]} r={300} alpha={0.45 * hit(g, w11(6), 30) + 0.45 * hit(g, w11(8), 30)} /></>,
    front: (g) => {
      const ys = [Y - 12, Y + 82, Y + 176], at = [w11(3), w11(6), w11(8)], nx = X + 10, f = w11(10);
      return (
        <>
          {["MAKING", "PLANNING", "SELLING"].map((t, i) => <Tx key={t} g={g} at={at[i]} kind={i ? "slideL" : "mask"} x={X + 44} y={ys[i]} size={100} weight={900} spacing={-0.02} color={i ? BLUE : WHITE} scale={1 + 0.04 * hit(g, f, 14)} origin="0% 50%">{t}</Tx>)}
          <Draw d={`M ${nx} ${ys[0] + 58} V ${ys[1] + 58}`} t={ramp(g, at[1] - 4, at[1] + 6, easeOut)} w={3} glow={5} />
          <Draw d={`M ${nx} ${ys[1] + 58} V ${ys[2] + 58}`} t={ramp(g, at[2] - 4, at[2] + 6, easeOut)} w={3} glow={5} />
          {ys.map((y, i) => g >= at[i] ? <div key={i} style={{ position: "absolute", left: nx - 9, top: y + 49, width: 18, height: 18, borderRadius: 9, background: i ? BLUE : WHITE, transform: `scale(${(1 + 0.8 * hit(g, at[i], 8) + 0.6 * hit(g, f, 12)).toFixed(3)})` }} /> : null)}
          {ys.map((y, i) => <Ring key={i} x={nx} y={y + 58} r={10 + 46 * ramp(g, f + i * 3, f + i * 3 + 14, easeOut)} alpha={hit(g, f + i * 3, 14)} w={2} color={i ? BLUE : WHITE} />)}
        </>
      );
    },
  },
  // 12 — the ending begins: the camera travels along the blue road towards the summit
  12: {
    cam: (g) => track(g, [[S[12].from, P(1.0, 0.5, 0.5)], [w12(4), P(1.1, 0.56, 0.5), linear], [S[12].to, P(1.5, 0.72, 0.4), easeIn]]),
    look: (g) => ({ edge: 8 * ramp(g, w12(4), S[12].to) }),
    over: (g, p) => { const [x, y] = p.P(0.79, 0.12); return <Glow x={x} y={y} r={260} alpha={0.35 * ramp(g, w12(4), w12(10)) + 0.4 * hit(g, w12(10), 24)} color="#BFE6FF" />; },
    front: (g) => (
      <>
        <Tx g={g} at={w12(4)} kind="mask" x={X - 3} y={Y - 12} size={96} weight={900} spacing={-0.02}>WHAT TO MAKE</Tx>
        <Tx g={g} at={w12(7)} kind="mask" x={X - 3} y={Y + 84} size={96} weight={900} spacing={-0.02}>HOW TO SELL</Tx>
        <Rule g={g} at={w12(10)} y={Y + 200} w={760} h={5} />
        <Tx g={g} at={w12(10) + 3} kind="track" x={X + 2} y={Y + 216} size={38} weight={800} spacing={0.16} color={BLUE}>THE COMPETITIVE EDGE</Tx>
      </>
    ),
  },
};
export { W };
