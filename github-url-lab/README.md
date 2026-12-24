# GitHub 공개 URL 치환기 + AI 투입 전 안전 체크 (GitHub URL Swap Lab)

공개 GitHub 저장소 주소(`https://github.com/owner/repo`)를 `https://gitdiagram.com/owner/repo`, `https://gitdiagram.com/owner/repo.md`, `https://gitingest.com/owner/repo` 3가지 주소로 바꾸고, AI 투입 전 안전 체크 4항목(비공개 금지·Gitleaks 선스캔·프롬프트 인젝션 격리·토큰 폭주 방지)을 점검하는 무료 웹 도구입니다.

- 라이브: https://ydnhayla.github.io/github-url-lab/
- 구성: index.html · guide.html · about.html · privacy.html · 404.html
- 엔진: assets/js/urlparse.js (UMD, 순수 함수) · 화면: assets/js/app.js
- 테스트: `python3 tests/run.py` (quickjs, 121케이스) · QA: `python3 tools/qa.py` (Playwright)
- 기준 확인일: 2026-12-24 · GitDiagram(ahmedkhaleel2004/gitdiagram · MIT · ★20.5k) · Gitingest(coderamp-labs/gitingest · MIT · ★16.4k) · Repomix(yamadashy/repomix · MIT · ★30.1k) · Gitleaks(gitleaks/gitleaks · MIT · ★32.1k)
- 공개(public) 저장소 전용입니다. 입력한 주소는 서버로 보내지 않고, 체크리스트 상태만 localStorage에 저장합니다. 광고·추적 없음, 외부 폰트·라이브러리 없음.
