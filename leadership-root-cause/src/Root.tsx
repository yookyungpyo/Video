import React from "react";
import { Composition } from "remotion";
import { RootCause } from "./compositions/RootCause";
import { TIMING } from "./data";
import { FPS, H, W } from "./theme";

export const RemotionRoot: React.FC = () => (
  <Composition id="RootCause" component={RootCause} durationInFrames={TIMING.totalFrames} fps={FPS} width={W} height={H} />
);
