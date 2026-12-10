// 이 파일이 하는 일: 목표 도구 화면(마크업·CSS·스크립트)을 분배·자세히·설정 메뉴를 처음 누를 때 한 번만 받아 붙이고, 메뉴에 맞는 탭을 연다.
//   목표 도구 안에서 탭이 바뀌면(바로가기 등) 허브 주소와 메뉴 강조를 따라 바꾼다.
// 읽고 쓰는 저장소 키: 직접 쓰는 것 없음(목표 도구가 wmTargetDB·wmTargetFS·af_* 등을 그대로 씀)
// 부르는 감시 프로그램 파일: 없음(목표 도구 화면이 부르는 것은 그쪽 코드 그대로)

import { trackScript } from '../app/cdn.mjs';
import { auth, log } from '../app/session.mjs';
import { canOpen } from '../lib/accounts.mjs';
import { hookTargetLogs } from './target-logs.mjs';

// 목표 도구 안에서 탭이 바뀌었을 때: 이 계정이 볼 수 있는 메뉴면 주소만 바꾸고(replace), 아니면 허브 경로로 보내 막는다(navigate → 막힘 카드)
export function syncMode(acc, r) { return canOpen(acc, r.id) ? 'replace' : 'navigate'; }
// 목표 도구 안에서 탭을 바꿨을 때 주소 맞추기. 막힌 메뉴면 주소를 바꿔(hashchange) 셸이 막힘 카드를 그리게 한다(QA P6-2 I-1).
// env = {loc, hist, body, markMenu} — 테스트에서 바꿔 넣는다
export function applyTargetHash(acc, h, r, env) {
  if (syncMode(acc, r) === 'navigate') { env.loc.hash = h; return; }
  env.hist.replaceState(null, '', h);
  env.body.dataset.hubGroup = r.group || 'home';
  env.markMenu(r.id);
}

export const TARGET_CDN = [
  'https://cdn.jsdelivr.net/npm/xlsx@0.18.5/dist/xlsx.full.min.js',
  'https://cdn.jsdelivr.net/npm/jszip@3.10.1/dist/jszip.min.js',
];

const LIB = ['layout', 'classify', 'post', 'autofeed', 'booking', 'naver', 'inputs', 'oneclick', 'pricing', 'export',
  'prevcontract', 'reports', 'xlsxpatch', 'coeff', 'outputs', 'prevsheet', 'afternoon', 'special', 'uilogic', 'store', 'fsaccess', 'sync'];
const UI = ['ui-core', 'ui-settings', 'ui-input', 'ui-output', 'ui-coeff', 'ui-today', 'afdist'];
export const TARGET_SCRIPTS = [...LIB.map(n => 'src/lib/' + n + '.js'), ...UI.map(n => 'src/target/' + n + '.js')];
const TARGET_CSS = ['src/target/target.css', 'src/target/afdist.css'];
const MARKUP = 'src/target/markup.html';
// index.html 머리의 미리 받기 목록(var A=…/*HUB_ASSETS*/)과 같아야 한다(테스트로 확인)
export const TARGET_ASSETS = [MARKUP, ...TARGET_CSS, ...TARGET_CDN, ...TARGET_SCRIPTS];   // 화면 틀·CSS를 먼저 받아 스크립트를 일찍 붙인다

// 받기만 먼저 한꺼번에 시작한다(실행은 나중에 script 태그로). 같은 주소를 여러 번 걸어도 한 번만 받는다.
function preloadAll() {
  for (const href of TARGET_ASSETS) {
    if (document.head.querySelector('link[rel=preload][href="' + href + '"]')) continue;
    const l = document.createElement('link'); l.rel = 'preload'; l.href = href;
    l.as = /\.css$/.test(href) ? 'style' : /\.html$/.test(href) ? 'fetch' : 'script';
    if (l.as === 'fetch') l.crossOrigin = 'anonymous';
    document.head.appendChild(l);
  }
}

// 몇 번 불러도 한 번만 돈다. 실패하면 다음 호출에서 다시 시도한다.
// 단 fn이 commit()을 부른 뒤(화면에 스크립트를 붙이기 시작한 뒤) 실패하면 다시 시도하지 않는다 — 두 번 붙으면 const 재선언으로 화면이 깨진다.
export function loadOnce(fn) {
  let p = null;
  return () => {
    if (!p) {
      let committed = false;
      p = Promise.resolve().then(() => fn(() => { committed = true; })).catch(e => { if (!committed) p = null; throw e; });
    }
    return p;
  };
}

function addCss(href) {
  if (document.head.querySelector('link[rel=stylesheet][href="' + href + '"]')) return Promise.resolve();
  return new Promise((ok, bad) => {
    const l = document.createElement('link'); l.rel = 'stylesheet'; l.href = href;
    l.onload = ok; l.onerror = () => bad(new Error(href + '를 받지 못했습니다'));
    document.head.appendChild(l);
  });
}
// 받는 건 한꺼번에(병렬), 실행은 넣은 순서대로(async=false)
function addScripts(srcs) {
  return Promise.all(srcs.map(src => {
    const p = new Promise((ok, bad) => {
      const s = document.createElement('script'); s.src = src; s.async = false;
      s.onload = ok; s.onerror = () => bad(new Error(src + '를 받지 못했습니다'));
      document.body.appendChild(s);
    });
    trackScript(src, p); // 근무현황 엑셀 받기가 받는 중인 SheetJS를 기다리게
    return p;
  }));
}
function waitReady(ms) {
  return new Promise((ok, bad) => {
    const t0 = Date.now();
    (function tick() {
      if (window.UI_READY) return ok();
      if (Date.now() - t0 > ms) return bad(new Error('화면 준비가 끝나지 않았습니다'));
      setTimeout(tick, 50);
    })();
  });
}

let hooks = { markMenu: null, targetToHash: null, routeOf: null, currentRoute: null };
let driving = false;
const last = { tab: 'today', sub: 'post', pane: null };

function syncHash() {
  if (driving || !hooks.targetToHash) return;
  const h = hooks.targetToHash(last.tab, last.sub, last.pane);
  if (!h || h === location.hash) return;
  applyTargetHash(auth.current(), h, hooks.routeOf(h), { loc: location, hist: history, body: document.body, markMenu: hooks.markMenu });
}
function wrap(name, after) {
  const orig = window[name];
  if (typeof orig !== 'function' || orig.__hub) return;
  const w = function () { const res = orig.apply(this, arguments); after(...arguments); syncHash(); return res; };
  w.__hub = true;
  window[name] = w;
}

// ① RAW 단가 「스케줄」 띠(5단계): 목표 도구 준비가 끝난 뒤 쉬는 틈에 한 번만 받아 붙인다(메뉴 여는 속도에 안 들어가게)
let bandP = null;
export function startScheduleBand(importer = () => import('./schedule-band.mjs')) {
  if (!bandP) {
    bandP = new Promise(ok => {
      const go = () => ok(importer().then(m => m.attach()).catch(e => { console.warn('스케줄 띠를 붙이지 못했습니다', e); bandP = null; }));
      if (typeof requestIdleCallback === 'function') requestIdleCallback(go, { timeout: 2000 }); else setTimeout(go, 0);
    });
  }
  return bandP;
}

// 목표 도구 슬롯을 차주 예상 스케줄에서(2026-12-10 부킹 ↔ 스케줄 한 목록): 준비가 끝나면 바로(① 단가가 옛 슬롯으로 계산되는 틈을 줄임)
let slotsP = null;
export function startScheduleSlots(importer = () => import('./schedule-slots.mjs')) {
  if (!slotsP) slotsP = importer().then(m => m.attach()).catch(e => { console.warn('스케줄 슬롯을 붙이지 못했습니다', e); slotsP = null; });
  return slotsP;
}

export const ensureTarget = loadOnce(async commit => {
  const host = document.getElementById('targetHost');
  preloadAll();
  const [html] = await Promise.all([
    fetch(MARKUP).then(r => { if (!r.ok) throw new Error('화면 틀을 받지 못했습니다'); return r.text(); }),
    ...TARGET_CSS.map(addCss),
  ]);
  commit();   // 여기부터는 실패해도 다시 붙이지 않는다(다시 시도는 새로고침)
  host.innerHTML = html;
  await addScripts([...TARGET_CDN, ...TARGET_SCRIPTS]);
  window.WMT_BOOT();
  window.AF_BOOT();
  // 작업 기록(6단계): 목표 도구 사본은 그대로 두고 감싼다
  hookTargetLogs({ WMT: window.WMT, win: window, log,
    menuOf: () => ((hooks.currentRoute && hooks.currentRoute()) || {}).label || '목표 도구',
    visible: () => { const h = document.getElementById('targetHost'); return !!h && !h.hidden; } });
  // 저장소·공용폴더 읽기(init 뒷부분)는 기다리지 않고 화면부터 보인다. 옛 화면도 그동안 화면이 보였다.
  // 탭 버튼 연결은 init의 첫 await 전에 끝나 있다.
  waitReady(60000).then(() => { startScheduleSlots(); startScheduleBand(); }).catch(e => console.warn('목표 도구 준비가 오래 걸립니다', e));
  try { if (typeof window.afPaneNow === 'function') last.pane = window.afPaneNow(); } catch (e) { /* 기본 rooms */ }
  wrap('showTab', t => { last.tab = t; });
  wrap('showSub', s => { last.sub = s; });
  wrap('afPane', p => { last.pane = p === 'calc' ? 'calc' : 'rooms'; });
});

export async function showTarget(target) {
  await ensureTarget();
  driving = true;
  try {
    const b = document.querySelector('#targetHost #tabs button[data-tab="' + target.tab + '"]');
    if (b) b.click(); else window.showTab(target.tab);
    last.tab = target.tab;
    if (target.sub) { window.showSub(target.sub); last.sub = target.sub; }
    if (target.pane) { window.afPane(target.pane); last.pane = target.pane; }
  } finally { driving = false; }
}

// 「오늘 할 일」이 뜬 뒤 쉬는 틈에 미리 받아 둔다(실행은 안 함)
export function prefetchTarget() {
  const go = () => {
    for (const href of TARGET_ASSETS) {
      const l = document.createElement('link'); l.rel = 'prefetch'; l.href = href; document.head.appendChild(l);
    }
  };
  if ('requestIdleCallback' in window) requestIdleCallback(go, { timeout: 3000 }); else setTimeout(go, 1500);
}

// shell.mjs의 onRoute에 붙인다
export function install({ onRoute, markMenu, targetToHash, parseHash, currentRoute }) {
  hooks = { markMenu, targetToHash, routeOf: parseHash, currentRoute };
  onRoute(async (r, view, host, m) => {
    if (r.kind !== 'target') return;
    if (host.hidden) { view.hidden = false; view.innerHTML = '<div class="hub-card">화면 준비 중…</div>'; }
    try {
      await showTarget(r.target);
      if (currentRoute() !== r) return;   // 받는 사이 다른 메뉴로 갔으면 그쪽이 화면을 맡는다
      view.hidden = true; host.hidden = false;
      window.scrollTo(0, 0);
      if (m) m.done();
    } catch (e) {
      console.error(e);
      if (currentRoute() !== r) return;
      host.hidden = true; view.hidden = false;
      view.innerHTML = '<div class="hub-card"><p class="hub-err">화면을 열지 못했습니다: ' + String(e.message).replace(/</g, '&lt;') + '</p><button class="hub-btn" id="hubRetry">다시 시도</button></div>';
      view.querySelector('#hubRetry').onclick = () => location.reload();
    }
  });
}
