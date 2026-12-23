import React from "react";
import { COLOR, H, Tone, W } from "../config/designTokens";

const full: React.CSSProperties = { position: "absolute", left: 0, top: 0, width: W, height: H };

/** a scene shown through a growing circle (the clock of scene 3, the hands of scene 9) */
export const CircleReveal: React.FC<{ x: number; y: number; r: number; children: React.ReactNode }> = ({ x, y, r, children }) =>
  r <= 0 ? null : <div style={{ ...full, clipPath: r > 2400 ? undefined : `circle(${r}px at ${x}px ${y}px)` }}>{children}</div>;

/** a scene coming down from the top like a blind (scene 8 → 9) */
export const BlindReveal: React.FC<{ p: number; children: React.ReactNode }> = ({ p, children }) =>
  p <= 0 ? null : <div style={{ ...full, clipPath: p >= 1 ? undefined : `inset(0px 0px ${(1 - p) * H}px 0px)` }}>{children}</div>;

/** the whole scene pushed sideways (scene 4 → 5), or zoomed into a point (smash zoom, match cut) */
export const Move: React.FC<{ dx?: number; dy?: number; zoom?: number; at?: [number, number]; rot?: number; children: React.ReactNode }> = ({ dx = 0, dy = 0, zoom = 1, at = [W / 2, H / 2], rot = 0, children }) => (
  <div style={{ ...full, overflow: "hidden" }}>
    <div style={{ ...full, transformOrigin: `${at[0]}px ${at[1]}px`, transform: `translate(${dx}px, ${dy}px) rotate(${rot}deg) scale(${zoom})` }}>{children}</div>
  </div>
);

/** two shutters that open (scene 1 → 2): p = 0 closed, 1 open */
export const Shutters: React.FC<{ p: number; tone?: Tone }> = ({ p, tone = "ink" }) =>
  p >= 1 ? null : (
    <>
      <div style={{ position: "absolute", left: 0, top: -p * (H / 2 + 20), width: W, height: H / 2 + 2, background: COLOR[tone] }} />
      <div style={{ position: "absolute", left: 0, top: H / 2 + p * (H / 2 + 20), width: W, height: H / 2 + 2, background: COLOR[tone] }} />
    </>
  );

/** the screen in one colour for a moment (impact frames) */
export const Flash: React.FC<{ a: number; tone?: Tone }> = ({ a, tone = "white" }) => (a <= 0.004 ? null : <div style={{ ...full, background: COLOR[tone], opacity: Math.min(1, a) }} />);
