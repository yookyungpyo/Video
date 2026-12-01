import React from "react";
import { Composition } from "remotion";
import { ThinkDoMatrix } from "./compositions/ThinkDoMatrix";
import { TIMING } from "./data";
import { FPS, H, W } from "./theme";

export const RemotionRoot: React.FC = () => (
  <Composition id="ThinkDoMatrix" component={ThinkDoMatrix} durationInFrames={TIMING.totalFrames} fps={FPS} width={W} height={H} />
);
