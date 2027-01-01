import React, { useEffect, useLayoutEffect, useRef, useState } from "react";
import { AbsoluteFill, Audio, continueRender, delayRender, staticFile, useCurrentFrame } from "remotion";
import { loadFonts } from "./fonts";
import { clamp, inCubic, outCubic, outExpo, seg, step, swell } from "./motion";
import S from "./split.json";
import { FONT, H, W } from "./theme";

loadFonts();
/** Two chat screens, side by side, exactly half the frame each: the same question goes into both, both answers stream. */
type Who = "gpt" | "claude";
type Block = { kind: string; text: string; start: number; rate: number; item: number };
const UI = {
  gpt: { x: 0, left: 80, width: 436, bg: "#212121", ink: "#ECECEC", dim: "#9B9B9B", bubble: "#303030", line: "rgba(255,255,255,0.1)", name: "ChatGPT", hint: "무엇이든 물어보세요" },
  claude: { x: 540, left: 564, width: 366, bg: "#FAF9F5", ink: "#1F1E1D", dim: "#8A887F", bubble: "#F0EEE6", line: "rgba(31,30,29,0.12)", name: "Claude", hint: "Claude에게 메시지 보내기" },
} as const;
const CORAL = "#D97757", TOP = 500, BOTTOM = 1444, VH = BOTTOM - TOP, BODY = 30, LH = 46;

/** how many characters of the answer are out at frame f, and the index of the last one */
const shown = (blocks: Block[], f: number) => { let last = -1, base = 0; for (const b of blocks) { const n = [...b.text].length, k = clamp(Math.floor((f - b.start) * b.rate), 0, n); if (k > 0) last = base + k - 1; base += n; } return last; };

const Column: React.FC<{ who: Who; f: number }> = ({ who, f }) => {
  const u = UI[who], blocks = S.cols[who] as Block[];
  const ref = useRef<HTMLDivElement>(null), bub = useRef<HTMLDivElement>(null);
  const [ok, setOk] = useState(false), [meas, setMeas] = useState<{ ys: number[]; bubble: number } | null>(null);
  const [handle] = useState(() => delayRender("measure " + who));
  useEffect(() => { loadFonts().then(() => setOk(true)); }, []);
  // where every character ends up (the text is all there from the start, only not yet visible): measured once, after the fonts
  useLayoutEffect(() => {
    if (!ok || !ref.current) return;
    const ys: number[] = [], top = ref.current.getBoundingClientRect().top; let prev = 0;
    // (a space that falls on a line break has no box of its own: it takes the place of the character before it)
    ref.current.querySelectorAll<HTMLElement>("[data-i]").forEach((e) => { const r = e.getBoundingClientRect(); if (r.height > 0) prev = r.bottom - top; ys[Number(e.dataset.i)] = prev; });
    setMeas({ ys, bubble: bub.current ? bub.current.getBoundingClientRect().bottom - top : 0 });
  }, [ok]);
  useEffect(() => { if (meas) continueRender(handle); }, [meas, handle]);
  // the screen follows the text: the last line that is out stays above the input
  const target = (g: number) => { if (!meas) return 0; const i = shown(blocks, g), y = i >= 0 ? meas.ys[i] ?? 0 : meas.bubble + (g >= S.think ? 70 : 0); return Math.max(0, y + 2.6 * LH - VH); };
  let scroll = 0; for (let k = 0; k < 10; k++) scroll += target(f - k) / 10;
  const typed = f >= S.type0 && f < S.sent ? [...S.question].slice(0, Math.floor((f - S.type0) / S.typeRate)).join("") : "";
  const sentK = step(f, S.sent, 3, 0.75), thinking = f >= S.think && f < blocks[0].start + 2;
  let base = 0;
  return (
    <div style={{ position: "absolute", left: u.x, top: 0, width: 540, height: H, background: u.bg, color: u.ink, overflow: "hidden" }}>
      {/* the app's bar */}
      <div style={{ position: "absolute", left: u.left - u.x, top: 424, width: u.width, height: 56, display: "flex", alignItems: "center", gap: 12, fontSize: 30, fontWeight: 700, letterSpacing: "-0.02em" }}>
        {who === "gpt" ? <svg width={30} height={30} viewBox="0 0 30 30"><path d="M4 10h22M4 20h14" stroke={u.ink} strokeWidth={3} strokeLinecap="round" /></svg>
          : <svg width={30} height={30} viewBox="0 0 30 30">{[0, 30, 60, 90, 120, 150].map((a) => <line key={a} x1={15} y1={3} x2={15} y2={27} stroke={CORAL} strokeWidth={3.4} strokeLinecap="round" transform={`rotate(${a} 15 15)`} />)}</svg>}
        {u.name}
        <svg width={18} height={18} viewBox="0 0 18 18" style={{ marginLeft: -4 }}><path d="M4 7l5 5 5-5" fill="none" stroke={u.dim} strokeWidth={2.6} strokeLinecap="round" strokeLinejoin="round" /></svg>
      </div>
      <div style={{ position: "absolute", left: 0, top: 490, width: 540, height: 2, background: u.line }} />
      {/* the conversation */}
      <div style={{ position: "absolute", left: u.left - u.x, top: TOP, width: u.width, height: VH, overflow: "hidden" }}>
        <div ref={ref} style={{ position: "relative", transform: `translateY(${(-scroll).toFixed(2)}px)`, paddingTop: 22, fontSize: BODY, lineHeight: `${LH}px`, fontWeight: 500, letterSpacing: "-0.025em", wordBreak: "keep-all" }}>
          <div style={{ display: "flex", justifyContent: "flex-end", marginBottom: 30 }}>
            <div ref={bub} style={{ maxWidth: u.width - 50, background: u.bubble, borderRadius: who === "gpt" ? 26 : 18, padding: "12px 20px", fontSize: 28, lineHeight: "40px", transform: `scale(${sentK})`, transformOrigin: "100% 100%", opacity: Math.min(1, sentK * 2) }}>{S.question}</div>
          </div>
          {thinking ? <div style={{ position: "absolute", left: 2, top: (meas?.bubble ?? 120) + 34 }}>
            {who === "gpt" ? <div style={{ width: 22, height: 22, borderRadius: 11, background: u.ink, transform: `scale(${0.75 + 0.25 * Math.sin(f / 2.4)})` }} />
              : <svg width={34} height={34} viewBox="0 0 30 30" style={{ transform: `rotate(${f * 7}deg) scale(${0.85 + 0.15 * Math.sin(f / 3)})` }}>{[0, 30, 60, 90, 120, 150].map((a) => <line key={a} x1={15} y1={3} x2={15} y2={27} stroke={CORAL} strokeWidth={3.4} strokeLinecap="round" transform={`rotate(${a} 15 15)`} />)}</svg>}
          </div> : null}
          {blocks.map((b, bi) => {
            const chars = [...b.text], n = clamp(Math.floor((f - b.start) * b.rate), 0, chars.length), from = base; base += chars.length;
            const style: React.CSSProperties = b.kind === "h1" ? { fontSize: 34, lineHeight: "48px", fontWeight: 800, marginBottom: 6 }
              : b.kind === "h" ? { fontSize: 32, lineHeight: "46px", fontWeight: 800, marginTop: 28, marginBottom: 8 }
              : b.kind === "li" ? { position: "relative", paddingLeft: 28, marginBottom: 4 } : { marginBottom: 12 };
            return (
              <div key={bi} style={style}>
                {b.kind === "li" ? <span style={{ position: "absolute", left: 4, opacity: f >= b.start ? 1 : 0 }}>•</span> : null}
                {chars.map((ch, ci) => <span key={ci} data-i={from + ci} style={{ opacity: ci < n ? 1 : 0 }}>{ch}</span>)}
              </div>);
          })}
          <div style={{ height: 40 }} />
        </div>
      </div>
      {/* the input */}
      <div style={{ position: "absolute", left: u.left - u.x, top: 1462, width: u.width, height: 104, boxSizing: "border-box", borderRadius: who === "gpt" ? 34 : 24, background: who === "gpt" ? u.bubble : "#FFFFFF", border: who === "gpt" ? "none" : "2px solid #E3E1D7" }}>
        <div style={{ position: "absolute", left: 22, top: 18, width: u.width - 106, fontSize: 23, lineHeight: "34px", fontWeight: 500, letterSpacing: "-0.02em", color: typed ? u.ink : u.dim, wordBreak: "keep-all" }}>
          {typed || (f < S.type0 || f >= S.sent ? u.hint : "")}{f >= S.type0 && f < S.sent && f % 14 < 8 ? <span style={{ display: "inline-block", width: 3, height: 26, background: u.ink, verticalAlign: "-5px", marginLeft: 2 }} /> : null}
        </div>
        <div style={{ position: "absolute", right: 14, bottom: 14, width: 56, height: 56, borderRadius: who === "gpt" ? 28 : 16, background: who === "gpt" ? (typed ? "#FFFFFF" : "#676767") : (typed ? CORAL : "#E8C4B5"), transform: `scale(${1 - 0.2 * swell(f, S.sent - 1, 3)})` }}>
          <svg width={56} height={56} viewBox="0 0 56 56"><path d="M28 39V18M18.5 27L28 17.5L37.5 27" fill="none" stroke={who === "gpt" ? "#212121" : "#FFFFFF"} strokeWidth={5} strokeLinecap="round" strokeLinejoin="round" /></svg>
        </div>
      </div>
    </div>
  );
};

/** the last words: an invitation */
const CLOSING: React.ReactNode[] = ["여러분도", "26년 무엇을 했는지", <>GPT, <span style={{ color: CORAL }}>Claude</span>에게</>, "물어보세요"];

export const Split: React.FC<{ sound?: boolean }> = ({ sound = true }) => {
  const f = useCurrentFrame(), t = f - S.outro;
  const dim = outCubic(seg(t, 0, 14)), line = outExpo(seg(t, 52, 78)), tag = step(f, 4, 4, 0.75) * (1 - inCubic(seg(t, -6, 2)));
  return (
    <AbsoluteFill style={{ background: "#212121", fontFamily: FONT }}>
      {sound ? <Audio src={staticFile("sfx/split.m4a")} /> : null}
      <Column who="gpt" f={f} />
      <Column who="claude" f={f} />
      <div style={{ position: "absolute", left: 0, top: 364, width: W, display: "flex", justifyContent: "center" }}>
        <div style={{ height: 46, lineHeight: "44px", padding: "0 22px", borderRadius: 23, background: "#111111", border: "2px solid rgba(255,255,255,0.5)", color: "#FFFFFF", fontSize: 24, fontWeight: 700, letterSpacing: "-0.01em", whiteSpace: "nowrap", transform: `scale(${tag})`, opacity: Math.min(1, tag * 2) }}>같은 질문 · 실제 답변</div>
      </div>
      {t >= 0 ? (
        <AbsoluteFill style={{ background: `rgba(12,12,12,${(0.93 * dim).toFixed(3)})` }}>
          <div style={{ position: "absolute", left: 80, top: 700, color: "#FFFFFF", fontSize: 100, fontWeight: 900, letterSpacing: "-0.04em", whiteSpace: "nowrap" }}>
            {CLOSING.map((l, k) => { const e = outExpo(seg(t, 10 + k * 7, 32 + k * 7)); return <div key={k} style={{ height: 126, overflow: "hidden" }}><div style={{ lineHeight: "126px", transform: `translateY(${((1 - e) * 105).toFixed(1)}%)` }}>{l}</div></div>; })}
            <div style={{ marginTop: 18, marginLeft: 4, width: 560 * line, height: 14, borderRadius: 7, overflow: "hidden" }}><div style={{ width: 560, height: 14, background: `linear-gradient(90deg, #FFFFFF 0 50%, ${CORAL} 50% 100%)` }} /></div>
          </div>
        </AbsoluteFill>
      ) : null}
    </AbsoluteFill>
  );
};
