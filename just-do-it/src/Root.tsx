import React from "react";
import { Composition } from "remotion";
import { JustDoIt } from "./compositions/JustDoIt";
import { TIMING } from "./data";
import { FPS, H, W } from "./theme";

export const RemotionRoot: React.FC = () => (
  <>
    <Composition id="JustDoIt" component={JustDoIt} durationInFrames={TIMING.totalFrames} fps={FPS} width={W} height={H} />
  </>
);
