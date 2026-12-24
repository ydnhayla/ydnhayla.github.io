/* GitHub 공개 URL 치환기 — URL 해석 엔진 (UMD, 순수 함수 · 서버 전송 없음)
   기준 확인일 2026-12-24: gitdiagram.com · gitingest.com (공식 저장소 모두 MIT) */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.GhUrlSwap = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  var DIAGRAM_HOST = 'gitdiagram.com';
  var INGEST_HOST = 'gitingest.com';
  var GITHUB_HOST = 'github.com';

  /* github.com/<첫 구간>이 저장소 소유자가 아니라 사이트 메뉴인 경우 */
  var RESERVED_OWNERS = {
    settings: 1, marketplace: 1, explore: 1, topics: 1, sponsors: 1, orgs: 1,
    apps: 1, features: 1, pricing: 1, login: 1, join: 1, search: 1,
    notifications: 1, new: 1, collections: 1, events: 1, trending: 1,
    about: 1, contact: 1, enterprise: 1, issues: 1, pulls: 1, codespaces: 1,
    security: 1, site: 1, readme: 1, customer: 1, teams: 1, users: 1
  };

  var OWNER_RE = /^[A-Za-z0-9](?:[A-Za-z0-9-]{0,37}[A-Za-z0-9])?$/;
  var REPO_RE = /^[A-Za-z0-9._-]{1,100}$/;

  var CHECK_KEYS = ['public', 'secrets', 'injection', 'size'];

  var EXAMPLES = [
    { label: 'GitDiagram 저장소', url: 'https://github.com/ahmedkhaleel2004/gitdiagram' },
    { label: 'Gitingest 저장소', url: 'https://github.com/coderamp-labs/gitingest' },
    { label: 'Repomix 저장소', url: 'https://github.com/yamadashy/repomix' }
  ];

  function trim(s) {
    return String(s === null || s === undefined ? '' : s).replace(/^\s+|\s+$/g, '');
  }

  function decodePart(s) {
    try { return decodeURIComponent(s); } catch (e) { return s; }
  }

  function fail(code, message, extra) {
    var out = {
      ok: false, code: code, message: message, input: extra && extra.input !== undefined ? extra.input : '',
      owner: '', repo: '', fullName: '', canonical: '', links: {}, warnings: []
    };
    return out;
  }

  function buildLinks(owner, repo) {
    var path = owner + '/' + repo;
    return {
      github: 'https://' + GITHUB_HOST + '/' + path,
      diagram: 'https://' + DIAGRAM_HOST + '/' + path,
      diagramMd: 'https://' + DIAGRAM_HOST + '/' + path + '.md',
      ingest: 'https://' + INGEST_HOST + '/' + path
    };
  }

  /**
   * 공개 GitHub 저장소 주소(여러 표기)를 해석해 3가지 변환 링크를 만든다.
   * 서버·네트워크를 전혀 쓰지 않는 순수 함수.
   */
  function parseGitHubUrl(input) {
    var raw = trim(input);
    if (!raw) return fail('empty', 'GitHub 저장소 주소를 붙여넣어 주세요.', { input: raw });

    var s = raw.replace(/^[<"']+/, '').replace(/[>"']+$/, '');
    if (/\s/.test(s)) {
      return fail('invalid', '주소 안에 공백이 있습니다. 공백 없이 github.com/owner/repo 형태로 넣어 주세요.', { input: raw });
    }
    var warnings = [];
    var hadDotGit = false;
    var hadSubpath = false;
    var subpath = '';
    var hadHttp = false;
    var owner = '';
    var repo = '';
    var m;

    /* 1) SSH 형태: git@github.com:owner/repo.git, ssh://git@github.com/owner/repo */
    m = s.match(/^(?:ssh:\/\/)?git@github\.com[:/]([^\/\s]+)\/([^\s?#]+)(?:[?#].*)?$/i);
    if (m) {
      owner = decodePart(m[1]);
      repo = decodePart(m[2]);
    } else {
      /* 2) 일반 URL 형태: 스킴이 없으면 https:// 를 붙여 직접 해석한다
            (QuickJS 단위 테스트에서도 돌도록 WHATWG URL 에 의존하지 않음) */
      var t = s;
      if (!/^[a-z][a-z0-9+.-]*:\/\//i.test(t)) t = 'https://' + t;
      var um = t.match(/^([a-z][a-z0-9+.-]*):\/\/([^\/?#]*)([^?#]*)(\?[^#]*)?(#.*)?$/i);
      if (!um) {
        return fail('invalid', '주소 형식을 읽을 수 없습니다. https://github.com/owner/repo 형태로 넣어 주세요.', { input: raw });
      }
      var scheme = um[1].toLowerCase();
      if (scheme !== 'https' && scheme !== 'http') {
        return fail('invalid', 'http(https) 주소만 변환할 수 있습니다. https://github.com/owner/repo 형태로 넣어 주세요.', { input: raw });
      }
      hadHttp = scheme === 'http';

      var host = um[2].replace(/^.*@/, '').replace(/:\d+$/, '').toLowerCase().replace(/^www\./, '');
      if (!host) {
        return fail('invalid', '주소 형식을 읽을 수 없습니다. https://github.com/owner/repo 형태로 넣어 주세요.', { input: raw });
      }
      if (host === DIAGRAM_HOST || host === INGEST_HOST) {
        return fail('already_converted', '이미 변환된 주소입니다. 원본 github.com/owner/repo 주소를 넣어 주세요.', { input: raw });
      }
      if (host === 'gist.github.com') {
        return fail('not_repo', 'gist 주소는 저장소가 아니라서 변환할 수 없습니다. github.com/owner/repo 형태를 넣어 주세요.', { input: raw });
      }
      if (host !== GITHUB_HOST) {
        return fail('not_github', 'GitHub 주소만 변환할 수 있습니다. github.com/owner/repo 형태로 넣어 주세요.', { input: raw });
      }

      var parts = um[3].split('/').filter(function (p) { return p && p.length; });
      if (parts.length < 2) {
        return fail('missing_repo', '저장소 이름이 빠졌습니다. github.com/owner/repo처럼 소유자와 저장소 이름을 모두 넣어 주세요.', { input: raw });
      }
      owner = decodePart(parts[0]);
      repo = decodePart(parts[1]);
      if (parts.length > 2) {
        hadSubpath = true;
        subpath = parts.slice(2).join('/');
      }
    }

    if (/\.git$/i.test(repo)) {
      hadDotGit = true;
      repo = repo.slice(0, -4);
    }

    if (!owner || !OWNER_RE.test(owner) || owner.length > 39) {
      return fail('invalid_owner', '소유자(owner) 이름이 GitHub 형식과 맞지 않습니다. 영문·숫자·하이픈만 쓸 수 있고 하이픈으로 시작·끝날 수 없습니다.', { input: raw });
    }
    if (RESERVED_OWNERS[owner.toLowerCase()]) {
      return fail('not_repo', '이 주소는 저장소 주소가 아닙니다. github.com/owner/repo 형태의 공개 저장소 주소를 넣어 주세요.', { input: raw });
    }
    if (!repo || !REPO_RE.test(repo) || repo === '.' || repo === '..') {
      return fail('invalid_repo', '저장소 이름이 GitHub 형식과 맞지 않습니다. 영문·숫자·점(.)·밑줄(_)·하이픈(-)만 쓸 수 있습니다.', { input: raw });
    }

    if (hadSubpath) warnings.push('주소 뒤의 경로(/' + subpath + ')는 잘라내고 저장소 루트만 사용했습니다.');
    if (hadDotGit) warnings.push('.git 접미사는 떼었습니다.');
    if (hadHttp) warnings.push('http 주소는 https로 맞췄습니다.');

    var fullName = owner + '/' + repo;
    var links = buildLinks(owner, repo);

    return {
      ok: true,
      code: 'ok',
      message: '',
      input: raw,
      owner: owner,
      repo: repo,
      fullName: fullName,
      canonical: links.github,
      links: links,
      hadSubpath: hadSubpath,
      subpath: subpath,
      hadDotGit: hadDotGit,
      hadHttp: hadHttp,
      warnings: warnings
    };
  }

  /** 링크 하나를 사람이 읽는 짧은 설명과 함께 배열로 돌려준다(카드 렌더용). */
  function linkList(res) {
    if (!res || !res.ok) return [];
    return [
      { key: 'diagram', no: '01', title: 'GitDiagram 코드 지도', url: res.links.diagram,
        desc: '저장소 구조와 파일 연결을 다이어그램으로 보여 줍니다. 박스를 누르면 해당 파일로 이동합니다.' },
      { key: 'diagramMd', no: '02', title: 'GitDiagram AI용 마크다운', url: res.links.diagramMd,
        desc: '같은 저장소를 AI에 붙여넣기 좋은 .md(마크다운)로 받습니다. 코드 지도를 글로 옮긴 형태입니다.' },
      { key: 'ingest', no: '03', title: 'Gitingest AI 요약', url: res.links.ingest,
        desc: '요약·폴더 트리·본문·예상 토큰 수를 한 페이지로 병합합니다. 필요한 부분만 골라 AI에 넣을 때 씁니다.' }
    ];
  }

  /** 체크리스트 상태(4개 불리언)에서 진행률을 계산한다. */
  function checklistStatus(flags) {
    var f = flags || {};
    var missing = [];
    var done = 0;
    for (var i = 0; i < CHECK_KEYS.length; i++) {
      var k = CHECK_KEYS[i];
      if (f[k]) done++;
      else missing.push(k);
    }
    return { done: done, total: CHECK_KEYS.length, ready: done === CHECK_KEYS.length, missing: missing };
  }

  return {
    DIAGRAM_HOST: DIAGRAM_HOST,
    INGEST_HOST: INGEST_HOST,
    GITHUB_HOST: GITHUB_HOST,
    CHECK_KEYS: CHECK_KEYS,
    EXAMPLES: EXAMPLES,
    parseGitHubUrl: parseGitHubUrl,
    buildLinks: buildLinks,
    linkList: linkList,
    checklistStatus: checklistStatus
  };
});
