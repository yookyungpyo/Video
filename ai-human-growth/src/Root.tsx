import React from "react";
import { Composition } from "remotion";
import { AiHumanGrowth } from "./compositions/AiHumanGrowth";
import { TIMING } from "./data";
import { FPS, H, W } from "./theme";

export const RemotionRoot: React.FC = () => (
  <Composition id="AiHumanGrowth" component={AiHumanGrowth} durationInFrames={TIMING.totalFrames} fps={FPS} width={W} height={H} />
);
