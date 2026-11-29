import React from "react";
import { Img, staticFile } from "remotion";
import { H, IVORY, W, rand } from "../theme";

/** Coarse film grain over the whole frame, changing every two frames, with the odd scratch and speck of dust. */
export const Grain: React.FC<{ g: number }> = ({ g }) => {
  const k = Math.floor(g / 2);
  const plate = k % 4;
  const sx = Math.floor(k / 4) % 2 ? -1 : 1;
  const sy = Math.floor(k / 8) % 2 ? -1 : 1;
  const marks: React.ReactNode[] = [];
  for (let s = 0; s < 2; s++) {
    if (rand(k * 3.1 + s * 17) < 0.22) {
      const x = rand(k * 7.7 + s) * W;
      const top = rand(k * 1.3 + s) * H * 0.6;
      marks.push(<div key={`l${s}`} style={{ position: "absolute", left: x, top, width: 2, height: 200 + rand(k * 2.9 + s) * 900, background: IVORY, opacity: 0.1 }} />);
    }
    if (rand(k * 4.3 + s * 5) < 0.3) {
      const d = 3 + rand(k * 6.1 + s) * 6;
      marks.push(<div key={`d${s}`} style={{ position: "absolute", left: rand(k * 8.3 + s) * W, top: rand(k * 9.1 + s) * H, width: d, height: d * (0.6 + rand(k + s)), borderRadius: "50%", background: s ? IVORY : "#000", opacity: 0.35 }} />);
    }
  }
  return (
    <>
      {[0, 1, 2, 3].map((i) => (
        <Img key={i} src={staticFile(`textures/grain-${i + 1}.png`)} style={{ position: "absolute", left: 0, top: 0, width: W, height: H, mixBlendMode: "overlay", opacity: i === plate ? 0.42 : 0, transform: `scale(${sx}, ${sy})` }} />
      ))}
      {marks}
    </>
  );
};
