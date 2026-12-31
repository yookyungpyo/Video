/** 25 s at 30 fps = 750 frames. Where each scene begins (global frames), and the moments other parts hang on. */
export const FPS = 30, TOTAL = 750, W = 1080, H = 1920;
export const S = { s1: 0, s2: 60, s3: 105, s4: 165, s5: 225, s6: 285, s7: 375, s8: 435, s9: 555, s10: 615, end: 750 };
export const T = { hit: 201, splash: 243, awake: 262, launch: 362, nothing: 498, fold: [566, 575, 584, 593], throw: 646, impact: 654 };
/** one storyboard panel is 290 px wide */
export const K = W / 290;
