/* 증여·상속세 미리 계산소 — 화면 조작 (2026년 12월 기준) */
(function () {
  'use strict';
  var L = window.GiftInherit;
  var KEY = 'giftInheritTaxLab.v1';

  var DEFAULTS = {
    tab: 'gift',
    gRelation: 'parent_adult', gAmount: '100,000,000', gDate: '2026-12-23', gPrev: '0', gUsed: '0',
    gMarriage: false, gSkip: false, gFiled: true,
    iEstate: '1,500,000,000', iDebt: '0', iPrior: '0', iFin: '0', iHouse: '0',
    iSpouse: true, iSpouseActual: '500,000,000', iChildren: 2, iMinorYears: 0, iElderly: 0, iDisabledYears: 0,
    iSole: false, iDate: '2026-12-23', iFiled: true
  };

  function $(id) { return document.getElementById(id); }
  function esc(s) { return String(s).replace(/[&<>"']/g, function (c) { return ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]; }); }
  function el(tag, cls, html) { var e = document.createElement(tag); if (cls) e.className = cls; if (html !== undefined) e.innerHTML = html; return e; }
  function money(id) { var e = $(id); return e ? L.num(e.value, 0) : 0; }
  function check(id) { var e = $(id); return !!(e && e.checked); }

  function readGift() {
    return {
      relation: $('gRelation').value,
      amount: money('gAmount'),
      date: $('gDate').value,
      prev: money('gPrev'),
      usedDeduction: money('gUsed'),
      marriageBirth: check('gMarriage'),
      generationSkip: check('gSkip'),
      filedOnTime: check('gFiled')
    };
  }
  function readInherit() {
    return {
      estate: money('iEstate'), debt: money('iDebt'), priorGift: money('iPrior'),
      financialNet: money('iFin'), giftHouse: money('iHouse'),
      spouse: check('iSpouse'), spouseActual: money('iSpouseActual'),
      children: L.num($('iChildren').value, 0), minorYears: L.num($('iMinorYears').value, 0),
      elderly: L.num($('iElderly').value, 0), disabledYears: L.num($('iDisabledYears').value, 0),
      soleSpouse: check('iSole'), date: $('iDate').value, filedOnTime: check('iFiled')
    };
  }

  function saveForm() {
    try {
      var s = { tab: state.tab };
      Object.keys(DEFAULTS).forEach(function (k) {
        if (k === 'tab') return;
        var e = $(k); if (!e) return;
        s[k] = (e.type === 'checkbox') ? e.checked : e.value;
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
        if (e.type === 'checkbox') e.checked = !!s[k]; else e.value = s[k];
      });
      state.tab = (s.tab === 'inherit') ? 'inherit' : 'gift';
    } catch (e) {}
  }

  var state = { tab: 'gift' };

  function kvRow(parent, dt, dd, cls) {
    parent.appendChild(el('div', 'kv-row' + (cls ? ' ' + cls : ''), '<dt>' + dt + '</dt><dd' + (cls === 'em' ? ' class="em"' : '') + '>' + dd + '</dd>'));
  }

  function renderGift() {
    var raw = readGift();
    var g = L.calcGift(raw);

    $('gSum').innerHTML = '<span class="sb-big">' + L.won(g.payable) + '</span>';
    var sub = '';
    if (g.payable === 0) {
      if (g.gross === 0) sub = '증여재산가액을 입력하면 예상 증여세를 계산합니다.';
      else if (g.belowMin) sub = '과세표준 <b>' + L.won(g.taxBase) + '</b> — 50만 원 미만이라 <b>증여세가 부과되지 않습니다</b>.';
      else sub = '증여재산공제 <b>' + L.won(g.deduction) + '</b>로 과세표준이 0원 — <b>낼 증여세가 없습니다</b>. 다만 공제 한도를 쓴 이력은 10년간 남으니 신고 요건을 확인하세요.';
    } else {
      sub = '과세가액 <b>' + L.won(g.gross) + '</b> − 공제 <b>' + L.won(g.deduction) + '</b> = 과세표준 <b>' + L.won(g.taxBase) + '</b>' +
        '<br>산출세액 <b>' + L.won(g.tax) + '</b>' + (g.surcharge ? ' + 세대생략 할증 <b>' + L.won(g.surcharge) + '</b>' : '') +
        (g.credit ? ' − 신고세액공제 <b>' + L.won(g.credit) + '</b>' : '') + ' = 납부 <b>' + L.won(g.payable) + '</b>';
    }
    $('gSumSub').innerHTML = sub;

    var chips = $('gChips'); chips.innerHTML = '';
    chips.appendChild(el('span', 'chip', '<b>' + esc(g.relation.short) + '</b> 공제 한도 ' + L.shortWon(g.basicLimit)));
    chips.appendChild(el('span', 'chip', '<b>' + (g.rate ? Math.round(g.rate * 100) + '%' : '—') + '</b> 적용 세율'));
    chips.appendChild(el('span', 'chip', '<b>' + L.shortWon(g.taxBase) + '</b> 과세표준'));
    chips.appendChild(el('span', 'chip', '<b>' + (g.due ? L.dueText(g.due) : '—') + '</b> 신고기한'));
    if (g.marriage) chips.appendChild(el('span', 'chip', '<b>1억</b> 혼인·출생 공제'));

    var kv = $('gDetail'); kv.innerHTML = '';
    kvRow(kv, '증여재산가액', L.won(g.amount));
    if (g.added) kvRow(kv, '10년 이내 같은 증여자 증여 합산', '+ ' + L.won(g.added), 'minor');
    kvRow(kv, '증여세 과세가액', L.won(g.gross));
    kvRow(kv, g.relation.short + ' 증여재산공제 (10년 한도)', '− ' + L.won(g.basicLimit), 'minor');
    if (g.used) kvRow(kv, '이미 사용한 공제액', '− ' + L.won(g.used), 'minor');
    if (g.marriage) kvRow(kv, '혼인·출생 공제 (별도 1억)', '− ' + L.won(g.marriage), 'minor');
    kvRow(kv, '적용 공제 계', '− ' + L.won(g.deduction), 'minus');
    kvRow(kv, '과세표준', L.won(g.taxBase), 'em');
    kvRow(kv, '세율 구간', g.band);
    kvRow(kv, '산출세액', L.won(g.tax));
    if (g.surcharge) kvRow(kv, '세대생략 할증 (' + Math.round(g.skipRate * 100) + '%)', '+ ' + L.won(g.surcharge));
    if (g.credit) kvRow(kv, '신고세액공제 (기한 내 3%)', '− ' + L.won(g.credit), 'minus');
    kvRow(kv, '예상 납부세액', L.won(g.payable), 'total');
    kvRow(kv, '증여세 신고기한', g.due ? L.dueText(g.due) + ' (증여일 속 달 말일부터 3개월)' : '증여일을 입력하세요', 'total');

    saveForm();
  }

  function renderInherit() {
    var raw = readInherit();
    var h = L.calcInherit(raw);

    $('iSum').innerHTML = '<span class="sb-big">' + L.won(h.payable) + '</span>';
    var sub = '';
    if (h.gross === 0) sub = '상속재산가액을 입력하면 예상 상속세를 계산합니다.';
    else if (h.taxBase === 0) sub = '과세가액 <b>' + L.won(h.gross) + '</b> 이 공제 합계 <b>' + L.won(h.totalDed) + '</b> 이하 — <b>낼 상속세가 없습니다</b>.';
    else sub = '과세가액 <b>' + L.won(h.gross) + '</b> − 공제 <b>' + L.won(h.totalDed) + '</b> = 과세표준 <b>' + L.won(h.taxBase) + '</b>' +
      '<br>산출세액 <b>' + L.won(h.tax) + '</b>' + (h.credit ? ' − 신고세액공제 <b>' + L.won(h.credit) + '</b>' : '') + ' = 납부 <b>' + L.won(h.payable) + '</b>';
    $('iSumSub').innerHTML = sub;

    var chips = $('iChips'); chips.innerHTML = '';
    chips.appendChild(el('span', 'chip', '<b>' + esc(h.sole ? '기초+인적' : (h.baseDed === 500000000 ? '일괄 5억' : '기초+인적')) + '</b> 기본공제 ' + L.shortWon(h.baseDed)));
    if (h.spouse) chips.appendChild(el('span', 'chip', '<b>' + L.shortWon(h.spouseDed) + '</b> 배우자 공제'));
    chips.appendChild(el('span', 'chip', '<b>' + L.shortWon(h.finDed) + '</b> 금융재산 공제'));
    chips.appendChild(el('span', 'chip', '<b>' + (h.rate ? Math.round(h.rate * 100) + '%' : '—') + '</b> 적용 세율'));
    chips.appendChild(el('span', 'chip', '<b>' + (h.due ? L.dueText(h.due) : '—') + '</b> 신고기한'));

    var kv = $('iDetail'); kv.innerHTML = '';
    kvRow(kv, '상속재산가액', L.won(h.estate));
    if (h.prior) kvRow(kv, '10년 이내 상속인 사전증여', '+ ' + L.won(h.prior), 'minor');
    if (h.debt) kvRow(kv, '채무·공과금·장례비', '− ' + L.won(h.debt), 'minor');
    kvRow(kv, '상속세 과세가액', L.won(h.gross));
    kvRow(kv, '기본공제 — ' + h.baseMode, '− ' + L.won(h.baseDed), 'minor');
    if (h.personal) kvRow(kv, ' ㄴ 인적공제 (자녀 ' + h.children + '명' + (h.minorYears ? '·미성년 ' + h.minorYears + '년' : '') + (h.elderly ? '·65세 이상 ' + h.elderly + '명' : '') + (h.disabledYears ? '·장애인 ' + h.disabledYears + '년' : '') + ')', L.won(h.personal), 'minor');
    if (h.spouse) {
      kvRow(kv, '배우자 상속공제 — ' + h.spouseMode, '− ' + L.won(h.spouseDed), 'minor');
      kvRow(kv, ' ㄴ 법정상속분 ' + (Math.round(h.spouseShare * 1000) / 10) + '% · 한도 ' + L.won(h.spouseLimit), '', 'minor');
    }
    if (h.finDed) kvRow(kv, '금융재산 상속공제 (순금융재산 ' + L.won(h.fin) + ')', '− ' + L.won(h.finDed), 'minor');
    if (h.houseDed) kvRow(kv, '동거주택 상속공제 (주택 ' + L.won(h.houseVal) + ' × 80%, 한도 6억)', '− ' + L.won(h.houseDed), 'minor');
    kvRow(kv, '공제 합계', '− ' + L.won(h.totalDed), 'minus');
    kvRow(kv, '과세표준', L.won(h.taxBase), 'em');
    kvRow(kv, '세율 구간', h.band);
    kvRow(kv, '산출세액', L.won(h.tax));
    if (h.credit) kvRow(kv, '신고세액공제 (기한 내 3%)', '− ' + L.won(h.credit), 'minus');
    kvRow(kv, '예상 납부세액', L.won(h.payable), 'total');
    kvRow(kv, '상속세 신고기한', h.due ? L.dueText(h.due) + ' (상속개시일 속 달 말일부터 6개월)' : '상속개시일을 입력하세요', 'total');

    // 공제 구성 막대
    var bars = $('iBars'); bars.innerHTML = '';
    var items = [
      { label: '기본공제 (' + (h.sole ? '기초+인적' : (h.baseDed === 500000000 ? '일괄 5억' : '기초+인적')) + ')', v: h.baseDed },
      { label: '배우자 상속공제', v: h.spouseDed },
      { label: '금융재산 상속공제', v: h.finDed },
      { label: '동거주택 상속공제', v: h.houseDed },
      { label: '과세표준 (공제 후)', v: h.taxBase }
    ];
    var maxV = Math.max(h.baseDed, h.spouseDed, h.taxBase, 1);
    items.forEach(function (it) {
      var rowEl = el('div', 'scorebar');
      rowEl.innerHTML = '<div class="scorebar__top"><span class="scorebar__label">' + esc(it.label) + '</span>' +
        '<span class="scorebar__val"><b>' + L.shortWon(it.v) + '</b> · ' + L.won(it.v) + '</span></div>' +
        '<div class="scorebar__track"><span class="scorebar__fill" style="width:' + (it.v / maxV * 100).toFixed(1) + '%;' + (it.label.indexOf('과세표준') === 0 ? 'background:var(--red);' : '') + '"></span></div>';
      bars.appendChild(rowEl);
    });

    saveForm();
  }

  function render() {
    renderGift();
    renderInherit();
  }

  function switchTab(tab) {
    state.tab = (tab === 'inherit') ? 'inherit' : 'gift';
    Array.prototype.forEach.call(document.querySelectorAll('.tab[data-tab]'), function (b) {
      var on = b.getAttribute('data-tab') === state.tab;
      b.classList.toggle('is-on', on);
      b.setAttribute('aria-selected', on ? 'true' : 'false');
      b.setAttribute('tabindex', on ? '0' : '-1');
    });
    Array.prototype.forEach.call(document.querySelectorAll('.panel[data-panel]'), function (p) {
      var on = p.getAttribute('data-panel') === state.tab;
      p.hidden = !on;
    });
    saveForm();
  }

  function toast(msg) {
    var t = $('toast'); if (!t) return;
    t.textContent = msg; t.classList.add('show');
    clearTimeout(toast._tm); toast._tm = setTimeout(function () { t.classList.remove('show'); }, 2600);
  }

  function copyText(text) {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(function () { toast('결과를 복사했습니다'); }, function () { toast('복사에 실패했습니다'); });
    } else { toast('이 브라우저에서는 복사를 지원하지 않습니다'); }
  }

  function copyGift() {
    var g = L.calcGift(readGift());
    copyText('증여세 미리계산 (' + g.relation.label + ')\n' +
      '· 증여재산가액: ' + L.won(g.amount) + '\n' +
      '· 과세가액: ' + L.won(g.gross) + '\n' +
      '· 공제: ' + L.won(g.deduction) + '\n' +
      '· 과세표준: ' + L.won(g.taxBase) + ' (' + g.band + ')\n' +
      '· 산출세액: ' + L.won(g.tax) + (g.surcharge ? ' + 할증 ' + L.won(g.surcharge) : '') + (g.credit ? ' − 신고공제 ' + L.won(g.credit) : '') + '\n' +
      '· 예상 납부세액: ' + L.won(g.payable) + '\n' +
      '· 신고기한: ' + (g.due ? L.dueText(g.due) : '—') + ' · 2026년 12월 기준 참고용');
  }

  function copyInherit() {
    var h = L.calcInherit(readInherit());
    copyText('상속세 미리계산\n' +
      '· 과세가액: ' + L.won(h.gross) + '\n' +
      '· 공제합계: ' + L.won(h.totalDed) + ' (기본 ' + L.won(h.baseDed) + (h.spouse ? ' · 배우자 ' + L.won(h.spouseDed) : '') + ' · 금융 ' + L.won(h.finDed) + (h.houseDed ? ' · 동거주택 ' + L.won(h.houseDed) : '') + ')\n' +
      '· 과세표준: ' + L.won(h.taxBase) + ' (' + h.band + ')\n' +
      '· 산출세액: ' + L.won(h.tax) + (h.credit ? ' − 신고공제 ' + L.won(h.credit) : '') + '\n' +
      '· 예상 납부세액: ' + L.won(h.payable) + '\n' +
      '· 신고기한: ' + (h.due ? L.dueText(h.due) : '—') + ' · 2026년 12월 기준 참고용');
  }

  function setAll(map) {
    Object.keys(map).forEach(function (k) {
      var e = $(k); if (!e) return;
      if (e.type === 'checkbox') e.checked = !!map[k]; else e.value = map[k];
    });
  }

  function demoGift() {
    setAll({ gRelation: 'parent_adult', gAmount: '100,000,000', gDate: '2026-12-23', gPrev: '0', gUsed: '0', gMarriage: false, gSkip: false, gFiled: true });
    render(); toast('성년 자녀 1억 원 증여 예시로 채웠습니다');
  }
  function demoInherit() {
    setAll({ iEstate: '1,500,000,000', iDebt: '0', iPrior: '0', iFin: '0', iHouse: '0', iSpouse: true, iSpouseActual: '500,000,000', iChildren: 2, iMinorYears: 0, iElderly: 0, iDisabledYears: 0, iSole: false, iDate: '2026-12-23', iFiled: true });
    render(); toast('상속재산 15억 · 배우자 5억 · 자녀 2명 예시로 채웠습니다');
  }
  function resetGift() {
    setAll({ gRelation: 'parent_adult', gAmount: '', gDate: '2026-12-23', gPrev: '0', gUsed: '0', gMarriage: false, gSkip: false, gFiled: true });
    render(); toast('증여세 입력을 초기화했습니다');
  }
  function resetInherit() {
    setAll({ iEstate: '', iDebt: '0', iPrior: '0', iFin: '0', iHouse: '0', iSpouse: false, iSpouseActual: '', iChildren: 0, iMinorYears: 0, iElderly: 0, iDisabledYears: 0, iSole: false, iDate: '2026-12-23', iFiled: true });
    render(); toast('상속세 입력을 초기화했습니다');
  }

  document.addEventListener('DOMContentLoaded', function () {
    restoreForm();
    switchTab(state.tab);
    render();

    var forms = document.querySelectorAll('form.tax-form');
    Array.prototype.forEach.call(forms, function (f) {
      f.addEventListener('input', render);
      f.addEventListener('change', render);
    });
    Array.prototype.forEach.call(document.querySelectorAll('.tab[data-tab]'), function (b) {
      b.addEventListener('click', function () { switchTab(b.getAttribute('data-tab')); });
      b.addEventListener('keydown', function (ev) {
        if (ev.key === 'ArrowRight' || ev.key === 'ArrowLeft') {
          ev.preventDefault();
          switchTab(state.tab === 'gift' ? 'inherit' : 'gift');
          var on = document.querySelector('.tab.is-on'); if (on) on.focus();
        }
      });
    });
    if ($('gDemo')) $('gDemo').addEventListener('click', demoGift);
    if ($('gReset')) $('gReset').addEventListener('click', resetGift);
    if ($('gPrint')) $('gPrint').addEventListener('click', function () { window.print(); });
    if ($('gCopy')) $('gCopy').addEventListener('click', copyGift);
    if ($('iDemo')) $('iDemo').addEventListener('click', demoInherit);
    if ($('iReset')) $('iReset').addEventListener('click', resetInherit);
    if ($('iPrint')) $('iPrint').addEventListener('click', function () { window.print(); });
    if ($('iCopy')) $('iCopy').addEventListener('click', copyInherit);

    // 배우자·단독상속 체크에 따라 입력 활성/비활성
    function syncSpouse() {
      var on = $('iSpouse') && $('iSpouse').checked;
      if ($('iSpouseActual')) $('iSpouseActual').disabled = !on;
      if ($('iSole')) $('iSole').disabled = !on;
      if (!on && $('iSole')) $('iSole').checked = false;
    }
    if ($('iSpouse')) { $('iSpouse').addEventListener('change', syncSpouse); syncSpouse(); }

    var moneyInputs = document.querySelectorAll('input.money');
    Array.prototype.forEach.call(moneyInputs, function (inp) {
      inp.addEventListener('blur', function () {
        var v = Number(String(inp.value).replace(/[^0-9]/g, '')) || 0;
        inp.value = v.toLocaleString('ko-KR');
      });
    });
  });
})();
