/* 2027 국민취업지원제도·구직촉진수당 계산소 — 화면 조작 (2026-12-23 기준) */
(function () {
  'use strict';
  var L = window.KuaCalc;
  var KEY = 'kuaSubsidyLab.v1';

  var DEFAULTS = {
    tab: 'type',
    tAge: '49', tSize: '4', tIncome: '2,500,000', tAsset: '50,000,000', tWorkDays: '180', tWorkHours: '1,440',
    aFamily: '1', aDouble: '0',
    eDaily: '68,480', eTotalDays: '180', eUsedDays: '30', eAge: '49', eMonths: '12'
  };

  function $(id) { return document.getElementById(id); }
  function esc(s) { return String(s).replace(/[&<>"']/g, function (c) { return ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]; }); }
  function el(tag, cls, html) { var e = document.createElement(tag); if (cls) e.className = cls; if (html !== undefined) e.innerHTML = html; return e; }
  function money(id) { var e = $(id); return e ? L.num(e.value) : 0; }
  function intval(id) { var e = $(id); return e ? (parseInt(String(e.value).replace(/[^0-9]/g, ''), 10) || 0) : 0; }
  function checked(id) { var e = $(id); return !!(e && e.checked); }

  var state = { tab: 'type' };

  function saveForm() {
    try {
      var s = { tab: state.tab, tSpecial: checked('tSpecial'), tMilitary: checked('tMilitary') };
      Object.keys(DEFAULTS).forEach(function (k) {
        if (k === 'tab') return;
        var e = $(k); if (!e) return;
        s[k] = e.value;
      });
      localStorage.setItem(KEY, JSON.stringify(s));
    } catch (e) {}
  }

  function restoreForm() {
    try {
      var saved = JSON.parse(localStorage.getItem(KEY) || 'null');
      if (!saved) return;
      var s = Object.assign({}, DEFAULTS, saved);
      Object.keys(DEFAULTS).forEach(function (k) {
        if (k === 'tab') return;
        var e = $(k); if (!e) return;
        e.value = s[k];
      });
      $('tSpecial').checked = !!saved.tSpecial;
      $('tMilitary').checked = !!saved.tMilitary;
      state.tab = (s.tab === 'allow' || s.tab === 'early') ? s.tab : 'type';
    } catch (e) {}
  }

  function kvRow(parent, dt, dd, cls) {
    parent.appendChild(el('div', 'kv-row' + (cls ? ' ' + cls : ''),
      '<dt>' + dt + '</dt><dd' + (cls === 'em' ? ' class="em"' : (cls === 'total' ? ' class="total"' : '')) + '>' + dd + '</dd>'));
  }

  function toast(msg) {
    var t = $('toast'); if (!t) return;
    t.textContent = msg; t.classList.add('is-on');
    clearTimeout(toast._t);
    toast._t = setTimeout(function () { t.classList.remove('is-on'); }, 1800);
  }

  function copyText(text) {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(function () { toast('결과를 복사했습니다'); }, function () { fallbackCopy(text); });
    } else fallbackCopy(text);
  }
  function fallbackCopy(text) {
    var ta = document.createElement('textarea');
    ta.value = text; ta.style.position = 'fixed'; ta.style.left = '-999px';
    document.body.appendChild(ta); ta.select();
    try { document.execCommand('copy'); toast('결과를 복사했습니다'); } catch (e) { toast('복사가 되지 않았습니다'); }
    document.body.removeChild(ta);
  }

  function badge(ok, yes, no) {
    return '<b>' + esc(ok ? yes : no) + '</b>';
  }

  /* ---------------- 탭 1: 유형 자가진단 ---------------- */
  function readType() {
    return {
      age: intval('tAge'), size: intval('tSize'),
      income: money('tIncome'), asset: money('tAsset'),
      workDays: intval('tWorkDays'), workHours: intval('tWorkHours'),
      special: checked('tSpecial'), military: checked('tMilitary')
    };
  }

  function primaryText(r) {
    if (!r.routes.length) return '참여 가능한 유형 없음';
    return r.routes[0].name;
  }

  function renderType() {
    var r = L.assessType(readType());
    var sumBig = r.routes.length ? primaryText(r) : '지금 조건으로는 해당 유형 없음';
    $('tSum').innerHTML = '<span class="sb-big">' + esc(sumBig) + '</span>';
    $('tSumSub').innerHTML = '<b>' + r.age + '세 · ' + r.size + '인 가구</b><br>' +
      '가구 소득 <b>' + L.won(r.income) + '</b> = 2027 기준 중위소득(' + L.won(r.median) + ')의 <b>' + r.incomeRatio + '%</b>' +
      (r.routes.length > 1 ? '<br>참여 가능한 유형 <b>' + r.routes.length + '가지</b> — 아래 기준표에서 함께 확인하세요.' : '');

    var chips = $('tChips'); chips.innerHTML = '';
    chips.appendChild(el('span', 'chip', '<b>' + r.incomeRatio + '%</b> 기준 중위소득 대비'));
    chips.appendChild(el('span', 'chip', '<b>' + (r.youth ? '청년 트랙' : (r.inAge ? '일반 트랙' : '나이 기준 밖')) + '</b> 연령'));
    chips.appendChild(el('span', 'chip', '<b>' + (r.assetOk4 ? '통과' : '초과') + '</b> 재산 4억'));
    chips.appendChild(el('span', 'chip', '<b>' + (r.workOk ? '충족' : '미달') + '</b> 최근 2년 취업경험'));
    chips.appendChild(el('span', 'chip', '<b>' + (r.successEligible ? '대상' : '아님') + '</b> 취업성공수당'));

    var kv = $('tDetail'); kv.innerHTML = '';
    kvRow(kv, '2027 기준 중위소득 <span class="sub">' + r.size + '인 가구</span>', L.won(r.median) + ' <span class="sub">고시 제2026-157호</span>');
    kvRow(kv, 'Ⅰ유형 소득 기준 <span class="sub">중위 60%</span>', badge(r.incomeOk60, '통과', '초과') + ' <span class="sub">' + L.won(r.thresholds.r60) + '</span>');
    kvRow(kv, 'Ⅱ유형 중장년 소득 기준 <span class="sub">중위 100%</span>', badge(r.incomeOk100, '통과', '초과') + ' <span class="sub">' + L.won(r.thresholds.r100) + '</span>');
    kvRow(kv, '청년 Ⅰ유형 소득 기준 <span class="sub">중위 120%</span>', badge(r.incomeOk120, '통과', '초과') + ' <span class="sub">' + L.won(r.thresholds.r120) + '</span>');
    kvRow(kv, '재산 기준 <span class="sub">일반 4억 · 청년 5억</span>', badge(r.assetOk4, '4억 이하', '4억 초과') + ' <span class="sub">청년 5억 기준 ' + badge(r.assetOk5, '통과', '초과') + '</span>');
    kvRow(kv, '취업경험 <span class="sub">최근 2년 100일 또는 800시간</span>', badge(r.workOk, '충족', '미달') + ' <span class="sub">' + r.workDays + '일 · ' + r.workHours + '시간</span>');
    kvRow(kv, '청년 첫취업지원제도 <span class="sub">2027년 신설</span>', badge(r.youth, '해당', '해당 없음') + ' <span class="sub">만 15~34세 · 병역 최대 3년 가산</span>');

    r.routes.forEach(function (rt, i) {
      kvRow(kv, (i === 0 ? '<b>가능 유형 ' + (i + 1) + '</b>' : '가능 유형 ' + (i + 1)),
        '<b>' + esc(rt.name) + '</b> — ' + esc(rt.short) +
        '<span class="sub" style="display:block">' + rt.reasons.map(esc).join(' · ') + '</span>', i === 0 ? 'total' : '');
    });
    if (!r.routes.length) kvRow(kv, '판정', '<b>참여 가능한 유형 없음</b>', 'total');
    if (r.blockers.length) {
      r.blockers.forEach(function (b) { kvRow(kv, '확인', '<span class="sub">' + esc(b) + '</span>'); });
    }
    kvRow(kv, '취업성공수당 <span class="sub">6개월 50만 · 12개월 100만</span>', badge(r.successEligible, '신청 당시 중위 60% 이하 · 대상', '중위 60% 초과 · 참여는 가능하지만 수당 대상 아님'));

    saveForm();
    return r;
  }

  function demoType() {
    $('tAge').value = '49'; $('tSize').value = '4'; $('tIncome').value = '3,000,000'; $('tAsset').value = '100,000,000';
    $('tWorkDays').value = '200'; $('tWorkHours').value = '1,600';
    $('tSpecial').checked = false; $('tMilitary').checked = false;
    render();
    toast('예시: 49세 · 4인 가구 · 월 소득 300만 원 · 재산 1억 · 최근 2년 200일');
  }
  function resetType() {
    $('tAge').value = '49'; $('tSize').value = '4'; $('tIncome').value = '2,500,000'; $('tAsset').value = '50,000,000';
    $('tWorkDays').value = '180'; $('tWorkHours').value = '1,440';
    $('tSpecial').checked = false; $('tMilitary').checked = false;
    render();
  }
  function copyType() {
    var r = L.assessType(readType());
    copyText('[2027 국민취업지원제도 유형] ' + r.age + '세 · ' + r.size + '인 · 가구 소득 ' + L.won(r.income) + '(중위 ' + r.incomeRatio + '%) · 재산 ' +
      L.manwon(r.asset) + ' → ' + (r.routes.length ? r.routes.map(function (x) { return x.name; }).join(' / ') : '해당 유형 없음') +
      ' · 취업성공수당 ' + (r.successEligible ? '대상' : '대상 아님'));
  }

  /* ---------------- 탭 2: 구직촉진수당 ---------------- */
  function readAllow() {
    return { family: intval('aFamily'), familyDouble: intval('aDouble') };
  }

  function renderAllow() {
    var a = L.calcAllowance(readAllow());
    $('aSum').innerHTML = '<span class="sb-big">월 ' + L.won(a.monthly) + ' × 6개월 = ' + L.won(a.total6) + '</span>';
    $('aSumSub').innerHTML = '기본 구직촉진수당 <b>월 ' + L.won(650000) + '</b> + 부양가족 추가 <b>월 ' + L.won(a.extra) + '</b><br>' +
      '2026년(월 60만 원) 기준이라면 월 <b>' + L.won(a.monthly2026) + '</b> — 2027년 1월부터 남은 기간도 <b>월 65만 원</b>으로 인상됩니다.' +
      (a.family > 0 ? '<br>부양가족 ' + a.family + '명 중 <b>' + a.counted + '명</b>' + (a.familyDouble ? ' · 중복 해당(장애+미성년·고령) ' + a.familyDouble + '명' : '') + '을 반영했습니다.' : '');

    var chips = $('aChips'); chips.innerHTML = '';
    chips.appendChild(el('span', 'chip', '<b>' + L.won(a.monthly) + '</b> 월 수령액'));
    chips.appendChild(el('span', 'chip', '<b>' + L.won(a.total6) + '</b> 6개월 합계'));
    chips.appendChild(el('span', 'chip', '<b>' + L.won(a.extra) + '</b> 부양가족 추가(월)'));
    chips.appendChild(el('span', 'chip', '<b>' + L.won(a.successTotal) + '</b> 취업성공수당 최대'));
    chips.appendChild(el('span', 'chip', '<b>' + L.won(a.grandTotalWithSuccess) + '</b> 수당 합계 최대'));

    var kv = $('aDetail'); kv.innerHTML = '';
    kvRow(kv, '기본 구직촉진수당 <span class="sub">Ⅰ유형 · 2027년 월액</span>', L.won(650000) + ' <span class="sub">2026년 600,000원 → 50,000원 인상</span>');
    kvRow(kv, '부양가족 추가 <span class="sub">18세 이하 · 70세 이상 · 중증장애인 1인당 10만 원</span>',
      L.won(a.baseExtra) + (a.doubleExtra ? ' + 중복 ' + L.won(a.doubleExtra) : '') + ' = <b>' + L.won(a.extra) + '</b>' +
      ' <span class="sub">최대 4명 · 월 40만 원 상한</span>');
    kvRow(kv, '월 수령액', '<b>' + L.won(a.monthly) + '</b>', 'em');
    kvRow(kv, '6개월 합계 <span class="sub">최대 6개월 · 신청에 따라 12개월 분할(총액 동일)</span>', L.won(a.total6) + ' <span class="sub">12개월 분할 시 월 ' + L.won(a.total12splitMonthly) + '</span>', 'total');
    kvRow(kv, '취업성공수당 <span class="sub">참여 중 취업 후 계속 고용</span>', '6개월 <b>' + L.won(a.success6) + '</b> + 12개월 <b>' + L.won(a.success12) + '</b> = 최대 <b>' + L.won(a.successTotal) + '</b>');
    kvRow(kv, 'Ⅰ유형 + 취업성공수당 최대 합계', L.won(a.grandTotalWithSuccess), 'total');
    kvRow(kv, 'Ⅱ유형이라면 <span class="sub">구직촉진수당 대신</span>', '참여수당 ' + L.won(a.iiJoinMin) + '~' + L.won(a.iiJoinMax) + ' + 참여장려수당 ' + L.won(a.iiVisitTotal) + ' = 최대 <b>' + L.won(a.iiMaxTotal) + '</b>');

    saveForm();
    return a;
  }

  function resetAllow() {
    $('aFamily').value = '1'; $('aDouble').value = '0';
    render();
  }
  function copyAllow() {
    var a = L.calcAllowance(readAllow());
    copyText('[2027 구직촉진수당] 부양가족 ' + a.family + '명 → 월 ' + L.won(a.monthly) + ' × 6개월 = ' + L.won(a.total6) +
      ' (기본 650,000 + 부양가족 ' + a.extra + ') · 취업성공수당 최대 ' + L.won(a.successTotal) + ' · 합계 최대 ' + L.won(a.grandTotalWithSuccess));
  }

  /* ---------------- 탭 3: 조기재취업수당 ---------------- */
  function readEarly() {
    return {
      daily: money('eDaily'), totalDays: intval('eTotalDays'), usedDays: intval('eUsedDays'),
      age: intval('eAge'), months: L.num($('eMonths').value)
    };
  }

  function renderEarly() {
    var c = L.calcEarly(readEarly());
    var big = c.eligible ? '조기재취업수당 ' + L.won(c.amount) : (c.halfOk && c.amount > 0 ? '요건 확인 필요 · 예상 ' + L.won(c.amount) : '지급 대상 아님');
    $('eSum').innerHTML = '<span class="sb-big">' + esc(big) + '</span>';
    $('eSumSub').innerHTML = '구직급여일액 <b>' + L.won(c.daily) + '</b> × 남은 소정급여일수 <b>' + c.remain + '일</b>(' + c.totalDays + '일 중 ' + c.usedDays + '일 지급) × 1/2<br>' +
      (c.eligible
        ? '남은 일수 ' + c.remainRatio + '%(1/2 이상) · ' + (c.senior ? '65세 이상: ' : '') + c.monthsNeeded + '개월 이상 계속 고용 요건 충족.'
        : '걸리는 요건: <b>' + esc(c.blockers[0] || '입력값을 확인해 주세요') + '</b>');

    var chips = $('eChips'); chips.innerHTML = '';
    chips.appendChild(el('span', 'chip', '<b>' + L.won(c.amount) + '</b> 예상 조기재취업수당'));
    chips.appendChild(el('span', 'chip', '<b>' + c.remain + '일</b> 남은 소정급여일수'));
    chips.appendChild(el('span', 'chip', '<b>' + c.remainRatio + '%</b> 남은 비율(1/2 이상)'));
    chips.appendChild(el('span', 'chip', '<b>' + (c.durationOk ? '충족' : '미충족') + '</b> ' + c.monthsNeeded + '개월 고용'));
    chips.appendChild(el('span', 'chip', '<b>' + L.won(c.maxAmount) + '</b> 전액 남았을 때 최대'));

    var kv = $('eDetail'); kv.innerHTML = '';
    kvRow(kv, '구직급여일액 <span class="sub">2027년 하한 = 최저임금 10,700원 × 8시간 × 80%</span>', L.won(c.daily) + ' <span class="sub">2027년 하한 ' + L.won(c.lowerDaily2027) + ' · 상한은 2027년 고시 전</span>');
    kvRow(kv, '소정급여일수 · 지급받은 일수', c.totalDays + '일 중 ' + c.usedDays + '일 지급 → 남은 <b>' + c.remain + '일</b>(' + c.remainRatio + '%)');
    kvRow(kv, '남은 일수 1/2 이상 <span class="sub">재취업한 날의 전날 기준</span>', badge(c.halfOk, '충족', '미달') + ' <span class="sub">기준 ' + Math.ceil(c.totalDays / 2) + '일 이상 남아야 함</span>');
    kvRow(kv, '계속 고용 요건', badge(c.durationOk, '충족', '미충족') + ' <span class="sub">' + (c.senior ? '이직일 당시 65세 이상 → 6개월 이상(고용센터 인정)' : '12개월 이상 계속 고용 · 입력 ' + c.months + '개월') + '</span>');
    kvRow(kv, '예상 조기재취업수당 <span class="sub">구직급여일액 × 미지급일수 × 1/2</span>', '<b>' + L.won(c.amount) + '</b>', 'total');
    kvRow(kv, '이미 받은 구직급여(참고)', L.won(c.usedAmount) + ' <span class="sub">' + c.usedDays + '일 × ' + L.won(c.daily) + '</span>');
    kvRow(kv, '지급 제한 확인', '<span class="sub">최후 이직 사업주 재고용 · 실업 신고일 이전 채용 약속 · 공무원 채용 · 월 ' + L.won(c.wageCap) + ' 이상 임금 · 2년 내 조기재취업수당 수령 이력</span>');

    saveForm();
    return c;
  }

  function resetEarly() {
    $('eDaily').value = '68,480'; $('eTotalDays').value = '180'; $('eUsedDays').value = '30'; $('eAge').value = '49'; $('eMonths').value = '12';
    render();
  }
  function copyEarly() {
    var c = L.calcEarly(readEarly());
    copyText('[2027 조기재취업수당] 구직급여일액 ' + L.won(c.daily) + ' × 남은 ' + c.remain + '일 × 1/2 = ' + L.won(c.amount) +
      ' · ' + (c.eligible ? '지급 요건 충족(12개월·65세 이상 6개월)' : '요건 확인 필요'));
  }

  /* ---------------- 탭·초기화 ---------------- */
  function switchTab(tab) {
    state.tab = (tab === 'allow' || tab === 'early') ? tab : 'type';
    Array.prototype.forEach.call(document.querySelectorAll('.tab[data-tab]'), function (b) {
      var on = b.getAttribute('data-tab') === state.tab;
      b.classList.toggle('is-on', on);
      b.setAttribute('aria-selected', on ? 'true' : 'false');
      b.tabIndex = on ? 0 : -1;
    });
    Array.prototype.forEach.call(document.querySelectorAll('.panel[data-panel]'), function (p) {
      var on = p.getAttribute('data-panel') === state.tab;
      p.hidden = !on;
    });
    saveForm();
  }

  function render() {
    renderType();
    renderAllow();
    renderEarly();
  }

  document.addEventListener('DOMContentLoaded', function () {
    restoreForm();
    switchTab(state.tab);
    render();

    Array.prototype.forEach.call(document.querySelectorAll('form.calc-form'), function (f) {
      f.addEventListener('input', render);
      f.addEventListener('change', render);
    });
    Array.prototype.forEach.call(document.querySelectorAll('.tab[data-tab]'), function (b) {
      b.addEventListener('click', function () { switchTab(b.getAttribute('data-tab')); });
      b.addEventListener('keydown', function (ev) {
        if (ev.key === 'ArrowRight' || ev.key === 'ArrowLeft') {
          ev.preventDefault();
          var order = ['type', 'allow', 'early'];
          var i = order.indexOf(state.tab);
          var next = order[(i + (ev.key === 'ArrowRight' ? 1 : order.length - 1)) % order.length];
          switchTab(next);
          var on = document.querySelector('.tab.is-on'); if (on) on.focus();
        }
      });
    });
    if ($('tDemo')) $('tDemo').addEventListener('click', demoType);
    if ($('tReset')) $('tReset').addEventListener('click', resetType);
    if ($('tPrint')) $('tPrint').addEventListener('click', function () { window.print(); });
    if ($('tCopy')) $('tCopy').addEventListener('click', copyType);
    if ($('aReset')) $('aReset').addEventListener('click', resetAllow);
    if ($('aPrint')) $('aPrint').addEventListener('click', function () { window.print(); });
    if ($('aCopy')) $('aCopy').addEventListener('click', copyAllow);
    if ($('eReset')) $('eReset').addEventListener('click', resetEarly);
    if ($('ePrint')) $('ePrint').addEventListener('click', function () { window.print(); });
    if ($('eCopy')) $('eCopy').addEventListener('click', copyEarly);

    Array.prototype.forEach.call(document.querySelectorAll('input.money'), function (inp) {
      inp.addEventListener('blur', function () {
        var v = Number(String(inp.value).replace(/[^0-9]/g, '')) || 0;
        inp.value = v.toLocaleString('ko-KR');
      });
    });
  });
})();
