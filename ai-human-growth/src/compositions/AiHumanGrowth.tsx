import React, { useEffect, useState } from "react";
import { AbsoluteFill, Audio, continueRender, delayRender, staticFile, useCurrentFrame } from "remotion";
import { DrawOn, Sketch, SketchDefs } from "../components/Sketch";
import { TypeDefs } from "../components/Type";
import { blurYAt, layersAt } from "../config/scenes";
import { TEXT } from "../config/subtitles";
import { TIMING } from "../data";
import { PAPER, fontCss } from "../theme";

export const Fonts: React.FC = () => {
  const [h] = useState(() => delayRender("fonts"));
  useEffect(() => {
    const done = () => continueRender(h);
    const fonts = (document as any).fonts;
    Promise.all([700, 800].map((w) => fonts.load(`${w} 40px "Pretendard"`, "가A?"))).then(() => fonts.ready).then(done).catch(done);
  }, [h]);
  return <style dangerouslySetInnerHTML={{ __html: fontCss }} />;
};

export const AiHumanGrowth: React.FC = () => {
  const g = useCurrentFrame();
  const stage = layersAt(g);
  return (
    <AbsoluteFill style={{ background: PAPER, overflow: "hidden" }}>
      <Fonts />
      <SketchDefs blurY={blurYAt(g)} />
      <TypeDefs />
      {stage.map(({ n, layers }) => layers.map((l, i) => (
        <React.Fragment key={`${n}-${i}`}>
          {l.draw && l.draw.t < 1 && <DrawOn id={l.draw.id} t={l.draw.t} />}
          <Sketch n={n} pose={l.pose} look={l.draw && l.draw.t < 1 ? { ...l.look, stageClip: `url(#${l.draw.id})` } : l.look} />
        </React.Fragment>
      )))}
      {TIMING.scenes.map(({ n, from, to }) => (g >= from && g < to ? <React.Fragment key={n}>{TEXT[n](g)}</React.Fragment> : null))}
      <Audio src={staticFile("audio/track.mp4")} />
    </AbsoluteFill>
  );
};
