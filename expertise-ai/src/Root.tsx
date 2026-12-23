import React from "react";
import { Composition } from "remotion";
import { FPS, H, W } from "./config/designTokens";
import { TOTAL } from "./config/timeline";
import { MainComposition } from "./MainComposition";

export const RemotionRoot: React.FC = () => (
  <>
  <Composition id="ExpertiseAI" component={MainComposition} durationInFrames={TOTAL} fps={FPS} width={W} height={H} defaultProps={{ music: true, sfx: true, only: "" }} />
  </>
);
