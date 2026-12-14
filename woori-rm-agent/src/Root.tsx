import React from "react";
import { Composition } from "remotion";
import { Film } from "./Film";
import { TOTAL } from "./data";
import { FPS, H, W } from "./theme";

export const RemotionRoot: React.FC = () => <Composition id="WooriRmAgent" component={Film} durationInFrames={TOTAL} fps={FPS} width={W} height={H} />;
