// Typography. Three voices:
//   <Caption>  the narration on the dark sheet — white, key words lime; lines arrive as the narrator says them
//   <Head>     the emphasis line above the picture — large; its key word sits on a dark block in lime
//   <Chip>     a label: lime on a dark rounded block
// Lime is only ever set on the dark tone; white is never set on lime.
import React from "react";
import { CX, DARK, KR, LIME, WHITE, easeExpo, easeOut, ramp, spring } from "../theme";

export type Tok = { t: string; key: boolean };
/** "abc {key} def" → tokens */
export const tokens = (text: string): Tok[] => {
  const out: Tok[] = [];
  let key = false, cur = "";
  for (const ch of text) {
    if (ch === "{" || ch === "}") { if (cur) out.push({ t: cur, key }); cur = ""; key = ch === "{"; } else cur += ch;
  }
  if (cur) out.push({ t: cur, key });
  return out;
};

/** The narration. segs = the lines of one page with the frame each one is spoken; "\n" starts a new row. */
export const Caption: React.FC<{ g: number; segs: { text: string; at: number }[]; to: number; y: number; size?: number; pitch?: number }> = ({ g, segs, to, y, size = 56, pitch = 77 }) => {
  if (g < segs[0].at || g >= to) return null;
  const rows: { t: string; key: boolean; at: number }[][] = [[]];
  for (const s of segs) for (const tk of tokens(s.text)) {
    tk.t.split("\n").forEach((part, i) => {
      if (i > 0) rows.push([]);
      if (part) rows[rows.length - 1].push({ t: part, key: tk.key, at: s.at });
    });
  }
  const live = rows.filter((r) => r.length);
  const out = 1 - ramp(g, to - 3, to);
  return (
    <>
      {live.map((r, i) => (
        <div key={i} style={{ position: "absolute", left: CX, top: y + i * pitch, transform: "translateX(-50%)", whiteSpace: "pre", fontFamily: KR, fontSize: size, lineHeight: 1.2, letterSpacing: "-0.025em", opacity: out }}>
          {r.map((sp, j) => {
            const t = ramp(g, sp.at, sp.at + 7, easeExpo);
            const text = j === 0 ? sp.t.replace(/^ +/, "") : sp.t;
            return <span key={j} style={{ display: "inline-block", whiteSpace: "pre", color: sp.key ? LIME : WHITE, fontWeight: sp.key ? 800 : 600, opacity: g < sp.at ? 0 : 0.2 + 0.8 * t, transform: `translateY(${((1 - t) * 16).toFixed(1)}px)` }}>{text}</span>;
          })}
        </div>
      ))}
    </>
  );
};

export type HeadKind = "pop" | "rise" | "settle" | "now" | "cut";
/** One emphasis line, centred on x. {…} = the key word on its dark block. `bump` scales the key block (a pulse). */
export const Head: React.FC<{ g: number; at: number; y: number; size: number; kind?: HeadKind; color?: string; x?: number; weight?: number; bump?: number; alpha?: number; keyStyle?: "block" | "lime"; out?: number; children: string }> =
  ({ g, at, y, size, kind = "rise", color = DARK, x = CX, weight = 800, bump = 1, alpha = 1, keyStyle = "block", out, children }) => {
    if (g < at) return null;
    if (out !== undefined && g >= out + 6) return null;
    let sc = 1, op = 1, ty = 0, blur = 0;
    if (kind === "pop") sc = spring(g, at, 0.26);
    if (kind === "rise") { const t = ramp(g, at, at + 11, easeExpo); ty = (1 - t) * 46; op = ramp(g, at, at + 5); }
    if (kind === "settle") { const t = ramp(g, at, at + 18, easeOut); sc = 1.22 - 0.22 * t; op = ramp(g, at, at + 6); blur = (1 - t) * 7; }
    if (kind === "now") { const t = ramp(g, at, at + 12, easeOut); sc = 1.06 - 0.06 * t; }
    if (out !== undefined) op *= 1 - ramp(g, out, out + 6);
    return (
      <div style={{ position: "absolute", left: x, top: y, transform: `translateX(-50%) translateY(${ty.toFixed(1)}px) scale(${sc.toFixed(4)})`, opacity: op * alpha, filter: blur > 0.2 ? `blur(${blur.toFixed(1)}px)` : undefined,
        display: "flex", alignItems: "center", whiteSpace: "pre", fontFamily: KR, fontWeight: weight, fontSize: size, lineHeight: 1.15, letterSpacing: "-0.035em", color }}>
        {tokens(children).map((tk, i) => !tk.key ? <span key={i}>{tk.t}</span> : keyStyle === "lime" ? <span key={i} style={{ color: LIME }}>{tk.t}</span> : (
          <span key={i} style={{ display: "inline-block", background: DARK, color: LIME, borderRadius: size * 0.24, padding: `${(size * 0.05).toFixed(0)}px ${(size * 0.24).toFixed(0)}px ${(size * 0.09).toFixed(0)}px`, margin: `0 ${(size * 0.12).toFixed(0)}px`, transform: `scale(${bump.toFixed(4)})`, boxShadow: "0 10px 30px rgba(20,20,10,0.18)" }}>{tk.t}</span>
        ))}
      </div>
    );
  };

/** A label: lime on a dark block. anchor = which point of the block sits on x. */
export const Chip: React.FC<{ g: number; at: number; x: number; y: number; size?: number; anchor?: "center" | "left" | "right"; alpha?: number; scale?: number; tone?: "lime" | "mute"; out?: number; children: React.ReactNode }> =
  ({ g, at, x, y, size = 40, anchor = "center", alpha = 1, scale = 1, tone = "lime", out, children }) => {
    if (g < at) return null;
    if (out !== undefined && g >= out + 6) return null;
    const s = spring(g, at, 0.3) * scale;
    const o = out !== undefined ? 1 - ramp(g, out, out + 6) : 1;
    const tx = anchor === "center" ? "-50%" : anchor === "right" ? "-100%" : "0";
    return (
      <div style={{ position: "absolute", left: x, top: y, transform: `translateX(${tx}) scale(${s.toFixed(4)})`, transformOrigin: anchor === "center" ? "50% 50%" : anchor === "right" ? "100% 50%" : "0 50%", opacity: alpha * o,
        background: DARK, color: tone === "lime" ? LIME : "#B9B5AE", borderRadius: size * 0.42, padding: `${(size * 0.2).toFixed(0)}px ${(size * 0.5).toFixed(0)}px ${(size * 0.26).toFixed(0)}px`, whiteSpace: "pre",
        fontFamily: KR, fontWeight: 800, fontSize: size, lineHeight: 1.1, letterSpacing: "-0.02em", boxShadow: "0 10px 26px rgba(20,20,10,0.22)" }}>{children}</div>
    );
  };

/** A row whose parts arrive one by one (each keeps its place from the start). chip = lime on a dark block. */
export const Parts: React.FC<{ g: number; y: number; size: number; color?: string; x?: number; gap?: number; out?: number; parts: { t: string; at: number; chip?: boolean; alpha?: number; bump?: number }[] }> =
  ({ g, y, size, color = DARK, x = CX, gap, out, parts }) => {
    if (g < Math.min(...parts.map((p) => p.at))) return null;
    if (out !== undefined && g >= out + 6) return null;
    const o = out !== undefined ? 1 - ramp(g, out, out + 6) : 1;
    return (
      <div style={{ position: "absolute", left: x, top: y, transform: "translateX(-50%)", display: "flex", alignItems: "center", columnGap: gap ?? size * 0.22, whiteSpace: "pre", fontFamily: KR, fontWeight: 800, fontSize: size, lineHeight: 1.15, letterSpacing: "-0.035em", color, opacity: o }}>
        {parts.map((p, i) => {
          const s = g < p.at ? 0 : spring(g, p.at, 0.28) * (p.bump ?? 1);
          const st: React.CSSProperties = { display: "inline-block", visibility: g < p.at ? "hidden" : "visible", transform: `scale(${s.toFixed(4)})`, opacity: p.alpha ?? 1 };
          return p.chip
            ? <span key={i} style={{ ...st, background: DARK, color: LIME, borderRadius: size * 0.24, padding: `${(size * 0.05).toFixed(0)}px ${(size * 0.24).toFixed(0)}px ${(size * 0.09).toFixed(0)}px`, boxShadow: "0 10px 30px rgba(20,20,10,0.18)" }}>{p.t}</span>
            : <span key={i} style={st}>{p.t}</span>;
        })}
      </div>
    );
  };
