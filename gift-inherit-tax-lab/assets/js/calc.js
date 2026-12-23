/* 증여·상속세 미리 계산소 — 계산 엔진 (2026년 12월 기준)
 * 근거: 상속세 및 증여세법 제26조(세율)·제53조(증여재산공제)·제53조의2(혼인·출산 증여재산공제)·제55조(과세최저한)·
 *       제18조(기초공제)·제19조(배우자 상속공제)·제20조(그 밖의 인적공제)·제21조(일괄공제)·제22조(금융재산 상속공제)·
 *       제69조(신고세액공제), 2026.1.1.~2026.1.2. 시행 개정 반영 (자녀공제 5천만 원·연로자 5천만 원·미성년/장애인 연 1천만 원·
 *       동거주택 상속공제율 80%), 2026.12.22. 공포 개정(가업상속공제 등)은 세율·일반 공제를 바꾸지 않음
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.GiftInherit = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  var RULES = {
    year: 2026,
    checkDate: '2026-12-23',
    brackets: [
      { upTo: 100000000,  rate: 0.10, cut: 0,        label: '1억 원 이하 · 10%' },
      { upTo: 500000000,  rate: 0.20, cut: 10000000, label: '1억 초과 5억 이하 · 20%' },
      { upTo: 1000000000, rate: 0.30, cut: 60000000, label: '5억 초과 10억 이하 · 30%' },
      { upTo: 3000000000, rate: 0.40, cut: 160000000, label: '10억 초과 30억 이하 · 40%' },
      { upTo: Infinity,   rate: 0.50, cut: 460000000, label: '30억 초과 · 50%' }
    ],
    giftMinTaxBase: 500000,          // 과세표준 50만 원 미만은 증여세 미부과
    giftAddPrevMin: 10000000,        // 10년 내 동일인 증여 과세가액 합계 1천만 원 이상이면 합산
    marriageBirth: 100000000,        // 혼인·출산 증여재산공제 1억 원 (합산 한도 1억)
    inheritance: {
      basic: 200000000,              // 기초공제 2억 원
      child: 50000000,               // 자녀 1명당 5천만 원
      minorYear: 10000000,           // 미성년자 1년당 1천만 원
      elderly: 50000000,             // 65세 이상 1명당 5천만 원
      disabledYear: 10000000,        // 장애인 기대여명 1년당 1천만 원
      lump: 500000000,               // 일괄공제 5억 원
      spouseMin: 500000000,          // 배우자 상속공제 최소 5억 원
      spouseMax: 3000000000,         // 배우자 상속공제 최대 30억 원
      finLimit: 200000000,           // 금융재산 상속공제 한도 2억 원
      finMin: 20000000,              // 순금융재산 2천만 원 초과 시 최소 2천만 원
      houseRate: 0.8,                // 동거주택 상속공제율 80% (2026년 개정)
      houseLimit: 600000000          // 동거주택 상속공제 한도 6억 원
    },
    reportCredit: 0.03,              // 기한 내 신고세액공제 3%
    surchargeSkip: 0.30,             // 세대생략 할증 30%
    surchargeSkipMinor20eok: 0.40    // 미성년자가 20억 초과 증여 시 40%
  };

  var RELATIONS = {
    parent_adult: { key: 'parent_adult', label: '직계존속(부모·조부모) → 성년 자녀', short: '성년 자녀', limit: 50000000 },
    parent_minor: { key: 'parent_minor', label: '직계존속 → 미성년 자녀', short: '미성년 자녀', limit: 20000000 },
    spouse:       { key: 'spouse',       label: '배우자 → 배우자', short: '배우자', limit: 600000000 },
    child_parent: { key: 'child_parent', label: '직계비속(자녀) → 부모·조부모', short: '부모·조부모', limit: 50000000 },
    other_kin:    { key: 'other_kin',    label: '기타 친족(4촌 이내 혈족·3촌 이내 인척)', short: '기타 친족', limit: 10000000 },
    none:         { key: 'none',         label: '그 밖의 관계(증여재산공제 없음)', short: '공제 없음', limit: 0 }
  };

  function num(v, fallback) {
    if (typeof v === 'number' && isFinite(v)) return v;
    if (v === null || v === undefined || v === '') return fallback || 0;
    var n = Number(String(v).replace(/[^0-9.-]/g, ''));
    return isFinite(n) ? n : (fallback || 0);
  }
  function nonNeg(v) { return Math.max(0, Math.floor(num(v, 0))); }
  function clamp(v, lo, hi) { return Math.min(hi, Math.max(lo, v)); }
  function pad2(n) { return (n < 10 ? '0' : '') + n; }

  function won(n) {
    var v = Math.round(Number(n) || 0);
    return String(v).replace(/\B(?=(\d{3})+(?!\d))/g, ',') + '원';
  }
  function wonNeg(n) { return n < 0 ? '-' + won(-n) : won(n); }

  /** 짧은 금액 표기: 1억 이상은 "x.xx억 원", 미만은 "x만 원" */
  function shortWon(n) {
    var v = Math.round(Number(n) || 0);
    var abs = Math.abs(v);
    var sign = v < 0 ? '-' : '';
    if (abs >= 100000000) {
      var eok = abs / 100000000;
      var s = (Math.round(eok * 100) / 100).toFixed(2).replace(/\.?0+$/, '');
      return sign + s + '억 원';
    }
    if (abs >= 10000) return sign + Math.round(abs / 10000).toLocaleString('ko-KR') + '만 원';
    return sign + won(abs);
  }

  /** 과세표준 → 산출세액 (상속세·증여세 공통 5단계 누진세율) */
  function bracketTax(base) {
    var b = Math.max(0, Math.floor(num(base, 0)));
    if (b <= 0) return { tax: 0, rate: 0, cut: 0, label: '과세표준 없음(0원)' };
    for (var i = 0; i < RULES.brackets.length; i++) {
      var r = RULES.brackets[i];
      if (b <= r.upTo) {
        return { tax: Math.max(0, Math.floor(b * r.rate) - r.cut), rate: r.rate, cut: r.cut, label: r.label };
      }
    }
    return { tax: 0, rate: 0, cut: 0, label: '' };
  }

  /** 증여일·상속개시일(YYYY-MM-DD)이 속한 달의 말일부터 addMonths개월 되는 날 */
  function reportDue(dateStr, addMonths) {
    var m = /^(\d{4})-(\d{1,2})-(\d{1,2})$/.exec(String(dateStr || '').trim());
    if (!m) return null;
    var y = Number(m[1]), mo = Number(m[2]);
    if (mo < 1 || mo > 12) return null;
    var total = (mo - 1) + addMonths;
    var ny = y + Math.floor(total / 12);
    var nm = ((total % 12) + 12) % 12;            // 0-based month
    var lastDay = new Date(Date.UTC(ny, nm + 1, 0)).getUTCDate();
    return ny + '-' + pad2(nm + 1) + '-' + pad2(lastDay);
  }

  function dueText(due) {
    if (!due) return '—';
    var p = due.split('-');
    return p[0] + '년 ' + Number(p[1]) + '월 ' + Number(p[2]) + '일';
  }

  /** 증여세 계산
   * raw: { relation, amount, prev, usedDeduction, marriageBirth, generationSkip, filedOnTime, date }
   */
  function calcGift(raw) {
    var r = raw || {};
    var rel = RELATIONS[r.relation] || RELATIONS.parent_adult;
    var amount = nonNeg(r.amount);
    var prev = nonNeg(r.prev);                       // 10년 이내 동일인(직계존속은 그 배우자 포함) 증여재산가액 합계
    var used = nonNeg(r.usedDeduction);              // 이미 사용한 증여재산공제 (10년 누적)
    var added = prev >= RULES.giftAddPrevMin ? prev : 0;
    var gross = amount + added;                      // 증여세 과세가액
    var basicRemain = Math.max(0, rel.limit - used);
    var married = !!r.marriageBirth && (rel.key === 'parent_adult' || rel.key === 'parent_minor');
    var marriage = married ? RULES.marriageBirth : 0; // 혼인·출산 공제 (직계존속으로부터만)
    var deduction = Math.min(gross, basicRemain + marriage);
    var taxBase = Math.max(0, gross - deduction);
    var belowMin = taxBase < RULES.giftMinTaxBase;
    var bt = belowMin ? { tax: 0, rate: 0, cut: 0, label: '과세최저한(50만 원) 미만 → 증여세 없음' } : bracketTax(taxBase);
    var tax = bt.tax;
    var skipRate = 0;
    if (r.generationSkip) skipRate = (rel.key === 'parent_minor' && amount > 2000000000) ? RULES.surchargeSkipMinor20eok : RULES.surchargeSkip;
    var surcharge = Math.floor(tax * skipRate);
    var beforeCredit = tax + surcharge;
    var credit = r.filedOnTime ? Math.floor(beforeCredit * RULES.reportCredit) : 0;
    var payable = beforeCredit - credit;
    var due = reportDue(r.date, 3);
    return {
      relation: rel, amount: amount, prev: prev, added: added, gross: gross,
      basicLimit: rel.limit, used: used, basicRemain: basicRemain, marriage: marriage,
      deduction: deduction, taxBase: taxBase, belowMin: belowMin,
      rate: bt.rate, cut: bt.cut, band: bt.label, tax: tax,
      skipRate: skipRate, surcharge: surcharge, beforeCredit: beforeCredit,
      credit: credit, payable: payable, due: due
    };
  }

  /** 상속세 계산
   * raw: { estate, priorGift, debt, financialNet, spouse, spouseActual, children,
   *        minorYears, elderly, disabledYears, soleSpouse, giftHouse, filedOnTime, date }
   */
  function calcInherit(raw) {
    var r = raw || {};
    var I = RULES.inheritance;
    var estate = nonNeg(r.estate);
    var prior = nonNeg(r.priorGift);
    var debt = nonNeg(r.debt);
    var gross = Math.max(0, estate + prior - debt);   // 상속세 과세가액
    var children = clamp(Math.round(num(r.children, 0)), 0, 20);
    var minorYears = clamp(Math.round(num(r.minorYears, 0)), 0, 200);
    var elderly = clamp(Math.round(num(r.elderly, 0)), 0, 20);
    var disabledYears = clamp(Math.round(num(r.disabledYears, 0)), 0, 300);

    var personal = children * I.child + minorYears * I.minorYear + elderly * I.elderly + disabledYears * I.disabledYear;
    var individual = I.basic + personal;
    var sole = !!r.soleSpouse;
    var baseDed, baseMode;
    if (sole) {
      baseDed = individual;
      baseMode = '기초공제 2억 + 인적공제 (배우자 단독 상속은 일괄공제 적용 불가)';
    } else if (individual >= I.lump) {
      baseDed = individual;
      baseMode = '기초공제 2억 + 인적공제 (일괄공제 5억보다 큼)';
    } else {
      baseDed = I.lump;
      baseMode = '일괄공제 5억 원';
    }

    var spouseShare = 0, spouseLimit = 0, spouseDed = 0, spouseMode = '';
    if (r.spouse) {
      if (sole) spouseShare = 1;
      else if (children > 0) spouseShare = 1.5 / (1.5 + children);
      else spouseShare = 1.5 / 3.5;                 // 배우자와 직계존속(2명 가정) 공동상속
      spouseLimit = Math.min(Math.floor(gross * spouseShare), I.spouseMax);
      var actual = nonNeg(r.spouseActual);
      if (actual < I.spouseMin) {
        spouseDed = I.spouseMin;                    // 실제 상속액이 없거나 5억 미만이면 5억 공제
        spouseMode = '실제 상속액 5억 원 미만 → 최소 5억 원 공제';
      } else {
        spouseDed = Math.min(actual, spouseLimit);
        spouseMode = actual <= spouseLimit ? '실제 상속액 공제' : '법정상속분 한도까지 공제';
      }
      spouseDed = Math.min(spouseDed, gross);
    }

    var fin = nonNeg(r.financialNet);
    var finDed = fin <= I.finMin ? fin : Math.min(I.finLimit, Math.max(Math.floor(fin * 0.2), I.finMin));

    var houseVal = nonNeg(r.giftHouse);
    var houseDed = houseVal > 0 && !sole ? Math.min(Math.floor(houseVal * I.houseRate), I.houseLimit) : 0;

    var dedSum = baseDed + spouseDed + finDed + houseDed;
    var totalDed = Math.min(gross, dedSum);
    var taxBase = Math.max(0, gross - totalDed);
    var bt = taxBase <= 0 ? { tax: 0, rate: 0, cut: 0, label: '과세표준 없음(0원)' } : bracketTax(taxBase);
    var credit = r.filedOnTime ? Math.floor(bt.tax * RULES.reportCredit) : 0;
    var payable = bt.tax - credit;
    var due = reportDue(r.date, 6);

    return {
      estate: estate, prior: prior, debt: debt, gross: gross, children: children,
      minorYears: minorYears, elderly: elderly, disabledYears: disabledYears,
      personal: personal, individual: individual, baseDed: baseDed, baseMode: baseMode, sole: sole,
      spouse: !!r.spouse, spouseShare: spouseShare, spouseLimit: spouseLimit, spouseDed: spouseDed, spouseMode: spouseMode,
      fin: fin, finDed: finDed, houseVal: houseVal, houseDed: houseDed,
      dedSum: dedSum, totalDed: totalDed, taxBase: taxBase, rate: bt.rate, cut: bt.cut, band: bt.label,
      tax: bt.tax, credit: credit, payable: payable, due: due
    };
  }

  return {
    RULES: RULES, RELATIONS: RELATIONS,
    num: num, won: won, wonNeg: wonNeg, shortWon: shortWon,
    bracketTax: bracketTax, reportDue: reportDue, dueText: dueText,
    calcGift: calcGift, calcInherit: calcInherit
  };
});
