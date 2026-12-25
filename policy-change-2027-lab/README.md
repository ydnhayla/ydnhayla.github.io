# 2027 달라지는 어르신 의료·연금·가족 혜택 확인소 (Policy Change 2027 Lab) — 웹 도구 27호

- 라이브: https://ydnhayla.github.io/policy-change-2027-lab/
- 기준 확인일: 2026-12-26
- 구성: `index.html`(내 조건 확인·시행일 표·핵심 6제도·준비 체크·FAQ), `guide.html`(정리 글·출처), `about.html`, `privacy.html`, `404.html`
- 계산 엔진: `assets/js/calc.js` (UMD, 순수 함수 · 서버 전송 없음) · 화면: `assets/js/app.js`
- 확정(2027-01): 외래진료 연 300회 초과 301회째부터 90% · 7개 질병군 포괄수가(절삭기·유착방지제 80%→20%) · 국민연금 9.5%→10.0% · 군복무/둘째 자녀 크레딧 · 아동수당 10세 미만·1월 21일 무신청 지급
- 예정·고시 대기: 완전 무치악 임플란트 2개(고시 확정 대기) · 기초연금 4월 차등(본회의 전) · 아동기본수당·아이맞이지원금 7월(본회의 전)
- 검증: 단위 테스트 247/247 · Playwright QA(python3 tools/qa.py) · 라이브 실측(tools/live_check.py)
