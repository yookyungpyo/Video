import React from "react";
import { K } from "../data";
import { CutProps, Panel } from "../components/Kit";
import { Before, Bubble, Check, Chip, Person } from "../components/Space";
import { Callout, Cursor, FL, Hl, Modal, Typing, Ui, Veil, onCanvas, path } from "../components/Ui";
import { LINE, MUTE, SHADOW, SOFT, T, VIOLET, WHITE, easeExpo, kf, mix, ramp, spring } from "../theme";

const FILTERS = ["업종", "지역", "매출 규모", "업력", "신용등급", "기술 분야", "거래 여부", "여신 한도"];
/** C6 — BEFORE: a search with a filter for everything, and no idea where to begin. */
export const C6: React.FC<CutProps> = ({ f, g }) => (
  <>
    <Before f={f} />
    <Panel x={220} y={200} w={880} h={620} title="조건 검색" opacity={ramp(f, 2, 12)} transform={`translateY(${(1 - ramp(f, 2, 16, easeExpo)) * 30}px)`}>
      {FILTERS.map((name, i) => { const v = spring(f, 10 + i * 5), x = 36 + (i % 2) * 410, y = 100 + Math.floor(i / 2) * 104; return (
        <div key={i} style={{ position: "absolute", left: x, top: y, width: 390, height: 78, borderRadius: 16, background: SOFT, border: `1.5px solid ${LINE}`, opacity: Math.min(1, v * 1.8), transform: `scale(${mix(0.9, 1, Math.min(1.05, v))})` }}>
          <div style={{ position: "absolute", left: 22, top: 23, ...T(24, 600, MUTE) }}>{name}</div>
          <div style={{ position: "absolute", right: 60, top: 33, width: 120, height: 11, borderRadius: 6, background: LINE }} />
          <svg width={18} height={12} viewBox="0 0 18 12" style={{ position: "absolute", right: 22, top: 33 }}><path d="M2 2 L9 9 L16 2" fill="none" stroke={MUTE} strokeWidth={3} strokeLinecap="round" strokeLinejoin="round" /></svg>
        </div>
      ); })}
      <div style={{ position: "absolute", left: 36, top: 528, width: 800, height: 60, borderRadius: 14, border: `2px dashed ${LINE}`, opacity: ramp(f, 50, 60), display: "flex", alignItems: "center", justifyContent: "center", ...T(22, 600, MUTE) }}>+ 조건 추가</div>
    </Panel>
    <Person kind="rm" x={1470} y={810} size={430} g={g} opacity={ramp(f, 0, 10)} mood="worry" />
    <Bubble x={1190} y={210} w={430} text={"어디서부터\n찾아야 할까…"} f={f} at={34} tail="right" size={36} />
  </>
);

const SEARCH = [2047, 705, 2.5];
/** C7 — B-04: now the RM simply asks. The query that is in the capture is typed out; the result stays veiled until the click. */
export const C7: React.FC<CutProps> = ({ f, g }) => {
  const click = K(7, "click")[0], cam = kf(f, [[0, 1920, 1080, 1], [8, 1920, 1080, 1], [36, ...SEARCH]]), P = onCanvas(FL, "B-04", cam);
  const cur = path(f, [[84, 1180, 760], [click - 6, ...P(2466, 660)]]);
  return (
    <>
      <Ui name="B-04" frame={FL} cam={cam} opacity={ramp(f, 0, 6)}>
        <Veil r={[880, 812, 3260, 3308]} opacity={1 - ramp(f, click + 4, click + 20)} />
        <Typing r={[1596, 626, 2330, 690]} p={ramp(f, 40, 112)} />
        <Hl r={[1570, 610, 2524, 704]} v={ramp(f, 30, 40) * (1 - ramp(f, click, click + 10))} pad={10} fill={false} />
      </Ui>
      <Callout p={P(2300, 610)} x={1460} y={250} text="자연어로 질문" sub="조건을 고르는 대신, 말하듯 입력" v={ramp(f, 44, 60) * (1 - ramp(f, 140, 148))} />
      <Cursor p={cur} f={f} clicks={[click]} opacity={ramp(f, 84, 92) * (1 - ramp(f, 140, 148))} />
    </>
  );
};

const LIST = [2050, 1160, 1.62], ROW = [1760, 1285, 2.15];
/** C8 — B-04 goes on: the list of companies, with the reasons the AI gives. */
export const C8: React.FC<CutProps> = ({ f }) => {
  const pops = K(8, "pop"), cam = kf(f, [[0, ...SEARCH], [30, ...LIST], [62, ...LIST], [92, ...ROW]]), P = onCanvas(FL, "B-04", cam);
  const a = ramp(f, pops[0], pops[0] + 14) * (1 - ramp(f, 62, 70)), b = ramp(f, pops[1] + 8, pops[1] + 22) * (1 - ramp(f, 136, 144));
  const click = K(8, "click")[0], cur = path(f, [[116, 1250, 780], [click - 4, ...P(2048, 1434)]]);
  return (
    <>
      <Ui name="B-04" frame={FL} cam={cam}>
        <Hl r={[905, 838, 1372, 898]} v={a} pad={8} />
        <Hl r={[914, 1082, 3184, 1454]} v={ramp(f, pops[1] - 22, pops[1] - 10) * (1 - ramp(f, 136, 144))} pad={6} fill={false} />
        <Hl r={[1040, 1380, 1390, 1436]} v={b} pad={8} />
        <Hl r={[1262, 1160, 1468, 1208]} v={b} pad={8} />
      </Ui>
      <Callout p={P(1372, 868)} x={1460} y={210} text="조건에 맞는 기업 추천" sub="AI가 고른 신규 가망 고객" v={a} />
      <Callout p={P(1468, 1184)} x={1460} y={300} text="생산적 금융 기업" sub="정책 방향에 맞는 기업 표시" v={b} />
      <Callout p={P(1390, 1408)} x={1460} y={520} text="추천 이유까지" sub="기술·사업 키워드로 근거 제시" v={ramp(f, pops[1] + 16, pops[1] + 30) * (1 - ramp(f, 136, 144))} />
      <Cursor p={cur} f={f} clicks={[click]} opacity={ramp(f, 116, 124)} />
    </>
  );
};

/** C9 — B-05 (the row is open: the grounds) → B-06 (the question "start a proposal?") → the RM confirms.
 *  The click that opens the row is the last thing in cut 8, so this cut shows only the two screens mapped to it. */
export const C9: React.FC<CutProps> = ({ f }) => {
  const [c2, c3] = K(9, "click"), pop = K(9, "pop")[0];
  const cam = kf(f, [[0, ...ROW], [20, 2050, 1700, 1.75], [c2 + 2, 2050, 1700, 1.75], [c2 + 18, 2088, 1547, 2.3]]), P = onCanvas(FL, "B-05", cam);
  const cur = path(f, [[0, ...P(2048, 1434)], [8, ...P(2048, 1434)], [c2 - 4, ...P(3050, 1228)], [c2 + 16, ...P(3050, 1228)], [c3 - 4, ...P(2630, 1720)]]);
  const done = spring(f, c3 + 2);
  return (
    <>
      <Ui name="B-05" frame={FL} cam={cam}>
        <Hl r={[1050, 1555, 3125, 1630]} v={ramp(f, pop, pop + 10) * (1 - ramp(f, c2 - 8, c2))} pad={10} />
        <Modal name="B-06" r={[1448, 1304, 2728, 1790]} v={ramp(f, c2 + 1, c2 + 13)} />
      </Ui>
      <Callout p={P(3125, 1592)} x={1460} y={330} text="추천 근거 확인" sub="AI 요약 · 재무 · 거래 정보" v={ramp(f, pop + 2, pop + 16) * (1 - ramp(f, c2 - 8, c2))} />
      <Callout p={P(2728, 1716)} x={1460} y={560} text="직원이 확인하고 확정" sub="영업 대상은 RM이 결정" v={ramp(f, c2 + 18, c2 + 30) * (1 - ramp(f, 112, 120))} tone="navy" />
      <div style={{ position: "absolute", left: 1460, top: 220, width: 380, height: 92, borderRadius: 20, background: WHITE, boxShadow: SHADOW, opacity: Math.min(1, done * 1.8) * (1 - ramp(f, 112, 120)), transform: `scale(${mix(0.85, 1, Math.min(1.06, done))})`, border: `2px solid ${VIOLET}` }}>
        <div style={{ position: "absolute", left: 92, top: 26, ...T(29, 700) }}>영업 대상 확정</div>
      </div>
      <Check x={1510} y={266} size={58} f={f < 112 ? f : -1} at={c3 + 4} />
      <Cursor p={cur} f={f} clicks={[c2, c3]} opacity={1 - ramp(f, 112, 120)} />
    </>
  );
};
export { Chip };
