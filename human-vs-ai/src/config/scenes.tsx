// ── Scene table ────────────────────────────────────────────────────────────────────────────────────────────────
// One entry per scene: where the picture sits, the camera, light and marks inside the picture, and the typography.
// Times come from src/data/timing.json (generated from the narration):  c("name") = the frame of that cue — a line's
// cue is the frame the narrator starts it. The wording comes from its `lines` (line(n, i)); it is not retyped here.
//   box     the band of the screen the picture lives in (full width); above and below it the backdrop of the picture continues
//   src     another file than the scene's picture (a plate without the spark marks, from scripts/make_layers.py)
//   cam     camera inside the picture (zoom, centre x, centre y in 0–1 of the picture)
//   pulse   scale of the whole picture (1 = none) — a bounce, a heartbeat
//   under   inside the picture: the spark marks (Sprite) and light (Glow). p.P(x, y) = a point of the picture
//   front   typography, screen coordinates (safe area: y 356–1590, x 64–930; centred on x 497)
import React from "react";
import { Box, Glow, P, Placement, Pose, Sprite, track } from "../components/Stage";
import { Key, KeyKind, Tx } from "../components/Type";
import { LAYERS, SCENE_T, cue, keyOf, line } from "../data";
import { CX, LIME, SUB, TEXT, easeExpo, easeInOut, easeOut, hit, linear, ramp, spring, wobble } from "../theme";

export type SceneCfg = {
  box: Box;
  src?: string;
  cam: (g: number) => Pose;
  pulse?: (g: number) => number;
  under?: (g: number, p: Placement) => React.ReactNode;
  front: (g: number) => React.ReactNode;
};

const S = SCENE_T;
const C = (n: number) => (name: string) => cue(n, name);
const [c1, c2, c3, c4, c5, c6, c7, c8, c9] = [1, 2, 3, 4, 5, 6, 7, 8, 9].map(C);
const BOX: Box = { y: 560, h: 600 };        // the same band in every scene; the sheet with the words begins at y 1130
const at = (p: Placement, x: number, y: number) => ({ x: p.P(x, y)[0], y: p.P(x, y)[1] });
/** the glow of the AI's eyes, breathing slowly */
const Eyes: React.FC<{ g: number; p: Placement; x: number; y: number; level?: number }> = ({ g, p, x, y, level = 1 }) => <Glow {...at(p, x, y)} r={p.wi * 0.085} squash={0.7} color={LIME} alpha={level * (0.3 + 0.18 * Math.sin(g * 0.16))} />;
/** the sentence of a key-word scene: the lead-in above the picture, the key word (lime on dark) with the rest below it */
const Sentence: React.FC<{ n: number; g: number; kind: KeyKind; size: number; beats?: number[]; y?: number }> = ({ n, g, kind, size, beats, y = 1216 }) => {
  const k = keyOf(line(n, 1)), key = cue(n, "key");
  return (
    <>
      <Tx g={g} at={cue(n, "l1")} kind="rise" x={CX} y={408} size={70} color={g >= key + 3 ? SUB : TEXT}>{line(n, 0)}</Tx>
      <Key g={g} at={key} kind={kind} x={CX} y={y} size={size} after={k.after} afterSize={78} beats={beats}>{k.key}</Key>
    </>
  );
};
// scene 5: the heart beats twice, again and again, from the moment the narrator says "설렘" (the sound uses the same times)
const BEATS = [0, 24, 48].flatMap((k) => [c5("key") + k, c5("key") + k + 5]).filter((f) => f < S[5].to - 6);
const beat = (g: number) => BEATS.reduce((a, b) => a + (g >= b ? Math.exp(-(g - b) / 3.2) : 0), 0);

export const CFG: Record<number, SceneCfg> = {
  // 01 — the question: human and AI face to face. A fast push in; the sparks of the question pop one by one.
  1: {
    box: BOX,
    src: LAYERS["1"].plate,
    cam: (g) => track(g, [[0, P(1.0, 0.5, 0.5)], [9, P(1.1, 0.52, 0.5), easeExpo], [S[1].to, P(1.16, 0.53, 0.5), linear]]),
    under: (g, p) => (
      <>
        {LAYERS["1"].marks.map((m, i) => <Sprite key={i} p={p} cut={m} origin={[0.2, 0.95]} scale={spring(g, 3 + i * 3, 0.4) * (1 + 0.2 * wobble(g, c1("l2") + i * 2))} />)}
        <Eyes g={g} p={p} x={0.72} y={0.61} />
      </>
    ),
    front: (g) => (
      <>
        <Tx g={g} at={c1("l1")} kind="pop" x={CX} y={1190} size={150} weight={800}>{line(1, 0)}</Tx>
        <Tx g={g} at={c1("l2")} kind="rise" x={CX} y={1380} size={96}>{line(1, 1)}</Tx>
      </>
    ),
  },
  // 02 — 간절함: a slow move in on the thought of the trophy, which begins to shine
  2: {
    box: BOX,
    cam: (g) => track(g, [[S[2].from, P(1.0, 0.5, 0.5)], [S[2].to, P(1.24, 0.6, 0.42), easeInOut]]),
    under: (g, p) => <Glow {...at(p, 0.7, 0.2)} r={p.wi * 0.17} color="#FFFBB8" alpha={0.15 + 0.4 * ramp(g, S[2].from, c2("key")) + 0.35 * hit(g, c2("key"), 22)} />,
    front: (g) => <Sentence n={2} g={g} kind="grow" size={170} />,
  },
  // 03 — 욕구: both fists — the picture bounces as it arrives and again on the word; the sparks jump
  3: {
    box: BOX,
    src: LAYERS["3"].plate,
    cam: (g) => track(g, [[S[3].from, P(1.06, 0.48, 0.5)], [S[3].to, P(1.12, 0.52, 0.5), linear]]),
    pulse: (g) => 1 + 0.05 * wobble(g, S[3].from) + 0.045 * wobble(g, c3("key")),
    under: (g, p) => (
      <>
        {LAYERS["3"].marks.map((m, i) => <Sprite key={i} p={p} cut={m} origin={[0.15, 0.9]} scale={g < c3("key") ? spring(g, S[3].from + 3 + i * 2, 0.4) : spring(g, c3("key") + i * 2, 0.45) * 1.12} />)}
        <Eyes g={g} p={p} x={0.72} y={0.66} level={0.7} />
      </>
    ),
    front: (g) => <Sentence n={3} g={g} kind="bounce" size={184} />,
  },
  // 04 — 하고 싶은 마음: a soft pan from the worker to the lamp; the lamp breathes, the screen lights the face
  4: {
    box: BOX,
    cam: (g) => track(g, [[S[4].from, P(1.16, 0.4, 0.5)], [S[4].to, P(1.16, 0.6, 0.5), easeInOut]]),
    under: (g, p) => (
      <>
        <Glow {...at(p, 0.73, 0.36)} r={p.wi * 0.2} color="#FBFFC8" alpha={0.4 + 0.12 * Math.sin(g * 0.2) + 0.25 * hit(g, c4("key"), 16)} />
        <Glow {...at(p, 0.47, 0.6)} r={p.wi * 0.16} color={LIME} blend="soft-light" alpha={0.35 + 0.2 * Math.sin(g * 0.9) * Math.sin(g * 0.31)} />
      </>
    ),
    front: (g) => <Sentence n={4} g={g} kind="wipe" size={118} />,
  },
  // 05 — 설렘: the heart glows and beats; the sparks beat with it
  5: {
    box: BOX,
    src: LAYERS["5"].plate,
    cam: (g) => track(g, [[S[5].from, P(1.0, 0.5, 0.5)], [S[5].to, P(1.1, 0.55, 0.52), linear]]),
    pulse: (g) => 1 + 0.014 * beat(g),
    under: (g, p) => (
      <>
        <Glow {...at(p, 0.58, 0.76)} r={p.wi * (0.2 + 0.04 * beat(g))} color={LIME} alpha={0.28 + 0.1 * Math.sin(g * 0.25) + 0.45 * Math.min(1, beat(g))} />
        {LAYERS["5"].marks.map((m, i) => <Sprite key={i} p={p} cut={m} origin={[0.1, 0.9]} scale={spring(g, S[5].from + 4 + i * 2, 0.4) * (0.9 + 0.3 * Math.min(1, beat(g)))} />)}
      </>
    ),
    front: (g) => <Sentence n={5} g={g} kind="beat" size={184} beats={BEATS} />,
  },
  // 06 — 열망: a tilt up along the slope to the flag; the light behind the summit grows
  6: {
    box: BOX,
    cam: (g) => track(g, [[S[6].from, P(1.25, 0.46, 0.64)], [S[6].to, P(1.25, 0.56, 0.38), easeInOut]]),
    under: (g, p) => <Glow {...at(p, 0.76, 0.34)} r={p.wi * 0.24} color="#FFF4A8" alpha={0.15 + 0.45 * ramp(g, S[6].from, S[6].to) + 0.25 * hit(g, c6("key"), 20)} />,
    front: (g) => <Sentence n={6} g={g} kind="rise" size={184} />,
  },
  // 07 — 꿈: the camera pulls out, the space opens; light fills the sky
  7: {
    box: BOX,
    cam: (g) => track(g, [[S[7].from, P(1.32, 0.4, 0.46)], [S[7].to, P(1.0, 0.5, 0.5), easeOut]]),
    under: (g, p) => <Glow {...at(p, 0.86, 0.1)} r={p.wi * 0.42} color="#FFFDD8" alpha={0.2 + 0.4 * ramp(g, S[7].from, S[7].to) + 0.3 * hit(g, c7("key"), 22)} />,
    front: (g) => <Sentence n={7} g={g} kind="bloom" size={236} y={1204} />,
  },
  // 08 — the question again, to the AI alone. A slow approach; its lights blink on, one after the other. No answer: three dots.
  8: {
    box: BOX,
    cam: (g) => track(g, [[S[8].from, P(1.0, 0.5, 0.5)], [S[8].to, P(1.13, 0.45, 0.48), linear]]),
    under: (g, p) => (
      <>
        {[0.4, 0.63, 0.86].map((y, i) => <Glow key={i} {...at(p, 0.78, y)} r={p.wi * 0.09} squash={0.45} color={LIME} alpha={0.55 * Math.max(0, Math.sin((g - S[8].from - i * 9) * 0.105)) ** 2} />)}
        <Eyes g={g} p={p} x={0.37} y={0.4} />
      </>
    ),
    front: (g) => {
      const end = S[8].from + S[8].voice.l2[1];
      return (
        <>
          <Tx g={g} at={c8("l1")} kind="focus" x={CX} y={1190} size={150} weight={800}>{line(8, 0)}</Tx>
          <Tx g={g} at={c8("l2")} kind="focus" x={CX} y={1380} size={96}>{line(8, 1)}</Tx>
          {[0, 1, 2].map((i) => <div key={i} style={{ position: "absolute", left: CX - 62 + i * 52, top: 1530, width: 22, height: 22, borderRadius: 11, background: SUB, transform: `scale(${spring(g, end + 5 + i * 8, 0.3).toFixed(3)})` }} />)}
        </>
      );
    },
  },
  // 09 — side by side. A slow push in; the last sentence, "차이야." the largest.
  9: {
    box: BOX,
    cam: (g) => track(g, [[S[9].from, P(1.0, 0.5, 0.5)], [S[9].to, P(1.1, 0.5, 0.5), linear]]),
    pulse: (g) => 1 + 0.012 * wobble(g, c9("key")),
    under: (g, p) => <Eyes g={g} p={p} x={0.72} y={0.52} />,
    front: (g) => {
      const k = keyOf(line(9, 1));
      return (
        <>
          <Tx g={g} at={c9("l1")} kind="rise" x={CX} y={1184} size={88}>{line(9, 0)}</Tx>
          <Key g={g} at={c9("key")} kind="settle" x={CX} y={1312} size={200}>{k.key}</Key>
        </>
      );
    },
  },
};
export { easeExpo, easeOut };
