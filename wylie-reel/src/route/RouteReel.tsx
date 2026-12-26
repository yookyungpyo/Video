import React from "react";
import { AbsoluteFill, Easing, interpolate, interpolateColors, useCurrentFrame } from "remotion";
import { COLORS, TEXT_BOX, TYPE } from "../config";
import { CaptionLine, Note, Sound, TextShade, clamp, plain, useKoreanFont } from "../shared";
import { CAPTIONS, MUSIC, NOTE, NUMBER, PINS, SFX, VOICE } from "./config";
import { Pins, Street, nightAt } from "./Street";

const SAMPLE = [...CAPTIONS.map((c) => plain(c.text)), ...PINS.map((p) => p.text), NOTE.text, "강남구청수인분당와일리SK허브블루강남파라곤Gangnam-gu Office0123456789"].join("");

/** 큰 건물 번호. 자리마다 숫자가 굴러 바뀐다 */
const BigNumber: React.FC = () => {
  const f = useCurrentFrame(), { keys, hide, to, top, size, roll } = NUMBER;
  if (f < keys[0][0] || f >= to || (f >= hide[0] && f < hide[1])) return null;
  const start = f >= hide[1] ? hide[1] : keys[0][0], end = f < hide[0] ? hide[0] : to; // 지금 떠 있는 구간
  let i = 0; while (i < keys.length - 1 && f >= keys[i + 1][0]) i++;
  const prev = keys[Math.max(0, i - 1)][1], now = keys[i][1];
  const pop = interpolate(f, [start, start + 9], [0.55, 1], { ...clamp, easing: Easing.bezier(0.3, 1.7, 0.5, 1) });
  const rolled = i > 0 && keys[i][0] !== start;
  const bump = !rolled ? 0 : interpolate(f, [keys[i][0], keys[i][0] + 4, keys[i][0] + 12], [0, 1, 0], clamp);
  const fade = interpolate(f, [start, start + 3], [0, 1], clamp) * interpolate(f, [end - 4, end], [1, 0], clamp);
  const cell = Math.round(size * 1.06), w = Math.round(size * 0.61);
  return (
    <div style={{ position: "absolute", left: TEXT_BOX.left, top, display: "flex", padding: `0 ${size * 0.09}px`, background: COLORS.mark, borderRadius: size * 0.1, color: COLORS.markText, fontSize: size, fontWeight: TYPE.weight, letterSpacing: 0,
      opacity: fade, transform: `scale(${pop + bump * 0.05})`, transformOrigin: "0% 50%" }}>
      {now.split("").map((d, k) => {
        const changed = rolled && prev[k] !== d;
        const t = changed ? interpolate(f, [keys[i][0] - 2, keys[i][0] - 2 + roll], [0, 1], { ...clamp, easing: Easing.bezier(0.25, 1.35, 0.45, 1) }) : 1;
        return (
          <span key={k} style={{ position: "relative", width: w, height: cell, overflow: "hidden" }}>
            {[changed ? prev[k] : "", d].map((c, j) => (
              <span key={j} style={{ position: "absolute", left: 0, right: 0, textAlign: "center", lineHeight: `${cell}px`, top: ((j === 1 ? t - 1 : t) * cell) - size * 0.02 }}>{c}</span>
            ))}
          </span>
        );
      })}
    </div>
  );
};

export const RouteReel: React.FC = () => {
  const f = useCurrentFrame(), n = nightAt(f);
  const ready = useKoreanFont(SAMPLE);
  const sky = interpolateColors(n, [0, 1], [COLORS.daySky, COLORS.nightSky]);
  const text = interpolateColors(n, [0.3, 0.45], [COLORS.dayText, COLORS.nightText]);
  return (
    <AbsoluteFill style={{ backgroundColor: sky, fontFamily: `"${TYPE.fontFamily}"` }}>
      {ready && <Street sky={sky} />}
      <TextShade sky={sky} height={860} />
      {ready && (
        <>
          <Pins />
          {CAPTIONS.map((c, i) => <CaptionLine key={i} c={c} color={text} />)}
          <BigNumber />
          <Note note={NOTE} />
        </>
      )}
      <Sound voice={VOICE} sfx={SFX} music={MUSIC} />
    </AbsoluteFill>
  );
};
