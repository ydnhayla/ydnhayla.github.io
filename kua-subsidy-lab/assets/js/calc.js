/*!
 * 2027 국민취업지원제도·구직촉진수당 계산소 — 계산 엔진 (KUA & Job Seeker Allowance Lab)
 * 기준 확인일: 2026-12-23
 *   - 2027년 기준 중위소득: 보건복지부고시 제2026-157호(2027. 1. 1. 시행)
 *   - 2027년 국민취업지원제도 운영 개요: 고용노동부 공고 제2026-552호(2026-12-02)
 *   - 구직촉진수당 월 65만원: 2026년 제8차 고용정책심의회 의결(2026-12-14~17), 고용노동부 보도자료(2026-12-17)
 *   - 조기재취업수당: 고용보험법 제64조, 같은 법 시행령 제84조·제85조·제86조
 * 모든 계산은 브라우저 안에서만 실행됩니다. 서버 전송·저장 없음.
 * 직접 작성한 코드이며 외부 라이브러리를 사용하지 않습니다.
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.KuaCalc = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  var RULES = {
    year: 2027,
    checkDate: '2026-12-23',
    maxSize: 7,
    // 2027년 기준 중위소득 (원/월) — 보건복지부고시 제2026-157호
    median: [0, 2736042, 4480645, 5718091, 6929885, 8063019, 9129201, 10152665],
    kua: {
      ageMin: 15, ageMax: 69,
      youthMax: 34, youthMilExtra: 3,       // 병역의무 이행기간 최대 3년 가산
      iRate: 0.60, iAsset: 400000000,        // Ⅰ유형: 중위 60% 이하 · 재산 4억 이하
      youthIRate: 1.20, youthIAsset: 500000000, // 청년 첫취업지원제도 Ⅰ유형: 120% · 5억
      iiRate: 1.00, iiAgeMin: 35,            // Ⅱ유형 중장년: 35~69세 · 중위 100% 이하
      workDays: 100, workHours: 800, workYears: 2,
      allowanceMonthly: 650000,              // 2027년 Ⅰ유형 구직촉진수당 월액
      allowance2026: 600000,
      familyPer: 100000, familyMax: 400000, familyMaxCount: 4, familyDouble: 100000,
      months: 6, monthsMax: 12,
      success6: 500000, success12: 1000000,  // 취업성공수당: 6개월 50만 + 12개월 100만
      iiJoinMin: 150000, iiJoinMax: 250000,  // Ⅱ유형 참여수당 15~25만원(1회)
      iiVisitPer: 20000, iiVisitCount: 5     // 참여장려수당 2만원 × 최대 5회
    },
    early: {
      minRemainRatio: 0.5,  // 소정급여일수의 1/2 이상 남기고 재취업
      waitDays: 14,         // 실업의 신고일부터 14일이 지난 후 재취업
      monthsNormal: 12,     // 12개월 이상 계속 고용
      monthsSenior: 6,      // 이직일 당시 65세 이상: 6개월 이상 인정
      seniorAge: 65,
      wageCap: 5740000      // 월 임금 574만원 이상이면 지급 제외 (고용노동부 고시, 2026 기준)
    }
  };

  function num(v) {
    if (typeof v === 'number') return isFinite(v) ? v : 0;
    if (v == null) return 0;
    var n = Number(String(v).replace(/[^0-9.\-]/g, ''));
    return isFinite(n) ? n : 0;
  }

  function won(n) {
    var v = Math.round(num(n));
    var neg = v < 0;
    var s = String(Math.abs(v)).replace(/\B(?=(?:\d{3})+(?!\d))/g, ',');
    return (neg ? '-' : '') + s + '원';
  }

  function manwon(n) {
    var v = Math.round(num(n));
    if (v >= 100000000) return (Math.round(v / 100000000 * 10) / 10) + '억 원';
    if (v >= 10000) return (Math.round(v / 10000 * 10) / 10) + '만 원';
    return v + '원';
  }

  function clampSize(v) {
    var n = Math.round(num(v));
    if (n < 1) return 1;
    if (n > 20) return 20;
    return n;
  }

  function clampInt(v, lo, hi) {
    var n = Math.round(num(v));
    if (n < lo) return lo;
    if (n > hi) return hi;
    return n;
  }

  // 기준 중위소득 — 8인 이상은 7인 + (7인 − 6인) × (n − 7)
  function medianFor(size) {
    var n = clampSize(size);
    if (n <= 7) return RULES.median[n];
    return RULES.median[7] + (RULES.median[7] - RULES.median[6]) * (n - 7);
  }

  // 기준 중위소득 대비 비율 금액 (원 단위 반올림)
  function rateAmount(size, rate) {
    return Math.round(medianFor(size) * rate);
  }

  /* =========================================================
     1) 국민취업지원제도 2027 — 참여 유형 자가진단
     input: { age, size, income, asset, workDays, workHours, special, military }
     ========================================================= */
  function assessType(input) {
    var d = input || {};
    var K = RULES.kua;
    var age = clampInt(d.age, 0, 120);
    var size = clampSize(d.size || 1);
    var income = Math.max(0, num(d.income));
    var asset = Math.max(0, num(d.asset));
    var workDays = Math.max(0, num(d.workDays));
    var workHours = Math.max(0, num(d.workHours));
    var special = !!d.special;
    var military = !!d.military;

    var median = medianFor(size);
    var th = {
      r60: Math.round(median * K.iRate),
      r100: Math.round(median * K.iiRate),
      r120: Math.round(median * K.youthIRate)
    };
    var incomeRatio = median > 0 ? Math.round(income / median * 1000) / 10 : 0;
    var assetOk4 = asset <= K.iAsset;
    var assetOk5 = asset <= K.youthIAsset;
    var incomeOk60 = income <= th.r60;
    var incomeOk100 = income <= th.r100;
    var incomeOk120 = income <= th.r120;
    var workOk = workDays >= K.workDays || workHours >= K.workHours;

    // 청년 첫취업지원제도: 만 15~34세, 병역의무 이행자는 최대 3년 가산(최대 37세)
    var youth = age >= K.ageMin && (age <= K.youthMax || (military && age <= K.youthMax + K.youthMilExtra));
    var inAge = age >= K.ageMin && age <= K.ageMax;

    var routes = [];   // { key, name, short, tone, reasons[] }
    var blockers = [];

    if (!inAge && !youth) {
      blockers.push('나이 기준 밖(만 15~69세). 청년 첫취업지원제도는 만 15~34세(병역 최대 3년 가산).');
    } else if (youth) {
      // 2027년부터 15~34세 청년 유형은 ‘청년 첫취업지원제도(K-유스개런티)’로 개편
      if (incomeOk120 && assetOk5) {
        routes.push({
          key: 'youth1', tone: 'ok',
          name: '청년 첫취업지원제도 Ⅰ유형',
          short: '구직촉진수당 월 65만원 × 최대 6개월',
          reasons: ['만 15~34세(병역 최대 3년 가산) · 취업경험 무관',
            '가구 소득 중위소득 120% 이하(' + won(th.r120) + ') · 재산 5억원 이하']
        });
      }
      routes.push({
        key: 'youth2', tone: routes.length ? 'sub' : 'ok',
        name: '청년 첫취업지원제도 Ⅱ유형',
        short: '취업지원서비스 + 참여수당 15~25만원',
        reasons: ['만 15~34세(병역 최대 3년 가산) · 소득·재산 요건 없음',
          'Ⅰ유형에 해당하지 않아도 참여 가능']
      });
    } else {
      // 만 35~69세
      if (incomeOk60 && assetOk4 && workOk) {
        routes.push({
          key: 'i1', tone: 'ok',
          name: '국민취업지원제도 Ⅰ유형 — 요건심사형',
          short: '구직촉진수당 월 65만원 × 최대 6개월',
          reasons: ['만 15~69세 · 중위소득 60% 이하(' + won(th.r60) + ') · 재산 4억원 이하',
            '최근 2년 이내 100일(또는 800시간) 이상 취업경험 — 요건 충족 시 의무 지원']
        });
      } else if (incomeOk60 && assetOk4 && !workOk) {
        routes.push({
          key: 'i1sel', tone: 'ok',
          name: '국민취업지원제도 Ⅰ유형 — 선발형(비경활)',
          short: '구직촉진수당 월 65만원 × 최대 6개월 (예산 범위 선발)',
          reasons: ['만 15~69세 · 중위소득 60% 이하(' + won(th.r60) + ') · 재산 4억원 이하',
            '최근 2년 취업경험 100일(800시간) 미만 — 예산 상황에 따라 선별 지원']
        });
      }
      if (age >= K.iiAgeMin && age <= K.ageMax && incomeOk100) {
        routes.push({
          key: 'ii', tone: routes.length ? 'sub' : 'ok',
          name: '국민취업지원제도 Ⅱ유형 — 중장년',
          short: '참여수당 15~25만원 + 참여장려수당 최대 10만원',
          reasons: ['만 35~69세 · 가구 소득 중위소득 100% 이하(' + won(th.r100) + ')',
            '취업경험·재산 요건 없음']
        });
      }
      if (special) {
        routes.push({
          key: 'iis', tone: routes.length ? 'sub' : 'ok',
          name: '국민취업지원제도 Ⅱ유형 — 특정계층',
          short: '참여수당 15~25만원 + 참여장려수당 최대 10만원',
          reasons: ['만 15~69세 · 소득·재산 요건 없음 · 특정계층(생계급여 수급자, 한부모, 결혼이민자 등)']
        });
      }
      if (!incomeOk60) blockers.push('Ⅰ유형 소득 기준(중위 60% · ' + won(th.r60) + ') 초과 — 이 가구 소득 ' + won(income));
      if (!assetOk4) blockers.push('Ⅰ유형 재산 기준(4억원) 초과 — 이 가구 재산 ' + manwon(asset));
      if (!workOk && incomeOk60 && assetOk4) blockers.push('최근 2년 취업경험 100일(800시간) 미만 — 선발형으로만 신청 가능');
      if (age < K.iiAgeMin && !special) blockers.push('Ⅱ유형 중장년 기준은 만 35~69세입니다.');
      if (!incomeOk100 && age >= K.iiAgeMin) blockers.push('Ⅱ유형 중장년 소득 기준(중위 100% · ' + won(th.r100) + ') 초과');
    }

    // 취업성공수당 대상: 신청 당시 가구 중위소득 60% 이하 또는 Ⅱ유형 특정계층
    var successEligible = incomeOk60 || special;

    var primary = routes.length ? routes[0].key : 'none';

    return {
      age: age, size: size, income: income, asset: asset,
      workDays: workDays, workHours: workHours, special: special, military: military,
      median: median, thresholds: th, incomeRatio: incomeRatio,
      incomeOk60: incomeOk60, incomeOk100: incomeOk100, incomeOk120: incomeOk120,
      assetOk4: assetOk4, assetOk5: assetOk5, workOk: workOk,
      youth: youth, inAge: inAge,
      routes: routes, primary: primary, successEligible: successEligible,
      blockers: blockers
    };
  }

  /* =========================================================
     2) 구직촉진수당·취업성공수당 계산
     input: { family, familyDouble }
       family: 부양가족 수(만 18세 이하 · 만 70세 이상 · 중증장애인)
       familyDouble: 그중 (18세 이하 또는 70세 이상)이면서 중증장애인인 사람 수
     ========================================================= */
  function calcAllowance(input) {
    var d = input || {};
    var K = RULES.kua;
    var family = clampInt(d.family, 0, 10);
    var doubleCount = clampInt(d.familyDouble, 0, family);

    var counted = Math.min(family, K.familyMaxCount);
    var baseExtra = counted * K.familyPer;
    var doubleExtra = Math.min(doubleCount, K.familyMaxCount) * K.familyDouble;
    var extra = Math.min(baseExtra + doubleExtra, K.familyMax);
    var monthly = K.allowanceMonthly + extra;
    var total6 = monthly * K.months;
    var total12split = Math.floor(total6 / 2); // 6개월분을 12개월로 나눠 받아도 총액 동일
    var successTotal = K.success6 + K.success12;

    return {
      family: family, familyDouble: doubleCount, counted: counted,
      baseExtra: baseExtra, doubleExtra: doubleExtra, extra: extra,
      monthly: monthly, months: K.months, total6: total6,
      monthly2026: K.allowance2026 + extra,
      total12splitMonthly: total12split,
      success6: K.success6, success12: K.success12, successTotal: successTotal,
      iiJoinMin: K.iiJoinMin, iiJoinMax: K.iiJoinMax,
      iiVisitTotal: K.iiVisitPer * K.iiVisitCount,
      iiMaxTotal: K.iiJoinMax + K.iiVisitPer * K.iiVisitCount,
      grandTotalWithSuccess: total6 + successTotal
    };
  }

  /* =========================================================
     3) 조기재취업수당 계산 (실업급여)
     input: { daily, totalDays, usedDays, age, months }
     ========================================================= */
  function calcEarly(input) {
    var d = input || {};
    var E = RULES.early;
    var daily = Math.max(0, num(d.daily));
    var totalDays = clampInt(d.totalDays, 0, 400);
    var usedDays = clampInt(d.usedDays, 0, 400);
    var age = clampInt(d.age, 0, 120);
    var months = Math.max(0, num(d.months));

    var remain = Math.max(0, totalDays - usedDays);
    var remainRatio = totalDays > 0 ? remain / totalDays : 0;
    var halfOk = totalDays > 0 && remain * 2 >= totalDays;
    var senior = age >= E.seniorAge;
    var monthsNeeded = senior ? E.monthsSenior : E.monthsNormal;
    var durationOk = months >= monthsNeeded;
    var eligible = totalDays > 0 && halfOk && durationOk;
    var amount = halfOk ? Math.floor(daily * remain * E.minRemainRatio) : 0;
    var maxAmount = Math.floor(daily * totalDays * E.minRemainRatio);
    var usedAmount = Math.floor(daily * usedDays); // 이미 받은 구직급여(참고)

    var blockers = [];
    if (!halfOk) blockers.push('재취업 전날 기준 남은 소정급여일수가 1/2 미만(' + remain + '일 / ' + totalDays + '일)');
    if (!durationOk) blockers.push('계속 고용 ' + monthsNeeded + '개월 이상 요건 미충족 — 현재 ' + (Math.round(months * 10) / 10) + '개월');
    if (daily > 0) blockers.push('실업 신고일부터 14일이 지난 뒤 재취업했는지, 최후 이직 사업주 재고용·채용 약속·공무원 채용·월 574만원 이상 임금이 아닌지 확인');

    return {
      daily: daily, totalDays: totalDays, usedDays: usedDays, age: age, months: months,
      remain: remain, remainRatio: Math.round(remainRatio * 1000) / 10,
      halfOk: halfOk, senior: senior, monthsNeeded: monthsNeeded, durationOk: durationOk,
      eligible: eligible, amount: amount, maxAmount: maxAmount, usedAmount: usedAmount,
      wageCap: E.wageCap,
      lowerDaily2027: Math.round(10700 * 8 * 0.8), // 2027 최저임금 10,700원 기준 하한 68,480원
      blockers: blockers
    };
  }

  return {
    RULES: RULES,
    num: num, won: won, manwon: manwon,
    medianFor: medianFor, rateAmount: rateAmount,
    assessType: assessType,
    calcAllowance: calcAllowance,
    calcEarly: calcEarly
  };
});
