// 이 파일이 하는 일: 「오늘 할 일」 현황판(2026-12-10 설계 docs/superpowers/specs/2026-12-10-hub-today-board-design.md).
//   지금 어디까지 했고 다음 할 일이 뭔지 보인다. 줄 상태는 today-board.mjs(boardModel)가 정하고 여기서는 읽어 모으고 그린다.
//   60초마다, 창으로 돌아올 때 다시 읽는다. 화면을 떠나면 멈춘다.
// 읽고 쓰는 저장소 키: localStorage localDirty(읽기), db_forecast_idb schedules(읽기, forecast-store localSchedules)
// 부르는 감시 프로그램 파일: 공용폴더 00 DB_분배/_자동백업/감시_상태_watch.json·감시_상태_rooms.json·perf-posts.json·
//   booking-latest.json·목표공유_결과.json·보고발송_결과.json(읽기만), 작업기록/*.jsonl(worklog.read)
import { ROUTES } from './routes.mjs';
import { canOpen } from '../lib/accounts.mjs';
import { boardModel } from '../lib/today-board.mjs';
import { fs, worklog } from './session.mjs';

const LINKS = [
  ['아침', '톡이즈 오전 분배', '#/dist/morning'],
  ['아침', '목표 산정 및 보고', '#/dist/today'],
  ['오전 분배 뒤', '분배 현황 보고', '#/detail/report'],
  ['오후 2시', '오후 분배 수량', '#/dist/afternoon'],
  ['저녁', '재콜 분배 관리', '#/recall/manage'],
];

export function homeLinks(acc) {
  return LINKS.filter(([, , h]) => { const r = ROUTES.find(x => x.hash === h); return r && canOpen(acc, r.id); });
}

// booking-feed.mjs FEED_DIR와 같은 값(그 파일은 부킹 해석 코드를 끌어와 첫 화면이 느려져서 가져오지 않음, 시험이 같은지 본다)
export const FEED_DIR = '00_2023년 이전자료/10000_고객사업팀/00 DB_분배/_자동백업/';

const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const pad = n => String(n).padStart(2, '0');
const dayOf = t => { const d = new Date(t); return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()); };
const hhmm = t => { const d = new Date(t); return pad(d.getHours()) + ':' + pad(d.getMinutes()); };
const canHref = (acc, href) => { const r = href && ROUTES.find(x => x.hash === href); return !!(r && canOpen(acc, r.id)); };

const MARK = { done: '✓ 끝', now: '▶ 지금', todo: '· 아직', warn: '⚠ 문제', later: '14시부터' };
const SHARED_ROWS = ['watch', 'perf', 'booking']; // 공용폴더를 못 읽으면 알 수 없는 줄
const GROUPS = ['준비', '아침', '오후', '이번 주'];

function rowHtml(r, acc, localOnly) {
  let state = r.state, note = state === 'later' ? '' : r.note;
  if (localOnly && SHARED_ROWS.includes(r.id) && state === 'warn') { state = 'todo'; note = '공용폴더를 허용하면 보입니다.'; }
  const label = r.href && canHref(acc, r.href) ? `<a href="${esc(r.href)}">${esc(r.label)}</a>` : esc(r.label);
  const when = r.at != null ? hhmm(r.at) + (r.user ? ' · ' + r.user : '') : '';
  return `<tr class="hb-${esc(state)}"><td class="hb-mark">${esc(MARK[state] || '')}</td><td class="hb-label">${label}</td>`
    + `<td class="hb-when">${esc(when)}</td><td class="hb-note">${esc(note)}</td></tr>`;
}

/** model(boardModel 결과) 또는 null(읽는 중) → 화면 글 */
export function homeHtml(model, acc) {
  if (!model) return '<div class="hub-card hub-board"><h2>오늘 할 일</h2><p class="hub-muted">불러오는 중입니다.</p></div>';
  const n = model.next;
  const head = n
    ? `<p class="hb-next"><span class="hb-next-k">지금 할 일</span> <strong>${esc(n.label)}</strong>`
      + (canHref(acc, n.href) ? ` <a class="hub-btn" href="${esc(n.href)}">열기</a>` : '') + '</p>'
    : `<p class="hb-next"><span class="hb-next-k">지금 할 일</span> <strong>${model.rows.some(r => r.state === 'later') ? '아침 순서를 마쳤습니다. 오후 순서는 14시부터입니다.' : '남은 순서가 없습니다.'}</strong></p>`;
  const local = model.localOnly
    ? '<p class="hb-local">이 PC 기록만 보는 중입니다. 다른 PC에서 한 일과 감시 프로그램 결과를 보려면 공용폴더를 허용해 주세요. '
      + '<button type="button" class="hub-btn hub-btn-soft" data-home-fsallow>공용폴더 허용</button></p>'
    : '';
  const groups = GROUPS.map(g => {
    const rows = model.rows.filter(r => r.group === g);
    if (!rows.length) return '';
    return `<tbody><tr class="hb-group"><th colspan="4">${esc(g)}</th></tr>${rows.map(r => rowHtml(r, acc, model.localOnly)).join('')}</tbody>`;
  }).join('');
  return `<div class="hub-card hub-board"><h2>오늘 할 일</h2>${head}${local}<table class="hb-table">${groups}</table>`
    + '<p class="hub-err" data-home-err hidden></p></div>';
}

const readJson = async (fs, root, name) => {
  try { const t = await fs.readText(root, FEED_DIR + name); return t ? JSON.parse(t) : null; } catch { return null; }
};

/** 현황판에 쓸 자료를 읽어 boardModel 입력으로. deps = {fs, worklog, schedules, ls, now} */
export async function loadBoard(deps) {
  const now = deps.now(), today = dayOf(now);
  let r = null;
  try { r = await deps.fs.getRoot(); } catch { r = null; }
  const ok = !!(r && r.permission === 'granted');
  const get = name => (ok ? readJson(deps.fs, r.handle, name) : Promise.resolve(null));
  const [bw, br, perf, booking, shareRes, reportRes] = await Promise.all([
    get('감시_상태_watch.json'), get('감시_상태_rooms.json'), get('perf-posts.json'),
    get('booking-latest.json'), get('목표공유_결과.json'), get('보고발송_결과.json'),
  ]);
  let logs = [];
  try { logs = await deps.worklog.read({ from: today, to: today }); } catch { logs = []; }
  let scheds = [];
  try { scheds = await deps.schedules(); } catch { scheds = []; }
  const d = new Date(now), toMon = ((8 - d.getDay()) % 7) || 7;
  const mon = dayOf(new Date(d.getFullYear(), d.getMonth(), d.getDate() + toMon).getTime());
  const sun = dayOf(new Date(d.getFullYear(), d.getMonth(), d.getDate() + toMon + 6).getTime());
  const list = Array.isArray(scheds) ? scheds.filter(s => s && typeof s.schedDate === 'string') : [];
  const posts = Array.isArray(perf) ? perf.map(p => p && p.create_at).filter(x => typeof x === 'number') : [];
  let dirty = false;
  try { dirty = deps.ls.getItem('localDirty') === '1'; } catch { dirty = false; }
  return {
    now, today, logs: Array.isArray(logs) ? logs : [],
    beats: { watch: bw && bw.at, rooms: br && br.at },
    perfAt: posts.length ? Math.max(...posts) : null,
    booking: booking && typeof booking === 'object' ? booking : null,
    shareRes, reportRes,
    checkCount: list.filter(s => s.schedDate >= today && s.bk && s.bk.check && !s.bk.confirmed).length,
    nextWeek: { count: list.filter(s => s.schedDate >= mon && s.schedDate <= sun).length, dirty },
    localOnly: !ok,
  };
}

export function renderHome(el, acc) {
  // view(el)는 메뉴를 옮겨도 남는다 → 안쪽 상자를 기준으로 멈추고, 누름도 그 상자에서만 받는다(리스너가 쌓이지 않게)
  el.innerHTML = '<div data-home></div>';
  const box = el.firstChild;
  box.innerHTML = homeHtml(null, acc);
  let busy = false, timer = null, root = null;
  const stop = () => { clearInterval(timer); window.removeEventListener('focus', reload); };
  async function reload() {
    if (!box.isConnected) { stop(); return; }
    if (busy) return;
    busy = true;
    try {
      root = await fs.getRoot().catch(() => null);
      const { localSchedules } = await import('../store/forecast-store.mjs');
      const model = boardModel(await loadBoard({ fs, worklog, schedules: () => localSchedules(), ls: localStorage, now: () => Date.now() }));
      if (box.isConnected) box.innerHTML = homeHtml(model, acc);
    } catch (e) { console.warn('[오늘 할 일] 읽기 실패', e); }
    finally { busy = false; }
  }
  box.addEventListener('click', async e => {
    const b = e.target && e.target.closest && e.target.closest('[data-home-fsallow]');
    if (!b) return;
    const err = box.querySelector('[data-home-err]');
    try {
      // 권한 창은 누른 직후 다른 await보다 먼저(기억해 둔 폴더가 있으면 허용만, 없으면 폴더 고르기)
      const ok = root && root.handle ? await fs.askWrite(root.handle) : !!(await fs.connectRoot());
      if (ok) reload();
    } catch (x) { if (err) { err.textContent = String((x && x.message) || x); err.hidden = false; } }
  });
  timer = setInterval(reload, 60 * 1000);
  window.addEventListener('focus', reload);
  reload();
}
