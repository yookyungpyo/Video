import { COL, clamp, mix, seg } from "../config";
import { CUES, type Cue } from "./Captions";

/** The captions are type, not picture: DOM over the canvas, so the lens never blurs them. Each line is revealed
 *  behind a mask in five frames with a rise of at most 20 px; an emphasis word lands at its own instant, 105 % → 100 %. */
const out4 = (t: number) => 1 - Math.pow(1 - clamp(t), 4), outBack = (t: number) => { t = clamp(t); const c = 1.6; return 1 + (c + 1) * Math.pow(t - 1, 3) + c * Math.pow(t - 1, 2); };
export class CaptionRenderer {
  private els: { cue: Cue; box: HTMLDivElement; lines: { at: number; mask: HTMLDivElement; inner: HTMLDivElement; runs: { el: HTMLSpanElement; at?: number; limeAt?: number }[] }[] }[] = [];
  constructor(host: HTMLElement) {
    for (const cue of CUES) {
      const box = document.createElement("div"); box.style.cssText = `position:absolute;left:${cue.center ? 0 : cue.x}px;${cue.center ? "width:1080px;text-align:center;" : ""}top:${cue.y}px;font-weight:${cue.calm ? 800 : 900};letter-spacing:-0.04em;color:#FFFFFF;white-space:nowrap;text-shadow:0 3px 26px rgba(5,5,6,.9), 0 2px 8px rgba(5,5,6,.75), 0 0 3px rgba(5,5,6,.7);visibility:hidden`;
      const lines = cue.lines.map((l, k) => { const big = Math.max(cue.size, ...l.runs.map((r) => r.size ?? 0)), mask = document.createElement("div"), inner = document.createElement("div");
        mask.style.cssText = `overflow:hidden;height:${Math.round(big * 1.2)}px;line-height:${Math.round(big * 1.2)}px;padding:0 12px;margin:0 -12px`; inner.style.cssText = "display:inline-block;will-change:transform";
        const runs = l.runs.map((r) => { const el = document.createElement("span"); el.textContent = r.text; el.style.cssText = `display:inline-block;white-space:pre;font-size:${r.size ?? cue.size}px;font-weight:900;transform-origin:0% 72%;vertical-align:baseline${r.color ? `;color:${r.color === "red" ? COL.red : COL.lime}` : ""}`; inner.appendChild(el); return { el, at: r.at, limeAt: r.limeAt }; });
        mask.appendChild(inner); box.appendChild(mask); return { at: l.at ?? cue.from + k * 0.1, mask, inner, runs }; });
      host.appendChild(box); this.els.push({ cue, box, lines });
    }
  }
  update(t: number) {
    for (const { cue, box, lines } of this.els) {
      const on = t >= cue.from - 1e-6 && t < cue.to - 1e-6; box.style.visibility = on ? "visible" : "hidden"; if (!on) continue;
      const leave = seg(t, cue.to - 0.1, cue.to); box.style.opacity = String(1 - leave * leave);
      for (const l of lines) {
        const d = t - l.at, hit = l.runs.some((r) => r.at !== undefined), e = cue.calm ? clamp(d / 0.5) : hit ? (d >= -1e-6 ? 1 : 0) : out4(d / (5 / 30));   // a line that carries an emphasis word is there on the frame of the hit
        l.inner.style.transform = `translateY(${(cue.calm ? mix(10, 0, e) : mix(20, 0, e)).toFixed(2)}px)`; l.inner.style.opacity = String(d < -1e-6 ? 0 : cue.calm ? e : 1); l.mask.style.clipPath = cue.calm ? "none" : `inset(0 0 ${((1 - e) * 100).toFixed(1)}% 0)`;
        for (const r of l.runs) { if (r.at !== undefined) { const k = t - r.at + 1e-6; r.el.style.transform = `scale(${(k < 0 ? 1.05 : mix(1.05, 1, outBack(k / (4 / 30)))).toFixed(4)})`; } if (r.limeAt !== undefined) r.el.style.color = t >= r.limeAt ? COL.lime : "#FFFFFF"; }
      }
    }
  }
}
