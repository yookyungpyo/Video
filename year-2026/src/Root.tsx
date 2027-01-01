import React from "react";
import { Composition } from "remotion";
import { Chat } from "./Chat";
import C from "./chat.json";
import { Film } from "./Film";
import { Split } from "./Split";
import S from "./split.json";
import { H, W } from "./theme";
import T from "./timing.json";

/** Year2026 — two chat screens side by side (the current film). Year2026Chat — one thread, GPT left and Claude right.
 *  Year2026Cards — the first version, one screen per answer. */
export const RemotionRoot: React.FC = () => (
  <>
    <Composition id="Year2026" component={Split} durationInFrames={S.total} fps={S.fps} width={W} height={H} defaultProps={{ sound: true }} />
    <Composition id="Year2026Chat" component={Chat} durationInFrames={C.total} fps={C.fps} width={W} height={H} defaultProps={{ sound: true, photos: true }} />
    <Composition id="Year2026Cards" component={Film} durationInFrames={T.total} fps={T.fps} width={W} height={H} defaultProps={{ sound: true, photos: true }} />
  </>
);
