import React from "react";
import { Composition, Still } from "remotion";
import { Cover } from "./compositions/Cover";
import { PmfGtm } from "./compositions/PmfGtm";
import { TIMING } from "./data";
import { FPS, H, W } from "./theme";

export const RemotionRoot: React.FC = () => (
  <>
    <Composition id="PmfGtm" component={PmfGtm} durationInFrames={TIMING.totalFrames} fps={FPS} width={W} height={H} />
    <Still id="Cover" component={Cover} width={W} height={H} />
  </>
);
