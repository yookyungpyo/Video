import React from "react";
import { Composition, Still } from "remotion";
import { Cover } from "./compositions/Cover";
import { MakerSeller } from "./compositions/MakerSeller";
import { TIMING } from "./data";
import { FPS, H, W } from "./theme";

export const RemotionRoot: React.FC = () => (
  <>
    <Composition id="MakerSeller" component={MakerSeller} durationInFrames={TIMING.totalFrames} fps={FPS} width={W} height={H} />
    <Still id="Cover" component={Cover} width={W} height={H} />
  </>
);
