/* 2026–2027절기 어르신·가족 예방접종 확인소 — 판정 엔진 (UMD, 순수 함수 · 서버 전송 없음)
   기준 확인일 2026-12-26:
   - 질병관리청 예방접종도우미 「2026–2027절기 어르신 인플루엔자 국가예방접종 사업」(최종검토 2026-08-25)
   - 질병관리청 예방접종도우미 「2026–2027절기 코로나19 국가예방접종 사업」(최종검토 2026-10-19)
   - 질병관리청 보도자료 2026-10-02(어르신 접종 일정 조정: 10.6 / 10.12 / 10.15) · 2026-09-17(코로나19 시행계획)
   - 질병관리청 「65세 이상 성인 폐렴구균 국가예방접종」(2026-01-05) · 정부24 보조금24(2026-10-19)
   - 대상포진은 국가예방접종이 아니며 지자체별 지원(예: 성동구·노원구·양산시 2026 안내)
   ※ 참고용 판정이며 최종 대상·일정은 예방접종도우미(nip.kdca.go.kr)와 관할 보건소가 기준입니다. */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.VaccineLab = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  var SEASON = '2026-2027';
  var BASE_YEAR = 2026;
  var MIN_BIRTH = 1900;
  var MAX_BIRTH = 2026;

  var FLU_SENIOR = [
    { maxBirthYear: 1951, label: '75세 이상', start: '2026-10-06' },
    { maxBirthYear: 1956, label: '70~74세', start: '2026-10-12' },
    { maxBirthYear: 1961, label: '65~69세', start: '2026-10-15' }
  ];
  var FLU_END = '2027-04-30';
  var FLU_CHILD_START_TWO = '2026-09-21';
  var FLU_CHILD_START_ONE = '2026-09-28';
  var FLU_PREGNANT_START = '2026-09-21';
  var COVID_70_START = '2026-10-12';
  var COVID_65_START = '2026-10-15';
  var COVID_RISK_START = '2026-10-12';
  var COVID_END = '2027-06-30';

  var CHECK_KEYS = ['id', 'clinic', 'health', 'meds', 'observe', 'rest'];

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

  function diffDays(a, b) {
    var da = parseDate(a), db = parseDate(b);
    if (da === null || db === null) return null;
    return Math.round((da - db) / 86400000);
  }

  function fluSeniorStart(birthYear) {
    for (var i = 0; i < FLU_SENIOR.length; i++) {
      if (birthYear <= FLU_SENIOR[i].maxBirthYear) return FLU_SENIOR[i];
    }
    return null;
  }

  /** 오늘(today) 기준 접종 상태. */
  function statusOf(item, today) {
    if (!item.eligible) return item.info ? '지자체 확인' : '대상 아님';
    if (!item.start) return '연중 접종 가능';
    if (!today) return '접종 가능';
    if (today < item.start) return '시작 전 (D' + diffDays(item.start, today) + ')';
    if (item.end && today > item.end) return '기간 종료';
    return '지금 접종 가능';
  }

  /**
   * 한 사람 판정.
   * person = {birthYear, pregnant, immuno, facility, childTwoDose}
   */
  function assess(person, today) {
    var p = person || {};
    var by = toInt(p.birthYear);
    if (by === null || by < MIN_BIRTH || by > MAX_BIRTH) {
      return { ok: false, code: 'invalid_birth', message: '출생연도를 1900~2026 사이 네 자리로 입력해 주세요.' };
    }
    var age = BASE_YEAR - by; // 2026년 기준 만 나이(연도 계산)
    var senior65 = by <= 1961; // 1961.12.31 이전 출생
    var child = by >= 2012 && by <= 2026; // 2012.1.1~2026.8.31 출생
    var pregnant = !!p.pregnant;
    var immuno = !!p.immuno;
    var facility = !!p.facility;
    var twoDose = !!p.childTwoDose;
    var items = [];

    /* ---------- 1. 인플루엔자 ---------- */
    if (senior65) {
      var g = fluSeniorStart(by);
      items.push({
        key: 'flu', name: '인플루엔자(독감)', eligible: true,
        group: g.label, start: g.start, end: FLU_END, doses: '1회', price: '무료',
        note: '주소지 관계없이 전국 위탁의료기관·보건소 · 불활성화 3가 백신(0.5㎖) · 이전 절기 접종력과 무관하게 매년 1회',
        reason: '2026년 기준 65세 이상(1961.12.31 이전 출생)'
      });
    } else if (child) {
      items.push({
        key: 'flu', name: '인플루엔자(독감)', eligible: true,
        group: '어린이 6개월~14세',
        start: twoDose ? FLU_CHILD_START_TWO : FLU_CHILD_START_ONE, end: FLU_END,
        doses: twoDose ? '2회(4주 간격)' : '1회', price: '무료',
        note: '2012.1.1~2026.8.31 출생(2026년 8월 31일 이전 출생 확인) · 6개월~9세 미만 중 첫 접종·1회만 접종한 어린이는 2회',
        reason: '생후 6개월~14세(2012.1.1~2026.8.31 출생)'
      });
    } else if (pregnant) {
      items.push({
        key: 'flu', name: '인플루엔자(독감)', eligible: true,
        group: '임신부', start: FLU_PREGNANT_START, end: FLU_END, doses: '1회', price: '무료',
        note: '임신 주수 무관 · 산모수첩·임신확인서 등 제시',
        reason: '임신이 확인된 임신부'
      });
    } else {
      items.push({
        key: 'flu', name: '인플루엔자(독감)', eligible: false, group: '',
        start: null, end: null, doses: '', price: '유료(지자체 지원 확인)',
        note: '국가지원 대상이 아닙니다. 일부 지자체는 자체 지원사업을 운영하니 보건소에 문의하세요.',
        reason: '65세 미만(1962년 이후 출생) 성인은 국가 무료접종 대상이 아닙니다.'
      });
    }

    /* ---------- 2. 코로나19 ---------- */
    var riskAge = age >= 12;
    if (senior65) {
      var cstart = by <= 1956 ? COVID_70_START : COVID_65_START;
      items.push({
        key: 'covid', name: '코로나19', eligible: true,
        group: by <= 1956 ? '70세 이상' : '65~69세',
        start: cstart, end: COVID_END, doses: immuno ? '2회(면역저하자)' : '1회', price: '무료',
        note: 'XFG 백신(화이자·모더나) · 인플루엔자 백신과 같은 날 동시 접종 권고',
        reason: '2026년 기준 65세 이상(1961.12.31 이전 출생)'
      });
    } else if ((immuno || facility) && riskAge) {
      items.push({
        key: 'covid', name: '코로나19', eligible: true,
        group: facility ? '감염취약시설 입원·입소자' : '면역저하자',
        start: COVID_RISK_START, end: COVID_END, doses: immuno ? '2회(면역저하자)' : '1회', price: '무료',
        note: '12세 이상(접종 당시 생년월일 기준) · 진단서·소견서·시설 입소 확인서 등 증빙서류 제시(의료진 판단 시 생략 가능)',
        reason: '면역저하자 또는 감염취약시설 입원·입소자'
      });
    } else {
      items.push({
        key: 'covid', name: '코로나19', eligible: false, group: '',
        start: null, end: null, doses: '', price: '유료(지자체 지원 확인)',
        note: '국가지원 대상(65세 이상, 면역저하자, 감염취약시설 입원·입소자)이 아닙니다. 백신을 보유한 의료기관에서 유료 접종이 가능하며, 일부 지자체는 추가 지원사업을 운영합니다.',
        reason: '65세 이상 또는 면역저하자·감염취약시설 입원·입소자가 아닙니다.'
      });
    }

    /* ---------- 3. 폐렴구균 ---------- */
    if (senior65) {
      items.push({
        key: 'pneumo', name: '폐렴구균(PPSV23)', eligible: true,
        group: '65세 이상', start: null, end: null, doses: '1회', price: '무료',
        note: '65세 이후 폐렴구균 23가 다당 백신(PPSV23)을 접종한 적이 없을 때 1회 무료 · 65세 이전 접종자는 의사와 상담(5년 경과 후)',
        reason: '2026년 기준 65세 이상(1961.12.31 이전 출생)'
      });
    } else {
      items.push({
        key: 'pneumo', name: '폐렴구균(PPSV23)', eligible: false, group: '',
        start: null, end: null, doses: '', price: '유료',
        note: '어르신 폐렴구균 국가지원은 65세 이상(1961.12.31 이전 출생) 대상입니다.',
        reason: '65세 이상부터 국가지원 대상입니다.'
      });
    }

    /* ---------- 4. 대상포진 (지자체) ---------- */
    items.push({
      key: 'shingles', name: '대상포진', eligible: false, info: senior65,
      group: '지자체별 지원', start: null, end: null, doses: '', price: '지자체별 상이',
      note: senior65
        ? '국가예방접종이 아닙니다. 지자체별로 65세 이상 무료·일부 지원을 운영합니다(예: 성동구·노원구 생백신 1회 무료, 양산시 1인 최대 10만 원). 관할 보건소에 대상·기간·백신 종류를 확인하세요.'
        : '국가예방접종이 아닙니다. 지자체별 지원 대상 여부는 관할 보건소에 확인하세요.',
      reason: '지자체별 지원사업 — 보건소 확인'
    });

    for (var i = 0; i < items.length; i++) {
      items[i].status = statusOf(items[i], today);
    }

    var eligible = [];
    for (var j = 0; j < items.length; j++) if (items[j].eligible) eligible.push(items[j].key);

    return {
      ok: true, code: 'ok', season: SEASON, birthYear: by, age: age,
      senior65: senior65, child: child, pregnant: pregnant, immuno: immuno, facility: facility,
      items: items, eligible: eligible, eligibleCount: eligible.length,
      summary: buildSummary(by, age, senior65, eligible)
    };
  }

  function buildSummary(by, age, senior65, eligible) {
    var names = { flu: '인플루엔자', covid: '코로나19', pneumo: '폐렴구균' };
    var list = [];
    for (var i = 0; i < eligible.length; i++) list.push(names[eligible[i]] || eligible[i]);
    var who = by + '년생(2026년 ' + age + '세' + (senior65 ? ', 65세 이상' : '') + ')';
    return who + ' · 국가지원 ' + (list.length ? list.join(', ') : '없음');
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

  /** 2026–2027절기 예방접종 일정 .ics (시작·마감 5건). */
  function buildICS(names) {
    var nm = (names && names.length) ? names.join(', ') : '우리 가족';
    var stamp = '20261226T000000Z';
    var ev = [
      ['flu-75', '20261006', '어르신 인플루엔자 접종 시작(75세 이상 1951년생 이전) — ' + nm, '65세 이상 무료. 가까운 위탁의료기관·보건소(방문 전 접종 가능 여부 확인).'],
      ['flu-70', '20261012', '인플루엔자 70~74세 · 코로나19 70세 이상 접종 시작 — ' + nm, '70~74세(1952~1956년생) 인플루엔자, 70세 이상(1956년생 이전) 코로나19 시작일.'],
      ['flu-65', '20261015', '인플루엔자 65~69세 · 코로나19 65~69세 접종 시작 — ' + nm, '1957~1961년생 대상. 같은 날 인플루엔자·코로나19 동시 접종 권고.'],
      ['flu-end', '20270430', '인플루엔자 무료접종 마감 — ' + nm, '2026–2027절기 인플루엔자 국가예방접종은 4월 30일까지입니다.'],
      ['covid-end', '20270630', '코로나19 무료접종 마감 — ' + nm, '2026–2027절기 코로나19 국가예방접종은 6월 30일까지입니다.']
    ];
    var lines = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Senior Vaccine Lab//KO', 'CALSCALE:GREGORIAN'];
    for (var i = 0; i < ev.length; i++) {
      var e = ev[i];
      lines.push('BEGIN:VEVENT');
      lines.push('UID:vaccine-' + SEASON + '-' + e[0] + '@ydnhayla.github.io');
      lines.push('DTSTAMP:' + stamp);
      lines.push('DTSTART;VALUE=DATE:' + e[1]);
      lines.push('DTEND;VALUE=DATE:' + nextDay(e[1]));
      lines.push('SUMMARY:' + icsEscape(e[2]));
      lines.push('DESCRIPTION:' + icsEscape(e[3]));
      lines.push('END:VEVENT');
    }
    lines.push('END:VCALENDAR');
    return lines.join('\r\n') + '\r\n';
  }

  function nextDay(ymd) {
    var y = parseInt(ymd.slice(0, 4), 10), m = parseInt(ymd.slice(4, 6), 10), d = parseInt(ymd.slice(6, 8), 10);
    var t = new Date(Date.UTC(y, m - 1, d + 1));
    var mm = String(t.getUTCMonth() + 1).padStart(2, '0');
    var dd = String(t.getUTCDate()).padStart(2, '0');
    return String(t.getUTCFullYear()) + mm + dd;
  }

  return {
    SEASON: SEASON,
    BASE_YEAR: BASE_YEAR,
    CHECK_KEYS: CHECK_KEYS,
    FLU_SENIOR: FLU_SENIOR,
    FLU_END: FLU_END,
    COVID_END: COVID_END,
    fluidSeniorStart: fluSeniorStart,
    statusOf: statusOf,
    assess: assess,
    checklistStatus: checklistStatus,
    buildICS: buildICS,
    diffDays: diffDays
  };
});
