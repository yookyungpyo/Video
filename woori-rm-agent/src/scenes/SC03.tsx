import React from "react";
import { K } from "../data";
import { Btn, CutProps, Panel, Row, ScrollBar } from "../components/Kit";
import { Bars, Bubble, Card, Chip, Concept, Flow, Gfx, Orb, Person } from "../components/Space";
import { Callout, Cursor, FL, Frame, Hl, Shot, Typing, Ui, onCanvas, path } from "../components/Ui";
import { BLUE, LINE, MUTE, NAVY, NAVY_RGB, SOFT, T, VIOLET, VIOLET_RGB, WHITE, easeExpo, easeInOut, hit, kf, mix, ramp, spring } from "../theme";

/** C10 — the day before the first meeting: a reminder, and a report that is ready. */
export const C10: React.FC<CutProps> = ({ f, g }) => {
  const pop = K(10, "pop")[0], click = K(10, "click")[0], v = spring(f, pop), out = ramp(f, click + 6, click + 22, easeExpo);
  const cur = path(f, [[96, 1500, 800], [click - 4, 1228, 600]]);
  return (
    <>
      <Person kind="rm" x={470} y={810} size={450} g={g} opacity={ramp(f, 0, 10) * (1 - out)} mood={f > 120 ? "smile" : "neutral"} />
      <Bubble x={250} y={196} w={470} text={"이 회사,\n어떤 곳일까?"} f={f} at={58} tail="left" size={38} />
      <Panel x={880} y={270} w={700} h={410} title="알림" opacity={Math.min(1, v * 1.8)} transform={`translateY(${(1 - Math.min(1, v)) * 40}px) scale(${mix(0.92, 1, Math.min(1.05, v)) + out * 0.25})`}>
        <div style={{ position: "absolute", left: 40, top: 104, width: 124, height: 124, borderRadius: 30, background: VIOLET, display: "flex", alignItems: "center", justifyContent: "center", ...T(46, 800, WHITE), boxShadow: `0 14px 28px rgba(${VIOLET_RGB},0.35)`, transform: `scale(${1 + 0.06 * hit(f, pop + 8, 14)})` }}>D-1</div>
        <div style={{ position: "absolute", left: 196, top: 106, ...T(24, 600, MUTE) }}>내일 · 첫 상담</div>
        <div style={{ position: "absolute", left: 196, top: 144, ...T(42, 800) }}>(주)뉴로모션</div>
        <div style={{ position: "absolute", left: 40, top: 262, display: "flex", alignItems: "center", gap: 12, ...T(25, 600, NAVY), opacity: ramp(f, 34, 46) }}><span style={{ width: 12, height: 12, borderRadius: "50%", background: VIOLET }} />AI 기업 리포트가 준비되었습니다</div>
        <Btn x={196} y={316} w={310} h={64} text="리포트 보기" press={hit(f, click - 2, 10)} opacity={ramp(f, 40, 52)} size={27} />
      </Panel>
      <Cursor p={cur} f={f} clicks={[click]} opacity={ramp(f, 96, 104) * (1 - out)} />
    </>
  );
};

/** C11 — B-07: one report, scrolled smoothly; labels outside say where each part comes from. */
export const C11: React.FC<CutProps> = ({ f }) => {
  const pops = K(11, "pop"), cam = kf(f, [[0, 2048, 690, 1.45], [24, 2048, 690, 1.7], [56, 2048, 690, 1.7], [100, 2048, 4500, 1.7], [150, 2048, 4620, 1.7]]), P = onCanvas(FL, "B-07", cam);
  const a = ramp(f, pops[0], pops[0] + 12) * (1 - ramp(f, 54, 62)), b = ramp(f, pops[0] + 8, pops[0] + 20) * (1 - ramp(f, 54, 62)), c = ramp(f, pops[1] + 6, pops[1] + 18) * (1 - ramp(f, 142, 150));
  return (
    <>
      <Ui name="B-07" frame={FL} cam={cam} opacity={ramp(f, 0, 6)} transform={`scale(${mix(0.94, 1, ramp(f, 0, 14, easeExpo))})`}>
        <Hl r={[947, 347, 2463, 984]} v={a} pad={8} fill={false} />
        <Hl r={[2494, 347, 3157, 984]} v={b} pad={8} fill={false} />
        <Hl r={[913, 4150, 3183, 4800]} v={c} pad={8} fill={false} />
      </Ui>
      <ScrollBar frame={FL} p={(cam[1] - 690) / (4620 - 690)} span={0.22} opacity={ramp(f, 20, 30)} />
      <Callout p={P(2463, 500)} x={1470} y={170} w={370} text="사업 현황" sub="기업 개요 · 강점과 약점" v={a} />
      <Callout p={P(3157, 760)} x={1470} y={400} w={370} text="거래 현황" sub="우리은행 거래 요약" v={b} tone="navy" />
      <Callout p={P(3183, 4440)} x={1470} y={300} w={370} text="재무 현황" sub="재무제표 종합 분석" v={c} />
      <Chip x={1470} y={800} text="한 장의 AI 기업 리포트" tone="navy" size={25} opacity={ramp(f, 62, 74) * (1 - ramp(f, 142, 150))} />
    </>
  );
};

const CHAT_IN = [3040, 1700, 2.4], CHAT_UP = [3040, 830, 2.4], F0: Frame = { x: 800, y: 178, w: 1050, h: 590.6 };
/** C12 — outside information plus the bank's own data; then the chat in the report: ask, and the answer is there (B-08 → 09 → 10 → 11). */
export const C12: React.FC<CutProps> = ({ f, g }) => {
  const pops = K(12, "pop"), [k1, k2] = K(12, "click"), h0 = K(12, "hit")[0];
  const fr = kf(f, [[0, F0.x, F0.y, F0.w, F0.h], [58, F0.x, F0.y, F0.w, F0.h], [84, FL.x, FL.y, FL.w, FL.h]]), frame: Frame = { x: fr[0], y: fr[1], w: fr[2], h: fr[3] };
  const cam = kf(f, [[0, 1920, 1080, 1], [58, 1920, 1080, 1], [86, ...CHAT_IN], [k1 + 4, ...CHAT_IN], [k1 + 22, ...CHAT_UP], [k1 + 50, 3040, 1250, 2.4], [k1 + 64, ...CHAT_IN], [k2 + 4, ...CHAT_IN], [k2 + 22, 3040, 800, 2.4], [h0, 3040, 1000, 2.4], [300, 3040, 1040, 2.4]]), P = onCanvas(frame, "B-08", cam);
  const intro = 1 - ramp(f, 56, 70), cur = path(f, [[88, 1100, 520], [k1 - 4, ...P(3726, 1972)], [k1 + 50, 1150, 700], [k2 - 4, ...P(3726, 1972)], [k2 + 30, 1250, 760]]);
  const ev = (at: number) => ramp(f, at, at + 12) * (1 - ramp(f, 290, 298));
  return (
    <>
      <Flow pts={[[520, 330], [800, 430]]} p={ramp(f, pops[0] + 6, pops[0] + 22) * intro} t={f / 30} n={2} colour={BLUE} opacity={intro} />
      <Flow pts={[[520, 640], [800, 520]]} p={ramp(f, pops[1] + 6, pops[1] + 22) * intro} t={f / 30} n={2} colour={VIOLET} opacity={intro} />
      <Card x={130} y={226} w={390} h={208} opacity={Math.min(1, spring(f, pops[0]) * 1.8) * intro} transform={`translateX(${(1 - Math.min(1, spring(f, pops[0]))) * -40}px)`}>
        <div style={{ position: "absolute", left: 28, top: 26, width: 64, height: 64, borderRadius: 18, background: BLUE, display: "flex", alignItems: "center", justifyContent: "center" }}><svg width={38} height={38} viewBox="0 0 38 38"><circle cx="19" cy="19" r="15" fill="none" stroke={WHITE} strokeWidth={3} /><ellipse cx="19" cy="19" rx="6.5" ry="15" fill="none" stroke={WHITE} strokeWidth={3} /><line x1="4" y1="19" x2="34" y2="19" stroke={WHITE} strokeWidth={3} /></svg></div>
        <div style={{ position: "absolute", left: 110, top: 40, ...T(31, 800) }}>외부 정보</div>
        <Bars x={28} y={122} w={330} n={3} gap={24} f={f} at={pops[0] + 6} />
      </Card>
      <Card x={130} y={536} w={390} h={208} opacity={Math.min(1, spring(f, pops[1]) * 1.8) * intro} transform={`translateX(${(1 - Math.min(1, spring(f, pops[1]))) * -40}px)`} border={`2px solid ${VIOLET}`}>
        <Gfx name="server" x={60} y={58} size={78} />
        <div style={{ position: "absolute", left: 110, top: 22, ...T(21, 600, VIOLET) }}>우리은행</div>
        <div style={{ position: "absolute", left: 110, top: 50, ...T(31, 800) }}>내부 데이터</div>
        <Bars x={28} y={122} w={330} n={3} gap={24} f={f} at={pops[1] + 6} colour={`rgba(${VIOLET_RGB},0.3)`} />
      </Card>
      <div style={{ position: "absolute", left: 325 - 26, top: 485 - 26, width: 52, height: 52, borderRadius: "50%", background: NAVY, opacity: ramp(f, pops[1] + 8, pops[1] + 16) * intro, display: "flex", alignItems: "center", justifyContent: "center", ...T(36, 700, WHITE), lineHeight: 1 }}>+</div>
      <Ui name="B-08" frame={frame} cam={cam} opacity={ramp(f, 4, 14)}>
        <Typing r={[2876, 1945, 3672, 2022]} p={ramp(f, 90, k1 - 8)} />
        <Shot name="B-09" opacity={ramp(f, k1 + 3, k1 + 10)} />
        <Shot name="B-10" opacity={ramp(f, k1 + 56, k1 + 62)} />
        {f >= k1 + 56 ? <Typing r={[2876, 1950, 3672, 2054]} p={ramp(f, k1 + 64, k2 - 8)} lines={2} /> : null}
        <Shot name="B-11" opacity={ramp(f, k2 + 3, k2 + 10)} />
        <Hl r={[2868, 938, 3760, 1026]} v={ev(h0)} pad={4} />
        <Hl r={[2868, 1029, 3760, 1117]} v={ev(h0 + 8)} pad={4} />
        <Hl r={[2868, 1208, 3760, 1297]} v={ev(h0 + 16)} pad={4} />
      </Ui>
      <Callout p={P(2890, 1962)} x={1460} y={300} text="궁금한 건 바로 질문" sub="리포트 안에서 묻고 답하기" v={ramp(f, 96, 110) * (1 - ramp(f, k1 + 2, k1 + 10))} />
      <Callout p={P(3760, 982)} x={1460} y={190} text="TCB 기술신용평가" sub="은행 내부 데이터 근거" v={ev(h0 + 2)} />
      <Callout p={P(3760, 1073)} x={1460} y={390} text="등록·출원 특허" sub="기술력 근거" v={ev(h0 + 10)} />
      <Callout p={P(3760, 1252)} x={1460} y={590} text="사업화 실적" sub="거래·성과 근거" v={ev(h0 + 18)} tone="navy" />
      <Chip x={1460} y={160} text="바로 답변" tone="violet" size={24} opacity={ramp(f, k1 + 12, k1 + 22) * (1 - ramp(f, k1 + 50, k1 + 58))} dot />
      <Cursor p={cur} f={f} clicks={[k1, k2]} opacity={ramp(f, 88, 96) * (1 - ramp(f, k2 + 20, k2 + 30))} />
      <div style={{ display: "none" }}>{easeInOut(0)}{g}</div>
    </>
  );
};

/** C13 — the same question to an outside AI and to the bank's AI Agent. */
export const C13: React.FC<CutProps> = ({ f, g }) => {
  const pops = K(13, "pop"), l = spring(f, pops[0]), r = spring(f, pops[1]);
  return (
    <>
      <div style={{ position: "absolute", left: 660, top: 128, width: 600, textAlign: "center", opacity: ramp(f, 2, 12) }}>
        <div style={{ display: "inline-flex", alignItems: "center", gap: 14, padding: "14px 34px", borderRadius: 999, background: NAVY, ...T(30, 700, WHITE) }}><span style={{ ...T(22, 700, NAVY), background: WHITE, borderRadius: "50%", width: 34, height: 34, display: "inline-flex", alignItems: "center", justifyContent: "center" }}>Q</span>같은 질문을 던지면</div>
      </div>
      <Flow pts={[[860, 196], [560, 280]]} p={ramp(f, 8, 22)} colour={MUTE} dash />
      <Flow pts={[[1060, 196], [1360, 280]]} p={ramp(f, 14, 28)} colour={VIOLET} t={f / 36} n={2} />
      <Card x={200} y={280} w={700} h={560} opacity={Math.min(1, l * 1.8)} transform={`translateY(${(1 - Math.min(1, l)) * 40}px)`} bg="rgba(255,255,255,0.78)">
        <div style={{ position: "absolute", left: 40, top: 36, width: 84, height: 84, borderRadius: "50%", background: SOFT, border: `2px solid ${LINE}`, display: "flex", alignItems: "center", justifyContent: "center", ...T(30, 800, MUTE) }}>AI</div>
        <div style={{ position: "absolute", left: 146, top: 56, ...T(38, 800, MUTE) }}>외부 AI</div>
        <Concept x={560} y={62} />
        <div style={{ position: "absolute", left: 40, top: 160, width: 620, height: 196, borderRadius: 20, background: SOFT, border: `2px dashed ${LINE}`, opacity: ramp(f, pops[2] - 30, pops[2] - 18) }}>
          <div style={{ position: "absolute", left: 28, top: 22, ...T(23, 600, MUTE) }}>은행 내부 데이터</div>
          <Bars x={28} y={76} w={420} n={4} gap={26} colour="#D5E3EE" />
          <svg width={88} height={100} viewBox="0 0 88 100" style={{ position: "absolute", right: 34, top: 48, transform: `scale(${mix(0.4, 1, Math.min(1.1, spring(f, pops[2], 0.3)))}) rotate(${hit(f, pops[2] + 4, 12) * Math.sin(f * 1.5) * 6}deg)`, opacity: ramp(f, pops[2], pops[2] + 6) }}><rect x="6" y="42" width="76" height="54" rx="12" fill={NAVY} /><path d="M24 44 V30 A20 20 0 0 1 64 30 V44" fill="none" stroke={NAVY} strokeWidth="11" strokeLinecap="round" /><circle cx="44" cy="68" r="8" fill={WHITE} /></svg>
        </div>
        <div style={{ position: "absolute", left: 40, top: 392, ...T(34, 800, NAVY), opacity: ramp(f, pops[2] + 8, pops[2] + 20) }}>내부 데이터에 접근할 수 없음</div>
        <div style={{ position: "absolute", left: 40, top: 446, ...T(25, 500, MUTE), opacity: ramp(f, pops[2] + 14, pops[2] + 26) }}>공개된 정보만으로 답변</div>
      </Card>
      <Card x={1020} y={280} w={700} h={560} opacity={Math.min(1, r * 1.8)} transform={`translateY(${(1 - Math.min(1, r)) * 40}px)`} border={`2.5px solid ${VIOLET}`}>
        <div style={{ position: "absolute", left: 146, top: 56, ...T(38, 800) }}>우리은행 AI Agent</div>
        <Concept x={560} y={128} />
        {["TCB 기술신용평가", "특허 보유 현황", "우리은행 거래 실적"].map((t, i) => <Row key={i} x={40} y={184 + i * 72} w={620} label="근거" value={t} f={f} at={pops[3] + i * 9} />)}
        <div style={{ position: "absolute", left: 40, top: 420, ...T(34, 800, VIOLET), opacity: ramp(f, pops[3] + 26, pops[3] + 38) }}>은행 내부 데이터로 답변</div>
        <div style={{ position: "absolute", left: 40, top: 474, ...T(25, 500, MUTE), opacity: ramp(f, pops[3] + 32, pops[3] + 44) }}>근거를 함께 제시</div>
      </Card>
      <Orb x={1102} y={358} size={92} g={g} opacity={Math.min(1, r * 1.8)} />
      <div style={{ display: "none" }}>{NAVY_RGB}{easeExpo(0)}</div>
    </>
  );
};
export { Btn, Person };
