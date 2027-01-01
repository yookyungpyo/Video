import React from "react";
import { AbsoluteFill, Audio, Img, staticFile, useCurrentFrame } from "remotion";
import C from "./chat.json";
import { loadFonts } from "./fonts";
import { clamp, mix, outCubic, outExpo, seg, smooth, step, swell } from "./motion";
import { FONT, H, W } from "./theme";

loadFonts();
/** One phone screen: I ask in the middle, GPT answers on the left, Claude on the right. */
const BG = "#0C0E0F", INK = "#F3F4F2", DIM = "rgba(243,244,242,0.78)", SOFT = "rgba(243,244,242,0.16)";
const WHO = {
  gpt: { name: "GPT", accent: "#27D095", fill: "rgba(12,28,23,0.95)", line: "rgba(39,208,149,0.55)" },
  claude: { name: "Claude", accent: "#F2895C", fill: "rgba(36,23,17,0.95)", line: "rgba(242,137,92,0.55)" },
} as const;
const X0 = 80, X1 = 930, TOP = 514, BOTTOM = 1448, VH = BOTTOM - TOP;
type Msg = (typeof C.messages)[number] & { title?: string[]; body?: string[]; chips?: string[]; text?: string; num?: string; dots?: number; stream?: number; type0?: number; rate?: number };
const MSGS = C.messages as Msg[];
const rgba = (hex: string, a: number) => `rgba(${parseInt(hex.slice(1, 3), 16)},${parseInt(hex.slice(3, 5), 16)},${parseInt(hex.slice(5, 7), 16)},${a})`;

/** text that streams in: every character is in place from the start (so nothing reflows), the first `n` are visible */
const Stream: React.FC<{ lines: string[]; from: number; n: number; accent: string }> = ({ lines, from, n, accent }) => {
  let k = from;
  return <>{lines.map((l, li) => (
    <div key={li} style={{ whiteSpace: "nowrap" }}>
      {l.split(/\[([^\]]+)\]/).map((part, pi) => <span key={pi} style={pi % 2 ? { color: accent, fontWeight: 800 } : undefined}>{[...part].map((ch, ci) => <span key={ci} style={{ opacity: k++ < n ? 1 : 0 }}>{ch}</span>)}</span>)}
    </div>))}</>;
};
const count = (lines: string[] = []) => lines.reduce((s, l) => s + [...l.replace(/[[\]]/g, "")].length, 0);

const Dots: React.FC<{ f: number; color: string }> = ({ f, color }) => (
  <div style={{ display: "flex", gap: 10, alignItems: "center", height: "100%", padding: "0 30px" }}>
    {[0, 1, 2].map((k) => <div key={k} style={{ width: 15, height: 15, borderRadius: 8, background: color, transform: `translateY(${(-8 * Math.max(0, Math.sin((f - k * 3) / 2.6))).toFixed(1)}px)`, opacity: 0.9 }} />)}
  </div>
);

const Bubble: React.FC<{ m: Msg; f: number; top: number; hh: number }> = ({ m, f, top, hh }) => {
  if (m.kind === "ask") {
    const k = step(f, m.show, 3, 0.7);
    return <div style={{ position: "absolute", left: X0, width: X1 - X0, top, height: hh, display: "flex", justifyContent: "center" }}>
      <div style={{ height: 74, lineHeight: "74px", padding: "0 36px", borderRadius: 37, background: "rgba(243,244,242,0.16)", color: INK, fontSize: 36, fontWeight: 700, whiteSpace: "nowrap", transform: `scale(${k})`, transformOrigin: "50% 100%", opacity: Math.min(1, k * 2) }}>{m.text}</div>
    </div>;
  }
  if (m.kind === "final") {
    const a = outExpo(seg(f, m.show + 2, m.show + 20)), b = outExpo(seg(f, m.show + 8, m.show + 26)), line = outExpo(seg(f, m.show + 26, m.show + 50));
    return <div style={{ position: "absolute", left: X0, top: top + 40, color: INK, fontWeight: 900, letterSpacing: "-0.04em" }}>
      <div style={{ height: 150, overflow: "hidden" }}><div style={{ fontSize: 128, lineHeight: "150px", transform: `translateY(${((1 - a) * 105).toFixed(1)}%)` }}>2026년,</div></div>
      <div style={{ height: 210, overflow: "hidden" }}><div style={{ fontSize: 186, lineHeight: "210px", transform: `translateY(${((1 - b) * 105).toFixed(1)}%)` }}>잘했다.</div></div>
      <div style={{ marginTop: 14, marginLeft: 4, width: 560 * line, height: 14, borderRadius: 7, overflow: "hidden" }}><div style={{ width: 560, height: 14, background: `linear-gradient(90deg, ${WHO.gpt.accent} 0 50%, ${WHO.claude.accent} 50% 100%)` }} /></div>
    </div>;
  }
  const w = WHO[m.who as "gpt" | "claude"], left = m.who === "gpt";
  const shown = f >= m.show, k = step(f, m.kind === "answer" ? m.dots! : m.show, 3, 0.72);
  const box: React.CSSProperties = { height: hh, boxSizing: "border-box", borderRadius: 28, [left ? "borderBottomLeftRadius" : "borderBottomRightRadius"]: 8, background: w.fill, border: `2px solid ${w.line}`, overflow: "hidden", transform: `scale(${k})`, transformOrigin: left ? "0 100%" : "100% 100%", opacity: Math.min(1, k * 2) };
  let inner: React.ReactNode;
  if (m.kind === "answer") {
    const nT = count(m.title), n = shown ? ((f - m.show) / Math.max(1, m.stream!)) * (nT + count(m.body)) : 0;
    inner = !shown ? <div style={{ ...box, width: 140 }}><Dots f={f} color={w.accent} /></div> : (
      <div style={{ ...box, padding: "22px 32px 0" }}>
        <div style={{ height: 42, display: "flex", alignItems: "center", gap: 10, fontSize: 28, fontWeight: 800, color: w.accent }}>
          <div style={{ width: 20, height: 20, borderRadius: 10, background: w.accent }} />{w.name}<div style={{ flex: 1, minWidth: 30 }} /><span style={{ fontSize: 33, fontWeight: 900 }}>{m.num}</span>
        </div>
        <div style={{ fontSize: 46, lineHeight: "60px", fontWeight: 900, color: INK, letterSpacing: "-0.035em" }}><Stream lines={m.title!} from={0} n={n} accent={INK} /></div>
        <div style={{ marginTop: 8, fontSize: 36, lineHeight: "52px", fontWeight: 600, color: DIM, letterSpacing: "-0.03em" }}><Stream lines={m.body!} from={nT} n={n} accent={w.accent} /></div>
      </div>);
  } else if (m.kind === "quote") {
    const n = ((f - m.show) / Math.max(1, m.stream!)) * count(m.body);
    inner = <div style={{ ...box, padding: "20px 32px 0 26px", display: "flex", gap: 18 }}>
      <div style={{ width: 6, height: Math.max(0, hh - 40), borderRadius: 3, background: w.accent }} />
      <div style={{ fontSize: 36, lineHeight: "52px", fontWeight: 700, color: INK, letterSpacing: "-0.03em" }}><Stream lines={m.body!} from={0} n={n} accent={w.accent} /></div>
    </div>;
  } else {
    inner = <div style={{ ...box, width: 752, padding: "20px 22px 0", display: "flex", flexWrap: "wrap", gap: 10, alignContent: "flex-start" }}>
      {m.chips!.map((c, i) => { const s = step(f, m.show + 4 + i * 5, 3, 0.65); return <div key={i} style={{ height: 56, lineHeight: "52px", boxSizing: "border-box", padding: "0 20px", borderRadius: 28, border: `2px solid ${w.accent}`, color: INK, fontSize: 30, fontWeight: 700, whiteSpace: "nowrap", transform: `scale(${s})`, transformOrigin: "0 50%", visibility: s < 0.1 ? "hidden" : "visible" }}>{c}</div>; })}
    </div>;
  }
  return <div style={{ position: "absolute", left: X0, width: X1 - X0, top, height: hh, display: "flex", justifyContent: left ? "flex-start" : "flex-end", alignItems: "flex-end" }}>{inner}</div>;
};

/** the thread: every message at its place, the whole column pushed up as it grows */
const Thread: React.FC<{ f: number }> = ({ f }) => {
  let y = 0;
  const rows = MSGS.map((m) => {
    const a = m.kind === "answer" ? m.dots! : m.show;
    if (f < a) return null;
    const hh = m.kind === "answer" ? mix(C.dotsH, m.h, outCubic(seg(f, m.show, m.show + 9))) : m.h * outCubic(seg(f, a, a + 7));
    const row = { m, top: y, hh }; y += hh + C.gap * clamp((f - a) / 6); return row;
  });
  const scroll = Math.max(0, y - C.gap - VH), fade = 1 - clamp(scroll / 40);
  return (
    <div style={{ position: "absolute", left: 0, top: TOP, width: W, height: VH, overflow: "hidden", WebkitMaskImage: `linear-gradient(180deg, rgba(0,0,0,${fade.toFixed(3)}) 0, #000 60px)`, maskImage: `linear-gradient(180deg, rgba(0,0,0,${fade.toFixed(3)}) 0, #000 60px)` }}>
      {rows.map((r, i) => (r && r.top + r.hh - scroll > -10 ? <Bubble key={i} m={r.m} f={f} top={r.top - scroll} hh={r.hh} /> : null))}
    </div>
  );
};

const SEASONS = ["여름", "가을", "늦가을", "초겨울", "겨울"];
const Header: React.FC<{ f: number; seasons: boolean }> = ({ f, seasons }) => {
  const chip = (who: "gpt" | "claude") => <div style={{ height: 58, boxSizing: "border-box", padding: "0 22px", borderRadius: 29, border: `2px solid ${WHO[who].line}`, background: WHO[who].fill, display: "flex", alignItems: "center", gap: 10, fontSize: 30, fontWeight: 800, color: INK }}><div style={{ width: 20, height: 20, borderRadius: 10, background: WHO[who].accent }} />{WHO[who].name}</div>;
  let p = 0;
  for (const s of C.photos.slice(0, 5)) if (f >= s.from) p = s.season + 0.55 * clamp((f - s.from - 20) / (s.to - s.from)) - (s.season > 0 ? 0.45 * (1 - outCubic(seg(f, s.from, s.from + 24))) : 0);
  const now = Math.round(clamp(p, 0, 4) - 0.25), x0 = X0 + 40, x1 = X1 - 40, px = mix(x0, x1, clamp(p, 0, 4) / 4);
  return (
    <>
      <div style={{ position: "absolute", left: X0, top: 372, width: X1 - X0, height: 58, display: "flex", alignItems: "center", justifyContent: "space-between" }}>
        {chip("gpt")}
        <div style={{ display: "flex", alignItems: "center", gap: 12, fontSize: 31, fontWeight: 800, color: INK, letterSpacing: "-0.03em", whiteSpace: "nowrap" }}>2026년 잘한 것 5가지<span style={{ fontSize: 23, fontWeight: 800, border: `2px solid ${DIM}`, borderRadius: 8, padding: "1px 9px", color: INK, transform: "rotate(-4deg)" }}>실제 답변</span></div>
        {chip("claude")}
      </div>
      {seasons ? (
        <svg width={W} height={520} viewBox={`0 0 ${W} 520`} style={{ position: "absolute", left: 0, top: 0 }}>
          <line x1={x0} y1={494} x2={x1} y2={494} stroke={SOFT} strokeWidth={3} strokeLinecap="round" />
          <line x1={x0} y1={494} x2={px} y2={494} stroke={INK} strokeWidth={3} strokeLinecap="round" />
          {SEASONS.map((n, i) => { const x = mix(x0, x1, i / 4), on = i === now; return <g key={i}><circle cx={x} cy={494} r={4.5} fill={i <= p + 0.02 ? INK : SOFT} /><text x={x} y={474} textAnchor="middle" fontFamily={FONT} fontSize={on ? 29 : 25} fontWeight={on ? 800 : 600} fill={on ? INK : DIM}>{n}</text></g>; })}
          <circle cx={px} cy={494} r={9} fill={INK} stroke={BG} strokeWidth={3} />
        </svg>
      ) : <div style={{ position: "absolute", left: X0, top: 494, width: X1 - X0, height: 2, background: SOFT }} />}
    </>
  );
};

/** where I type: the question appears here first, then goes up into the thread */
const Composer: React.FC<{ f: number }> = ({ f }) => {
  const m = MSGS.find((q) => q.who === "me" && f >= q.type0! && f < q.show), last = [...MSGS].reverse().find((q) => q.who === "me" && f >= q.show);
  const text = m ? [...m.text!].slice(0, Math.floor((f - m.type0!) / m.rate!)).join("") : "";
  const press = last ? swell(f, last.show - 1, 3) : 0;
  return (
    <div style={{ position: "absolute", left: X0, top: 1470, width: X1 - X0, height: 96, boxSizing: "border-box", borderRadius: 48, background: "rgba(243,244,242,0.09)", border: `2px solid ${SOFT}` }}>
      <div style={{ position: "absolute", left: 36, top: 0, lineHeight: "92px", fontSize: 35, fontWeight: 600, color: text ? INK : "rgba(243,244,242,0.4)", letterSpacing: "-0.02em", whiteSpace: "nowrap" }}>
        {text || (m ? "" : "메시지 입력")}{m && f % 14 < 8 ? <span style={{ display: "inline-block", width: 3, height: 40, background: INK, verticalAlign: "-7px", marginLeft: 3 }} /> : null}
      </div>
      <div style={{ position: "absolute", right: 12, top: 10, width: 72, height: 72, borderRadius: 36, background: m && text ? INK : "rgba(243,244,242,0.28)", transform: `scale(${1 - 0.2 * press})` }}>
        <svg width={72} height={72} viewBox="0 0 72 72"><path d="M36 50V24M24.5 35L36 23.5L47.5 35" fill="none" stroke={BG} strokeWidth={6.5} strokeLinecap="round" strokeLinejoin="round" /></svg>
      </div>
    </div>
  );
};

/** the wallpaper: the year's pictures, one for each round, in one tone under a dark veil */
const Wallpaper: React.FC<{ f: number }> = ({ f }) => (
  <AbsoluteFill style={{ background: BG, overflow: "hidden" }}>
    {C.photos.map((s, i) => {
      if (f < s.from - 1 || f > s.to + 26) return null;
      const o = i === 0 ? 1 : smooth(seg(f, s.from, s.from + 26)), k = clamp((f - s.from) / (s.to - s.from + 26));
      return <Img key={i} src={staticFile(s.src)} style={{ position: "absolute", inset: 0, width: "100%", height: "100%", objectFit: "cover", opacity: o, filter: "grayscale(1) contrast(1.06)", transform: `scale(${mix(1.03, 1.13, k).toFixed(4)}) translateY(${mix(10, -14, k).toFixed(2)}px)` }} />;
    })}
    <AbsoluteFill style={{ background: `linear-gradient(180deg, ${rgba(BG, 0.5)} 0%, ${rgba(BG, 0.8)} 17%, ${rgba(BG, 0.84)} 50%, ${rgba(BG, 0.8)} 83%, ${rgba(BG, 0.5)} 100%)` }} />
  </AbsoluteFill>
);

export const Chat: React.FC<{ sound?: boolean; photos?: boolean }> = ({ sound = true, photos = true }) => {
  const f = useCurrentFrame();
  return (
    <AbsoluteFill style={{ background: BG, fontFamily: FONT }}>
      {photos ? <Wallpaper f={f} /> : null}
      {sound ? <Audio src={staticFile("sfx/chat.m4a")} /> : null}
      <Header f={f} seasons={photos} />
      <Thread f={f} />
      <Composer f={f} />
    </AbsoluteFill>
  );
};
void H;
