import "@fontsource/noto-sans-kr/900.css";
import "@fontsource/noto-sans-kr/700.css";
import React, { useEffect, useState } from "react";
import { fitText } from "@remotion/layout-utils";
import { Audio, Easing, Sequence, continueRender, delayRender, interpolate, staticFile, useCurrentFrame } from "remotion";
import { COLORS, Caption, MOTION, TEXT_BOX, TYPE, VIDEO } from "./config";

// 두 릴스가 함께 쓰는 자막, 글꼴, 음성, 안내 문구
export const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
export const ease = Easing.bezier(0.2, 0.9, 0.3, 1);
const BOX_W = TEXT_BOX.right - TEXT_BOX.left;
export const plain = (s: string) => s.replace(/\*\*/g, "");

export const CaptionLine: React.FC<{ c: Caption; color: string }> = ({ c, color }) => {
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

/** 글꼴이 준비되면 true. 준비될 때까지 렌더링을 멈춰 둔다 */
export const useKoreanFont = (sample: string, more?: () => Promise<unknown>) => {
  const [handle] = useState(() => delayRender("Loading Korean fonts"));
  const [ready, setReady] = useState(false);
  useEffect(() => {
    Promise.all([...[700, 900].map((w) => document.fonts.load(`${w} 64px "${TYPE.fontFamily}"`, sample)), more?.()])
      .then(() => document.fonts.ready)
      .catch((e) => console.error(e))
      .then(() => setReady(true));
  }, [sample, more]);
  useEffect(() => { if (ready) continueRender(handle); }, [ready, handle]); // 자막이 화면에 붙은 뒤에 렌더링을 잇는다
  return ready;
};

/** 자막 뒤를 하늘색으로 눌러 어떤 장면에서도 읽히게 한다 */
export const TextShade: React.FC<{ sky: string; height?: number }> = ({ sky, height = 800 }) => {
  const mask = "linear-gradient(180deg,#000 0,rgba(0,0,0,.92) 66%,transparent 100%)";
  return <div style={{ position: "absolute", left: 0, right: 0, top: 0, height, background: sky, maskImage: mask, WebkitMaskImage: mask }} />;
};

export const Note: React.FC<{ note: { enabled: boolean; text: string; from: number; top: number; size: number } }> = ({ note }) => {
  const f = useCurrentFrame();
  if (!note.enabled || f < note.from) return null;
  return (
    <div style={{ position: "absolute", left: 0, right: 0, top: note.top, textAlign: "center", opacity: interpolate(f, [note.from, note.from + 8], [0, 1], clamp) }}>
      <span style={{ display: "inline-block", padding: "8px 22px", borderRadius: 30, background: "rgba(26,12,58,.86)", color: "#fff", fontSize: note.size, fontWeight: 700, letterSpacing: "-0.02em" }}>{note.text}</span>
    </div>
  );
};

type Track = { enabled: boolean; file: string; volume: number };
export const Sound: React.FC<{ voice: Track & { lines: { src: [number, number]; at: number }[] }; sfx: Track; music: Track }> = ({ voice, sfx, music }) => (
  <>
    {music.enabled && <Audio src={staticFile(music.file)} volume={music.volume} />}
    {sfx.enabled && <Audio src={staticFile(sfx.file)} volume={sfx.volume} />}
    {voice.enabled && voice.lines.map((l, i) => {
      const a = Math.round(l.src[0] * VIDEO.fps), b = Math.round(l.src[1] * VIDEO.fps);
      return (
        <Sequence key={i} from={l.at} durationInFrames={b - a + 2} layout="none">
          <Audio src={staticFile(voice.file)} trimBefore={a} trimAfter={b + 2} volume={voice.volume} />
        </Sequence>
      );
    })}
  </>
);
