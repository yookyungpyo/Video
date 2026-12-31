import React from "react";
import { Composition } from "remotion";
import { Film } from "./Film";
import { H, W } from "./theme";
import T from "./timing.json";

export const RemotionRoot: React.FC = () => <Composition id="Year2026" component={Film} durationInFrames={T.total} fps={T.fps} width={W} height={H} defaultProps={{ sound: true, photos: true }} />;
