import React from "react";
import { KineticText } from "../components/KineticText";
import { widthOf } from "../design/typography";
import { T } from "../utils/timeline";

/** The script, word for word, as kinetic type. Lines stand flush left on the safe margin, below the picture — and
 *  "기업은" / "고객은" always land on the same spot, so the type cuts from scene to scene like the pictures do.
 *  The last two lines are centred under the symbol. */
const TOP = 1196, B = 80;
const mid = (t: string, size: number) => 505 - widthOf(t, size) / 2;

export const Captions: React.FC<{ f: number }> = ({ f }) => (
  <g>
    <KineticText f={f} out={60} outDur={5} top={TOP} lines={[
      { at: 20, words: [{ t: "기업은", size: B }] },
      { at: 28, words: [{ t: "매트리스", size: 112, blue: true }, { t: "를", size: B, join: true, d: 3 }, { t: "판다.", size: B, fx: "punch", d: 9 }] },
    ]} />
    <KineticText f={f} out={152} outDur={5} top={TOP} lines={[
      { at: 92, words: [{ t: "고객은", size: B }] },
      { at: 104, words: [{ t: "개운한", size: 108, blue: true, fx: "open" }, { t: "아침", size: 108, blue: true, fx: "open", d: 5 }, { t: "을", size: 76, join: true, d: 9 }, { t: "산다.", size: 76, d: 11 }] },
    ]} />
    <KineticText f={f} out={228} outDur={5} top={TOP} lines={[
      { at: 180, words: [{ t: "기업은", size: B, fx: "pop" }] },
      { at: 188, words: [{ t: "운동화", size: 112, blue: true, fx: "slide" }, { t: "를", size: B, join: true, d: 5 }, { t: "판다.", size: B, fx: "punch", d: 9 }] },
    ]} />
    <KineticText f={f} out={296} outDur={4} top={TOP + 36} lines={[
      { at: 256, words: [{ t: "고객은", size: B }] },
      { at: 266, words: [{ t: "어제보다", size: 104, gray: true, fx: "slide" }] },
    ]} />
    <KineticText f={f} out={332} outDur={5} top={TOP + 36} lines={[
      { at: T.pass - 2, words: [{ t: "나아진", size: 108, blue: true, fx: "punch" }, { t: "자신", size: 108, blue: true, fx: "punch", d: 3 }, { t: "을", size: 76, join: true, d: 6 }] },
      { at: T.pass + 8, words: [{ t: "산다.", size: 92, fx: "up" }] },
    ]} />
    <KineticText f={f} out={T.shutter + 2} outDur={3} top={TOP} lines={[
      { at: 362, words: [{ t: "기업은", size: B, fx: "focus" }] },
      { at: 370, words: [{ t: "카메라", size: 112, blue: true, fx: "focus" }, { t: "를", size: B, join: true, fx: "focus", d: 4 }, { t: "판다.", size: B, fx: "focus", d: 7 }] },
    ]} />
    <KineticText f={f} out={538} outDur={6} top={TOP} lines={[
      { at: 444, words: [{ t: "고객은", size: 74, fx: "calm" }] },
      { at: 462, words: [{ t: "다시", size: 78, fx: "calm" }, { t: "돌아오지", size: 78, fx: "calm", d: 4 }, { t: "않을", size: 78, fx: "calm", d: 8 }] },
      { at: 486, words: [{ t: "순간", size: 124, blue: true, fx: "calm" }, { t: "을", size: 78, join: true, fx: "calm", d: 6 }, { t: "산다.", size: 78, fx: "calm", d: 9 }] },
    ]} />
    <KineticText f={f} out={648} outDur={5} top={TOP} lines={[
      { at: 566, words: [{ t: "기업이", size: 76, fx: "slide" }, { t: "파는", size: 76, fx: "slide", d: 2 }, { t: "것과", size: 76, fx: "slide", d: 4 }] },
      { at: 592, words: [{ t: "고객이", size: 76 }, { t: "사는", size: 76 }, { t: "것은", size: 76 }] },
      { at: T.differ, words: [{ t: "다르다.", size: 118, blue: true, fx: "punch" }] },
    ]} />
    <KineticText f={f} out={750} outDur={5} top={TOP - 16} lines={[
      { at: 692, words: [{ t: "그", size: 72 }, { t: "사이를", size: 72 }] },
      { at: T.knot, words: [{ t: "연결", size: 116, blue: true, fx: "punch" }, { t: "하는", size: 116, blue: true, join: true, d: 3 }, { t: "일.", size: 116, blue: true, d: 7 }] },
    ]} />
    <KineticText f={f} out={5000} top={1040} x={mid("그것이", 72)} lines={[{ at: 806, words: [{ t: "그것이", size: 72, fx: "calm" }] }]} />
    <KineticText f={f} out={5000} top={1134} x={mid("마케팅이다.", 128)} lines={[{ at: T.word, words: [{ t: "마케팅이다.", size: 128, blue: true, fx: "land" }] }]} />
  </g>
);
