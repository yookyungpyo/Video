import { Easing, interpolate, staticFile } from "remotion";

// Design system: matte clay characters on a light warm grey, lime as the only colour. Text is dark; lime carries it as a marker.
export const W = 1080, H = 1920, FPS = 30;
export const LIME = "#DCE600", HI = "#F4FF00", TEXT = "#252525", SUB = "#888888", SMOKE = "#BDBDBD", CHAR = "#FAF8F3";
export const KR = "Pretendard, sans-serif";
/** the backdrop of the eight pictures, continued over the whole screen (measured at their edges, top to bottom) */
export const CANVAS = "linear-gradient(180deg, #E7DCDD 0%, #E6DBDC 36.5%, #E9DEDF 46.5%, #EAE0E0 61.5%, #EDE3E3 71.5%, #F1E6E5 86.5%, #F2E7E6 100%)";
export const BACK = "233,224,224";               // the same grey as an rgb triple, for veils

// Instagram: nothing but background in the top 350 px and the bottom 330 px, no text right of x 930.
export const SAFE = { top: 356, bottom: 1590, left: 96, right: 930 };
// The screen: words on top (y 372–700), the picture below (a scene shown whole fills this box, y 664–1591).
export const TX = 96;
export const PIC = { x: 110, y: 664, w: 820 };
/** the picture is only seen between the words and the bottom safe line (y 1590) */
export const WINDOW = "linear-gradient(to bottom, transparent 0px, transparent 632px, #000 704px, #000 1545px, transparent 1591px)";
export const PCX = PIC.x + PIC.w / 2;
/** free flames and rings stop at the bottom safe line too */
export const FLOOR = "linear-gradient(to bottom, #000 0px, #000 1548px, transparent 1598px)";

const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
export const linear = (t: number) => t;
export const easeOut = Easing.out(Easing.cubic);
export const easeIn = Easing.in(Easing.cubic);
export const easeInOut = Easing.inOut(Easing.cubic);
export const easeExpo = Easing.out(Easing.exp);
export const easeSine = Easing.inOut(Easing.sin);
/** 0 → 1 between frames a and b */
export const ramp = (g: number, a: number, b: number, ease: (t: number) => number = linear) => interpolate(g, [a, b], [0, 1], { ...clamp, easing: ease });
/** a pulse that jumps to 1 on frame `at` and dies away over `len` frames */
export const hit = (g: number, at: number, len = 12) => (g >= at ? 1 - ramp(g, at, at + len, easeOut) : 0);
export const mix = (a: number, b: number, t: number) => a + (b - a) * t;
/** soft, springy arrival: 0 before `at`, overshoots a little, settles on 1 */
export const spring = (g: number, at: number, amount = 0.22, speed = 1) => { const k = (g - at) * speed; return k < 0 ? 0 : Math.min(1, 0.35 + k / 3.5) * (1 + amount * Math.exp(-k / 4.2) * Math.cos(k * 0.85)); };
/** the wobble alone: swings and dies away (for things that are already there) */
export const wobble = (g: number, at: number, speed = 1) => { const k = (g - at) * speed; return k < 0 ? 0 : Math.exp(-k / 4.5) * Math.cos(k * 0.9); };
/** a repeatable random number 0–1 for an integer */
export const rnd = (i: number) => { const x = Math.sin(i * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };
/** a value that moves through key frames: [[frame, value], …], eased between each pair */
export const track = (g: number, keys: [number, number][], ease: (t: number) => number = easeInOut) => {
  if (g <= keys[0][0]) return keys[0][1];
  for (let i = 1; i < keys.length; i++) if (g <= keys[i][0]) return mix(keys[i - 1][1], keys[i][1], ramp(g, keys[i - 1][0], keys[i][0], ease));
  return keys[keys.length - 1][1];
};

const pre = (w: number, f: string) => `@font-face { font-family: 'Pretendard'; font-weight: ${w}; src: url('${staticFile(`fonts/Pretendard-${f}.woff2`)}') format('woff2'); }`;
export const fontCss = [pre(500, "Medium"), pre(600, "SemiBold"), pre(700, "Bold"), pre(800, "ExtraBold")].join("\n");
