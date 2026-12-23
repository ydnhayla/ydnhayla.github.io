# 2027 국민취업지원제도·구직촉진수당 계산소 (KUA & Job Seeker Allowance Lab)
2027년 기준 중위소득(보건복지부고시 제2026-157호)과 2027년 국민취업지원제도 운영 개요(고용노동부 공고 제2026-552호)로 Ⅰ·Ⅱ유형·청년 첫취업지원제도 자격을 미리 확인하고, 구직촉진수당(월 65만원×6개월+부양가족 최대 40만원)·취업성공수당(최대 150만원)·조기재취업수당을 계산하는 무료 웹 도구입니다.

- 라이브: https://ydnhayla.github.io/kua-subsidy-lab/
- 구성: index.html · guide.html · about.html · privacy.html · 404.html
- 엔진: assets/js/calc.js (UMD, 순수 함수) · 화면: assets/js/app.js
- 테스트: `python3 tests/run.py` (quickjs, 121케이스) · QA: `python3 tools/qa.py` (Playwright)
- 기준 확인일: 2026-12-23 · 참고용 미리 확인이며 실제 자격·금액은 고용센터 심사로 정해집니다.
- 입력값은 localStorage에만 저장하고 서버로 보내지 않습니다. 광고·추적 없음, 외부 폰트·라이브러리 없음.
