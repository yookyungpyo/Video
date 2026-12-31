import React from "react";
import { AbsoluteFill, Img, staticFile } from "remotion";
import { clamp, mix, outCubic, seg, smooth } from "./motion";
import { BOX, FONT, Theme } from "./theme";
import T from "./timing.json";

/** The year in five pictures, in the order they were taken. Each stays for two or three answers, pushes in slowly and
 *  gives way to the next; the last scene goes back to the first one. `at` is where it stands on the season line. */
export const SHOTS = [
  { src: "photos/01-summer.jpg", from: 0, to: T.claude[1], season: 0, half: 0, pos: "50% 60%" },
  { src: "photos/02-autumn.jpg", from: T.claude[1], to: T.claude[3], season: 1, half: 0, pos: "50% 50%" },
  { src: "photos/03-late-autumn.jpg", from: T.claude[3], to: T.bridge[0] + 34, season: 2, half: 0, pos: "50% 50%" },
  { src: "photos/04-early-winter.jpg", from: T.bridge[0] - 1, to: T.gpt[3], season: 3, half: 1, pos: "50% 50%" },
  { src: "photos/05-winter.jpg", from: T.gpt[3], to: T.outro[0], season: 4, half: 1, pos: "50% 50%" },
  { src: "photos/01-summer.jpg", from: T.outro[0], to: T.total, season: 4, half: 1, pos: "50% 60%" },
];
const FADE = 26;
const rgba = (hex: string, a: number) => `rgba(${parseInt(hex.slice(1, 3), 16)},${parseInt(hex.slice(3, 5), 16)},${parseInt(hex.slice(5, 7), 16)},${a})`;

/** the pictures of one half of the film, in one tone, under a veil of the half's own colour (lighter in the margins,
 *  where nothing has to be read) */
export const Backdrop: React.FC<{ f: number; c: Theme; half: number }> = ({ f, c, half }) => {
  const mine = SHOTS.filter((s) => s.half === half);
  return (
    <AbsoluteFill style={{ background: c.bg, overflow: "hidden" }}>
      {mine.map((s, i) => {
        if (f < s.from - 1 || f > s.to + FADE) return null;
        const o = i === 0 ? 1 : smooth(seg(f, s.from, s.from + FADE)), k = clamp((f - s.from) / (s.to - s.from + FADE));
        return <Img key={i} src={staticFile(s.src)} style={{ position: "absolute", inset: 0, width: "100%", height: "100%", objectFit: "cover", objectPosition: s.pos, opacity: o, filter: "grayscale(1) contrast(1.06)", transform: `scale(${mix(1.03, 1.13, k).toFixed(4)}) translateY(${mix(10, -14, k).toFixed(2)}px)` }} />;
      })}
      <AbsoluteFill style={{ background: `linear-gradient(180deg, ${rgba(c.bg, 0.5)} 0%, ${rgba(c.bg, 0.82)} 17%, ${rgba(c.bg, 0.86)} 50%, ${rgba(c.bg, 0.82)} 83%, ${rgba(c.bg, 0.5)} 100%)` }} />
    </AbsoluteFill>
  );
};

/** where in the year the picture behind was taken: a line from summer to winter, and a dot that keeps moving */
const SEASONS = ["여름", "가을", "늦가을", "초겨울", "겨울"];
export const Seasons: React.FC<{ f: number; c: Theme; show: number }> = ({ f, c, show }) => {
  const x0 = 474, x1 = 894, y = 560;
  let p = 0;
  for (const s of SHOTS.slice(0, 5)) if (f >= s.from) p = s.season + 0.5 * clamp((f - s.from - FADE) / (s.to - s.from)) - (s.season > 0 ? 0.5 * (1 - outCubic(seg(f, s.from, s.from + FADE))) : 0);
  const now = Math.round(clamp(p, 0, 4) - 0.25), px = mix(x0, x1, clamp(p, 0, 4) / 4);
  return (
    <svg width={1080} height={700} viewBox="0 0 1080 700" style={{ position: "absolute", left: 0, top: 0, opacity: show }}>
      <line x1={x0} y1={y} x2={x1} y2={y} stroke={c.soft} strokeWidth={4} strokeLinecap="round" />
      <line x1={x0} y1={y} x2={px} y2={y} stroke={c.accent} strokeWidth={4} strokeLinecap="round" />
      {SEASONS.map((n, i) => { const x = mix(x0, x1, i / 4), on = i === now; return (
        <g key={i}>
          <circle cx={x} cy={y} r={5} fill={i <= p + 0.02 ? c.accent : c.soft} />
          <text x={x} y={y - 26} textAnchor="middle" fontFamily={FONT} fontSize={on ? 31 : 26} fontWeight={on ? 800 : 600} fill={on ? c.ink : c.dim}>{n}</text>
        </g>); })}
      <circle cx={px} cy={y} r={11} fill={c.accent} stroke={c.bg} strokeWidth={4} />
      <text x={x0 - 6} y={y + 44} fontFamily={FONT} fontSize={24} fontWeight={700} fill={c.dim} letterSpacing="0.12em">2026</text>
    </svg>
  );
};
void BOX;
