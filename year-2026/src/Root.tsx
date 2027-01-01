import React from "react";
import { Composition } from "remotion";
import { Chat } from "./Chat";
import C from "./chat.json";
import { Film } from "./Film";
import { H, W } from "./theme";
import T from "./timing.json";

/** Year2026 — the conversation on a phone screen (the current film). Year2026Cards — the earlier version, one screen per answer. */
export const RemotionRoot: React.FC = () => (
  <>
    <Composition id="Year2026" component={Chat} durationInFrames={C.total} fps={C.fps} width={W} height={H} defaultProps={{ sound: true, photos: true }} />
    <Composition id="Year2026Cards" component={Film} durationInFrames={T.total} fps={T.fps} width={W} height={H} defaultProps={{ sound: true, photos: true }} />
  </>
);
