// SCENE 04 — PROMISE TO MYSELF.  A point of light. On every eighth it takes one step and leaves a line; the lines add
// up — one step longer every second step — to an exact structure. KEEP, PROMISES, MYSELF arrive on the beat, each
// in a space of its own, and then come to rest as one sentence on the grid. Only MYSELF is blue.
// (The scene is frozen from frame 240: the stillness scene 5 begins with.)
import React from "react";
import { Cap, Light, Rule, SubIn, lockup, smear } from "../components/Kit";
import { BEAT, BLUE, CX, CY, H, IVORY, W, aw, hit, inOutExpo, mix, outBack, outCubic, outExpo, per, pick, ramp } from "../theme";

const U = 108, STEP = 15, DIRS = [[1, 0], [0, -1], [-1, 0], [0, 1]], ALIGN = 172;
const geo = per(() => {
  const segs: { x0: number; y0: number; x1: number; y1: number }[] = [];
  let x = CX, y = CY;
  for (let k = 0; k < 16; k++) { const l = (Math.floor(k / 2) + 1) * U, [dx, dy] = DIRS[k % 4]; segs.push({ x0: x, y0: y, x1: x + dx * l, y1: y + dy * l }); x += dx * l; y += dy * l; }
  const bw = pick(800, 720), bx = pick(130, (W - 720) / 2), lines = lockup(["KEEP MY", "PROMISES", "TO MYSELF."], pick(650, 196), bw, 24);
  // each word: where and how large it arrives, and its place in the sentence
  const start = pick([{ x: 64, y: 392, size: 470 }, { x: 64, y: 884, size: 228 }, { x: 64, y: 1226, size: 300 }], [{ x: 110, y: 96, size: 430 }, { x: 900, y: 430, size: 250 }, { x: 330, y: 744, size: 300 }]);
  const words = [
    { t: "KEEP", at: BEAT, ...start[0], to: { x: bx, y: lines[0].y, size: lines[0].size }, color: IVORY },
    { t: "PROMISES", at: 3 * BEAT, ...start[1], to: { x: bx, y: lines[1].y, size: lines[1].size }, color: IVORY },
    { t: "MYSELF", at: 5 * BEAT, ...start[2], to: { x: bx + aw("TO ") * lines[2].size, y: lines[2].y, size: lines[2].size }, color: BLUE },
  ];
  return { segs, bw, bx, lines, words };
});

export const S04: React.FC<{ f: number }> = ({ f: raw }) => {
  const G = geo(), SEGS = G.segs, LINES = G.lines;
  const f = Math.min(raw, 240);
  const settle = ramp(f, ALIGN, ALIGN + 26, inOutExpo);
  const k = Math.min(15, Math.floor(f / STEP)), head = ramp(f, k * STEP, k * STEP + 11, outCubic);
  const hx = mix(SEGS[k].x0, SEGS[k].x1, head), hy = mix(SEGS[k].y0, SEGS[k].y1, head);
  const dim = mix(0.85, 0.26, settle);
  return (
    <>
      <svg width={W} height={H} style={{ position: "absolute", left: 0, top: 0 }}>
        {SEGS.map((s, i) => {
          if (i > k) return null;
          const p = i < k ? 1 : head, horiz = s.y0 === s.y1;
          const ext = ramp(f, i * STEP + 11, i * STEP + 30, outExpo);         // a construction line through every finished step
          return (
            <g key={i}>
              {ext > 0 && (horiz
                ? <line x1={mix(s.x0, 0, ext)} y1={s.y0} x2={mix(s.x1, W, ext)} y2={s.y0} stroke={IVORY} strokeWidth={1.5} opacity={0.16} />
                : <line x1={s.x0} y1={mix(s.y0, 0, ext)} x2={s.x0} y2={mix(s.y1, H, ext)} stroke={IVORY} strokeWidth={1.5} opacity={0.16} />)}
              <line x1={s.x0} y1={s.y0} x2={mix(s.x0, s.x1, p)} y2={mix(s.y0, s.y1, p)} stroke={IVORY} strokeWidth={4} opacity={i === k ? Math.max(dim, 1) : dim} />
              {p >= 1 && <rect x={s.x1 - 6} y={s.y1 - 6} width={12} height={12} fill={IVORY} opacity={dim} />}
            </g>
          );
        })}
      </svg>
      {/* the point of light: one step on every eighth */}
      <Light x={hx} y={hy} r={70 + 40 * hit(f - k * STEP, 0, 10)} opacity={0.75} />
      <div style={{ position: "absolute", left: hx - 10, top: hy - 10, width: 20, height: 20, borderRadius: "50%", background: IVORY, boxShadow: "0 0 26px 8px rgba(244,244,240,0.6)" }} />
      {/* KEEP · PROMISES · MYSELF — each in its own space, then one sentence */}
      {G.words.map((w, i) => {
        if (f < w.at) return null;
        const t = ramp(f, ALIGN + i * 2, ALIGN + 24 + i * 2, inOutExpo), q = f - w.at;
        const size = w.size * Math.pow(w.to.size / w.size, t) * (1 + 0.035 * hit(q, 0, 12) + (t < 1 ? 0.012 * hit(f % BEAT, 0, 10) : 0));
        let x = mix(w.x, w.to.x, t), y = mix(w.y, w.to.y, t), ls = 0, filter: string | undefined, clip: string | undefined;
        if (i === 0) { const e = ramp(q, 0, 14, outExpo); x -= (1 - e) * 1000; filter = smear("h", 1000 * (ramp(q + 0.5, 0, 14, outExpo) - ramp(q - 0.5, 0, 14, outExpo))); }
        if (i === 1) { const e = ramp(q, 0, 18, outExpo); ls = (1 - e) * 0.42; clip = e < 1 ? `inset(-20% ${((1 - e) * 100).toFixed(1)}% -20% 0)` : undefined; }
        if (i === 2) { const e = ramp(q, 0, 20, outBack); y += (1 - e) * 420; }
        return <Cap key={w.t} x={x} y={y} size={size} color={w.color} ls={ls} style={{ filter, clipPath: clip, width: i === 1 ? 1016 : undefined }}>{w.t}</Cap>;
      })}
      <div style={{ position: "absolute", left: G.bx + aw("KEEP ") * LINES[0].size, top: LINES[0].y - 6, width: 400, height: LINES[0].cap + 12, overflow: "hidden" }}>
        <Cap x={-(1 - ramp(f, ALIGN + 16, ALIGN + 32, outExpo)) * 330} y={6} size={LINES[0].size}>MY</Cap>
      </div>
      <div style={{ position: "absolute", left: G.bx, top: LINES[2].y - 6, width: aw("TO ") * LINES[2].size, height: LINES[2].cap + 12, overflow: "hidden" }}>
        <Cap x={-(1 - ramp(f, ALIGN + 20, ALIGN + 36, outExpo)) * 220} y={6} size={LINES[2].size}>TO</Cap>
      </div>
      <Cap x={G.bx + aw("TO MYSELF") * LINES[2].size} y={LINES[2].y} size={LINES[2].size} color={BLUE} opacity={f >= ALIGN + 30 ? 1 : 0}>.</Cap>
      <Rule x={G.bx} y={LINES[0].y - 40} w={G.bw * ramp(f, ALIGN + 8, ALIGN + 30, outExpo)} h={2} opacity={0.7} />
      <SubIn f={f} at={ALIGN + 30} x={G.bx} y={LINES[2].y + LINES[2].cap + 44}>나 자신과의 약속을 지킨다.</SubIn>
    </>
  );
};
