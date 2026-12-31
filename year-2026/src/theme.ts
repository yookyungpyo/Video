export const W = 1080, H = 1920;
/** everything that has to be read stays in this box: nothing in the top 350 px (Reels header), none in the bottom 330 (caption), none in the right 150 (buttons) */
export const BOX = { x: 80, y: 372, w: 850, bottom: 1570 };
export type Theme = { bg: string; ink: string; dim: string; soft: string; accent: string; onAccent: string; card: string };
/** with photographs behind the type both halves are dark: Claude's warm (brown-black, coral), GPT's cool (green-black, green) */
export const CLAUDE: Theme = { bg: "#1B1310", ink: "#F7F0E7", dim: "rgba(247,240,231,0.76)", soft: "rgba(247,240,231,0.18)", accent: "#F2895C", onAccent: "#1B1310", card: "#2A1F1A" };
export const GPT: Theme = { bg: "#0A1210", ink: "#F1F5F2", dim: "rgba(241,245,242,0.76)", soft: "rgba(241,245,242,0.18)", accent: "#27D095", onAccent: "#06130E", card: "#141D1A" };
export const FONT = "Pretendard, sans-serif";
