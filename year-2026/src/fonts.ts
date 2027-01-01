import { continueRender, delayRender, staticFile } from "remotion";

const WEIGHTS: [string, number][] = [["Medium", 500], ["SemiBold", 600], ["Bold", 700], ["ExtraBold", 800], ["Black", 900]];
let ready: Promise<void> | null = null;
const one = (n: string, w: number, tries = 4): Promise<FontFace> =>
  Promise.race([
    new FontFace("Pretendard", `url(${staticFile(`fonts/Pretendard-${n}.woff2`)}) format("woff2")`, { weight: String(w) }).load(),
    new Promise<FontFace>((_, no) => setTimeout(() => no(new Error(`font ${n}: no answer`)), 5000)),
  ]).catch((e) => { if (tries <= 1) throw e; return one(n, w, tries - 1); });
/** the frames wait until every weight of Pretendard is there: no frame is ever set in a fallback face.
 *  A load that does not answer within 5 s is asked for again; a frame whose fonts still do not come is rendered again.
 *  Returns a promise that resolves once the faces are in the document (layout can be measured from then on). */
export const loadFonts = (): Promise<void> => {
  if (ready) return ready;
  if (typeof document === "undefined") return (ready = Promise.resolve());
  const h = delayRender("fonts", { retries: 3, timeoutInMilliseconds: 26000 });
  ready = Promise.all(WEIGHTS.map(([n, w]) => one(n, w))).then((fs) => { fs.forEach((f) => (document.fonts as unknown as { add: (f: FontFace) => void }).add(f)); continueRender(h); });
  return ready;
};
