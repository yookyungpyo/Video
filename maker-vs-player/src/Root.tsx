import React from "react";
import { Composition } from "remotion";
import { Film } from "./Film";
import { TIMING } from "./data";
import { FPS, H, W } from "./theme";

export const RemotionRoot: React.FC = () => (
  <>
    <Composition id="MakerPlayer" component={Film} durationInFrames={TIMING.totalFrames} fps={FPS} width={W} height={H} />
  </>
);
