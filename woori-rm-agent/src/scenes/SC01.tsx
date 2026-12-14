import React from "react";
import { K } from "../data";
import { CutProps, Panel, Paper } from "../components/Kit";
import { Back, Bubble, Chip, Clock, Flow, Gfx, Orb, Person, Words, drift } from "../components/Space";
import { BLUE, LINE, MUTE, NAVY, NAVY_RGB, SHADOW_SOFT, SOFT, T, VIOLET, VIOLET_RGB, WHITE, easeExpo, easeInOut, hit, mix, ramp, rnd, spring } from "../theme";

/** C1 — the RM, facing us. A slow push in; behind her the arc of a day. */
export const C1: React.FC<CutProps> = ({ f, g }) => {
  const z = mix(1, 1.07, ramp(f, 0, 130, easeInOut)), v = spring(f, 6), day = ramp(f, 16, 118, easeInOut);
  const ax = 960 - 520 * Math.cos(Math.PI * day), ay = 640 - 400 * Math.sin(Math.PI * day);
  return (
    <div style={{ position: "absolute", inset: 0, transform: `scale(${z})`, transformOrigin: "50% 60%" }}>
      <div style={{ position: "absolute", left: 960 - 310, top: 460 - 310, width: 620, height: 620, borderRadius: "50%", background: "radial-gradient(circle, rgba(255,255,255,0.95) 0%, rgba(255,255,255,0.5) 60%, rgba(255,255,255,0) 72%)", opacity: ramp(f, 0, 14), transform: `scale(${mix(0.8, 1, ramp(f, 0, 24, easeExpo))})` }} />
      <svg width={1920} height={1080} style={{ position: "absolute", left: 0, top: 0 }}>
        <path d="M440 640 A520 400 0 0 1 1480 640" fill="none" stroke={LINE} strokeWidth={3} strokeDasharray="4 14" strokeLinecap="round" opacity={ramp(f, 10, 26)} />
        <path d="M440 640 A520 400 0 0 1 1480 640" fill="none" stroke={VIOLET} strokeWidth={3.5} strokeLinecap="round" pathLength={1} strokeDasharray="1 1" strokeDashoffset={1 - day} opacity={0.55} />
        <circle cx={ax} cy={ay} r={22} fill={VIOLET} opacity={0.16 * ramp(f, 16, 24)} />
        <circle cx={ax} cy={ay} r={10} fill={VIOLET} stroke={WHITE} strokeWidth={3} opacity={ramp(f, 16, 24)} />
      </svg>
      <Person kind="rm" x={960} y={800 + (1 - Math.min(1, v)) * 50} size={540} g={g} opacity={Math.min(1, v * 1.6)} />
      <div style={{ position: "absolute", left: 660, top: 818, width: 600, textAlign: "center", opacity: ramp(f, 26, 38), transform: `translateY(${(1 - ramp(f, 26, 40, easeExpo)) * 14}px)` }}>
        <div style={{ display: "inline-flex", alignItems: "center", gap: 14, padding: "11px 28px", borderRadius: 999, background: WHITE, boxShadow: SHADOW_SOFT }}>
          <span style={{ ...T(20, 700, WHITE), background: BLUE, borderRadius: 8, padding: "3px 11px" }}>기업금융 RM</span>
          <span style={T(30, 700)}>김우리 과장</span>
        </div>
      </div>
    </div>
  );
};

const LAYERS = [[1000, 250, 420, 270, -5, 0], [1330, 190, 300, 390, 6, 1], [1120, 470, 440, 280, 3, 0], [1470, 480, 290, 370, -7, 1], [840, 560, 330, 230, -8, 0]];
/** C2 — screens and papers pile up around the RM. */
export const C2: React.FC<CutProps> = ({ f, g }) => {
  const pops = K(2, "pop"), [dx, dy] = drift(g, 1);
  return (
    <>
      {Array.from({ length: 14 }, (_, i) => { const v = ramp(f, 70 + i * 3, 84 + i * 3), x = 760 + (i % 7) * 160 + rnd(i) * 40, y = 150 + Math.floor(i / 7) * 520 + rnd(i + 9) * 60; return <div key={i} style={{ position: "absolute", left: x + dx * 0.5, top: y + dy * 0.5, width: 118, height: 78, borderRadius: 12, background: "rgba(255,255,255,0.55)", border: `1.5px solid ${LINE}`, opacity: v * 0.8, transform: `scale(${mix(0.7, 1, v)})` }}><div style={{ margin: "12px 12px 0", height: 7, width: 50, borderRadius: 4, background: LINE }} /><div style={{ margin: "9px 12px 0", height: 6, borderRadius: 3, background: SOFT }} /></div>; })}
      {LAYERS.map(([x, y, w, h, rot, kind], i) => {
        const v = spring(f, pops[i]), o = Math.min(1, v * 1.8), fl = Math.sin(g * 0.045 + i * 1.7) * 7;
        const tf = `translate(${dx * (0.6 + i * 0.25)}px, ${dy * (0.6 + i * 0.25) + fl + (1 - Math.min(1, v)) * 60}px)`;
        return (
          <div key={i} style={{ position: "absolute", left: 0, top: 0, transform: tf }}>
            {kind ? <Paper x={x} y={y} w={w} h={h} rot={rot} opacity={o} scale={mix(0.85, 1, Math.min(1.05, v))} lines={6} f={f} at={pops[i] + 4} accent={i === 1 ? BLUE : NAVY} /> : (
              <div style={{ position: "absolute", left: x, top: y, width: w, height: h, borderRadius: 18, background: WHITE, border: "1.5px solid #DDEAF4", boxShadow: SHADOW_SOFT, opacity: o, transform: `rotate(${rot}deg) scale(${mix(0.85, 1, Math.min(1.05, v))})`, overflow: "hidden" }}>
                <div style={{ height: 40, background: i === 0 ? NAVY : SOFT, display: "flex", alignItems: "center", gap: 7, paddingLeft: 16 }}>{[0, 1, 2].map((k) => <span key={k} style={{ width: 9, height: 9, borderRadius: "50%", background: i === 0 ? "rgba(255,255,255,0.5)" : LINE }} />)}</div>
                {Array.from({ length: 4 }, (_, k) => <div key={k} style={{ margin: "17px 20px 0", display: "flex", gap: 12 }}><div style={{ width: 70, height: 11, borderRadius: 6, background: LINE }} /><div style={{ width: (w - 150) * ramp(f, pops[i] + 6 + k * 4, pops[i] + 18 + k * 4, easeExpo), height: 11, borderRadius: 6, background: k === 1 ? `rgba(${VIOLET_RGB},0.4)` : SOFT }} /></div>)}
              </div>
            )}
          </div>
        );
      })}
      {Array.from({ length: 6 }, (_, i) => { const t = ((f + i * 23) % 120) / 120, x = 780 + rnd(i + 3) * 900 + t * 140, y = 760 - t * 520 - rnd(i) * 60; return <Gfx key={i} name="document" x={x} y={y} size={84 + rnd(i + 5) * 40} opacity={ramp(f, 30, 44) * Math.sin(Math.PI * t) * 0.85} transform={`rotate(${(rnd(i) - 0.5) * 50 + t * 80}deg)`} />; })}
      <Person kind="rm" x={470} y={810} size={450} g={g} opacity={ramp(f, 0, 8)} mood={f > 40 ? "worry" : "neutral"} />
    </>
  );
};

/** C3 — read, copy, check again: a loop. (The red arrow of the storyboard is drawn in the film's own colours.) */
export const C3: React.FC<CutProps> = ({ f, g }) => {
  const pops = K(3, "pop"), scan = ((f - pops[0]) % 44) / 44, loop = Math.max(0, f - pops[2]);
  const turns = Math.floor(loop / 22);
  return (
    <>
      <Paper x={250} y={250} w={380} h={470} title="제출 서류" lines={7} opacity={ramp(f, 2, 12)} />
      {f >= pops[0] ? <div style={{ position: "absolute", left: 270, top: 410 + scan * 250, width: 340, height: 34, borderRadius: 8, background: `rgba(${VIOLET_RGB},0.14)`, border: `2px solid rgba(${VIOLET_RGB},0.5)`, opacity: ramp(f, pops[0], pops[0] + 6) }} /> : null}
      <Panel x={1290} y={250} w={400} h={470} title="업무 단말" opacity={ramp(f, 6, 16)}>
        {Array.from({ length: 5 }, (_, i) => { const t = ((f - pops[1] - i * 12) % 60 + 60) % 60, on = f >= pops[1] + i * 12; return <div key={i} style={{ position: "absolute", left: 28, top: 96 + i * 68, width: 344, height: 48, borderRadius: 10, background: SOFT, border: `1.5px solid ${LINE}` }}><div style={{ position: "absolute", left: 14, top: 18, width: 60, height: 10, borderRadius: 5, background: LINE }} />{on ? <div style={{ position: "absolute", left: 96, top: 18, width: 220 * ramp(t, 0, 16), height: 10, borderRadius: 5, background: NAVY, opacity: 0.55 }} /> : null}</div>; })}
      </Panel>
      <Flow pts={[[650, 420], [1270, 420]]} p={ramp(f, pops[1] - 8, pops[1] + 8, easeExpo)} t={f / 40} n={3} colour={BLUE} width={4} />
      <Flow pts={[[1270, 610], [960, 770], [650, 610]]} p={ramp(f, pops[2] - 6, pops[2] + 12, easeExpo)} t={loop / 44} n={2} colour={VIOLET} width={5} curve={0.6} />
      <Chip x={440} y={196} text="읽고" tone="navy" size={30} align="center" opacity={ramp(f, pops[0], pops[0] + 8)} transform={`translateY(${(1 - ramp(f, pops[0], pops[0] + 10, easeExpo)) * 14}px)`} />
      <Chip x={960} y={372} text="옮겨 적고" tone="blue" size={30} align="center" opacity={ramp(f, pops[1], pops[1] + 8)} transform={`translateY(${(1 - ramp(f, pops[1], pops[1] + 10, easeExpo)) * 14}px)`} />
      <Chip x={960} y={792} text="다시 확인" tone="violet" size={30} align="center" opacity={ramp(f, pops[2], pops[2] + 8)} transform={`scale(${1 + 0.1 * hit(loop % 22, 0, 8)})`} />
      <div style={{ position: "absolute", left: 960 - 70, top: 520, width: 140, height: 140, opacity: ramp(f, pops[2], pops[2] + 10) }}>
        <svg viewBox="-70 -70 140 140" width={140} height={140} style={{ transform: `rotate(${-loop * 9}deg)` }}><path d="M0 -50 A50 50 0 1 1 -43 -25" fill="none" stroke={VIOLET} strokeWidth={9} strokeLinecap="round" /><path d="M-60 -34 L-43 -25 L-40 -46" fill="none" stroke={VIOLET} strokeWidth={9} strokeLinecap="round" strokeLinejoin="round" /></svg>
        <div style={{ position: "absolute", inset: 0, display: "flex", alignItems: "center", justifyContent: "center", ...T(34, 800, VIOLET) }}>{`×${turns + 1}`}</div>
      </div>
    </>
  );
};

/** C4 — meanwhile the customer waits. */
export const C4: React.FC<CutProps> = ({ f, g }) => (
  <>
    <Clock x={1560} y={300} size={210} turn={f / 22} opacity={ramp(f, 10, 20)} />
    {[0, 1, 2].map((i) => <div key={i} style={{ position: "absolute", left: 1560 - 150 - i * 34, top: 300 - 150 - i * 34, width: 300 + i * 68, height: 300 + i * 68, borderRadius: "50%", border: `2px solid rgba(${NAVY_RGB},${0.1 - i * 0.025})`, opacity: ramp(f, 14 + i * 5, 26 + i * 5), transform: `scale(${1 + 0.03 * Math.sin(f * 0.1 - i)})` }} />)}
    <Person kind="customer" x={1180} y={800} size={420} g={g} opacity={ramp(f, 2, 12)} name="박 대표" mood="worry" />
    <Bubble x={760} y={250} w={470} text={"“아직 검토 중인가요?”"} f={f} at={24} tail="right" size={38} />
    <Back x={470} y={890} size={600} opacity={ramp(f, 0, 10)} g={g} />
  </>
);

/** C5 — what if an AI Agent worked alongside? The orb arrives; the six steps appear above. */
export const C5: React.FC<CutProps> = ({ f, g }) => {
  const h0 = K(5, "hit")[0], v = spring(f, h0 - 14, 0.22);
  return (
    <>
      {[0, 1, 2].map((i) => { const k = ramp(f, h0 + i * 7, h0 + 40 + i * 7, easeExpo); return k <= 0 || k >= 1 ? null : <div key={i} style={{ position: "absolute", left: 960 - 130 - 330 * k, top: 430 - 130 - 330 * k, width: 260 + 660 * k, height: 260 + 660 * k, borderRadius: "50%", border: `3px solid ${VIOLET}`, opacity: (1 - k) * 0.5 }} />; })}
      <Orb x={960} y={430} size={250} g={g} opacity={Math.min(1, v * 1.6)} scale={mix(0.3, 1, Math.min(1.08, v))} />
      <Words x={960} y={640} text="우리 AI Agent와 함께라면?" f={f} at={h0 + 6} step={5} size={76} accent={["AI", "Agent"]} />
    </>
  );
};
export { MUTE, NAVY };
