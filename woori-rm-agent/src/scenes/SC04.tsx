import React from "react";
import { K } from "../data";
import { Btn, CutProps, Panel, Row, Tick } from "../components/Kit";
import { Bars, Bubble, Card, Check, Chip, Concept, Flow, Gfx, Orb, Person } from "../components/Space";
import { Callout, Cursor, FL, Hl, Modal, Ui, onCanvas, path } from "../components/Ui";
import { BLUE, BLUE_RGB, LINE, MUTE, NAVY, NAVY_RGB, SHADOW, SHADOW_SOFT, SOFT, T, VIOLET, VIOLET_RGB, WHITE, easeExpo, easeInOut, hit, kf, mix, ramp, spring } from "../theme";

const Table: React.FC<{ opacity: number }> = ({ opacity }) => (
  <div style={{ position: "absolute", left: 0, top: 0, opacity }}>
    <div style={{ position: "absolute", left: 640, top: 700, width: 640, height: 34, borderRadius: 17, background: WHITE, boxShadow: SHADOW }} />
    <div style={{ position: "absolute", left: 930, top: 734, width: 60, height: 80, background: `linear-gradient(180deg, #DCE9F4, ${SOFT})`, borderRadius: "0 0 10px 10px" }} />
    <div style={{ position: "absolute", left: 850, top: 806, width: 220, height: 16, borderRadius: 8, background: "#DCE9F4" }} />
  </div>
);

/** C14 — the meeting: the customer needs to expand, and worries about the figures. */
export const C14: React.FC<CutProps> = ({ f, g }) => {
  const pop = K(14, "pop")[0];
  return (
    <>
      <Person kind="rm" x={500} y={810} size={430} g={g} opacity={ramp(f, 0, 10)} name="김우리 과장" />
      <Person kind="customer" x={1420} y={810} size={430} g={g} opacity={ramp(f, 6, 16)} name="박 대표" role="(주)뉴로모션" mood={f > 40 ? "worry" : "neutral"} />
      <Table opacity={ramp(f, 4, 14)} />
      <Bubble x={800} y={170} w={640} text={"“설비를 늘려야 하는데,\n아직 재무가 약해서요…”"} f={f} at={pop} tail="right" size={40} />
      <div style={{ position: "absolute", left: 560, top: 420, opacity: Math.min(1, spring(f, pop + 34) * 1.8), transform: `scale(${mix(0.8, 1, Math.min(1.06, spring(f, pop + 34)))})`, display: "flex", alignItems: "center", gap: 12, padding: "10px 24px 10px 12px", borderRadius: 999, background: WHITE, boxShadow: SHADOW_SOFT, ...T(27, 700) }}>
        <span style={{ width: 50, height: 50, borderRadius: "50%", background: SOFT, display: "inline-block", position: "relative" }}><Gfx name="factory" x={25} y={25} size={42} /></span>설비 증설
      </div>
      <div style={{ position: "absolute", left: 820, top: 480, opacity: Math.min(1, spring(f, pop + 56) * 1.8), transform: `scale(${mix(0.8, 1, Math.min(1.06, spring(f, pop + 56)))})`, display: "flex", alignItems: "center", gap: 12, padding: "10px 24px 10px 12px", borderRadius: 999, background: WHITE, boxShadow: SHADOW_SOFT, ...T(27, 700) }}>
        <svg width={50} height={50} viewBox="0 0 50 50"><circle cx="25" cy="25" r="25" fill={SOFT} /><path d="M12 17 L21 25 L28 21 L38 33" fill="none" stroke={VIOLET} strokeWidth={4} strokeLinecap="round" strokeLinejoin="round" /><path d="M38 24 V33 H29" fill="none" stroke={VIOLET} strokeWidth={4} strokeLinecap="round" strokeLinejoin="round" /></svg>재무 고민
      </div>
    </>
  );
};

const NOTES = ["상담 요약", "고객 니즈", "후속 조치"];
/** C15 — with the customer's consent the AI listens, writes down and sorts out the essentials. */
export const C15: React.FC<CutProps> = ({ f, g }) => {
  const h0 = K(15, "hit")[0], pops = K(15, "pop");
  return (
    <>
      <Person kind="rm" x={250} y={810} size={300} g={g} opacity={ramp(f, 0, 8)} />
      <Person kind="customer" x={570} y={810} size={300} g={g} opacity={ramp(f, 0, 8)} mood="neutral" />
      <Chip x={410} y={196} text="고객 동의 완료" tone="white" size={25} align="center" opacity={ramp(f, 2, 10)} dot />
      <Check x={268} y={196} size={44} f={f} at={6} />
      <Chip x={410} y={262} text="상담 기록 중" tone="violet" size={25} align="center" opacity={ramp(f, h0, h0 + 8) * (0.75 + 0.25 * Math.sin(f * 0.3))} transform={`scale(${1 + 0.12 * hit(f, h0, 12)})`} dot />
      <div style={{ position: "absolute", left: 170, top: 330, width: 480, height: 130, opacity: ramp(f, h0, h0 + 10) }}>
        {Array.from({ length: 30 }, (_, i) => { const a = 0.5 + 0.5 * Math.sin(f * 0.42 + i * 0.9), b = 0.5 + 0.5 * Math.sin(f * 0.23 + i * 0.37), h = 14 + 100 * a * b * (0.4 + 0.6 * Math.sin((Math.PI * i) / 29)); return <div key={i} style={{ position: "absolute", left: i * 16, top: 65 - h / 2, width: 8, height: h, borderRadius: 4, background: i % 3 === 0 ? VIOLET : BLUE, opacity: 0.8 }} />; })}
      </div>
      <Flow pts={[[660, 395], [850, 470]]} p={ramp(f, h0 + 6, h0 + 24)} t={f / 28} n={3} colour={BLUE} />
      <Orb x={950} y={470} size={170} g={g} opacity={ramp(f, h0 - 6, h0 + 6)} scale={mix(0.6, 1, Math.min(1.06, spring(f, h0 - 6)))} />
      <Concept x={1240} y={138} opacity={ramp(f, pops[0], pops[0] + 8)} />
      {NOTES.map((t, i) => { const v = spring(f, pops[i]), y = 186 + i * 214; return (
        <React.Fragment key={i}>
          <Flow pts={[[1050, 470], [1240, y + 86]]} p={ramp(f, pops[i] - 12, pops[i] + 4)} t={f / 26} n={1} colour={VIOLET} />
          <Card x={1240} y={y} w={560} h={182} opacity={Math.min(1, v * 1.8)} transform={`translateX(${(1 - Math.min(1, v)) * 40}px)`}>
            <div style={{ position: "absolute", left: 0, top: 26, width: 8, height: 44, borderRadius: "0 4px 4px 0", background: VIOLET }} />
            <div style={{ position: "absolute", left: 30, top: 26, ...T(30, 800) }}>{t}</div>
            <Bars x={30} y={92} w={490} n={3} gap={26} f={f} at={pops[i] + 6} step={7} />
          </Card>
        </React.Fragment>
      ); })}
    </>
  );
};

/** C16 — the RM only checks, and files the record. */
export const C16: React.FC<CutProps> = ({ f, g }) => {
  const ticks = K(16, "tick"), click = K(16, "click")[0], h0 = K(16, "hit")[0], done = f >= h0;
  const cur = path(f, [[24, 1560, 760], [ticks[0] - 3, 1252, 308], [ticks[0] + 4, 1252, 308], [ticks[1] - 3, 1252, 474], [ticks[1] + 4, 1252, 474], [ticks[2] - 3, 1252, 640], [ticks[2] + 6, 1252, 640], [click - 4, 990, 808]]);
  return (
    <>
      <Person kind="rm" x={300} y={810} size={400} g={g} opacity={ramp(f, 0, 10)} />
      <Panel x={600} y={130} w={720} h={740} title="상담 기록" opacity={ramp(f, 0, 10)} transform={`translateY(${(1 - ramp(f, 0, 14, easeExpo)) * 30}px)`}>
        {NOTES.map((t, i) => (
          <div key={i} style={{ position: "absolute", left: 28, top: 88 + i * 166, width: 664, height: 150, borderRadius: 18, background: f >= ticks[i] ? `rgba(${VIOLET_RGB},0.05)` : SOFT, border: `1.5px solid ${f >= ticks[i] ? `rgba(${VIOLET_RGB},0.4)` : LINE}` }}>
            <div style={{ position: "absolute", left: 24, top: 18, ...T(26, 800) }}>{t}</div>
            <div style={{ position: "absolute", left: 132 + (i === 2 ? 0 : 0), top: 21, ...T(18, 700, VIOLET), background: `rgba(${VIOLET_RGB},0.1)`, borderRadius: 8, padding: "3px 10px" }}>AI 정리</div>
            <Bars x={24} y={70} w={540} n={3} gap={24} />
            <Tick x={606} y={56} f={f} at={ticks[i]} size={38} />
          </div>
        ))}
        <Btn x={205} y={648} w={310} h={64} text={done ? "등록 완료" : "확인 후 등록"} press={hit(f, click - 2, 10)} tone={done ? "navy" : "violet"} size={27} />
      </Panel>
      <Chip x={1400} y={330} text="AI가 정리" tone="violet" size={27} opacity={ramp(f, 14, 24)} dot />
      <Chip x={1400} y={420} text="직원이 확인" tone="navy" size={27} opacity={ramp(f, ticks[0] + 4, ticks[0] + 14)} dot />
      <Chip x={1400} y={770} text="상담 기록 등록" tone="white" size={27} opacity={ramp(f, h0, h0 + 8)} transform={`scale(${1 + 0.1 * hit(f, h0, 12)})`} />
      <Check x={1372} y={770} size={46} f={f} at={h0 + 2} />
      <Cursor p={cur} f={f} clicks={[...ticks, click]} opacity={ramp(f, 24, 32) * (1 - ramp(f, 140, 148))} />
    </>
  );
};

/** C17 — B-12 → B-13: the policy funds the company can get, and the conditions. */
export const C17: React.FC<CutProps> = ({ f }) => {
  const click = K(17, "click")[0], pops = K(17, "pop");
  const cam = kf(f, [[0, 1920, 1138, 1], [22, 2055, 1150, 1.6], [click + 2, 2055, 1150, 1.6], [click + 20, 2105, 1204, 1.45], [pops[1] - 12, 2105, 1204, 1.45], [pops[1] + 12, 2114, 1420, 1.95], [180, 2114, 1434, 2.02]]), P = onCanvas(FL, "B-12", cam);
  const cur = path(f, [[34, 1250, 760], [click - 4, ...P(1700, 1212)]]);
  const a = ramp(f, pops[0], pops[0] + 12) * (1 - ramp(f, click, click + 8)), b = ramp(f, pops[1] + 8, pops[1] + 20) * (1 - ramp(f, 172, 180));
  return (
    <>
      <Ui name="B-12" frame={FL} cam={cam} opacity={ramp(f, 0, 6)}>
        <Hl r={[920, 1118, 3190, 1290]} v={a} pad={6} />
        <Modal name="B-13" r={[1144, 458, 3066, 1949]} v={ramp(f, click + 1, click + 14)} />
        <Hl r={[1198, 1194, 3030, 1769]} v={b} pad={8} fill={false} />
      </Ui>
      <Callout p={P(3190, 1204)} x={1460} y={300} text="AI 추천 1위 정책자금" sub="기업 조건에 맞는 순서로 제안" v={a} />
      <Callout p={P(3030, 1330)} x={1460} y={230} text="지원 요건 바로 확인" sub="대상 · 한도 · 조건을 한 화면에" v={b} />
      {["지원 대상", "지원 한도", "지원 조건"].map((t, i) => <React.Fragment key={i}><Chip x={1520} y={420 + i * 70} text={t} tone="white" size={24} opacity={ramp(f, pops[1] + 22 + i * 8, pops[1] + 30 + i * 8) * (1 - ramp(f, 172, 180))} /><Check x={1486} y={420 + i * 70} size={40} f={f < 172 ? f : -1} at={pops[1] + 24 + i * 8} /></React.Fragment>)}
      <Cursor p={cur} f={f} clicks={[click]} opacity={ramp(f, 34, 42) * (1 - ramp(f, click + 14, click + 22))} />
    </>
  );
};

const AX = (i: number) => 600 + i * 120, FX = (i: number) => 570 + i * 76, SX = (i: number) => 600 + i * 180;
const Y1 = 196, Y2 = 348, Y3 = 512, Y4 = 706, LIT_F = [4, 8, 12], LIT_S = [0, 3, 5], AG = 3;
const sysOf = (i: number) => Math.min(6, Math.round((FX(i) - 600) / 180));
/** The four layers: agents, the MCP standard link, callable functions, the bank's systems.
 *  `b` = the frames at which the layers arrive, `focus` (0–1) dims everything the loan agent does not need. */
const Mcp: React.FC<{ f: number; g: number; b: number[]; grow?: number; focus?: number; req?: number[]; back?: number }> = ({ f, g, b, grow = -1e6, focus = 0, req = [], back = -1e6 }) => {
  const L = (i: number) => ramp(f, b[i], b[i] + 14, easeExpo), dim = (on: boolean) => (on ? 1 : 1 - 0.78 * focus);
  const count = (n: number, at: number) => `${Math.round(n * ramp(f, at + 4, at + 30, easeExpo))}개+`;
  const pulse = (x1: number, y1: number, x2: number, y2: number, at: number, colour: string, key: string) => { const t = ramp(f, at, at + 22, easeInOut); return t <= 0 || t >= 1 ? null : <g key={key}><circle cx={mix(x1, x2, t)} cy={mix(y1, y2, t)} r={13} fill={colour} opacity={0.22} /><circle cx={mix(x1, x2, t)} cy={mix(y1, y2, t)} r={6.5} fill={colour} /></g>; };
  const labels: [string, number, number, number][] = [["AI Agent", 250, Y1, 0], ["MCP 표준 연결", 0, Y2, 1], ["호출 기능", 360, Y3, 2], ["업무 시스템", 20, Y4, 3]];
  return (
    <>
      {labels.map(([name, n, y, i]) => (
        <div key={i} style={{ position: "absolute", left: 96, top: y - 56, width: 380, height: 112, opacity: L(i), transform: `translateX(${(1 - L(i)) * -30}px)` }}>
          <div style={{ position: "absolute", left: 0, top: 0, width: 8, height: 112, borderRadius: 4, background: i === 1 ? VIOLET : NAVY }} />
          <div style={{ position: "absolute", left: 30, top: n ? 6 : 34, ...T(n ? 27 : 33, n ? 600 : 800, n ? MUTE : VIOLET) }}>{name}</div>
          {n ? <div style={{ position: "absolute", left: 30, top: 42, ...T(52, 800) }}>{count(n, b[i])}</div> : null}
        </div>
      ))}
      <svg width={1920} height={1080} style={{ position: "absolute", left: 0, top: 0 }}>
        {Array.from({ length: 10 }, (_, i) => <line key={`a${i}`} x1={AX(i)} y1={Y1 + 34} x2={AX(i)} y2={mix(Y1 + 34, Y2 - 40, L(1))} stroke={i === AG && focus ? VIOLET : LINE} strokeWidth={i === AG && focus ? 4 : 2.5} opacity={L(0) * dim(i === AG)} />)}
        {Array.from({ length: 16 }, (_, i) => <line key={`f${i}`} x1={FX(i)} y1={Y2 + 40} x2={FX(i)} y2={mix(Y2 + 40, Y3 - 30, L(2))} stroke={LIT_F.includes(i) && focus ? VIOLET : LINE} strokeWidth={LIT_F.includes(i) && focus ? 4 : 2.5} opacity={L(1) * dim(LIT_F.includes(i))} />)}
        {Array.from({ length: 16 }, (_, i) => { const s = sysOf(i), on = LIT_F.includes(i) && focus > 0; if (s === 6 && f < grow) return null; return <path key={`s${i}`} d={`M${FX(i)} ${Y3 + 30} C${FX(i)} ${Y3 + 100} ${SX(s)} ${Y4 - 140} ${SX(s)} ${Y4 - 62}`} fill="none" stroke={on ? VIOLET : LINE} strokeWidth={on ? 4 : 2.5} pathLength={1} strokeDasharray="1 1" strokeDashoffset={1 - (s === 6 ? ramp(f, grow + 6, grow + 22) : L(3))} opacity={dim(LIT_F.includes(i))} />; })}
        {req.length ? <>
          {pulse(AX(AG), Y1 + 34, AX(AG), Y2 - 40, req[0], VIOLET, "r0")}
          {LIT_F.map((i) => pulse(FX(i), Y2 + 40, FX(i), Y3 - 30, req[1], VIOLET, `r1${i}`))}
          {LIT_F.map((i, k) => pulse(FX(i), Y3 + 30, SX(LIT_S[k]), Y4 - 62, req[2], VIOLET, `r2${i}`))}
          {LIT_F.map((i, k) => pulse(SX(LIT_S[k]), Y4 - 62, FX(i), Y3 + 30, back, BLUE, `b2${i}`))}
          {LIT_F.map((i) => pulse(FX(i), Y3 - 30, FX(i), Y2 + 40, back + 16, BLUE, `b1${i}`))}
          {pulse(AX(AG), Y2 - 40, AX(AG), Y1 + 34, back + 32, BLUE, "b0")}
        </> : null}
      </svg>
      {Array.from({ length: 10 }, (_, i) => { const v = spring(f, b[0] + i * 2), on = i === AG; return <div key={i} style={{ position: "absolute", left: AX(i) - 34, top: Y1 - 34, width: 68, height: 68, borderRadius: "50%", background: WHITE, boxShadow: on && focus ? `0 0 0 ${5 * focus}px rgba(${VIOLET_RGB},0.35), ${SHADOW_SOFT}` : SHADOW_SOFT, opacity: Math.min(1, v * 1.8) * dim(on), transform: `scale(${mix(0.5, 1, Math.min(1.08, v)) * (on ? 1 + 0.18 * focus : 1)})` }}><Gfx name="agent" x={34} y={34} size={48} /></div>; })}
      <div style={{ position: "absolute", left: 540, top: Y2 - 40, width: 1200, height: 80, borderRadius: 40, background: `linear-gradient(90deg, ${VIOLET} 0%, #3E56D8 55%, ${BLUE} 100%)`, boxShadow: `0 16px 36px rgba(${VIOLET_RGB},0.3)`, opacity: L(1), transform: `scaleX(${mix(0.3, 1, L(1))})`, overflow: "hidden" }}>
        <div style={{ position: "absolute", left: ((g * 9) % 1500) - 300, top: 0, width: 260, height: 80, background: "linear-gradient(90deg, rgba(255,255,255,0) 0%, rgba(255,255,255,0.28) 50%, rgba(255,255,255,0) 100%)" }} />
      </div>
      <div style={{ position: "absolute", left: 540, top: Y2 - 40, width: 1200, height: 80, display: "flex", alignItems: "center", justifyContent: "center", ...T(33, 800, WHITE), letterSpacing: "0.02em", opacity: ramp(f, b[1] + 6, b[1] + 16) }}>MCP 표준 연결</div>
      {Array.from({ length: 16 }, (_, i) => { const v = spring(f, b[2] + i), on = LIT_F.includes(i) && focus > 0; return <div key={i} style={{ position: "absolute", left: FX(i) - 27, top: Y3 - 27, width: 54, height: 54, borderRadius: 14, background: on ? VIOLET : WHITE, border: `2px solid ${on ? VIOLET : LINE}`, boxShadow: SHADOW_SOFT, opacity: Math.min(1, v * 1.8) * dim(LIT_F.includes(i)), transform: `scale(${mix(0.5, 1, Math.min(1.08, v))})`, boxSizing: "border-box" }}><div style={{ margin: "14px 12px 0", height: 6, borderRadius: 3, background: on ? WHITE : NAVY, opacity: 0.8 }} /><div style={{ margin: "7px 12px 0", height: 6, width: 18, borderRadius: 3, background: on ? WHITE : BLUE, opacity: 0.6 }} /></div>; })}
      {Array.from({ length: 7 }, (_, i) => { const fresh = i === 6, v = spring(f, fresh ? grow : b[3] + i * 3), on = LIT_S.includes(i); if (fresh && f < grow) return null; return (
        <div key={i} style={{ position: "absolute", left: 0, top: 0, opacity: Math.min(1, v * 1.8) * dim(on), transform: `translateY(${(1 - Math.min(1, v)) * 24}px)` }}>
          {fresh ? <div style={{ position: "absolute", left: SX(i) - 66, top: Y4 - 66, width: 132, height: 132, borderRadius: 30, border: `3px dashed ${VIOLET}`, background: `rgba(${VIOLET_RGB},0.06)`, boxSizing: "border-box" }} /> : null}
          {on && focus ? <div style={{ position: "absolute", left: SX(i) - 66, top: Y4 - 66, width: 132, height: 132, borderRadius: 30, border: `3px solid ${VIOLET}`, opacity: focus, boxSizing: "border-box" }} /> : null}
          <Gfx name="server" x={SX(i)} y={Y4} size={108} />
          <div style={{ position: "absolute", left: SX(i) - 90, top: Y4 + 70, width: 180, textAlign: "center", ...T(24, 700, fresh ? VIOLET : NAVY) }}>{i === 0 ? "계정계" : i === 5 ? "정보계" : fresh ? "신규 시스템" : ""}</div>
        </div>
      ); })}
      {[1, 2, 3, 4].map((i) => <div key={i} style={{ position: "absolute", left: SX(i) - 14, top: Y4 + 82, width: 28, height: 6, borderRadius: 3, background: LINE, opacity: L(3) * (1 - 0.6 * focus) }} />)}
    </>
  );
};

/** C18 — how the agents reach the bank's systems: one standard link. */
export const C18: React.FC<CutProps> = ({ f, g }) => {
  const b = K(18, "pop"), h0 = K(18, "hit")[0];
  return (
    <>
      <Concept x={1770} y={108} text="개념도" opacity={ramp(f, 6, 14)} />
      <Mcp f={f} g={g} b={b} grow={h0} />
      <Chip x={1140} y={842} text="새 시스템도 같은 표준으로 연결" tone="violet" size={27} align="center" opacity={ramp(f, h0 + 4, h0 + 14)} transform={`translateY(${(1 - ramp(f, h0 + 4, h0 + 18, easeExpo)) * 14}px)`} dot />
    </>
  );
};

/** C19 — the loan agent asks through MCP, and limit and rate come back. No figures are invented here. */
export const C19: React.FC<CutProps> = ({ f, g }) => {
  const req = K(19, "pop"), h0 = K(19, "hit")[0], focus = ramp(f, 4, 20), s = mix(1, 0.8, ramp(f, 0, 24, easeInOut)), v = spring(f, h0);
  return (
    <>
      <div style={{ position: "absolute", left: 0, top: 0, width: 1920, height: 1080, transform: `scale(${s})`, transformOrigin: "80px 470px" }}>
        <Mcp f={f} g={g} b={[-100, -100, -100, -100]} grow={-100} focus={focus} req={req} back={req[2] + 24} />
        <Chip x={AX(AG)} y={Y1 - 78} text="여신 Agent" tone="violet" size={26} align="center" opacity={ramp(f, 8, 18)} />
      </div>
      <Flow pts={[[AX(AG) * s + 16 + 60, 300], [1500, 420]]} p={ramp(f, h0 - 14, h0 + 2)} t={f / 26} n={2} colour={BLUE} />
      <Card x={1500} y={300} w={350} h={356} opacity={Math.min(1, v * 1.8)} transform={`translateX(${(1 - Math.min(1, v)) * 40}px)`} border={`2px solid ${VIOLET}`}>
        <div style={{ position: "absolute", left: 26, top: 24, ...T(21, 600, VIOLET) }}>은행 시스템 응답</div>
        <div style={{ position: "absolute", left: 26, top: 54, ...T(31, 800) }}>조회 결과 수신</div>
        <Row x={26} y={126} w={298} label="한도" f={f} at={h0 + 10} />
        <Row x={26} y={198} w={298} label="금리" f={f} at={h0 + 20} />
        <Concept x={26} y={286} text="개념 이미지 · 수치 없음" />
      </Card>
      <Chip x={600} y={842} text="요청" tone="violet" size={24} opacity={ramp(f, req[0], req[0] + 8)} dot />
      <Chip x={740} y={842} text="응답" tone="blue" size={24} opacity={ramp(f, req[2] + 24, req[2] + 32)} dot />
    </>
  );
};

/** C20 — B-14: one click on "제안서 생성". The capture that would show the finished proposal was not supplied,
 *  so what follows the click is a concept card outside the screen, marked as such. */
export const C20: React.FC<CutProps> = ({ f }) => {
  const click = K(20, "click")[0], pop = K(20, "pop")[0], h0 = K(20, "hit")[0];
  const cam = kf(f, [[0, 2105, 1204, 1.45], [8, 2105, 1204, 1.45], [34, 2105, 1700, 2.4]]), P = onCanvas(FL, "B-14", cam), v = spring(f, pop);
  const cur = path(f, [[26, 1180, 520], [click - 4, ...P(2150, 1880)]]);
  return (
    <>
      <Ui name="B-14" frame={FL} cam={cam} opacity={ramp(f, 0, 6)}>
        <Hl r={[1934, 1830, 2276, 1910]} v={ramp(f, 34, 44) * (1 - ramp(f, click + 6, click + 16))} pad={10} fill={false} pulse={hit(f, click, 10)} />
      </Ui>
      <Callout p={P(2276, 1870)} x={1460} y={150} text="클릭 한 번" sub="제안서 생성 버튼" v={ramp(f, 36, 48) * (1 - ramp(f, pop - 8, pop))} />
      <Flow pts={[P(2276, 1870), [1456, 470]]} p={ramp(f, click + 4, pop + 4)} t={f / 24} n={2} colour={VIOLET} opacity={1 - ramp(f, 140, 148)} />
      <Card x={1456} y={196} w={400} h={560} opacity={Math.min(1, v * 1.8)} transform={`translateX(${(1 - Math.min(1, v)) * 40}px) scale(${1 + 0.03 * hit(f, h0, 14)})`} border={`2px solid ${VIOLET}`}>
        <Concept x={24} y={22} text="개념 이미지 · 실제 결과 화면 아님" />
        <div style={{ position: "absolute", left: 24, top: 74, ...T(22, 600, MUTE) }}>(주)뉴로모션</div>
        <div style={{ position: "absolute", left: 24, top: 104, ...T(34, 800) }}>여신 금융 제안서</div>
        <Bars x={24} y={172} w={352} n={3} gap={24} f={f} at={pop + 6} />
        <Row x={24} y={262} w={352} label="금리" f={f} at={h0} />
        <Row x={24} y={334} w={352} label="한도" f={f} at={h0 + 8} />
        <div style={{ position: "absolute", left: 24, top: 414, width: 352, ...T(21, 600, VIOLET), whiteSpace: "normal", lineHeight: 1.4, opacity: ramp(f, h0 + 14, h0 + 24) }}>은행 시스템에서 받은 금리·한도 반영</div>
        <Bars x={24} y={492} w={352} n={2} gap={24} f={f} at={pop + 16} />
      </Card>
      <Cursor p={cur} f={f} clicks={[click]} opacity={ramp(f, 26, 34) * (1 - ramp(f, click + 16, click + 24))} />
    </>
  );
};

/** C21 — the proposal arrives; the customer's answer. */
export const C21: React.FC<CutProps> = ({ f, g }) => {
  const pops = K(21, "pop"), v = spring(f, pops[0]);
  return (
    <>
      <Card x={250} y={330} w={640} h={230} opacity={Math.min(1, v * 1.8)} transform={`translateY(${(1 - Math.min(1, v)) * -40}px)`}>
        <div style={{ position: "absolute", left: 34, top: 40, width: 104, height: 104, borderRadius: 28, background: VIOLET, boxShadow: `0 14px 28px rgba(${VIOLET_RGB},0.3)` }}><svg width={104} height={104} viewBox="0 0 104 104"><rect x="24" y="32" width="56" height="40" rx="7" fill="none" stroke={WHITE} strokeWidth={5} /><path d="M26 36 L52 56 L78 36" fill="none" stroke={WHITE} strokeWidth={5} strokeLinecap="round" strokeLinejoin="round" /></svg></div>
        <div style={{ position: "absolute", left: 168, top: 44, ...T(24, 600, MUTE) }}>새 메일</div>
        <div style={{ position: "absolute", left: 168, top: 80, ...T(38, 800) }}>여신 금융 제안서 도착</div>
        <Bars x={34} y={176} w={560} n={1} />
        <Concept x={480} y={24} />
        <div style={{ position: "absolute", right: -12, top: -12, width: 34, height: 34, borderRadius: "50%", background: VIOLET, border: `4px solid ${WHITE}`, transform: `scale(${1 + 0.3 * hit(f, pops[0] + 6, 14)})` }} />
      </Card>
      <Person kind="customer" x={1320} y={810} size={450} g={g} opacity={ramp(f, 0, 8)} name="박 대표" mood={f > 40 ? "happy" : "smile"} />
      <Bubble x={880} y={190} w={560} text={"“기술력으로도\n가능하군요!”"} f={f} at={pops[1]} tail="right" size={42} />
    </>
  );
};
export { BLUE_RGB, NAVY_RGB, Btn };
