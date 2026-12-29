import React from "react";
import { AbsoluteFill, Audio, interpolate, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import { COLORS, TYPE } from "../config";
import { clamp, ease, plain, useKoreanFont } from "../shared";
import { signFonts } from "../real/front";
import { BRAND, ENDING, INTRO, LINES, LINE_BOX, Line, MUSIC, REWIND, SFX, TITLE } from "./config";
import { Flight, Quality } from "./Flight";

const SAMPLE = [...LINES.map((l) => plain(l.text)), TITLE.year, TITLE.name, TITLE.sub, ...ENDING.lines.map(plain), "강남구청수인분당와일리SK허브블루강남파라곤Gangnam-gu Office0123456789"].join("");
const GLOW = "0 3px 34px rgba(16,18,24,.55), 0 1px 6px rgba(16,18,24,.45)"; // 밝은 벽 앞에서도 흰 글자가 읽히게

/** **강조**한 말에 로고 색 형광펜을 긋는다. 글자색은 형광펜이 지나간 데까지만 바뀐다. mark: 그어진 정도(0~1), deep: 영문 g, y의 꼬리까지 덮는다 */
const Marked: React.FC<{ text: string; mark: number; color: string; deep?: boolean }> = ({ text, mark, color, deep = /\*\*[^*]*[gjpqy][^*]*\*\*/.test(text) }) => (
  <>
    {text.split(/(\*\*[^*]+\*\*)/g).filter(Boolean).map((p, j) => p.startsWith("**") ? (
      <span key={j} style={{ position: "relative", display: "inline-block", padding: "0 0.09em", marginLeft: "-0.04em", color }}>
        <span style={{ display: "inline-block", clipPath: `inset(-1em -1em -1em ${mark > 0 ? `calc(${mark * 100}% - 0.05em)` : "-1em"})`, opacity: mark < 1 ? 1 : 0 }}>{p.slice(2, -2)}</span>
        <span style={{ position: "absolute", inset: 0, padding: "inherit", color: BRAND.on, textShadow: "none", clipPath: `inset(0 ${(1 - mark) * 100}% ${deep ? "-0.1em" : 0} 0)` }}>
          <span style={{ position: "absolute", inset: deep ? "0.12em 0 -0.05em" : "0.12em 0 0.08em", background: BRAND.logo, borderRadius: "0.1em" }} />
          <span style={{ position: "relative" }}>{p.slice(2, -2)}</span>
        </span>
      </span>
    ) : <span key={j}>{p}</span>)}
  </>
);
const rise = (f: number, from: number, d: number) => { const k = interpolate(f, [from, from + d], [0, 1], { ...clamp, easing: ease }); return { opacity: k, transform: `translateY(${(1 - k) * 46}px)` }; };
const SKY_GLOW = "0 3px 40px rgba(24,46,92,.5), 0 1px 8px rgba(24,46,92,.28)"; // 하늘 앞의 흰 글자

const Subtitle: React.FC<{ l: Line }> = ({ l }) => {
  const f = useCurrentFrame();
  if (f < l.from || f >= l.to) return null;
  const k = interpolate(f, [l.from, l.from + 16], [0, 1], { ...clamp, easing: ease }), out = interpolate(f, [l.to - 12, l.to], [1, 0], clamp);
  const mark = interpolate(f, [l.from + 9, l.from + 24], [0, 1], { ...clamp, easing: ease }), color = l.dark ? COLORS.dayText : "#fff";
  return (
    <div style={{ position: "absolute", left: LINE_BOX.left, ...(l.low ? { top: INTRO.height - LINE_BOX.bottom - LINE_BOX.size * (0.62 * 1.2 + 2 * LINE_BOX.lineHeight) } : { top: LINE_BOX.top }), whiteSpace: "nowrap", fontSize: LINE_BOX.size, lineHeight: LINE_BOX.lineHeight, fontWeight: TYPE.weight, letterSpacing: "-0.03em", color,
      textShadow: l.dark ? "none" : GLOW, opacity: k * out, transform: `translateY(${(1 - k) * 18}px)` }}>
      {l.deep && <div style={{ position: "absolute", inset: "-150px -190px -130px -260px", zIndex: -1, background: "radial-gradient(closest-side, rgba(12,14,20,.7), rgba(12,14,20,.62) 45%, rgba(12,14,20,.3) 75%, rgba(12,14,20,0))" }} />}
      {l.year && <div style={{ fontSize: LINE_BOX.size * 0.62, lineHeight: 1.2, letterSpacing: "0.01em", color: BRAND.year, margin: "0 0 4px 4px" }}>{l.year}</div>}
      {l.text.split("\n").map((ln, i) => (
        <div key={i} style={{ minHeight: "1.3em" }}>
          <Marked text={ln} mark={mark} color={color} />
        </div>
      ))}
    </div>
  );
};

const Title: React.FC = () => {
  const f = useCurrentFrame();
  if (!TITLE.enabled || f < TITLE.from || f >= TITLE.to) return null;
  return (
    <div style={{ position: "absolute", left: TITLE.left, top: TITLE.top, color: "#fff", fontWeight: TYPE.weight, whiteSpace: "nowrap", textShadow: SKY_GLOW, opacity: interpolate(f, [TITLE.to - 12, TITLE.to], [1, 0], clamp) }}>
      {TITLE.sub && <div style={{ fontSize: TITLE.subSize, fontWeight: 700, lineHeight: 1.3, letterSpacing: "-0.02em", margin: "0 0 8px 8px", ...rise(f, TITLE.from + 14, 22) }}>{TITLE.sub}</div>}
      <div style={{ display: "flex", fontSize: TITLE.yearSize, lineHeight: 1, letterSpacing: "-0.03em" }}>
        {TITLE.year.split("").map((c, i) => <span key={i} style={rise(f, TITLE.from + i * 3, 24)}>{c}</span>)}
      </div>
      <div style={{ fontSize: TITLE.nameSize, lineHeight: 1.2, letterSpacing: "-0.03em", marginTop: 4, marginLeft: 8, ...rise(f, TITLE.from + 10, 22) }}>{TITLE.name}</div>
    </div>
  );
};

const Ending: React.FC = () => {
  const f = useCurrentFrame();
  if (!ENDING.enabled || f < ENDING.at[0]) return null;
  return (
    <div style={{ position: "absolute", left: ENDING.left, top: ENDING.top, color: "#fff", fontWeight: TYPE.weight, whiteSpace: "nowrap", lineHeight: 1.37, textShadow: SKY_GLOW }}>
      {ENDING.lines.map((l, i) => <div key={i} style={{ fontSize: ENDING.sizes[i], letterSpacing: "-0.03em", marginLeft: ENDING.indent[i], ...rise(f, ENDING.at[i], 20) }}><Marked deep text={l} color="#fff" mark={interpolate(f, [ENDING.at[i] + 7, ENDING.at[i] + 22], [0, 1], { ...clamp, easing: ease })} /></div>)}
    </div>
  );
};

/** 되감는 동안 거꾸로 넘어가는 연도 */
const Years: React.FC = () => {
  const f = useCurrentFrame(), { stops, street } = REWIND, from = stops[0][0] + 2, road: [number, number][] = [[street.from, 2023], [street.from + 4, 2018], [street.from + 9, 2009], [street.to - 6, 2006]];
  if (f < from || f > street.to + 14) return null;
  const y = f < street.from ? stops.filter(([at]) => f >= at).pop()![2] : Math.round(interpolate(f, road.map((k) => k[0]), road.map((k) => k[1]), clamp)); // 사진에서는 그 사진의 연도, 거리에서는 차례로
  return <div style={{ position: "absolute", left: LINE_BOX.left, top: LINE_BOX.top - 8, display: "flex", fontSize: 168, lineHeight: 1, fontWeight: TYPE.weight, letterSpacing: "-0.02em", color: BRAND.year, textShadow: GLOW, opacity: interpolate(f, [from, from + 4, street.to, street.to + 14], [0, 1, 1, 0], clamp) }}>{String(y).split("").map((c, i) => <span key={i} style={{ width: "0.6em", textAlign: "center" }}>{c}</span>)}</div>;
};

/** 흰 자막이 떠 있는 동안 그 뒤를 살짝 눌러 뒷자리에서도 읽히게 한다 */
const Shade: React.FC<{ low: boolean }> = ({ low }) => {
  const f = useCurrentFrame();
  const on = LINES.filter((l) => !l.dark && !!l.low === low), near = (p: number, q: number) => q - p >= 0 && q - p < 24; // 바로 이어지는 자막 사이에서는 그늘을 거두지 않는다
  const k = Math.max(0, ...on.map((l) => interpolate(f, [l.from, l.from + 16, l.to - 12, l.to], [on.some((m) => near(m.to, l.from)) ? 1 : 0, 1, 1, on.some((m) => near(l.to, m.from)) ? 1 : 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp" }) * (f >= l.from - (on.some((m) => near(m.to, l.from)) ? 24 : 0) && f <= l.to + (on.some((m) => near(l.to, m.from)) ? 24 : 0) ? 1 : 0)));
  return k > 0 ? <div style={{ position: "absolute", inset: low ? "auto 0 0" : "0 0 auto", height: 470, opacity: k, background: `linear-gradient(${low ? 0 : 180}deg, rgba(16,18,24,${low ? 0.66 : 0.46}), rgba(16,18,24,${low ? 0.46 : 0.3}) 45%, rgba(16,18,24,0))` }} /> : null;
};

export const IntroFilm: React.FC<{ live?: Quality }> = ({ live }) => {
  const f = useCurrentFrame(), { width } = useVideoConfig(), ready = useKoreanFont(SAMPLE, signFonts);
  return (
    <AbsoluteFill style={{ backgroundColor: "#0b0c10", fontFamily: `"${TYPE.fontFamily}"` }}>
      {ready && <Flight live={live} />}
      <div style={{ position: "absolute", width: INTRO.width, height: INTRO.height, transform: `scale(${width / INTRO.width})`, transformOrigin: "0 0" }}>
        <Shade low={false} />
        <Shade low />
        {ready && LINES.map((l, i) => <Subtitle key={i} l={l} />)}
        {ready && <Years />}
        {ready && <Title />}
        {ready && <Ending />}
      </div>
      <AbsoluteFill style={{ background: "#0b0c10", opacity: interpolate(f, [0, 20], [1, 0], clamp) }} />
      {MUSIC.enabled && <Audio src={staticFile(MUSIC.file)} volume={MUSIC.volume} />}
      {SFX.enabled && <Audio src={staticFile(SFX.file)} volume={SFX.volume} />}
    </AbsoluteFill>
  );
};
