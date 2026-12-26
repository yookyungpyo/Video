import React from "react";
import { Composition } from "remotion";
import { SCENE, VIDEO } from "./config";
import { EndingOnly, Intro } from "./Intro";

const base = { fps: VIDEO.fps, width: VIDEO.width, height: VIDEO.height };

export const RemotionRoot: React.FC = () => (
  <>
    <Composition id="ConvergenceIntro" component={Intro} durationInFrames={VIDEO.durationInFrames} {...base} />
    <Composition id="Ending" component={EndingOnly} durationInFrames={SCENE} {...base} />
  </>
);
