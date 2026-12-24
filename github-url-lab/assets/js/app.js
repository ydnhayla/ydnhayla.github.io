/* GitHub 공개 URL 치환기 + AI 투입 전 안전 체크 — 화면 조작 (2026-12-24 기준)
   입력값은 서버로 보내지 않고, 체크리스트 상태만 이 브라우저(localStorage)에 저장한다. */
(function () {
  'use strict';

  var L = window.GhUrlSwap;
  var KEY = 'ghUrlLab.checklist.v1';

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
    try {
      document.execCommand('copy');
      toast(okMsg || '복사했습니다');
    } catch (e) {
      toast('복사가 되지 않았습니다. 링크를 길게 눌러 직접 복사해 주세요.');
    }
    document.body.removeChild(ta);
  }

  /* ---------------- URL 변환 ---------------- */
  var CARDS = ['diagram', 'diagramMd', 'ingest'];
  var lastResult = null;

  function setCardState(card, key, url) {
    var out = $('out-' + key);
    var copy = $('copy-' + key);
    var open = $('open-' + key);
    if (!card || !out || !copy || !open) return;
    if (url) {
      card.classList.remove('is-empty');
      out.textContent = url;
      copy.disabled = false;
      open.setAttribute('href', url);
      open.removeAttribute('aria-disabled');
      open.classList.remove('is-disabled');
    } else {
      card.classList.add('is-empty');
      out.textContent = '주소를 붙여넣으면 여기에 링크가 나타납니다';
      copy.disabled = true;
      open.setAttribute('href', '#');
      open.setAttribute('aria-disabled', 'true');
      open.classList.add('is-disabled');
    }
  }

  function render() {
    var input = $('ghUrl');
    var errBox = $('swapError');
    var warnBox = $('swapWarn');
    var nameLine = $('parsedLine');
    var copyAll = $('copyAll');
    if (!input) return;

    var res = L.parseGitHubUrl(input.value);
    lastResult = res;

    if (res.ok) {
      if (errBox) { errBox.hidden = true; errBox.textContent = ''; }
      if (nameLine) {
        nameLine.hidden = false;
        var nm = $('parsedName');
        var gh = $('parsedGithub');
        if (nm) nm.textContent = res.fullName;
        if (gh) { gh.setAttribute('href', res.canonical); gh.textContent = res.canonical; }
      }
      if (warnBox) {
        if (res.warnings && res.warnings.length) {
          warnBox.hidden = false;
          warnBox.innerHTML = '<b>주소를 다듬었습니다.</b> ' + res.warnings.map(function (w) { return '<span>' + w.replace(/</g, '&lt;') + '</span>'; }).join(' ');
        } else {
          warnBox.hidden = true;
          warnBox.innerHTML = '';
        }
      }
      for (var i = 0; i < CARDS.length; i++) {
        var k = CARDS[i];
        var card = $('card-' + k);
        setCardState(card, k, res.links[k]);
      }
      if (copyAll) copyAll.disabled = false;
    } else {
      if (warnBox) { warnBox.hidden = true; warnBox.innerHTML = ''; }
      if (nameLine) nameLine.hidden = true;
      if (errBox) {
        if (res.code === 'empty') {
          errBox.hidden = true;
          errBox.textContent = '';
        } else {
          errBox.hidden = false;
          errBox.textContent = res.message;
        }
      }
      for (var j = 0; j < CARDS.length; j++) setCardState($('card-' + CARDS[j]), CARDS[j], '');
      if (copyAll) copyAll.disabled = true;
    }
  }

  function setExample(url) {
    var input = $('ghUrl');
    if (!input) return;
    input.value = url;
    render();
    input.focus();
  }

  /* ---------------- 안전 체크 4항목 ---------------- */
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
    try { localStorage.setItem(KEY, JSON.stringify(flags)); } catch (e) {}
  }

  function restoreFlags() {
    try {
      var saved = JSON.parse(localStorage.getItem(KEY) || 'null');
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
        ready.innerHTML = '<b>4항목 모두 확인했습니다.</b> 이제 새 창에서 변환 링크를 열어도 됩니다.';
      } else {
        ready.classList.remove('is-on', 'good');
        ready.innerHTML = '아직 <b>' + (st.total - st.done) + '개</b> 항목이 남았습니다. 모두 확인한 뒤 링크를 여세요.';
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
    toast('안전 체크를 초기화했습니다');
  }

  /* ---------------- 초기화 ---------------- */
  function init() {
    var input = $('ghUrl');
    if (input) {
      input.addEventListener('input', render);
      input.addEventListener('change', render);
    }

    var form = $('swapForm');
    if (form) form.addEventListener('submit', function (e) { e.preventDefault(); render(); });

    var clear = $('clearUrl');
    if (clear) clear.addEventListener('click', function () {
      if (input) { input.value = ''; input.focus(); }
      render();
    });

    var examples = document.querySelectorAll('[data-example]');
    for (var i = 0; i < examples.length; i++) {
      (function (btn) {
        btn.addEventListener('click', function () { setExample(btn.getAttribute('data-example')); });
      })(examples[i]);
    }

    for (var c = 0; c < CARDS.length; c++) {
      (function (key) {
        var btn = $('copy-' + key);
        if (btn) btn.addEventListener('click', function () {
          if (lastResult && lastResult.ok && lastResult.links[key]) {
            copyText(lastResult.links[key], '링크를 복사했습니다');
            var old = btn.textContent;
            btn.textContent = '복사됨 ✓';
            setTimeout(function () { btn.textContent = old; }, 1200);
          }
        });
        var open = $('open-' + key);
        if (open) open.addEventListener('click', function (e) {
          if (!lastResult || !lastResult.ok) { e.preventDefault(); toast('먼저 공개 GitHub 저장소 주소를 넣어 주세요'); }
        });
      })(CARDS[c]);
    }

    var copyAll = $('copyAll');
    if (copyAll) copyAll.addEventListener('click', function () {
      if (!lastResult || !lastResult.ok) return;
      var text = 'GitDiagram 코드 지도: ' + lastResult.links.diagram + '\n' +
                 'GitDiagram 마크다운: ' + lastResult.links.diagramMd + '\n' +
                 'Gitingest 요약: ' + lastResult.links.ingest;
      copyText(text, '3개 링크를 한 번에 복사했습니다');
    });

    for (var k = 0; k < L.CHECK_KEYS.length; k++) {
      var cb = $('cl-' + L.CHECK_KEYS[k]);
      if (cb) cb.addEventListener('change', function () { renderChecklist(true); });
    }
    var reset = $('clReset');
    if (reset) reset.addEventListener('click', resetChecklist);

    restoreFlags();
    renderChecklist(false);
    render();
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
