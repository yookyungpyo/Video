import React from "react";
import { spring } from "remotion";
import { CUE } from "../config/cues";
import { dockAt } from "../config/layout";
import { SCENE_T, cue, sceneAt } from "../data";
import { CX, FPS, ORANGE, SANS, WHITE, easeOut, ramp } from "../theme";

// Words outside the matrix: the hook above it, the narration underneath. The matrix itself carries only its own
// labels (src/components/Quadrant.tsx).
const line = (size: number, weight = 700): React.CSSProperties => ({ position: "absolute", left: CX - 460, width: 920, textAlign: "center", fontFamily: SANS, fontWeight: weight, fontSize: size, lineHeight: 1.16, color: WHITE, whiteSpace: "pre", letterSpacing: "-0.015em" });
/** rises out of a mask */
const In: React.FC<{ g: number; at: number; out?: number; y: number; size: number; weight?: number; color?: string; dim?: number; children: React.ReactNode }> = ({ g, at, out, y, size, weight, color, dim = 1, children }) => {
  if (g < at || (out !== undefined && g >= out)) return null;
  const t = ramp(g, at, at + 8, easeOut);
  const fade = out !== undefined ? 1 - ramp(g, out - 5, out) : 1;
  return <div style={{ ...line(size, weight), top: y, color: color ?? WHITE, opacity: t * fade * dim, transform: `translateY(${((1 - t) * 22).toFixed(1)}px)`, clipPath: "inset(-10% 0 -14% 0)" }}>{children}</div>;
};

export const Hook: React.FC<{ g: number }> = ({ g }) => {
  // on screen from the very first frame; it makes room while the matrix is docked in the upper half and comes back,
  // a little quieter, when the matrix returns to the middle for the ending
  const d = dockAt(g);
  const late = g >= SCENE_T[6].from - 4;
  const level = (1 - Math.min(1, d * 2.2)) * (late ? 0.58 : 1);
  if (level <= 0.01) return null;
  const rise = (1 - ramp(g, 0, 8, easeOut)) * 10;
  return (
    <div style={{ opacity: level, transform: `translateY(${(rise - d * 30).toFixed(1)}px)` }}>
      <div style={{ ...line(58, 800), top: 372 }}>조직에는 어떤 유형의</div>
      <div style={{ ...line(58, 800), top: 440 }}>사람이 있을까?</div>
    </div>
  );
};

const SUBS: Record<number, { lines: [string, string]; tag: string; tagColor?: string }> = {
  2: { lines: ["생각도 하지 않고", "행동도 하지 않는 사람."], tag: "정체" },
  3: { lines: ["생각은 많지만", "실행하지 않는 사람."], tag: "무한 반복" },
  4: { lines: ["실행은 하지만", "깊이 생각하지 않는 사람."], tag: "방향 없는 실행" },
  5: { lines: ["생각한 것을", "실제로 실행하는 사람."], tag: "결과의 완성", tagColor: ORANGE },
};
/** when the key idea of a scene is named: with the moment its effect makes the point */
const TAG_AT: Record<number, number> = { 2: CUE.freeze2 + 10, 3: CUE.start3 + CUE.climb3 + 4, 4: CUE.hits4[2] + 4, 5: CUE.done5 + 4 };

export const Captions: React.FC<{ g: number }> = ({ g }) => {
  const n = sceneAt(g);
  const s = SCENE_T[n];
  if (n >= 2 && n <= 5) {
    const c = SUBS[n];
    const at = cue(n), out = s.to;
    const tagAt = Math.max(TAG_AT[n], at + 20);
    const tk = g - tagAt;
    const pop = tk >= 0 ? spring({ frame: tk, fps: FPS, from: 0.6, to: 1, config: { damping: 11, stiffness: 190 } }) : 0;
    return (
      <>
        <In g={g} at={at} out={out} y={1424} size={52}>{c.lines[0]}</In>
        <In g={g} at={at + 7} out={out} y={1486} size={52}>{c.lines[1]}</In>
        {tk >= 0 && (
          <div style={{ ...line(38, 800), top: 1548, letterSpacing: "0.08em", color: c.tagColor ?? "#C9CED3", opacity: Math.min(1, tk / 3) * (1 - ramp(g, out - 5, out)), transform: `scale(${pop.toFixed(3)})` }}>
            <span style={{ display: "inline-block", width: 14, height: 14, background: c.tagColor ?? "#C9CED3", marginRight: 14, transform: "translateY(-4px)" }} />{c.tag}
          </div>
        )}
      </>
    );
  }
  if (n === 6) {
    const last = CUE.in6;
    const k = g - last;
    const hit = k >= 0 ? spring({ frame: k, fps: FPS, from: 1.18, to: 1, config: { damping: 12, stiffness: 150 } }) : 1;
    return (
      <>
        <In g={g} at={cue(6, 0)} out={last} y={1436} size={46}>조직을 변화시키는 사람은</In>
        <In g={g} at={cue(6, 1)} out={last} y={1498} size={46} color="#B9B9B9">좋은 생각을 가진 사람이 아니라,</In>
        {k >= 0 && (
          <div style={{ transformOrigin: `${CX}px 1500px`, transform: `scale(${hit.toFixed(4)})`, opacity: Math.min(1, k / 3) }}>
            <div style={{ ...line(66, 800), top: 1426 }}>좋은 생각을 <span style={{ color: ORANGE }}>현실로</span></div>
            <div style={{ ...line(66, 800), top: 1504, opacity: ramp(g, last + 6, last + 12) }}><span style={{ color: ORANGE }}>만드는</span> 사람이다.</div>
          </div>
        )}
      </>
    );
  }
  return null;
};
