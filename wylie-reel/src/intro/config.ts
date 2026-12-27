// ─────────────────────────────────────────────────────────────
// "접힌 자국만큼, 더 멀리" 와일리 컨버전스본부 2027 사업계획발표 인트로 (가로 16:9, 60초, 내레이션 없음)
// 노란 비행기는 우리의 생각이고, 다른 색 비행기들은 동료다.
// 제목, 자막, 비행 경로, 카메라, 빛, 소리는 모두 이 파일에서 수정합니다. 시간 단위: 프레임 (30fps)
// 음악은 한 박이 25프레임(72BPM)입니다. 장면이 바뀌는 프레임을 25의 배수에 맞춰 두었습니다.
// 좌표(m): x는 역 쪽이 -, 와일리 정면 가운데가 0. y는 높이(1층 바닥 0, 4층 바닥 11.7). z는 도로 쪽이 +
// ─────────────────────────────────────────────────────────────
import type { Hour } from "../real/sky";

export const INTRO = { id: "WylieIntro", width: 1920, height: 1080, fps: 30, durationInFrames: 1800 };

/** 화면. samples: 한 장을 겹쳐 그리는 횟수(많을수록 매끈하고 느리다), haze: 먼 곳이 뿌연 정도 */
export const LOOK = { samples: 8, haze: 0.0008 };

/** 제목. sub: 위에 작게 넣는 발표 이름(빈 글자면 없음), from~to 보이는 동안. enabled: false 면 뜨지 않습니다 */
export const TITLE = { enabled: true, year: "2027", name: "컨버전스", sub: "와일리 컨버전스본부 사업계획발표", from: 1600, to: 1692, left: 968, top: 144, yearSize: 248, nameSize: 159, subSize: 54 };
/** 마지막 문구. 이 화면에 멈춘 채 발표로 넘어갑니다. at: 줄마다 뜨는 프레임, **강조** = 노란 형광펜 */
export const ENDING = { enabled: true, lines: ["Redesign!", "**Go Great**"], at: [1700, 1725], left: 968, top: 170, size: 178 };

/** 자막: **강조** = 노란 형광펜, \n = 줄바꿈 */
export type Line = { text: string; from: number; to: number; dark?: boolean };
export const LINES: Line[] = [
  { text: "2006년, **작은 생각 하나**로\n시작했습니다.", from: 22, to: 160 },
  { text: "될까, 안 될까.", from: 200, to: 300 },
  { text: "**접을까** 했던 날도 있었습니다.", from: 304, to: 414 },
  { text: "그때마다, **돌아올 곳**이 있었습니다.", from: 450, to: 574 },
  { text: "**다 같이** 모여 나누고,", from: 610, to: 742 },
  { text: "**둘러앉아** 부딪히고,", from: 764, to: 888 },
  { text: "**지우고 다시** 그리며,\n우리가 되었습니다.", from: 912, to: 1040 },
  { text: "늦어도, **문을 잡고**\n기다려 주었습니다.", from: 1128, to: 1250 },
  { text: "수없이 펴고, **다시** 접었습니다.", from: 1344, to: 1436 },
  { text: "**접힌 자국**만큼, 더 멀리 납니다.", from: 1442, to: 1536 },
];
export const LINE_BOX = { left: 112, top: 92, size: 92, lineHeight: 1.3 };

/** 장면. from~to 그리는 구간, fade 앞 장면과 겹쳐 넘어가는 길이. photo: 실제 사진 이름(public/photos/, 저장소에는 올리지 않는다).
 *  사진 파일이 없으면 그 자리는 3D 장면이 대신한다 */
export type Shot = "start" | "street" | "table" | "sofa" | "wall" | "lift" | "past" | "dawn"; // past: 지난 발표와 단체 사진 위를 난다
export type Layer = { shot: Shot; from: number; to: number; fade: number; photo?: string; zoom?: [number, number, number, number] };
/** zoom: [처음 배율, 끝 배율, 당겨 보는 곳 x(0~1), y(0~1)] */
export const LAYERS: Layer[] = [
  { shot: "start", from: 0, to: 184, fade: 0 },
  { shot: "street", from: 170, to: 752, fade: 14 }, // 비 오는 거리 → 라운지에 도착
  { shot: "street", from: 604, to: 632, fade: 14, photo: "all-1" },
  { shot: "street", from: 620, to: 654, fade: 12, photo: "all-2" },
  { shot: "street", from: 642, to: 676, fade: 12, photo: "all-3" },
  { shot: "street", from: 664, to: 700, fade: 12, photo: "all-4" },
  { shot: "street", from: 688, to: 724, fade: 12, photo: "all-5" },
  { shot: "street", from: 712, to: 764, fade: 12, photo: "all-6" },
  { shot: "table", from: 750, to: 862, fade: 14 },
  { shot: "table", from: 800, to: 838, fade: 12, photo: "team-1", zoom: [1.0, 1.05, 0.5, 0.5] },
  { shot: "table", from: 826, to: 864, fade: 12, photo: "team-2", zoom: [1.0, 1.05, 0.5, 0.5] },
  { shot: "sofa", from: 850, to: 912, fade: 14 },
  { shot: "wall", from: 898, to: 1066, fade: 14 },
  { shot: "lift", from: 1052, to: 1536, fade: 14 }, // 엘리베이터 → 4층 책상까지 한 번에
  { shot: "past", from: 1520, to: 1552, fade: 14, photo: "past-1", zoom: [1.0, 1.04, 0.35, 0.5] }, // 함께한 해들이 지나가고
  { shot: "past", from: 1541, to: 1573, fade: 11, photo: "past-2", zoom: [1.0, 1.04, 0.4, 0.55] },
  { shot: "past", from: 1562, to: 1604, fade: 11, photo: "group", zoom: [1.0, 1.05, 0.5, 0.5] },
  { shot: "dawn", from: 1588, to: 1800, fade: 16 }, // 단체 사진이 아침 하늘로 바뀐다
];

/** 비행 경로 [x, y, z, 지나는 프레임(생략 가능)] */
export type Way = [number, number, number, number?];
export const PATHS: Record<string, { way: Way[]; moving: [boolean, boolean] }> = {
  // 어두운 지하철 계단 → 빛
  start: { moving: [true, true], way: [[-112.0, -3.95, 14.7, 0], [-109.4, -2.55, 14.62, 40], [-106.2, -0.75, 14.78], [-103.2, 0.95, 14.7, 88], [-100.2, 2.0, 14.5], [-96.8, 2.7, 14.3, 122], [-91, 3.3, 14.0], [-84, 3.7, 13.7, 184]] },
  // 비와 맞바람 → 불 켜진 라운지의 긴 탁자
  street: { moving: [true, false], way: [[-66, 4.0, 13.2, 168], [-56, 3.9, 13.2], [-44, 3.6, 13.1, 236], [-30, 3.3, 12.9], [-17, 2.9, 12.7, 330], [-6, 2.3, 12.8], [1.2, 1.9, 12.5], [4, 1.65, 10.4], [4.4, 1.55, 7, 436], [4.0, 1.5, 5.0], [2.6, 1.5, 3.0], [0.2, 1.62, 1.4], [-2.8, 1.72, 0.6], [-5.4, 1.45, 0.42], [-7.0, 0.94, 0.4], [-7.55, 0.752, 0.4, 562]] },
  // 라운지를 천천히 돈다 (사진 위로 겹쳐 보이는 구간)
  lounge: { moving: [false, true], way: [[-7.55, 0.752, 0.4, 600], [-7.2, 1.15, 0.1], [-6.8, 1.7, -0.5, 636], [-6.4, 1.95, -1.2], [-6.0, 2.02, -1.9, 682], [-5.5, 2.0, -1.95], [-5.1, 1.96, -1.2], [-5.2, 1.95, -0.5, 724], [-5.6, 1.85, 0.2], [-5.9, 1.65, 1.2, 764]] },
  table: { moving: [true, true], way: [[-5.9, 1.65, 1.2, 750], [-6.2, 1.6, 1.7], [-7.0, 1.55, 1.7], [-7.6, 1.45, 0.9], [-7.62, 1.4, -0.1, 804], [-7.3, 1.6, -0.9], [-6.6, 1.77, -1.25], [-5.8, 1.7, -1.0, 862]] },
  sofa: { moving: [true, true], way: [[-0.8, 1.35, -0.4, 848], [-2.1, 1.2, -0.55], [-3.4, 1.12, -1.1], [-4.1, 1.15, -2.0], [-3.6, 1.3, -2.8], [-2.3, 1.5, -2.9, 914]] },
  wall: { moving: [true, true], way: [[3.6, 1.95, -7.4, 896], [4.9, 1.9, -6.9], [5.5, 1.75, -5.8], [5.3, 1.6, -4.9, 952], [4.8, 1.42, -4.65], [4.55, 1.36, -5.2], [5.0, 1.4, -5.9, 994], [5.35, 1.42, -5.6], [5.15, 1.36, -5.15], [4.8, 1.3, -4.9, 1066]] },
  // 뒤처졌다가, 다시 열린 문으로 들어간다. 칸 안에서는 PATH의 y에 칸 높이를 더한다
  late: { moving: [true, false], way: [[1.6, 1.25, -2.0, 1052], [2.4, 1.0, -2.3], [3.4, 0.95, -2.72], [4.5, 1.08, -2.78, 1112], [5.3, 1.0, -2.6], [6.1, 1.08, -2.52, 1150], [6.8, 1.22, -2.58], [7.42, 1.28, -2.62, 1180]] },
  office: { moving: [false, false], way: [[7.42, 12.98, -2.62, 1252], [6.4, 13.02, -2.62], [4.6, 13.05, -2.5], [2.4, 13.0, -2.25], [0.4, 12.92, -2.2], [-1.0, 12.82, -2.45], [-2.05, 12.7, -2.5], [-2.44, 12.54, -2.05], [-2.45, 12.462, -1.5, 1338]] },
  leave: { moving: [false, true], way: [[-2.45, 12.462, -1.5, 1486], [-2.47, 12.6, -0.9], [-2.6, 13.1, 0.9], [-3.0, 13.6, 4.2, 1530], [-3.1, 13.45, 8.2], [-3.0, 13.6, 12, 1552]] },
  past: { moving: [true, true], way: [[-8.6, 28, 52, 1516], [-4.4, 30.6, 42], [-1.4, 36, 32], [-2.6, 38.1, 24], [-5.5, 39.4, 14, 1604]] },
  dawn: { moving: [true, false], way: [[-3.1, 13.4, 7.6, 1522], [-1.6, 14.0, 11.5], [2.8, 17.6, 16.5], [7.2, 23.8, 18.5], [10.2, 30, 18], [16.4, 34.6, 16.5], [25, 36.8, 14], [36, 37.9, 12], [45.5, 39.4, 10, 1800]] }, // 제목을 가리지 않게 위로 돌아 넘어간다
};

/** 노란 비행기 [프레임, 값]. size 크기, crumple 구겨짐, droop 젖어 처진 날개, wet 젖어 어두워진 정도 */
export const HERO: Record<"size" | "crumple" | "droop" | "wet", [number, number][]> = {
  size: [[0, 0.42], [90, 0.6], [180, 0.85], [330, 0.8], [436, 0.55], [562, 0.36], [1052, 0.34], [1112, 0.32], [1182, 0.25], [1300, 0.26], [1486, 0.26], [1510, 0.42], [1536, 0.42], [1560, 1.5], [1600, 1.9]],
  crumple: [[0, 0.04], [190, 0.06], [260, 0.24], [330, 0.42], [430, 0.62], [900, 0.5], [1186, 0.5], [1236, 0.1], [1330, 0.08], [1524, 0.1]],
  droop: [[190, 0], [300, 0.5], [430, 1.05], [606, 1.0], [700, 0.7], [1186, 0.8], [1200, 0.52], [1204, 0.52], [1218, 0.24], [1222, 0.24], [1238, 0]],
  wet: [[186, 0], [260, 0.7], [430, 1], [562, 0.9], [640, 0.3], [1186, 0.3], [1236, 0.05], [1330, 0]],
};
/** 맞바람: 비행기가 밀려나는 거리(m) */
export const GUST: [number, number][] = [[214, 0], [240, 2.0], [262, 0.5], [286, 2.6], [312, 1.0], [336, 3.0], [372, 0.6], [400, 1.4], [424, 0]];
/** 비의 세기 */
export const RAIN: [number, number][] = [[150, 0], [186, 0.5], [230, 1], [562, 1], [606, 0.7], [750, 0]];

/** 4층 책상에서 접었다 편다 [프레임, 접힌 정도(3 비행기, 0 펼친 종이)]. SHEETS: 몇 번째 종이 그림인지 */
export const FOLD: [number, number][] = [[1344, 3], [1364, 0], [1376, 0], [1394, 3], [1400, 3], [1414, 0], [1422, 0], [1438, 3], [1444, 3], [1454, 0.9], [1458, 0.9], [1470, 3]];
export const SHEETS: [number, number][] = [[1342, 1], [1397, 2], [1441, 3]];
/** 구겨 버린 종이가 늘어나는 프레임 */
export const WADS = [1379, 1398, 1409, 1425, 1441, 1447, 1459];

/** 엘리베이터 [프레임, 값]. open 문 열림, y 칸 높이 */
export const RIDE: Record<"open" | "y", [number, number][]> = {
  open: [[1052, 1], [1090, 1], [1116, 0.2], [1121, 0.17], [1124, 0.2], [1142, 1], [1172, 1], [1196, 0], [1242, 0], [1266, 1]],
  y: [[1196, 0], [1240, 11.7]],
};
/** 층 표시가 바뀌는 프레임 */
export const FLOORS: [number, number][] = [[0, 1], [1208, 2], [1220, 3], [1232, 4]];

/** 멈춰 서서 보는 카메라. pos 위치, look 바라보는 점, track 바라보는 점을 비행기 쪽으로 당기는 정도 */
export type Still = { f: number; pos: [number, number, number]; look: [number, number, number]; track: number; fov: number };
/** 라운지 사진과 같은 자리에서 본 구도 */
const ROOM = { pos: [-0.75, 1.5, -0.3] as [number, number, number], look: [-8.95, 1.06, -0.3] as [number, number, number], track: 0, fov: 30 };
export const CAMS: Record<string, Still[]> = {
  street: [{ f: 548, pos: [-5.75, 1.5, 1.35], look: [-7.75, 0.84, 0.3], track: 0.4, fov: 38 }, { f: 572, pos: [-5.65, 1.5, 1.3], look: [-7.75, 0.84, 0.28], track: 0.4, fov: 38 }, { f: 610, ...ROOM }, { f: 764, ...ROOM }],
  table: [{ f: 750, ...ROOM, fov: 28.5 }, { f: 862, pos: [-3.9, 1.62, 0.5], look: [-7.8, 0.92, 0.05], track: 0.12, fov: 33 }],
  sofa: [{ f: 848, pos: [0.35, 1.55, 0.35], look: [-3.75, 0.7, -2.15], track: 0.08, fov: 38 }, { f: 914, pos: [-0.2, 1.48, 0.05], look: [-3.75, 0.72, -2.15], track: 0.08, fov: 37 }],
  wall: [{ f: 896, pos: [2.2, 1.66, -5.75], look: [6.66, 1.66, -5.6], track: 0, fov: 40 }, { f: 1012, pos: [2.75, 1.64, -5.65], look: [6.66, 1.67, -5.52], track: 0, fov: 39 }, { f: 1066, pos: [2.35, 1.5, -4.4], look: [6.66, 1.35, -3.1], track: 0, fov: 42 }],
  // 칸 안 → (4층) 비행기를 따라 나가 책상 곁으로
  lift: [
    { f: 1052, pos: [8.5, 1.4, -2.6], look: [5, 1.24, -2.6], track: 0, fov: 60 }, { f: 1120, pos: [8.46, 1.4, -2.6], look: [5, 1.25, -2.6], track: 0, fov: 57 }, { f: 1196, pos: [8.5, 1.38, -2.6], look: [5, 1.3, -2.6], track: 0.0, fov: 60 }, { f: 1240, pos: [8.46, 1.4, -2.6], look: [5, 1.32, -2.6], track: 0, fov: 58 },
    { f: 1262, pos: [8.2, 1.42, -2.6], look: [4.4, 1.22, -2.62], track: 0, fov: 55 }, { f: 1300, pos: [2.6, 1.5, -2.7], look: [-2.2, 0.9, -2.0], track: 0.5, fov: 44 }, { f: 1340, pos: [-1.05, 1.36, -0.75], look: [-2.5, 0.76, -1.45], track: 0.3, fov: 42 }, { f: 1440, pos: [-1.2, 1.42, -0.95], look: [-2.45, 0.76, -1.42], track: 0, fov: 42 },
    { f: 1476, pos: [-1.55, 1.36, -2.5], look: [-2.5, 0.9, -0.6], track: 0, fov: 45 }, { f: 1492, pos: [-1.75, 1.36, -2.8], look: [-2.54, 1.05, 0.4], track: 0.1, fov: 46 }, { f: 1540, pos: [-1.95, 1.72, -0.9], look: [-2.9, 1.65, 6], track: 0.4, fov: 46 },
  ],
  past: [{ f: 1516, pos: [0, 30, 70], look: [0, 30, 0], track: 0, fov: 32 }, { f: 1604, pos: [0, 30, 70], look: [0, 30, 0], track: 0, fov: 32 }],
  dawn: [{ f: 1522, pos: [-3, 19.4, 86], look: [18, 18.0, 0], track: 0, fov: 32 }, { f: 1800, pos: [-7.5, 20.2, 77], look: [19.4, 18.9, 0], track: 0, fov: 32 }],
};
/** 뒤따르는 카메라. lag 비행기보다 뒤처진 거리(m), off 경로에서 비킨 거리, look 비행기에서 비켜 보는 거리 */
export type Chase = { f: number; lag: number; off: [number, number, number]; look: [number, number, number]; fov: number };
export const CAM_START: Chase[] = [
  { f: 0, lag: 0.7, off: [0, 0.16, 0.3], look: [2.2, 1.1, 0], fov: 50 },
  { f: 26, lag: 2.1, off: [-0.05, 0.12, 0.35], look: [2.2, 1.1, 0], fov: 50 },
  { f: 90, lag: 2.9, off: [0, 0.1, 0.4], look: [2.6, 1.0, 0], fov: 50 },
  { f: 184, lag: 4.6, off: [0, 0.35, 1.2], look: [3.2, 0.7, -0.1], fov: 48 },
];
export const CAM_STREET: Chase[] = [
  { f: 168, lag: 4.8, off: [0, 0.5, 1.5], look: [2.6, 0.5, -0.1], fov: 48 },
  { f: 226, lag: 4.2, off: [0, 0.25, 1.3], look: [1.4, 0.2, -0.1], fov: 46 },
  { f: 300, lag: 4.4, off: [0, 0.2, 1.3], look: [0.8, 0.1, -0.2], fov: 45 },
  { f: 352, lag: 5.0, off: [0, 0.3, 0.7], look: [1.4, 0.2, -0.8], fov: 47 },
  { f: 404, lag: 5.2, off: [-1.4, 0.2, 0.9], look: [-1.4, 0, -2.2], fov: 52 },
  { f: 432, lag: 4.9, off: [-1.1, 0.1, 1.3], look: [-1.2, -0.1, -2.0], fov: 54 },
  { f: 452, lag: 4.7, off: [0.05, 0.08, 0.2], look: [-0.9, -0.12, -1.4], fov: 53 }, // 열린 현관으로 따라 들어간다
  { f: 476, lag: 4.4, off: [0.0, 0.15, 0.0], look: [-1.2, -0.15, -0.8], fov: 50 },
  { f: 520, lag: 4.4, off: [0.2, 0.1, 0.0], look: [-1.2, -0.2, -0.2], fov: 40 },
];

/** 시간대 [프레임, 시간대]. 사이는 부드럽게 바뀐다 (한낮 → 노을 → 저녁 → 해돋이 → 아침) */
const DAY: Hour = { sun: [-0.5, 0.74, 0.42], beam: "#fff0d9", power: 7.2, zenith: [0.09, 0.25, 0.62], middle: [0.21, 0.45, 0.86], horizon: [0.66, 0.8, 0.95], warm: [0.78, 0.85, 0.93], lit: [1.75, 1.7, 1.62], shade: [0.6, 0.67, 0.79], haze: [0.76, 0.84, 0.92], world: 1, lamp: 0, exposure: 1 };
const GOLD: Hour = { sun: [-0.66, 0.33, 0.69], beam: "#ffc684", power: 6.2, zenith: [0.1, 0.2, 0.46], middle: [0.3, 0.42, 0.66], horizon: [0.84, 0.7, 0.54], warm: [1.25, 0.82, 0.45], lit: [1.7, 1.25, 0.86], shade: [0.5, 0.47, 0.56], haze: [0.85, 0.72, 0.56], world: 0.8, lamp: 0.25, exposure: 1.02 };
const SUNSET: Hour = { sun: [-0.72, 0.13, 0.68], beam: "#ff9048", power: 3.6, zenith: [0.06, 0.1, 0.27], middle: [0.24, 0.25, 0.45], horizon: [0.8, 0.48, 0.34], warm: [1.5, 0.66, 0.26], lit: [1.3, 0.62, 0.42], shade: [0.26, 0.23, 0.36], haze: [0.7, 0.45, 0.38], world: 0.4, lamp: 0.8, exposure: 1.25 };
const DUSK: Hour = { sun: [-0.72, 0.03, 0.68], beam: "#ff9048", power: 0, zenith: [0.012, 0.022, 0.07], middle: [0.035, 0.06, 0.16], horizon: [0.16, 0.15, 0.24], warm: [0.42, 0.2, 0.14], lit: [0.12, 0.11, 0.19], shade: [0.035, 0.04, 0.09], haze: [0.09, 0.09, 0.15], world: 0.09, lamp: 1.3, exposure: 1.8 };
const SUNRISE: Hour = { sun: [0.45, 0.17, 0.87], beam: "#ffc58a", power: 14, zenith: [0.09, 0.17, 0.4], middle: [0.28, 0.4, 0.64], horizon: [0.82, 0.68, 0.58], warm: [1.2, 0.8, 0.5], lit: [1.6, 1.2, 0.95], shade: [0.48, 0.47, 0.58], haze: [0.8, 0.68, 0.6], world: 0.6, lamp: 0.2, exposure: 1.1 };
const MORNING: Hour = { sun: [0.62, 0.42, 0.66], beam: "#ffdcb0", power: 6.6, zenith: [0.08, 0.22, 0.57], middle: [0.21, 0.44, 0.84], horizon: [0.68, 0.82, 1.0], warm: [1.1, 0.86, 0.62], lit: [1.8, 1.62, 1.45], shade: [0.64, 0.7, 0.82], haze: [0.8, 0.83, 0.9], world: 0.95, lamp: 0, exposure: 1 };
/** 비 오는 오후와 저녁 */
const STORM: Hour = { sun: [-0.4, 0.8, 0.4], beam: "#c9d2dc", power: 0.35, zenith: [0.1, 0.112, 0.132], middle: [0.17, 0.186, 0.21], horizon: [0.3, 0.32, 0.345], warm: [0.33, 0.34, 0.355], lit: [0.4, 0.42, 0.45], shade: [0.1, 0.11, 0.135], haze: [0.25, 0.27, 0.3], world: 0.34, lamp: 0.75, exposure: 1.5 };
const GLOOM: Hour = { ...STORM, power: 0.1, zenith: [0.035, 0.041, 0.056], middle: [0.062, 0.071, 0.092], horizon: [0.12, 0.13, 0.155], warm: [0.14, 0.14, 0.16], lit: [0.15, 0.16, 0.185], shade: [0.035, 0.04, 0.055], haze: [0.1, 0.11, 0.135], world: 0.15, lamp: 1.2, exposure: 1.75 };
/** 라운지 안에서 보는 낮과 해 질 녘 */
const INDOOR: Hour = { ...DAY, exposure: 1.25 };
/** 장면마다 [프레임, 시간대]. 사이는 부드럽게 바뀐다 */
export const HOURS: Record<string, [number, Hour][]> = {
  start: [[0, { ...DAY, exposure: 0.9 }], [84, { ...DAY, exposure: 0.9 }], [118, DAY], [184, STORM]],
  street: [[168, STORM], [230, STORM], [430, GLOOM], [500, { ...GLOOM, exposure: 1.4 }], [606, { ...GLOOM, exposure: 1.25 }], [752, INDOOR]],
  table: [[750, INDOOR], [862, { ...GOLD, exposure: 1.2 }]], sofa: [[848, { ...SUNSET, exposure: 1.3 }], [914, { ...DUSK, exposure: 1.4 }]], wall: [[896, INDOOR], [970, { ...GOLD, exposure: 1.2 }], [1066, { ...DUSK, exposure: 1.35 }]],
  lift: [[1052, { ...DUSK, exposure: 1.35 }], [1196, { ...DUSK, exposure: 1.35 }], [1260, { ...DUSK, exposure: 1.6 }], [1410, DUSK], [1411, { ...DUSK, sun: [0.45, 0.03, 0.87] }], [1480, SUNRISE], [1540, SUNRISE]],
  past: [[1516, MORNING], [1604, MORNING]], dawn: [[1522, SUNRISE], [1524, MORNING]],
};
/** 실내등 [프레임, 세기]. lounge 1층, office 4층, others 나머지 층, desk 책상 등 */
export const LIGHTS: Record<"lounge" | "office" | "others" | "desk", [number, number][]> = {
  lounge: [[430, 1], [560, 0.9]], office: [[1240, 0.62], [1420, 0.62], [1484, 0.6]], others: [[0, 1]], desk: [[1240, 1], [1420, 1], [1470, 0.15]],
};

export const SFX = { enabled: true, volume: 1, file: "audio/intro_sfx.mp3" };
export const MUSIC = { enabled: true, volume: 1, file: "audio/intro_music.mp3" };
