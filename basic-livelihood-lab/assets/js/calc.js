/* 2027 기초생활보장·긴급복지 자격 확인소 — 계산 엔진 (Basic Livelihood & Emergency Welfare Lab)
 * 기준: 2026년 12월 23일 확인 · 보건복지부고시 제2026-157호(2027. 1. 1. 시행)
 *   - 2027년 기준 중위소득 및 생계·의료급여 선정기준
 *   - 2027년 긴급복지 소득기준(중위 75%), 2026년 고시 긴급지원 금액·재산기준(2027 일부 발표 예정액 별도 표기)
 *   - 기본재산액·주거용재산 한도액·소득환산율: 2026년 국민기초생활보장사업안내 기준
 * 법적 효력이 있는 판정이 아니라, 공개된 기준표로 대략의 자격을 미리 확인해 보는 참고용 모델입니다.
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.WelfareCheck = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  var RULES = {
    year: 2027,
    checkDate: '2026-12-23',
    maxSize: 7,
    rates: { livelihood: 0.32, medical: 0.40, housing: 0.48, education: 0.50, chasangwi: 0.50, emergency: 0.75 },
    // 2027년 기준 중위소득 (원/월) — 보건복지부고시 제2026-157호
    median: [0, 2736042, 4480645, 5718091, 6929885, 8063019, 9129201, 10152665],
    // 급여별 선정기준 (원/월) — 위 고시 및 복지부 2027년 기준 공표표
    standards: {
      livelihood: [0, 875533, 1433806, 1829789, 2217563, 2580166, 2921344, 3248853],
      medical:    [0, 1094417, 1792258, 2287236, 2771954, 3225208, 3651680, 4061066],
      housing:    [0, 1313300, 2150710, 2744684, 3326345, 3870249, 4382016, 4873279],
      education:  [0, 1368021, 2240323, 2859046, 3464943, 4031510, 4564601, 5076333]
    },
    // 지역별 기본재산액 (소득환산 제외, 원)
    basicAsset: { seoul: 99000000, gyeonggi: 80000000, metro: 77000000, other: 53000000 },
    // 지역별 주거용재산 한도액 (원)
    housingCap: { seoul: 172000000, gyeonggi: 151000000, metro: 146000000, other: 112000000 },
    regionName: { seoul: '서울', gyeonggi: '경기', metro: '광역시·세종·창원', other: '그 외 지역' },
    // 재산의 종류별 소득환산율 (월)
    convert: { housing: 0.0104, general: 0.0417, finance: 0.0626, car: 1.0 },
    // 금융재산 공제: 생활준비금 500만원
    financeDeduction: 5000000,
    // 긴급복지 (2026년 고시 기준 재산·금융재산 기준, 2027년 4인 발표치와 같은 구조)
    emergency: {
      assetLimit: { metro: 241000000, small: 152000000, rural: 130000000 },
      housingDeduct: { metro: 69000000, small: 42000000, rural: 35000000 },
      regionName: { metro: '대도시 (특별시·광역시·특례시)', small: '중소도시 (도의 시·세종)', rural: '농어촌 (도의 군)' },
      financeExtraBase: 6000000, // 금융재산 기준 = 중위소득 + 600만원
      financeExtraHousing: 2000000, // 주거지원은 +200만원
      // 2026년 고시 월 생계지원금 (「긴급지원 지원금액 및 재산의 합계액 기준」, 보건복지부고시 제2025-210호)
      living2026: [0, 783000, 1286600, 1644000, 1994600, 2324400, 2636700],
      living2026Step: 301000, // 7인 이상 1인 증가마다
      // 2027년 복지부 발표 예정액 (고시 전) — 알려진 가구원 수만
      living2027Announced: { 1: 804700, 4: 2040000 },
      period: { base: 3, max: 6 } // 개월
    },
    emergencyReasons: [
      { key: 'death',    name: '주소득자의 사망·가출·행방불명·구금시설 수용' },
      { key: 'illness',  name: '중한 질병 또는 부상' },
      { key: 'abuse',    name: '방임·유기·학대·가정폭력·성폭력' },
      { key: 'disaster', name: '화재·자연재해 등으로 거주 주택·건물에서 생활이 곤란' },
      { key: 'jobloss',  name: '주소득자·부소득자의 휴업·폐업·실직' },
      { key: 'utility',  name: '단전·단수·단가스, 건강보험료 체납 등 생계 곤란' }
    ]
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
    var s = String(Math.abs(v)).replace(/\B(?=(\d{3})+(?!\d))/g, ',');
    return (neg ? '-' : '') + s + '원';
  }

  function shortWon(n) {
    var v = Math.round(num(n));
    if (v === 0) return '0원';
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

  // 기준 중위소득 — 8인 이상은 7인 + (7인 − 6인) × (n − 7)
  function medianFor(size) {
    var n = clampSize(size);
    if (n <= 7) return RULES.median[n];
    return RULES.median[7] + (RULES.median[7] - RULES.median[6]) * (n - 7);
  }

  // 급여별 선정기준 — 8인 이상은 7인 + (7인 − 6인) × (n − 7)
  function standardFor(benefit, size) {
    var arr = RULES.standards[benefit];
    if (!arr) return 0;
    var n = clampSize(size);
    if (n <= 7) return arr[n];
    return arr[7] + (arr[7] - arr[6]) * (n - 7);
  }

  function basicAssetFor(region) { return RULES.basicAsset[region] != null ? RULES.basicAsset[region] : RULES.basicAsset.other; }
  function housingCapFor(region) { return RULES.housingCap[region] != null ? RULES.housingCap[region] : RULES.housingCap.other; }

  /* ---------------- 기초생활보장 자격 확인 ---------------- */
  // input: { size, region, income, deduction, house, general, finance, car, debt }
  function calcLivelihood(input) {
    var d = input || {};
    var size = clampSize(d.size || 1);
    var region = RULES.basicAsset[d.region] != null ? d.region : 'other';
    var median = medianFor(size);
    var basicAsset = basicAssetFor(region);
    var housingCap = housingCapFor(region);

    var incomeRaw = Math.max(0, num(d.income));
    var deduction = Math.max(0, num(d.deduction));
    var incomeEval = Math.max(0, incomeRaw - deduction);

    // 1) 재산 종류별 가액
    var house = Math.max(0, num(d.house));
    var general = Math.max(0, num(d.general));
    var finance = Math.max(0, num(d.finance));
    var car = Math.max(0, num(d.car));
    var debt = Math.max(0, num(d.debt));

    // 2) 주거용재산 한도액 초과분은 일반재산으로
    var houseUsed = Math.min(house, housingCap);
    var houseExcess = Math.max(0, house - housingCap);
    var generalPool = general + houseExcess;

    // 3) 부채 차감: 주거용 → 일반 → 금융 (자동차가액에서는 차감하지 않음)
    var h = houseUsed, g = generalPool, f = finance, left = debt;
    var d1 = Math.min(h, left); h -= d1; left -= d1;
    var d2 = Math.min(g, left); g -= d2; left -= d2;
    var d3 = Math.min(f, left); f -= d3; left -= d3;

    // 4) 기본재산액 공제: 주거용 → 일반
    var b = basicAsset;
    var b1 = Math.min(h, b); h -= b1; b -= b1;
    var b2 = Math.min(g, b); g -= b2; b -= b2;

    // 5) 금융재산 생활준비금 공제
    var financeBase = Math.max(0, f - RULES.financeDeduction);

    var incomeHousing = Math.round(h * RULES.convert.housing);
    var incomeGeneral = Math.round(g * RULES.convert.general);
    var incomeFinance = Math.round(financeBase * RULES.convert.finance);
    var incomeCar = Math.round(car * RULES.convert.car);
    var assetIncome = incomeHousing + incomeGeneral + incomeFinance + incomeCar;

    var recognized = incomeEval + assetIncome;
    var ratio = Math.round(recognized / median * 1000) / 10;

    var std = {
      livelihood: standardFor('livelihood', size),
      medical: standardFor('medical', size),
      housing: standardFor('housing', size),
      education: standardFor('education', size)
    };

    var okLiv = recognized <= std.livelihood;
    var okMed = recognized <= std.medical;
    var okHou = recognized <= std.housing;
    var okEdu = recognized <= std.education;
    var half = Math.round(median * RULES.rates.chasangwi);
    var okCha = recognized <= half && !okLiv && !okMed;

    var eligible = [];
    if (okLiv) eligible.push('livelihood');
    if (okMed) eligible.push('medical');
    if (okHou) eligible.push('housing');
    if (okEdu) eligible.push('education');

    var verdict = 'none';
    if (okLiv) verdict = 'livelihood';
    else if (okMed) verdict = 'medical';
    else if (okHou) verdict = 'housing';
    else if (okEdu) verdict = 'education';
    else if (okCha) verdict = 'chasangwi';

    return {
      size: size, region: region, regionName: RULES.regionName[region],
      median: median, basicAsset: basicAsset, housingCap: housingCap,
      incomeRaw: incomeRaw, deduction: deduction, incomeEval: incomeEval,
      house: house, general: general, finance: finance, car: car, debt: debt,
      houseUsed: houseUsed, houseExcess: houseExcess,
      asset: {
        housing: incomeHousing, general: incomeGeneral, finance: incomeFinance, car: incomeCar,
        total: assetIncome,
        housingBase: h, generalBase: g, financeBase: financeBase
      },
      assetIncome: assetIncome,
      recognized: recognized, ratio: ratio,
      standards: std,
      half: half,
      ok: { livelihood: okLiv, medical: okMed, housing: okHou, education: okEdu, chasangwi: okCha },
      eligible: eligible,
      livelihoodGap: okLiv ? (std.livelihood - recognized) : 0,
      verdict: verdict
    };
  }

  /* ---------------- 긴급복지 자격 확인 ---------------- */
  // input: { size, region: 'metro'|'small'|'rural', income, general, house, finance, debt, reasons: [key...] }
  function emergencyLiving2026(size) {
    var n = clampSize(size);
    var E = RULES.emergency;
    if (n <= 6) return E.living2026[n];
    return E.living2026[6] + E.living2026Step * (n - 6);
  }

  function emergencyFinanceLimit(size, forHousing) {
    var E = RULES.emergency;
    var base = medianFor(size) + E.financeExtraBase + (forHousing ? E.financeExtraHousing : 0);
    return Math.floor(base / 1000) * 1000;
  }

  function calcEmergency(input) {
    var d = input || {};
    var E = RULES.emergency;
    var size = clampSize(d.size || 1);
    var region = E.assetLimit[d.region] != null ? d.region : 'metro';
    var median = medianFor(size);
    var incomeLimit = Math.round(median * RULES.rates.emergency);

    var income = Math.max(0, num(d.income));
    var general = Math.max(0, num(d.general));
    var house = Math.max(0, num(d.house));
    var finance = Math.max(0, num(d.finance));
    var debt = Math.max(0, num(d.debt));
    var reasons = Array.isArray(d.reasons) ? d.reasons.filter(function (k) { return !!k; }) : [];

    var housingDeduct = Math.min(house, E.housingDeduct[region]);
    var assetTotal = general + finance - debt - housingDeduct;
    if (assetTotal < 0) assetTotal = 0;
    var assetLimit = E.assetLimit[region];
    var financeLimit = emergencyFinanceLimit(size, false);
    var financeLimitHousing = emergencyFinanceLimit(size, true);

    var incomeOk = income <= incomeLimit;
    var assetOk = assetTotal <= assetLimit;
    var financeOk = finance <= financeLimit;
    var reasonsOk = reasons.length > 0;
    var eligible = incomeOk && assetOk && financeOk && reasonsOk;

    var living2026 = emergencyLiving2026(size);
    var living2027 = E.living2027Announced[size] != null ? E.living2027Announced[size] : null;

    // 어떤 기준에서 걸렸는지
    var blockers = [];
    if (!incomeOk) blockers.push('income');
    if (!assetOk) blockers.push('asset');
    if (!financeOk) blockers.push('finance');
    if (!reasonsOk) blockers.push('reason');

    return {
      size: size, region: region, regionName: E.regionName[region],
      median: median, income: income, incomeLimit: incomeLimit, incomeOk: incomeOk,
      general: general, house: house, finance: finance, debt: debt,
      housingDeduct: housingDeduct, assetTotal: assetTotal, assetLimit: assetLimit, assetOk: assetOk,
      financeLimit: financeLimit, financeLimitHousing: financeLimitHousing, financeOk: financeOk,
      reasons: reasons, reasonsOk: reasonsOk,
      eligible: eligible, blockers: blockers,
      living2026: living2026, living2027: living2027,
      periodBase: E.period.base, periodMax: E.period.max,
      total2026: living2026 * E.period.base
    };
  }

  return {
    RULES: RULES,
    num: num, won: won, shortWon: shortWon,
    medianFor: medianFor, standardFor: standardFor,
    basicAssetFor: basicAssetFor, housingCapFor: housingCapFor,
    calcLivelihood: calcLivelihood,
    emergencyLiving2026: emergencyLiving2026, emergencyFinanceLimit: emergencyFinanceLimit,
    calcEmergency: calcEmergency
  };
});
