import React from "react";
import { Img, staticFile } from "remotion";

/** A very fine paper grain over everything (about 3 %): scripts/paper.py makes it once, with a fixed seed. */
export const PaperTexture: React.FC = () => <Img src={staticFile("paper.png")} style={{ position: "absolute", inset: 0, width: "100%", height: "100%", mixBlendMode: "multiply" }} />;
