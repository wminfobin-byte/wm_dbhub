// 이 파일이 하는 일: 좌측 메뉴 그리기, 주소(#/…) 바뀔 때 화면 바꾸기. 목표 도구 화면은 onRoute 구독자(target/loader.mjs)에게 넘긴다.
//   로그인(설계 7장): 시작할 때 이 브라우저 세션만 동기로 읽어 로그인 화면 또는 메뉴를 바로 그린다(첫 화면을 늦추지 않음).
//   메뉴는 로그인한 계정이 볼 수 있는 것만, 막힌 주소는 카드만 보이고 그 화면 코드는 받지 않는다(화면에서만 숨기는 권한).
// 읽고 쓰는 저장소 키: localStorage hub.detailOpen(「자세히」 펼침), sessionStorage hub.loginNote(목록 맞추기로 로그아웃된 이유, 새로 연 뒤 로그인 화면에 한 번), 로그인은 session.mjs / 부르는 감시 프로그램 파일: 없음
import { ROUTES, GROUPS, parseHash, nowRouteIds, oldHashOf } from './routes.mjs';
import { renderHome } from './home.mjs';
import { measureNav } from './perf.mjs';
import { makeForecastOpener } from './forecast-open.mjs';
import { sweepCharts } from './cdn.mjs';
import { auth, fs as hubFs, log, flushSoon } from './session.mjs';
import { guardRoute, visibleRoutes, userLine } from './access.mjs';
import { renderLogin, renderPwChange } from './login.mjs';
import { restartIfLoggedOut, restarting, takeLoginNote } from './relogin.mjs';
import { startJump } from './jump.mjs';

const openForecast = makeForecastOpener();

const subs = [];
let current = null;
let notice = '';
const esc = v => String(v == null ? '' : v).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

export function onRoute(fn) { subs.push(fn); }
export function currentRoute() { return current; }
export function go(hash) { if (location.hash !== hash) location.hash = hash; else route(); }

function item(r) {
  if (r.kind === 'link') return `<a class="hub-item" href="${esc(r.hash)}" target="_blank" rel="noopener" title="${esc(r.desc)}">${esc(r.label)}</a>`;
  return `<a class="hub-item${r.kind === 'home' ? ' home' : ''}" href="${esc(r.hash)}" data-route="${esc(r.id)}" title="${esc(r.desc)}"><span class="hub-il">${esc(r.label)}</span>${r.when ? `<span class="hub-when">${esc(r.when)}</span>` : ''}</a>`;
}

function renderMenu() {
  const acc = auth.current();
  const menu = document.getElementById('hubMenu');
  if (!acc) { menu.innerHTML = ''; return; }
  const can = new Set(visibleRoutes(acc).map(r => r.id));
  const mine = r => can.has(r.id);
  let detailOpen = false;
  try { detailOpen = localStorage.getItem('hub.detailOpen') === '1'; } catch (e) { /* 기본은 접힘 */ }
  const top = ROUTES.filter(r => r.kind === 'home' && mine(r)).map(item).join('');
  const groups = GROUPS.map(g => {
    const items = ROUTES.filter(r => r.group === g.id && mine(r)).map(item).join('');
    if (!items) return '';
    if (g.collapsed) return `<details class="hub-group" data-group="${g.id}"${detailOpen ? ' open' : ''}><summary class="hub-gl">${esc(g.label)}</summary>${items}</details>`;
    return `<div class="hub-group"><span class="hub-gl">${esc(g.label)}${g.cadence ? `<small>${esc(g.cadence)}</small>` : ''}</span>${items}</div>`;
  }).join('');
  const tail = ROUTES.filter(r => r.kind === 'link' && mine(r)).map(item).join('');
  menu.innerHTML = top + groups + (tail ? '<div class="hub-group">' + tail + '</div>' : '') + userLine(acc)
    + (notice ? '<p class="hub-note" role="status">' + esc(notice) + '</p>' : '');
  const det = menu.querySelector('details[data-group="detail"]');
  if (det) det.addEventListener('toggle', () => { try { localStorage.setItem('hub.detailOpen', det.open ? '1' : '0'); } catch (e) { /* 기억 못 해도 됨 */ } });
  markNow();
  if (current) markMenu(current.id);
}

// 메뉴 상자에 한 번만 거는 손잡이
function wireMenu() {
  const menu = document.getElementById('hubMenu');
  // 예상 메뉴에 마우스가 잠깐(150ms) 머물거나 키보드 초점이 가면 그 화면 데이터를 미리 받는다(지나가기만 하면 받지 않음)
  let hoverTimer = null;
  const forecastOf = e => { const a = e.target.closest && e.target.closest('[data-route]'); const r = a && ROUTES.find(x => x.id === a.dataset.route); return r && r.kind === 'forecast' ? r : null; };
  menu.addEventListener('pointerover', e => { const r = forecastOf(e); clearTimeout(hoverTimer); if (r) hoverTimer = setTimeout(() => openForecast.prefetch(r), 150); });
  menu.addEventListener('pointerout', () => clearTimeout(hoverTimer));
  menu.addEventListener('focusin', e => { const r = forecastOf(e); if (r) openForecast.prefetch(r); });
  menu.addEventListener('click', e => {
    if (!(e.target.closest && e.target.closest('[data-logout]'))) return;
    if (!confirm('로그아웃 하시겠습니까?')) return;
    auth.logout();
    // 같이 쓰는 PC에서 다음 사람에게 앞 사람이 올린 목표 도구 자료가 남지 않게 새로 연다(QA P6-2 M-2)
    location.replace(location.pathname + '#/home');
    location.reload();
  });
}

function showLogin() {
  if (restarting()) return;
  current = null;
  document.body.dataset.hubGroup = 'login';
  renderMenu();
  const view = document.getElementById('hubView'), host = document.getElementById('targetHost');
  host.hidden = true; view.hidden = false;
  const box = document.createElement('div');
  view.replaceChildren(box);
  renderLogin(box, { auth, fs: hubFs, log, note: takeLoginNote(), onDone: () => { renderMenu(); route(); } });
}

// 관리자가 「다음 로그인 때 비밀번호 바꾸기」를 켠 계정: 바꿀 때까지 이 화면만(2026-12-24 사용자)
function showPwChange() {
  current = null;
  document.body.dataset.hubGroup = 'login';
  renderMenu();
  const view = document.getElementById('hubView'), host = document.getElementById('targetHost');
  host.hidden = true; view.hidden = false;
  const box = document.createElement('div');
  view.replaceChildren(box);
  renderPwChange(box, { auth, log, onDone: () => { renderMenu(); route(); },
    onLogout: () => { auth.logout(); location.replace(location.pathname + '#/home'); location.reload(); } });
}

// 공용폴더 계정 목록과 맞추기(쓰기 허용이 이미 있을 때만, 묻지 않음). 바뀌면 메뉴를 다시 그린다.
function syncAccounts() {
  auth.syncFolder().then(r => {
    if (restartIfLoggedOut(r)) return; // 목록 맞추기로 풀린 로그인도 새로 열고 이유는 로그인 화면에(QA P6-3 M-6)
    if (r && r.note) notice = r.note;
    if (!auth.current()) { if (current) showLogin(); return; }
    renderMenu();
    if (current && !guardRoute(auth.current(), current).ok) route();
  }).catch(e => console.warn('계정 목록을 맞추지 못했습니다', e));
  flushSoon();
}

// 지금 시각에 할 분배 메뉴를 옅게 칠한다(1분마다 다시 봄)
function markNow() {
  const ids = new Set(nowRouteIds(new Date()));
  for (const a of document.querySelectorAll('#hubMenu [data-route]')) a.classList.toggle('now', ids.has(a.dataset.route));
}

export function markMenu(id) {
  for (const a of document.querySelectorAll('#hubMenu [data-route]')) a.classList.toggle('on', a.dataset.route === id);
  const r = ROUTES.find(x => x.id === id);
  if (r && r.group === 'detail') { const det = document.querySelector('#hubMenu details[data-group="detail"]'); if (det && !det.open) det.open = true; }
}

function showOld(el, r) {
  el.innerHTML = `<div class="hub-card"><h2>${esc(r.label)}</h2><p>이 메뉴는 아직 옮기는 중입니다. 지금은 옛 화면에서 써 주세요.</p>`
    + `<p><a class="hub-btn" href="${esc(r.old)}" target="_blank" rel="noopener">옛 화면 열기</a></p></div>`;
}

function route() {
  const acc = auth.current();
  if (!acc) { showLogin(); return; }
  if (acc.mustChange) { showPwChange(); return; }
  const r = parseHash(location.hash);
  // 옛 주소(#/dist/recall)로 들어오면 주소창만 새 주소로 바꾼다(hashchange 없이)
  if (oldHashOf(location.hash)) history.replaceState(null, '', location.pathname + location.search + r.hash);
  const g = guardRoute(acc, r);
  if (!g.ok && g.redirect) { location.replace(g.redirect); return; }
  current = r;
  document.body.dataset.hubGroup = r.group || 'home';
  markMenu(r.id);
  const m = measureNav(r.id);
  const view = document.getElementById('hubView'), host = document.getElementById('targetHost');
  if (!g.ok) { host.hidden = true; view.hidden = false; view.innerHTML = g.html; window.scrollTo(0, 0); m.done(); return; }
  if (r.kind === 'target') {
    if (!subs.length) { host.hidden = true; view.hidden = false; view.innerHTML = '<div class="hub-card">화면 준비 중…</div>'; return; }
    for (const fn of subs) fn(r, view, host, m);
    return;
  }
  host.hidden = true; view.hidden = false;
  if (r.kind === 'forecast') {
    // 화면마다 새 상자에 그린다: 빨리 다른 메뉴로 넘어가면 늦게 끝난 계산은 떨어진 상자에 그려져 보이지 않는다
    const box = document.createElement('div');
    view.replaceChildren(box);
    sweepCharts(); // 떠난 예상 화면의 차트 정리
    window.scrollTo(0, 0);
    openForecast(r, box, m).catch(e => {
      console.error(e);
      box.innerHTML = `<div class="hub-card"><h2>${esc(r.label)}</h2><p>화면을 불러오지 못했습니다. 인터넷 연결을 확인한 뒤 새로고침해 주세요.</p></div>`;
      m.done();
    });
    return;
  }
  if (r.kind === 'accounts') {
    const box = document.createElement('div');
    view.replaceChildren(box);
    window.scrollTo(0, 0);
    import('./account-admin.mjs').then(mod => mod.render(box, { onChange: () => renderMenu() })).then(() => m.done(), e => {
      console.error(e);
      box.innerHTML = '<div class="hub-card"><p class="hub-err">계정 관리 화면을 불러오지 못했습니다. 새로고침해 주세요.</p></div>';
      m.done();
    });
    return;
  }
  if (r.kind === 'old') showOld(view, r);
  else renderHome(view, acc);
  sweepCharts();
  window.scrollTo(0, 0);
  m.done();
}

export function start() {
  wireMenu();
  renderMenu();
  window.addEventListener('hashchange', route);
  setInterval(markNow, 60000);
  route();
  startJump();
  // 부킹 파일 → 스케줄 저절로 반영(2026-12-10). 목표 도구 설정 → 부킹은 window.HUB_BOOKING_READY를 기다려 쓴다
  window.HUB_BOOKING_READY = import('./booking-feed.mjs').then(m => m.startBookingFeed()).catch(e => { console.error(e); return null; });
  // 화면이 뜬 뒤 쉬는 틈에 공용폴더 계정 목록 확인·작업 기록 올리기, 그 뒤 10분마다
  const later = () => syncAccounts();
  if (typeof requestIdleCallback === 'function') requestIdleCallback(later, { timeout: 4000 }); else setTimeout(later, 1500);
  setInterval(syncAccounts, 10 * 60000);
}
