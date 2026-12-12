import React from "react";
import { T } from "../data";
import { HI, KR, LIME, SMOKE, TEXT, TX, easeExpo, ramp } from "../theme";

export type Variant = "lime" | "hi" | "weak" | "grey" | "dark";
const MARK: Record<Variant, { bg: string; ink: string }> = {
  lime: { bg: LIME, ink: TEXT }, hi: { bg: HI, ink: TEXT }, weak: { bg: "rgba(220,230,0,0.42)", ink: TEXT }, grey: { bg: SMOKE, ink: TEXT }, dark: { bg: TEXT, ink: "#FAF8F3" },
};

type Piece = { t: string; key: boolean; w: number; first: boolean };
/** "{어떤 유형}의 사람인가?" → rows of pieces; {…} = key words, w = the number of the spoken word a piece belongs to */
const parse = (text: string) => {
  const rows: Piece[][] = [[]];
  let key = false, w = 0, cur = "", first = true;
  const flush = () => { if (cur) { rows[rows.length - 1].push({ t: cur, key, w, first }); first = false; cur = ""; } };
  for (const ch of text) {
    if (ch === "{") { flush(); key = true; } else if (ch === "}") { flush(); key = false; } else if (ch === " ") { flush(); w++; first = true; } else if (ch === "\n") { flush(); w++; first = true; rows.push([]); } else cur += ch;
  }
  flush();
  return rows;
};

/** One spoken line. Every word comes up on the frame the narrator starts it (frames[i]); key words get a marker that
 *  sweeps in under them. shown = the words are there from the start and only the marker waits for the voice. */
export const Line: React.FC<{ text: string; frames: number[]; f: number; size: number; lh: number; weight?: number; variant?: Variant; shown?: boolean; colour?: string }> = ({ text, frames, f, size, lh, weight = 700, variant = "lime", shown, colour = TEXT }) => {
  const mk = MARK[variant];
  const at = (w: number) => frames[Math.min(w, frames.length - 1)];
  const word = (p: Piece, i: number, ink?: string) => {
    const v = shown ? 1 : ramp(f, at(p.w) - 1, at(p.w) + 5, easeExpo);
    return <span key={i} style={{ display: "inline-block", marginLeft: p.first && i > 0 ? "0.26em" : 0, opacity: v, transform: `translateY(${(1 - v) * 0.3}em)`, color: ink }}>{p.t}</span>;
  };
  return (
    <>
      {parse(text).map((row, r) => {
        const groups: { key: boolean; pieces: Piece[] }[] = [];
        for (const p of row) {
          const last = groups[groups.length - 1];
          if (p.key && last && last.key) last.pieces.push(p); else groups.push({ key: p.key, pieces: [p] });
        }
        return (
          <div key={r} style={{ height: lh, lineHeight: `${lh}px`, whiteSpace: "nowrap", fontFamily: KR, fontSize: size, fontWeight: weight, letterSpacing: "-0.02em", color: colour }}>
            {groups.map((gr, gi) => {
              const p0 = gr.pieces[0], gap = p0.first && gi > 0 ? "0.26em" : 0;
              if (!gr.key) return <span key={gi} style={{ marginLeft: gap }}>{gr.pieces.map((p, i) => word({ ...p, first: false }, i))}</span>;
              const m = ramp(f, at(p0.w) - 1, at(p0.w) + 7, easeExpo);
              return (
                <span key={gi} style={{ position: "relative", display: "inline-block", marginLeft: gap, fontWeight: 800 }}>
                  <span style={{ position: "absolute", left: "-0.13em", right: "-0.13em", top: "0.1em", bottom: "0.06em", borderRadius: "0.14em", background: mk.bg, transformOrigin: "0 50%", transform: `scaleX(${m})` }} />
                  <span style={{ position: "relative" }}>{gr.pieces.map((p, i) => word(p, i, m > 0.45 ? mk.ink : colour))}</span>
                </span>
              );
            })}
          </div>
        );
      })}
    </>
  );
};

/** A headline on a marker: the marker sweeps in, the letters rise out of it one after the other. */
export const Head: React.FC<{ text: string; f: number; at: number; x?: number; y: number; size?: number; variant?: Variant; right?: boolean; opacity?: number; markOpacity?: number }> = ({ text, f, at, x = TX, y, size = 120, variant = "lime", right, opacity = 1, markOpacity = 1 }) => {
  if (f < at - 1 || opacity <= 0.002) return null;
  const mk = MARK[variant], m = ramp(f, at - 1, at + 8, easeExpo);
  return (
    <div style={{ position: "absolute", top: y, ...(right ? { right: 1080 - x } : { left: x }), height: size * 1.14, lineHeight: `${size * 1.14}px`, fontFamily: KR, fontSize: size, fontWeight: 800, letterSpacing: "-0.03em", whiteSpace: "nowrap", opacity, padding: "0 0.14em", marginLeft: "-0.02em" }}>
      <span style={{ position: "absolute", inset: "0.06em 0 0.02em 0", borderRadius: "0.12em", background: mk.bg, transformOrigin: "0 50%", transform: `scaleX(${m})`, opacity: markOpacity }} />
      <span style={{ position: "relative", display: "inline-block", overflow: "hidden", height: "100%", color: mk.ink }}>
        {[...text].map((ch, i) => {
          const v = ramp(f, at + i * 1.3, at + i * 1.3 + 7, easeExpo);
          return <span key={i} style={{ display: "inline-block", transform: `translateY(${(1 - v) * 0.7}em)`, opacity: Math.min(1, v * 2) }}>{ch}</span>;
        })}
      </span>
    </div>
  );
};

type Style = { y: number; size: number; lh: number; weight?: number; head?: Variant; sizes?: Record<string, number>; lhs?: Record<string, number>; weights?: Record<string, number>; variants?: Record<string, Variant>; colours?: Record<string, string>; pages?: string[][]; shown?: boolean; hold?: boolean };
/** how the words of each scene are set: where, how big, which marker */
export const STYLE: Record<number, Style> = {
  1: { y: 384, size: 80, lh: 106, weight: 800, shown: true },
  2: { y: 380, size: 62, lh: 84 },
  3: { y: 526, size: 50, lh: 64 },
  4: { y: 530, size: 56, lh: 76 },
  5: { y: 380, size: 52, lh: 72, sizes: { c: 88 }, lhs: { c: 128 }, weights: { c: 800 } },
  6: { y: 530, size: 56, lh: 76, head: "hi" },
  7: { y: 530, size: 56, lh: 76, head: "lime" },
  8: { y: 530, size: 56, lh: 76, head: "lime" },
  9: { y: 530, size: 56, lh: 76, head: "weak", variants: { a: "weak" } },
  10: { y: 530, size: 56, lh: 76, head: "grey", variants: { b: "grey" } },
  11: { y: 530, size: 56, lh: 76, head: "dark", variants: { b: "dark" } },
  12: { y: 384, size: 54, lh: 74, pages: [["a", "b"], ["c", "d", "e"]], sizes: { e: 66 }, lhs: { e: 96 }, weights: { e: 800 }, variants: { e: "dark" } },
  13: { y: 380, size: 50, lh: 76, sizes: { q1: 62, q2: 62, q3: 62 }, lhs: { q1: 90, q2: 90, q3: 90 }, weights: { q1: 800, q2: 800, q3: 800 }, variants: { q1: "lime", q2: "hi", q3: "grey" }, colours: { a: "#555555" }, hold: true },
};

/** The words of scene n: the headline (the line named "name") and the narration, line by line, in time with the voice. */
export const Words: React.FC<{ n: number; g: number }> = ({ n, g }) => {
  const s = T(n), st = STYLE[n], f = g - s.from, dur = s.to - s.from;
  if (f < -1 || f > dur) return null;
  const out = st.hold ? 1 : 1 - ramp(f, dur - 3, dur);
  const lines = s.lines.filter((l) => l.cue !== "name");
  const name = s.lines.find((l) => l.cue === "name");
  const pages = st.pages ?? [lines.map((l) => l.cue)];
  return (
    <div style={{ position: "absolute", inset: 0, opacity: out }}>
      {name && st.head ? <Head text={name.text.replace(".", "")} f={f} at={s.cues.name} y={372} variant={st.head} /> : null}
      {pages.map((cues, pi) => {
        const start = s.cues[cues[0]], next = pi + 1 < pages.length ? s.cues[pages[pi + 1][0]] : Infinity;
        if (f < start - 2 && !st.shown) return null;
        const o = next === Infinity ? 1 : 1 - ramp(f, next - 6, next - 2);
        if (o <= 0) return null;
        return (
          <div key={pi} style={{ position: "absolute", left: TX, top: st.y, opacity: o, transform: `translateY(${-(1 - o) * 18}px)` }}>
            {cues.map((cue) => {
              const l = lines.find((x) => x.cue === cue)!;
              return <Line key={cue} text={l.text} frames={s.words[cue]} f={f} size={st.sizes?.[cue] ?? st.size} lh={(st.lhs?.[cue] ?? st.lh) * (l.text.includes("\n") ? 1 : 1)} weight={st.weights?.[cue] ?? st.weight} variant={st.variants?.[cue]} shown={st.shown} colour={st.colours?.[cue]} />;
            })}
          </div>
        );
      })}
    </div>
  );
};
