import React from "react";
import { Caption, fit } from "../components/Type";
import { HITS } from "../config/timeline";
import { SAFE } from "../config/tokens";

/** Every caption of the film: what it says, how large, when each line comes and when the block leaves (frames).
 *  All of it stands between y = 356 and the picture, flush left; nothing is set in the right 150 px. */
const WIDE = SAFE.right - SAFE.left;
const KEY = 124, SUB = 84, LINE2 = 525;
const N = (t: string, max: number) => fit(t, 800, WIDE, max);

export const Captions: React.FC<{ f: number }> = ({ f }) => (
  <g>
    {/* 01 */}
    <Caption f={f} out={160} lines={[{ at: 16, words: [{ t: "AI를", size: 80 }, { t: "쓰면서도", size: 80 }] }, { at: 44, words: [{ t: "꿈의 크기", size: 150, key: true }, { t: "는", size: 80, join: true }] }, { at: 76, words: [{ t: "그대로인가?", size: 80 }] }]} />
    {/* 02 – 04: the second line stays, the first is exchanged — faster each time */}
    <Caption f={f} out={296} lines={[{ at: 186, words: [{ t: "보고서", size: KEY, key: true }, { t: "를", size: SUB, join: true }] }]} />
    <Caption f={f} out={416} lines={[{ at: 304, words: [{ t: "디자인", size: KEY, key: true }, { t: "을", size: SUB, join: true }] }]} outDur={7} />
    <Caption f={f} out={532} lines={[{ at: 423, words: [{ t: "프로그램", size: KEY, key: true }, { t: "을", size: SUB, join: true }] }]} outDur={7} />
    <Caption f={f} out={416} top={LINE2} lines={[{ at: 196, words: [{ t: "더", size: SUB }, { t: "빨리", size: SUB }, { t: "만들고", size: SUB }] }]} outDur={7} />
    <Caption f={f} out={532} top={LINE2} lines={[{ at: 425, words: [{ t: "더", size: SUB }, { t: "빨리", size: SUB }, { t: "만든다.", size: SUB }] }]} outDur={7} />
    {/* 05 */}
    <Caption f={f} out={650} lines={[{ at: 546, words: [{ t: "그런데", size: 84 }] }, { at: 574, words: [{ t: "고작 그게", size: 84 }, { t: "전부", size: 124, key: true }, { t: "인가?", size: 84, join: true }] }]} />
    {/* 06 */}
    <Caption f={f} out={832} lines={[{ at: 668, words: [{ t: "예전에는", size: 84 }] }, { at: 694, words: [{ t: "100명", size: 132, key: true }, { t: "이", size: 78, join: true }, { t: "필요했던", size: 78 }, { t: "일.", size: 78 }] }]} />
    {/* 07 */}
    <Caption f={f} out={1010} lines={[{ at: 848, words: [{ t: "이제는", size: 84 }, { t: "혼자서도", size: 122, key: true }] }, { at: 882, words: [{ t: "도전해", size: 78 }, { t: "볼", size: 78 }, { t: "수", size: 78 }, { t: "있는", size: 78 }, { t: "시대다.", size: 78 }] }]} />
    {/* 08: the size of the goal — each number larger than the one before */}
    <Caption f={f} out={HITS.x100 - 6} outDur={6} lines={[{ at: HITS.x10 + 2, words: [{ t: "10배.", size: N("1,000배.", 260) * 0.72, key: true }] }]} />
    <Caption f={f} out={HITS.x1000 - 6} outDur={6} lines={[{ at: HITS.x100 + 2, words: [{ t: "100배.", size: N("1,000배.", 260) * 0.86, key: true }] }]} />
    <Caption f={f} out={1192} lines={[{ at: HITS.x1000 + 2, words: [{ t: "1,000배.", size: N("1,000배.", 260), key: true }] }]} />
    {/* 09 */}
    <Caption f={f} out={1370} lines={[{ at: 1208, words: [{ t: "AI는", size: 80 }, { t: "단순히", size: 80 }] }, { at: 1232, words: [{ t: "시간을", size: 80 }, { t: "줄이는", size: 80 }, { t: "도구가", size: 80 }] }, { at: 1268, words: [{ t: "아니다.", size: 136, key: true }] }]} />
    {/* 10 */}
    <Caption f={f} out={1540} lines={[{ at: 1394, words: [{ t: "AI", size: 80 }, { t: "시대에", size: 80 }, { t: "가장", size: 80 }, { t: "먼저", size: 80 }] }, { at: 1420, words: [{ t: "업데이트해야", size: 80 }, { t: "할", size: 80 }, { t: "것은", size: 80 }] }, { at: 1456, words: [{ t: "당신의 목표다.", size: N("당신의 목표다.", 140), key: true }] }]} />
  </g>
);
