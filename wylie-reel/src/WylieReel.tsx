import "@fontsource/noto-sans-kr/900.css";
import "@fontsource/noto-sans-kr/700.css";
import React, { useEffect, useState } from "react";
import { fitText } from "@remotion/layout-utils";
import { AbsoluteFill, Audio, Easing, Sequence, continueRender, delayRender, interpolate, interpolateColors, staticFile, useCurrentFrame } from "remotion";
import { Building, nightAt } from "./Building";
import { CAPTIONS, COLORS, Caption, MOTION, MUSIC, NOTE, SFX, TEXT_BOX, TYPE, VIDEO, VOICE } from "./config";

const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
const ease = Easing.bezier(0.2, 0.9, 0.3, 1);
const BOX_W = TEXT_BOX.right - TEXT_BOX.left;
const plain = (s: string) => s.replace(/\*\*/g, "");

const CaptionLine: React.FC<{ c: Caption; color: string }> = ({ c, color }) => {
  const f = useCurrentFrame();
  if (f < c.from || (c.to !== undefined && f >= c.to)) return null;
  const k = c.noFadeIn ? 1 : interpolate(f, [c.from, c.from + MOTION.textIn], [0, 1], { ...clamp, easing: ease });
  const out = c.to === undefined ? 1 : interpolate(f, [c.to - MOTION.textOut, c.to], [1, 0], clamp);
  const mark = c.noFadeIn ? 1 : interpolate(f, [c.from + 3, c.from + 12], [0, 1], { ...clamp, easing: ease });
  const size = Math.min(c.size ?? TYPE.size, ...plain(c.text).split("\n").map((l) =>
    Math.floor(fitText({ text: l, withinWidth: BOX_W - 40, fontFamily: TYPE.fontFamily, fontWeight: String(TYPE.weight) }).fontSize)));
  return (
    <div style={{ position: "absolute", left: TEXT_BOX.left + (c.indent ?? 0), width: BOX_W, whiteSpace: "nowrap", top: TEXT_BOX.top + (c.line ?? 0) * TYPE.size * TYPE.lineHeight,
      fontSize: size, fontWeight: c.size ? 700 : TYPE.weight, lineHeight: TYPE.lineHeight, letterSpacing: "-0.03em", color,
      opacity: k * out, transform: `translateY(${(1 - k) * MOTION.rise}px)` }}>
      {c.text.split("\n").map((ln, li) => (
        <div key={li}>
          {ln.split(/(\*\*[^*]+\*\*)/g).filter(Boolean).map((p, i) => p.startsWith("**") ? (
            <span key={i} style={{ position: "relative", display: "inline-block", padding: "0 0.07em", margin: "0 0 0 -0.07em", color: mark > 0.5 ? COLORS.markText : color }}>
              <span style={{ position: "absolute", inset: "0.1em 0 0.06em", background: COLORS.mark, borderRadius: "0.1em", transform: `scaleX(${mark})`, transformOrigin: "left" }} />
              <span style={{ position: "relative" }}>{p.slice(2, -2)}</span>
            </span>
          ) : <span key={i}>{p}</span>)}
        </div>
      ))}
    </div>
  );
};

export const WylieReel: React.FC = () => {
  const f = useCurrentFrame();
  const [handle] = useState(() => delayRender("Loading Korean fonts"));
  const [ready, setReady] = useState(false);
  useEffect(() => {
    const sample = CAPTIONS.map((c) => plain(c.text)).join("") + NOTE.text;
    Promise.all([700, 900].map((w) => document.fonts.load(`${w} 64px "${TYPE.fontFamily}"`, sample)))
      .then(() => document.fonts.ready)
      .then(() => { setReady(true); continueRender(handle); })
      .catch((e) => { console.error(e); continueRender(handle); });
  }, [handle]);

  const n = nightAt(f);
  const sky = interpolateColors(n, [0, 1], [COLORS.daySky, COLORS.nightSky]);
  const text = interpolateColors(n, [0.3, 0.45], [COLORS.dayText, COLORS.nightText]);
  return (
    <AbsoluteFill style={{ backgroundColor: sky, fontFamily: `"${TYPE.fontFamily}"` }}>
      <Building />
      {/* 자막 뒤를 하늘색으로 눌러 어떤 장면에서도 읽히게 한다 */}
      <div style={{ position: "absolute", left: 0, right: 0, top: 0, height: 800, background: sky, maskImage: "linear-gradient(180deg,#000 0,rgba(0,0,0,.92) 66%,transparent 100%)", WebkitMaskImage: "linear-gradient(180deg,#000 0,rgba(0,0,0,.92) 66%,transparent 100%)" }} />
      {ready && CAPTIONS.map((c, i) => <CaptionLine key={i} c={c} color={text} />)}
      {ready && NOTE.enabled && f >= NOTE.from && (
        <div style={{ position: "absolute", left: 0, right: 0, top: NOTE.top, textAlign: "center", opacity: interpolate(f, [NOTE.from, NOTE.from + 8], [0, 1], clamp) }}>
          <span style={{ display: "inline-block", padding: "8px 22px", borderRadius: 30, background: "rgba(26,12,58,.86)", color: "#fff", fontSize: NOTE.size, fontWeight: 700, letterSpacing: "-0.02em" }}>{NOTE.text}</span>
        </div>
      )}
      {MUSIC.enabled && <Audio src={staticFile(MUSIC.file)} volume={MUSIC.volume} />}
      {SFX.enabled && <Audio src={staticFile(SFX.file)} volume={SFX.volume} />}
      {VOICE.enabled && VOICE.lines.map((l, i) => {
        const a = Math.round(l.src[0] * VIDEO.fps), b = Math.round(l.src[1] * VIDEO.fps);
        return (
          <Sequence key={i} from={l.at} durationInFrames={b - a + 2} layout="none">
            <Audio src={staticFile(VOICE.file)} trimBefore={a} trimAfter={b + 2} volume={VOICE.volume} />
          </Sequence>
        );
      })}
    </AbsoluteFill>
  );
};
