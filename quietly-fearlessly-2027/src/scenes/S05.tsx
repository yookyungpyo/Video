// SCENE 05 — QUIETLY. FEARLESSLY.  The climax is a contrast. First almost nothing: a small, thin QUIETLY with wide
// spacing, a few particles, a hairline that grows. Then the drop: FEARLESSLY charges at the viewer, larger than the
// screen, light and lines burst outward from the centre, and a fast pull-out shows the whole lock-up — with
// QUIETLY, small and gold, set into it. Upright the word is stacked (FEAR / LESS / LY.), wide it is one line.
import React from "react";
import { Cap, Dust, Light, Rule, Sub, SubIn } from "../components/Kit";
import { BEAT, CAP, CX, GOLD, H, IVORY, KR, W, aw, fit, hit, inCubic, inOutCubic, inOutExpo, mix, outCubic, outExpo, per, pick, ramp, rnd, spring, tint } from "../theme";

export const DROP = 150;
const Q = "QUIETLY";
const geo = per(() => {
  if (pick(false, true)) {
    const bx = 140, size = fit("FEARLESSLY.", 1640), y = 404, bottom = y + CAP * size;
    return { rows: [{ t: "FEARLESSLY.", size, y }], bx, c: { x: W / 2, y: (y + bottom) / 2 + 10 }, quiet: { y: 440, sub: 574, rule: 544, light: 500 },
      side: { x: bx, ruleY: y - 92, ruleW: 420, q: y - 68, sub1: bottom + 40, sub2: bottom + 98, subSize: 46 } };
  }
  const bx = 160, bw = 740, gap = 24, top = 404, s1 = fit("FEAR", bw), s2 = fit("LESS", bw);
  const rows = [{ t: "FEAR", size: s1, y: top }, { t: "LESS", size: s2, y: top + CAP * s1 + gap }, { t: "LY.", size: s2, y: top + CAP * s1 + gap + CAP * s2 + gap }];
  const bottom = rows[2].y + CAP * s2, x = bx + aw("LY.") * s2 + 50;           // the small column beside LY.
  return { rows, bx, c: { x: bx + bw / 2, y: (top + bottom) / 2 }, quiet: { y: 896, sub: 1050, rule: 1016, light: 930 },
    side: { x, ruleY: bottom - 176, ruleW: 930 - x, q: bottom - 150, sub1: bottom - 97, sub2: bottom - 47, subSize: 40 } };
});
/** the centre of the lock-up (the film presses scene 5 into a line of light around it) */
export const c5 = () => geo().c;

export const S05: React.FC<{ f: number }> = ({ f }) => {
  const G = geo(), C5 = G.c, S = G.side, QT = G.quiet;
  // the lock-up: charges (×0.3 → ×3.4), then the pull-out springs back to its size
  const z = f < DROP + 8 ? mix(0.3, 3.4, ramp(f, DROP, DROP + 8, inCubic)) : 1 + 2.4 * (1 - spring(f, DROP + 8, 1.9, 0.7));
  const pulse = f > DROP + 40 ? 0.012 * hit(f % BEAT, 0, 12) : 0;
  const zz = z * (1 + pulse) * (1 + 0.025 * ramp(f, DROP + 40, 300));
  const px = (x: number) => C5.x + (x - C5.x) * zz, py = (y: number) => C5.y + (y - C5.y) * zz;
  const shake = 22 * hit(f, DROP, 22), sx = (rnd(Math.floor(f), 3) - 0.5) * 2 * shake, sy = (rnd(Math.floor(f), 4) - 0.5) * 2 * shake;
  const travel = ramp(f, DROP + 6, DROP + 40, inOutExpo), pull = ramp(f, DROP - 14, DROP, inCubic);
  const qSize = mix(80, 36, travel), qLs = mix(0.55, 0.42, travel) - 0.12 * pull;
  const qw = 3.94 * qSize + 6 * qLs * qSize;                    // width of QUIETLY in Pretendard Light at this size and spacing
  const qx = mix(CX - qw / 2, S.x, travel), qy = mix(QT.y, S.q, travel);
  const reach = Math.hypot(W, H) * 0.72;
  return (
    <div style={{ position: "absolute", inset: 0, transform: shake > 0.3 ? `translate(${sx.toFixed(1)}px, ${sy.toFixed(1)}px)` : undefined }}>
      {/* the quiet: space, a breath of light, particles */}
      <Light x={CX} y={QT.light} r={640} color="rgba(244,244,240,0.07)" opacity={(0.7 + 0.3 * Math.sin(f * 0.05)) * ramp(f, 20, 60) * (1 - pull)} />
      <Dust f={f} n={44} opacity={ramp(f, 22, 70) * (f < DROP ? 1 : 0.55)} pull={0.92 * pull * (f < DROP ? 1 : 0)} push={f >= DROP ? ramp(f, DROP, DROP + 30, outExpo) * 0.5 + 0.1 * ramp(f, DROP + 30, 300) : 0} />
      {f < DROP && <Rule x={CX - 110 * ramp(f, 44, 140, inOutCubic) * (1 - pull)} y={QT.rule} w={220 * ramp(f, 44, 140, inOutCubic) * (1 - pull)} h={2} opacity={0.6} />}
      {/* the drop */}
      {f >= DROP && (
        <>
          <Light x={C5.x} y={C5.y} r={300 + reach * ramp(f, DROP, DROP + 26, outExpo)} color="rgba(244,244,240,0.5)" opacity={0.9 * (1 - ramp(f, DROP, DROP + 34, outCubic))} />
          <svg width={W} height={H} style={{ position: "absolute", left: 0, top: 0 }}>
            {Array.from({ length: 40 }, (_, i) => {
              const a = (i / 40) * Math.PI * 2 + (rnd(i, 7) - 0.5) * 0.12, d = rnd(i, 8) * 7;
              const r1 = reach * ramp(f, DROP + d, DROP + d + 24, outExpo), r0 = reach * ramp(f, DROP + d + 5, DROP + d + 40, outExpo) * (0.55 + 0.4 * rnd(i, 9));
              const op = (1 - ramp(f, DROP + 22, DROP + 58)) * (0.35 + 0.65 * rnd(i, 10));
              return op <= 0.01 ? null : <line key={i} x1={C5.x + Math.cos(a) * r0} y1={C5.y + Math.sin(a) * r0} x2={C5.x + Math.cos(a) * r1} y2={C5.y + Math.sin(a) * r1} stroke={i % 7 === 0 ? GOLD : IVORY} strokeWidth={1.5 + 3 * rnd(i, 11)} opacity={op} />;
            })}
            {[0, 1, 2].map((j) => { const t = ramp(f, DROP + j * 5, DROP + 44 + j * 5, outExpo); return t <= 0 || t >= 1 ? null : <circle key={j} cx={C5.x} cy={C5.y} r={60 + reach * t} fill="none" stroke={IVORY} strokeWidth={5 - 4 * t} opacity={0.7 * (1 - t)} />; })}
          </svg>
          {G.rows.map((r) => <Cap key={r.t} x={px(G.bx)} y={py(r.y)} size={r.size * zz} blur={12 * (1 - ramp(f, DROP, DROP + 12))}>{r.t}</Cap>)}
          <Rule x={S.x} y={S.ruleY} w={S.ruleW * ramp(f, DROP + 34, DROP + 54, outExpo)} h={2} opacity={0.7} />
          <SubIn f={f} at={DROP + 50} x={S.x} y={S.sub2} size={S.subSize}>그러나 담대하게.</SubIn>
          <div style={{ position: "absolute", inset: 0, background: IVORY, opacity: 0.9 * hit(f, DROP, 7) }} />
        </>
      )}
      {/* QUIETLY — small, thin, widely spaced; after the drop it takes its place in the lock-up, in gold */}
      <div style={{ position: "absolute", left: qx, top: qy, fontFamily: KR, fontWeight: mix(300, 500, travel), fontSize: qSize, lineHeight: 1, letterSpacing: `${qLs.toFixed(3)}em`, whiteSpace: "pre", color: tint(IVORY, GOLD, travel) }}>
        {Q.split("").map((ch, i) => { const t = ramp(f, 27 + i * 5, 41 + i * 5, outCubic); return <span key={i} style={{ display: "inline-block", opacity: t, transform: `translateY(${((1 - t) * 10).toFixed(1)}px)`, filter: t < 1 ? `blur(${((1 - t) * 6).toFixed(1)}px)` : undefined }}>{ch}</span>; })}
      </div>
      <Sub x={mix(CX, S.x, travel)} y={mix(QT.sub, S.sub1, travel)} size={mix(40, S.subSize, travel)} align={travel < 0.5 ? "center" : "left"} ls={mix(0.3, 0.02, travel)} weight={travel < 0.5 ? 400 : 500} opacity={0.88 * ramp(f, 70, 88) * (travel > 0.02 && travel < 0.98 ? 1 - Math.sin(Math.PI * travel) : 1)}>조용하게.</Sub>
    </div>
  );
};
