# 2027 경조사비·부조금·용돈 기준 계산소 (K-Event & Gift Guide Lab)

상황 7종(결혼·장례·돌·백일·칠순·팔순·개업·집들이·출산·입학·승진·취임) × 관계 16종으로 축의금·조의금의 추천 금액과 범위를 계산하고, 봉투 쓰는 법·금기사항, 명절·생신 용돈 기준, 연간 경조사 예산과 월 적립액을 알려 주는 무료 웹 도구입니다.

- 라이브: https://ydnhayla.github.io/event-gift-lab/
- 구성: index.html · guide.html · about.html · privacy.html · 404.html
- 엔진: assets/js/calc.js (UMD, 순수 함수) · 화면: assets/js/app.js
- 테스트: `python3 tests/run.py` (quickjs, 70케이스) · QA: `python3 tools/qa.py` (Playwright)
- 기준 확인일: 2026-12-23 · 경조사비에 법적 기준은 없으며 일반 관례를 바탕으로 한 참고용 계산입니다.
- 입력값은 localStorage에만 저장하고 서버로 보내지 않습니다. 광고·추적 없음, 외부 폰트·라이브러리 없음.
