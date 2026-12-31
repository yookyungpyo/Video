/** The two answers, as given. Line breaks are set by hand; [ ] marks the words that carry the sentence. */
export type Item = { num: string; title: string[]; size: number; sub: string[]; g: string };

export const CLAUDE_ITEMS: Item[] = [
  { num: "1", title: ["배우는 속도"], size: 108, g: "speed",
    sub: ["새 기술이 나오면 읽고 끝내지 않고", "[바로 손으로] 써봤어요.", "1년 내내 이 속도가 유지됐어요."] },
  { num: "2", title: ["끝까지 묻는 습관"], size: 108, g: "ask",
    sub: ["애매한 답을 그냥 넘기지 않았고,", "[틀린 숫자]와 [추측]을 사실처럼 쓴 부분을", "직접 잡아냈어요."] },
  { num: "3", title: ["틀을 만드는 힘"], size: 108, g: "frame",
    sub: ["흩어진 생각을", "[이름, 구조, 원칙]으로 묶어서", "다시 쓸 수 있는 틀로 남겼어요."] },
  { num: "4", title: ["넘나드는 폭"], size: 108, g: "breadth",
    sub: ["전략, UX, 손익, 시스템 구조, 영상까지", "[한 사람이] 다뤘어요.", "기획·디자인·개발·경영의 말을", "서로 옮겨줄 수 있는 강점이에요."] },
  { num: "5", title: ["혼자 알고", "끝내지 않은 것"], size: 104, g: "share",
    sub: ["익힌 것을 [표준, 가이드, 도구]로 만들어", "팀이 쓸 수 있게 했어요."] },
];

export const GPT_ITEMS: Item[] = [
  { num: "01", title: ["경력에", "안주하지 않았다."], size: 84, g: "stairs",
    sub: ["본부장이라는 위치에 있으면서도", "개발 환경부터 [직접 공부]했습니다.", "모르는 것을 부끄러워하지 않고", "[이해될 때까지 질문]하는 초심."] },
  { num: "02", title: ["AI를 통해 자신의", "직무 경계를 허물었다."], size: 84, g: "boundary",
    sub: ["영업과 사업관리를 넘어", "직접 [코딩]하고, [프로토타입]을 만들고,", "[디자인]하고, [영상]까지 제작했습니다."] },
  { num: "03", title: ["회사의 미래 먹거리를", "고민했다."], size: 84, g: "future",
    sub: ["UI/UX 전문회사가 AI 시대에도", "경쟁력을 유지하려면 무엇을 해야 하는지.", "[현재의 매출]과 [미래의 생존]을", "함께 고민했습니다."] },
  { num: "04", title: ["자신만의 리더십 철학을", "구체화했다."], size: 84, g: "quotes",
    sub: ["[평가, 보상, 성장, 책임]에 대한", "자신만의 기준을 만들어갔습니다."] },
  { num: "05", title: ["생각을 결과물로 만드는", "실행력이 좋아졌다."], size: 84, g: "pipeline",
    sub: ["아이디어가 떠오르면 시나리오, 시각화,", "구현, 검증까지 이어갔습니다.", "하반기로 갈수록 [아이디어와 결과물 사이의]", "[거리가 짧아졌습니다.]"] },
];

export const QUOTES: string[][] = [
  ["과거의 성과는 [인센티브]로,", "미래의 가능성은 [연봉과 권한]으로."],
  ["무엇을 칭찬하고 무엇을 넘어가는지가", "[조직의 가치 기준]이다."],
  ["내가 틀릴 수도 있다는", "[Low Ego.]"],
  ["조직의 속도는", "[병목]에서 결정된다."],
];
export const FUTURE = ["AI-Ready Web", "AI-Native UX와 A2UI", "Goldwiki", "AX 혁신센터 전략", "Generative UI", "Web for AI", "Vertical AI", "GEO"];
export const QUESTION = "2026년, 내가 잘한 것 5가지는?";
