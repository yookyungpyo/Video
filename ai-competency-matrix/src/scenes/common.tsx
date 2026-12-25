import React from "react";
export { Place } from "../components/Ink";
export type SceneProps = { f: number };
export const zoom = (cx: number, cy: number, k: number) => `translate(${cx} ${cy}) scale(${k}) translate(${-cx} ${-cy})`;
/** a thing that falls and lands at frame `land`: offset (≤ 0) above its place */
export const fall = (f: number, land: number, h: number, frames = 7) => { const t = (f - (land - frames)) / frames; return t <= 0 ? -h : t >= 1 ? 0 : -h * (1 - t * t); };
export const G: React.FC<{ t?: string; o?: number; children: React.ReactNode }> = ({ t, o, children }) => <g transform={t} opacity={o}>{children}</g>;
