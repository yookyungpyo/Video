import React from "react";
import { AbsoluteFill, Audio, staticFile, useCurrentFrame } from "remotion";
import { END, START, TL, TOTAL, cue, cues, fr, speaking } from "./config";
import { Captions } from "./components/Captions";
import { Flash, Grain, Pillar, Vignette } from "./effects/Screen";
import { Scene01 } from "./scenes/Scene01";
import { Scene02 } from "./scenes/Scene02";
import { Scene03 } from "./scenes/Scene03";
import { Scene04 } from "./scenes/Scene04";
import { Scene05 } from "./scenes/Scene05";
import { Scene06 } from "./scenes/Scene06";
import { Scene07 } from "./scenes/Scene07";
import { Scene08 } from "./scenes/Scene08";
import { Scene09 } from "./scenes/Scene09";
import { Scene10 } from "./scenes/Scene10";
import { BLACK, EASE, FPS, H, W, fontCss, hit, mix, ramp } from "./theme";

export type FilmProps = { voice?: boolean; bgm?: boolean; sfx?: boolean; only?: string };
const full: React.CSSProperties = { position: "absolute", left: 0, top: 0, width: W, height: H };

/** QUIET QUITTING — HIDDEN COLLAPSE.  Ten pictures, one camera that never rests until the truth is found — and then
 *  does not move at all.  Cuts, in order: portal zoom through a window · a pillar wiping past the lens · whip pan ·
 *  dissolve into warmth · match cut · pull-out · dive into the crack · pull-back · impact.
 *  Sound: three independent tracks — narration, music, effects; while the narrator speaks, music and effects make room.
 *  props: voice / bgm / sfx switch the tracks; only: "type" draws the typography alone (safe-area check). */
export const Film: React.FC<FilmProps> = ({ voice = true, bgm = true, sfx = true, only = "" }) => {
  const duck = (to: number) => (frame: number) => (voice ? 1 - (1 - to) * speaking(frame / FPS) : 1);
  const f = useCurrentFrame();
  const typeOnly = only === "type";
  const on = (n: number, pre = 0, post = 0) => f >= START(n) - pre && f < END(n) + post;
  // 2 → 3: a pillar of the office passes the lens from right to left; behind it the meeting room is already there
  const w0 = START(3) - 13, w1 = START(3) + 3, wp = ramp(f, w0, w1, EASE.inOut), pillarX = mix(W + 80, -560, wp);
  // 3 → 4: whip pan — both rooms fly past, 4 arrives from the right
  const p0 = START(4) - 7, p1 = START(4) + 5, pe = ramp(f, p0, p1, EASE.inOut), pv = f > p0 && f < p1 ? (ramp(f + 0.5, p0, p1, EASE.inOut) - ramp(f - 0.5, p0, p1, EASE.inOut)) * W : 0;
  // 4 → 5: the frozen room dissolves into the warm one
  const d5 = ramp(f, START(5) - 3, START(5) + 7, EASE.inOut);
  const flash =
    0.95 * ramp(f, START(2) - 7, START(2), EASE.in) * (f < START(2) ? 1 : 0) + 0.95 * hit(f, START(2), 9) +             // through the window: warm light
    0.16 * (hit(f, fr(cues("faces4")[1]), 3) + hit(f, fr(cues("faces4")[2]), 3)) +                                    // the cuts between the faces
    0.3 * hit(f, START(5) - 1, 12);
  const cold = 0.2 * hit(f, fr(cue("freeze6")), 4) + 0.5 * hit(f, fr(cue("hit")), 9) + 0.4 * hit(f, START(9), 10);
  const red = 0.55 * ramp(f, START(8) - 5, START(8), EASE.in) * (f < START(8) ? 1 : 0) + 0.5 * hit(f, START(8), 10) + 0.42 * hit(f, fr(cue("shock")), 12) + 0.32 * hit(f, START(10), 10) + 0.3 * hit(f, fr(cue("flare10")), 14) + 0.2 * hit(f, fr(cue("last")), 16);
  return (
    <AbsoluteFill style={{ background: typeOnly ? "#000" : BLACK, overflow: "hidden" }}>
      <style>{fontCss}</style>
      {typeOnly ? null : (
        <>
          {on(1) ? <Scene01 f={f} /> : null}
          {on(2, 0, 4) ? <Scene02 f={f} /> : null}
          {on(3, 14, 6) ? (
            <div style={{ ...full, clipPath: f < w1 ? `inset(0px 0px 0px ${Math.max(0, pillarX + 230)}px)` : undefined, transform: pe > 0 ? `translateX(${-pe * W}px)` : undefined }}>
              <Scene03 f={f} whip={pv} />
            </div>
          ) : null}
          {f >= w0 && f < w1 ? <Pillar x={pillarX} /> : null}
          {on(4, 8, 8) ? <div style={{ ...full, transform: pe < 1 ? `translateX(${(1 - pe) * W}px)` : undefined }}><Scene04 f={f} whip={pv} /></div> : null}
          {on(5, 4) ? <div style={{ ...full, opacity: d5 }}><Scene05 f={f} /></div> : null}
          {on(6) ? <Scene06 f={f} /> : null}
          {on(7) ? <Scene07 f={f} /> : null}
          {on(8) ? <Scene08 f={f} /> : null}
          {on(9) ? <Scene09 f={f} /> : null}
          {on(10) ? <Scene10 f={f} /> : null}
          <Flash a={flash} rgb="255,238,206" />
          <Flash a={cold} rgb="226,236,255" />
          <Flash a={red} rgb="255,70,40" />
          <Vignette a={0.5} />
          <Grain f={f} />
        </>
      )}
      {TL.scenes.map((s) => <Captions key={s.n} n={s.n} f={f} scrim={!typeOnly} />)}
      {typeOnly ? null : <div style={{ ...full, background: "#000", opacity: ramp(f, TOTAL - 14, TOTAL - 1) }} />}
      {voice && !typeOnly ? <Audio src={staticFile(TL.audio.voice)} volume={TL.voice.volume} /> : null}
      {bgm && !typeOnly ? <Audio src={staticFile(TL.audio.bgm)} volume={(fr_) => TL.audio.bgmVolume * duck(TL.voice.duckBgm)(fr_)} /> : null}
      {sfx && !typeOnly ? <Audio src={staticFile(TL.audio.sfx)} volume={(fr_) => TL.audio.sfxVolume * duck(TL.voice.duckSfx)(fr_)} /> : null}
    </AbsoluteFill>
  );
};
