# 2027 기초생활보장·긴급복지 자격 확인소 (Basic Livelihood & Emergency Welfare Lab)
2027년 기준 중위소득(보건복지부고시 제2026-157호)과 급여별 선정기준(생계 32%·의료 40%·주거 48%·교육 50%)으로 소득인정액을 계산해 기초생활보장 자격을 미리 확인하고, 긴급복지의 소득 75%·재산·금융재산 기준과 위기사유 6가지, 생계지원 금액을 점검하는 무료 웹 도구입니다.

- 라이브: https://ydnhayla.github.io/basic-livelihood-lab/
- 구성: index.html · guide.html · about.html · privacy.html · 404.html
- 엔진: assets/js/calc.js (UMD, 순수 함수) · 화면: assets/js/app.js
- 테스트: `python3 tests/run.py` (quickjs, 107케이스) · QA: `python3 tools/qa.py` (Playwright)
- 기준 확인일: 2026-12-23 · 참고용 미리 확인이며 실제 수급 여부는 행정복지센터 조사·심사로 정해집니다.
- 입력값은 localStorage에만 저장하고 서버로 보내지 않습니다. 광고·추적 없음, 외부 폰트·라이브러리 없음.
