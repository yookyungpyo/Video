import React from "react";
import { AbsoluteFill, Audio, staticFile, useCurrentFrame } from "remotion";
import { FONT, H, W } from "../config";
import { clamp, inCubic, outExpo, seg } from "../motion";
import { CH, FilmFlow, NAVY, RED, TM } from "./FilmFlow";

/** the conclusion, said over the last picture: [first frame, size, words] */
const CLOSE: [number, number, Word[]][] = [[886, 88, ["그래서"]], [898, 128, ["리더 한 사람이"]], [914, 128, [["모든 것"], "을 바꾼다"]]];

/** "흐름을 바꾸는 한 사람" — the reel: the WebGL picture (FilmFlow), and on top of it, flat, the words.
 *  Captions keep clear of the top 350 px and the bottom 330 px; in the last chapter they stand inside the arch. */
const PAPER = "#F1EEE6";
type Word = string | [string];                                   // [word] = set in red
type Cue = { from: number; to: number; y?: number; center?: boolean; lines: { size: number; words: Word[] }[] };
export const CUES: Cue[] = [
  { from: 10, to: 72, lines: [{ size: 88, words: ["한 사람이"] }, { size: 132, words: [["방향"], "을 정하면"] }] },
  { from: 84, to: 198, lines: [{ size: 132, words: ["수천의 ", ["행동"], "이"] }, { size: 132, words: ["달라진다"] }] },
  { from: 222, to: 284, lines: [{ size: 132, words: ["사건의 ", ["흐름"], "도"] }] },
  { from: 300, to: 408, lines: [{ size: 88, words: ["그 한 사람이"] }, { size: 132, words: ["바꿔 놓는다"] }] },
  { from: 430, to: 504, lines: [{ size: 88, words: ["작은 ", ["결정"], " 하나가"] }] },
  { from: 514, to: 618, lines: [{ size: 132, words: ["끝없는"] }, { size: 132, words: [["연쇄"], "가 된다"] }] },
  { from: 636, to: 682, y: 1212, center: true, lines: [{ size: 76, words: ["그가 빠지면"] }, { size: 104, words: ["모든 것이 ", ["무너지고"]] }] },
  { from: 698, to: 800, y: 1212, center: true, lines: [{ size: 76, words: ["그가 서면"] }, { size: 104, words: ["모든 것이 ", ["버틴다"]] }] },
];
const shake = (f: number, at: number, amp: number, dur = 12): [number, number] => { const t = f - at; if (t < 0 || t > dur * 2) return [0, 0]; const e = amp * Math.exp((-3.2 * t) / dur); return [e * Math.sin(t * 2.3 + 0.6), e * Math.cos(t * 2.9)]; };
const inExpo = (t: number) => (t <= 0 ? 0 : t >= 1 ? 1 : Math.pow(2, 10 * t - 10));

const Line: React.FC<{ l: Cue["lines"][number]; t: number; leave: number }> = ({ l, t, leave }) => (
  <div style={{ height: Math.round(l.size * 1.2), overflow: "hidden" }}>
    <div style={{ fontSize: l.size, lineHeight: `${Math.round(l.size * 1.2)}px`, letterSpacing: "-0.05em", whiteSpace: "pre", color: PAPER, opacity: t < 0 ? 0 : 1 - leave, transform: `translateY(${(t < 0 ? 105 : (1 - outExpo(t / 10)) * 105 - leave * 40).toFixed(1)}%)` }}>
      {l.words.map((w, i) => (typeof w === "string" ? <span key={i}>{w}</span> : <span key={i} style={{ color: RED }}>{w[0]}</span>))}
    </div>
  </div>
);

export const LeaderFlowReel: React.FC<{ sound?: boolean; text?: boolean; cover?: boolean }> = ({ sound = true, text = true, cover = false }) => {
  const f = useCurrentFrame();
  const sh = [shake(f, TM.settle, 7), shake(f, TM.turn, 6), shake(f, TM.gate, 22), shake(f, TM.tip, 5), shake(f, TM.key, 30, 14), shake(f, TM.loads[0], 10), shake(f, TM.loads[1], 12), shake(f, TM.loads[2], 14), shake(f, TM.lock, 9)].reduce((a, b) => [a[0] + b[0], a[1] + b[1]], [0, 0]);
  const cut = (at: number, a = 8, b = 9) => (f < at ? inExpo(seg(f, at - a, at)) : 1 - outExpo(seg(f, at, at + b)));   // the blur that carries a cut
  const bx = 44 * (f >= 196 && f < 222 ? cut(CH.flow) : 0), by = 40 * ((f >= 408 && f < 432 ? cut(CH.chain) : 0) + (f >= 618 && f < 642 ? cut(CH.arch) : 0) + (f >= 800 && f < CH.end ? inExpo(seg(f, 802, CH.end)) : 0));
  const blur = bx > 0.6 || by > 0.6;
  return (
    <AbsoluteFill style={{ background: NAVY, overflow: "hidden", fontFamily: FONT, fontWeight: 900 }}>
      {sound ? <Audio src={staticFile("audio/flow.m4a")} /> : null}
      <div style={{ position: "absolute", left: 0, top: 0, width: W, height: H, transform: `translate(${sh[0].toFixed(2)}px,${sh[1].toFixed(2)}px) scale(1.03)`, filter: blur ? "url(#flowblur)" : undefined }}>
        {blur ? <svg width={0} height={0} style={{ position: "absolute" }}><filter id="flowblur" x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation={`${bx.toFixed(1)} ${by.toFixed(1)}`} /></filter></svg> : null}
        {f < CH.end || f >= CH.close ? <FilmFlow f={f} /> : null}
      </div>
      {f < 9 ? <AbsoluteFill style={{ background: NAVY, opacity: 1 - seg(f, 1, 9) }} /> : null}
      {/* a band of night behind the words at the top, only as dark as the words are present */}
      {!cover ? <div style={{ position: "absolute", left: 0, top: 210, width: W, height: 560, background: "linear-gradient(to bottom, rgba(10,15,30,0) 0%, rgba(10,15,30,0.8) 26%, rgba(10,15,30,0.8) 66%, rgba(10,15,30,0) 100%)", opacity: Math.max(seg(f, CH.close + 6, CH.close + 18), ...CUES.filter((c) => !c.center).map((c) => seg(f, c.from - 4, c.from + 6) * (1 - seg(f, c.to, c.to + 8)))) }} /> : null}
      {text && !cover ? CUES.map((c, i) => f >= c.from && f <= c.to + 7 ? (
        <div key={i} style={{ position: "absolute", left: c.center ? 0 : 80, width: c.center ? W : undefined, top: c.y ?? 372, display: "flex", flexDirection: "column", alignItems: c.center ? "center" : "flex-start", textShadow: "0 2px 24px rgba(10,15,30,0.55)" }}>
          {c.lines.map((l, k) => <Line key={k} l={l} t={f - c.from - k * 6} leave={inCubic(seg(f, c.to, c.to + 7))} />)}
        </div>) : null) : null}
      {f >= CH.end && f < CH.close ? (
        <AbsoluteFill style={{ background: NAVY }}>
          {text && !cover ? (
            <div style={{ position: "absolute", left: 80, top: 790, color: PAPER }}>
              <div style={{ fontSize: 96, lineHeight: "120px", letterSpacing: "-0.05em", opacity: clamp((f - 816) / 3), transform: `translateY(${((1 - outExpo((f - 816) / 8)) * 24).toFixed(1)}px)` }}>우리는 그를</div>
              <div style={{ fontSize: 146, lineHeight: "172px", letterSpacing: "-0.055em", whiteSpace: "nowrap", opacity: f >= 830 ? 1 : 0, transform: `translateY(${(f < 836 ? (1 - inCubic((f - 830) / 6)) * -60 : 0).toFixed(1)}px)` }}>
                <span style={{ color: RED }}>리더</span>라 부른다.
              </div>
            </div>) : null}
        </AbsoluteFill>) : null}
      {f >= CH.close && f < CH.close + 7 ? <AbsoluteFill style={{ background: NAVY, opacity: 1 - seg(f, CH.close, CH.close + 7) }} /> : null}
      {f >= CH.close && text && !cover ? (
        <div style={{ position: "absolute", left: 80, top: 372, textShadow: "0 2px 24px rgba(10,15,30,0.55)" }}>
          {CLOSE.map(([at, size, words], k) => (
            <div key={k} style={{ height: Math.round(size * 1.2), overflow: "hidden", whiteSpace: "nowrap" }}>
              <div style={{ fontSize: size, lineHeight: `${Math.round(size * 1.2)}px`, letterSpacing: "-0.05em", whiteSpace: "pre", color: PAPER, opacity: f < at ? 0 : 1, transform: `translateY(${(f < at ? 105 : (1 - outExpo((f - at) / 10)) * 105).toFixed(1)}%)` }}>
                {words.map((w, i) => (typeof w === "string" ? <span key={i}>{w}</span> : <span key={i} style={{ color: RED }}>{w[0]}</span>))}
                {k === 2 ? <span style={{ display: "inline-block", width: 27, height: 27, borderRadius: 14, background: RED, marginLeft: 8, transform: `scale(${f >= 930 ? 1 : 0})` }} /> : null}
              </div>
            </div>))}
        </div>) : null}
      {cover ? <div style={{ position: "absolute", left: 0, width: W, top: 1170, color: PAPER, letterSpacing: "-0.055em", whiteSpace: "nowrap", textAlign: "center" }}><div style={{ fontSize: 80, lineHeight: "100px" }}>흐름을 바꾸는</div><div style={{ fontSize: 136, lineHeight: "156px" }}><span style={{ color: RED }}>한 사람</span></div></div> : null}
    </AbsoluteFill>
  );
};
