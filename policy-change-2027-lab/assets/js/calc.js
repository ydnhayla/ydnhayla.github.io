/* 2027 달라지는 어르신 의료·연금·가족 혜택 확인소 — 판정 엔진 (UMD, 순수 함수 · 서버 전송 없음)
   기준 확인일 2026-12-26. 확정(법령·고시·의결)과 예정(국회·고시 대기)을 나눠 판정합니다.

   [확정 — 2027-01-01 시행]
   - 국민건강보험법 시행령 별표2(개정 2026-09-15) 5의2: 연간 외래진료 300회 초과 시 301회째부터 본인부담률 90%.
     아동(아동복지법)·임산부(모자보건법)·산정특례 대상 중증장애인·중증/희귀/중증난치질환자는 제외, 공단 과다의료이용심의위원회 예외 가능.
     복지부 보도자료 2026-09-08 「필요한 진료는 보호하고, 과도한 외래 이용은 합리적으로 관리한다」.
   - 보건복지부 제21차 건강보험정책심의위원회(2026-11-27) 7개 질병군 포괄수가 개정: 절삭기(충수절제술·자궁 및 자궁부속기 수술),
     유착방지제(자궁 및 자궁부속기 수술·제왕절개술)를 포괄수가에 포함해 본인부담 80% → 20%. 2027년 1월 시행.
   - 국민연금법: 2027년 1월분부터 보험료율 9.5% → 10.0%(직장가입자 본인 4.75% → 5.0%, 지역·임의가입자 10.0%).
     군복무 크레딧은 2027-01-01 이후 전역자부터 복무기간 전체, 둘째 자녀 출산 크레딧은 2027-01-01 이후 둘째 출생부터 12 → 15개월.
     청년 생애 첫 연금보험료 지원은 2009년생부터(2027-01-01 이후 18세 도달). 국민연금공단 온에어 「2027 달라지는 국민연금 제도」(2026-12-23).
   - 아동수당법(법률 제22101호, 2026-10-20 공포, 2027-01-21 시행): 아동수당·부모급여·첫만남이용권 신청 절차 삭제(시행 이후 출생아부터).
     아동수당 지급 대상은 2027년 10세 미만(아동수당법 부칙, 법률 제21489호) / 2017년생 특례 1~12월분.

   [예정 — 확정과 분리]
   - 65세 이상 완전 무치악 임플란트 2개 급여: 건정심 의결(2026-09-08)·고시 행정예고(공고 제2026-0914호, 2026-11-24, 의견수렴 12-18),
     2027-01-01 시행 목표. 2026-12-24 고시 제2026-278호에는 미반영 → 최종 고시 확정 대기.
     완전틀니 건강보험 지원 후 7년 경과 조건, 평생 2개(위·아래 합산), 본인부담 30%, 오버덴처·뼈이식 비급여.
   - 기초연금: 1~3월은 2026년 기준연금액 349,700원 동결(예산 확정, 소득 하위 45% 이하 1~3월 물가분 월 9,090원 소급 예산 반영).
     4월부터 소득 3구간 차등(하위 30% 380,000원 / 30~45% 약 359,000원 / 45~70% 349,700원), 하위 45% 이하 부부 감액 20% → 10%.
     기초연금법 개정안 대안(의안 2224166)은 2026-12-07 복지위·12-21 법사위 통과 후 본회의 계류(12-29 예정).
     2027년 선정기준액·기준연금액 고시는 12-31 법정기한 전.
   - 아동기본수당(월 20만원, 우대지역 30만원)·아이맞이지원금(첫째 1,000만·둘째 1,200만·셋째 이상 1,500만, 우대지역 +500만):
     2027년 7월 시행 예정, 아동수당법 개정안 법사위 통과·본회의 전. 2027-01-01 이후 출생아부터, 1~6월 출생아는 차액 정산.
     2027년 예산 확정(2026-12-02). */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.PolicyLab = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  var TODAY = '2026-12-26';
  var YEAR = 2027;
  var MIN_BIRTH = 1900;
  var MAX_BIRTH = 2027;

  var OUTPATIENT_LIMIT = 300;
  var OUTPATIENT_RATE = 0.90;

  var PENSION_RATE_2026 = 0.095;
  var PENSION_RATE_2027 = 0.10;
  var PENSION_EMPLOYEE_2026 = 0.0475;
  var PENSION_EMPLOYEE_2027 = 0.05;
  var INCOME_MIN = 410000;   // 기준소득월액 하한(2026.7~2027.6)
  var INCOME_MAX = 6590000;  // 기준소득월액 상한(2026.7~2027.6)

  var BP_BASE = 349700;            // 2026년 기준연금액 · 2027년 1~3월 동일
  var BP_APR = { 1: 380000, 2: 359000, 3: 349700 };   // 4월부터 개정안(예정)
  var BP_APR_BUDGET = { 1: 380000, 2: 358790, 3: 349700 }; // 예산안 물가연동(2구간) 358,790원
  var BP_COUPLE_CUT = 0.20;
  var BP_COUPLE_CUT_LOW = 0.10;
  var BP_RETRO_MONTHLY = 9090;     // 1~3월 물가연동 인상분 소급(월, 예산 기준)
  var BP_RETRO_MONTHS = 3;

  var CHILD_ALLOWANCE = 100000;    // 아동수당 월 10만원(기본)
  var CHILD_BASIC = 200000;        // 아동기본수당 월 20만원(기본지역, 예정)
  var CHILD_BASIC_PREF = 300000;   // 우대지역 월 30만원(예정)
  var BIRTH_GIFT = { 1: 10000000, 2: 12000000, 3: 15000000 }; // 아이맞이지원금(예정)
  var BIRTH_GIFT_PREF_ADD = 5000000;
  var DENTURE_WAIT = 7;
  var DRG_SAVING = { appendectomy: 350000, hysterectomy: 470000, cesarean: 160000 };
  var CREDIT_SECOND_WON = 42910;

  var CHECK_KEYS = ['denture', 'visits', 'pension', 'credit', 'basic', 'child'];

  var STATUS_LABEL = {
    jan: '2027년 1월부터 확정',
    apr: '4월 예정 · 변동 가능',
    jul: '7월 예정 · 변동 가능',
    notice: '1월 목표 · 고시 확정 대기'
  };

  function trim(s) {
    return String(s === null || s === undefined ? '' : s).replace(/^\s+|\s+$/g, '');
  }

  function toInt(v) {
    if (v === null || v === undefined || v === '') return null;
    var s = trim(v).replace(/,/g, '');
    if (!/^-?\d+$/.test(s)) return null;
    var n = parseInt(s, 10);
    return isNaN(n) ? null : n;
  }

  function parseDate(s) {
    var m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(s || ''));
    if (!m) return null;
    return Date.UTC(parseInt(m[1], 10), parseInt(m[2], 10) - 1, parseInt(m[3], 10));
  }

  function round10(n) {
    return Math.floor(n / 10) * 10;
  }

  function won(n) {
    var s = String(Math.round(n));
    var neg = s.charAt(0) === '-';
    if (neg) s = s.slice(1);
    var out = '';
    for (var i = 0; i < s.length; i++) {
      if (i > 0 && (s.length - i) % 3 === 0) out += ',';
      out += s.charAt(i);
    }
    return (neg ? '-' : '') + out;
  }

  function isSenior(birthYear) {
    return birthYear <= 1962; // 2027년 기준 만 65세 이상(1962.12.31 이전 출생)
  }

  /* ---------- 1. 무치악 임플란트 (고시 대기) ---------- */
  function implantCalc(input) {
    var p = input || {};
    var by = toInt(p.birthYear);
    var senior = by !== null && isSenior(by);
    var edentulous = !!p.edentulous;
    if (!senior || !edentulous) {
      return { applies: false, reason: !senior ? '만 65세 이상(1962.12.31 이전 출생)이 아닙니다.' : '완전 무치악(윗턱 또는 아래턱에 치아 없음)이 아닙니다.' };
    }
    var had = !!p.hadDenture;
    var dy = toInt(p.dentureYear);
    var waitUntil = null;
    var available = true;
    var waitNote = '';
    if (had) {
      if (dy === null || dy < 1990 || dy > 2027) {
        available = false;
        waitNote = '완전틀니를 건강보험으로 받은 연도를 확인해 주세요(치과·공단 이력 조회).';
      } else {
        waitUntil = dy + DENTURE_WAIT;
        if (waitUntil > 2027) {
          available = false;
          waitNote = '완전틀니 지원 후 7년이 지나야 합니다 — ' + waitUntil + '년부터 대상입니다(2026년 기준 아직 7년 미경과).';
        } else {
          waitNote = '완전틀니 지원(' + dy + '년) 후 7년 경과 → 2027년 대상 조건 충족.';
        }
      }
    } else {
      waitNote = '완전틀니를 받은 적이 없다면 7년 조건 없이 2027년 1월부터 대상입니다.';
    }
    return {
      applies: true, available: available, waitUntil: waitUntil, waitNote: waitNote,
      count: 2, copay: 0.30, benefits: '약 7만 명 · 1인당 약 228만 원 부담 경감 추산(복지부)',
      exclusions: '오버덴처(피개의치)·뼈이식 등 부가 수술은 비급여, 급여 임플란트를 하면 완전틀니는 중복 지원 불가(부분틀니는 가능).'
    };
  }

  /* ---------- 2. 외래진료 300회 초과 90% (확정) ---------- */
  function outpatientCalc(visits, exempt) {
    var v = toInt(visits);
    if (v === null || v < 0) return { valid: false };
    if (exempt) return { valid: true, applies: false, exempt: true, visits: v, excess: 0 };
    if (v <= OUTPATIENT_LIMIT) return { valid: true, applies: false, exempt: false, visits: v, excess: 0 };
    return { valid: true, applies: true, exempt: false, visits: v, excess: v - OUTPATIENT_LIMIT, limit: OUTPATIENT_LIMIT, rate: OUTPATIENT_RATE, firstAt: OUTPATIENT_LIMIT + 1 };
  }

  /* ---------- 3. 7개 질병군 포괄수가 (확정) ---------- */
  function drgCalc(surgery) {
    if (!surgery) return { applies: false };
    var s = String(surgery);
    if (s === 'appendectomy' || s === 'hysterectomy' || s === 'cesarean') {
      return { applies: true, saving: DRG_SAVING[s], rateBefore: 0.80, rateAfter: 0.20, surgery: s };
    }
    if (s === 'other') return { applies: true, saving: null, rateBefore: 0.80, rateAfter: 0.20, surgery: 'other' };
    return { applies: false };
  }

  /* ---------- 4. 국민연금 보험료율 (확정) ---------- */
  function pensionCalc(worker, income) {
    var inc = toInt(income);
    if (inc === null || inc <= 0) return { valid: false };
    var clamped = false;
    var base = inc;
    if (base < INCOME_MIN) { base = INCOME_MIN; clamped = true; }
    if (base > INCOME_MAX) { base = INCOME_MAX; clamped = true; }
    var rate2026 = worker ? PENSION_EMPLOYEE_2026 : PENSION_RATE_2026;
    var rate2027 = worker ? PENSION_EMPLOYEE_2027 : PENSION_RATE_2027;
    var m2026 = round10(base * rate2026);
    var m2027 = round10(base * rate2027);
    return {
      valid: true, worker: !!worker, income: inc, base: base, clamped: clamped,
      rate2026: rate2026, rate2027: rate2027,
      month2026: m2026, month2027: m2027, diffMonth: m2027 - m2026, diffYear: (m2027 - m2026) * 12
    };
  }

  /* ---------- 5. 군복무 크레딧 (확정) ---------- */
  function militaryCreditCalc(months) {
    var m = toInt(months);
    if (m === null || m < 0 || m > 60) return { valid: false };
    var prev = m >= 6 ? Math.min(m, 12) : 0;
    var next = m;
    return { valid: true, months: m, prev: prev, next: next, add: next - prev };
  }

  /* ---------- 6. 둘째 자녀 출산 크레딧 (확정) ---------- */
  function childCreditCalc() {
    return { prev: 12, next: 15, add: 3, won: CREDIT_SECOND_WON };
  }

  /* ---------- 7. 기초연금 (4월 예정) ---------- */
  function basicPensionCalc(band, couple) {
    var b = toInt(band);
    if (b !== 1 && b !== 2 && b !== 3) return { valid: false };
    var c = !!couple;
    var janEach = c ? Math.round(BP_BASE * (1 - BP_COUPLE_CUT)) : BP_BASE;
    var janTotal = c ? janEach * 2 : BP_BASE;
    var aprBase = BP_APR[b];
    var cut = (c && b <= 2) ? BP_COUPLE_CUT_LOW : BP_COUPLE_CUT;
    var aprEach = c ? Math.round(aprBase * (1 - cut)) : aprBase;
    var aprTotal = c ? aprEach * 2 : aprBase;
    var retro = b <= 2 ? BP_RETRO_MONTHLY * BP_RETRO_MONTHS : 0;
    return {
      valid: true, band: b, couple: c,
      janEach: janEach, janTotal: janTotal,
      aprBase: aprBase, aprBudget: BP_APR_BUDGET[b], aprEach: aprEach, aprTotal: aprTotal,
      cut: cut, diffEach: aprEach - janEach, diffTotal: aprTotal - janTotal,
      retro: retro, retroMonthly: BP_RETRO_MONTHLY
    };
  }

  /* ---------- 8. 아동수당 (확정) ---------- */
  function childAllowanceCalc(birthDate) {
    var s = trim(birthDate);
    if (!s) return { valid: false };
    var d = parseDate(s);
    var y = null;
    if (d !== null) y = parseInt(s.slice(0, 4), 10);
    else {
      var m = /^(\d{4})(?:-(\d{2}))?$/.exec(s);
      if (!m) return { valid: false };
      y = parseInt(m[1], 10);
    }
    if (y < 2000 || y > 2027) return { valid: false };
    var eligible = (y >= 2018) || (y === 2017);
    var special2017 = y === 2017;
    var born2027 = y === 2027;
    var autoNoApply = false;
    var needApply = false;
    var note = '';
    if (!eligible) {
      note = '2016년생 이하는 2027년 아동수당 대상이 아닙니다.';
    } else if (special2017) {
      note = '2017년생 특례 — 나이와 관계없이 2027년 1~12월분을 모두 받습니다(이미 수급 중이면 계속).';
    } else if (born2027) {
      if (d !== null && s >= '2027-01-21') {
        autoNoApply = true;
        note = '2027-01-21 이후 출생 — 신청서 없이 출생한 달부터 지급(지자체 확인·계좌 확인 동의).';
      } else if (d !== null && s >= '2027-01-01') {
        needApply = true;
        note = '2027-01-01~20 출생 — 종전 규정. 출생일 포함 60일 안에 신청해야 출생한 달부터 받습니다.';
      } else {
        needApply = true;
        note = '2027년 1월 21일 이후 출생이면 신청 없이 출생월부터 지급됩니다(그 전 출생은 60일 내 신청).';
      }
    } else {
      needApply = false;
      note = '이미 태어난 아이 — 수급 중이면 2027년에도 계속 받습니다. 한 번도 신청한 적이 없으면 새로 신청해야 합니다(신청한 달부터).';
    }
    var age2027 = born2027 ? 0 : 2027 - y;
    return {
      valid: true, year: y, eligible: eligible, special2017: special2017, born2027: born2027,
      autoNoApply: autoNoApply, needApply: needApply, monthly: CHILD_ALLOWANCE, note: note, age2027: age2027
    };
  }

  /* ---------- 9. 아동기본수당·아이맞이지원금 (7월 예정) ---------- */
  function childBasicCalc(birthDate) {
    var s = trim(birthDate);
    if (!s) return { valid: false };
    var m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(s);
    if (!m) return { valid: false };
    var y = parseInt(m[1], 10);
    var from2027 = s >= '2027-01-01';
    return {
      valid: true, year: y, eligible: from2027,
      monthly: CHILD_BASIC, monthlyPref: CHILD_BASIC_PREF,
      gift: BIRTH_GIFT, giftPrefAdd: BIRTH_GIFT_PREF_ADD,
      firstHalf: from2027 && s <= '2027-06-30'
    };
  }

  /* ---------- 종합 판정 ---------- */
  function assess(input) {
    var p = input || {};
    var by = toInt(p.birthYear);
    if (by === null || by < MIN_BIRTH || by > MAX_BIRTH) {
      return { ok: false, code: 'invalid_birth', message: '출생연도를 1900~2027 사이 네 자리로 입력해 주세요.' };
    }
    var senior = isSenior(by);
    var items = [];
    var counts = { jan: 0, apr: 0, jul: 0, notice: 0 };

    function push(it) {
      if (!it) return;
      it.statusLabel = STATUS_LABEL[it.status] || '';
      counts[it.status] = (counts[it.status] || 0) + 1;
      items.push(it);
    }

    /* 국민연금 보험료 */
    if (p.income !== undefined && p.income !== null && trim(p.income) !== '') {
      var pc = pensionCalc(!!p.worker, p.income);
      if (pc.valid) {
        push({
          key: 'pension', status: 'jan', name: '국민연금 보험료율 9.5% → 10.0%',
          headline: '월 ' + won(pc.diffMonth) + '원↑ (연 ' + won(pc.diffYear) + '원)',
          detail: (pc.worker ? '직장가입자 본인 부담 4.75% → 5.0%' : '지역·임의가입자 9.5% → 10.0%') +
            ' · 기준소득월액 ' + won(pc.base) + '원 기준: ' + won(pc.month2026) + '원 → ' + won(pc.month2027) + '원' +
            (pc.clamped ? ' (기준소득월액 하한 41만·상한 659만 원으로 계산)' : ''),
          effective: '2027년 1월분 보험료부터(2월 10일 납부분)',
          source: '국민연금법 부칙 · 국민연금공단 온에어(2026-12-23)'
        });
      }
    }

    /* 군복무 크레딧 */
    if (p.militaryAfter2027) {
      var mc = militaryCreditCalc(p.serviceMonths);
      if (mc.valid) {
        push({
          key: 'creditMilitary', status: 'jan', name: '군복무 크레딧 — 복무기간 전체 인정',
          headline: mc.add > 0 ? '+ ' + mc.add + '개월 추가 인정' : '복무기간 전체(' + mc.months + '개월) 인정',
          detail: '기존 ' + mc.prev + '개월 → 변경 ' + mc.next + '개월 · 2027년 1월 1일 이후 전역자부터(6개월 미만도 인정)',
          effective: '2027-01-01 이후 군 복무를 마친 사람부터',
          source: '국민연금공단 온에어(2026-12-23)'
        });
      } else {
        push({
          key: 'creditMilitary', status: 'jan', name: '군복무 크레딧 — 복무기간 전체 인정',
          headline: '복무기간 전체 인정',
          detail: '복무 개월 수를 입력하면 기존 12개월 한도와 비교해 드립니다. 2027년 1월 1일 이후 전역자부터 적용.',
          effective: '2027-01-01 이후 군 복무를 마친 사람부터',
          source: '국민연금공단 온에어(2026-12-23)'
        });
      }
    }

    /* 둘째 자녀 크레딧 */
    if (p.secondChild2027) {
      var cc = childCreditCalc();
      push({
        key: 'creditChild', status: 'jan', name: '둘째 자녀 출산 크레딧 12 → 15개월',
        headline: '+ 3개월 추가 인정 (월 약 ' + won(cc.won) + '원 인상 효과)',
        detail: '첫째 12개월 + 둘째 15개월 = 두 자녀 27개월 · 2027년 1월 1일 이후 둘째를 얻으면 적용',
        effective: '2027-01-01 이후 둘째 자녀 출생',
        source: '국민연금공단 온에어(2026-12-23) · 복지부 추정'
      });
    }

    /* 무치악 임플란트 */
    var imp = implantCalc(p);
    if (imp.applies) {
      push({
        key: 'implant', status: 'notice', name: '65세 이상 완전 무치악 임플란트 2개 급여',
        headline: imp.available ? '임플란트 2개 · 본인부담 30%' : '2027년에는 아직 대상 아님',
        detail: imp.waitNote + ' · 위·아래 합산 평생 2개 · ' + imp.exclusions,
        effective: '2027-01-01 시행 목표(행정예고 완료, 최종 고시 확정 대기)',
        source: '건정심 2026-09-08 · 복지부 공고 제2026-0914호(2026-11-24)'
      });
    }

    /* 외래진료 300회 초과 */
    if (p.visits !== undefined && p.visits !== null && trim(p.visits) !== '') {
      var oc = outpatientCalc(p.visits, !!p.exempt);
      if (oc.valid) {
        if (oc.applies) {
          push({
            key: 'outpatient', status: 'jan', name: '외래진료 연 300회 초과 → 본인부담률 90%',
            headline: oc.firstAt + '회째부터 90% (초과 ' + oc.excess + '회)',
            detail: '연간 300회 초과 시 301회째 외래진료부터 요양급여비용의 90% 본인부담 · 해가 바뀌면 횟수는 다시 0부터 · 약국·입원·건강검진은 횟수 제외',
            effective: '2027-01-01 진료분부터',
            source: '국민건강보험법 시행령 별표2(개정 2026-09-15) · 복지부 보도자료(2026-09-08)'
          });
        } else if (oc.exempt) {
          push({
            key: 'outpatient', status: 'jan', name: '외래진료 300회 초과 본인부담 90% — 예외 대상',
            headline: '적용 제외 (예외)',
            detail: '18세 미만 아동·임산부·산정특례 대상 중증장애인·중증/희귀/중증난치질환자는 제외됩니다. 예외에 해당하지 않아도 공단 과다의료이용심의위원회가 의학적 필요성을 심의해 예외를 인정할 수 있습니다.',
            effective: '2027-01-01 진료분부터',
            source: '국민건강보험법 시행령 별표2 5의2 · 복지부 보도자료(2026-09-08)'
          });
        } else {
          push({
            key: 'outpatient', status: 'jan', name: '외래진료 연 300회 초과 → 본인부담률 90%',
            headline: oc.visits + '회 — 아직 300회 이하 (해당 없음)',
            detail: '연간 외래진료 횟수가 300회를 넘으면 301회째부터 90%를 부담합니다. 내 이용횟수는 공단 건강모아(질병정보 및 진료내역 → 외래진료 이용현황)에서 확인할 수 있습니다.',
            effective: '2027-01-01 진료분부터',
            source: '국민건강보험법 시행령 별표2(개정 2026-09-15)'
          });
        }
      }
    }

    /* 7개 질병군 포괄수가 */
    var drg = drgCalc(p.surgery);
    if (drg.applies) {
      push({
        key: 'drg', status: 'jan', name: '7개 질병군 포괄수가 개정 — 절삭기·유착방지제 본인부담 완화',
        headline: drg.saving ? '본인부담 약 ' + won(drg.saving) + '원↓ (복지부 예시)' : '재료비 본인부담 80% → 20%',
        detail: (drg.surgery === 'appendectomy' ? '복강경 충수절제술(맹장 수술)' : drg.surgery === 'hysterectomy' ? '복강경 자궁적출술' : drg.surgery === 'cesarean' ? '단태아 제왕절개(유착방지제 항목)' : '해당 수술') +
          ' 예시 · 절삭기(충수절제술·자궁 및 자궁부속기 수술), 유착방지제(자궁 및 자궁부속기 수술·제왕절개술)를 포괄수가에 포함 · 실제 부담은 수술·병원에 따라 다름',
        effective: '2027년 1월 입원 진료분부터',
        source: '제21차 건강보험정책심의위원회(2026-11-27) 의결'
      });
    }

    /* 기초연금 */
    if (p.basicPension) {
      var bp = basicPensionCalc(p.bpBand, p.bpCouple);
      if (bp.valid) {
        push({
          key: 'basicPension', status: 'apr', name: '기초연금 소득 3구간 차등 지급 (4월 예정)',
          headline: '1~3월 ' + won(bp.janEach) + '원 → 4월 ' + won(bp.aprEach) + '원' + (bp.couple ? ' (부부 합계 ' + won(bp.aprTotal) + '원)' : ''),
          detail: bp.band + '구간(하위 ' + (bp.band === 1 ? '30%' : bp.band === 2 ? '30~45%' : '45~70%') + ') · ' +
            (bp.diffEach > 0 ? '월 +' + won(bp.diffEach) + '원' : '변동 없음(34만 9,700원 동결)') +
            (bp.couple ? ' · 부부 감액 ' + Math.round(bp.cut * 100) + '% 적용' : '') +
            ' · 1~3월은 2026년 기준연금액 349,700원 유지' +
            (bp.retro ? ' · 1~3월 물가분 소급 약 ' + won(bp.retro) + '원(월 9,090원×3, 예산 기준)' : ' · 소급 없음'),
          effective: '4월 지급분부터(법안 본회의 통과·고시에 따라 변동)',
          source: '기초연금법 개정안(의안 2224166) · 복지부 2027 예산(2026-12-03)'
        });
      }
    }

    /* 아동수당 */
    if (p.childBirthDate !== undefined && p.childBirthDate !== null && trim(p.childBirthDate) !== '') {
      var ca = childAllowanceCalc(p.childBirthDate);
      if (ca.valid) {
        if (ca.eligible) {
          push({
            key: 'childAllowance', status: 'jan', name: '아동수당 10세 미만 확대 · 무신청 지급',
            headline: ca.autoNoApply ? '신청 없이 출생월부터 월 ' + won(ca.monthly) + '원' : '월 ' + won(ca.monthly) + '원 (' + ca.year + '년생)',
            detail: ca.note,
            effective: ca.autoNoApply ? '2027-01-21 이후 출생아부터' : '2027-01-01부터(10세 미만)',
            source: '아동수당법(법률 제22101호·제21489호 부칙)'
          });
        } else {
          push({
            key: 'childAllowance', status: 'jan', name: '아동수당 10세 미만 확대',
            headline: '대상 아님 (2016년생 이하)',
            detail: ca.note,
            effective: '2027-01-01부터',
            source: '아동수당법 부칙(법률 제21489호)'
          });
        }
      }
    }

    /* 아동기본수당 (7월 예정) */
    if (p.childBirthDate !== undefined && p.childBirthDate !== null && trim(p.childBirthDate) !== '') {
      var cb = childBasicCalc(p.childBirthDate);
      if (cb.valid && cb.eligible) {
        push({
          key: 'childBasic', status: 'jul', name: '아동기본수당·아이맞이지원금 (7월 예정)',
          headline: '월 ' + won(cb.monthly) + '원 + 아이맞이지원금 첫째 1,000만 원~',
          detail: '13세 미만 아동기본수당 월 20만 원(우대지역 30만 원) · 1세 미만 아이맞이지원금 첫째 1,000만·둘째 1,200만·셋째 이상 1,500만 원(우대지역 +500만 원) · 2027년 1월 1일 이후 출생아부터' +
            (cb.firstHalf ? ' · 상반기 출생아는 기존 급여 먼저 받고 차액 정산' : ''),
          effective: '2027년 7월 시행 예정(법안 본회의 전)',
          source: '아동수당법 개정안(2026-12-21 법사위) · 복지부 2027 예산(2026-12-03)'
        });
      }
    }

    var summary = (by + '년생 · ' + (senior ? '만 65세 이상' : '만 65세 미만') + ' · 해당 ' + items.length + '건' +
      ' (1월 확정 ' + counts.jan + ' · 4월 예정 ' + counts.apr + ' · 7월 예정 ' + counts.jul + ' · 고시 대기 ' + counts.notice + ')');

    return {
      ok: true, code: 'ok', birthYear: by, senior: senior, items: items, counts: counts,
      total: items.length, summary: summary
    };
  }

  function checklistStatus(flags) {
    var f = flags || {};
    var done = 0, missing = [];
    for (var i = 0; i < CHECK_KEYS.length; i++) {
      var k = CHECK_KEYS[i];
      if (f[k]) done++; else missing.push(k);
    }
    return { done: done, total: CHECK_KEYS.length, ready: done === CHECK_KEYS.length, missing: missing };
  }

  return {
    TODAY: TODAY, YEAR: YEAR, CHECK_KEYS: CHECK_KEYS, STATUS_LABEL: STATUS_LABEL,
    OUTPATIENT_LIMIT: OUTPATIENT_LIMIT, OUTPATIENT_RATE: OUTPATIENT_RATE,
    PENSION_RATE_2026: PENSION_RATE_2026, PENSION_RATE_2027: PENSION_RATE_2027,
    PENSION_EMPLOYEE_2026: PENSION_EMPLOYEE_2026, PENSION_EMPLOYEE_2027: PENSION_EMPLOYEE_2027,
    INCOME_MIN: INCOME_MIN, INCOME_MAX: INCOME_MAX,
    BP_BASE: BP_BASE, BP_APR: BP_APR, BP_RETRO_MONTHLY: BP_RETRO_MONTHLY,
    CHILD_ALLOWANCE: CHILD_ALLOWANCE, CHILD_BASIC: CHILD_BASIC, BIRTH_GIFT: BIRTH_GIFT,
    DENTURE_WAIT: DENTURE_WAIT, DRG_SAVING: DRG_SAVING, CREDIT_SECOND_WON: CREDIT_SECOND_WON,
    isSenior: isSenior, round10: round10, toInt: toInt, parseDate: parseDate,
    implantCalc: implantCalc, outpatientCalc: outpatientCalc, drgCalc: drgCalc,
    pensionCalc: pensionCalc, militaryCreditCalc: militaryCreditCalc, childCreditCalc: childCreditCalc,
    basicPensionCalc: basicPensionCalc, childAllowanceCalc: childAllowanceCalc, childBasicCalc: childBasicCalc,
    assess: assess, checklistStatus: checklistStatus
  };
});
