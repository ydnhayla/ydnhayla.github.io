/* 2027 달라지는 어르신 의료·연금·가족 혜택 확인소 — 화면 조작 (2026-12-26 기준)
   입력값은 서버로 보내지 않으며, 준비 체크 상태만 이 브라우저(localStorage)에 저장한다. */
(function () {
  'use strict';

  var L = window.PolicyLab;
  var K_CHECK = 'policyLab.checklist.v1';
  var TODAY = '2026-12-26';

  var GROUP = [
    { status: 'jan', title: '2027년 1월부터 바로 바뀝니다 (확정)', hint: '법령·고시·의결이 끝나 2027년 1월 1일(또는 1월 21일)부터 시행됩니다.' },
    { status: 'notice', title: '2027년 1월 시행 목표 — 확정 고시 대기', hint: '건정심 의결·행정예고까지 끝났고 2027년 1월 1일 시행을 목표로 합니다. 최종 고시가 나오면 확인하세요.' },
    { status: 'apr', title: '2027년 4월 예정 — 국회·고시에 따라 변동 가능', hint: '법안이 국회 본회의를 통과하고 고시가 나와야 확정됩니다.' },
    { status: 'jul', title: '2027년 7월 예정 — 국회·고시에 따라 변동 가능', hint: '법안이 국회 본회의를 통과해야 시행됩니다. 2027년 1월 1일 이후 출생아부터 적용 예정입니다.' }
  ];

  function $(id) { return document.getElementById(id); }

  function toast(msg) {
    var t = $('toast');
    if (!t) return;
    t.textContent = msg;
    t.classList.add('is-on');
    clearTimeout(toast._t);
    toast._t = setTimeout(function () { t.classList.remove('is-on'); }, 1800);
  }

  function copyText(text, okMsg) {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(function () { toast(okMsg || '복사했습니다'); }, function () { fallbackCopy(text, okMsg); });
    } else fallbackCopy(text, okMsg);
  }

  function fallbackCopy(text, okMsg) {
    var ta = document.createElement('textarea');
    ta.value = text;
    ta.style.position = 'fixed';
    ta.style.left = '-9999px';
    document.body.appendChild(ta);
    ta.select();
    try { document.execCommand('copy'); toast(okMsg || '복사했습니다'); }
    catch (e) { toast('복사가 되지 않았습니다. 직접 복사해 주세요.'); }
    document.body.removeChild(ta);
  }

  function esc(s) {
    return String(s === null || s === undefined ? '' : s)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }

  /* ================= 내 조건 확인 ================= */
  var lastResult = null;

  function readInput() {
    return {
      birthYear: $('birthYear').value,
      edentulous: $('edentulous').checked,
      hadDenture: $('hadDenture').checked,
      dentureYear: $('dentureYear').value,
      surgery: $('surgery').value,
      visits: $('visits').value,
      exempt: $('exempt').checked,
      worker: $('worker').checked,
      income: $('income').value,
      militaryAfter2027: $('militaryAfter2027').checked,
      serviceMonths: $('serviceMonths').value,
      secondChild2027: $('secondChild2027').checked,
      basicPension: $('basicPension').checked,
      bpBand: $('bpBand').value,
      bpCouple: $('bpCouple').checked,
      childBirthDate: $('childBirthDate').value
    };
  }

  function itemHtml(x) {
    return '<article class="policy-item" data-key="' + esc(x.key) + '" data-status="' + esc(x.status) + '">' +
      '<p class="policy-name">' + esc(x.name) + ' <span class="res-tag ' + statusTone(x.status) + '">' + esc(x.statusLabel) + '</span></p>' +
      '<p class="policy-headline">' + esc(x.headline) + '</p>' +
      '<p class="policy-detail">' + esc(x.detail) + '</p>' +
      '<p class="policy-meta">시행: ' + esc(x.effective) + ' · 근거: ' + esc(x.source) + '</p>' +
      '</article>';
  }

  function statusTone(s) {
    if (s === 'jan') return 'green';
    return 'warn';
  }

  function render() {
    var err = $('checkErr');
    var res = L.assess(readInput());
    lastResult = res;

    if (!res.ok) {
      if (err) { err.hidden = false; err.textContent = res.message; }
      var tag0 = $('resTag');
      if (tag0) { tag0.textContent = '확인 필요'; tag0.classList.remove('green'); tag0.classList.add('warn'); }
      if ($('resTitle')) $('resTitle').textContent = res.message;
      if ($('resSub')) $('resSub').textContent = '';
      if ($('resChips')) $('resChips').innerHTML = '';
      if ($('resReason')) $('resReason').textContent = '';
      if ($('resGroups')) $('resGroups').innerHTML = '';
      if ($('resEmpty')) $('resEmpty').hidden = false;
      return;
    }
    if (err) { err.hidden = true; err.textContent = ''; }

    var tag = $('resTag');
    if (tag) {
      tag.textContent = res.total ? '해당 ' + res.total + '건' : '해당 없음';
      tag.classList.remove('green', 'warn');
      tag.classList.add(res.total ? 'green' : 'warn');
    }
    $('resTitle').textContent = res.birthYear + '년생 · 2027년 기준 ' + (res.senior ? '만 65세 이상' : '만 65세 미만') + ' — 해당 ' + res.total + '건';
    $('resSub').textContent = res.total
      ? '아래에서 초록색(1월 확정)과 주황색(예정·고시 대기)을 나눠 확인하세요.'
      : '왼쪽에서 해당 사항을 체크하면 2027년 변화를 골라 보여 드립니다.';

    var chips = [];
    chips.push('<span class="chip"><b>1월 확정</b> ' + res.counts.jan + '건</span>');
    chips.push('<span class="chip"><b>4월 예정</b> ' + res.counts.apr + '건</span>');
    chips.push('<span class="chip"><b>7월 예정</b> ' + res.counts.jul + '건</span>');
    chips.push('<span class="chip"><b>고시 대기</b> ' + res.counts.notice + '건</span>');
    $('resChips').innerHTML = chips.join('');

    $('resReason').innerHTML = res.total
      ? '<b>확정과 예정을 섞지 말고 확인하세요.</b> 1월 확정 항목은 그대로 시행되고, 예정·고시 대기 항목은 국회 표결(12월 29일 예정)과 고시 결과에 따라 바뀔 수 있습니다.'
      : '<b>아직 체크한 조건이 없습니다.</b> 출생연도만 넣어도 기본 정보는 맞춰집니다. 연금은 기준소득월액을 넣으면 계산되고, 외래진료 횟수·임플란트·기초연금·아동수당은 해당 상자에 체크하거나 값을 넣으면 결과가 나옵니다.';

    var html = '';
    for (var g = 0; g < GROUP.length; g++) {
      var grp = GROUP[g];
      var list = [];
      for (var i = 0; i < res.items.length; i++) if (res.items[i].status === grp.status) list.push(res.items[i]);
      if (!list.length) continue;
      html += '<section class="policy-group" data-status="' + grp.status + '" aria-label="' + esc(grp.title) + '">' +
        '<h3 class="pg-title"><span class="pg-count">' + list.length + '</span>' + esc(grp.title) + '</h3>' +
        '<p class="pg-hint">' + esc(grp.hint) + '</p>';
      for (var j = 0; j < list.length; j++) html += itemHtml(list[j]);
      html += '</section>';
    }
    $('resGroups').innerHTML = html;
    if ($('resEmpty')) $('resEmpty').hidden = res.total > 0;
  }

  function fillDemo() {
    $('birthYear').value = '1957';
    $('edentulous').checked = true;
    $('hadDenture').checked = false;
    $('dentureYear').value = '';
    $('surgery').value = 'appendectomy';
    $('visits').value = '320';
    $('exempt').checked = false;
    $('worker').checked = true;
    $('income').value = '3000000';
    $('militaryAfter2027').checked = true;
    $('serviceMonths').value = '18';
    $('secondChild2027').checked = true;
    $('basicPension').checked = true;
    $('bpBand').value = '1';
    $('bpCouple').checked = false;
    $('childBirthDate').value = '2027-02-01';
    render();
  }

  function resetForm() {
    $('birthYear').value = '1957';
    $('edentulous').checked = false;
    $('hadDenture').checked = false;
    $('dentureYear').value = '';
    $('surgery').value = '';
    $('visits').value = '';
    $('exempt').checked = false;
    $('worker').checked = true;
    $('income').value = '3000000';
    $('militaryAfter2027').checked = false;
    $('serviceMonths').value = '';
    $('secondChild2027').checked = false;
    $('basicPension').checked = false;
    $('bpBand').value = '1';
    $('bpCouple').checked = false;
    $('childBirthDate').value = '';
    render();
    toast('입력값을 처음 상태로 되돌렸습니다');
  }

  function copyResult() {
    if (!lastResult || !lastResult.ok) { toast('먼저 올바른 정보를 입력해 주세요'); return; }
    var r = lastResult;
    var lines = [];
    lines.push('[2027 달라지는 어르신 의료·연금·가족 혜택] ' + r.summary);
    for (var g = 0; g < GROUP.length; g++) {
      var grp = GROUP[g];
      var list = [];
      for (var i = 0; i < r.items.length; i++) if (r.items[i].status === grp.status) list.push(r.items[i]);
      if (!list.length) continue;
      lines.push('');
      lines.push('■ ' + grp.title);
      for (var j = 0; j < list.length; j++) {
        lines.push('- ' + list[j].name + ': ' + list[j].headline + ' / ' + list[j].detail);
      }
    }
    lines.push('');
    lines.push('※ 참고용 — 2026-12-26 확인. 최종 확인: 국민건강보험공단 1577-1000 · 국민연금공단 1355 · 보건복지상담센터 129');
    copyText(lines.join('\n'), '결과를 복사했습니다');
  }

  /* ================= 큰 글씨 모드 ================= */
  var bigMode = false;
  function toggleBig() {
    bigMode = !bigMode;
    document.body.classList.toggle('big-mode', bigMode);
    var b = $('bigBtn');
    if (b) {
      b.setAttribute('aria-pressed', bigMode ? 'true' : 'false');
      b.textContent = bigMode ? '기본 글씨로' : '큰 글씨 모드';
    }
    toast(bigMode ? '큰 글씨 모드를 켰습니다' : '기본 글씨로 돌아왔습니다');
  }

  /* ================= 준비 체크 ================= */
  function readFlags() {
    var flags = {};
    for (var i = 0; i < L.CHECK_KEYS.length; i++) {
      var k = L.CHECK_KEYS[i];
      var cb = $('cl-' + k);
      flags[k] = !!(cb && cb.checked);
    }
    return flags;
  }
  function saveFlags(flags) {
    try { localStorage.setItem(K_CHECK, JSON.stringify(flags)); } catch (e) {}
  }
  function restoreFlags() {
    try {
      var saved = JSON.parse(localStorage.getItem(K_CHECK) || 'null');
      if (!saved) return;
      for (var i = 0; i < L.CHECK_KEYS.length; i++) {
        var k = L.CHECK_KEYS[i];
        var cb = $('cl-' + k);
        if (cb) cb.checked = !!saved[k];
      }
    } catch (e) {}
  }
  function renderChecklist(save) {
    var flags = readFlags();
    var st = L.checklistStatus(flags);
    if (save) saveFlags(flags);
    var bar = $('clBar');
    if (bar) bar.style.width = Math.round((st.done / st.total) * 100) + '%';
    var count = $('clCount');
    if (count) count.textContent = st.done + ' / ' + st.total + ' 확인';
    var ready = $('clReady');
    if (ready) {
      if (st.ready) {
        ready.classList.add('is-on', 'good');
        ready.innerHTML = '<b>6개 항목을 모두 확인했습니다.</b> 12월 29일 본회의와 12월 31일 고시를 다시 확인하세요.';
      } else {
        ready.classList.remove('is-on', 'good');
        ready.innerHTML = '아직 <b>' + (st.total - st.done) + '개</b> 항목이 남았습니다.';
      }
    }
    var wrap = $('checklist');
    if (wrap) wrap.classList.toggle('is-ready', st.ready);
  }
  function resetChecklist() {
    for (var i = 0; i < L.CHECK_KEYS.length; i++) {
      var cb = $('cl-' + L.CHECK_KEYS[i]);
      if (cb) cb.checked = false;
    }
    renderChecklist(true);
    toast('준비 체크를 초기화했습니다');
  }

  /* ================= 초기화 ================= */
  function init() {
    var inputs = ['birthYear', 'edentulous', 'hadDenture', 'dentureYear', 'surgery', 'visits', 'exempt',
      'worker', 'income', 'militaryAfter2027', 'serviceMonths', 'secondChild2027', 'basicPension', 'bpBand', 'bpCouple', 'childBirthDate'];
    for (var i = 0; i < inputs.length; i++) {
      var el = $(inputs[i]);
      if (el) { el.addEventListener('input', render); el.addEventListener('change', render); }
    }
    var form = $('checkForm');
    if (form) form.addEventListener('submit', function (e) { e.preventDefault(); render(); });
    var demo = $('demoBtn'); if (demo) demo.addEventListener('click', fillDemo);
    var rst = $('resetBtn'); if (rst) rst.addEventListener('click', resetForm);
    var cp = $('resCopy'); if (cp) cp.addEventListener('click', copyResult);
    var big = $('bigBtn'); if (big) big.addEventListener('click', toggleBig);

    for (var k = 0; k < L.CHECK_KEYS.length; k++) {
      var cb = $('cl-' + L.CHECK_KEYS[k]);
      if (cb) cb.addEventListener('change', function () { renderChecklist(true); });
    }
    var clr = $('clReset'); if (clr) clr.addEventListener('click', resetChecklist);

    restoreFlags();
    renderChecklist(false);
    render();
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
