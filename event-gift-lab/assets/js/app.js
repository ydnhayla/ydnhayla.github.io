/* 2027 경조사비·부조금·용돈 기준 계산소 — 화면 조작 (2026-12-23 기준) */
(function () {
  'use strict';
  var L = window.EventGift;
  var KEY = 'eventGiftLab.v1';

  var DEFAULTS = {
    tab: 'gift',
    eEvent: 'wedding', eRelation: 'friend', eAttend: 'solo', eVenue: 'standard', eRole: false,
    bWeddingCount: '4', bWeddingAmount: '100,000',
    bFuneralCount: '2', bFuneralAmount: '50,000',
    bDolCount: '1', bDolAmount: '50,000',
    bHwangapCount: '1', bHwangapAmount: '100,000',
    bOpenCount: '2', bOpenAmount: '50,000',
    bFamilyCount: '2', bFamilyAmount: '50,000',
    bPromoteCount: '1', bPromoteAmount: '50,000',
    bAllowanceAnnual: '600,000'
  };

  function $(id) { return document.getElementById(id); }
  function esc(s) { return String(s).replace(/[&<>"']/g, function (c) { return ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]; }); }
  function el(tag, cls, html) { var e = document.createElement(tag); if (cls) e.className = cls; if (html !== undefined) e.innerHTML = html; return e; }
  function money(id) { var e = $(id); return e ? L.num(e.value) : 0; }
  function check(id) { var e = $(id); return !!(e && e.checked); }
  function attendVal() {
    var on = document.querySelector('input[name="eAttend"]:checked');
    return on ? on.value : 'solo';
  }
  function setAttend(v) {
    var list = document.querySelectorAll('input[name="eAttend"]');
    Array.prototype.forEach.call(list, function (r) { r.checked = (r.value === v); });
  }

  var state = { tab: 'gift' };

  function saveForm() {
    try {
      var s = { tab: state.tab };
      Object.keys(DEFAULTS).forEach(function (k) {
        if (k === 'tab') return;
        var e = $(k); if (!e) return;
        s[k] = (e.type === 'checkbox') ? e.checked : e.value;
      });
      s.eAttend = attendVal();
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
        if (e.type === 'checkbox') e.checked = !!s[k]; else e.value = s[k];
      });
      setAttend(s.eAttend || 'solo');
      state.tab = (s.tab === 'budget') ? 'budget' : 'gift';
    } catch (e) {}
  }

  function kvRow(parent, dt, dd, cls) {
    parent.appendChild(el('div', 'kv-row' + (cls ? ' ' + cls : ''),
      '<dt>' + dt + '</dt><dd' + (cls === 'em' ? ' class="em"' : '') + '>' + dd + '</dd>'));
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

  /* ---------------- 경조사비 ---------------- */
  function readGift() {
    return {
      event: $('eEvent').value,
      relation: $('eRelation').value,
      attend: attendVal(),
      venue: $('eVenue').value,
      role: check('eRole')
    };
  }

  function renderGift() {
    var raw = readGift();
    var g = L.calcGift(raw);
    var rel = L.RELATIONS[g.relation];

    $('eSum').innerHTML = '<span class="sb-big">' + L.won(g.rec) + '</span>';
    var sub = '<b>' + esc(g.eventName) + ' · ' + esc(g.relationName) + ' · ' + esc(g.attendName) + '</b><br>' +
      '대표 금액 <b>' + L.won(rel.base) + '</b> × 상황 ' + L.EVENTS[g.event].factor + '배 × 참석 ' + L.RULES.attend[g.attend].factor + '배' +
      (g.role ? ' × 역할 ' + L.RULES.roleFactor + '배' : '') + ' → <b>' + L.won(g.rec) + '</b>';
    if (g.floorAmt > 0) sub += '<br>식대 하한 <b>' + L.won(g.floorAmt) + '</b>(' + esc(g.venueName) + ' 1인 ' + L.won(g.meal / (g.persons || 1)) + ' × ' + g.persons + '인)' + (g.mealCovered ? ' 이상' : ' 미만');
    $('eSumSub').innerHTML = sub;

    var chips = $('eChips'); chips.innerHTML = '';
    chips.appendChild(el('span', 'chip', '<b>' + L.shortWon(g.low) + '</b> 아낄 때'));
    chips.appendChild(el('span', 'chip', '<b>' + L.shortWon(g.rec) + '</b> 추천'));
    chips.appendChild(el('span', 'chip', '<b>' + L.shortWon(g.high) + '</b> 넉넉히'));
    chips.appendChild(el('span', 'chip', '<b>' + esc(g.envelope) + '</b> 봉투 표기'));

    var kv = $('eDetail'); kv.innerHTML = '';
    kvRow(kv, '상황', esc(g.eventName) + ' <span class="sub">(' + esc(g.eventSub) + ')</span>');
    kvRow(kv, '관계', esc(g.relationName) + ' <span class="sub">' + esc(g.group) + '</span>');
    kvRow(kv, '참석', esc(g.attendName) + (g.persons ? ' · 식대 ' + g.persons + '인분' : ''));
    kvRow(kv, '대표 금액 (1인 참석 기준)', L.won(rel.base) + ' <span class="sub">일반 범위 ' + L.won(rel.min) + ' ~ ' + L.won(rel.max) + '</span>');
    if (g.role) kvRow(kv, '역할 보정 (축가·사회·집례)', '× ' + L.RULES.roleFactor);
    kvRow(kv, '식대 하한', g.floorAmt ? L.won(g.floorAmt) : '—');
    kvRow(kv, '추천 범위', '<b>' + L.won(g.low) + ' ~ ' + L.won(g.high) + '</b>', 'em');
    kvRow(kv, '추천 금액', L.won(g.rec), 'total');

    var env = $('eEnvelope'); env.innerHTML = '';
    kvRow(env, '상황', esc(g.eventName) + ' · ' + esc(g.eventSub));
    kvRow(env, '앞면 글자', '<span style="font-size:1.35em;font-weight:800;letter-spacing:.08em">' + esc(g.envelope) + '</span>', 'em');
    kvRow(env, '보내는 사람', '봉투 뒷면 왼쪽 아래에 세로로');
    kvRow(env, g.event === 'funeral' ? '주의' : '봉투', g.event === 'funeral' ? '<b>祝 자·축하 문구 금지</b>, 흰 봉투·검정 펜' : '흰 봉투, 신권으로 구김 없이');
    kvRow(env, '금액', L.won(g.rec) + ' (4가 들어간 금액은 피함)');

    saveForm();
  }

  function demoGift() {
    $('eEvent').value = 'wedding'; $('eRelation').value = 'bestFriend';
    setAttend('solo'); $('eVenue').value = 'standard'; $('eRole').checked = false;
    render();
    toast('예시: 결혼 · 절친 · 본인만 참석');
  }
  function resetGift() {
    $('eEvent').value = 'wedding'; $('eRelation').value = 'friend';
    setAttend('solo'); $('eVenue').value = 'standard'; $('eRole').checked = false;
    render();
  }
  function copyGift() {
    var g = L.calcGift(readGift());
    copyText('[경조사비 기준] ' + g.eventName + ' · ' + g.relationName + ' · ' + g.attendName +
      ' → 추천 ' + L.won(g.rec) + ' (범위 ' + L.won(g.low) + '~' + L.won(g.high) + ') · 봉투 ' + g.envelope);
  }

  /* ---------------- 연간 예산 ---------------- */
  function readBudget() {
    return { items: {
      wedding: { count: money('bWeddingCount'), amount: money('bWeddingAmount') },
      funeral: { count: money('bFuneralCount'), amount: money('bFuneralAmount') },
      dol: { count: money('bDolCount'), amount: money('bDolAmount') },
      hwangap: { count: money('bHwangapCount'), amount: money('bHwangapAmount') },
      open: { count: money('bOpenCount'), amount: money('bOpenAmount') },
      family: { count: money('bFamilyCount'), amount: money('bFamilyAmount') },
      promote: { count: money('bPromoteCount'), amount: money('bPromoteAmount') }
    } };
  }

  function renderBudget() {
    var b = L.calcBudget(readBudget());
    var allowance = money('bAllowanceAnnual');
    var total = b.total + allowance;
    var monthly = total > 0 ? Math.ceil((total / 12) / 1000) * 1000 : 0;

    $('bSum').innerHTML = '<span class="sb-big">' + L.won(total) + '</span>';
    $('bSumSub').innerHTML = '경조사 <b>' + L.won(b.total) + '</b>' + (allowance ? ' + 명절·생신 용돈 <b>' + L.won(allowance) + '</b>' : '') +
      ' = 연 <b>' + L.won(total) + '</b> · 한 달에 <b>' + L.won(monthly) + '</b>씩 모으면 됩니다.';

    var chips = $('bChips'); chips.innerHTML = '';
    chips.appendChild(el('span', 'chip', '<b>' + L.won(monthly) + '</b> 월 적립액'));
    chips.appendChild(el('span', 'chip', '<b>' + b.countSum + '회</b> 경조사 횟수'));
    if (b.top) chips.appendChild(el('span', 'chip', '<b>' + esc(b.top.name) + '</b> 가장 큰 비중 ' + b.topShare + '%'));

    var kv = $('bDetail'); kv.innerHTML = '';
    b.rows.forEach(function (r) {
      if (r.count === 0 && r.amount === 0) return;
      kvRow(kv, esc(r.name) + ' <span class="sub">' + r.count + '회 × ' + L.won(r.amount) + '</span>', L.won(r.sum));
    });
    if (allowance) kvRow(kv, '명절·생신 용돈 <span class="sub">연 총액</span>', L.won(allowance));
    kvRow(kv, '연간 합계', L.won(total), 'total');
    kvRow(kv, '월 적립액 (1,000원 올림)', L.won(monthly), 'em');

    var bars = $('bBars'); bars.innerHTML = '';
    var max = 0;
    b.rows.forEach(function (r) { if (r.sum > max) max = r.sum; });
    if (allowance > max) max = allowance;
    var list = b.rows.filter(function (r) { return r.sum > 0; }).map(function (r) { return { name: r.name, sum: r.sum }; });
    if (allowance > 0) list.push({ name: '명절·생신 용돈', sum: allowance });
    if (!list.length) { bars.appendChild(el('p', 'hint', '횟수나 금액을 넣으면 항목별 비중이 보입니다.')); }
    list.forEach(function (it) {
      var pct = total > 0 ? Math.round(it.sum / total * 100) : 0;
      var w = max > 0 ? Math.max(4, Math.round(it.sum / max * 100)) : 0;
      var row = el('div', 'scorebar');
      row.innerHTML = '<div class="scorebar__top"><span class="scorebar__label">' + esc(it.name) + '</span><span class="scorebar__val">' + L.won(it.sum) + ' · ' + pct + '%</span></div>' +
        '<div class="scorebar__track"><div class="scorebar__fill" style="width:' + w + '%"></div></div>';
      bars.appendChild(row);
    });

    saveForm();
  }

  function demoBudget() {
    $('bWeddingCount').value = '4'; $('bWeddingAmount').value = '100,000';
    $('bFuneralCount').value = '2'; $('bFuneralAmount').value = '50,000';
    $('bDolCount').value = '1'; $('bDolAmount').value = '50,000';
    $('bHwangapCount').value = '1'; $('bHwangapAmount').value = '100,000';
    $('bOpenCount').value = '2'; $('bOpenAmount').value = '50,000';
    $('bFamilyCount').value = '2'; $('bFamilyAmount').value = '50,000';
    $('bPromoteCount').value = '1'; $('bPromoteAmount').value = '50,000';
    $('bAllowanceAnnual').value = '600,000';
    render();
    toast('예시 예산으로 채웠습니다');
  }
  function resetBudget() {
    $('bWeddingCount').value = '0'; $('bWeddingAmount').value = '100,000';
    $('bFuneralCount').value = '0'; $('bFuneralAmount').value = '50,000';
    $('bDolCount').value = '0'; $('bDolAmount').value = '50,000';
    $('bHwangapCount').value = '0'; $('bHwangapAmount').value = '100,000';
    $('bOpenCount').value = '0'; $('bOpenAmount').value = '50,000';
    $('bFamilyCount').value = '0'; $('bFamilyAmount').value = '50,000';
    $('bPromoteCount').value = '0'; $('bPromoteAmount').value = '50,000';
    $('bAllowanceAnnual').value = '0';
    render();
  }
  function copyBudget() {
    var b = L.calcBudget(readBudget());
    var allowance = money('bAllowanceAnnual');
    var total = b.total + allowance;
    var monthly = total > 0 ? Math.ceil((total / 12) / 1000) * 1000 : 0;
    copyText('[연간 경조사 예산] 연 ' + L.won(total) + ' · 월 적립 ' + L.won(monthly) + ' (경조사 ' + L.won(b.total) + (allowance ? ' + 용돈 ' + L.won(allowance) : '') + ')');
  }

  /* ---------------- 탭·초기화 ---------------- */
  function switchTab(tab) {
    state.tab = (tab === 'budget') ? 'budget' : 'gift';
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
    renderGift();
    renderBudget();
  }

  document.addEventListener('DOMContentLoaded', function () {
    restoreForm();
    switchTab(state.tab);
    render();

    Array.prototype.forEach.call(document.querySelectorAll('form.tax-form'), function (f) {
      f.addEventListener('input', render);
      f.addEventListener('change', render);
    });
    Array.prototype.forEach.call(document.querySelectorAll('.tab[data-tab]'), function (b) {
      b.addEventListener('click', function () { switchTab(b.getAttribute('data-tab')); });
      b.addEventListener('keydown', function (ev) {
        if (ev.key === 'ArrowRight' || ev.key === 'ArrowLeft') {
          ev.preventDefault();
          switchTab(state.tab === 'gift' ? 'budget' : 'gift');
          var on = document.querySelector('.tab.is-on'); if (on) on.focus();
        }
      });
    });
    if ($('eDemo')) $('eDemo').addEventListener('click', demoGift);
    if ($('eReset')) $('eReset').addEventListener('click', resetGift);
    if ($('ePrint')) $('ePrint').addEventListener('click', function () { window.print(); });
    if ($('eCopy')) $('eCopy').addEventListener('click', copyGift);
    if ($('bDemo')) $('bDemo').addEventListener('click', demoBudget);
    if ($('bReset')) $('bReset').addEventListener('click', resetBudget);
    if ($('bPrint')) $('bPrint').addEventListener('click', function () { window.print(); });
    if ($('bCopy')) $('bCopy').addEventListener('click', copyBudget);

    Array.prototype.forEach.call(document.querySelectorAll('input.money'), function (inp) {
      inp.addEventListener('blur', function () {
        var v = Number(String(inp.value).replace(/[^0-9]/g, '')) || 0;
        inp.value = v.toLocaleString('ko-KR');
      });
    });
  });
})();
