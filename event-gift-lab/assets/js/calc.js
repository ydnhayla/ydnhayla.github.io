/* 2027 경조사비·부조금·용돈 기준 계산소 — 계산 엔진 (K-Event & Gift Guide Lab)
 * 기준: 2026년 12월 23일 확인 · 2027년 상반기 경조사 관행 (한국 정서·관례 참고용)
 * 법적 효력이 있는 기준표가 아니라, 일반적인 관례와 식대·관계를 바탕으로 계산하는 참고용 모델입니다.
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.EventGift = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  var RULES = {
    year: 2027,
    checkDate: '2026-12-23',
    avoidFour: true,          // 4가 들어간 만원 단위(4만·14만·40만 등)는 피함
    unit: 10000,
    meals: {                   // 1인 식대 가정 (원)
      small:    { name: '소규모 뷔페·동네 식당', per: 10000 },
      standard: { name: '일반 예식장·장례식장', per: 15000 },
      hotel:    { name: '호텔·컨벤션',          per: 30000 }
    },
    attend: {
      solo:   { name: '본인만 참석',   factor: 1.0, persons: 1 },
      couple: { name: '부부·동반 참석', factor: 1.5, persons: 2 },
      none:   { name: '불참',          factor: 0.6, persons: 0 }
    },
    roleFactor: 1.3,           // 축가·사회·집례·큰 상여 역할
    roleEvents: ['wedding', 'funeral'],
    budget: { rounding: 1000 }
  };

  // 상황별 — factor는 결혼(1인 참석) 기준 금액에 곱하는 배율
  var EVENTS = {
    wedding:  { name: '결혼',       sub: '축의금',        factor: 1.0, envelope: '祝結婚', color: 'red' },
    funeral:  { name: '장례',       sub: '조의금·부의금',  factor: 0.7, envelope: '賻',    color: 'ink' },
    dol:      { name: '돌·백일',     sub: '축의금·선물',   factor: 0.5, envelope: '祝 百日', color: 'red' },
    hwangap:  { name: '칠순·팔순',   sub: '축의금·용돈',   factor: 0.7, envelope: '祝 壽',  color: 'red' },
    open:     { name: '개업·집들이',  sub: '축하금·선물',   factor: 0.5, envelope: '祝 開業', color: 'red' },
    family:   { name: '출산·입학',   sub: '용돈·선물',     factor: 0.3, envelope: '祝',     color: 'red' },
    promote:  { name: '승진·취임',   sub: '축하금',        factor: 0.5, envelope: '祝 昇進', color: 'red' }
  };

  // 관계별 — base는 결혼식 1인 참석 기준의 '대표 금액'(원), min·max는 일반적인 범위
  var RELATIONS = {
    direct:       { name: '부모·자녀 (직계)',      group: '친척',      base: 1000000, min: 500000, max: 3000000 },
    sibling:      { name: '형제·자매',            group: '친척',      base: 500000,  min: 200000, max: 1000000 },
    closeKin:     { name: '조카·삼촌·고모·이모',   group: '친척',      base: 300000,  min: 100000, max: 500000 },
    cousin:       { name: '사촌·육촌',             group: '친척',      base: 200000,  min: 100000, max: 300000 },
    otherKin:     { name: '그 밖의 친척',          group: '친척',      base: 100000,  min: 50000,  max: 200000 },
    bestFriend:   { name: '절친 (20년 지기)',      group: '친구',      base: 200000,  min: 100000, max: 300000 },
    friend:       { name: '친한 친구',            group: '친구',      base: 100000,  min: 100000, max: 200000 },
    classmate:    { name: '동창·모임 친구',        group: '친구',      base: 100000,  min: 50000,  max: 150000 },
    teammate:     { name: '같은 팀 동료',          group: '직장',      base: 100000,  min: 50000,  max: 150000 },
    colleague:    { name: '타 부서 동료',          group: '직장',      base: 50000,   min: 30000,  max: 100000 },
    senior:       { name: '선배',                 group: '직장',      base: 100000,  min: 50000,  max: 150000 },
    junior:       { name: '후배',                 group: '직장',      base: 50000,   min: 30000,  max: 100000 },
    boss:         { name: '상사·임원',            group: '직장',      base: 100000,  min: 50000,  max: 200000 },
    client:       { name: '거래처·업무 파트너',    group: '직장',      base: 100000,  min: 50000,  max: 200000 },
    neighbor:     { name: '이웃',                 group: '이웃·지인', base: 50000,   min: 30000,  max: 100000 },
    acquaintance: { name: '지인·안면',            group: '이웃·지인', base: 50000,   min: 30000,  max: 50000 }
  };

  // 명절·생신 용돈 기준 (원) — 사전, 상황 계산과 별도
  var ALLOWANCE = [
    { key: 'parents',  name: '부모님·배우자 부모님', low: 200000, high: 500000, note: '명절 1회 기준 · 형제와 상의해 맞추면 좋음' },
    { key: 'grand',    name: '조부모님',            low: 100000, high: 300000, note: '생신·명절' },
    { key: 'child',    name: '자녀 (초·중·고)',      low: 30000,  high: 100000, note: '나이에 따라 조절' },
    { key: 'childAdult', name: '성인 자녀·대학생',   low: 100000, high: 300000, note: '용돈·학비와 별도' },
    { key: 'grandchild', name: '손주·조카',         low: 30000,  high: 100000, note: '세뱃돈·생일' },
    { key: 'sibling',  name: '형제·자매 자녀(조카)', low: 50000,  high: 100000, note: '명절·입학' }
  ];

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

  // 만원 단위로 반올림하되, 만원 자리 숫자가 4이면 1 올림 (4만·14만·40만 회피)
  function niceRound(v) {
    var m = Math.round(num(v) / 10000);
    if (m <= 0) return 0;
    if (RULES.avoidFour) {
      if (m === 4) m = 5;
      else if (m % 10 === 4) m += 1;
    }
    return m * 10000;
  }

  function shortWon(n) {
    var v = Math.round(num(n));
    if (v === 0) return '0원';
    if (v >= 100000000) {
      var eok = v / 100000000;
      return (Math.round(eok * 10) / 10) + '억 원';
    }
    if (v >= 10000) {
      var man = v / 10000;
      return (Math.round(man * 10) / 10) + '만 원';
    }
    return v + '원';
  }

  // 경조사비 한 건 계산
  function calcGift(input) {
    var d = input || {};
    var e = EVENTS[d.event] || EVENTS.wedding;
    var r = RELATIONS[d.relation] || RELATIONS.friend;
    var att = RULES.attend[d.attend] || RULES.attend.solo;
    var venue = RULES.meals[d.venue] || RULES.meals.standard;

    var raw = r.base * e.factor * att.factor;
    var role = !!d.role && RULES.roleEvents.indexOf(d.event || 'wedding') >= 0;
    if (role) raw = raw * RULES.roleFactor;

    var base = niceRound(raw);
    var meal = att.persons * venue.per;
    var floorAmt = meal > 0 ? Math.ceil(meal / 10000) * 10000 : 0;
    var rec = Math.max(base, floorAmt);
    rec = niceRound(rec);

    var low = Math.max(floorAmt, niceRound(rec * 0.7));
    var high = niceRound(rec * 1.3);
    if (high <= rec) high = rec + 10000;

    return {
      event: EVENTS[d.event] ? d.event : 'wedding', eventName: e.name, eventSub: e.sub, envelope: e.envelope,
      relation: RELATIONS[d.relation] ? d.relation : 'friend', relationName: r.name, group: r.group,
      attend: d.attend || 'solo', attendName: att.name, persons: att.persons,
      venueName: venue.name, meal: meal, floorAmt: floorAmt,
      role: role, raw: Math.round(raw), base: base,
      rec: rec, low: low, high: high,
      rangeText: shortWon(low) + ' ~ ' + shortWon(high),
      mealCovered: rec >= floorAmt && floorAmt > 0
    };
  }

  // 연간 경조사 예산 — items: [{key, count, amount}] 또는 {key: {count, amount}}
  function calcBudget(input) {
    var d = input || {};
    var src = d.items || d || {};
    var rows = [];
    var total = 0;
    var keys = Object.keys(EVENTS);
    for (var i = 0; i < keys.length; i++) {
      var k = keys[i];
      var it = src[k] || {};
      var count = Math.max(0, Math.round(num(it.count)));
      var amount = Math.max(0, num(it.amount));
      var sum = count * amount;
      total += sum;
      rows.push({ key: k, name: EVENTS[k].name, sub: EVENTS[k].sub, count: count, amount: amount, sum: sum });
    }
    var monthly = total > 0 ? Math.ceil((total / 12) / RULES.budget.rounding) * RULES.budget.rounding : 0;
    var top = null;
    for (var j = 0; j < rows.length; j++) {
      if (rows[j].sum > 0 && (!top || rows[j].sum > top.sum)) top = rows[j];
    }
    var countSum = 0;
    for (var m = 0; m < rows.length; m++) countSum += rows[m].count;

    return {
      rows: rows, total: total, monthly: monthly, countSum: countSum,
      top: top ? { key: top.key, name: top.name, sum: top.sum } : null,
      topShare: (top && total > 0) ? Math.round(top.sum / total * 100) : 0
    };
  }

  // 봉투 겉면 표기 (상황별)
  function envelopeText(event) {
    var e = EVENTS[event] || EVENTS.wedding;
    return e.envelope;
  }

  // 결혼·장례 대표 금액표 (관계 × 상황, 1인 참석 기준)
  function tableFor(event) {
    var keys = Object.keys(RELATIONS);
    var out = [];
    for (var i = 0; i < keys.length; i++) {
      var g = calcGift({ event: event, relation: keys[i], attend: 'solo', venue: 'small' });
      out.push({ key: keys[i], name: RELATIONS[keys[i]].name, group: RELATIONS[keys[i]].group, rec: g.rec, low: g.low, high: g.high });
    }
    return out;
  }

  return {
    RULES: RULES, EVENTS: EVENTS, RELATIONS: RELATIONS, ALLOWANCE: ALLOWANCE,
    num: num, won: won, shortWon: shortWon, niceRound: niceRound,
    calcGift: calcGift, calcBudget: calcBudget, envelopeText: envelopeText, tableFor: tableFor
  };
});
