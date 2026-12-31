import React from "react";
import { Composition } from "remotion";
import { Film } from "./Composition";
import { FPS, H, TOTAL, W } from "./config/timing";

export const RemotionRoot: React.FC = () => (
  <Composition id="SmartUs" component={Film} durationInFrames={TOTAL} fps={FPS} width={W} height={H} defaultProps={{ sound: true, type: true }} />
);
