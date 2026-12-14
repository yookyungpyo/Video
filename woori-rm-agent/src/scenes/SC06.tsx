import React from "react";
import { K } from "../data";
import { Avatar, Btn, CutProps, Panel, Row } from "../components/Kit";
import { Bars, Before, Bubble, Card, Check, Chip, Clock, Concept, Flow, Orb, Person } from "../components/Space";
import { Callout, Cursor, FL, Hl, Modal, Ui, onCanvas, path } from "../components/Ui";
import { BLUE, LINE, MUTE, NAVY, NAVY_RGB, SHADOW, SHADOW_SOFT, SOFT, T, VIOLET, VIOLET_RGB, WHITE, easeExpo, easeInOut, hit, kf, mix, ramp, spring } from "../theme";

/** C26 — the customer asks for a better rate; the RM will make the case. */
export const C26: React.FC<CutProps> = ({ f, g }) => {
  const pops = K(26, "pop");
  return (
    <>
      <Person kind="rm" x={500} y={810} size={430} g={g} opacity={ramp(f, 0, 10)} name="김우리 과장" />
      <Person kind="customer" x={1420} y={810} size={430} g={g} opacity={ramp(f, 0, 10)} name="박 대표" mood="neutral" />
      <div style={{ position: "absolute", left: 640, top: 700, width: 640, height: 34, borderRadius: 17, background: WHITE, boxShadow: SHADOW, opacity: ramp(f, 0, 10) }} />
      <div style={{ position: "absolute", left: 930, top: 734, width: 60, height: 80, background: `linear-gradient(180deg, #DCE9F4, ${SOFT})`, opacity: ramp(f, 0, 10) }} />
      <Bubble x={900} y={150} w={640} text={"“금리를 조금 더\n조정할 수 있을까요?”"} f={f} at={pops[0]} tail="right" size={40} />
      <Bubble x={250} y={262} w={600} text={"“근거를 정리해서\n요청해 보겠습니다.”"} f={f} at={pops[1]} tail="left" size={40} tone="navy" />
    </>
  );
};

/** C27 — BEFORE: between the branch and head office, questions go back and forth, and time passes. */
export const C27: React.FC<CutProps> = ({ f, g }) => {
  const pops = K(27, "pop"), A = [470, 560], B = [1080, 450], Cc = [1500, 640];
  const legs: [number[], number[]][] = [[A, B], [B, A], [A, Cc], [Cc, A]];
  return (
    <>
      <Before f={f} />
      <div style={{ position: "absolute", left: 170, top: 300, width: 480, height: 560, borderRadius: 36, background: "rgba(255,255,255,0.5)", border: `2px dashed ${LINE}`, opacity: ramp(f, 2, 12) }}><div style={{ position: "absolute", left: 28, top: 20, ...T(24, 700, MUTE) }}>영업점</div></div>
      <div style={{ position: "absolute", left: 860, top: 240, width: 880, height: 620, borderRadius: 36, background: "rgba(255,255,255,0.5)", border: `2px dashed ${LINE}`, opacity: ramp(f, 6, 16) }}><div style={{ position: "absolute", left: 28, top: 20, ...T(24, 700, MUTE) }}>본부</div></div>
      <Person kind="rm" x={410} y={810} size={340} g={g} opacity={ramp(f, 0, 10)} mood="worry" />
      <Avatar x={B[0] + 90} y={B[1]} size={170} label="금리 담당자" opacity={ramp(f, 8, 18)} />
      <Avatar x={Cc[0] + 90} y={Cc[1]} size={170} label="본부 심사역" opacity={ramp(f, 12, 22)} tone={NAVY} />
      {legs.map(([a, b], i) => { const t = ramp(f, pops[i], pops[i] + 28, easeInOut), x = mix(a[0], b[0], t), y = mix(a[1], b[1], t) - Math.sin(Math.PI * t) * 60; return (
        <React.Fragment key={i}>
          <Flow pts={[[a[0], a[1]], [b[0], b[1]]]} p={ramp(f, pops[i], pops[i] + 20)} colour={i % 2 ? MUTE : BLUE} dash opacity={0.9} />
          {t > 0 && t < 1 ? <div style={{ position: "absolute", left: x - 34, top: y - 34, width: 68, height: 68, borderRadius: "50%", background: i % 2 ? WHITE : NAVY, boxShadow: SHADOW_SOFT, display: "flex", alignItems: "center", justifyContent: "center", ...T(38, 800, i % 2 ? NAVY : WHITE), lineHeight: 1 }}>{i % 2 ? "…" : "?"}</div> : null}
        </React.Fragment>
      ); })}
      <Clock x={720} y={250} size={210} turn={f / 14 + (f * f) / 2600} opacity={ramp(f, 16, 26)} />
      {[0, 1, 2].map((i) => <div key={i} style={{ position: "absolute", left: 720 - 125 - i * 30, top: 250 - 125 - i * 30, width: 250 + i * 60, height: 250 + i * 60, borderRadius: "50%", border: `2px solid rgba(${NAVY_RGB},${0.12 - i * 0.03})`, opacity: ramp(f, pops[1] + i * 20, pops[1] + 12 + i * 20) }} />)}
    </>
  );
};

/** C28 — B-23 → B-24: the Assistant gathers the customer's data, sends it to the bank's system and shows what came back. Rates on this screen are demo values. */
export const C28: React.FC<CutProps> = ({ f }) => {
  const click = K(28, "click")[0], pops = K(28, "pop");
  const cam = kf(f, [[0, 1928, 1085, 1], [6, 1928, 1085, 1], [click - 4, 2700, 600, 1.7], [click + 4, 2700, 600, 1.7], [click + 26, 1930, 1160, 1.3], [pops[0] - 16, 1930, 1160, 1.3], [pops[0] + 6, 1215, 1030, 2.5], [pops[1] - 18, 1215, 1030, 2.5], [pops[1] + 6, 1462, 1500, 2.0], [180, 1462, 1514, 2.06]]), P = onCanvas(FL, "B-23", cam);
  const cur = path(f, [[4, 900, 620], [click - 4, ...P(3000, 100)]]);
  const a = ramp(f, pops[0] + 4, pops[0] + 16) * (1 - ramp(f, pops[1] - 22, pops[1] - 14)), b = ramp(f, pops[1] + 4, pops[1] + 16) * (1 - ramp(f, 172, 180));
  return (
    <>
      <Ui name="B-23" frame={FL} cam={cam} opacity={ramp(f, 0, 6)}>
        <Hl r={[2775, 55, 3225, 135]} v={ramp(f, 10, 18) * (1 - ramp(f, click + 2, click + 10))} pad={8} fill={false} />
        <Modal name="B-24" r={[525, 200, 3335, 2175]} v={ramp(f, click + 1, click + 15)} />
        <Hl r={[600, 975, 1175, 1040]} v={a} pad={10} />
        <Hl r={[1250, 975, 1825, 1040]} v={a} pad={10} />
        <Hl r={[600, 1440, 2325, 1625]} v={b} pad={10} fill={false} />
      </Ui>
      <Callout p={P(1825, 1008)} x={1460} y={200} text="계산 결과를 바로 확인" sub="고객 정보를 모아 업무 시스템에 요청" v={a} />
      <Chip x={1460} y={420} text="화면의 금리는 시연용 예시 값" tone="ghost" size={22} opacity={a} />
      <Callout p={P(2325, 1530)} x={1460} y={300} text="협의 근거까지 생성" sub="기업 성장성 · 검토 의견" v={b} />
      <Chip x={1460} y={520} text="화면의 금리는 시연용 예시 값" tone="ghost" size={22} opacity={b} />
      <Cursor p={cur} f={f} clicks={[click]} opacity={ramp(f, 4, 10) * (1 - ramp(f, click + 12, click + 20))} />
    </>
  );
};

/** C29 — the result and the grounds go into the application form. No capture of that form was supplied, so this is a concept picture and says so. */
export const C29: React.FC<CutProps> = ({ f, g }) => {
  const pops = K(29, "pop"), h0 = K(29, "hit")[0], names = ["계산 결과", "신청 근거", "검토 의견"];
  return (
    <>
      <Card x={150} y={230} w={560} h={560} opacity={ramp(f, 2, 12)} transform={`translateX(${(1 - ramp(f, 2, 16, easeExpo)) * -40}px)`} border={`2px solid ${VIOLET}`}>
        <div style={{ position: "absolute", left: 120, top: 34, ...T(22, 600, VIOLET) }}>금리네고 Assistant</div>
        <div style={{ position: "absolute", left: 120, top: 62, ...T(32, 800) }}>AI가 정리한 내용</div>
        {names.map((t, i) => <div key={i} style={{ position: "absolute", left: 34, top: 150 + i * 128, width: 492, height: 108, borderRadius: 16, background: SOFT, border: `1.5px solid ${f >= pops[i] ? VIOLET : LINE}`, transform: `scale(${1 + 0.03 * hit(f, pops[i], 12)})` }}><div style={{ position: "absolute", left: 22, top: 16, ...T(24, 700) }}>{t}</div><Bars x={22} y={62} w={440} n={2} gap={20} h={9} /></div>)}
      </Card>
      <Orb x={212} y={296} size={84} g={g} opacity={ramp(f, 2, 12)} />
      {names.map((_, i) => <Flow key={i} pts={[[710, 434 + i * 128], [1010, 392 + i * 128]]} p={ramp(f, pops[i] - 10, pops[i] + 4)} t={(f - pops[i]) / 30} n={1} colour={VIOLET} width={3.5} />)}
      <Panel x={1010} y={190} w={760} h={660} title="금리 협의 신청서" mark="개념 이미지 · 실제 화면 아님" opacity={ramp(f, 8, 18)} transform={`translateX(${(1 - ramp(f, 8, 22, easeExpo)) * 40}px)`}>
        <div style={{ position: "absolute", left: 30, top: 86, ...T(21, 600, MUTE) }}>기존 업무 단말</div>
        {names.map((t, i) => <Row key={i} x={30} y={176 + i * 128} w={700} label={t} f={f} at={pops[i]} />)}
        {names.map((_, i) => <Bars key={i} x={30} y={246 + i * 128} w={700} n={1} h={9} f={f} at={pops[i] + 6} />)}
        <Btn x={225} y={562} w={310} h={64} text="신청" tone="navy" size={27} press={0} opacity={ramp(f, 20, 30)} />
        <div style={{ position: "absolute", left: 213, top: 550, width: 334, height: 88, borderRadius: 44, border: `3.5px solid ${VIOLET}`, boxSizing: "border-box", opacity: ramp(f, h0, h0 + 8), transform: `scale(${1 + 0.08 * hit(f, h0, 14)})` }} />
      </Panel>
      <Chip x={1390} y={872} text="결과와 근거가 그대로 입력" tone="violet" size={25} align="center" opacity={ramp(f, h0 + 4, h0 + 14)} dot />
    </>
  );
};

/** C30 — the same grounds go to head office; for their question the AI drafts an answer, the RM checks and sends it. */
export const C30: React.FC<CutProps> = ({ f, g }) => {
  const pops = K(30, "pop"), click = K(30, "click")[0], h0 = K(30, "hit")[0], H1 = [1470, 280], H2 = [1470, 560];
  const q = spring(f, pops[1]), d = spring(f, pops[2]), cur = path(f, [[140, 1240, 880], [click - 4, 1000, 808]]);
  return (
    <>
      <Person kind="rm" x={300} y={810} size={320} g={g} opacity={ramp(f, 0, 10)} />
      <Card x={470} y={170} w={430} h={300} opacity={ramp(f, 4, 14)} transform={`translateY(${(1 - ramp(f, 4, 18, easeExpo)) * 30}px)`} border={`2px solid ${VIOLET}`}>
        <div style={{ position: "absolute", left: 110, top: 28, ...T(21, 600, VIOLET) }}>AI 요약</div>
        <div style={{ position: "absolute", left: 110, top: 54, ...T(30, 800) }}>신청 요지 한 장</div>
        <Bars x={30} y={136} w={370} n={5} gap={26} f={f} at={10} />
        <Concept x={282} y={254} />
      </Card>
      <Orb x={528} y={226} size={76} g={g} opacity={ramp(f, 4, 14)} />
      {[H1, H2].map((h, i) => <Flow key={i} pts={[[900, 320], [h[0] - 100, h[1]]]} p={ramp(f, pops[0] - 12, pops[0] + 6)} t={f / 30} n={2} colour={VIOLET} />)}
      <Avatar x={H1[0]} y={H1[1]} size={160} label="금리 담당자" opacity={ramp(f, 10, 20)} scale={1 + 0.08 * hit(f, pops[0] + 6, 14)} />
      <Avatar x={H2[0]} y={H2[1]} size={160} label="본부 심사역" opacity={ramp(f, 14, 24)} tone={NAVY} scale={1 + 0.08 * hit(f, pops[0] + 10, 14)} />
      <Chip x={1620} y={196} text="같은 근거 공유" tone="white" size={23} opacity={ramp(f, pops[0] + 8, pops[0] + 18)} dot />
      <div style={{ position: "absolute", left: 1250, top: 742, opacity: Math.min(1, q * 1.8), transform: `scale(${mix(0.8, 1, Math.min(1.06, q))})`, transformOrigin: "100% 0%" }}>
        <div style={{ padding: "16px 28px", borderRadius: 22, background: NAVY, ...T(27, 700, WHITE), display: "flex", gap: 14, alignItems: "center" }}><span style={{ width: 36, height: 36, borderRadius: "50%", background: WHITE, display: "inline-flex", alignItems: "center", justifyContent: "center", ...T(24, 800, NAVY) }}>Q</span>본부의 질문</div>
      </div>
      <Flow pts={[[H2[0] - 40, H2[1] + 150], [H2[0] - 60, 742]]} p={ramp(f, pops[1] - 10, pops[1] + 4)} colour={NAVY} dash />
      <Card x={560} y={560} w={640} h={300} opacity={Math.min(1, d * 1.8)} transform={`translateY(${(1 - Math.min(1, d)) * 30}px)`}>
        <div style={{ position: "absolute", left: 30, top: 26, ...T(21, 700, VIOLET), background: `rgba(${VIOLET_RGB},0.1)`, borderRadius: 8, padding: "3px 12px" }}>AI 초안</div>
        <div style={{ position: "absolute", left: 122, top: 24, ...T(28, 800) }}>답변 초안</div>
        <Bars x={30} y={90} w={580} n={4} gap={26} f={f} at={pops[2] + 6} step={6} />
        <Btn x={300} y={216} w={310} h={62} text={f >= h0 ? "전송 완료" : "확인 후 전송"} press={hit(f, click - 2, 10)} tone={f >= h0 ? "navy" : "violet"} size={26} />
      </Card>
      <Flow pts={[[1200, 660], [H2[0] - 100, H2[1] + 30]]} p={ramp(f, h0, h0 + 14)} t={(f - h0) / 20} n={1} colour={VIOLET} width={4} />
      <Check x={H2[0] + 66} y={H2[1] - 60} size={50} f={f} at={h0 + 14} />
      <Cursor p={cur} f={f} clicks={[click]} opacity={ramp(f, 140, 148) * (1 - ramp(f, 196, 204))} />
      <div style={{ display: "none" }}>{BLUE}</div>
    </>
  );
};

/** C31 — the talks are quicker, so the customer has an answer sooner. */
export const C31: React.FC<CutProps> = ({ f, g }) => {
  const pops = K(31, "pop"), v = spring(f, pops[3]), X = [330, 620, 910];
  return (
    <>
      <Person kind="rm" x={X[0]} y={560} size={230} g={g} opacity={ramp(f, 0, 8)} mood="happy" />
      <div style={{ position: "absolute", left: X[0] - 170, top: 574, width: 340, textAlign: "center", ...T(25, 700), opacity: ramp(f, 0, 8) }}>RM</div>
      <Avatar x={X[1]} y={450} size={170} label="금리 담당자" opacity={ramp(f, 2, 10)} />
      <Avatar x={X[2]} y={450} size={170} label="본부 심사역" opacity={ramp(f, 4, 12)} tone={NAVY} />
      {X.map((x, i) => <Check key={i} x={x + 62} y={380} size={62} f={f} at={pops[i]} />)}
      <Flow pts={[[X[0] + 90, 450], [X[1] - 90, 450]]} p={ramp(f, 4, 16)} colour={VIOLET} t={f / 20} n={1} />
      <Flow pts={[[X[1] + 90, 450], [X[2] - 90, 450]]} p={ramp(f, 8, 20)} colour={VIOLET} t={f / 20} n={1} />
      <Flow pts={[[X[2] + 100, 450], [1200, 450]]} p={ramp(f, pops[3] - 14, pops[3])} colour={VIOLET} t={f / 20} n={2} />
      <Card x={1200} y={290} w={480} h={320} opacity={Math.min(1, v * 1.8)} transform={`scale(${mix(0.88, 1, Math.min(1.05, v))})`} border={`2px solid ${VIOLET}`}>
        <div style={{ position: "absolute", left: 34, top: 30, ...T(34, 800) }}>금리 협의 결과</div>
        <Concept x={34} y={84} />
        <Bars x={34} y={146} w={410} n={3} gap={26} f={f} at={pops[3] + 6} />
        <div style={{ position: "absolute", left: 34, top: 244, display: "flex", alignItems: "center", gap: 12, ...T(26, 700, VIOLET), opacity: ramp(f, pops[3] + 20, pops[3] + 30) }}><svg width={30} height={30} viewBox="0 0 30 30"><path d="M15 3 C9 3 6 8 6 13 V19 L3 23 H27 L24 19 V13 C24 8 21 3 15 3Z" fill={VIOLET} /><circle cx="15" cy="26" r="3" fill={VIOLET} /></svg>고객에게 바로 안내</div>
      </Card>
      <Person kind="customer" x={1560} y={850} size={250} g={g} opacity={ramp(f, pops[3] + 16, pops[3] + 26)} mood="happy" />
    </>
  );
};
export { Modal, Panel, SHADOW };
