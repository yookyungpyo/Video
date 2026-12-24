import React from "react";
import { Ink, Place, strokesOf } from "../components/Ink";
import { Box, Check, Drop, Morph, Note, Slab, boxLines } from "../components/Props";
import { clamp, inOut, mix, ring, rnd, seg, smooth, step, swell } from "../components/motion";
import { INK, LINE, T, W } from "../config/tokens";
import { Shot, drop, zoom } from "./shot";

/** 01 — a man thinks of the prize … which turns into a box of work */
export const S01: React.FC<{ f: number }> = ({ f }) => {
  const c = T.s01, s = 2.1, sw = LINE / s;
  const look = step(f, c.bubble[1], 4), m = inOut(seg(f, c.morph[0], c.morph[1]));
  const boxAt: [number, number] = [215, 174];
  return (
    <Shot f={f} i={0} noIn hits={[c.slam, c.land]} power={4}>
      <g transform={zoom(540, 1000, 1 + 0.03 * swell(f, c.slam, 2) + 0.012 * smooth(seg(f, 0, 90)))}>
        <Place x={199} y={622} s={s}>
          <Ink panel="p01" groups={["man", "eyes"]} sw={sw} d={seg(f, -7, c.man[1])} move={(st) => (st.g === "eyes" ? `translate(${1.7 * look} ${-1.6 * look})` : undefined)} />
          {f >= c.land + 3 ? <Drop x={170} y={mix(262, 280, smooth(seg(f, c.land + 3, 90)))} rot={-14} s={0.85 * step(f, c.land + 3, 2)} sw={sw} /> : null}
          <Ink panel="p01" groups={["bubble"]} sw={sw} d={seg(f, c.bubble[0], c.bubble[1])} order="bottom" fill={false} />
          <Ink panel="p01" groups={["rays"]} sw={sw} d={seg(f, c.rays, c.rays + 5)} erase={seg(f, c.slam, c.slam + 5)} fill={false} spread={0.8} />
          {f < c.morph[0] ? <Ink panel="p01" groups={["trophy"]} sw={sw} d={seg(f, c.trophy[0], c.trophy[1])} fill={false} />
            : f < c.morph[1] ? <Morph from={strokesOf("p01", ["trophy"]).map((st) => st.p)} to={boxLines(boxAt[0], boxAt[1], 0.84)} t={m} sw={sw} />
              : <Box x={boxAt[0]} y={boxAt[1] + 5 * ring(f, c.land, 8, 5)} s={0.84} sw={sw} squash={0.12 * swell(f, c.land, 1.5)} />}
        </Place>
      </g>
      <rect x={0} y={1486} width={W} height={100} fill="url(#toWhiteDown)" /><rect x={0} y={1584} width={W} height={340} fill="#fff" />
    </Shot>
  );
};

/** 02 — the one who works well gets the boxes; the other one whistles */
export const S02: React.FC<{ f: number }> = ({ f }) => {
  const c = T.s02, s = 1.9, sw = LINE / s;
  // where the boxes land (panel pixels of panel 2): a column behind him on the left, one in front on the right
  const slots: [number, number, number, boolean][] = [[-38, 555, 3, false], [160, 557, -3, true], [-35, 504, -2, false], [-40, 453, 4, false], [164, 506, 2, true], [-36, 402, -3, false], [158, 455, -4, true], [-39, 351, 2, false]];
  const worry = step(f, c.worry, 3), panic = step(f, c.boxes[5], 4);
  const box = (i: number) => {
    const [x, y, rot] = slots[i], dr = drop(f, c.boxes[i], 150, 6);
    if (!dr.on) return null;
    const above = c.boxes.reduce((n, at, k) => n + (k > i && slots[k][3] === slots[i][3] ? swell(f, at, 1.5) : 0), 0);     // a box under a fresh one gets pressed
    return <Box key={i} x={x} y={y + dr.dy + above * 2.5} rot={rot + (1 - seg(f, c.boxes[i] - 6, c.boxes[i])) * (i % 2 ? 14 : -14)} s={0.85} sw={sw} opacity={dr.opacity} squash={dr.squash + above * 0.03} />;
  };
  const rock = Math.sin((f - 90) * 0.11) * 1.6;
  return (
    <Shot f={f} i={1} hits={c.boxes} power={4}>
      <Place x={200} y={496} s={s}>
        {slots.map((sl, i) => (sl[3] ? null : box(i)))}
        <Ink panel="p02" groups={["sparks"]} sw={sw} d={seg(f, 100, 106)} erase={seg(f, c.boxes[0], c.boxes[0] + 5)} fill={false} spread={0.8} />
        <Ink panel="p02" groups={["man", "eyes", "mouth"]} sw={sw} d={seg(f, c.draw[0], c.draw[1])} hide={(st) => st.g === "mouth" && worry > 0.5}
          move={(st) => (st.g === "eyes" ? `translate(${-1.8 * worry + 2.9 * panic} ${0.4 * worry})` : undefined)} />
        {worry > 0.5 ? <path d={panic > 0.5 ? "M 93 217.5 Q 97 213 101 216.5 Q 105 219.5 109 215.5" : "M 94 216 L 108 215"} fill="none" stroke={INK} strokeWidth={sw} strokeLinecap="round" strokeLinejoin="round" /> : null}
        {f >= c.boxes[4] ? <Drop x={131} y={mix(176, 196, smooth(seg(f, c.boxes[4], c.boxes[4] + 22)))} rot={-8} s={0.8 * step(f, c.boxes[4], 2)} sw={sw} /> : null}
        {slots.map((sl, i) => (sl[3] ? box(i) : null))}
      </Place>
      <Place x={223} y={496} s={s}>
        <g transform={`rotate(${rock} 270 440)`}><Ink panel="p02" groups={["sitter"]} sw={sw} d={seg(f, c.draw[0] + 4, c.draw[1] + 4)} /></g>
        {[0, 1].map((k) => {
          const t0 = 104 + k * 38, u = seg(f, t0, t0 + 44);
          return u > 0 && u < 1 ? <Note key={k} x={292 + 16 * u + 5 * Math.sin(u * 7)} y={196 - 58 * u} rot={-8 + 14 * Math.sin(u * 5)} s={0.95} sw={sw} two={k === 0} d={seg(f, t0, t0 + 6)} opacity={1 - smooth(seg(u, 0.7, 1))} /> : null;
        })}
      </Place>
    </Shot>
  );
};

/** 03 — every task he ticks off puts more on his desk */
export const S03: React.FC<{ f: number }> = ({ f }) => {
  const c = T.s03, s = 2.3, sw = LINE / s;
  const rows = [62, 110, 158, 206, 254, 302];
  const boxAt = [184, 187, 190, c.newBoxes[0], c.newBoxes[1], c.newBoxes[2]];
  const sway = c.slabs.reduce((n, at) => n + ring(f, at, 10, 9), 0);
  return (
    <Shot f={f} i={2} hits={c.slabs} power={2.2}>
      <Place x={166} y={594} s={s}>
        <g transform={`translate(0 ${0.7 * Math.sin(f * 0.8) * seg(f, 194, 200)})`}><Ink panel="p03" groups={["man"]} sw={sw} d={seg(f, c.draw[0], c.draw[1])} /></g>
        <Ink panel="p03" groups={["papers"]} sw={sw} d={seg(f, c.draw[0] + 6, c.draw[1] + 4)} order="bottom" />
        {c.slabs.map((at, i) => {
          const dr = drop(f, at, 46, 5);
          if (!dr.on) return null;
          const lean = -0.09 * i * i + sway * i * 0.22;
          return <Slab key={i} x={275 + (rnd(i, 3) - 0.5) * 9 + lean} y={324 - i * 14.3 + dr.dy} rot={(rnd(i, 5) - 0.5) * 3 + sway * 0.25} wide={94 + rnd(i, 7) * 9} sw={sw} opacity={dr.opacity} squash={dr.squash * 0.8} />;
        })}
        {rows.map((y, i) => (
          <Check key={i} x={40} y={y} sw={sw} box={seg(f, boxAt[i], boxAt[i] + 6)} tick={i < c.checks.length ? seg(f, c.checks[i], c.checks[i] + 5) : 0} s={1 + (i < c.checks.length ? 0.14 * swell(f, c.checks[i] + 3, 2) : 0)} />
        ))}
        {f >= 248 ? <Drop x={182} y={mix(222, 240, smooth(seg(f, 248, 268)))} rot={12} s={0.8 * step(f, 248, 2)} sw={sw} /> : null}
      </Place>
    </Shot>
  );
};
