import React from "react";
import { AbsoluteFill, Audio, staticFile, useCurrentFrame } from "remotion";
import { Hud } from "./components/Hud";
import { Cell, Matrix } from "./components/Matrix";
import { Captions } from "./components/Type";
import { inCubic, inOut, outCubic, seg, smooth, step, swell } from "./components/motion";
import { LIT, blue, cellOf, focus, gauges, hudShow, pose } from "./config/state";
import { BASE, BLUE, H, INK, KEYS, Key, MUTE, ORANGE, QUAD, T, W, WHITE, fontCss, inner, pale, tint } from "./config/tokens";
import { SCENE_LIST } from "./scenes";

/** when each scene's drawing is on screen (scene 8 stays until the blue has passed over it, scene 9 until it has folded away) */
const WIN = [[T.scenes[0][0], 90], [90, 180], [180, 270], [270, 360], [360, 450], [450, 540], [540, 600], [600, T.s09.wave[1]], [T.s09.wave[0], T.s10.shrink[1]], [780, 900]];
const HITS: Key[] = ["tl", "br", "bl"];             // the order the story visited them
const SCAN: Key[] = ["tl", "tr", "br", "bl", "tl"];

const cellsAt = (f: number, k: number): Record<Key, Cell> => {
  const c1 = T.s01, c7 = T.s07, c10 = T.s10;
  const mute = smooth(seg(f, c10.mute[0], c10.mute[1]));
  const out = {} as Record<Key, Cell>;
  KEYS.forEach((key, i) => {
    const q = QUAD[key], lit = step(f, LIT[key], 2.6, 0.6);
    const c: Cell = { disc: 1, color: tint(pale(q.color, 0.68), q.color, lit), face: 1, label: 0, bump: swell(f, LIT[key], 3) };
    if (f < 90) {
      c.disc = step(f, c1.tokens[i], 2.6, 0.55); c.face = seg(f, c1.tokens[i] + 1, c1.tokens[i] + 10); c.bump = 0.5 * swell(f, c1.impact, 2.5) + SCAN.reduce((n, sk, j) => n + (sk === key ? 0.7 * swell(f, c1.scan[j] + 4, 3) : 0), 0);   // the field the marker rests on answers
    } else if (f < c10.shrink[0]) {
      const j = HITS.indexOf(key), big = smooth((k - 0.5) * 2);
      if (j >= 0) { c.label = step(f, c7.hits[j], 2.4); c.cross = step(f, c7.hits[j] + 2, 2.4, 0.5) * big; c.bump = (c.bump ?? 0) + swell(f, c7.hits[j], 2.5) * big; }
      if (key === "tr" && f < LIT.tr) { c.disc = 1 - smooth((k - 0.15) / 0.4); c.ask = 0.45 * smooth((k - 0.55) / 0.4) + 0.55 * step(f, c7.ask, 2.6, 0.55) * big; c.face = 0; }
    } else {
      const grey = key === "tr" ? 0 : mute;
      c.color = tint(q.color, MUTE, grey); c.line = tint(INK, "#A6A6A6", grey); c.labelColor = c.line;
      c.label = smooth(seg(f, c10.shrink[0] + 12, c10.shrink[1] + 4));
      if (key === "tr") { c.face = seg(f, c10.shrink[0] + 8, c10.shrink[1] + 4); c.rays = step(f, c10.impact, 4); c.bump = swell(f, c10.impact, 3); }
      const gone = inCubic(seg(f, c10.retract[0] + i * 1.2, c10.retract[0] + 7 + i * 1.2));
      c.disc = 1 - gone; c.label *= 1 - seg(f, c10.retract[0], c10.retract[0] + 4); c.rays = (c.rays ?? 0) * (1 - gone);
    }
    out[key] = c;
  });
  return out;
};

/** only: "type" → the captions alone, white on black (for scripts/check_safe.py) · "art" → the drawings alone */
export const Film: React.FC<{ music?: boolean; sfx?: boolean; only?: string }> = ({ music = true, sfx = true, only = "" }) => {
  const f = inner(useCurrentFrame());
  const p = pose(f), g = gauges(f), b = blue(f), fo = focus(f), c1 = T.s01, c10 = T.s10;
  const cells = cellsAt(f, p.k);
  // scene 1: the lines grow out of the middle; the last frames take them back there, so the film loops
  const back = inCubic(seg(f, c10.retract[0] + 4, c10.retract[1]));
  const cross = f < 90 ? outCubic(seg(f, c1.cross[0], c1.cross[1])) : 1 - back;
  const axes = f < 90 ? inOut(seg(f, c1.axes[0], c1.axes[1])) : 1 - back;
  const labels = (f < 90 ? 1 : 1 - seg(f, c10.retract[0], c10.retract[0] + 6)) * smooth((p.k - 0.6) / 0.4);
  // scene 1: each axis is introduced on its own — first the work, then the AI — before anyone is placed in the matrix
  const nudge: [number, number] = f < 90 ? [seg(f, c1.nudgeY[0], c1.nudgeY[1]), seg(f, c1.nudgeX[0], c1.nudgeX[1])] : [1, 1];
  // scene 1 → 2: the camera dives into the first field
  const dive = 1 + 5.5 * inCubic(seg(f, c1.zoom[0], c1.zoom[1])), [dx, dy] = cellOf(p, "tl");
  const wash = f < c1.zoom[1] ? seg(f, c1.zoom[1] - 10, c1.zoom[1]) : 1 - smooth(seg(f, c1.zoom[1], c1.zoom[1] + 6));
  const showMatrix = f < c1.zoom[1] ? 1 - seg(f, c1.zoom[1] - 9, c1.zoom[1] - 3) : f < 96 ? 0 : 1;
  const born = f >= 96 && f < 130 ? step(f, 96, 2.6, 0.6) : 1;
  // the marker: "where are you?" in scene 1, "you are here" on the navigator
  let mark: { x: number; y: number; o: number } | undefined;
  if (f < 90) {
    const n = c1.scan.filter((at) => f >= at).length;
    if (n > 0) { const a = cellOf(p, SCAN[Math.max(0, n - 1)]), z = cellOf(p, SCAN[Math.max(0, n - 2)]), t = n > 1 ? inOut(seg(f, c1.scan[n - 1], c1.scan[n - 1] + 4.5)) : 1; mark = { x: z[0] + (a[0] - z[0]) * t, y: z[1] + (a[1] - z[1]) * t - 0.012 * p.S, o: 1 }; }
  } else if (fo.o > 0) { const a = cellOf(p, fo.a), z = cellOf(p, fo.b); mark = { x: a[0] + (z[0] - a[0]) * fo.t, y: a[1] + (z[1] - a[1]) * fo.t, o: fo.o * (1 - smooth(p.k * 3)) }; }
  const jolt = f >= T.s05.glitch[0] && f < T.s05.glitch[1] ? 1 : 0;
  const scene = (i: number) => { const S = SCENE_LIST[i]; return S && f >= WIN[i][0] && f < WIN[i][1] ? <S key={i} f={f} /> : null; };
  return (
    <AbsoluteFill style={{ background: only === "type" ? "#000" : WHITE }}>
      <style>{fontCss}</style>
      {only !== "type" ? (
        <svg width={W} height={H} viewBox={`0 0 ${W} ${H}`} style={{ position: "absolute", inset: 0 }}>
          <defs>
            {/* drawings live between the two zones Instagram covers, and above the data panel */}
            <clipPath id="stage"><rect x={0} y={352} width={W} height={BASE - 352} /></clipPath>
            <clipPath id="field"><rect x={0} y={352} width={W} height={1240} /></clipPath>
            {b ? <clipPath id="wave"><circle cx={b.x} cy={b.y} r={b.r} /></clipPath> : null}
          </defs>
          {wash > 0.004 ? <rect x={0} y={0} width={W} height={H} fill={pale(ORANGE, 0.68)} opacity={wash} /> : null}
          <g clipPath="url(#stage)">{[1, 2, 3, 4, 5, 6, 7].map(scene)}</g>
          {b ? <circle cx={b.x} cy={b.y} r={b.r} fill={BLUE} /> : null}
          {b ? <g clipPath="url(#wave)"><g clipPath="url(#stage)">{scene(8)}</g></g> : null}
          {/* the blue takes the data panel with it when it folds back into its field */}
          {b && f >= c10.shrink[0] ? <g clipPath="url(#wave)"><Hud f={f} show={1} work={g.work} ai={g.ai} /></g> : <Hud f={f} show={hudShow(f)} work={g.work} ai={g.ai} jolt={jolt} />}
          {showMatrix > 0 ? (
            <g clipPath="url(#field)" opacity={showMatrix}>
              <g transform={`translate(${dx} ${dy}) scale(${f < 90 ? dive : born}) translate(${-dx} ${-dy})`} style={f < 90 ? undefined : { transformOrigin: `${p.cx}px ${p.cy}px` }}>
                <Matrix cx={p.cx} cy={p.cy} S={p.S} big={p.k} cross={cross} axes={axes} labels={labels} nudge={nudge} cells={cells} mark={mark} f={f} />
              </g>
            </g>
          ) : null}
          <g clipPath="url(#field)">{scene(0)}{scene(6)}{scene(9)}</g>
        </svg>
      ) : null}
      {only !== "art" ? <Captions frame={f} invert={only === "type"} /> : null}
      {music ? <Audio src={staticFile("audio/music.m4a")} /> : null}
      {sfx ? <Audio src={staticFile("audio/sfx.m4a")} /> : null}
    </AbsoluteFill>
  );
};
