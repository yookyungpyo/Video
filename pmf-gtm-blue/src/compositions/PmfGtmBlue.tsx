import React from "react";
import { AbsoluteFill, useCurrentFrame } from "remotion";
import { Glow, Grain, Plate, Sweep } from "../components/Stage";
import { Tx } from "../components/Type";
import { CFG, Flash } from "../config/scenes";
import { END, IMAGES, SCENE_T, sceneAt } from "../data";
import { BLACK, BLUE, CAPTION, DEEP, EN, KR, PLATE, W, WHITE, easeExpo, easeIn, easeInOut, easeOut, fontCss, hit, ramp } from "../theme";

export const Fonts: React.FC = () => <style>{fontCss}</style>;

// The word of each subtitle that is set in blue (first match wins; longer phrases first).
const HI = ["구매 가능성이 높은 고객", "잘 기획하고 잘 판매하는", "무엇을 만들 것인가", "어떻게 팔 것인가", "시간과 관심", "가치 제안", "실제 수요",
  "공급", "수요", "시간", "비용", "한정", "선택받기", "기획", "PMF", "필요", "시장", "문제", "구현", "판매", "GTM", "가치", "검증", "경쟁력"];

/** The narration as a subtitle: one unit of meaning at a time, changing on the frame the narrator starts it. */
const Caption: React.FC<{ n: number; g: number }> = ({ n, g }) => {
  const ch = SCENE_T[n].chunks.filter((c) => g >= c.from).pop();
  if (!ch) return null;
  const hi = HI.find((h) => ch.text.includes(h));
  const t = ramp(g, ch.from, ch.from + 6, easeExpo);
  const i = hi ? ch.text.indexOf(hi) : -1;
  return (
    <div style={{ position: "absolute", left: CAPTION.x, top: CAPTION.y, display: "flex", alignItems: "center", gap: 18 }}>
      <div style={{ width: 4, height: 46, background: BLUE, transform: `scaleY(${t.toFixed(3)})` }} />
      <div style={{ overflow: "hidden" }}>
        <div style={{ fontFamily: KR, fontWeight: 600, fontSize: 46, lineHeight: 1.34, letterSpacing: "-0.02em", color: WHITE, whiteSpace: "pre", transform: `translateY(${((1 - t) * 105).toFixed(2)}%)` }}>
          {hi ? <>{ch.text.slice(0, i)}<span style={{ color: BLUE, fontWeight: 700 }}>{hi}</span>{ch.text.slice(i + hi.length)}</> : ch.text}
        </div>
      </div>
    </div>
  );
};

/** One scene: picture, light, the figure on its own layer where there is a cut-out, key typography. */
const SceneView: React.FC<{ n: number; g: number }> = ({ n, g }) => {
  const cfg = CFG[n], pose = cfg.cam(g), im = IMAGES[n], box = cfg.box ?? PLATE;
  return (
    <>
      <Plate n={n} box={box} pose={pose} layer="bg" look={cfg.look?.(g)} parallax={cfg.parallax ?? 1}>{cfg.under ? (p) => cfg.under!(g, p) : undefined}</Plate>
      {cfg.behind?.(g)}
      {im.fg && <Plate n={n} box={box} pose={pose} layer="fg" look={cfg.fgLook?.(g)} />}
      {cfg.over && <Plate n={n} box={box} pose={pose} layer="fx">{(p) => cfg.over!(g, p)}</Plate>}
      {cfg.front(g)}
    </>
  );
};

/** The ending on black: four lines in rhythm, then PMF and GTM come from both sides and join. */
const Ending: React.FC<{ g: number }> = ({ g }) => {
  const j = END.join, sizes = [56, 88, 88, 92], weights = [600, 800, 800, 800], cols = [WHITE, BLUE, BLUE, WHITE], ys = [700, 790, 896, 1014];
  return (
    <>
      {END.lines.map((l, i) => <Tx key={i} g={g} at={l.frame} out={END.clear + i} outKind="mask" kind="mask" dur={9} x={CAPTION.x} y={ys[i]} size={sizes[i]} weight={weights[i]} font={KR} color={cols[i]} spacing={-0.025}>{l.text}</Tx>)}
      <div style={{ position: "absolute", left: CAPTION.x, top: 668, width: 120 * ramp(g, END.lines[0].frame, END.lines[0].frame + 10, easeExpo) * (1 - ramp(g, END.clear, END.clear + 6)), height: 4, background: BLUE }} />
      {g >= j - 10 && (
        <>
          <Glow x={488} y={920} r={560} squash={0.5} color={DEEP} alpha={0.5 * ramp(g, j, j + 10) + 0.3 * hit(g, j, 16)} />
          <Tx g={g} at={j - 10} kind="slideL" dur={10} x={60} y={820} size={172} weight={900} spacing={-0.02}>PMF</Tx>
          <Tx g={g} at={j - 10} kind="slideR" dur={10} x={916} y={820} size={172} weight={900} spacing={-0.02} align="right">GTM</Tx>
          <Tx g={g} at={j} kind="impact" x={477} y={856} size={112} weight={800} color={BLUE} align="center">×</Tx>
          <Sweep t={ramp(g, j + 2, j + 30)} y={830} h={200} alpha={0.7} color="rgba(0,157,255,1)" width={0.2} />
          <div style={{ position: "absolute", left: 488 - 150 * ramp(g, j + 6, j + 18, easeExpo), top: 1046, width: 300 * ramp(g, j + 6, j + 18, easeExpo), height: 3, background: BLUE }} />
          <Tx g={g} at={j + 9} kind="track" dur={20} x={488} y={1070} size={40} weight={700} font={EN} spacing={0.3} align="center">PLANNING × SELLING</Tx>
          <Flash a={0.28 * hit(g, j, 5)} />
        </>
      )}
    </>
  );
};

export const PmfGtmBlue: React.FC = () => {
  const g = useCurrentFrame();
  const ending = g >= END.from;
  const n = sceneAt(Math.min(g, END.from - 1));
  const s = SCENE_T[n], prev = SCENE_T[n - 1], next = SCENE_T[n + 1], k = g - s.from;
  const style: React.CSSProperties = { position: "absolute", inset: 0 };
  let under: React.ReactNode = null, extra: React.ReactNode = null;
  if (!ending && prev && k < 12) {
    if (s.enter === "wipe") {                                    // mask transition: the new scene opens from one side behind a line of light
      const t = ramp(g, s.from, s.from + 9, easeExpo), fromRight = n % 4 === 2 || n % 4 === 1;
      style.clipPath = fromRight ? `inset(0 0 0 ${((1 - t) * 100).toFixed(2)}%)` : `inset(0 ${((1 - t) * 100).toFixed(2)}% 0 0)`;
      if (t < 1) under = <div style={{ position: "absolute", inset: 0, opacity: 1 - 0.5 * t }}><SceneView n={prev.n} g={prev.to - 1} /></div>;
      extra = t < 1 ? <div style={{ position: "absolute", left: (fromRight ? (1 - t) * W : t * W) - 2, top: PLATE.y - 40, width: 4, height: 1160, background: BLUE, boxShadow: `0 0 24px 6px ${BLUE}`, opacity: 1 - t * t }} /> : null;
    }
    if (s.enter === "focus") {                                   // rack focus: the old scene goes soft, the new one comes sharp
      const t = ramp(g, s.from, s.from + 9, easeOut);
      if (t < 1) style.filter = `blur(${((1 - t) * 20).toFixed(1)}px)`;
      style.opacity = ramp(g, s.from, s.from + 4);
      if (k < 4) under = <div style={{ position: "absolute", inset: 0, filter: `blur(${12 + k * 5}px)`, opacity: 1 - ramp(g, s.from, s.from + 4) }}><SceneView n={prev.n} g={prev.to - 1} /></div>;
    }
    if (s.enter === "sweep") extra = <Sweep t={ramp(g, s.from - 3, s.from + 11)} y={PLATE.y - 40} h={1280} alpha={0.9} width={0.26} />;
  }
  if (!ending && next?.enter === "focus" && g >= s.to - 4) style.filter = `blur(${(ramp(g, s.to - 4, s.to) * 12).toFixed(1)}px)`;
  if (!ending && n === 1 && g < 6) style.filter = `blur(${((1 - ramp(g, 0, 6, easeOut)) * 10).toFixed(1)}px)`;
  const flood = ramp(g, END.from - 15, END.from - 1, easeIn);
  return (
    <AbsoluteFill style={{ background: BLACK, overflow: "hidden" }}>
      <Fonts />
      {!ending && under}
      {!ending && <div style={style}><SceneView n={n} g={g} /></div>}
      {!ending && extra}
      {ending && <Ending g={g} />}
      {g >= END.from - 15 && g < END.from + 10 && (
        g < END.from
          ? <div style={{ position: "absolute", inset: 0, background: `radial-gradient(circle at 620px 930px, ${BLUE} 0px, ${DEEP} ${(flood * 1500).toFixed(0)}px, rgba(0,87,217,0) ${(flood * 1500 + 40 + 260 * (1 - flood)).toFixed(0)}px)`, opacity: ramp(g, END.from - 15, END.from - 9) }} />
          : <div style={{ position: "absolute", inset: 0, background: `linear-gradient(165deg, ${BLUE}, ${DEEP})`, clipPath: `inset(${(ramp(g, END.from, END.from + 9, easeInOut) * 100).toFixed(2)}% 0 0 0)` }} />
      )}
      {!ending && <Caption n={n} g={g} />}
      <Grain g={g} />
    </AbsoluteFill>
  );
};
