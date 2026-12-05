import React from "react";
import { Img, staticFile } from "remotion";
import { H, W } from "../theme";

/** Fine film grain over the whole frame, changing every two frames — just enough to take the digital edge off. */
export const Grain: React.FC<{ g: number; strength?: number }> = ({ g, strength = 0.2 }) => {
  const k = Math.floor(g / 2);
  const plate = k % 4;
  const sx = Math.floor(k / 4) % 2 ? -1 : 1;
  const sy = Math.floor(k / 8) % 2 ? -1 : 1;
  return (
    <>
      {[0, 1, 2, 3].map((i) => (
        <Img key={i} src={staticFile(`textures/grain-${i + 1}.png`)} style={{ position: "absolute", left: 0, top: 0, width: W, height: H, mixBlendMode: "overlay", opacity: i === plate ? strength : 0, transform: `scale(${sx}, ${sy})` }} />
      ))}
    </>
  );
};
