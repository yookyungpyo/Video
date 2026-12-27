import React from "react";
import { AbsoluteFill, Audio, interpolate, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import { COLORS, TYPE } from "../config";
import { clamp, ease, plain, useKoreanFont } from "../shared";
import { INTRO, LINES, LINE_BOX, Line, MUSIC, SFX, TITLE } from "./config";
import { Flight, Quality } from "./Flight";

const SAMPLE = [...LINES.map((l) => plain(l.text)), TITLE.year, TITLE.name, "강남구청수인분당와일리SK허브블루강남파라곤Gangnam-gu Office0123456789"].join("");
const GLOW = "0 3px 34px rgba(16,18,24,.55), 0 1px 6px rgba(16,18,24,.45)"; // 밝은 벽 앞에서도 흰 글자가 읽히게

const Subtitle: React.FC<{ l: Line }> = ({ l }) => {
  const f = useCurrentFrame();
  if (f < l.from || f >= l.to) return null;
  const k = interpolate(f, [l.from, l.from + 16], [0, 1], { ...clamp, easing: ease }), out = interpolate(f, [l.to - 12, l.to], [1, 0], clamp);
  const mark = interpolate(f, [l.from + 9, l.from + 24], [0, 1], { ...clamp, easing: ease }), color = l.dark ? COLORS.dayText : "#fff";
  return (
    <div style={{ position: "absolute", left: LINE_BOX.left, top: LINE_BOX.top, whiteSpace: "nowrap", fontSize: LINE_BOX.size, lineHeight: LINE_BOX.lineHeight, fontWeight: TYPE.weight, letterSpacing: "-0.03em", color,
      textShadow: l.dark ? "none" : GLOW, opacity: k * out, transform: `translateY(${(1 - k) * 18}px)` }}>
      {l.text.split("\n").map((ln, i) => (
        <div key={i}>
          {ln.split(/(\*\*[^*]+\*\*)/g).filter(Boolean).map((p, j) => p.startsWith("**") ? (
            <span key={j} style={{ position: "relative", display: "inline-block", padding: "0 0.09em", marginLeft: "-0.04em", color: mark > 0.5 ? COLORS.markText : color, textShadow: "none" }}>
              <span style={{ position: "absolute", inset: "0.12em 0 0.08em", background: COLORS.mark, borderRadius: "0.1em", transform: `scaleX(${mark})`, transformOrigin: "left" }} />
              <span style={{ position: "relative" }}>{p.slice(2, -2)}</span>
            </span>
          ) : <span key={j}>{p}</span>)}
        </div>
      ))}
    </div>
  );
};

const Title: React.FC = () => {
  const f = useCurrentFrame();
  if (!TITLE.enabled || f < TITLE.from) return null;
  const rise = (from: number, d: number) => { const k = interpolate(f, [from, from + d], [0, 1], { ...clamp, easing: ease }); return { opacity: k, transform: `translateY(${(1 - k) * 46}px)` }; };
  return (
    <div style={{ position: "absolute", left: TITLE.left, top: TITLE.top, color: "#fff", fontWeight: TYPE.weight, whiteSpace: "nowrap", textShadow: "0 3px 40px rgba(24,46,92,.5), 0 1px 8px rgba(24,46,92,.28)" }}>
      <div style={{ display: "flex", fontSize: TITLE.yearSize, lineHeight: 1, letterSpacing: "-0.03em" }}>
        {TITLE.year.split("").map((c, i) => <span key={i} style={rise(TITLE.from + i * 3, 24)}>{c}</span>)}
      </div>
      <div style={{ fontSize: TITLE.nameSize, lineHeight: 1.2, letterSpacing: "-0.03em", marginTop: 4, marginLeft: 8, ...rise(TITLE.from + 20, 22) }}>{TITLE.name}</div>
    </div>
  );
};

/** 흰 자막이 떠 있는 동안 화면 위쪽을 살짝 눌러 뒷자리에서도 읽히게 한다 */
const Shade: React.FC = () => {
  const f = useCurrentFrame();
  const k = Math.max(0, ...LINES.filter((l) => !l.dark).map((l) => interpolate(f, [l.from, l.from + 16, l.to - 12, l.to], [0, 1, 1, 0], clamp)));
  return k > 0 ? <div style={{ position: "absolute", inset: "0 0 auto", height: 420, opacity: k, background: "linear-gradient(180deg, rgba(16,18,24,.46), rgba(16,18,24,.3) 45%, rgba(16,18,24,0))" }} /> : null;
};

export const IntroFilm: React.FC<{ live?: Quality }> = ({ live }) => {
  const f = useCurrentFrame(), { width } = useVideoConfig(), ready = useKoreanFont(SAMPLE);
  return (
    <AbsoluteFill style={{ backgroundColor: "#e9eff6", fontFamily: `"${TYPE.fontFamily}"` }}>
      {ready && <Flight live={live} />}
      <div style={{ position: "absolute", width: INTRO.width, height: INTRO.height, transform: `scale(${width / INTRO.width})`, transformOrigin: "0 0" }}>
        <Shade />
        {ready && LINES.map((l, i) => <Subtitle key={i} l={l} />)}
        {ready && <Title />}
      </div>
      <AbsoluteFill style={{ background: "#e9eff6", opacity: interpolate(f, [0, 14], [1, 0], clamp) }} />
      {MUSIC.enabled && <Audio src={staticFile(MUSIC.file)} volume={MUSIC.volume} />}
      {SFX.enabled && <Audio src={staticFile(SFX.file)} volume={SFX.volume} />}
    </AbsoluteFill>
  );
};
