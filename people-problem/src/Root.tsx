import React from "react";
import { Composition } from "remotion";
import { PeopleProblem } from "./compositions/PeopleProblem";
import { TIMING } from "./data";
import { FPS, H, W } from "./theme";

export const RemotionRoot: React.FC = () => (
  <Composition id="PeopleProblem" component={PeopleProblem} durationInFrames={TIMING.totalFrames} fps={FPS} width={W} height={H} />
);
