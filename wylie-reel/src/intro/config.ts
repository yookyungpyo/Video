// ─────────────────────────────────────────────────────────────
// "여기까지, 20년" 와일리 컨버전스본부 2027 사업계획발표 인트로 (가로 16:9, 95.8초, 내레이션 없음)
// 강남구청역에서 와일리까지 오는 길이 곧 와일리의 20년이다. 날씨가 그 시절의 어려움을, 구겨지면서도 떨어지지 않는 종이비행기가 버텨 온 우리를 보여 준다.
// 2027년에는 맨 처음 계단으로 되감아 다시 날리고, 구겨진 자국이 남은 채로 비구름을 뚫고 더 크게 날아오른다.
// 회고 자막은 모두 회사가 공개한 기록에 있는 일이다 (출처는 README). 비행기는 와일리 로고 색 한 대만 난다.
// 제목, 자막, 비행 경로, 카메라, 빛, 소리는 모두 이 파일에서 수정합니다. 시간 단위: 프레임 (30fps)
// 좌표(m): x는 역 쪽이 -, 와일리 정면 가운데가 0. y는 높이(1층 바닥 0). z는 도로 쪽이 +
// ─────────────────────────────────────────────────────────────
import type { Hour } from "../real/sky";

export const INTRO = { id: "WylieIntro", width: 1920, height: 1080, fps: 30, durationInFrames: 2875 };

/** 화면. samples: 한 장을 겹쳐 그리는 횟수(많을수록 매끈하고 느리다), haze: 먼 곳이 뿌연 정도 */
export const LOOK = { samples: 8, haze: 0.0008 };

/** 제목. sub: 위에 작게 넣는 발표 이름(빈 글자면 없음), from~to 보이는 동안. enabled: false 면 뜨지 않습니다 */
export const TITLE = { enabled: true, year: "2027", name: "컨버전스", sub: "", from: 2675, to: 2769, left: 968, top: 156, yearSize: 248, nameSize: 159, subSize: 54 };
/** 와일리 로고 색 (공식 홈페이지의 logo_purple.svg). 비행기와 형광펜에 쓴다. on: 형광펜 위의 글자, year: 연도(어두운 배경에서 읽히게 같은 색을 밝힌 것) */
export const BRAND = { logo: "#7D23F4", on: "#FFFFFF", year: "#E3D5FF" };
/** 마지막 문구. 이 화면에 멈춘 채 발표로 넘어갑니다. at: 줄마다 뜨는 프레임, sizes, indent: 줄마다 글자 크기와 왼쪽 들여쓰기(두 줄의 양 끝이 맞게 잡은 값. 문구를 바꾸면 다시 맞춘다), **강조** = 로고 색 형광펜 */
export const ENDING = { enabled: true, lines: ["**Refounding!**", "Think Bigger"], at: [2775, 2800], left: 968, top: 188, sizes: [144, 136], indent: [0, 18] };

/** 자막: **강조** = 로고 색 형광펜, \n = 줄바꿈. year: 위에 붙는 연도, low: 화면 아래쪽에 놓기, deep: 글자 뒤를 더 눌러 간판 글자와 섞이지 않게 하기 */
export type Line = { text: string; from: number; to: number; dark?: boolean; low?: boolean; deep?: boolean; year?: string };
export const LINES: Line[] = [
  { text: "“창업할 줄은 꿈에도 몰랐고,\n**계획도 없었어요**”", from: 20, to: 142 },
  { text: "어둠 속을, **하나하나 더듬으며**\n올라왔습니다.", from: 150, to: 268 },
  { year: "2006", text: "**Wylie**는 이렇게 시작되었습니다.", from: 296, to: 446 },
  { year: "2009", text: "스마트폰 도입 시기,\n누구보다 App 구축에\n**빠르게 도전**했습니다.", from: 462, to: 660, deep: true },
  { year: "2018", text: "우리는 항상 낯선 곳에\n**도전**해 왔습니다.", from: 738, to: 862, deep: true },
  { year: "2020", text: "첫 연매출 100억까지, **15년.**", from: 870, to: 984, deep: true },
  { year: "2020 – 2023", text: "어려운 코로나도,\n**함께** 견뎌 왔습니다.", from: 1008, to: 1142, low: true },
  { year: "2023", text: "**함께였기에** 버텼습니다.", from: 1160, to: 1268 },
  { year: "2025", text: "“단순 대행으로는 더 이상\n**살아남기 어렵습니다**”", from: 1540, to: 1626 },
  { year: "2025", text: "AI 시대,\n일하는 방식부터\n**다시 물었고,**", from: 1632, to: 1688 },
  { year: "2026", text: "우리는 지금,\n**또 도전하는**\n중입니다.", from: 1796, to: 1856 },
  { text: "흔들릴 때마다,\n**함께** 답을 찾았습니다.", from: 1884, to: 1944 },
  { year: "2026", text: "창립 20주년,\n**다시 바꾸기로** 했습니다.", from: 2056, to: 2120, low: true },
  { year: "2027", text: "새로운 모습으로,\n**다시 크게 도전합니다.**", from: 2130, to: 2190 },
  { text: "“아직 닥치지 않은 미래에\n**너무 큰 걱정은** 하지 않았으면 좋겠어요”", from: 2362, to: 2486 },
  { text: "우리는 늘 **함께**,\n잘 버텨 왔잖아요.", from: 2496, to: 2673 },
];
export const LINE_BOX = { left: 112, top: 92, bottom: 84, size: 92, lineHeight: 1.3 };

/** 장면. from~to 그리는 구간, fade 앞 장면과 겹쳐 넘어가는 길이. photo: 실제 사진 이름(public/photos/, 저장소에는 올리지 않는다) */
export type Shot = "start" | "street" | "rise" | "dawn";
export type Layer = { from: number; to: number; fade: number } & ({ shot: Shot } | { rewind: true } | { photo: string; zoom?: [number, number, number, number] } | { photos: [string, number, number][] } | { clip: string });
/** zoom: [처음 배율, 끝 배율, 당겨 보는 곳 x(0~1), y(0~1)]
 *  rewind: 되감기 (REWIND)
 *  photos: 넷으로 나눈 화면. 처음 네 장은 같은 프레임에 놓는다(따로 나타나면 앞 사진이 가로로 잘려 몸만 남는다). 그 뒤에 오는 사진은 칸을 하나씩 바꾼다. [이름, 자리(0 왼쪽 위, 1 오른쪽 위, 2 왼쪽 아래, 3 오른쪽 아래), 나타나는 프레임]
 *  clip: 실제로 찍은 영상. public/photos/<이름>/0001.jpg부터 from~to만큼 한 장씩 (1920x1080). 저장소에는 올리지 않는다
 *  1140~2190 프레임(도착한 뒤의 와일리)은 실제 사진으로만 채운다. 사진을 바꿀 때는 같은 자리의 이름만 바꾸면 된다. 자막의 연도와 찍은 때가 맞아야 한다 */
export const LAYERS: Layer[] = [
  { shot: "start", from: 0, to: 476, fade: 0 }, // 어두운 계단 → 넓은 거리
  { shot: "street", from: 460, to: 1160, fade: 15 }, // 맑은 학동로 → 비 → 불 켜진 와일리
  { photo: "y23", from: 1140, to: 1210, fade: 20, zoom: [1.02, 1.07, 0.5, 0.75] }, // 2023년 5월 전사 워크숍
  { photo: "group", from: 1192, to: 1284, fade: 16, zoom: [1, 1.04, 0.5, 0.45] }, // 2023년 단체 사진
  { photo: "p25", from: 1266, to: 1332, fade: 16, zoom: [1, 1.06, 0.5, 0.62] }, // 2024년 1월 신년회
  { photo: "p27", from: 1318, to: 1358, fade: 12, zoom: [1, 1.03, 0.5, 0.55] }, // 2024년 4월 뜻밖의 점심
  { photo: "p28", from: 1344, to: 1396, fade: 12, zoom: [1, 1.03, 0.5, 0.4] }, // 2024년 5월 뜻밖의 점심
  { photos: [["p26", 0, 1374], ["p32", 3, 1374], ["p29", 1, 1374], ["p33", 2, 1374], ["p30", 0, 1402], ["p31", 3, 1414]], from: 1374, to: 1496, fade: 12 }, // 2024년의 점심과 동호회 등산
  { photos: [["p17", 0, 1444], ["p18", 1, 1456], ["p19", 2, 1468], ["p20", 3, 1481]], from: 1444, to: 1547, fade: 12 }, // 2023, 2024년 수상
  { photo: "p34", from: 1529, to: 1571, fade: 16, zoom: [1.02, 1.04, 0.5, 0.5] }, // 2025년 2월 월간회의
  { photo: "p35", from: 1555, to: 1596, fade: 14, zoom: [1, 1.03, 0.4, 0.5] }, // 2025년 5월
  { photo: "all-1", from: 1580, to: 1614, fade: 14, zoom: [1.0272, 1.0364, 0.5, 0.5] }, // 2025년 8월. 같은 자리에서 달만 바뀐다
  { photo: "all-2", from: 1600, to: 1634, fade: 12, zoom: [1.0318, 1.0432, 0.5, 0.5] }, // 2025년 9월
  { photo: "may25", from: 1618, to: 1696, fade: 14, zoom: [1, 1.03, 0.8, 0.6] }, // 2025년 5월 월간회의 포스터 "Pivoting in the Age of AI"
  { photo: "m2505", from: 1680, to: 1720, fade: 14, zoom: [1, 1.03, 0.5, 0.6] }, // 그날의 라운지
  { photo: "talk2505", from: 1706, to: 1745, fade: 12, zoom: [1, 1.03, 0.5, 0.4] }, // 그날의 강의 "주인공은 너다"
  { photo: "m2509", from: 1731, to: 1770, fade: 12, zoom: [1, 1.03, 0.5, 0.35] }, // 2025년 9월 "우리가 해본 AI, 어디까지 왔을까?"
  { photo: "m2603", from: 1756, to: 1796, fade: 12, zoom: [1, 1.03, 0.3, 0.5] }, // 2026년 3월 "와일리와 AI"
  { photo: "ax26", from: 1780, to: 1865, fade: 14, zoom: [1, 1.04, 0.8, 0.4] }, // 2026년 AX 혁신센터 "와일리 에이스를 찾습니다!"
  { photo: "athena", from: 1849, to: 1896, fade: 14, zoom: [1, 1.03, 0.5, 0.4] }, // 2026년 10월 "와일리 아테나"
  { photo: "all-4", from: 1880, to: 1921, fade: 14, zoom: [1.03, 1.05, 0.5, 0.6] }, // 2026년 2월 월간회의. 모두 모인 라운지
  { photo: "team-2", from: 1905, to: 1951, fade: 14, zoom: [1, 1.03, 0.55, 0.5] }, // 2026년 8월 월간회의에서 테이블 쪽만 잘라 냈다
  { photo: "p21", from: 1937, to: 1968, fade: 12, zoom: [1, 1.03, 0.5, 0.45] }, // 2025년 소셜아이어워드
  { photo: "p22", from: 1954, to: 1985, fade: 12, zoom: [1, 1.03, 0.5, 0.45] }, // 2025년 웹어워드 대상
  { photo: "p23", from: 1971, to: 2014, fade: 12, zoom: [1, 1.04, 0.5, 0.45] }, // 2026년 소셜아이어워드 2관왕
  { photos: [["long10", 0, 2000], ["long7", 3, 2000], ["new26", 1, 2000], ["p36", 2, 2000]], from: 2000, to: 2060, fade: 12 }, // 10년, 7년을 함께한 사람과 새로 온 사람 (2025~2026년)
  { photo: "y20", from: 2042, to: 2096, fade: 16, zoom: [1, 1.05, 0.5, 0.45] }, // 2026년 창립 20주년
  { photo: "m2601", from: 2080, to: 2134, fade: 14, zoom: [1, 1.03, 1, 0.3] }, // 2026년 1월 "Turnaround"
  { photo: "floor4", from: 2116, to: 2205, fade: 16, zoom: [1, 1.05, 0.45, 0.6] }, // 2027년을 시작할 자리, 4층 일하는 공간
  { rewind: true, from: 2188, to: 2302, fade: 0 }, // 전체를 빠르게 되감아 맨 처음 계단에서 멈추고, 다시 날린다
  { shot: "rise", from: 2287, to: 2510, fade: 13 }, // 빗속에서 와일리 곁을 솟아올라 비구름을 뚫는다
  { clip: "lounge-clip", from: 2491, to: 2664, fade: 18 }, // "우리는 늘 함께, 잘 버텨 왔잖아요." 월간회의 날의 라운지를 창가에서 계단까지 훑는다
  { shot: "dawn", from: 2636, to: 2875, fade: 26 }, // 와일리 위의 맑은 하늘. 제목과 마지막 문구
];
/** 되감기. stops: 거꾸로 지나가는 장면 [이 화면의 프레임, 다시 보여 줄 프레임, 연도]. 뒤로 갈수록 빨라진다
 *  street: 거리를 거꾸로 달리는 동안, first: 멈추는 자리(맨 처음 계단), launch: 다시 날아오르는 동안(at 그때 화면이 따라가는 프레임, way 비행기가 화면을 앞질러 빠져나가는 길) */
export const REWIND: { stops: [number, number, number][]; street: { from: number; to: number; at: number }; first: number; launch: { from: number; to: number; at: number; way: [number, number, number][] } } = {
  stops: [[2188, 2187, 2027], [2193, 2076, 2026], [2198, 1994, 2026], [2202, 1934, 2026], [2206, 1872, 2026], [2210, 1826, 2026], [2213, 1662, 2025], [2216, 1590, 2025], [2219, 1516, 2024], [2222, 1430, 2024], [2225, 1244, 2023], [2228, 1186, 2023]],
  street: { from: 2231, to: 2257, at: 1120 }, first: 52, launch: { from: 2275, to: 2292, at: 236, way: [[-108.0, -1.15, 14.8], [-104.6, 1.05, 14.7]] },
};

/** 비행 경로 [x, y, z, 지나는 프레임(생략 가능)] */
export type Way = [number, number, number, number?];
export const PATHS: Record<"road" | "rise" | "dawn", { way: Way[]; moving: [boolean, boolean] }> = {
  // 강남구청역 2번 출구의 계단 → 학동로 → 와일리 현관
  road: { moving: [true, true], way: [[-112.0, -3.95, 14.7, 0], [-110.5, -3.1, 14.5, 58], [-109.3, -2.45, 14.92, 104], [-107.4, -1.4, 14.5, 166], [-105.3, -0.25, 14.8], [-103.2, 0.95, 14.7, 262], [-100.2, 2.0, 14.5, 306], [-96.8, 2.7, 14.3], [-91, 3.3, 14.0], [-82, 3.75, 13.65, 456], [-66, 4.0, 13.2, 580], [-54, 3.85, 13.2], [-42, 3.55, 13.1, 744], [-25, 3.2, 12.9, 884], [-10, 2.6, 12.7, 1006], [-4, 2.25, 12.8], [1.2, 1.9, 12.5], [4, 1.65, 10.4], [4.4, 1.55, 7, 1136], [4.0, 1.5, 5.0, 1160]] },
  // 빗속에서 와일리 곁을 지나 솟는다 → 비구름을 뚫고 햇빛 속으로
  rise: { moving: [true, true], way: [[-8, 10.4, 15.4, 2270], [2, 15.5, 15.2], [12, 21.5, 15.0], [20, 26.5, 14.8, 2336], [34, 34.8, 14.5], [50, 43, 14.2, 2412], [82, 58, 13.6, 2516]] },
  dawn: { moving: [true, false], way: [[-24, 9, 15, 2622], [-12, 14.5, 17], [-1, 22, 18.5], [6, 29.2, 18.5], [12, 33.8, 17.5], [19, 35.4, 16], [29, 35.8, 14], [40, 36, 12, 2875]] }, // 제목을 가리지 않게 위로 돌아 넘어간다
};

/** 비행기 [프레임, 값]. size 크기, crumple 구겨짐, droop 젖어 처진 날개, wet 젖어 어두워진 정도 */
export const HERO: Record<"size" | "crumple" | "droop" | "wet", [number, number][]> = {
  size: [[0, 0.42], [262, 0.52], [456, 0.6], [580, 0.78], [900, 0.72], [1090, 0.68], [1160, 0.46], [2336, 2.1]],
  crumple: [[0, 0.04], [740, 0.06], [840, 0.16], [930, 0.27], [1160, 0.3], [2336, 0.14]],
  droop: [[744, 0], [860, 0.18], [1000, 0.28], [1160, 0.26], [2336, 0]],
  wet: [[730, 0], [840, 0.7], [1000, 1], [1160, 0.9], [2336, 0]],
};
/** 비구름을 뚫는 장면 [프레임, 값]. mist 구름의 짙기, rain 비, 나머지는 위와 같다 */
export const CLIMB: Record<"crumple" | "size" | "droop" | "wet" | "mist" | "rain", [number, number][]> = {
  crumple: [[2270, 0.4], [2336, 0.3], [2400, 0.16]],
  size: [[2270, 0.66], [2326, 0.8], [2362, 1.45], [2400, 1.6]],
  droop: [[2270, 0.26], [2350, 0]],
  wet: [[2270, 1], [2330, 0.8], [2370, 0]],
  mist: [[2270, 0.15], [2312, 0.5], [2336, 0.8], [2354, 1], [2368, 0.85], [2400, 0.3], [2440, 0]],
  rain: [[2270, 1], [2320, 0.8], [2352, 0]],
};
/** 맞바람: 비행기가 밀려나는 거리(m) */
export const GUST: [number, number][] = [[760, 0], [788, 2.0], [812, 0.5], [838, 2.6], [866, 1.0], [894, 3.0], [932, 0.6], [962, 1.4], [988, 0]];
/** 비의 세기 */
export const RAIN: [number, number][] = [[712, 0], [752, 0.5], [806, 1], [1160, 1]];

/** 멈춰 서서 보는 카메라. pos 위치, look 바라보는 점, track 바라보는 점을 비행기 쪽으로 당기는 정도 */
export type Still = { f: number; pos: [number, number, number]; look: [number, number, number]; track: number; fov: number };
export const CAM_DAWN: Still[] = [{ f: 2436, pos: [-3, 19.4, 86], look: [18, 18.0, 0], track: 0, fov: 32 }, { f: 2875, pos: [-7.5, 20.2, 77], look: [19.4, 18.9, 0], track: 0, fov: 32 }];
/** 뒤따르는 카메라. lag 비행기보다 뒤처진 거리(m), off 경로에서 비킨 거리, look 비행기에서 비켜 보는 거리 */
export type Chase = { f: number; lag: number; off: [number, number, number]; look: [number, number, number]; fov: number };
export const CAM_ROAD: Chase[] = [
  { f: 0, lag: 1.3, off: [0, 0.16, 0.3], look: [2.2, 1.1, 0], fov: 50 },
  { f: 90, lag: 2.1, off: [-0.05, 0.12, 0.35], look: [2.2, 1.1, 0], fov: 50 },
  { f: 210, lag: 2.9, off: [0, 0.1, 0.4], look: [2.6, 1.0, 0], fov: 50 },
  { f: 300, lag: 4.6, off: [0, -0.1, 0.1], look: [3.2, 0.5, -0.1], fov: 48 },
  { f: 350, lag: 7.6, off: [0, -0.3, -0.5], look: [4.5, 0.5, -0.5], fov: 47 }, // 출구를 벗어난 뒤
  { f: 410, lag: 11.6, off: [0, -1.4, -1.2], look: [7, 0.3, -1.0], fov: 46 }, // 낮은 자리에서 멀리 본다. 넓은 거리에 비행기가 아주 작다
  { f: 452, lag: 13.2, off: [0, -1.6, -1.3], look: [7, 0.3, -1.1], fov: 46 },
  { f: 540, lag: 7.6, off: [0, -1.2, -1.2], look: [4, 0.35, -1.1], fov: 47 },
  { f: 640, lag: 5.4, off: [0, -0.8, -1.1], look: [3, 0.35, -1.0], fov: 48 },
  { f: 760, lag: 4.9, off: [0, -0.4, -0.9], look: [2.4, 0.3, -0.9], fov: 47 },
  { f: 890, lag: 5.6, off: [0, 0.35, 1.0], look: [1.4, 0.4, -0.5], fov: 47 },
  { f: 1000, lag: 5.6, off: [-0.8, 0.2, 1.0], look: [0.4, 0.4, -1.5], fov: 50 },
  { f: 1070, lag: 5.0, off: [-1.2, -0.25, 1.3], look: [-1.2, 0.35, -2.0], fov: 53 },
  { f: 1110, lag: 4.6, off: [-0.6, 0, 0.8], look: [-1.0, -0.1, -1.6], fov: 53 },
  { f: 1160, lag: 4.7, off: [0.05, 0.08, 0.2], look: [-0.9, -0.12, -1.4], fov: 52 },
];

export const CAM_RISE: Chase[] = [
  { f: 2270, lag: 3.0, off: [0, -0.6, 2.6], look: [1.6, 1.0, -0.6], fov: 46 },
  { f: 2336, lag: 3.0, off: [0, -0.8, 3.2], look: [1.4, 1.2, -0.8], fov: 48 },
  { f: 2400, lag: 3.6, off: [0, -1.0, 3.9], look: [1.2, 1.3, -1.0], fov: 50 },
  { f: 2516, lag: 4.6, off: [0, -1.3, 4.8], look: [1.8, 1.8, -1.2], fov: 50 },
];

/** 시간대 [프레임, 시간대]. 사이는 부드럽게 바뀐다 */
export const DAY: Hour = { sun: [-0.5, 0.74, 0.42], beam: "#fff0d9", power: 7.2, zenith: [0.09, 0.25, 0.62], middle: [0.21, 0.45, 0.86], horizon: [0.66, 0.8, 0.95], warm: [0.78, 0.85, 0.93], lit: [1.75, 1.7, 1.62], shade: [0.6, 0.67, 0.79], haze: [0.76, 0.84, 0.92], world: 1, lamp: 0, exposure: 1 };
export const SUNRISE: Hour = { sun: [0.45, 0.17, 0.87], beam: "#ffc58a", power: 14, zenith: [0.09, 0.17, 0.4], middle: [0.28, 0.4, 0.64], horizon: [0.82, 0.68, 0.58], warm: [1.2, 0.8, 0.5], lit: [1.6, 1.2, 0.95], shade: [0.48, 0.47, 0.58], haze: [0.8, 0.68, 0.6], world: 0.6, lamp: 0.2, exposure: 1.1 };
export const MORNING: Hour = { sun: [0.62, 0.42, 0.66], beam: "#ffdcb0", power: 6.6, zenith: [0.08, 0.22, 0.57], middle: [0.21, 0.44, 0.84], horizon: [0.68, 0.82, 1.0], warm: [1.1, 0.86, 0.62], lit: [1.8, 1.62, 1.45], shade: [0.64, 0.7, 0.82], haze: [0.8, 0.83, 0.9], world: 0.95, lamp: 0, exposure: 1 };
/** 구름 사이로 햇빛이 옆에서 비쳐 든다. 구겨진 자국이 도드라진다 */
const BREAK: Hour = { ...SUNRISE, sun: [0.6, 0.27, 0.76], power: 8.5, exposure: 1.05 };
/** 비 오는 오후와 저녁 */
export const STORM: Hour = { sun: [-0.4, 0.8, 0.4], beam: "#c9d2dc", power: 0.35, zenith: [0.1, 0.112, 0.132], middle: [0.17, 0.186, 0.21], horizon: [0.3, 0.32, 0.345], warm: [0.33, 0.34, 0.355], lit: [0.4, 0.42, 0.45], shade: [0.1, 0.11, 0.135], haze: [0.25, 0.27, 0.3], world: 0.34, lamp: 0.75, exposure: 1.5 };
export const GLOOM: Hour = { ...STORM, power: 0.1, zenith: [0.035, 0.041, 0.056], middle: [0.062, 0.071, 0.092], horizon: [0.12, 0.13, 0.155], warm: [0.14, 0.14, 0.16], lit: [0.15, 0.16, 0.185], shade: [0.035, 0.04, 0.055], haze: [0.1, 0.11, 0.135], world: 0.15, lamp: 1.2, exposure: 1.75 };
/** 장면마다 [프레임, 시간대]. 사이는 부드럽게 바뀐다 */
const ROAD: [number, Hour][] = [[0, { ...DAY, exposure: 0.62 }], [120, { ...DAY, exposure: 0.74 }], [240, { ...DAY, exposure: 0.9 }], [300, DAY], [676, DAY], [800, STORM], [890, STORM], [1040, GLOOM], [1160, { ...GLOOM, exposure: 1.5 }]];
export const HOURS: Record<Shot, [number, Hour][]> = { start: ROAD, street: ROAD, rise: [[2270, { ...STORM, exposure: 1.2 }], [2322, { ...STORM, power: 1.6, exposure: 1.25 }], [2362, BREAK], [2450, MORNING]], dawn: [[2336, SUNRISE], [2400, MORNING]] };

export const SFX = { enabled: true, volume: 1, file: "audio/intro_sfx.mp3" };
export const MUSIC = { enabled: true, volume: 1, file: "audio/intro_music.mp3" };
