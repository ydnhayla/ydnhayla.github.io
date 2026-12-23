/* 2027 기초생활보장·긴급복지 자격 확인소 — 화면 조작 (2026-12-23 기준) */
(function () {
  'use strict';
  var L = window.WelfareCheck;
  var KEY = 'basicLivelihoodLab.v1';

  var DEFAULTS = {
    tab: 'basic',
    gSize: '1', gRegion: 'other', gIncome: '500,000', gDeduct: '0',
    gHouse: '0', gGeneral: '0', gFinance: '0', gCar: '0', gDebt: '0',
    xSize: '4', xRegion: 'metro', xIncome: '1,500,000', xGeneral: '0', xHouse: '0',
    xFinance: '2,000,000', xDebt: '0'
  };

  function $(id) { return document.getElementById(id); }
  function esc(s) { return String(s).replace(/[&<>"']/g, function (c) { return ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]; }); }
  function el(tag, cls, html) { var e = document.createElement(tag); if (cls) e.className = cls; if (html !== undefined) e.innerHTML = html; return e; }
  function money(id) { var e = $(id); return e ? L.num(e.value) : 0; }
  function intval(id) { var e = $(id); return e ? (parseInt(String(e.value).replace(/[^0-9]/g, ''), 10) || 0) : 0; }

  var REASON_KEYS = ['death', 'illness', 'abuse', 'disaster', 'jobloss', 'utility'];
  function getReasons() {
    var out = [];
    REASON_KEYS.forEach(function (k) {
      var e = document.querySelector('input[name="xReason"][value="' + k + '"]');
      if (e && e.checked) out.push(k);
    });
    return out;
  }
  function setReasons(list) {
    var arr = Array.isArray(list) ? list : [];
    REASON_KEYS.forEach(function (k) {
      var e = document.querySelector('input[name="xReason"][value="' + k + '"]');
      if (e) e.checked = arr.indexOf(k) >= 0;
    });
  }

  var state = { tab: 'basic' };

  function saveForm() {
    try {
      var s = { tab: state.tab, xReasons: getReasons() };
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
      if (!saved) { setReasons(['jobloss']); return; }
      var s = Object.assign({}, DEFAULTS, saved);
      Object.keys(DEFAULTS).forEach(function (k) {
        if (k === 'tab') return;
        var e = $(k); if (!e) return;
        e.value = s[k];
      });
      setReasons(saved.xReasons && saved.xReasons.length ? saved.xReasons : ['jobloss']);
      state.tab = (s.tab === 'emergency') ? 'emergency' : 'basic';
    } catch (e) { setReasons(['jobloss']); }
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

  /* ---------------- 탭 1: 기초생활보장 ---------------- */
  function readBasic() {
    return {
      size: intval('gSize'), region: $('gRegion').value,
      income: money('gIncome'), deduction: money('gDeduct'),
      house: money('gHouse'), general: money('gGeneral'), finance: money('gFinance'),
      car: money('gCar'), debt: money('gDebt')
    };
  }

  function verdictText(r) {
    if (r.ok.livelihood) return '생계급여 대상 가능';
    if (r.ok.medical) return '의료급여 대상 가능';
    if (r.ok.housing) return '주거급여 대상 가능';
    if (r.ok.education) return '교육급여 대상 가능';
    if (r.ok.chasangwi) return '차상위계층 해당 가능';
    return '4대 급여 기준 초과';
  }

  function renderBasic() {
    var r = L.calcLivelihood(readBasic());
    var big;
    if (r.ok.livelihood) big = '생계급여 월 ' + L.won(r.livelihoodGap);
    else big = verdictText(r);
    $('gSum').innerHTML = '<span class="sb-big">' + esc(big) + '</span>';
    $('gSumSub').innerHTML = '<b>' + r.size + '인 가구 · ' + esc(r.regionName) + '</b><br>' +
      '소득인정액 <b>' + L.won(r.recognized) + '</b> = 2027 기준 중위소득(' + L.won(r.median) + ')의 <b>' + r.ratio + '%</b>';

    var chips = $('gChips'); chips.innerHTML = '';
    chips.appendChild(el('span', 'chip', '<b>' + L.won(r.recognized) + '</b> 소득인정액'));
    chips.appendChild(el('span', 'chip', '<b>' + r.ratio + '%</b> 기준 중위소득 대비'));
    chips.appendChild(el('span', 'chip', '<b>' + L.won(r.standards.livelihood) + '</b> 생계급여 기준'));
    chips.appendChild(el('span', 'chip', '<b>' + (r.ok.chasangwi ? '해당' : (r.ok.medical ? '수급자' : '아님')) + '</b> 차상위'));
    chips.appendChild(el('span', 'chip', '<b>' + r.eligible.length + '개</b> 해당 급여'));

    var kv = $('gDetail'); kv.innerHTML = '';
    kvRow(kv, '가구원 수 · 지역', r.size + '인 · ' + esc(r.regionName) + ' <span class="sub">기본재산액 ' + L.shortWon(r.basicAsset) + ' · 주거용재산 한도 ' + L.shortWon(r.housingCap) + '</span>');
    kvRow(kv, '2027 기준 중위소득', L.won(r.median));
    kvRow(kv, '소득평가액', L.won(r.incomeEval) + ' <span class="sub">월 소득 ' + L.won(r.incomeRaw) + ' − 공제 ' + L.won(r.deduction) + '</span>');
    kvRow(kv, '재산 소득환산액', L.won(r.assetIncome) + ' <span class="sub">주거 ' + L.won(r.asset.housing) + ' + 일반 ' + L.won(r.asset.general) + ' + 금융 ' + L.won(r.asset.finance) + ' + 자동차 ' + L.won(r.asset.car) + '</span>');
    kvRow(kv, '소득인정액', '<b>' + L.won(r.recognized) + '</b>', 'em');
    kvRow(kv, '생계급여 <span class="sub">기준 중위 32%</span>', badge(r.ok.livelihood, '해당', '초과') + ' <span class="sub">기준 ' + L.won(r.standards.livelihood) + ' · 예상 월 ' + L.won(r.livelihoodGap) + '</span>');
    kvRow(kv, '의료급여 <span class="sub">40%</span>', badge(r.ok.medical, '해당', '초과') + ' <span class="sub">기준 ' + L.won(r.standards.medical) + '</span>');
    kvRow(kv, '주거급여 <span class="sub">48%</span>', badge(r.ok.housing, '해당', '초과') + ' <span class="sub">기준 ' + L.won(r.standards.housing) + '</span>');
    kvRow(kv, '교육급여 <span class="sub">50% · 학생 있는 경우</span>', badge(r.ok.education, '해당', '초과') + ' <span class="sub">기준 ' + L.won(r.standards.education) + '</span>');
    kvRow(kv, '차상위계층 <span class="sub">중위 50% 이하 · 생계·의료 수급자 제외</span>', badge(r.ok.chasangwi, '해당', '아님') + ' <span class="sub">기준 ' + L.won(r.half) + '</span>');
    if (r.ok.livelihood) kvRow(kv, '생계급여 예상 월 지급액', L.won(r.livelihoodGap) + ' <span class="sub">선정기준 − 소득인정액</span>', 'total');
    else kvRow(kv, '판정', verdictText(r), 'total');

    var bars = $('gBars'); bars.innerHTML = '';
    var keys = [
      { k: 'livelihood', name: '생계급여 32%' }, { k: 'medical', name: '의료급여 40%' },
      { k: 'housing', name: '주거급여 48%' }, { k: 'education', name: '교육급여 50%' }
    ];
    keys.forEach(function (it) {
      var limit = r.standards[it.k];
      var pct = limit > 0 ? Math.min(100, Math.round(r.recognized / limit * 100)) : 0;
      var okk = r.ok[it.k];
      var row = el('div', 'scorebar');
      row.innerHTML = '<div class="scorebar__top"><span class="scorebar__label">' + it.name + ' · ' + (okk ? '해당' : '초과') + '</span>' +
        '<span class="scorebar__val">' + L.won(r.recognized) + ' / ' + L.won(limit) + ' · ' + Math.round(r.recognized / (limit || 1) * 100) + '%</span></div>' +
        '<div class="scorebar__track"><div class="scorebar__fill" style="width:' + pct + '%;' + (okk ? '' : 'opacity:.45;background:#9a5b1e') + '"></div></div>';
      bars.appendChild(row);
    });

    saveForm();
    return r;
  }

  function demoBasic() {
    $('gSize').value = '4'; $('gRegion').value = 'seoul'; $('gIncome').value = '1,500,000'; $('gDeduct').value = '0';
    $('gHouse').value = '120,000,000'; $('gGeneral').value = '0'; $('gFinance').value = '8,000,000';
    $('gCar').value = '0'; $('gDebt').value = '0';
    render();
    toast('예시: 4인 가구 · 서울 · 월 소득 150만 원 · 전세 1억 2천 · 금융 800만');
  }
  function resetBasic() {
    $('gSize').value = '1'; $('gRegion').value = 'other'; $('gIncome').value = '500,000'; $('gDeduct').value = '0';
    $('gHouse').value = '0'; $('gGeneral').value = '0'; $('gFinance').value = '0';
    $('gCar').value = '0'; $('gDebt').value = '0';
    render();
  }
  function copyBasic() {
    var r = L.calcLivelihood(readBasic());
    copyText('[2027 기초생활보장 자격] ' + r.size + '인 · ' + r.regionName + ' · 소득인정액 ' + L.won(r.recognized) +
      ' (중위소득 ' + r.median + '원의 ' + r.ratio + '%) → ' + verdictText(r) +
      (r.ok.livelihood ? ' · 생계급여 예상 월 ' + L.won(r.livelihoodGap) : ''));
  }

  /* ---------------- 탭 2: 긴급복지 ---------------- */
  function readEmergency() {
    return {
      size: intval('xSize'), region: $('xRegion').value,
      income: money('xIncome'), general: money('xGeneral'), house: money('xHouse'),
      finance: money('xFinance'), debt: money('xDebt'), reasons: getReasons()
    };
  }

  function renderEmergency() {
    var e = L.calcEmergency(readEmergency());
    $('xSum').innerHTML = '<span class="sb-big">' + (e.eligible ? '긴급복지 신청 가능성 높음' : '지금은 기준 초과 · 확인 필요') + '</span>';
    var fails = [];
    if (!e.incomeOk) fails.push('소득 기준 초과');
    if (!e.assetOk) fails.push('재산 기준 초과');
    if (!e.financeOk) fails.push('금융재산 기준 초과');
    if (!e.reasonsOk) fails.push('위기사유 미선택');
    $('xSumSub').innerHTML = '<b>' + e.size + '인 가구 · ' + esc(e.regionName) + '</b><br>' +
      (e.eligible
        ? '소득·재산·금융재산 기준을 모두 충족하고 위기사유가 있습니다. 생계지원 월 <b>' + L.won(e.living2026) + '</b>(2026년 고시 기준)' + (e.living2027 ? ' · 2027년 예정 <b>' + L.won(e.living2027) + '</b>' : '') + '.'
        : '걸리는 항목: <b>' + esc(fails.join(', ')) + '</b>');

    var chips = $('xChips'); chips.innerHTML = '';
    chips.appendChild(el('span', 'chip', '<b>' + (e.incomeOk ? '통과' : '초과') + '</b> 소득 75% 이하'));
    chips.appendChild(el('span', 'chip', '<b>' + (e.assetOk ? '통과' : '초과') + '</b> 재산 기준'));
    chips.appendChild(el('span', 'chip', '<b>' + (e.financeOk ? '통과' : '초과') + '</b> 금융재산 기준'));
    chips.appendChild(el('span', 'chip', '<b>' + e.reasons.length + '건</b> 위기사유'));
    chips.appendChild(el('span', 'chip', '<b>' + L.won(e.living2026) + '</b> 생계지원 월액'));

    var kv = $('xDetail'); kv.innerHTML = '';
    kvRow(kv, '가구원 수 · 지역', e.size + '인 · ' + esc(e.regionName) + ' <span class="sub">재산기준 ' + L.shortWon(e.assetLimit) + ' · 주거용재산 공제한도 ' + L.shortWon(e.housingDeduct) + '</span>');
    kvRow(kv, '소득 기준 <span class="sub">2027 기준 중위소득 75%</span>', badge(e.incomeOk, '통과', '초과') + ' <span class="sub">월 소득 ' + L.won(e.income) + ' / 기준 ' + L.won(e.incomeLimit) + '</span>');
    kvRow(kv, '재산 기준', badge(e.assetOk, '통과', '초과') + ' <span class="sub">일반 ' + L.won(e.general) + ' + 금융 ' + L.won(e.finance) + ' − 부채 ' + L.won(e.debt) + ' − 주거 공제 ' + L.won(e.housingDeduct) + ' = ' + L.won(e.assetTotal) + ' / 기준 ' + L.won(e.assetLimit) + '</span>');
    kvRow(kv, '금융재산 기준', badge(e.financeOk, '통과', '초과') + ' <span class="sub">금융재산 ' + L.won(e.finance) + ' / 기준 ' + L.won(e.financeLimit) + ' · 주거지원 신청 시 ' + L.won(e.financeLimitHousing) + '</span>');
    var reasonNames = [];
    e.reasons.forEach(function (k) {
      L.RULES.emergencyReasons.forEach(function (r) { if (r.key === k) reasonNames.push(r.name); });
    });
    kvRow(kv, '위기사유', e.reasonsOk ? esc(reasonNames.join(' / ')) : '<b>해당 사유를 체크해 주세요</b>');
    kvRow(kv, '생계지원 월액 <span class="sub">2026년 고시 기준</span>', L.won(e.living2026) + ' <span class="sub">원칙 ' + e.periodBase + '개월 · 최대 ' + e.periodMax + '개월 (' + L.won(e.total2026) + ')</span>');
    kvRow(kv, '2027년 1월부터 <span class="sub">복지부 발표 예정액 · 고시 전</span>', e.living2027 ? L.won(e.living2027) + ' <span class="sub">고시로 확정 예정</span>' : '<span class="sub">' + e.size + '인 가구 금액은 2027년 고시 전 — 129·주민센터 확인</span>');
    kvRow(kv, '판정', e.eligible ? '<b>신청 가능성 높음</b> — 선지원 후조사' : '<b>기준 확인 필요</b>', 'total');

    saveForm();
    return e;
  }

  function resetEmergency() {
    $('xSize').value = '4'; $('xRegion').value = 'metro'; $('xIncome').value = '1,500,000';
    $('xGeneral').value = '0'; $('xHouse').value = '0'; $('xFinance').value = '2,000,000'; $('xDebt').value = '0';
    setReasons(['jobloss']);
    render();
  }
  function copyEmergency() {
    var e = L.calcEmergency(readEmergency());
    copyText('[2027 긴급복지 자격] ' + e.size + '인 · ' + e.regionName + ' → ' + (e.eligible ? '신청 가능성 높음' : '기준 확인 필요') +
      ' · 소득 ' + e.income + '/' + e.incomeLimit + ' · 재산 ' + e.assetTotal + '/' + e.assetLimit + ' · 금융 ' + e.finance + '/' + e.financeLimit +
      ' · 생계지원 월 ' + e.living2026 + '원(2026 고시)');
  }

  /* ---------------- 탭·초기화 ---------------- */
  function switchTab(tab) {
    state.tab = (tab === 'emergency') ? 'emergency' : 'basic';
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
    renderBasic();
    renderEmergency();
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
          switchTab(state.tab === 'basic' ? 'emergency' : 'basic');
          var on = document.querySelector('.tab.is-on'); if (on) on.focus();
        }
      });
    });
    if ($('gDemo')) $('gDemo').addEventListener('click', demoBasic);
    if ($('gReset')) $('gReset').addEventListener('click', resetBasic);
    if ($('gPrint')) $('gPrint').addEventListener('click', function () { window.print(); });
    if ($('gCopy')) $('gCopy').addEventListener('click', copyBasic);
    if ($('xReset')) $('xReset').addEventListener('click', resetEmergency);
    if ($('xPrint')) $('xPrint').addEventListener('click', function () { window.print(); });
    if ($('xCopy')) $('xCopy').addEventListener('click', copyEmergency);

    Array.prototype.forEach.call(document.querySelectorAll('input.money'), function (inp) {
      inp.addEventListener('blur', function () {
        var v = Number(String(inp.value).replace(/[^0-9]/g, '')) || 0;
        inp.value = v.toLocaleString('ko-KR');
      });
    });
  });
})();
