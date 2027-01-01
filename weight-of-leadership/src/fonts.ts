import { continueRender, delayRender, staticFile } from "remotion";

let ready: Promise<void> | null = null;
const one = (n: string, w: number, tries = 4): Promise<FontFace> =>
  Promise.race([
    new FontFace("Pretendard", `url(${staticFile(`fonts/Pretendard-${n}.woff2`)}) format("woff2")`, { weight: String(w) }).load(),
    new Promise<FontFace>((_, no) => setTimeout(() => no(new Error(`font ${n}: no answer`)), 5000)),
  ]).catch((e) => { if (tries <= 1) throw e; return one(n, w, tries - 1); });
/** no frame is rendered before Pretendard is there */
export const loadFonts = (): Promise<void> => {
  if (ready) return ready;
  if (typeof document === "undefined") return (ready = Promise.resolve());
  const h = delayRender("fonts", { retries: 3, timeoutInMilliseconds: 26000 });
  ready = Promise.all([one("ExtraBold", 800), one("Black", 900)]).then((fs) => { fs.forEach((f) => (document.fonts as unknown as { add: (f: FontFace) => void }).add(f)); continueRender(h); });
  return ready;
};
