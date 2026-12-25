/* 2027 국가건강검진·암검진 대상 확인소 — 판정 엔진 (UMD, 순수 함수 · 서버 전송 없음)
   기준 확인일 2026-12-25:
   - 국민건강보험공단 「일반건강검진」「암검진」 실시안내 (2026-12-25 확인)
   - 보건복지부 「건강검진」 검진항목·실시시기 (2026-06-30 수정본 확인)
   - 보건복지부 고시 「건강검진 실시기준」 (제2026-6호) · 「암검진 실시기준」
   - 공단 「2027년 국가건강검진 제도 개편 안내」 (2026-12-10): 흉부방사선 50세 이상, 의료급여 20세 이상 통합
   ※ 참고용 판정이며 최종 대상·항목은 공단 「검진대상 조회」(1577-1000)가 기준입니다. */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.CheckupLab = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  var CHECK_YEAR = 2027;
  var MIN_BIRTH = 1900;
  var MAX_BIRTH = 2027;

  var INSURANCE_TYPES = [
    { key: 'region_head', label: '지역가입자 세대주', short: '지역 세대주' },
    { key: 'region_member', label: '지역가입자 세대원(20세 이상)', short: '지역 세대원' },
    { key: 'work_office', label: '직장가입자(사무직)', short: '직장 사무직' },
    { key: 'work_field', label: '직장가입자(비사무직)', short: '직장 비사무직' },
    { key: 'dependent', label: '직장가입자 피부양자(20세 이상)', short: '피부양자' },
    { key: 'medical', label: '의료급여수급권자(20세 이상)', short: '의료급여' }
  ];

  var CHECK_KEYS = ['reserve', 'id', 'fasting', 'questionnaire', 'meds', 'colon'];

  var CANCER_DEFS = [
    { key: 'stomach', name: '위암', period: '2년마다', method: '위내시경(또는 위장조영검사)', copay: '10% (하위 50%·의료급여는 무료)' },
    { key: 'colon', name: '대장암', period: '매년', method: '분변잠혈검사 → 양성이면 대장내시경', copay: '없음' },
    { key: 'liver', name: '간암', period: '6개월마다(연 2회)', method: '간초음파 + 혈청알파태아단백(AFP)', copay: '10% (하위 50%·의료급여는 무료)' },
    { key: 'breast', name: '유방암', period: '2년마다', method: '유방촬영술', copay: '10% (하위 50%·의료급여는 무료)' },
    { key: 'cervix', name: '자궁경부암', period: '2년마다', method: '자궁경부세포검사', copay: '없음' },
    { key: 'lung', name: '폐암', period: '2년마다', method: '저선량 흉부 CT', copay: '10% (하위 50%·의료급여는 무료)' }
  ];

  var BIRTH_STARTS = [
    { year: 2007, age: 20, text: '여성 자궁경부암 검진 시작 · 우울증·조기정신증 검사' },
    { year: 1987, age: 40, text: '위암 검진 시작(2년) · 여성 유방암 검진 시작 · B형간염·치면세균막·생활습관평가' },
    { year: 1977, age: 50, text: '대장암 검진 시작(매년) · 흉부방사선 촬영(50세 이상)' },
    { year: 1973, age: 54, text: '여성 골밀도 검사 · 폐암 검진 대상 나이 시작(고위험군)' },
    { year: 1971, age: 56, text: 'C형간염 항체검사 · 폐기능검사' },
    { year: 1967, age: 60, text: '여성 골밀도 검사 · 생활습관평가' },
    { year: 1961, age: 66, text: '폐기능·인지기능장애·노인신체기능검사 · 여성 골밀도' },
    { year: 1957, age: 70, text: '인지기능장애·노인신체기능검사 · 생활습관평가' }
  ];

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

  function toNum(v) {
    if (v === null || v === undefined || v === '') return null;
    var s = trim(v).replace(/,/g, '');
    if (!/^-?\d+(?:\.\d+)?$/.test(s)) return null;
    var n = parseFloat(s);
    return isNaN(n) ? null : n;
  }

  function insuranceLabel(key) {
    for (var i = 0; i < INSURANCE_TYPES.length; i++) {
      if (INSURANCE_TYPES[i].key === key) return INSURANCE_TYPES[i].label;
    }
    return '';
  }

  /** 하루 흡연량(갑) × 흡연기간(년) → 갑년. 입력이 비었거나 잘못되면 null. */
  function packYears(packsPerDay, years) {
    var p = toNum(packsPerDay);
    var y = toNum(years);
    if (p === null || y === null) return null;
    if (p < 0 || y < 0 || p > 10 || y > 100) return null;
    return Math.round(p * y * 10) / 10;
  }

  /** 일반건강검진 대상 여부 판정. */
  function generalCheckup(args) {
    var age = args.age;
    var odd = args.oddBirth;
    var ins = args.insurance;
    var base = { eligible: false, cycle: '2년마다(출생연도 홀짝)', reason: '', nextYear: args.year + 1 };

    if (ins === 'work_field') {
      base.eligible = true;
      base.cycle = '매년(비사무직)';
      base.reason = '비사무직 직장가입자는 출생연도와 관계없이 매년 대상입니다.';
      base.nextYear = args.year + 1;
      return base;
    }

    if (ins === 'region_head' || ins === 'work_office') {
      if (odd) {
        base.eligible = true;
        base.reason = (ins === 'region_head' ? '지역가입자 세대주' : '직장가입자(사무직)') + '는 홀수 해(2027년)에 홀수년도 출생자가 대상입니다.';
      } else {
        base.eligible = false;
        base.reason = '2027년은 홀수 해라 홀수년도 출생자가 2년 주기 대상입니다. 짝수년도 출생자는 2028년 차례입니다.';
        base.nextYear = args.year + 1;
      }
      return base;
    }

    if (ins === 'region_member' || ins === 'dependent' || ins === 'medical') {
      var label = ins === 'region_member' ? '지역가입자 세대원' : (ins === 'dependent' ? '직장가입자 피부양자' : '의료급여수급권자');
      if (age < 20) {
        base.eligible = false;
        base.reason = label + '은 20세 이상부터 대상입니다. 2027년 나이 ' + age + '세는 아직 대상이 아닙니다.';
        base.nextYear = args.birthYear + 20;
        return base;
      }
      if (!odd) {
        base.eligible = false;
        base.reason = label + '은 20세 이상 홀수년도 출생자가 2027년 대상입니다. 짝수년도 출생자는 2028년 차례입니다.';
        base.nextYear = args.year + 1;
        return base;
      }
      base.eligible = true;
      base.reason = label + '은 20세 이상이며, 홀수년도 출생자로 2027년 대상입니다.' +
        (ins === 'medical' ? ' 2027년부터 의료급여 검진은 20세 이상으로 통합됩니다.' : '');
      return base;
    }

    base.reason = '가입 유형을 선택해 주세요.';
    return base;
  }

  /** 2027년 나이·성별 기준 추가 검사 항목. */
  function extraItems(age, gender) {
    var items = [];
    function add(key, name, note) { items.push({ key: key, name: name, note: note }); }

    if (age >= 50) add('chest', '흉부방사선 촬영', '50세 이상(2027년부터 20~49세는 고위험 직업군 70개 직종만)');

    var lipid = (gender === 'M' && age >= 24 && (age - 24) % 4 === 0) ||
                (gender === 'F' && age >= 40 && (age - 40) % 4 === 0);
    if (lipid) add('lipid', '이상지질혈증 검사(콜레스테롤 4종)', gender === 'M' ? '남성 24세 이상 4년마다' : '여성 40세 이상 4년마다');

    if (age === 40) add('hbv', 'B형간염 표면항원·표면항체', '40세 1회(보균자·면역자는 제외)');
    if (age === 56) add('hcv', 'C형간염 항체검사', '56세 1회');
    if (gender === 'F' && (age === 54 || age === 60 || age === 66)) add('bone', '골밀도 검사', '여성 54·60·66세');
    if (age === 56 || age === 66) add('lung', '폐기능검사', '56·66세');
    if (age >= 66 && (age - 66) % 2 === 0) add('cognition', '인지기능장애 검사', '66세 이상 2년마다');
    if (age === 40 || age === 50 || age === 60 || age === 70) add('lifestyle', '생활습관평가', '40·50·60·70세');
    if ((age >= 20 && age <= 34 && (age - 20) % 2 === 0) ||
        (age >= 35 && age <= 39) ||
        (age >= 40 && age <= 49) ||
        (age >= 50 && age <= 59) ||
        (age >= 60 && age <= 69) ||
        (age >= 70 && age <= 79)) {
      add('depression', '우울증 검사(PHQ-9)', age >= 20 && age <= 34 ? '20~34세 2년마다' : '연령대별 1회');
    }
    if (age >= 20 && age <= 34 && (age - 20) % 2 === 0) add('psychosis', '조기정신증 검사(CAPE-15)', '20~34세 2년마다');
    if (age === 66 || age === 70 || age === 80) add('senior_phys', '노인신체기능검사', '66·70·80세');
    if (age === 40) add('dental', '구강검진 치면세균막검사', '40세');
    return items;
  }

  /** 6대 국가암검진 대상 판정. */
  function cancerCheckups(args) {
    var age = args.age, gender = args.gender, odd = args.oddBirth;
    var pack = args.packYears === null || args.packYears === undefined ? null : args.packYears;
    var liverRisk = !!args.liverRisk;
    var out = [];

    function put(def, eligible, status) {
      out.push({
        key: def.key, name: def.name, period: def.period, method: def.method, copay: def.copay,
        eligible: !!eligible, status: status
      });
    }

    /* 위암: 40세 이상, 2년(출생연도 홀짝) */
    if (age < 40) put(CANCER_DEFS[0], false, '40세부터');
    else if (!odd) put(CANCER_DEFS[0], false, '출생연도 아님(2028년)');
    else put(CANCER_DEFS[0], true, '대상');

    /* 대장암: 50세 이상, 매년(출생연도 무관) */
    if (age < 50) put(CANCER_DEFS[1], false, '50세부터');
    else put(CANCER_DEFS[1], true, '대상');

    /* 간암: 40세 이상 + 고위험군, 6개월 */
    if (age < 40) put(CANCER_DEFS[2], false, '40세부터');
    else if (!liverRisk) put(CANCER_DEFS[2], false, '고위험군 아님');
    else put(CANCER_DEFS[2], true, '대상');

    /* 유방암: 여성 40세 이상, 2년 */
    if (gender !== 'F') put(CANCER_DEFS[3], false, '여성만');
    else if (age < 40) put(CANCER_DEFS[3], false, '40세부터');
    else if (!odd) put(CANCER_DEFS[3], false, '출생연도 아님(2028년)');
    else put(CANCER_DEFS[3], true, '대상');

    /* 자궁경부암: 여성 20세 이상, 2년 */
    if (gender !== 'F') put(CANCER_DEFS[4], false, '여성만');
    else if (age < 20) put(CANCER_DEFS[4], false, '20세부터');
    else if (!odd) put(CANCER_DEFS[4], false, '출생연도 아님(2028년)');
    else put(CANCER_DEFS[4], true, '대상');

    /* 폐암: 54~74세 + 30갑년 이상 고위험군, 2년 */
    if (age < 54) put(CANCER_DEFS[5], false, '54세부터');
    else if (age > 74) put(CANCER_DEFS[5], false, '74세까지');
    else if (!odd) put(CANCER_DEFS[5], false, '출생연도 아님(2028년)');
    else if (pack === null || pack < 30) put(CANCER_DEFS[5], false, '30갑년 미만·흡연력 미입력');
    else put(CANCER_DEFS[5], true, '대상(고위험군)');

    return out;
  }

  /**
   * 한 사람 전체 판정.
   * person = {birthYear, gender:'M'|'F', insurance, packsPerDay, smokeYears, liverRisk}
   */
  function assess(person, year) {
    var p = person || {};
    var y = year || CHECK_YEAR;
    var by = toInt(p.birthYear);
    if (by === null || by < MIN_BIRTH || by > MAX_BIRTH) {
      return { ok: false, code: 'invalid_birth', message: '출생연도를 1900~2027 사이 네 자리로 입력해 주세요.' };
    }
    var gender = p.gender === 'F' ? 'F' : (p.gender === 'M' ? 'M' : null);
    if (!gender) return { ok: false, code: 'invalid_gender', message: '성별을 선택해 주세요.' };
    var ins = p.insurance;
    var known = false;
    for (var i = 0; i < INSURANCE_TYPES.length; i++) if (INSURANCE_TYPES[i].key === ins) known = true;
    if (!known) return { ok: false, code: 'invalid_insurance', message: '가입 유형을 선택해 주세요.' };

    var age = y - by;
    var odd = by % 2 === 1;
    var py = packYears(p.packsPerDay, p.smokeYears);
    var g = generalCheckup({ age: age, oddBirth: odd, insurance: ins, year: y, birthYear: by });
    var items = extraItems(age, gender);
    var cancers = cancerCheckups({ age: age, gender: gender, oddBirth: odd, liverRisk: p.liverRisk, packYears: py });

    var cancerTargets = [];
    for (var c = 0; c < cancers.length; c++) if (cancers[c].eligible) cancerTargets.push(cancers[c].name);

    return {
      ok: true, code: 'ok', year: y, birthYear: by, age: age, gender: gender,
      oddBirth: odd, insurance: ins, insuranceLabel: insuranceLabel(ins),
      packYears: py,
      general: g,
      items: items,
      cancers: cancers,
      cancerTargets: cancerTargets,
      generalLabel: g.eligible ? '대상' : '대상 아님',
      summary: buildSummary(by, gender, age, g, items, cancers)
    };
  }

  function buildSummary(by, gender, age, g, items, cancers) {
    var parts = [];
    parts.push(by + '년생(' + (gender === 'F' ? '여성' : '남성') + ', 2027년 ' + age + '세)');
    parts.push(g.eligible ? '일반건강검진 대상' : '일반건강검진 대상 아님');
    var ct = [];
    for (var i = 0; i < cancers.length; i++) if (cancers[i].eligible) ct.push(cancers[i].name);
    if (ct.length) parts.push('암검진: ' + ct.join(', '));
    if (g.eligible && items.length) parts.push('추가 검사 ' + items.length + '항목');
    return parts.join(' · ');
  }

  /** 준비 체크리스트 진행률. */
  function checklistStatus(flags) {
    var f = flags || {};
    var done = 0, missing = [];
    for (var i = 0; i < CHECK_KEYS.length; i++) {
      var k = CHECK_KEYS[i];
      if (f[k]) done++; else missing.push(k);
    }
    return { done: done, total: CHECK_KEYS.length, ready: done === CHECK_KEYS.length, missing: missing };
  }

  function icsEscape(s) {
    return String(s).replace(/\\/g, '\\\\').replace(/;/g, '\\;').replace(/,/g, '\\,').replace(/\n/g, '\\n');
  }

  /** 가족 검진 일정 .ics (2027 검진 시작·마감 알림 2건). */
  function buildICS(names, year) {
    var y = year || CHECK_YEAR;
    var nm = (names && names.length) ? names.join(', ') : '우리 가족';
    var stamp = y + '0104T000000Z';
    var lines = [
      'BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Checkup Target Lab//KO', 'CALSCALE:GREGORIAN',
      'BEGIN:VEVENT', 'UID:checkup-' + y + '-start@ydnhayla.github.io', 'DTSTAMP:' + stamp,
      'DTSTART;VALUE=DATE:' + y + '0105', 'DTEND;VALUE=DATE:' + y + '0106',
      'SUMMARY:' + icsEscape(y + '년 국가건강검진 시작 — ' + nm),
      'DESCRIPTION:' + icsEscape('국민건강보험공단 홈페이지·The건강보험 앱에서 검진대상 조회 후 예약하세요. (1577-1000)'),
      'END:VEVENT',
      'BEGIN:VEVENT', 'UID:checkup-' + y + '-end@ydnhayla.github.io', 'DTSTAMP:' + stamp,
      'DTSTART;VALUE=DATE:' + y + '1115', 'DTEND;VALUE=DATE:' + y + '1116',
      'SUMMARY:' + icsEscape(y + '년 국가건강검진 마감 전 확인 — ' + nm),
      'DESCRIPTION:' + icsEscape('검진 기간은 12월 31일까지입니다. 아직 받지 않았다면 남은 기간에 예약하세요.'),
      'END:VEVENT', 'END:VCALENDAR'
    ];
    return lines.join('\r\n') + '\r\n';
  }

  return {
    CHECK_YEAR: CHECK_YEAR,
    INSURANCE_TYPES: INSURANCE_TYPES,
    CHECK_KEYS: CHECK_KEYS,
    CANCER_DEFS: CANCER_DEFS,
    BIRTH_STARTS: BIRTH_STARTS,
    packYears: packYears,
    generalCheckup: generalCheckup,
    extraItems: extraItems,
    cancerCheckups: cancerCheckups,
    assess: assess,
    checklistStatus: checklistStatus,
    buildICS: buildICS
  };
});
