import React from "react";
import { Composition } from "remotion";
import { AxContext } from "./compositions/AxContext";
import { TIMING } from "./data";
import { FPS, H, W } from "./theme";

export const RemotionRoot: React.FC = () => (
  <>
    <Composition id="AxContext" component={AxContext} durationInFrames={TIMING.totalFrames} fps={FPS} width={W} height={H} />
  </>
);
