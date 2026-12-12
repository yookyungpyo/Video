// SCENE 05 — QUIETLY. FEARLESSLY.  The climax is a contrast. First almost nothing: a small, thin QUIETLY with wide
// spacing, a few particles, a hairline that grows. Then the drop: FEAR / LESS / LY. charges at the viewer, larger
// than the screen, light and lines burst outward from the centre, and a fast pull-out shows the whole lock-up —
// with QUIETLY, small and gold, set into it.
import React from "react";
import { Cap, Dust, Light, Rule, Sub, SubIn } from "../components/Kit";
import { BEAT, CAP, GOLD, H, IVORY, KR, W, aw, fit, hit, inCubic, inOutCubic, inOutExpo, mix, outCubic, outExpo, ramp, rnd, spring, tint } from "../theme";

export const DROP = 150;
const BX = 160, BW = 740, GAPY = 24, TOP = 404;
const S1 = fit("FEAR", BW), S2 = fit("LESS", BW);
const ROWS = [{ t: "FEAR", size: S1, y: TOP }, { t: "LESS", size: S2, y: TOP + CAP * S1 + GAPY }, { t: "LY.", size: S2, y: TOP + CAP * S1 + GAPY + CAP * S2 + GAPY }];
export const C5 = { x: BX + BW / 2, y: (TOP + ROWS[2].y + CAP * S2) / 2 };
const SIDE = BX + aw("LY.") * S2 + 50;                          // the small column beside LY.
const BOTTOM = ROWS[2].y + CAP * S2;
const Q = "QUIETLY";

export const S05: React.FC<{ f: number }> = ({ f }) => {
  // the lock-up: charges (×0.3 → ×3.4), then the pull-out springs back to its size
  const z = f < DROP + 8 ? mix(0.3, 3.4, ramp(f, DROP, DROP + 8, inCubic)) : 1 + 2.4 * (1 - spring(f, DROP + 8, 1.9, 0.7));
  const pulse = f > DROP + 40 ? 0.012 * hit(f % BEAT, 0, 12) : 0;
  const zz = z * (1 + pulse) * (1 + 0.025 * ramp(f, DROP + 40, 300));
  const px = (x: number) => C5.x + (x - C5.x) * zz, py = (y: number) => C5.y + (y - C5.y) * zz;
  const shake = 22 * hit(f, DROP, 22), sx = (rnd(Math.floor(f), 3) - 0.5) * 2 * shake, sy = (rnd(Math.floor(f), 4) - 0.5) * 2 * shake;
  const travel = ramp(f, DROP + 6, DROP + 40, inOutExpo), pull = ramp(f, DROP - 14, DROP, inCubic);
  const qSize = mix(80, 36, travel), qLs = mix(0.55, 0.42, travel) - 0.12 * pull;
  const qw = 3.94 * qSize + 6 * qLs * qSize;                    // width of QUIETLY in Pretendard Light at this size and spacing
  const qx = mix(540 - qw / 2, SIDE, travel), qy = mix(896, BOTTOM - 150, travel);
  return (
    <div style={{ position: "absolute", inset: 0, transform: shake > 0.3 ? `translate(${sx.toFixed(1)}px, ${sy.toFixed(1)}px)` : undefined }}>
      {/* the quiet: space, a breath of light, particles */}
      <Light x={540} y={930} r={640} color="rgba(244,244,240,0.07)" opacity={(0.7 + 0.3 * Math.sin(f * 0.05)) * ramp(f, 20, 60) * (1 - pull)} />
      <Dust f={f} n={44} opacity={ramp(f, 22, 70) * (f < DROP ? 1 : 0.55)} pull={0.92 * pull * (f < DROP ? 1 : 0)} push={f >= DROP ? ramp(f, DROP, DROP + 30, outExpo) * 0.5 + 0.1 * ramp(f, DROP + 30, 300) : 0} />
      {f < DROP && <Rule x={540 - 110 * ramp(f, 44, 140, inOutCubic) * (1 - pull)} y={1016} w={220 * ramp(f, 44, 140, inOutCubic) * (1 - pull)} h={2} opacity={0.6} />}
      {/* the drop */}
      {f >= DROP && (
        <>
          <Light x={C5.x} y={C5.y} r={300 + 1500 * ramp(f, DROP, DROP + 26, outExpo)} color="rgba(244,244,240,0.5)" opacity={0.9 * (1 - ramp(f, DROP, DROP + 34, outCubic))} />
          <svg width={W} height={H} style={{ position: "absolute", left: 0, top: 0 }}>
            {Array.from({ length: 40 }, (_, i) => {
              const a = (i / 40) * Math.PI * 2 + (rnd(i, 7) - 0.5) * 0.12, d = rnd(i, 8) * 7;
              const r1 = 1500 * ramp(f, DROP + d, DROP + d + 24, outExpo), r0 = 1500 * ramp(f, DROP + d + 5, DROP + d + 40, outExpo) * (0.55 + 0.4 * rnd(i, 9));
              const op = (1 - ramp(f, DROP + 22, DROP + 58)) * (0.35 + 0.65 * rnd(i, 10));
              return op <= 0.01 ? null : <line key={i} x1={C5.x + Math.cos(a) * r0} y1={C5.y + Math.sin(a) * r0} x2={C5.x + Math.cos(a) * r1} y2={C5.y + Math.sin(a) * r1} stroke={i % 7 === 0 ? GOLD : IVORY} strokeWidth={1.5 + 3 * rnd(i, 11)} opacity={op} />;
            })}
            {[0, 1, 2].map((j) => { const t = ramp(f, DROP + j * 5, DROP + 44 + j * 5, outExpo); return t <= 0 || t >= 1 ? null : <circle key={j} cx={C5.x} cy={C5.y} r={60 + 1500 * t} fill="none" stroke={IVORY} strokeWidth={5 - 4 * t} opacity={0.7 * (1 - t)} />; })}
          </svg>
          {ROWS.map((r) => <Cap key={r.t} x={px(BX)} y={py(r.y)} size={r.size * zz} blur={12 * (1 - ramp(f, DROP, DROP + 12))}>{r.t}</Cap>)}
          <Rule x={SIDE} y={BOTTOM - 176} w={(930 - SIDE) * ramp(f, DROP + 34, DROP + 54, outExpo)} h={2} opacity={0.7} />
          <SubIn f={f} at={DROP + 50} x={SIDE} y={BOTTOM - 47} size={40}>그러나 담대하게.</SubIn>
          <div style={{ position: "absolute", inset: 0, background: IVORY, opacity: 0.9 * hit(f, DROP, 7) }} />
        </>
      )}
      {/* QUIETLY — small, thin, widely spaced; after the drop it takes its place in the lock-up, in gold */}
      <div style={{ position: "absolute", left: qx, top: qy, fontFamily: KR, fontWeight: mix(300, 500, travel), fontSize: qSize, lineHeight: 1, letterSpacing: `${qLs.toFixed(3)}em`, whiteSpace: "pre", color: tint(IVORY, GOLD, travel) }}>
        {Q.split("").map((ch, i) => { const t = ramp(f, 27 + i * 5, 41 + i * 5, outCubic); return <span key={i} style={{ display: "inline-block", opacity: t, transform: `translateY(${((1 - t) * 10).toFixed(1)}px)`, filter: t < 1 ? `blur(${((1 - t) * 6).toFixed(1)}px)` : undefined }}>{ch}</span>; })}
      </div>
      <Sub x={mix(540, SIDE, travel)} y={mix(1050, BOTTOM - 97, travel)} size={40} align={travel < 0.5 ? "center" : "left"} ls={mix(0.3, 0.02, travel)} weight={travel < 0.5 ? 400 : 500} opacity={0.88 * ramp(f, 70, 88) * (travel > 0.02 && travel < 0.98 ? 1 - Math.sin(Math.PI * travel) : 1)}>조용하게.</Sub>
    </div>
  );
};
