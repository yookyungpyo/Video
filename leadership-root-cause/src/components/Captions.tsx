import React from "react";
import { interpolate } from "remotion";
import { LAST, SCENE_T, SCRIPT, sceneAt } from "../data";
import { CAPTION, GOLD, MINT, RED, SANS, WHITE, clamp, easeBack, easeOut, outline, rand } from "../theme";

// Subtitles — a layer of its own, in the message area between the gauges and the system line (never at the very
// bottom, never over the picture). Each phrase appears when it is spoken. White; negative key words red, positive
// ones mint, and key words are larger and heavier than the rest. At most three lines are on screen.

const BASE = 72, KEY = 96, LINE = 118;
const BASE_HIT = 84, KEY_HIT = 106, LINE_HIT = 126;      // scene 04: the three questions hit harder

type Seg = { t: string; tone: "neg" | "pos" | "key" | null };
type Piece = { segs: Seg[]; start: number; idx: number };
type Page = { lines: Piece[][]; start: number };

const parse = (text: string): Seg[] => text.split(/(\{[+-]?[^}]*\})/).filter(Boolean).map((s) =>
  s.startsWith("{") ? { t: s.replace(/^\{[+-]?/, "").replace(/\}$/, ""), tone: s[1] === "-" ? "neg" : s[1] === "+" ? "pos" : "key" } : { t: s, tone: null });

/** the caption pages of a scene: which phrase stands on which line, and when it appears */
export const pagesOf = (n: number): Page[] => {
  const chunks = SCRIPT.scenes[n - 1].chunks;
  const pages: Page[] = [];
  chunks.forEach((c, i) => {
    const pg = c.page ?? 0;
    const start = SCENE_T[n].chunks[i].start;
    if (!pages[pg]) pages[pg] = { lines: [], start };
    c.text.split("\n").forEach((part, k) => {
      const piece = { segs: parse(part), start, idx: i };
      if (k === 0 && c.join && pages[pg].lines.length) pages[pg].lines[pages[pg].lines.length - 1].push(piece);
      else pages[pg].lines.push([piece]);
    });
  });
  return pages;
};

export const Captions: React.FC<{ g: number }> = ({ g }) => {
  const n = sceneAt(g);
  const t = SCENE_T[n];
  const pages = pagesOf(n);
  let pi = -1;
  pages.forEach((p, i) => { if (g >= p.start) pi = i; });
  if (pi < 0) return null;
  const page = pages[pi];
  const end = pi + 1 < pages.length ? pages[pi + 1].start - 2 : n === LAST ? 1e9 : t.to - 5;
  if (g > end) return null;
  const hit = n === 4;
  const [base, key, lh] = hit ? [BASE_HIT, KEY_HIT, LINE_HIT] : [BASE, KEY, LINE];
  const out = interpolate(g, [end - 5, end], [1, 0], clamp);
  const top = CAPTION.cy - (page.lines.length * lh) / 2;
  return (
    <div style={{ position: "absolute", left: CAPTION.cx - CAPTION.maxW / 2, width: CAPTION.maxW, top, opacity: out }}>
      {page.lines.map((line, li) => (
        <div key={li} style={{ height: lh, display: "flex", justifyContent: "center", alignItems: "baseline", whiteSpace: "pre" }}>
          {line.map((p, k) => {
            if (g < p.start) return <span key={k} style={{ visibility: "hidden", fontFamily: SANS, fontWeight: 800, fontSize: base, letterSpacing: -0.03 * base }}>{p.segs.map((s) => s.t).join("")}</span>;
            const f = g - p.start;
            const a = interpolate(f, [0, 4], [0, 1], clamp);
            const s = hit ? interpolate(f, [0, 7], [1.5, 1], { ...clamp, easing: easeOut }) : interpolate(f, [0, 8], [0.84, 1], { ...clamp, easing: easeBack });
            const shake = hit ? 14 * Math.exp(-f / 4) * (rand(g + p.idx) - 0.5) * 2 : 0;
            return (
              <span key={k} style={{ display: "inline-block", opacity: a, transform: `translate(${shake}px, ${hit ? 0 : (1 - a) * 16}px) scale(${s})`, transformOrigin: "center 70%" }}>
                {p.segs.map((sg, m) => {
                  const big = sg.tone !== null;
                  const size = big ? key : base;
                  const punch = big ? interpolate(f, [2, 10], [1.22, 1], { ...clamp, easing: easeOut }) : 1;
                  return <span key={m} style={{ display: "inline-block", fontFamily: SANS, fontWeight: big ? 900 : 800, fontSize: size, lineHeight: `${lh}px`, letterSpacing: -0.03 * size, whiteSpace: "pre",
                    color: sg.tone === "neg" ? RED : sg.tone === "pos" ? MINT : sg.tone === "key" ? GOLD : WHITE, textShadow: outline(big ? 5 : 4), transform: `scale(${punch})`, transformOrigin: "center 75%" }}>{sg.t}</span>;
                })}
              </span>
            );
          })}
        </div>
      ))}
    </div>
  );
};
