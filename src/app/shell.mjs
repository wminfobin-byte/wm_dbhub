// 이 파일이 하는 일: 좌측 메뉴 그리기, 주소(#/…) 바뀔 때 화면 바꾸기. 목표 도구 화면은 onRoute 구독자(target/loader.mjs)에게 넘긴다.
// 읽고 쓰는 저장소 키: localStorage hub.detailOpen(「자세히」 펼침) / 부르는 감시 프로그램 파일: 없음
import { ROUTES, GROUPS, parseHash, nowRouteIds } from './routes.mjs';
import { renderHome } from './home.mjs';
import { measureNav } from './perf.mjs';

const subs = [];
let current = null;
const esc = v => String(v == null ? '' : v).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

export function onRoute(fn) { subs.push(fn); }
export function currentRoute() { return current; }
export function go(hash) { if (location.hash !== hash) location.hash = hash; else route(); }

function item(r) {
  if (r.kind === 'link') return `<a class="hub-item" href="${esc(r.hash)}" target="_blank" rel="noopener" title="${esc(r.desc)}">${esc(r.label)}</a>`;
  return `<a class="hub-item${r.kind === 'home' ? ' home' : ''}" href="${esc(r.hash)}" data-route="${esc(r.id)}" title="${esc(r.desc)}"><span class="hub-il">${esc(r.label)}</span>${r.when ? `<span class="hub-when">${esc(r.when)}</span>` : ''}</a>`;
}

function renderMenu() {
  let detailOpen = false;
  try { detailOpen = localStorage.getItem('hub.detailOpen') === '1'; } catch (e) { /* 기본은 접힘 */ }
  const top = ROUTES.filter(r => r.kind === 'home').map(item).join('');
  const groups = GROUPS.map(g => {
    const items = ROUTES.filter(r => r.group === g.id).map(item).join('');
    if (g.collapsed) return `<details class="hub-group" data-group="${g.id}"${detailOpen ? ' open' : ''}><summary class="hub-gl">${esc(g.label)}</summary>${items}</details>`;
    return `<div class="hub-group"><span class="hub-gl">${esc(g.label)}${g.cadence ? `<small>${esc(g.cadence)}</small>` : ''}</span>${items}</div>`;
  }).join('');
  const tail = ROUTES.filter(r => r.kind === 'link').map(item).join('');
  const menu = document.getElementById('hubMenu');
  menu.innerHTML = top + groups + '<div class="hub-group">' + tail + '</div>';
  const det = menu.querySelector('details[data-group="detail"]');
  markNow();
  if (det) det.addEventListener('toggle', () => { try { localStorage.setItem('hub.detailOpen', det.open ? '1' : '0'); } catch (e) { /* 기억 못 해도 됨 */ } });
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
  el.innerHTML = `<div class="hub-card"><h2>${esc(r.label)}</h2><p>이 메뉴는 아직 옮기는 중이에요. 지금은 옛 화면에서 써 주세요.</p>`
    + `<p><a class="hub-btn" href="${esc(r.old)}" target="_blank" rel="noopener" style="text-decoration:none">옛 화면 열기</a></p></div>`;
}

function route() {
  const r = parseHash(location.hash);
  current = r;
  document.body.dataset.hubGroup = r.group || 'home';
  markMenu(r.id);
  const m = measureNav(r.id);
  const view = document.getElementById('hubView'), host = document.getElementById('targetHost');
  if (r.kind === 'target') {
    if (!subs.length) { host.hidden = true; view.hidden = false; view.innerHTML = '<div class="hub-card">화면 준비 중…</div>'; return; }
    for (const fn of subs) fn(r, view, host, m);
    return;
  }
  host.hidden = true; view.hidden = false;
  if (r.kind === 'old') showOld(view, r);
  else renderHome(view);
  window.scrollTo(0, 0);
  m.done();
}

export function start() {
  renderMenu();
  window.addEventListener('hashchange', route);
  setInterval(markNow, 60000);
  route();
}
