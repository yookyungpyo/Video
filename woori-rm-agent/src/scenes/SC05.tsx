import React from "react";
import { K } from "../data";
import { CutProps, Panel } from "../components/Kit";
import { Before, Chip, Flow } from "../components/Space";
import { Callout, FL, Frame, Hl, Ui, onCanvas } from "../components/Ui";
import { LINE, MUTE, NAVY, SOFT, T, VIOLET, VIOLET_RGB, WHITE, easeExpo, hit, kf, mix, ramp, spring } from "../theme";

const DOCS: Frame = { x: 130, y: 190, w: 660, h: 676 };
/** C22 — BEFORE (B-15): every paper has its own form; copied cell by cell, something gets missed. */
export const C22: React.FC<CutProps> = ({ f }) => {
  const ticks = K(22, "tick"), h0 = K(22, "hit")[0], cam = kf(f, [[0, 1810, 900, 2.9], [70, 1810, 1140, 2.03]]);
  const cells = [0, 1, 2, 3, 4, 6, 7], cell = (i: number): [number, number] => [44 + (i % 2) * 414, 100 + Math.floor(i / 2) * 136];
  const now = ticks.filter((t) => f >= t).length - 1, stamp = spring(f, h0, 0.3, 1.2);
  return (
    <>
      <Before f={f} />
      <Ui name="B-15" frame={DOCS} cam={cam} opacity={ramp(f, 0, 8)} />
      <Chip x={460} y={150} text="양식도 종류도 제각각" tone="navy" size={25} align="center" opacity={ramp(f, 16, 26)} />
      {now >= 0 && f < h0 + 10 ? <Flow pts={[[790, 300 + (now % 4) * 130], [900 + cell(cells[now])[0], 190 + cell(cells[now])[1] + 58]]} p={ramp(f, ticks[now], ticks[now] + 8)} colour={MUTE} dash opacity={1 - ramp(f, h0, h0 + 10)} /> : null}
      <Panel x={900} y={190} w={900} h={676} title="업무 단말 · 수기 입력" opacity={ramp(f, 30, 42)} transform={`translateX(${(1 - ramp(f, 30, 46, easeExpo)) * 40}px)`}>
        {Array.from({ length: 8 }, (_, i) => { const k = cells.indexOf(i), [x, y] = cell(i), blank = k < 0, t = blank ? 0 : ramp(f, ticks[k], ticks[k] + 16), miss = blank ? ramp(f, h0 - 6, h0 + 4) : 0; return (
          <div key={i} style={{ position: "absolute", left: x, top: y, width: 398, height: 116, borderRadius: 16, background: miss ? `rgba(${VIOLET_RGB},0.07)` : SOFT, border: miss ? `3px dashed ${VIOLET}` : `1.5px solid ${LINE}`, boxSizing: "border-box", transform: `scale(${1 + 0.04 * (blank ? hit(f, h0, 14) : hit(f, ticks[k] ?? -99, 8))})` }}>
            <div style={{ position: "absolute", left: 22, top: 22, width: 90, height: 11, borderRadius: 6, background: LINE }} />
            <div style={{ position: "absolute", left: 22, top: 62, width: 330 * t * (0.6 + 0.4 * ((i * 37) % 10) / 10), height: 14, borderRadius: 7, background: NAVY, opacity: 0.6 }} />
            {!blank && t > 0 && t < 1 ? <div style={{ position: "absolute", left: 26 + 330 * t * (0.6 + 0.4 * ((i * 37) % 10) / 10), top: 54, width: 3, height: 30, background: NAVY }} /> : null}
            {blank ? <div style={{ position: "absolute", left: 22, top: 54, ...T(26, 700, VIOLET), opacity: miss }}>빈칸</div> : null}
          </div>
        ); })}
      </Panel>
      <div style={{ position: "absolute", left: 1380, top: 610, padding: "14px 34px", borderRadius: 16, border: `6px solid ${VIOLET}`, background: "rgba(255,255,255,0.9)", ...T(50, 800, VIOLET), letterSpacing: "0.06em", opacity: Math.min(1, stamp * 2), transform: `rotate(-9deg) scale(${mix(2.2, 1, Math.min(1, stamp))})` }}>보완 요청</div>
    </>
  );
};

/** C23 — B-16 (AI-OCR): whatever the form, the AI reads it and pulls out what is needed. */
export const C23: React.FC<CutProps> = ({ f }) => {
  const pops = K(23, "pop"), cam = kf(f, [[0, 1928, 1088, 1], [26, 2256, 1106, 1.2], [122, 2256, 1106, 1.2], [150, 2841, 1180, 1.85]]), P = onCanvas(FL, "B-16", cam);
  const scan = ramp(f, 22, 58), link = (i: number) => ramp(f, pops[i], pops[i] + 14) * (1 - ramp(f, 112, 122)), keep = (i: number) => ramp(f, pops[i] + 8, pops[i] + 18) * (1 - ramp(f, 172, 180));
  const L: [number[], number[], number[]][] = [[[1565, 1471], [2430, 852], [2430, 806, 3700, 898]], [[2360, 1010], [2430, 1148], [2430, 1050, 3700, 1246]], [[2360, 1560], [2466, 1605], [2466, 1397, 3690, 1813]]];
  return (
    <>
      <Ui name="B-16" frame={FL} cam={cam} opacity={ramp(f, 0, 6)}>
        {scan > 0 && scan < 1 ? <div style={{ position: "absolute", left: 1020, top: 335 + scan * 1560, width: 1340, height: 80, background: `linear-gradient(180deg, rgba(${VIOLET_RGB},0) 0%, rgba(${VIOLET_RGB},0.28) 100%)`, borderBottom: `5px solid ${VIOLET}` }} /> : null}
        <Hl r={[1302, 1452, 1565, 1490]} v={link(0)} pad={10} />
        {L.map(([, , r], i) => <Hl key={i} r={r} v={keep(i)} pad={6} />)}
      </Ui>
      {L.map(([a, b], i) => <Flow key={i} pts={[P(a[0], a[1]), P(b[0], b[1])]} p={link(i)} t={f / 22} n={2} colour={VIOLET} width={3.5} opacity={link(i)} />)}
      <Callout p={P(2360, 520)} x={1460} y={170} text="양식이 달라도 판독" sub="제출 서류 원본을 AI가 읽음" v={ramp(f, 30, 44) * (1 - ramp(f, 112, 122))} tone="navy" />
      <Callout p={P(3700, 852)} x={1460} y={400} text="필요한 정보만 추출" sub="항목별로 자동 정리" v={ramp(f, pops[1], pops[1] + 14) * (1 - ramp(f, 172, 180))} />
      <Chip x={1460} y={640} text="AI-OCR" tone="violet" size={26} opacity={ramp(f, 20, 30) * (1 - ramp(f, 172, 180))} dot />
    </>
  );
};

/** C24 — B-22: the AI holds the papers against the rules and says first what needs a look. */
export const C24: React.FC<CutProps> = ({ f }) => {
  const pops = K(24, "pop"), cam = kf(f, [[0, 1930, 1088, 1.3], [18, 1930, 1088, 1.3], [40, 1160, 990, 2.3], [66, 1160, 990, 2.3], [90, 2500, 945, 2.25], [124, 2500, 945, 2.25], [150, 1930, 1000, 1.42]]), P = onCanvas(FL, "B-22", cam);
  const a = ramp(f, pops[0], pops[0] + 12), b = ramp(f, pops[1], pops[1] + 12), out = 1 - ramp(f, 142, 150);
  return (
    <>
      <Ui name="B-22" frame={FL} cam={cam} opacity={ramp(f, 0, 6)}>
        <Hl r={[597, 938, 1628, 1041]} v={a} pad={12} fill={false} />
        <Hl r={[1727, 910, 3260, 975]} v={b} pad={8} />
      </Ui>
      <Callout p={P(1628, 990)} x={1460} y={210} text="계약서 조항" sub="서류에서 해당 문구를 찾아 표시" v={a * (1 - ramp(f, 66, 74))} tone="navy" />
      <Callout p={P(3260, 942)} x={1460} y={210} text="확인이 필요한 항목" sub="규정과 대조한 결과를 먼저 안내" v={b * out} />
      <Chip x={1460} y={440} text="최종 판단은 직원" tone="navy" size={25} opacity={ramp(f, pops[1] + 18, pops[1] + 28) * out} dot />
    </>
  );
};

const FIELDS = [[944, 186], [1152, 170], [1346, 170], [1538, 172], [1732, 112], [1866, 96], [1986, 96], [2104, 64]], GREEN = "rgb(205,218,135)";
/** A field of B-20 fills in: its own text, line by line, from under a cover in the colour of the field. */
const Fill: React.FC<{ y: number; h: number; p: number }> = ({ y, h, p }) => {
  if (p >= 1) return null;
  const n = h >= 160 ? 3 : h >= 110 ? 2 : 1, cuts = [y + 5, ...Array.from({ length: n - 1 }, (_, i) => y + 69 + 48 * i), y + h - 5];
  return <>{Array.from({ length: n }, (_, i) => { const q = Math.min(1, Math.max(0, p * n - i)), x = mix(797, 3222, q); return q >= 1 ? null : <React.Fragment key={i}><div style={{ position: "absolute", left: x, top: cuts[i], width: 3222 - x, height: cuts[i + 1] - cuts[i] + 1, background: GREEN }} />{q > 0 ? <div style={{ position: "absolute", left: x, top: cuts[i] + 8, width: 5, height: cuts[i + 1] - cuts[i] - 16, background: NAVY }} /> : null}</React.Fragment>; })}</>;
};
/** C25 — B-20: once the check is done, the information goes into the work terminal by itself. */
export const C25: React.FC<CutProps> = ({ f }) => {
  const pops = K(25, "pop"), h0 = K(25, "hit")[0], cam = kf(f, [[0, 2026, 1180, 1.2], [22, 2026, 1250, 1.45], [84, 2026, 1250, 1.45], [140, 2026, 1428, 1.45]]), P = onCanvas(FL, "B-20", cam);
  const at = (i: number) => pops[Math.floor(i / 2)] + (i % 2) * 14;
  return (
    <>
      <Ui name="B-20" frame={FL} cam={cam} opacity={ramp(f, 0, 6)}>
        {FIELDS.map(([y, h], i) => <Fill key={i} y={y} h={h} p={ramp(f, at(i), at(i) + 24)} />)}
        {FIELDS.map(([y, h], i) => <Hl key={i} r={[790, y, 3262, y + h]} v={hit(f, at(i), 30)} pad={3} fill={false} />)}
        <Hl r={[790, 944, 3262, 2168]} v={ramp(f, h0, h0 + 10) * (1 - ramp(f, 172, 180))} pad={10} fill={false} />
      </Ui>
      <Callout p={P(3262, 1040)} x={1460} y={210} text="업무 단말에 자동 입력" sub="AI가 읽어 낸 정보를 그대로 반영" v={ramp(f, pops[0] + 6, pops[0] + 20) * (1 - ramp(f, 172, 180))} />
      <Callout p={P(3262, 1960)} x={1460} y={560} text="직원 확인 후 반영" sub="확인을 마친 내용만 입력" v={ramp(f, h0, h0 + 12) * (1 - ramp(f, 172, 180))} tone="navy" />
    </>
  );
};
export { WHITE };
