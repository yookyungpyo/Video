import React from "react";
import { Composition } from "remotion";
import { Film } from "./Film";
import { TL } from "./data";
import { FPS, H, W } from "./theme";

export const RemotionRoot: React.FC = () => (
  <>
    <Composition id="TimeIsNotPerformance" component={Film} durationInFrames={TL.totalFrames} fps={FPS} width={W} height={H} />
  </>
);
