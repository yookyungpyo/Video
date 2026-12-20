// 2027 컨버전스본부 발표 오프닝 — 공용 설정
// anon(공개) 키는 브라우저 공개용 키입니다(행 단위 보안: 단어 추가·조회만 허용).
window.CVG_CONFIG = {
  supabaseUrl: "https://dzwiswsvszxufqfmhhvw.supabase.co",
  supabaseKey: "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImR6d2lzd3N2c3p4dWZxZm1oaHZ3Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTc3NDc1ODUsImV4cCI6MjExMzMyMzU4NX0.O8K77mvwoFDqpHd70Ak-4w6a4RU-6VE02K2giM1ms88",
  question: "2027, 무엇을 다시 설계할까요?",
  hint: "떠오르는 단어 하나를 보내주세요",
  titleTop: "2027 CONVERGENCE",
  titleMain: "REDESIGN",
  titleSub: "여러분의 단어로, 2027을 다시 설계합니다",
  maxWordsPerPerson: 3,
  maxLen: 20,
  // 간단한 비속어 필터(부분 일치). 필요하면 추가하세요.
  banned: ["시발", "씨발", "ㅅㅂ", "ㅆㅂ", "병신", "ㅂㅅ", "개새", "좆", "존나", "ㅈㄴ", "fuck", "shit", "bitch", "미친놈", "미친년", "닥쳐", "꺼져", "썅"],
};

window.CVG = {
  session() {
    const s = new URLSearchParams(location.search).get("s");
    return (s && /^[A-Za-z0-9_-]{1,32}$/.test(s)) ? s : "main";
  },
  normalize(w) {
    return String(w || "").replace(/\s+/g, " ").trim();
  },
  isClean(w) {
    const t = w.toLowerCase().replace(/[\s.\-_*]/g, "");
    return !window.CVG_CONFIG.banned.some((b) => t.includes(b));
  },
  headers() {
    const k = window.CVG_CONFIG.supabaseKey;
    return { apikey: k, Authorization: "Bearer " + k, "Content-Type": "application/json" };
  },
};
