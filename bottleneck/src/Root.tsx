import React from "react";
import { Composition } from "remotion";
import { Film } from "./Film";
import { TL } from "./data";
import { FPS, H, W } from "./theme";

// The timeline is written in thirtieths of a second; the film runs at 60 fps.
export const RemotionRoot: React.FC = () => <Composition id="Bottleneck" component={Film} durationInFrames={TL.totalFrames * 2} fps={FPS} width={W} height={H} />;
