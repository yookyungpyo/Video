import React from "react";
import { H, SAFE, W, rnd } from "../theme";

/** Sand in the air between the camera and the picture: a few hundred grains in space, drawn sharp where the lens is
 *  focused and as soft discs of light where it is not. The camera flies through them (`travel`), slides sideways
 *  (`lateral`), and the cloud can close in on the middle (`spread`). Everything is computed from the frame — no state.
 *
 *  travel   how far the camera has flown (world units; the cloud is `depth` deep and repeats)
 *  focus    the distance that is sharp
 *  spread   how wide the cloud is (1 = wider than the screen at middle distance)
 *  hole     radius (px) around `centre` that is kept free — for a subject the grains must not cover
 *  haze     0–1: how much the whole cloud is out of focus (a rack focus pulls it to 0)
 *  ground   the grains lie under the camera (a field it flies over, `centre` = the horizon) instead of all around it   */
export const Grains: React.FC<{
  travel: number; lateral?: number; focus?: number; spread?: number; count?: number; depth?: number; seed?: number; opacity?: number; hole?: number; centre?: [number, number]; haze?: number; size?: number; ground?: boolean;
}> = ({ travel, lateral = 0, focus = 1.2, spread = 1.3, count = 170, depth = 5, seed = 0, opacity = 1, hole = 0, centre = [W / 2, 960], haze = 0, size = 1, ground = false }) => {
  if (opacity <= 0.004) return null;
  const F = 640, near = 0.22, m = `linear-gradient(to bottom, transparent ${SAFE.top - 6}px, #000 ${SAFE.top + 130}px, #000 ${SAFE.bottom - 130}px, transparent ${SAFE.bottom + 6}px)`;
  const tones = ["g0", "g1", "g2", "g3"];
  return (
    <svg width={W} height={H} viewBox={`0 0 ${W} ${H}`} style={{ position: "absolute", left: 0, top: 0, opacity, WebkitMaskImage: m, maskImage: m }}>
      <defs>
        {[["255,214,138", "255,244,214"], ["236,170,84", "255,224,160"], ["255,240,214", "255,255,255"], ["176,120,62", "236,190,120"]].map(([edge, core], i) => (
          <React.Fragment key={i}>
            <radialGradient id={`g${i}`} cx="38%" cy="34%" r="70%"><stop offset="0" stopColor={`rgb(${core})`} /><stop offset="0.55" stopColor={`rgb(${edge})`} /><stop offset="1" stopColor={`rgba(${edge},0.75)`} /></radialGradient>
            <radialGradient id={`b${i}`}><stop offset="0" stopColor={`rgba(${core},0.5)`} /><stop offset="0.72" stopColor={`rgba(${edge},0.42)`} /><stop offset="0.9" stopColor={`rgba(${edge},0.5)`} /><stop offset="1" stopColor={`rgba(${edge},0)`} /></radialGradient>
          </React.Fragment>
        ))}
      </defs>
      {Array.from({ length: count }, (_, i) => {
        const X0 = (rnd(i * 3 + seed) - 0.5) * 2, Y = ground ? 0.1 + 0.95 * rnd(i * 3 + 1 + seed) : (rnd(i * 3 + 1 + seed) - 0.5) * 2 * 1.7 * spread, Z0 = rnd(i * 3 + 2 + seed) * depth;
        const z = ((((Z0 - travel) % depth) + depth) % depth) + near, X = (((((X0 + lateral * 0.5 + 1) % 2) + 2) % 2) - 1) * spread;
        const x = centre[0] + (X * F) / z, y = centre[1] + (Y * F) / z;
        if (x < -120 || x > W + 120 || y < SAFE.top - 120 || y > SAFE.bottom + 120) return null;
        if (hole && Math.hypot(x - centre[0], y - centre[1]) < hole) return null;
        const blur = Math.min(1, Math.abs(1 / z - 1 / focus) * 0.75 + haze), base = (5 + 11 * rnd(i * 5 + 4 + seed) * rnd(i * 7 + seed)) * size, r = (base / z) * (1 + 2.2 * blur);
        const far = Math.min(1, (depth + near - z) / (depth * 0.22)), close = Math.min(1, (z - near) / 0.2), a = far * close * (blur > 0.3 ? 0.55 / (1 + 2.4 * (blur - 0.3)) : 1), tone = Math.floor(rnd(i * 11 + seed) * 4);
        if (a <= 0.02 || r < 0.8) return null;
        return blur > 0.3
          ? <circle key={i} cx={x} cy={y} r={r} fill={`url(#b${tone})`} opacity={a} />
          : <ellipse key={i} cx={x} cy={y} rx={r} ry={r * (0.72 + 0.28 * rnd(i + 9))} transform={`rotate(${Math.round(rnd(i + 13) * 180)} ${x} ${y})`} fill={`url(#${tones[tone]})`} opacity={a} />;
      })}
    </svg>
  );
};
