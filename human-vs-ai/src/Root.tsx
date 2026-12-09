import React from "react";
import { Composition } from "remotion";
import { HumanVsAi } from "./compositions/HumanVsAi";
import { TIMING } from "./data";
import { FPS, H, W } from "./theme";

export const RemotionRoot: React.FC = () => (
  <>
    <Composition id="HumanVsAi" component={HumanVsAi} durationInFrames={TIMING.totalFrames} fps={FPS} width={W} height={H} />
  </>
);
