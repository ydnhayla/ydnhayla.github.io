/* 2026–2027절기 어르신·가족 예방접종 확인소 — 화면 조작 (2026-12-26 기준)
   입력값은 서버로 보내지 않으며, 가족 명단·체크리스트 상태만 이 브라우저(localStorage)에 저장한다. */
(function () {
  'use strict';

  var L = window.VaccineLab;
  var K_CHECK = 'vaccineLab.checklist.v1';
  var K_FAMILY = 'vaccineLab.family.v1';
  var TODAY = '2026-12-26';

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

  function badge(item) {
    if (item.eligible) {
      return '<span class="res-tag green">' + esc(item.status || '접종 가능') + '</span>';
    }
    if (item.info) return '<span class="res-tag warn">지자체 확인</span>';
    return '<span class="res-tag warn">대상 아님</span>';
  }

  /* ================= 내 접종 대상 ================= */
  var lastResult = null;

  function readPerson() {
    return {
      birthYear: $('birthYear').value,
      pregnant: $('pregnant') ? $('pregnant').checked : false,
      immuno: $('immuno') ? $('immuno').checked : false,
      facility: $('facility') ? $('facility').checked : false,
      childTwoDose: $('childTwoDose') ? $('childTwoDose').checked : false
    };
  }

  function render() {
    var err = $('checkErr');
    var person = readPerson();
    var res = L.assess(person, TODAY);
    lastResult = res;

    if (!res.ok) {
      if (err) { err.hidden = false; err.textContent = res.message; }
      var tag0 = $('resTag');
      if (tag0) { tag0.textContent = '확인 필요'; tag0.classList.remove('green'); tag0.classList.add('warn'); }
      if ($('resTitle')) $('resTitle').textContent = res.message;
      if ($('resSub')) $('resSub').textContent = '';
      if ($('resChips')) $('resChips').innerHTML = '';
      if ($('resReason')) $('resReason').textContent = '';
      if ($('vaccBody')) $('vaccBody').innerHTML = '';
      if ($('resNext')) $('resNext').hidden = true;
      return;
    }
    if (err) { err.hidden = true; err.textContent = ''; }

    var tag = $('resTag');
    if (tag) {
      tag.textContent = res.eligibleCount ? '국가지원 ' + res.eligibleCount + '종' : '국가지원 없음';
      tag.classList.remove('green', 'warn');
      tag.classList.add(res.eligibleCount ? 'green' : 'warn');
    }
    $('resTitle').textContent = res.birthYear + '년생 · 2026년 ' + res.age + '세 — ' +
      (res.eligibleCount ? '무료 예방접종 ' + res.eligibleCount + '종 대상입니다' : '국가 무료 예방접종 대상이 아닙니다');
    $('resSub').textContent = res.senior65
      ? '2026년 기준 65세 이상(1961.12.31 이전 출생)입니다.'
      : (res.child ? '2012.1.1~2026.8.31 출생 어린이에 해당합니다.' : (res.pregnant ? '임신부 인플루엔자 무료접종 대상입니다.' : '65세 미만 성인입니다.'));

    var chips = [];
    if (res.senior65) chips.push('<span class="chip"><b>65세 이상</b> 1961.12.31 이전 출생</span>');
    if (res.child) chips.push('<span class="chip"><b>어린이</b> 6개월~14세</span>');
    if (res.pregnant) chips.push('<span class="chip"><b>임신부</b> 무료</span>');
    if (res.immuno) chips.push('<span class="chip"><b>면역저하자</b></span>');
    if (res.facility) chips.push('<span class="chip"><b>감염취약시설</b> 입원·입소</span>');
    chips.push('<span class="chip">국가지원 <b>' + res.eligibleCount + '종</b></span>');
    $('resChips').innerHTML = chips.join('');

    $('resReason').innerHTML = res.eligibleCount
      ? '<b>2026–2027절기 국가예방접종 무료 대상입니다.</b> 주소지와 관계없이 전국 위탁의료기관·보건소에서 접종할 수 있습니다. 방문 전 예방접종도우미에서 접종 가능 여부를 확인하세요.'
      : '<b>국가 무료 예방접종 대상이 아닙니다.</b> 유료 접종은 가능하며, 일부 지자체는 자체 지원사업을 운영하니 관할 보건소에 확인하세요.';

    var body = '';
    for (var i = 0; i < res.items.length; i++) {
      var x = res.items[i];
      var when = x.eligible ? ((x.start ? x.start.replace(/-/g, '.') + ' ~ ' + x.end.replace(/-/g, '.') : '연중') + ' · ' + x.doses) : '—';
      body += '<tr id="vacc-' + x.key + '" data-eligible="' + (x.eligible ? 'true' : 'false') + '">' +
        '<th scope="row">' + esc(x.name) + (x.group ? '<br><span class="sub">' + esc(x.group) + '</span>' : '') + '</th>' +
        '<td>' + esc(when) + '</td>' +
        '<td>' + esc(x.price) + '</td>' +
        '<td>' + badge(x) + '</td></tr>';
    }
    $('vaccBody').innerHTML = body;

    var detail = $('vaccNotes');
    if (detail) {
      var li = '';
      for (var j = 0; j < res.items.length; j++) {
        var y = res.items[j];
        li += '<li id="note-' + y.key + '"><b>' + esc(y.name) + '</b> — ' + esc(y.note) + '</li>';
      }
      detail.innerHTML = li;
    }

    var nx = $('resNext');
    if (nx) {
      if (res.senior65) {
        nx.hidden = false;
        nx.innerHTML = '<b>같은 날 동시 접종을 권고합니다.</b> 65세 이상은 인플루엔자와 코로나19 백신을 같은 기관 방문으로 함께 맞을 수 있습니다. 폐렴구균(PPSV23)은 65세 이후 접종력이 없다면 1회 무료로 받을 수 있습니다.';
      } else if (res.immuno || res.facility) {
        nx.hidden = false;
        nx.innerHTML = '<b>면역저하자·감염취약시설 입원·입소자는 코로나19 무료 대상입니다.</b> 진단서·소견서·입소 확인서 등 증빙서류를 지참하세요(의료진 판단 시 생략 가능).';
      } else {
        nx.hidden = true;
        nx.innerHTML = '';
      }
    }
  }

  function applyDemo() {
    $('birthYear').value = '1957';
    if ($('pregnant')) $('pregnant').checked = false;
    if ($('immuno')) $('immuno').checked = false;
    if ($('facility')) $('facility').checked = false;
    if ($('childTwoDose')) $('childTwoDose').checked = false;
    render();
  }

  function resetCheck() {
    $('birthYear').value = '1957';
    if ($('pregnant')) $('pregnant').checked = false;
    if ($('immuno')) $('immuno').checked = false;
    if ($('facility')) $('facility').checked = false;
    if ($('childTwoDose')) $('childTwoDose').checked = false;
    render();
    toast('입력값을 처음 상태로 되돌렸습니다');
  }

  function copyResult() {
    if (!lastResult || !lastResult.ok) { toast('먼저 올바른 정보를 입력해 주세요'); return; }
    var r = lastResult;
    var lines = [];
    lines.push('[2026–2027절기 예방접종 확인] ' + r.summary);
    for (var i = 0; i < r.items.length; i++) {
      var x = r.items[i];
      if (x.eligible) {
        lines.push('- ' + x.name + ': 무료 · ' + (x.start ? x.start + '~' + x.end : '연중') + ' · ' + x.doses + ' · ' + x.status);
      }
    }
    lines.push('대상포진: ' + (r.senior65 ? '지자체별 지원 — 보건소 확인' : '보건소 확인'));
    lines.push('※ 참고용 — 최종 확인: 예방접종도우미 nip.kdca.go.kr · 질병관리청 1339');
    copyText(lines.join('\n'), '결과를 복사했습니다');
  }

  /* ================= 가족 접종표 ================= */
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

  function famCells(m) {
    var res = L.assess({ birthYear: m.birthYear, immuno: m.immuno, facility: m.facility }, TODAY);
    if (!res.ok) return null;
    var map = {};
    for (var i = 0; i < res.items.length; i++) map[res.items[i].key] = res.items[i];
    function cell(k) {
      var x = map[k];
      if (!x) return '—';
      if (x.eligible) return '<span class="res-tag green">' + esc(x.status) + '</span>';
      if (x.info) return '<span class="res-tag warn">지자체 확인</span>';
      return '<span class="res-tag warn">대상 아님</span>';
    }
    return { res: res, cell: cell };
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
      var t = famCells(m);
      if (!t) continue;
      var name = (m.name || '가족') + (m.rel ? ' (' + m.rel + ')' : '');
      html += '<tr data-i="' + i + '">' +
        '<th scope="row">' + esc(name) + '</th>' +
        '<td>' + esc(t.res.age) + '세</td>' +
        '<td>' + t.cell('flu') + '</td>' +
        '<td>' + t.cell('covid') + '</td>' +
        '<td>' + t.cell('pneumo') + '</td>' +
        '<td>' + t.cell('shingles') + '</td>' +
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
    var rel = $('famRel').value.replace(/^\s+|\s+$/g, '');
    var immuno = $('famImmuno') ? $('famImmuno').checked : false;
    var res = L.assess({ birthYear: birth, immuno: immuno });
    if (!res.ok) {
      err.hidden = false;
      err.textContent = res.message;
      return;
    }
    err.hidden = true;
    family.push({ name: name || ('가족' + (family.length + 1)), rel: rel, birthYear: res.birthYear, immuno: immuno });
    saveFamily();
    $('famName').value = '';
    $('famRel').value = '';
    $('famBirth').value = '';
    if ($('famImmuno')) $('famImmuno').checked = false;
    renderFamily();
    toast((name || '가족') + '을(를) 추가했습니다');
  }

  function copyFamily() {
    if (!family.length) { toast('먼저 가족을 추가해 주세요'); return; }
    var lines = ['[2026–2027절기 가족 예방접종표]'];
    for (var i = 0; i < family.length; i++) {
      var m = family[i];
      var t = famCells(m);
      if (!t) continue;
      lines.push('- ' + (m.name || '가족') + (m.rel ? '(' + m.rel + ')' : '') + ': 2026년 ' + t.res.age + '세 · ' + t.res.summary);
    }
    lines.push('※ 참고용 — 최종 확인: 예방접종도우미 nip.kdca.go.kr · 1339');
    copyText(lines.join('\n'), '가족 접종표를 복사했습니다');
  }

  function downloadICS() {
    var names = family.map(function (m) { return m.name || '가족'; });
    var ics = L.buildICS(names);
    var blob = new Blob([ics], { type: 'text/calendar;charset=utf-8' });
    var url = URL.createObjectURL(blob);
    var a = document.createElement('a');
    a.href = url;
    a.download = '2026-2027-예방접종-가족일정.ics';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    setTimeout(function () { URL.revokeObjectURL(url); }, 2000);
    toast('2026–2027 예방접종 일정 .ics 파일을 만들었습니다');
  }

  function clearFamily() {
    if (!family.length) { toast('지울 가족이 없습니다'); return; }
    family = [];
    saveFamily();
    renderFamily();
    toast('가족 접종표를 비웠습니다');
  }

  /* ================= 접종 준비 체크리스트 ================= */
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
        ready.innerHTML = '<b>6개 항목을 모두 확인했습니다.</b> 신분증을 챙겨 접종기관으로 가세요.';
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
    var inputs = ['birthYear', 'pregnant', 'immuno', 'facility', 'childTwoDose'];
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
