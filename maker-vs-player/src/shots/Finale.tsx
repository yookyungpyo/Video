import React from "react";
import { Img, staticFile } from "remotion";
import { T, TIMING, nat, part } from "../data";
import { FreeFlame, Puffs, Ring } from "../components/Stage";
import { FLOOR, KR, LIME, PIC, TEXT, easeExpo, easeIn, easeInOut, easeOut, hit, mix, ramp, spring, track } from "../theme";

const TILES = [{ n: 3, label: "발화성" }, { n: 4, label: "조연성" }, { n: 5, label: "가연성" }, { n: 6, label: "난연성" }, { n: 7, label: "불연성" }, { n: 8, label: "소화성" }];
const TW = 262, GAP = 18, X0 = 109, ROWS = [736, 1104];
const TH = Math.round((TW * nat(3).h) / nat(3).w);
const FLAME = { x: 520, y: 1512, size: 285 };

/** S12–S13 — the six types side by side; the three that carry a fire come together and their embers become one
 *  flame; it settles into a small ember that stays alive under the three questions. The question marks of the first
 *  scene return on the last frames, so the film loops into its beginning. */
export const Finale: React.FC<{ g: number }> = ({ g }) => {
  const s = T(12), e = T(13);
  if (g < s.from) return null;
  const f = g - s.from, f13 = g - e.from;
  const cb = s.cues.b, vb = s.voice.b[1], cc = s.cues.c, cd = s.cues.d, MG = s.cues.merge;
  const hb = ramp(f, cb - 2, cb + 6) * (1 - ramp(f, vb, vb + 8));
  const drop = ramp(f, cc, cc + 16, easeIn), ga = ramp(f, cd - 4, cd + 12, easeInOut), mg = ramp(f13, 0, 11, easeIn);
  const boxH = (PIC.w * nat(8).h) / nat(8).w;
  // the flame: born when the embers meet, swells with "함께 타오르는", sinks with "불을 끄는" — and stays alive
  const q1 = e.cues.q1, q2 = e.cues.q2, q3 = e.cues.q3, end = e.to - e.from;
  const power = g < e.from ? spring(f, MG + 3, 0.4, 0.9)
    : track(f13, [[0, 1], [9, 1.16], [q1 + 12, 0.62], [q2 - 3, 0.6], [q2 + 12, 0.95], [q3 - 4, 0.88], [q3 + 9, 0.42], [q3 + 26, 0.2], [q3 + 48, 0.3], [end, 0.3]]);
  const MK = e.cues.marks;
  return (
    <>
      {TILES.map((t, i) => {
        const col = i % 3, row = Math.floor(i / 3), top3 = row === 0;
        const x = X0 + col * (TW + GAP), y = ROWS[row];
        const HA = s.cues.a + 8 + i * 9, pulse = hit(f, HA, 14);
        let k = i < 5 ? spring(f, 3 + i * 5, 0.26) : 1, dx = 0, dy = 0, o = i < 5 ? Math.min(1, k * 3) : 1, grey = 0;
        let ring = pulse;
        k *= 1 + 0.07 * pulse;
        if (i === 0) { k *= 1 + 0.1 * hb; ring = Math.max(ring, hb); } else o *= 1 - 0.55 * hb;
        if (!top3) { dy += 170 * drop; o *= 1 - drop; grey = Math.max(grey, drop); }
        else {
          dy += 60 * ga; dx += (col - 1) * 14 * ga; k *= 1 + 0.06 * ga;
          dx = mix(dx, FLAME.x - (x + TW / 2), mg); dy = mix(dy, FLAME.y - 190 - (y + TH / 2), mg); k *= 1 - 0.85 * mg; o *= 1 - ramp(mg, 0.55, 1);
        }
        if (o <= 0.003) return null;
        // the sixth tile is the scene before it, shrinking into its place
        const u = i === 5 ? ramp(f, 0, 13, easeInOut) : 1;
        const bk = mix(PIC.w / TW, 1, u), bx = mix(PIC.x - x, 0, u), by_ = mix(PIC.y - y, 0, u);
        const pad = String(t.n).padStart(2, "0"), sm = part(8, "smoke");
        const lab = (i === 5 ? ramp(f, 11, 17) : 1) * (1 - (top3 ? ramp(f, cd - 6, cd) : 0));
        return (
          <div key={i} style={{ position: "absolute", left: x, top: y, width: TW, transformOrigin: i === 5 && u < 1 ? "0 0" : `50% ${TH / 2}px`, transform: i === 5 && u < 1 ? `translate(${bx}px, ${by_}px) scale(${bk})` : `translate(${dx}px, ${dy + Math.sin((g + i * 17) * 0.07) * 3}px) scale(${k})`, opacity: o, filter: grey > 0.01 ? `grayscale(${grey})` : undefined }}>
            <div style={{ position: "relative", width: TW, height: i === 5 ? mix((boxH / PIC.w) * TW, TH, u) : TH, borderRadius: 26 * (i === 5 ? ramp(u, 0, 0.6) : 1), overflow: "hidden", boxShadow: `0 ${14 * u}px ${30 * u}px rgba(96,84,88,${0.2 * u})` }}>
              <Img src={staticFile(`scenes/scene_${pad}.png`)} style={{ position: "absolute", left: 0, top: 0, width: "100%", height: "100%" }} />
              {i === 5 && f < 16 ? (
                <div style={{ position: "absolute", inset: 0, opacity: 1 - ramp(f, 3, 15), filter: "saturate(0.32) brightness(0.97)" }}>
                  <Img src={staticFile("layers/plate_08.png")} style={{ position: "absolute", left: 0, top: 0, width: "100%", height: "100%" }} />
                  <Img src={staticFile(sm.file)} style={{ position: "absolute", left: `${sm.x * 100}%`, top: `${sm.y * 100}%`, width: `${sm.w * 100}%`, height: `${sm.h * 100}%` }} />
                </div>
              ) : null}
              <div style={{ position: "absolute", inset: 0, borderRadius: 26, border: `7px solid ${LIME}`, opacity: ring, boxSizing: "border-box" }} />
            </div>
            <div style={{ marginTop: 10, textAlign: "center", fontFamily: KR, fontWeight: 800, fontSize: 36, letterSpacing: "-0.02em", color: TEXT, opacity: lab, whiteSpace: "nowrap" }}>{t.label}</div>
          </div>
        );
      })}
      <div style={{ position: "absolute", inset: 0, WebkitMaskImage: FLOOR, maskImage: FLOOR }}>
      {/* three embers leave the three tiles and meet */}
      {g < e.from ? [0, 1, 2].map((i) => {
        const born = cd + 6 + i * 4, tr = ramp(f, MG - 16 + i * 3, MG + i * 3, easeIn);
        if (f < born || tr >= 1) return null;
        const x0 = X0 + i * (TW + GAP) + TW / 2 + (i - 1) * 14, y0 = ROWS[0] + 60 + TH * 1.06 + 62;
        return <FreeFlame key={i} n={3} x={mix(x0, FLAME.x, tr)} y={mix(y0, FLAME.y, tr * tr)} size={150} power={0.62 * spring(f, born, 0.4) * (1 - 0.3 * tr)} f={g + i * 13} seed={i * 3} shadow={1 - tr} />;
      }) : null}
      <Ring x={FLAME.x} y={FLAME.y - 120} r={80 + 520 * ramp(f, MG + 3, MG + 29, easeExpo)} a={hit(f, MG + 3, 26) * 0.75} width={14} />
      <Ring x={FLAME.x} y={FLAME.y - 120} r={60 + 380 * ramp(f, MG + 11, MG + 37, easeExpo)} a={hit(f, MG + 11, 26) * 0.55} width={9} />
      {g >= e.from ? <Ring x={FLAME.x} y={FLAME.y - 120} r={90 + 420 * ramp(f13, q2 + 2, q2 + 28, easeExpo)} a={hit(f13, q2 + 2, 26) * 0.6} width={11} /> : null}
      <FreeFlame n={4} x={FLAME.x} y={FLAME.y} size={FLAME.size} power={power} f={g} seed={4} sparks={Math.min(1, power)} />
      {g >= e.from ? <Puffs x={FLAME.x} y={FLAME.y - 130} f={g} amount={hit(f13, q3 + 8, 44) * 1.1} size={46} rise={250} drift={18} seed={8} n={7} /> : null}
      </div>
      {/* the question marks of the first scene, exactly where it shows them */}
      {g >= e.from ? (["q1", "q2"] as const).map((name, i) => {
        const p = part(1, name), at = MK + i * 8, v = spring(f13, at, 0.32);
        if (v <= 0) return null;
        const h1 = (PIC.w * nat(1).h) / nat(1).w;
        const bob = Math.sin((g - TIMING.totalFrames + (i === 0 ? 2 : 8) * 7) * 0.13) * 7 * (PIC.w / nat(1).w);
        return <Img key={name} src={staticFile(p.file)} style={{ position: "absolute", left: PIC.x + p.x * PIC.w, top: PIC.y + p.y * h1, width: p.w * PIC.w, height: p.h * h1, transform: `translateY(${bob}px) rotate(${(1 - Math.min(1, v)) * -14}deg) scale(${v})`, opacity: Math.min(1, v * 2) }} />;
      }) : null}
    </>
  );
};
