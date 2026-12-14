import React from "react";
import { K } from "../data";
import { CutProps, Paper } from "../components/Kit";
import { Bars, Before, Bubble, Card, Check, Chip, Concept, Gfx, Person, Words } from "../components/Space";
import { Callout, FL, Hl, Ui, onCanvas } from "../components/Ui";
import { BLUE, LINE, MUTE, NAVY, NAVY_RGB, SOFT, T, VIOLET, VIOLET_RGB, WHITE, easeExpo, hit, kf, mix, ramp, rnd, spring } from "../theme";

/** C32 — BEFORE: one paper missing meant another visit. */
export const C32: React.FC<CutProps> = ({ f, g }) => {
  const pops = K(32, "pop");
  return (
    <>
      <Before f={f} />
      {Array.from({ length: 5 }, (_, i) => i === 3 ? (
        <div key={i} style={{ position: "absolute", left: 230 + i * 160, top: 216, width: 130, height: 170, borderRadius: 14, border: `3.5px dashed ${VIOLET}`, background: `rgba(${VIOLET_RGB},${0.05 + 0.07 * hit(f % 30, 0, 30)})`, boxSizing: "border-box", opacity: ramp(f, pops[0], pops[0] + 8), transform: `scale(${1 + 0.1 * hit(f, pops[0], 14)})`, display: "flex", alignItems: "center", justifyContent: "center", ...T(27, 800, VIOLET) }}>누락</div>
      ) : <Paper key={i} x={230 + i * 160} y={216} w={130} h={170} lines={4} opacity={ramp(f, 2 + i * 3, 12 + i * 3)} accent={i % 2 ? BLUE : NAVY} />)}
      <Person kind="rm" x={520} y={820} size={360} g={g} opacity={ramp(f, 0, 10)} mood="worry" />
      <div style={{ position: "absolute", left: 640, top: 470, width: 84, height: 84, borderRadius: "50%", background: NAVY, display: "flex", alignItems: "center", justifyContent: "center", ...T(52, 800, WHITE), lineHeight: 1, opacity: Math.min(1, spring(f, pops[0] + 10) * 1.8), transform: `scale(${mix(0.4, 1, Math.min(1.1, spring(f, pops[0] + 10, 0.3)))}) rotate(${Math.sin(f * 0.12) * 8}deg)` }}>?</div>
      <Person kind="customer" x={1440} y={820} size={400} g={g} opacity={ramp(f, 4, 14)} mood="worry" />
      <Bubble x={1030} y={220} w={590} text={"“서류 때문에\n다시 방문해야 하나요?”"} f={f} at={pops[1]} tail="right" size={38} />
    </>
  );
};

/** C33 — B-26: the AI tells in advance which papers are needed, and which are easily forgotten. */
export const C33: React.FC<CutProps> = ({ f }) => {
  const pops = K(33, "pop"), cam = kf(f, [[0, 1931, 1090, 1.35], [36, 1931, 1090, 1.35], [60, 1930, 1000, 1.95], [112, 1930, 1012, 2.02], [138, 1930, 1560, 1.95], [210, 1930, 1578, 2.02]]), P = onCanvas(FL, "B-26", cam);
  const a = ramp(f, pops[0], pops[0] + 12) * (1 - ramp(f, 106, 114)), b = ramp(f, pops[1] + 4, pops[1] + 16) * (1 - ramp(f, 202, 210));
  return (
    <>
      <Ui name="B-26" frame={FL} cam={cam} opacity={ramp(f, 0, 6)}>
        <Hl r={[1020, 786, 2838, 1206]} v={a} pad={8} fill={false} />
        <Hl r={[1609, 1340, 1702, 1830]} v={b} pad={8} />
        <Hl r={[1777, 1340, 2377, 1830]} v={ramp(f, pops[1] + 14, pops[1] + 26) * (1 - ramp(f, 202, 210))} pad={8} />
      </Ui>
      <Callout p={P(2838, 990)} x={1460} y={230} text="필요한 서류 안내" sub="AI 서류 · 반송 서류 요약" v={a} />
      <Callout p={P(1702, 1400)} x={1460} y={190} text="빠지기 쉬운 서류" sub="수급 빈도로 미리 알림" v={b} />
      <Callout p={P(2377, 1640)} x={1460} y={440} text="추천 근거 함께" sub="왜 필요한지 이유를 표시" v={ramp(f, pops[1] + 14, pops[1] + 28) * (1 - ramp(f, 202, 210))} tone="navy" />
    </>
  );
};

/** C34 — done in one visit. */
export const C34: React.FC<CutProps> = ({ f, g }) => {
  const h0 = K(34, "hit")[0], pop = K(34, "pop")[0], v = spring(f, h0 - 4);
  return (
    <>
      <Card x={240} y={330} w={620} h={250} opacity={Math.min(1, v * 1.8)} transform={`scale(${mix(0.85, 1, Math.min(1.06, v))})`} border={`2px solid ${VIOLET}`}>
        <div style={{ position: "absolute", left: 180, top: 56, ...T(24, 600, MUTE) }}>알림</div>
        <div style={{ position: "absolute", left: 180, top: 92, ...T(50, 800) }}>입금 완료</div>
        <Bars x={180} y={180} w={380} n={1} />
        <Concept x={470} y={22} />
      </Card>
      <Check x={330} y={455} size={120} f={f} at={h0} />
      <Person kind="customer" x={1340} y={810} size={450} g={g} opacity={ramp(f, 0, 8)} name="박 대표" mood="happy" />
      <Bubble x={900} y={190} w={560} text={"“한 번에 끝났네요!”"} f={f} at={pop} tail="right" size={44} />
    </>
  );
};

const Gear: React.FC<{ x: number; y: number; r: number; turn: number; colour: string; opacity: number }> = ({ x, y, r, turn, colour, opacity }) => (
  <svg width={r * 2.6} height={r * 2.6} viewBox="-130 -130 260 260" style={{ position: "absolute", left: x - r * 1.3, top: y - r * 1.3, opacity, transform: `rotate(${turn}deg)` }}>
    {Array.from({ length: 8 }, (_, i) => <rect key={i} x={-16} y={-122} width={32} height={46} rx={8} fill={colour} transform={`rotate(${i * 45})`} />)}
    <circle r={88} fill={colour} /><circle r={38} fill="#EAF3FA" />
  </svg>
);
/** C35 — the company goes ahead with its investment. */
export const C35: React.FC<CutProps> = ({ f }) => {
  const h0 = K(35, "hit")[0], v = spring(f, h0 - 8, 0.2);
  return (
    <>
      <div style={{ position: "absolute", left: 960 - 420, top: 470 - 420, width: 840, height: 840, borderRadius: "50%", background: `radial-gradient(circle, rgba(255,255,255,0.95) 0%, rgba(255,255,255,0) 66%)`, opacity: ramp(f, 0, 12) }} />
      <Gear x={700} y={380} r={64} turn={f * 2.4} colour={LINE} opacity={ramp(f, h0, h0 + 10)} />
      <Gear x={1230} y={330} r={46} turn={-f * 3.3} colour={`rgba(${VIOLET_RGB},0.35)`} opacity={ramp(f, h0 + 6, h0 + 16)} />
      {Array.from({ length: 10 }, (_, i) => { const t = ((f - h0 + i * 9) % 50) / 50; return f < h0 ? null : <div key={i} style={{ position: "absolute", left: 700 + rnd(i) * 520, top: 620 - t * 380, width: 12, height: 12, borderRadius: "50%", background: i % 2 ? VIOLET : BLUE, opacity: Math.sin(Math.PI * t) * 0.6 }} />; })}
      <div style={{ position: "absolute", left: 660, top: 640, width: 600, height: 14, borderRadius: 7, background: `rgba(${NAVY_RGB},0.12)`, opacity: ramp(f, 4, 14) }} />
      <Gfx name="factory" x={960} y={470 + (1 - Math.min(1, v)) * 90} size={400} opacity={Math.min(1, v * 1.6)} transform={`scale(${mix(0.8, 1, Math.min(1.05, v))})`} />
      <Words x={960} y={690} text="설비 투자 시작" f={f} at={h0 + 8} step={6} size={84} accent={["시작"]} />
      <div style={{ position: "absolute", inset: 0, background: WHITE, opacity: hit(f, h0, 16) * 0.55 }} />
      <div style={{ display: "none" }}>{SOFT}{easeExpo(0)}</div>
    </>
  );
};
export { Chip };
