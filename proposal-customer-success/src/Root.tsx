import React from "react";
import { Composition } from "remotion";
import { ProposalSuccess } from "./compositions/ProposalSuccess";
import { TIMING } from "./data";
import { FPS, H, W } from "./theme";

export const RemotionRoot: React.FC = () => (
  <Composition id="ProposalSuccess" component={ProposalSuccess} durationInFrames={TIMING.totalFrames} fps={FPS} width={W} height={H} />
);
