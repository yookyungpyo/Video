import React from "react";
import { interpolate } from "remotion";
import { HudState } from "../config/game";
import { TIMING } from "../data";
import { DIM, GAUGE, GOLD, HUD, INK, MINT, RED, SAFE, TICKER, WHITE, clamp, easeBack } from "../theme";
import { PixelBox, Px } from "./Pixel";

// The game HUD — a layer of its own: status bar above the picture, two gauges below it, the system line at the bottom.

const MODE_LABEL = { issue: "ISSUE!", blame: "BLAME MODE", cause: "CAUSE MODE" } as const;

/** pixel icons of the issue marker: warning triangle, magnifier, check */
const IssueIcon: React.FC<{ kind: "warn" | "found" | "solved"; size: number }> = ({ kind, size }) => (
  <svg width={size} height={size} viewBox="0 0 16 16" shapeRendering="crispEdges">
    {kind === "warn" && <><path d="M8 1 L15 14 L1 14 Z" fill={RED} stroke={INK} strokeWidth={1} /><rect x={7} y={5} width={2} height={5} fill="#fff" /><rect x={7} y={11} width={2} height={2} fill="#fff" /></>}
    {kind === "found" && <><circle cx={7} cy={7} r={4.5} fill="none" stroke={MINT} strokeWidth={2.4} /><path d="M10.5 10.5 L14.5 14.5" stroke={MINT} strokeWidth={2.6} /></>}
    {kind === "solved" && <><rect x={1} y={1} width={14} height={14} fill={MINT} stroke={INK} strokeWidth={1} /><path d="M4 8 L7 11 L12 5" fill="none" stroke={INK} strokeWidth={2.2} /></>}
  </svg>
);

const Gauge: React.FC<{ label: string; value: number; x: number; labelW: number; jolt: number; g: number }> = ({ label, value, x, labelW, jolt, g }) => {
  const N = 10;
  const color = value < 0.4 ? RED : value < 0.7 ? GOLD : MINT;
  const low = value < 0.4 && Math.floor(g / 6) % 2 === 0;
  return (
    <div style={{ position: "absolute", left: x + jolt * 9 * Math.sin(g * 2.6), top: GAUGE.y, height: GAUGE.h, display: "flex", alignItems: "center", gap: 14 }}>
      <Px size={26} color={low ? RED : WHITE} style={{ width: labelW }}>{label}</Px>
      <div style={{ display: "flex", gap: 4, padding: 5, background: INK, border: `3px solid ${low ? RED : "rgba(255,255,255,0.75)"}`, boxSizing: "border-box" }}>
        {Array.from({ length: N }, (_, i) => {
          const on = value * N > i + 0.35;
          return <div key={i} style={{ width: 22, height: 32, background: on ? color : "rgba(255,255,255,0.1)", boxShadow: on ? `0 0 8px ${color}` : undefined }} />;
        })}
      </div>
    </div>
  );
};

export const Hud: React.FC<{ g: number; s: HudState }> = ({ g, s }) => {
  const scenes = TIMING.scenes;
  const sceneFrom = scenes[s.scene - 1].from;
  const modeFrom = s.mode === "issue" ? 0 : s.mode === "blame" ? scenes[3].from : scenes[6].from;
  const chip = interpolate(g, [modeFrom, modeFrom + 8], [0.6, 1], { ...clamp, easing: easeBack });
  const typed = s.ticker.text.slice(0, Math.max(0, Math.floor((g - s.ticker.from) * 1.3)));
  const done = typed.length >= s.ticker.text.length;
  return (
    <>
      {/* status bar: game mode, issue marker, quest progress (one pip per scene) */}
      <PixelBox frame={s.accent} fill="solid" style={{ left: SAFE.left, top: HUD.y, height: HUD.h, transform: `scale(${chip})`, transformOrigin: "left center" }} inner={{ display: "flex", alignItems: "center", padding: "0 18px", whiteSpace: "nowrap" }}>
        <Px size={24} color={s.accent} style={{ opacity: s.mode === "issue" && Math.floor(g / 9) % 2 ? 0.45 : 1 }}>{MODE_LABEL[s.mode]}</Px>
      </PixelBox>
      <div style={{ position: "absolute", left: SAFE.left + (s.mode === "issue" ? 206 : 304), top: HUD.y + 9, opacity: s.issue.a, filter: `drop-shadow(0 0 10px ${s.issue.kind === "warn" ? RED : MINT})` }}>
        <IssueIcon kind={s.issue.kind} size={52} />
      </div>
      <div style={{ position: "absolute", right: 150, top: HUD.y, height: HUD.h, display: "flex", alignItems: "center", gap: 14 }}>
        <Px size={18} color={DIM}>QUEST</Px>
        <div style={{ display: "flex", gap: 7 }}>
          {scenes.map((sc) => {
            const past = sc.n < s.scene, now = sc.n === s.scene;
            const k = now ? interpolate(g, [sceneFrom, sceneFrom + 6], [1.8, 1], { ...clamp, easing: easeBack }) : 1;
            return <div key={sc.n} style={{ width: 21, height: 21, boxSizing: "border-box", border: `3px solid ${past || now ? s.accent : "rgba(255,255,255,0.3)"}`, background: past ? s.accent : now && Math.floor(g / 8) % 2 === 0 ? s.accent : "transparent", transform: `scale(${k})` }} />;
          })}
        </div>
      </div>

      {/* gauges: a picture of the situation, not measured data */}
      <Gauge label="HP" value={s.hp} x={SAFE.left} labelW={60} jolt={s.hpJolt} g={g} />
      <Gauge label="TRUST" value={s.trust} x={SAFE.left + 394} labelW={138} jolt={s.trustJolt} g={g} />

      {/* system line */}
      <PixelBox frame={s.ticker.color} style={{ left: TICKER.x, top: TICKER.y, width: TICKER.w, height: TICKER.h }} inner={{ display: "flex", alignItems: "center", padding: "0 24px", gap: 14, whiteSpace: "nowrap" }}>
        <Px size={22} color={s.ticker.color}>▶</Px>
        <Px size={26} color={s.ticker.color}>{typed}{!done || Math.floor(g / 10) % 2 === 0 ? "_" : " "}</Px>
      </PixelBox>
    </>
  );
};
