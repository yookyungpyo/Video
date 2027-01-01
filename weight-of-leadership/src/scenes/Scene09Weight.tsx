import React from "react";
import { INK, IVORY, RED, T } from "../config";
import { Cam, Crowd, Cut, P, Svg, shake } from "../components/kit";
import { clamp, inCubic, inOut, mix, outCubic, outExpo, ring, rnd, seg, smooth, swell } from "../motion";

/** 09 · 600–840 · THE WEIGHT, and the end. The fall ends on a plain with one man on it. Something black comes down;
 *  he looks up, raises his arms — it lands on him. People step onto it, a few, then many, and with every one of them
 *  the slab sits lower and his knees give a little more. He holds. Everything red comes back to him. */
const SC = 2.3, LX = 202, GY = 1560, LY = GY - 459 * SC, px = (x: number) => LX + x * SC, py = (y: number) => LY + y * SC;
const UNDER = [[-70, 150], [-20, 176], [40, 196], [95, 207], [125, 215], [235, 215], [262, 199], [300, 193], [340, 176], [364, 150]];
const SLAB = `M${px(-70)} ${py(132)}L${UNDER.map(([x, y]) => `${px(x)} ${py(y)}`).join("L")}L${px(364)} ${py(132)}Z`, TOP = py(132), HANDS: [number, number] = [px(170), py(200)];
const N = 76, ORDER = Array.from({ length: N }, (_, i) => i).sort((a, b) => rnd(a, 5) - rnd(b, 5));
const ARRIVE = (j: number) => (j < 5 ? 662 + j * 3.4 : j < 25 ? 681 + (j - 5) * 1.15 : 706 + (j - 25) * 0.55);
const FOLK = Array.from({ length: N }, (_, i) => { const back = i % 2 === 1, at = ARRIVE(ORDER.indexOf(i)); return { x: px(-58 + (412 * (i + 0.5)) / N) + (rnd(i, 1) - 0.5) * 8, h: (back ? 112 : 132) + 42 * rnd(i, 2), back, at }; });
const LANDED = FOLK.map((p) => p.at + 5).sort((a, b) => a - b);
/** a small jointed figure for the wide shot: stands, reaches up, is pressed into the stance of the drawing */
type J = Record<string, [number, number]>;
const A: J = { fb: [-30, 0], ff: [30, 0], kb: [-26, -150], kf: [28, -150], hip: [0, -300], neck: [6, -520], head: [10, -592], eb: [-50, -400], hb: [-52, -290], ef: [56, -400], hf: [58, -290] };
const B: J = { fb: [-62, 0], ff: [64, 0], kb: [-46, -150], kf: [54, -150], hip: [0, -296], neck: [4, -516], head: [-6, -588], eb: [-96, -612], hb: [-122, -735], ef: [102, -612], hf: [132, -735] };
const C: J = { fb: [-292, 0], ff: [186, 0], kb: [-120, -159], kf: [163, -292], hip: [41, -366], neck: [87, -481], head: [133, -522], eb: [-136, -515], hb: [-179, -596], ef: [237, -515], hf: [294, -600] };
const Rig: React.FC<{ ab: number; bc: number }> = ({ ab, bc }) => {
  const j = (k: string): [number, number] => [540 + mix(mix(A[k][0], B[k][0], ab), C[k][0], bc), GY + mix(mix(A[k][1], B[k][1], ab), C[k][1], bc)];
  const q = (...ks: string[]) => ks.map((k) => j(k).map((v) => v.toFixed(1)).join(" ")).join("L"), [hx, hy] = j("hip"), [nx, ny] = j("neck"), [ex, ey] = j("head"), kb = j("kb"), kf = j("kf");
  const arm = (e: string, h: string) => <g><path d={`M${q("neck", e, h)}`} fill="none" stroke={RED} strokeWidth={42} strokeLinecap="round" strokeLinejoin="round" /><circle cx={j(h)[0]} cy={j(h)[1] - 6} r={19} fill={IVORY} stroke={INK} strokeWidth={5} /></g>;
  return (
    <g>
      {arm("eb", "hb")}
      <path d={`M${q("hip", "kb", "fb")}M${q("hip", "kf", "ff")}`} fill="none" stroke={INK} strokeWidth={46} strokeLinecap="round" strokeLinejoin="round" />
      <ellipse cx={j("fb")[0] + 16} cy={GY - 10} rx={38} ry={14} fill={INK} /><ellipse cx={j("ff")[0] + 16} cy={GY - 10} rx={38} ry={14} fill={INK} />
      <path d={`M${hx - 66} ${hy - 10}L${hx + 66} ${hy - 10}L${mix(hx, kf[0], 0.75) + 40} ${mix(hy, kf[1], 0.8)}L${mix(hx, kb[0], 0.75) - 44} ${mix(hy, kb[1], 0.85)}Z`} fill={RED} stroke={RED} strokeWidth={12} strokeLinejoin="round" />
      <path d={`M${nx} ${ny + 18}L${hx} ${hy}`} stroke={RED} strokeWidth={124} strokeLinecap="round" />
      <circle cx={ex} cy={ey} r={42} fill={IVORY} stroke={INK} strokeWidth={5} />
      <path d={`M${ex - 44} ${ey + 6}A44 44 0 0 1 ${ex + 30} ${ey - 32}L${ex + 8} ${ey - 12}L${ex - 20} ${ey - 6}Z`} fill={INK} stroke={INK} strokeWidth={6} strokeLinejoin="round" />
      {arm("ef", "hf")}
    </g>
  );
};
const BACK = [[-320, 760], [1400, 640], [-320, 1480], [1400, 1420], [-200, 1980], [1300, 1980]];

export const Scene09: React.FC<{ f: number }> = ({ f }) => {
  if (f < 600) return null;
  if (f >= 840) {                                                                       // the end: black, and what is left of the red line
    const c = outExpo(seg(f, 840, 847));
    return <Svg><rect x={0} y={0} width={1080} height={1920} fill={INK} /><line x1={mix(-40, 846, c)} y1={952} x2={mix(1120, 846, c)} y2={952} stroke={RED} strokeWidth={mix(6, 30, c)} strokeLinecap="round" /></Svg>;
  }
  const g = f >= T.land && f < T.land + 2 ? T.land : f;
  const sag = LANDED.filter((a) => g >= a).length / N, press = outCubic(seg(g, T.land + 2, T.land + 5)), rest = g >= T.land + 5;
  const fallY = g < T.land ? mix(-2300, -167, inCubic(seg(g, 616, T.land))) : mix(-167, 0, press);
  const dy = (rest ? 15 * ring(g, T.land + 4, 10, 7) : 0) + 26 * smooth(sag) + 3 * ring(g, 664, 8, 6) + 4 * ring(g, 690, 8, 6) + 5 * ring(g, 716, 8, 6), slabY = fallY + dy;
  const trem = g > 650 ? (0.35 + sag) * (1 + 1.2 * seg(g, 795, 840)) : 0, tx = trem * 1.3 * Math.sin(g * 2.9) * Math.sin(g * 0.37), ty = trem * 1.1 * Math.cos(g * 3.7);
  const crash = outExpo(seg(g, T.land + 4, T.land + 13)), back = smooth(seg(g, 735, 795)), into = inOut(seg(g, 795, 842));
  const k = mix(mix(mix(0.45, 1, crash), 0.86, back), 1.16, into), cx = mix(540, 600, into), cy = mix(mix(mix(582, 960, crash), 1000, back), 960, into);
  const sh = [shake(f, T.land, 30, 14), shake(f, 664, 5, 8), shake(f, 690, 7, 8), shake(f, 716, 9, 9), shake(f, 735, 6, 10)].reduce((a, b) => [a[0] + b[0], a[1] + b[1]], [0, 0]);
  const traced = g >= T.land + 5, look = smooth(seg(g, 618, 634)), boost = g >= T.leader ? 0.16 + 0.5 * swell(g, T.leader + 1, 6) : 0;
  const people: P[] = FOLK.filter((p) => g >= p.at).map((p) => ({ x: p.x, y: TOP + slabY + 3 - (p.back ? 9 : 0), h: p.h, mv: 0, a: -Math.PI / 2 + (rnd(p.at, 3) - 0.5) * 2, lift: 80 * (1 - inCubic(clamp((g - p.at) / 5))), tone: p.back ? "#34322D" : INK }));
  const cracks = smooth(clamp(sag * 1.3)) * 0.9 + (rest ? 0.1 : 0), curtain = inOut(seg(f, 604, 615));
  return (
    <>
      <Cam id="mb9" ax={cx} ay={cy} px={540 + sh[0]} py={960 + sh[1]} k={k} blur={[0, crash > 0 && crash < 0.9 ? 14 * (1 - crash) : 0]}>
        <Svg>
          <line x1={-2200} y1={GY + 2} x2={3300} y2={GY + 2} stroke={INK} strokeWidth={4} />
          <ellipse cx={560} cy={GY + 26} rx={mix(90, 620, seg(g, 616, T.land))} ry={mix(8, 30, seg(g, 616, T.land))} fill={INK} opacity={g < 616 ? 0.25 : mix(0.25, 0.8, seg(g, 616, T.land))} />
          {traced ? <path d={`M330 ${GY + 8}L860 ${GY + 8}L2200 ${GY + 190}L2200 ${GY + 280}L520 ${GY + 64}Z`} fill={INK} opacity={0.9} /> : null}
          <g fill="none" stroke={INK} strokeWidth={4} strokeLinecap="round" strokeLinejoin="round">
            {[[726, "l26 30l-14 34l40 44l-10 40", 1], [700, "l-44 22l6 40l-52 30", 0.8], [250, "l-30 26l12 38l-40 36", 0.7], [286, "l40 34l-8 30l34 40", 0.6]].map(([x, d, w], i) => <path key={i} d={`M${x} ${GY + 6}${d}`} pathLength={1} strokeDasharray={`${clamp(cracks * (w as number) * 1.2)} 2`} />)}
          </g>
          {!traced ? <Rig ab={look} bc={press} /> : (
            <g>
              <g transform={`translate(0 ${GY}) skewX(${(0.9 * dy / 26).toFixed(3)}) scale(1 ${(1 - dy / 400).toFixed(4)}) translate(0 ${-GY})`}><ellipse cx={LX + 5} cy={py(450)} rx={13} ry={16} fill={INK} /><Cut name="legs" ox={LX} oy={LY} s={SC} /></g>
              <Cut name="upper" ox={LX} oy={LY} s={SC} boost={boost} t={`translate(${tx.toFixed(2)} ${(dy + ty).toFixed(2)}) rotate(${(1.5 * dy / 26).toFixed(3)} ${HANDS[0]} ${HANDS[1]})`} />
            </g>
          )}
          {g >= T.leader - 3 && g < 790 ? BACK.map(([x, y], i) => { const h = outCubic(seg(g, 742 + i * 2, 765 + i * 2)), t = outCubic(seg(g, 751 + i * 2, 777 + i * 2)); return h > t ? <path key={i} d={`M${x} ${y}Q${mix(x, 600, 0.55)} ${y < 1000 ? y - 160 : y + 120} 600 1190`} fill="none" stroke={RED} strokeWidth={6} strokeLinecap="round" pathLength={1} strokeDasharray={`0 ${t} ${h - t} 2`} /> : null; }) : null}
        </Svg>
        <Crowd people={people} shadow={null} line="#A9A294" />
        <Svg>
          <defs><clipPath id="slab9"><path d={SLAB} /></clipPath></defs>
          <g transform={`translate(0 ${slabY.toFixed(2)})`}>
            <path d={SLAB} fill={INK} />
            <g clipPath="url(#slab9)" stroke="#3B3933" strokeWidth={2}>{Array.from({ length: 24 }, (_, i) => <line key={i} x1={-200} y1={TOP + 10 + i * 8.5} x2={1300} y2={TOP + 10 + i * 8.5} strokeDasharray={`${40 + 160 * rnd(i, 1)} ${10 + 50 * rnd(i, 2)}`} strokeDashoffset={300 * rnd(i, 3)} />)}</g>
            <line x1={px(-70)} y1={TOP} x2={px(364)} y2={TOP} stroke="#4A4740" strokeWidth={3} />
          </g>
        </Svg>
      </Cam>
      {f < 616 ? <Svg><rect x={0} y={-1960 * curtain} width={1080} height={1930} fill={INK} /></Svg> : null}
    </>
  );
};
