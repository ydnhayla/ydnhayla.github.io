/* 2027 국가건강검진 대상 확인소 — 화면 조작 (2026-12-25 기준)
   입력값은 서버로 보내지 않으며, 가족 명단·체크리스트 상태만 이 브라우저(localStorage)에 저장한다. */
(function () {
  'use strict';

  var L = window.CheckupLab;
  var K_CHECK = 'checkupLab.checklist.v1';
  var K_FAMILY = 'checkupLab.family.v1';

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

  function genderLabel(g) { return g === 'F' ? '여성' : '남성'; }

  /* ================= 내 검진 대상 ================= */
  var lastResult = null;

  function readPerson() {
    return {
      birthYear: $('birthYear').value,
      gender: $('gender').value,
      insurance: $('insurance').value,
      packsPerDay: $('packsPerDay').value,
      smokeYears: $('smokeYears').value,
      liverRisk: $('liverRisk').checked
    };
  }

  function setTag(tag, ok) {
    if (!tag) return;
    tag.textContent = ok ? '2027년 대상' : '2027년 대상 아님';
    tag.classList.remove('green', 'warn');
    tag.classList.add(ok ? 'green' : 'warn');
  }

  function render() {
    var err = $('checkErr');
    var person = readPerson();
    var res = L.assess(person);
    lastResult = res;

    if (!res.ok) {
      if (err) { err.hidden = false; err.textContent = res.message; }
      var tag0 = $('resTag');
      if (tag0) { tag0.textContent = '확인 필요'; tag0.classList.remove('green'); tag0.classList.add('warn'); }
      if ($('resTitle')) $('resTitle').textContent = res.message;
      if ($('resSub')) $('resSub').textContent = '';
      if ($('resChips')) $('resChips').innerHTML = '';
      if ($('resReason')) $('resReason').textContent = '';
      if ($('itemsList')) $('itemsList').innerHTML = '';
      if ($('itemsEmpty')) $('itemsEmpty').hidden = true;
      if ($('cancerBody')) $('cancerBody').innerHTML = '';
      if ($('resNext')) $('resNext').hidden = true;
      return;
    }
    if (err) { err.hidden = true; err.textContent = ''; }

    var g = res.general;
    setTag($('resTag'), g.eligible);

    $('resTitle').textContent = res.birthYear + '년생 ' + genderLabel(res.gender) + ' · 2027년 ' + res.age + '세 — ' +
      (g.eligible ? '일반건강검진 대상입니다' : '일반건강검진 대상이 아닙니다');
    $('resSub').textContent = g.reason;

    var chips = [];
    chips.push('<span class="chip"><b>' + esc(res.insuranceLabel || '') + '</b></span>');
    chips.push('<span class="chip"><b>' + esc(g.cycle) + '</b></span>');
    chips.push('<span class="chip">암검진 <b>' + res.cancerTargets.length + '종</b></span>');
    chips.push('<span class="chip">추가 검사 <b>' + res.items.length + '항목</b></span>');
    if (res.packYears !== null) chips.push('<span class="chip">흡연력 <b>' + esc(res.packYears) + '갑년</b></span>');
    $('resChips').innerHTML = chips.join('');

    $('resReason').innerHTML = g.eligible
      ? '<b>2027년 일반건강검진 대상입니다.</b> 검진 기간은 2027년 1월 1일~12월 31일이며, 공단 검진대상 조회에서 항목과 검진기관을 확인하세요.'
      : '<b>2027년은 일반건강검진 대상이 아닙니다.</b> 다음 차례는 ' + g.nextYear + '년입니다. 그래도 아래 암검진은 별도 기준(나이·성별)으로 해당될 수 있으니 확인하세요.';

    /* 추가 검사 */
    var ul = $('itemsList');
    if (res.items.length) {
      var li = '';
      for (var i = 0; i < res.items.length; i++) {
        li += '<li><b>' + esc(res.items[i].name) + '</b> — ' + esc(res.items[i].note) + '</li>';
      }
      ul.innerHTML = li;
      $('itemsEmpty').hidden = true;
    } else {
      ul.innerHTML = '';
      $('itemsEmpty').hidden = false;
    }
    var ih = $('itemsHint');
    if (ih) ih.textContent = g.eligible
      ? '2027년 일반건강검진에 더해지는 항목입니다. 실제 항목은 공단 검진대상 조회에서 확인하세요.'
      : '나이·성별 기준으로 해당되는 항목입니다. 일반검진 대상이 되는 해에 함께 받습니다.';

    /* 암검진 표 */
    var body = '';
    for (var c = 0; c < res.cancers.length; c++) {
      var x = res.cancers[c];
      var badge = x.eligible
        ? '<span class="res-tag green">대상</span>'
        : '<span class="res-tag warn">' + esc(x.status) + '</span>';
      body += '<tr id="cancer-' + x.key + '" data-eligible="' + (x.eligible ? 'true' : 'false') + '">' +
        '<th scope="row">' + esc(x.name) + '</th>' +
        '<td>' + esc(x.period) + '</td>' +
        '<td>' + esc(x.method) + '</td>' +
        '<td>' + badge + '</td></tr>';
    }
    $('cancerBody').innerHTML = body;

    var nx = $('resNext');
    if (!g.eligible) {
      nx.hidden = false;
      nx.innerHTML = '<b>다음 차례는 ' + g.nextYear + '년입니다.</b> 2026년(또는 지난해) 검진을 받지 못했다면 공단에 신청해 올해 검진대상으로 추가 등록할 수 있습니다(1577-1000).';
    } else {
      nx.hidden = true;
      nx.innerHTML = '';
    }
  }

  function applyDemo() {
    $('birthYear').value = '1987';
    $('gender').value = 'F';
    $('insurance').value = 'dependent';
    $('packsPerDay').value = '';
    $('smokeYears').value = '';
    $('liverRisk').checked = false;
    render();
  }

  function resetCheck() {
    $('birthYear').value = '1987';
    $('gender').value = 'F';
    $('insurance').value = 'dependent';
    $('packsPerDay').value = '';
    $('smokeYears').value = '';
    $('liverRisk').checked = false;
    render();
    toast('입력값을 처음 상태로 되돌렸습니다');
  }

  function copyResult() {
    if (!lastResult || !lastResult.ok) { toast('먼저 올바른 정보를 입력해 주세요'); return; }
    var r = lastResult;
    var lines = [];
    lines.push('[2027 국가건강검진 대상 확인] ' + r.summary);
    lines.push('가입 유형: ' + r.insuranceLabel);
    lines.push('일반검진: ' + (r.general.eligible ? '대상 (' + r.general.cycle + ')' : '대상 아님 — 다음 차례 ' + r.general.nextYear + '년'));
    lines.push('추가 검사: ' + (r.items.length ? r.items.map(function (x) { return x.name; }).join(', ') : '없음'));
    lines.push('암검진: ' + (r.cancerTargets.length ? r.cancerTargets.join(', ') : '해당 없음'));
    if (r.packYears !== null) lines.push('흡연력: ' + r.packYears + '갑년');
    lines.push('※ 참고용 — 최종 확인: 국민건강보험공단 검진대상 조회 · 1577-1000');
    copyText(lines.join('\n'), '결과를 복사했습니다');
  }

  /* ================= 가족 검진표 ================= */
  var family = [];

  function loadFamily() {
    try {
      var saved = JSON.parse(localStorage.getItem(K_FAMILY) || '[]');
      if (Array.isArray(saved)) family = saved.filter(function (m) { return m && typeof m === 'object'; });
    } catch (e) { family = []; }
  }
  function saveFamily() {
    try { localStorage.setItem(K_FAMILY, JSON.stringify(family)); } catch (e) {}
  }

  function famMemberText(m) {
    var res = L.assess({ birthYear: m.birthYear, gender: m.gender, insurance: m.insurance });
    if (!res.ok) return null;
    var g = res.general;
    var general = g.eligible ? '대상 (' + g.cycle + ')' : '대상 아님 → ' + g.nextYear + '년';
    var cancers = res.cancerTargets.length ? res.cancerTargets.join(', ') : '—';
    var items = res.items.length ? res.items.map(function (x) { return x.name; }).join(', ') : '—';
    return { res: res, general: general, cancers: cancers, items: items };
  }

  function renderFamily() {
    var tb = $('famBody');
    var table = $('famTable');
    var empty = $('famEmpty');
    if (!tb) return;
    if (!family.length) {
      table.hidden = true;
      empty.hidden = false;
      tb.innerHTML = '';
      return;
    }
    table.hidden = false;
    empty.hidden = true;
    var html = '';
    for (var i = 0; i < family.length; i++) {
      var m = family[i];
      var t = famMemberText(m);
      if (!t) continue;
      var name = (m.name || '가족') + (m.rel ? ' (' + m.rel + ')' : '');
      html += '<tr data-i="' + i + '">' +
        '<th scope="row">' + esc(name) + '</th>' +
        '<td>' + esc(t.res.age) + '세' + (t.res.gender === 'F' ? ' · 여' : ' · 남') + '</td>' +
        '<td>' + (t.res.general.eligible ? '<span class="res-tag green">대상</span>' : '<span class="res-tag warn">' + esc(t.general) + '</span>') + '</td>' +
        '<td>' + esc(t.cancers) + '</td>' +
        '<td>' + esc(t.items) + '</td>' +
        '<td><button type="button" class="btn btn-ghost btn-sm fam-del" data-i="' + i + '" aria-label="' + esc(m.name || '가족') + ' 삭제">삭제</button></td>' +
        '</tr>';
    }
    tb.innerHTML = html;
    var dels = tb.querySelectorAll('.fam-del');
    for (var d = 0; d < dels.length; d++) {
      (function (btn) {
        btn.addEventListener('click', function () {
          var idx = parseInt(btn.getAttribute('data-i'), 10);
          if (!isNaN(idx)) { family.splice(idx, 1); saveFamily(); renderFamily(); toast('삭제했습니다'); }
        });
      })(dels[d]);
    }
  }

  function addFamily() {
    var err = $('famErr');
    var name = $('famName').value.replace(/^\s+|\s+$/g, '');
    var birth = $('famBirth').value;
    var gender = $('famGender').value;
    var insurance = $('famInsurance').value;
    var rel = $('famRel').value.replace(/^\s+|\s+$/g, '');
    var res = L.assess({ birthYear: birth, gender: gender, insurance: insurance });
    if (!res.ok) {
      err.hidden = false;
      err.textContent = res.message;
      return;
    }
    err.hidden = true;
    family.push({ name: name || ('가족' + (family.length + 1)), rel: rel, birthYear: res.birthYear, gender: gender, insurance: insurance });
    saveFamily();
    $('famName').value = '';
    $('famRel').value = '';
    $('famBirth').value = '';
    renderFamily();
    toast((name || '가족') + '을(를) 추가했습니다');
  }

  function copyFamily() {
    if (!family.length) { toast('먼저 가족을 추가해 주세요'); return; }
    var lines = ['[2027 국가건강검진 가족 검진표]'];
    for (var i = 0; i < family.length; i++) {
      var m = family[i];
      var t = famMemberText(m);
      if (!t) continue;
      lines.push('- ' + (m.name || '가족') + (m.rel ? '(' + m.rel + ')' : '') + ': 2027년 ' + t.res.age + '세 · 일반 ' + (t.res.general.eligible ? '대상' : '대상 아님(다음 ' + t.res.general.nextYear + '년)') + ' · 암검진 ' + t.cancers + ' · 추가 ' + t.items);
    }
    lines.push('※ 참고용 — 최종 확인: 국민건강보험공단 검진대상 조회(1577-1000)');
    copyText(lines.join('\n'), '가족 검진표를 복사했습니다');
  }

  function downloadICS() {
    var names = family.map(function (m) { return m.name || '가족'; });
    var ics = L.buildICS(names, 2027);
    var blob = new Blob([ics], { type: 'text/calendar;charset=utf-8' });
    var url = URL.createObjectURL(blob);
    var a = document.createElement('a');
    a.href = url;
    a.download = '2027-건강검진-가족일정.ics';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    setTimeout(function () { URL.revokeObjectURL(url); }, 2000);
    toast('2027 검진 일정 .ics 파일을 만들었습니다');
  }

  function clearFamily() {
    if (!family.length) { toast('지울 가족이 없습니다'); return; }
    family = [];
    saveFamily();
    renderFamily();
    toast('가족 검진표를 비웠습니다');
  }

  /* ================= 검진 준비 체크리스트 ================= */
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
        ready.innerHTML = '<b>6개 항목을 모두 확인했습니다.</b> 검진 당일 신분증과 문진표를 잊지 마세요.';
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
    var inputs = ['birthYear', 'gender', 'insurance', 'packsPerDay', 'smokeYears', 'liverRisk'];
    for (var i = 0; i < inputs.length; i++) {
      var el = $(inputs[i]);
      if (el) { el.addEventListener('input', render); el.addEventListener('change', render); }
    }
    var form = $('checkForm');
    if (form) form.addEventListener('submit', function (e) { e.preventDefault(); render(); });
    var demo = $('demoBtn'); if (demo) demo.addEventListener('click', applyDemo);
    var rst = $('resetBtn'); if (rst) rst.addEventListener('click', resetCheck);
    var cp = $('resCopy'); if (cp) cp.addEventListener('click', copyResult);

    var add = $('famAdd'); if (add) add.addEventListener('click', addFamily);
    var fc = $('famCopy'); if (fc) fc.addEventListener('click', copyFamily);
    var fi = $('famIcs'); if (fi) fi.addEventListener('click', downloadICS);
    var fcl = $('famClear'); if (fcl) fcl.addEventListener('click', clearFamily);
    var fb = $('famBirth');
    if (fb) fb.addEventListener('keydown', function (e) { if (e.key === 'Enter') { e.preventDefault(); addFamily(); } });

    for (var k = 0; k < L.CHECK_KEYS.length; k++) {
      var cb = $('cl-' + L.CHECK_KEYS[k]);
      if (cb) cb.addEventListener('change', function () { renderChecklist(true); });
    }
    var clr = $('clReset'); if (clr) clr.addEventListener('click', resetChecklist);

    loadFamily();
    renderFamily();
    restoreFlags();
    renderChecklist(false);
    render();
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
