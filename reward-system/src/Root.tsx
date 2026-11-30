import React from "react";
import { Composition } from "remotion";
import { RewardSystem } from "./compositions/RewardSystem";
import { TIMING } from "./data";
import { FPS, H, W } from "./theme";

export const RemotionRoot: React.FC = () => (
  <Composition id="RewardSystem" component={RewardSystem} durationInFrames={TIMING.totalFrames} fps={FPS} width={W} height={H} />
);
