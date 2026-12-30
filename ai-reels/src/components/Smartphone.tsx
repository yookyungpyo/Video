import React from "react";
import { BLUE, WHITE } from "../config/colors";
import { ScreenClip } from "./Cut";
import { RabbitCharacter } from "./RabbitCharacter";
import { clamp } from "./motion";

/** The game she made, running: a small platformer. Blue sky, white clouds drifting, white steps — and the rabbit, which
 *  gets somewhere with every jump (the opposite of the treadmill in scene 03). Drawn in a box of GW × GH units, centred
 *  on (0, 0); `t` is the game's own clock in frames, `go` = false holds it. */
export const GW = 120, GH = 226;
const HOP = 16;                                             // frames per jump
const cloud = (x: number, y: number, s: number) => `M${x - 16 * s} ${y}a${8 * s} ${8 * s} 0 0 1 ${6 * s} ${-9 * s}a${11 * s} ${11 * s} 0 0 1 ${20 * s} ${-3 * s}a${8 * s} ${8 * s} 0 0 1 ${10 * s} ${12 * s}Z`;
/** the game without a frame: whoever shows it cuts it to the shape of the screen (ScreenClip) */
export const Game: React.FC<{ t: number; rabbit?: boolean }> = ({ t, rabbit = true }) => {
  const tt = Math.max(0, t), n = Math.floor(tt / HOP), u = (tt % HOP) / HOP;
  const air = clamp(u / 0.78), land = u > 0.78 ? (u - 0.78) / 0.22 : 0;
  const SW = 34, SH = 22;                                   // one step
  const prog = n + (air < 1 ? air * air * (3 - 2 * air) : 1);                       // how far the world has moved (steps)
  const wx = (i: number) => (i - prog) * SW - 8, wy = (i: number) => 46 - (i - prog) * SH;
  let d = "";
  for (let i = n - 6; i < n + 8; i++) d += `${i === n - 6 ? "M" : "L"}${wx(i).toFixed(1)} ${wy(i).toFixed(1)}L${wx(i + 1).toFixed(1)} ${wy(i).toFixed(1)}`;
  const jump = Math.sin(Math.PI * air) * 30;                // the arc of one jump
  const sq = land > 0 ? 1 - 0.22 * Math.sin(Math.PI * land) : 1 + 0.08 * Math.sin(Math.PI * air);
  const drift = (tt * 0.35) % 190;
  return (
    <g>
      <rect x={-400} y={-400} width={800} height={800} fill={BLUE} />
      <path d={cloud(70 - drift, -62, 1.25) + cloud(165 - drift * 0.7, 104, 1.5) + cloud(260 - drift, -30, 1.0) + cloud(-40 + (190 - drift) * 0.4, 112, 1.8)} fill={WHITE} />
      <path d={d} fill="none" stroke={BLUE} strokeWidth={8} strokeLinejoin="round" strokeLinecap="round" />
      <path d={d} fill="none" stroke={WHITE} strokeWidth={3.4} strokeLinejoin="round" strokeLinecap="round" />
      {[0, 1].map((i) => air < 1 && air > 0.1 ? <path key={i} d={`M${-34 - i * 9} ${30 - i * 10 - jump * 0.4}q-8 12 -4 24`} fill="none" stroke={WHITE} strokeWidth={2.4} strokeLinecap="round" /> : null)}
      {rabbit ? <RabbitCharacter x={-6} y={24 - jump - 16 * sq} size={52} rot={-14 + 26 * air} sx={2 - sq} sy={sq} /> : null}
    </g>
  );
};
/** the phone of panel 05 with the game on its screen — in that panel's coordinates (the phone itself is part of the panel's art) */
export const SCREEN05 = { cx: 218, cy: 161, w: 120, h: 226 };
export const Smartphone: React.FC<{ t: number; rabbit?: boolean }> = ({ t, rabbit = true }) => (
  <g>
    <ScreenClip id="scr05" panel="05" name="screen" />
    <g clipPath="url(#scr05)"><g transform={`translate(${SCREEN05.cx} ${SCREEN05.cy})`}><Game t={t} rabbit={rabbit} /></g></g>
  </g>
);
