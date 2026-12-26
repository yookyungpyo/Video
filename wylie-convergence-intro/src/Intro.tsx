import "@fontsource/noto-sans-kr/700.css";
import "@fontsource/noto-sans-kr/900.css";
import React, { useEffect, useState } from "react";
import { AbsoluteFill, Audio, Easing, OffthreadVideo, Sequence, continueRender, delayRender, interpolate, staticFile, useCurrentFrame } from "remotion";
import { BGM, CAPTIONS, CLIPS, COLORS, ENDING, FONT, SCENE, SFX, YEARS } from "./config";
import { Ending } from "./Ending";

const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
const ease = Easing.bezier(0.16, 1, 0.3, 1);
const move = Easing.bezier(0.6, 0, 0.2, 1);

/** Korean web fonts are split into many files: load every glyph the film uses before the first frame. */
const useFonts = () => {
  const [handle] = useState(() => delayRender("Loading Korean fonts"));
  const [ready, setReady] = useState(false);
  useEffect(() => {
    const sample = [...CAPTIONS.map((c) => c.text), ...ENDING.labels, ...ENDING.copy.lines, ENDING.title.text, "20267"].join("");
    Promise.all([700, 900].map((w) => document.fonts.load(`${w} 64px "${FONT}"`, sample)))
      .then(() => { setReady(true); continueRender(handle); })
      .catch((e) => { console.error(e); continueRender(handle); });
  }, [handle]);
  return ready;
};

/** x of the light line between 2026 and 2027 */
const boundaryX = (f: number) => interpolate(f, [YEARS.boundary.from, YEARS.boundary.to], [960, -260], { ...clamp, easing: move });

/** Stand-in for a clip that has not been generated yet: the two worlds and the light line, no character. */
const World: React.FC = () => {
  const f = useCurrentFrame();
  const x = boundaryX(f);
  return (
    <AbsoluteFill style={{ background: "radial-gradient(120% 90% at 60% 30%, #FF8A6B, #E9543F 60%, #A93226)" }}>
      <div style={{ position: "absolute", inset: 0, width: Math.max(0, x), background: "linear-gradient(90deg, #04121F, #0B3A5E 85%, #16608F)" }} />
      <div style={{ position: "absolute", left: x - 90, top: 0, width: 180, height: "100%", background: "linear-gradient(90deg, transparent, rgba(255,240,215,0.75), transparent)", filter: "blur(18px)" }} />
      <div style={{ position: "absolute", left: x - 3, top: 0, width: 6, height: "100%", background: "#FFF8EA" }} />
      <div style={{ position: "absolute", left: 0, right: 0, bottom: 0, height: 250, background: "linear-gradient(180deg, rgba(0,0,0,0.05), rgba(0,0,0,0.45))" }} />
    </AbsoluteFill>
  );
};

const Years: React.FC = () => {
  const f = useCurrentFrame();
  if (f >= YEARS.out) return null;
  const x = boundaryX(f);
  const op = interpolate(f, [YEARS.out - 10, YEARS.out], [1, 0], clamp);
  const k = interpolate(f, [YEARS.boundary.from, YEARS.boundary.to], [0, 1], { ...clamp, easing: move });
  const st = (cx: number, color: string): React.CSSProperties => ({ position: "absolute", left: cx - 400, top: YEARS.y - YEARS.size * 0.7, width: 800, textAlign: "center",
    fontSize: YEARS.size, fontWeight: 900, lineHeight: 1.4, letterSpacing: "-0.03em", color, opacity: op });
  return (
    <>
      <div style={st(x - 480, COLORS.cream)}>2026</div>
      <div style={st(1440 - 480 * k, COLORS.plum)}>2027</div>
    </>
  );
};

const Captions: React.FC = () => {
  const f = useCurrentFrame();
  return (
    <>
      {CAPTIONS.map((c) => {
        if (f < c.from || f >= c.to) return null;
        const k = interpolate(f, [c.from, c.from + 14], [0, 1], { ...clamp, easing: ease });
        const o = interpolate(f, [c.to - 8, c.to], [1, 0], clamp);
        return <div key={c.text} style={{ position: "absolute", left: c.x - 900, width: 1800, top: c.y - c.size * 0.7, textAlign: "center", fontSize: c.size, fontWeight: 900,
          lineHeight: 1.4, letterSpacing: "-0.02em", color: c.color, opacity: k * o, transform: `translateY(${(1 - k) * 22}px)`, filter: `blur(${(1 - k) * 8}px)`,
          textShadow: c.glow ? `0 0 34px ${c.glow}, 0 0 10px ${c.glow}` : undefined }}>{c.text}</div>;
      })}
    </>
  );
};

const Sounds: React.FC<{ offset?: number }> = ({ offset = 0 }) => (
  <>
    {SFX.filter((s) => s.at >= offset).map((s) => (
      <Sequence key={s.file} from={s.at - offset} layout="none"><Audio src={staticFile(s.file)} volume={s.volume} /></Sequence>
    ))}
  </>
);

export const Intro: React.FC = () => {
  const ready = useFonts();
  return (
    <AbsoluteFill style={{ backgroundColor: "#000", fontFamily: FONT }}>
      <Sequence durationInFrames={SCENE * 3}>
        <World />
        {CLIPS.map((c, i) => c && (
          <Sequence key={c} from={i * SCENE} durationInFrames={SCENE}>
            <OffthreadVideo src={staticFile(`clips/${c}`)} muted style={{ width: "100%", height: "100%", objectFit: "cover" }} />
          </Sequence>
        ))}
        {ready && <><Years /><Captions /></>}
      </Sequence>
      <Sequence from={ENDING.start}>{ready && <Ending />}</Sequence>
      <Sounds />
      {BGM.enabled && <Audio src={staticFile(BGM.file)} volume={BGM.volume} />}
    </AbsoluteFill>
  );
};

/** The last ten seconds on their own, for review and for the title still. */
export const EndingOnly: React.FC = () => {
  const ready = useFonts();
  return <AbsoluteFill style={{ backgroundColor: "#000" }}>{ready && <Ending />}<Sounds offset={ENDING.start} /></AbsoluteFill>;
};
