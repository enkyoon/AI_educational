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
    { day: 1, title: "AI Agent 이해와 노드 기반 사고", href: "../day01/index.html" },
    { day: 2, title: "n8n 시작하기와 첫 번째 Workflow", href: "../day02/index.html" },
    { day: 3, title: "Google Sheets와 이메일 연결하기", href: "../day03/index.html" },
    { day: 4, title: "트리거와 실무 Node로 만드는 자동화", href: "../day04/index.html" },
    { day: 5, title: "조건 분기와 AI를 섞은 자동화", href: "../day05/index.html" },
    { day: 6, title: "AI Agent와 Tool 사용하기", href: "../day06/index.html" },
    { day: 7, title: "나만의 자동화 기획하고 만들기 시작", href: "../day07v2/index.html" },
    { day: 8, title: "나만의 AI 자동화 완성하고 마무리하기", href: "../day08/index.html" }
  ],
  // 내부 이름(data-subject). 화면 이름은 "AI 오피스실무"
  "AI 실무활용": [
    { day: 1, title: "Gemini 기본기와 업무 요청 시작하기", href: "../day01v2/index.html" },
    { day: 2, title: "업무 요청 · 메일과 회의록 · Gem과 예약 작업", href: "../day02v2/index.html" },
    { day: 3, title: "자료로 쓰는 업무 문서 · Canvas와 Google 문서", href: "../day03v2/index.html" },
    { day: 4, title: "결정을 돕는 보고 슬라이드 만들기", href: "../day04v2/index.html" },
    { day: 5, title: "데이터 실무 ① · 정리 · 집계 · 조건 찾기 · 연결", href: "../day05v2/index.html" },
    { day: 6, title: "데이터 실무 ② · 자료 대조 · 통합 · 대시보드", href: "../day06v2/index.html" },
    { day: 7, title: "Deep Research와 Gemini Notebook · 조사와 내 자료 활용", href: "../day07v2/index.html" },
    { day: 8, title: "실행할 기획안 만들기 · 나만의 선택 과제", href: "../day08v2/index.html" }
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
