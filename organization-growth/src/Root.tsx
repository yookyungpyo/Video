import React from "react";
import { Composition } from "remotion";
import { OrganizationGrowth } from "./compositions/OrganizationGrowth";
import { TIMING } from "./data";
import { FPS, H, W } from "./theme";

export const RemotionRoot: React.FC = () => (
  <Composition id="OrganizationGrowth" component={OrganizationGrowth} durationInFrames={TIMING.totalFrames} fps={FPS} width={W} height={H} />
);
