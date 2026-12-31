export const W = 1080, H = 1920;
/** everything that has to be read stays in this box: nothing in the top 350 px (Reels header), none in the bottom 330 (caption), none in the right 150 (buttons) */
export const BOX = { x: 80, y: 372, w: 850, bottom: 1570 };
export type Theme = { bg: string; ink: string; dim: string; soft: string; accent: string; onAccent: string; card: string };
export const CLAUDE: Theme = { bg: "#F3EEE4", ink: "#1B1A17", dim: "rgba(27,26,23,0.64)", soft: "rgba(27,26,23,0.13)", accent: "#D2603A", onAccent: "#FFF8F0", card: "#FFFDF8" };
export const GPT: Theme = { bg: "#0C1311", ink: "#F1F5F2", dim: "rgba(241,245,242,0.68)", soft: "rgba(241,245,242,0.16)", accent: "#21C68B", onAccent: "#06130E", card: "#141D1A" };
export const FONT = "Pretendard, sans-serif";
