/* =========================================================
   과목별 DAY 목록 (헤더의 DAY 배지 드롭다운에서 사용)
   각 DAY 페이지에서 다른 DAY로 상대경로로 이동하므로 href는
   "../dayNN/index.html" 형태(같은 과목 폴더 아래 형제 폴더로 이동).
   아직 만들지 않은 DAY는 href를 생략하면 "준비중"으로 표시됨.
   새 DAY 페이지를 추가하면 이 목록도 함께 갱신할 것 (skill.md 체크리스트 참고).
   ========================================================= */
window.DAY_NAV = {
  "바이브코딩": [
    { day: 1, title: "웹 개발 기본 이해", href: "../day01/index.html" },
    { day: 2, title: "Claude Code 및 개발환경 구축", href: "../day02/index.html" },
    { day: 3, title: "카페 웹페이지 · 디자인 고르기와 사진 정리", href: "../day03v2/index.html" },
    { day: 4, title: "서버 개념 · Supabase 메뉴 데이터", href: "../day04/index.html" },
    { day: 5, title: "회원가입 · 로그인 (이메일 · 구글)", href: "../day05v3/index.html" },
    { day: 6, title: "회원 주문 · 최종 프로젝트 시작", href: "../day06v3/index.html" },
    { day: 7, title: "최종 프로젝트 ② 기능 · 공개 · 휴대폰 화면", href: "../day07v2/index.html" },
    { day: 8, title: "최종 완성 · 공개 · 주소 · 제출", href: "../day08v3/index.html" }
  ],
  "AI 프롬프트 엔지니어링 1": [
    { day: 1, title: "생성형 AI 이해와 ChatGPT 시작하기", href: "../day01/index.html" },
    { day: 2, title: "프롬프트의 원리와 구조", href: "../day02/index.html" },
    { day: 3, title: "AI 이미지 생성과 참고 이미지 활용", href: "../day03/index.html" },
    { day: 4, title: "4컷 콘텐츠와 AI 광고 비주얼", href: "../day04/index.html" },
    { day: 5, title: "AI로 Excel 데이터 만들기·분석", href: "../day05/index.html" },
    { day: 6, title: "나만의 플러그인 · 심층 리서치 · ChatGPT Work", href: "../day06/index.html" },
    { day: 7, title: "AI로 아이디어 기획하기", href: "../day07/index.html" },
    { day: 8, title: "기획안 고도화와 웹페이지 체험", href: "../day08/index.html" }
  ],
  "AI 프롬프트 엔지니어링 2": [
    { day: 1, title: "Gemini와 Google AI로 업무 시작하기", href: "../day01v2/index.html" },
    { day: 2, title: "나만의 Gem과 이미지 활용", href: "../day02/index.html" },
    { day: 3, title: "NotebookLM으로 자료 분석", href: "../day03/index.html" },
    { day: 4, title: "Deep Research·Canvas", href: "../day04/index.html" },
    { day: 5, title: "AI 이미지로 영상소스 만들기", href: "../day05/index.html" },
    { day: 6, title: "AI로 짧은 애니메이션 만들기", href: "../day06/index.html" },
    { day: 7, title: "CapCut 편집과 AI 음악 만들기", href: "../day07/index.html" },
    { day: 8, title: "나만의 영상 — 기획부터 완성까지", href: "../day08/index.html" }
  ],
  "AI 에이전트": [
    { day: 1, title: "에이전트에게 손님 문의 맡기기", href: "../day01v2/index.html" },
    { day: 2, title: "n8n으로 손님 문의 접수 자동화 만들기", href: "../day02v3/index.html" },
    { day: 3, title: "정해진 때 혼자 도는 자동화에 AI 넣기", href: "../day03v2/index.html" },
    { day: 4, title: "AI가 판단해서 길을 나누는 자동화", href: "../day04v2/index.html" },
    { day: 5, title: "AI Agent로 바꿔 보고 내 자동화 기획하기", href: "../day05v2/index.html" },
    { day: 6, title: "내 자동화 직접 만들기", href: "../day06v2/index.html" },
    { day: 7, title: "요즘 에이전트 앱에게 일 맡기기", href: "../day07v3/index.html" },
    { day: 8, title: "메일 · 파일 · 사진을 에이전트에게 맡기기", href: "../day08v2/index.html" }
  ],
  // AI 에이전트 v2(제작 중): 공개 전 페이지만 data-nav="AI 에이전트 v2"로 쓴다. 홈에 연결한 페이지(day01v2)는 위의 "AI 에이전트" 목록을 쓴다
  "AI 에이전트 v2": [
    { day: 1, title: "에이전트에게 손님 문의 맡기기", href: "../day01v2/index.html" },
    { day: 2, title: "메일과 달력으로 여러 사람 일정 맞추기", href: "../day02v2/index.html" },
    { day: 3, title: "매주 확인하는 일 예약해 두기" },
    { day: 4, title: "제각각 온 답장으로 명단 만들기" },
    { day: 5, title: "아침마다 뉴스를 모아 주는 자동화 만들기" },
    { day: 6, title: "새 예약이 들어오면 안내 메일까지 준비하기" },
    { day: 7, title: "AI가 글을 읽고 급한 일부터 골라내기" },
    { day: 8, title: "찾아보고 답하는 에이전트 만들기" }
  ],
  // 내부 이름(data-subject). 화면 이름은 "AI 오피스실무"
  "AI 실무활용": [
    { day: 1, title: "AI와 함께 일하기", href: "../day01v4/index.html" },
    { day: 2, title: "미수금 정리부터 상품 발주까지 AI로 처리하기", href: "../day02v5/index.html" },
    { day: 3, title: "Gemini Notebook으로 보고서 검토하고 제안서 쓰기", href: "../day03v5/index.html" },
    { day: 4, title: "함수로 주문 기록 시트 키우기", href: "../day04v5/index.html" },
    { day: 5, title: "조사해서 발표 자료 만들기", href: "../day05v5/index.html" },
    { day: 6, title: "흩어진 시트와 영수증으로 대시보드 만들기", href: "../day06v5/index.html" },
    { day: 7, title: "매주 하는 일을 AI에게 맡겨 두기", href: "../day07v5/index.html" },
    { day: 8, title: "프로젝트 하나를 혼자 끝내기", href: "../day08v5/index.html" }
  ],
  // 내부 이름(data-subject). 화면 이름은 "AI 스마트스튜디오"
  "AI 콘텐츠제작": [
    { day: 1, title: "오리엔테이션 · Gemini로 첫 이미지 만들기", href: "../day01/index.html" },
    { day: 2, title: "여러 구도 · 여러 콘셉트로 바꾸기", href: "../day02/index.html" },
    { day: 3, title: "흰 배경 제품 사진 한 장으로 광고 만들기 · Canva", href: "../day03v4/index.html" },
    { day: 4, title: "Google Flow로 30초 광고 컷 만들기 · AI 광고 음악", href: "../day04v2/index.html" },
    { day: 5, title: "CapCut 편집 · AI 배경음악 · 썸네일 · 이미지 릴스", href: "../day05/index.html" },
    { day: 6, title: "Flow 캐릭터로 짧은 애니메이션 만들기", href: "../day06v2/index.html" },
    { day: 7, title: "AI 목소리(TTS)로 만드는 내 캐릭터 인터뷰 영상", href: "../day07v2/index.html" },
    { day: 8, title: "영상 꿀팁 · 내 캐릭터 뮤직비디오 · 이모티콘 세트", href: "../day08v2/index.html" }
  ],
  "수학학원 AI 활용 특강": [
    { day: 1, title: "AI 활용 기초와 학원 자료 분석", href: "../day01/index.html" },
    { day: 2, title: "시험지 분석을 채점·보충 자료로", href: "../day02v2/index.html" },
    { day: 3, title: "학원 홍보 랜딩페이지 제작", href: "../day03/index.html" },
    { day: 4, title: "PPT·마케팅 콘텐츠 제작", href: "../day04/index.html" },
    { day: 5, title: "Claude로 만들고 AI SPACE로 배포하기", href: "../day05/index.html" }
  ]
};
