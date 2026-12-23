import React from "react";
import { AbsoluteFill, Audio, staticFile, useCurrentFrame } from "remotion";
import { INK, W, fontCss } from "./config/designTokens";
import { CUE, SCENES, TOTAL } from "./config/timeline";
import { Captions } from "./components/KineticText";
import { BlindReveal, CircleReveal, Move, Shutters } from "./components/Transitions";
import { EASE, mix, ramp } from "./components/motion";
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

export type FilmProps = { music?: boolean; sfx?: boolean; only?: string };

/** EXPERTISE × AI — LEVERAGE OR SLOP.  Ten scenes on a 120-bpm grid; every cut is a different move:
 *  bar swallows the screen → shutters · match cut into stripes · clock opens as a mask · the next scene pushes the old
 *  one out · smash zoom into the laptop · the output floods the frame · freeze, black · blind · circle · hard cut. */
export const MainComposition: React.FC<FilmProps> = ({ music = true, sfx = true, only = "" }) => {
  const f = useCurrentFrame();
  const typeOnly = only === "type";
  const on = (n: number, pre = 0, post = 0) => f >= SCENES[n].from - pre && f < SCENES[n].to + post;
  const push = ramp(f, CUE.push4, SCENES[4].to, EASE.inOut);                         // 4 → 5: blue pushes the white scene out
  return (
    <AbsoluteFill style={{ background: typeOnly ? "#000" : INK, overflow: "hidden" }}>
      <style>{fontCss}</style>
      {typeOnly ? null : (
        <>
          {on(1) ? <Scene01 f={f} /> : null}
          {on(2) ? <Scene02 f={f} /> : null}
          {on(2) ? <Shutters p={ramp(f, 90, 98, EASE.expoOut)} /> : null}
          {on(3) ? <Scene03 f={f} /> : null}
          {on(4, 9) ? (
            <CircleReveal x={208} y={990} r={f >= SCENES[4].from ? 9999 : mix(120, 2300, ramp(f, CUE.mask3, SCENES[4].from, EASE.expoIn))}>
              <Move dx={push * W}><Scene04 f={f} /></Move>
            </CircleReveal>
          ) : null}
          {on(5, 10) ? <Move dx={f < SCENES[5].from ? -(1 - push) * W : 0}><Scene05 f={f} /></Move> : null}
          {on(6) ? <Scene06 f={f} /> : null}
          {on(7) ? <Scene07 f={f} /> : null}
          {on(8) ? <Scene08 f={f} /> : null}
          {on(9, 9) ? <BlindReveal p={ramp(f, CUE.clear8, SCENES[9].from, EASE.inOut)}><Scene09 f={f} /></BlindReveal> : null}
          {on(10, 13) ? <CircleReveal x={540} y={1050} r={f >= SCENES[10].from ? 9999 : mix(0, 2300, ramp(f, CUE.expand9, SCENES[10].from, EASE.in))}><Scene10 f={f} /></CircleReveal> : null}
        </>
      )}
      {/* scene 10, black part: the frame flips to white on the beat — the captions flip with it */}
      <div style={{ position: "absolute", left: 0, top: 0, width: W, height: 1920, mixBlendMode: f >= CUE.cut10 && f < CUE.final10 && !typeOnly ? "difference" : undefined }}>
        <Captions f={f} bars={!typeOnly} />
      </div>
      {music && !typeOnly ? <Audio src={staticFile("audio/music.m4a")} /> : null}
      {sfx && !typeOnly ? <Audio src={staticFile("audio/sfx.m4a")} /> : null}
    </AbsoluteFill>
  );
};
export const DURATION = TOTAL;
