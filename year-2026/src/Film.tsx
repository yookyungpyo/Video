import React from "react";
import { AbsoluteFill, Audio, staticFile, useCurrentFrame } from "remotion";
import { CLAUDE_ITEMS, GPT_ITEMS, Item, QUESTION } from "./data";
import { Backdrop, Seasons } from "./Backdrop";
import { loadFonts } from "./fonts";
import { Ask, Breadth, Frame, GP, Share, Speed } from "./graphics/Claude";
import { Boundary, Future, Pipeline, Quotes, Stairs } from "./graphics/Gpt";
import { clamp, inCubic, inOut, mix, outExpo, seg, step, swell } from "./motion";
import { BOX, CLAUDE, FONT, GPT, H, Theme, W } from "./theme";
import { Rise, rich } from "./Text";
import T from "./timing.json";

loadFonts();
const SVG_G: Record<string, React.FC<GP>> = { speed: Speed, ask: Ask, frame: Frame, breadth: Breadth, share: Share, stairs: Stairs, boundary: Boundary, pipeline: Pipeline };
const HTML_G: Record<string, React.FC<GP>> = { future: Future, quotes: Quotes };
const TITLE_TOP = 650, SUB = 44, SUB_LH = 64, NUM = 180;

/** one answer: its title, what was said about it, and a drawing of it */
const ItemBody: React.FC<{ item: Item; t: number; D: number; c: Theme }> = ({ item, t, D, c }) => {
  const tlh = Math.round(item.size * 1.14), out = D - 9;
  const subTop = TITLE_TOP + item.title.length * tlh + 26, zoneTop = subTop + item.sub.length * SUB_LH + 46, zh = BOX.bottom - zoneTop;
  const leave = inCubic(seg(t, D - 9, D - 1)), G = SVG_G[item.g], Gh = HTML_G[item.g];
  return (
    <>
      <div style={{ position: "absolute", left: BOX.x, top: TITLE_TOP, width: BOX.w, fontSize: item.size, fontWeight: 900, color: c.ink, letterSpacing: "-0.035em" }}>
        {item.title.map((l, i) => <Rise key={i} t={t} at={5 + i * 4} out={out + i} h={tlh}>{l}</Rise>)}
      </div>
      <div style={{ position: "absolute", left: BOX.x, top: subTop, width: BOX.w, fontSize: SUB, fontWeight: 600, color: c.dim, letterSpacing: "-0.025em" }}>
        {item.sub.map((l, i) => <Rise key={i} t={t} at={15 + i * 4} out={out + 1 + i} h={SUB_LH}>{rich(l, c.accent, 800, outExpo(seg(t, 30 + i * 6, 52 + i * 6)))}</Rise>)}
      </div>
      <div style={{ position: "absolute", left: BOX.x, top: zoneTop, width: BOX.w, height: zh, opacity: 1 - leave, transform: `translateY(${(-36 * leave).toFixed(1)}px)` }}>
        {Gh ? <Gh t={t} D={D} h={zh} c={c} /> : <svg width={BOX.w} height={zh} viewBox={`0 0 ${BOX.w} ${zh}`} style={{ overflow: "visible" }}><G t={t} D={D} h={zh} c={c} /></svg>}
      </div>
    </>
  );
};

/** five answers of one model: who is answering, which of the five, how far along */
const Section: React.FC<{ f: number; starts: number[]; items: Item[]; c: Theme; name: string; seasons?: boolean }> = ({ f, starts, items, c, name, seasons }) => {
  const a = starts[0], b = starts[starts.length - 1];
  if (f < a || f >= b) return null;
  let i = 0; while (f >= starts[i + 1]) i++;
  const t = f - starts[i], D = starts[i + 1] - starts[i];
  const come = step(f, a, 4, 0.75), go = inCubic(seg(f, b - 9, b - 1)), roll = outExpo(seg(t, 0, 16));
  return (
    <>
      <div style={{ position: "absolute", left: BOX.x, top: BOX.y, height: 58, padding: "0 26px", borderRadius: 29, background: c.accent, color: c.onAccent, fontSize: 32, fontWeight: 800, lineHeight: "58px", transformOrigin: "0 50%", transform: `scale(${come})`, opacity: 1 - go }}>{name}</div>
      <div style={{ position: "absolute", left: BOX.x + BOX.w - 302, top: BOX.y + 25, display: "flex", gap: 8, opacity: Math.min(1, come) * (1 - go) }}>
        {items.map((_, k) => <div key={k} style={{ width: 54, height: 8, borderRadius: 4, background: c.soft, overflow: "hidden" }}><div style={{ width: `${(k < i ? 1 : k === i ? seg(t, 0, D - 6) : 0) * 100}%`, height: 8, borderRadius: 4, background: c.accent }} /></div>)}
      </div>
      <div style={{ position: "absolute", left: BOX.x - 6, top: 452, height: NUM, width: 500, overflow: "hidden", fontSize: NUM, fontWeight: 900, lineHeight: `${NUM}px`, color: c.accent, letterSpacing: "-0.05em" }}>
        {i > 0 ? <div style={{ position: "absolute", left: 0, top: 0, transform: `translateY(${(-roll * 105).toFixed(2)}%)` }}>{items[i - 1].num}</div> : null}
        <div style={{ position: "absolute", left: 0, top: 0, transform: `translateY(${((1 - roll) * 105 - go * 105).toFixed(2)}%)` }}>{items[i].num}</div>
      </div>
      {seasons ? <Seasons f={f} c={c} show={Math.min(1, come) * (1 - go)} /> : null}
      <ItemBody key={i} item={items[i]} t={t} D={D} c={c} />
    </>
  );
};

/** the question, in the box it was typed into */
const Prompt: React.FC<{ t: number; c: Theme; top: number; typed: number; press: number; sent: boolean; show: number; hide: number }> = ({ t, c, top, typed, press, sent, show, hide }) => (
  <div style={{ position: "absolute", left: BOX.x, top, width: BOX.w, height: 128, borderRadius: 64, background: c.card, border: `3px solid ${c.soft}`, boxSizing: "border-box", transform: `scale(${show})`, opacity: Math.min(1, show * 1.5) * (1 - hide) }}>
    <div style={{ position: "absolute", left: 46, top: 0, lineHeight: "122px", fontSize: 45, fontWeight: 600, color: c.ink, letterSpacing: "-0.025em", whiteSpace: "nowrap" }}>
      {QUESTION.slice(0, typed)}{!sent && t % 16 < 9 ? <span style={{ display: "inline-block", width: 4, height: 50, background: c.accent, verticalAlign: "-8px", marginLeft: 4 }} /> : null}
    </div>
    <div style={{ position: "absolute", right: 16, top: 15, width: 92, height: 92, borderRadius: 46, background: sent ? c.accent : c.ink, transform: `scale(${1 - 0.2 * swell(t, press, 3)})` }}>
      <svg width={92} height={92} viewBox="0 0 92 92"><path d="M46 64V30M31 44L46 29L61 44" fill="none" stroke={sent ? c.onAccent : c.bg} strokeWidth={8} strokeLinecap="round" strokeLinejoin="round" /></svg>
    </div>
  </div>
);
const Dots: React.FC<{ t: number; c: Theme; top: number; on: number }> = ({ t, c, top, on }) => (
  <div style={{ position: "absolute", left: BOX.x + 6, top, display: "flex", gap: 16, opacity: on }}>
    {[0, 1, 2].map((k) => <div key={k} style={{ width: 26, height: 26, borderRadius: 13, background: c.accent, transform: `translateY(${(-12 * Math.max(0, Math.sin((t - k * 4) / 4.2))).toFixed(1)}px)` }} />)}
  </div>
);

/** a rubber stamp: these are the answers that really came back */
const Stamp: React.FC<{ t: number; at: number; c: Theme; hide: number }> = ({ t, at, c, hide }) => {
  if (t < at) return null;
  const k = outExpo(seg(t, at, at + 7)), s = mix(1.42, 1, k) * (1 + 0.04 * swell(t, at + 7, 3));
  return (
    <div style={{ position: "absolute", left: 536, top: 846, transformOrigin: "50% 50%", transform: `rotate(-7deg) scale(${s.toFixed(3)})`, opacity: Math.min(1, k * 1.6) * (1 - hide), border: `7px solid ${c.accent}`, borderRadius: 18, padding: "6px 28px", fontSize: 62, lineHeight: "86px", fontWeight: 900, color: c.accent, letterSpacing: "-0.02em", whiteSpace: "nowrap" }}>실제 답변</div>
  );
};

const Intro: React.FC<{ f: number }> = ({ f }) => {
  if (f >= T.intro[1]) return null;
  const c = CLAUDE, t = f, hide = inCubic(seg(t, 126, 134)), up = inOut(seg(t, 52, 74));
  return (
    <>
      <Prompt t={t} c={c} top={mix(860, 392, up)} typed={Math.floor(clamp((t - 5) / 1.9, 0, QUESTION.length))} press={47} sent={t >= 48} show={step(t, -7, 4, 0.75)} hide={hide} />
      <div style={{ position: "absolute", left: BOX.x, top: 600, fontSize: 88, fontWeight: 900, color: c.ink, letterSpacing: "-0.035em" }}>
        <Rise t={t} at={61} out={125} h={108}>2026년 잘한 것 5개를</Rise>
        <Rise t={t} at={66} out={126} h={108}>{rich("[Claude]에게 물었다.", c.accent, 900)}</Rise>
      </div>
      <Dots t={t} c={c} top={868} on={step(t, 80, 4) * (1 - hide)} />
      <Stamp t={t} at={86} c={c} hide={hide} />
    </>
  );
};
const Bridge: React.FC<{ f: number }> = ({ f }) => {
  if (f < T.bridge[0] || f >= T.bridge[1]) return null;
  const c = GPT, t = f - T.bridge[0], hide = inCubic(seg(t, 57, 65));
  return (
    <>
      <Prompt t={t} c={c} top={392} typed={QUESTION.length} press={18} sent={t >= 19} show={step(t, 4, 4, 0.75)} hide={hide} />
      <div style={{ position: "absolute", left: BOX.x, top: 600, fontSize: 88, fontWeight: 900, color: c.ink, letterSpacing: "-0.035em" }}>
        <Rise t={t} at={10} out={56} h={108}>똑같이</Rise>
        <Rise t={t} at={15} out={57} h={108}>{rich("[GPT]에게도 물었다.", c.accent, 900)}</Rise>
      </div>
      <Dots t={t} c={c} top={868} on={step(t, 26, 4) * (1 - hide)} />
      <Stamp t={t} at={30} c={c} hide={hide} />
    </>
  );
};

/** both lists once more, and what they add up to */
const Outro: React.FC<{ f: number }> = ({ f }) => {
  if (f < T.outro[0]) return null;
  const c = GPT, t = f - T.outro[0], warm = CLAUDE.accent;
  const groups: [string, string, Item[]][] = [["Claude의 실제 답변", warm, CLAUDE_ITEMS], ["GPT의 실제 답변", c.accent, GPT_ITEMS]];
  const line = outExpo(seg(t, 92, 116));
  let n = 0;
  return (
    <>
      <div style={{ position: "absolute", left: BOX.x, top: BOX.y, width: BOX.w }}>
        {groups.map(([name, col, items], g) => (
          <div key={g} style={{ marginBottom: 26 }}>
            <Rise t={t} at={4 + n++ * 3} h={58}><span style={{ display: "inline-block", height: 46, lineHeight: "46px", padding: "0 22px", borderRadius: 23, background: col, color: "#0C1311", fontSize: 27, fontWeight: 800, verticalAlign: "middle" }}>{name}</span></Rise>
            {items.map((it, k) => <Rise key={k} t={t} at={4 + n++ * 3} h={58}><span style={{ display: "inline-block", width: 74, color: col, fontWeight: 900, fontSize: 38 }}>{it.num}</span><span style={{ color: c.ink, fontSize: 40, fontWeight: 700, letterSpacing: "-0.03em" }}>{it.title.join(" ")}</span></Rise>)}
          </div>
        ))}
      </div>
      <div style={{ position: "absolute", left: BOX.x, top: 1136, color: c.ink, fontWeight: 900, letterSpacing: "-0.04em" }}>
        <Rise t={t} at={64} h={156} dur={20}><span style={{ fontSize: 132 }}>2026년,</span></Rise>
        <Rise t={t} at={72} h={214} dur={20}><span style={{ fontSize: 188 }}>잘했다.</span></Rise>
      </div>
      <div style={{ position: "absolute", left: BOX.x + 4, top: 1524, width: 560 * line, height: 14, borderRadius: 7, overflow: "hidden" }}>
        <div style={{ width: 560, height: 14, background: `linear-gradient(90deg, ${warm} 0 50%, ${c.accent} 50% 100%)` }} />
      </div>
    </>
  );
};

/** the ground: a field of dots that drifts, slowly — the only thing in the margins */
const Grid: React.FC<{ f: number; c: Theme }> = ({ f, c }) => (
  <AbsoluteFill style={{ backgroundImage: `radial-gradient(${c.soft} 2.6px, transparent 3.2px)`, backgroundSize: "60px 60px", backgroundPosition: `${(30 + f * 0.12).toFixed(2)}px ${(30 - f * 0.2).toFixed(2)}px`, opacity: 0.55 }} />
);

export const Film: React.FC<{ sound?: boolean; photos?: boolean }> = ({ sound = true, photos = true }) => {
  const f = useCurrentFrame();
  const wipe = 2500 * outExpo(seg(f, T.bridge[0] - 1, T.bridge[0] + 30));
  return (
    <AbsoluteFill style={{ background: CLAUDE.bg, fontFamily: FONT }}>
      {photos ? <Backdrop f={f} c={CLAUDE} half={0} /> : <Grid f={f} c={CLAUDE} />}
      {sound ? <Audio src={staticFile("sfx/mix.m4a")} /> : null}
      <Intro f={f} />
      <Section f={f} starts={T.claude} items={CLAUDE_ITEMS} c={CLAUDE} name="Claude의 실제 답변" seasons={photos} />
      {f >= T.bridge[0] - 1 ? (
        <AbsoluteFill style={{ background: GPT.bg, clipPath: f < T.bridge[0] + 30 ? `circle(${wipe.toFixed(1)}px at ${W / 2}px ${H - 350}px)` : undefined }}>
          {photos ? <Backdrop f={f} c={GPT} half={1} /> : <Grid f={f} c={GPT} />}
          <Bridge f={f} />
          <Section f={f} starts={T.gpt} items={GPT_ITEMS} c={GPT} name="GPT의 실제 답변" seasons={photos} />
          <Outro f={f} />
        </AbsoluteFill>
      ) : null}
    </AbsoluteFill>
  );
};
