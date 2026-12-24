// 이 파일이 하는 일: 설정 › 계정 관리(설계 7장, 슈퍼 관리자만). 계정 만들기·지우기·비밀번호 초기화·메뉴 권한 주기,
//   작업 기록 보기(날짜·계정·종류로 거르기). 계정 목록은 이 브라우저에 먼저 저장하고 공용폴더 허브_계정.json에 올린다.
// 읽고 쓰는 저장소 키: hub-auth(hub.accounts), worklog-store(hub.logQueue), 공용폴더 허브_계정.json·작업기록/*.jsonl
// 부르는 감시 프로그램 파일: 없음
import { ROUTES, GROUPS } from './routes.mjs';
import { MENU_IDS, EXTRA_PERMS, BUNDLES, SUPER_ID, validId, makeAccount } from '../lib/accounts.mjs';
import { ACTIONS, dayOf } from '../lib/worklog.mjs';
import { auth, worklog, fs, log } from './session.mjs';
import { MIN_PW } from './login.mjs';
import { restartIfLoggedOut, restarting } from './relogin.mjs';

export const BYPASS_NOTE = '화면에서만 숨기는 권한이라 코드를 아는 사람은 우회할 수 있습니다. 실제로 막아야 하는 일은 공용폴더 권한·CMS 계정·감시 프로그램이 막습니다.';
const MENU = '계정 관리';
const esc = v => String(v == null ? '' : v).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const day = t => (t ? dayOf(t) : '');
const hm = t => { const d = new Date(t); return String(d.getHours()).padStart(2, '0') + ':' + String(d.getMinutes()).padStart(2, '0'); };

export function permIds(bundle) {
  if (bundle === 'deputy') return BUNDLES.deputy.slice();
  if (bundle === 'all') return BUNDLES.all.slice();
  return [];
}

function fsHtml(m) {
  const k = m.fs && m.fs.kind;
  let s;
  if (k === 'unsupported') s = '<span class="hub-muted">이 브라우저는 공용폴더를 연결할 수 없습니다. 크롬이나 엣지에서 열어 주세요.</span>';
  else if (k === 'granted') s = '<span class="acc-ok">공용폴더 연결됨</span>';
  else if (k === 'prompt') s = '<span>공용폴더 권한이 필요합니다.</span> <button type="button" class="hub-btn hub-btn-soft" data-acc="allow">권한 허용</button>';
  else s = '<span>공용폴더가 연결되어 있지 않습니다.</span> <button type="button" class="hub-btn hub-btn-soft" data-acc="connect">공용폴더 연결</button>';
  return '<p class="acc-fs">' + s + (m.pending ? ' <span class="acc-warn">이 PC에서 고친 계정 목록을 아직 공용폴더에 올리지 않았습니다.</span>' : '') + '</p>';
}

function permHtml(acc, dis, routes = ROUTES) {
  const have = new Set(acc.menus || []);
  const box = r => '<label class="acc-chk"><input type="checkbox" name="perm" value="' + esc(r.id) + '"' + (have.has(r.id) ? ' checked' : '') + '>' + esc(r.label) + '</label>';
  // 메뉴 아닌 권한은 under 메뉴 줄 바로 아래에, 그 메뉴 줄이 없으면 목록 맨 끝에 그린다
  const mine = routes.filter(r => r.id !== 's-accounts');
  const extraOf = id => EXTRA_PERMS.filter(p => p.under === id);
  const placed = new Set(mine.flatMap(r => extraOf(r.id).map(p => p.id)));
  const boxes = r => box(r) + extraOf(r.id).map(box).join('');
  const rest = EXTRA_PERMS.filter(p => !placed.has(p.id));
  const rows = [['', mine.filter(r => !r.group)], ...GROUPS.map(g => [g.label, mine.filter(r => r.group === g.id)])]
    .filter(([, list]) => list.length)
    .map(([label, list]) => '<div class="acc-perm-row"><span class="acc-perm-g">' + esc(label || '기본') + '</span>' + list.map(boxes).join('') + '</div>').join('')
    + (rest.length ? '<div class="acc-perm-row"><span class="acc-perm-g">기능</span>' + rest.map(box).join('') + '</div>' : '');
  return '<form class="acc-edit" data-acc-form="perm" data-id="' + esc(acc.id) + '"><h3>' + esc(acc.id) + ' 메뉴 권한</h3>'
    + '<p class="acc-bundles"><button type="button" class="hub-btn hub-btn-soft" data-bundle="deputy">대무자용</button>'
    + '<button type="button" class="hub-btn hub-btn-soft" data-bundle="all">전체</button>'
    + '<button type="button" class="hub-btn hub-btn-soft" data-bundle="none">모두 끄기</button></p>'
    + rows
    + '<p><button class="hub-btn" type="submit"' + dis + '>저장</button> <button type="button" class="hub-linkbtn" data-acc="close">닫기</button></p></form>';
}

function resetHtml(acc, dis) {
  return '<form class="acc-edit" data-acc-form="reset" data-id="' + esc(acc.id) + '"><h3>' + esc(acc.id) + ' 비밀번호 초기화</h3>'
    + '<label>새 비밀번호(' + MIN_PW + '자 이상)<input name="pw" type="password" autocomplete="new-password" required></label>'
    + '<label class="acc-check"><input name="must" type="checkbox" checked> 다음 로그인 때 본인이 비밀번호를 바꾸게 하기</label>'
    + '<p class="hub-muted">새 비밀번호를 그 사람에게 직접 알려 주세요.</p>'
    + '<p><button class="hub-btn" type="submit"' + dis + '>초기화</button> <button type="button" class="hub-linkbtn" data-acc="close">닫기</button></p></form>';
}

// m = {me, accounts, fs:{kind}, pending, editing:{id, mode:'perm'|'reset'}|null, note, err, busy}
export function accountsHtml(m) {
  const dis = m.busy ? ' disabled' : '';
  const rows = m.accounts.map(a => {
    const isSuper = a.id === SUPER_ID || a.super;
    const menus = isSuper ? '전체(슈퍼 관리자)' : (a.menus || []).filter(id => MENU_IDS.includes(id)).length + '개';   // 「재콜 설정 바꾸기」 같은 추가 권한은 메뉴가 아니라 세지 않는다
    const btns = (isSuper ? '' : '<button type="button" class="hub-linkbtn" data-acc="perm" data-id="' + esc(a.id) + '"' + dis + '>메뉴 권한</button>')
      + '<button type="button" class="hub-linkbtn" data-acc="reset" data-id="' + esc(a.id) + '"' + dis + '>비밀번호 초기화</button>'
      + (isSuper ? '' : '<button type="button" class="hub-linkbtn" data-acc="must" data-id="' + esc(a.id) + '"' + dis + '>' + (a.mustChange ? '비밀번호 바꾸기 요청 취소' : '다음 로그인 때 비밀번호 바꾸게') + '</button>')
      + (isSuper ? '' : '<button type="button" class="hub-linkbtn acc-del" data-acc="del" data-id="' + esc(a.id) + '"' + dis + '>지우기</button>');
    return '<tr><td>' + esc(a.id) + (a.mustChange ? ' <span class="acc-tag">비밀번호 바꾸기 대기</span>' : '') + '</td><td>' + esc(a.name) + '</td><td>' + esc(menus) + '</td><td>' + esc(day(a.createdAt)) + '</td><td class="acc-btns">' + btns + '</td></tr>';
  }).join('');
  const ed = m.editing && m.accounts.find(a => a.id === m.editing.id);
  const edit = ed ? (m.editing.mode === 'reset' ? resetHtml(ed, dis) : permHtml(ed, dis, m.routes || ROUTES)) : '';
  return '<div class="hub-card acc-card"><h2>계정 관리</h2>'
    + (m.err ? '<p class="hub-err" role="alert">' + esc(m.err) + '</p>' : '') + (m.note ? '<p class="acc-ok" role="status">' + esc(m.note) + '</p>' : '')
    + fsHtml(m)
    + '<table class="acc-table"><thead><tr><th>아이디</th><th>이름</th><th>볼 수 있는 메뉴</th><th>만든 날</th><th></th></tr></thead><tbody>' + rows + '</tbody></table>'
    + edit
    + '<form class="acc-new" data-acc-form="create"><h3>새 계정</h3>'
    + '<label>아이디(영어 소문자·숫자·밑줄)<input name="id" autocomplete="off" required></label>'
    + '<label>이름<input name="name" autocomplete="off" required></label>'
    + '<label>임시 비밀번호(' + MIN_PW + '자 이상)<input name="pw" type="password" autocomplete="new-password" required></label>'
    + '<button class="hub-btn" type="submit"' + dis + '>만들기</button>'
    + '<p class="hub-muted">새 계정은 「대무자용」 메뉴로 만듭니다. 바꾸려면 [메뉴 권한]을 눌러 주세요. 첫 로그인 때 본인이 비밀번호를 바꾸는 화면이 나옵니다.</p></form>'
    + '<p class="hub-muted acc-bypass">' + esc(BYPASS_NOTE) + '</p></div>';
}

// m = {from, to, user, action, users, list, fs:{kind}, loading, err}
export function logsHtml(m) {
  const opt = (v, label, sel) => '<option value="' + esc(v) + '"' + (sel ? ' selected' : '') + '>' + esc(label) + '</option>';
  const users = ['<option value="">모든 계정</option>', ...(m.users || []).map(u => opt(u, u, u === m.user))].join('');
  const acts = ['<option value="">모든 종류</option>', ...ACTIONS.map(a => opt(a, a, a === m.action))].join('');
  const list = (m.list || []).slice().sort((a, b) => a.at - b.at);
  const body = m.loading ? '<p class="hub-muted">읽는 중…</p>'
    : list.length ? '<table class="acc-table"><thead><tr><th>시각</th><th>계정</th><th>메뉴</th><th>종류</th><th>내용</th></tr></thead><tbody>'
      + list.map(e => '<tr><td>' + esc(day(e.at).slice(5) + ' ' + hm(e.at)) + '</td><td>' + esc(e.user) + '</td><td>' + esc(e.menu) + '</td><td>' + esc(e.action) + '</td><td>' + esc(e.summary)
        + (e.pending ? ' <span class="acc-warn">아직 안 올림</span>' : '') + '</td></tr>').join('') + '</tbody></table>'
      : '<p class="hub-muted">이 조건으로 남은 기록이 없습니다.</p>';
  const fsNote = m.fs && m.fs.kind !== 'granted' ? '<p class="acc-warn">공용폴더 권한이 없어 이 PC에서 아직 안 올린 기록만 보입니다. 위에서 [권한 허용]을 눌러 주세요.</p>' : '';
  return '<div class="hub-card acc-card"><h2>작업 기록</h2>' + (m.err ? '<p class="hub-err">' + esc(m.err) + '</p>' : '') + fsNote
    + '<form class="acc-filter" data-log="filter">'
    + '<label>시작<input type="date" name="from" value="' + esc(m.from) + '"></label>'
    + '<label>끝<input type="date" name="to" value="' + esc(m.to) + '"></label>'
    + '<label>계정<select name="user">' + users + '</select></label>'
    + '<label>종류<select name="action">' + acts + '</select></label>'
    + '<button class="hub-btn" type="submit">보기</button></form>' + body + '</div>';
}

async function fsKind() {
  if (!fs.supported()) return 'unsupported';
  const r = await fs.getRoot();
  return r ? r.permission : 'none';
}

export async function render(view, { onChange } = {}) {
  const today = dayOf(Date.now());
  const weekAgo = dayOf(Date.now() - 6 * 86400000);
  const st = { editing: null, note: '', err: '', busy: false, fs: { kind: 'none' } };
  const lg = { from: weekAgo, to: today, user: '', action: '', list: [], loading: true, err: '' };
  const top = document.createElement('div'), bottom = document.createElement('div');
  view.replaceChildren(top, bottom);
  const model = () => ({ ...st, me: (auth.current() || {}).id, accounts: auth.list(), pending: auth.pending() });
  const paint = () => { top.innerHTML = accountsHtml(model()); };
  const paintLogs = () => { bottom.innerHTML = logsHtml({ ...lg, users: auth.list().map(a => a.id), fs: st.fs }); };
  const loadLogs = async () => {
    lg.loading = true; paintLogs();
    try { lg.list = (await worklog.read({ from: lg.from, to: lg.to })).filter(e => (!lg.user || e.user === lg.user) && (!lg.action || e.action === lg.action)); lg.err = ''; }
    catch (e) { lg.list = []; lg.err = '작업 기록을 읽지 못했습니다: ' + (e && e.message || e); }
    lg.loading = false; paintLogs();
  };
  const run = async fn => {
    if (st.busy) return;
    st.busy = true; st.err = ''; st.note = ''; paint();
    try { await fn(); } catch (e) { st.err = (e && e.message) || String(e); }
    if (restarting()) return; // 새로 여는 중이면 그리지 않음(이유 글은 새로 연 로그인 화면에)
    st.busy = false; st.fs.kind = await fsKind().catch(() => 'none'); paint();
    if (onChange) onChange();
  };
  const saved = (r, text) => {
    if (restartIfLoggedOut(r)) return; // 맞추다 이 계정 로그인이 풀렸으면 새로 열어 로그인 화면으로(최종 리뷰 I-1)
    st.note = text + (r && r.state === 'pushed' ? ' 공용폴더에도 올렸습니다.' : r && r.note ? ' ' + r.note : r && r.state === 'prompt' ? ' 공용폴더 권한이 없어 이 PC에만 저장했습니다.' : '');
  };

  top.addEventListener('click', e => {
    const b = e.target.closest && e.target.closest('[data-acc],[data-bundle]');
    if (!b || b.disabled) return;
    if (b.dataset.bundle) {
      const want = new Set(permIds(b.dataset.bundle));
      for (const c of top.querySelectorAll('input[name="perm"]')) c.checked = want.has(c.value);
      return;
    }
    const act = b.dataset.acc, id = b.dataset.id;
    if (act === 'perm' || act === 'reset') { st.editing = { id, mode: act }; st.note = ''; st.err = ''; paint(); return; }
    if (act === 'close') { st.editing = null; paint(); return; }
    if (act === 'must') {
      const on = !(auth.find(id) || {}).mustChange;
      run(async () => { const r = await auth.change(list => { const a = list.find(x => x.id === id); if (a) { if (on) a.mustChange = true; else delete a.mustChange; } }); log(MENU, '계정 바꿈', id + (on ? ' 다음 로그인 때 비밀번호 바꾸기' : ' 비밀번호 바꾸기 요청 취소')); saved(r, on ? id + '은(는) 다음 로그인 때 비밀번호 바꾸기 화면이 나옵니다.' : id + '의 비밀번호 바꾸기 요청을 취소했습니다.'); });
      return;
    }
    if (act === 'del') {
      if (!confirm(id + ' 계정을 지우시겠습니까? 그 사람은 다음에 열 때 로그아웃됩니다.')) return;
      run(async () => { const r = await auth.change(list => { const i = list.findIndex(a => a.id === id); if (i >= 0) list.splice(i, 1); }); log(MENU, '계정 바꿈', id + ' 지움'); st.editing = null; saved(r, id + ' 계정을 지웠습니다.'); });
      return;
    }
    if (act === 'connect') { run(async () => { if (await fs.connectRoot()) { const r = await auth.syncFolder({ ask: true }); saved(r, '공용폴더를 연결했습니다.'); worklog.flush().catch(() => {}); } }).then(loadLogs); return; }
    if (act === 'allow') { run(async () => { const r = await auth.syncFolder({ ask: true }); if (r.state === 'prompt') throw new Error('공용폴더 권한을 받지 못했습니다.'); saved(r, '공용폴더 권한을 받았습니다.'); await worklog.flush(); }).then(loadLogs); }
  });

  top.addEventListener('submit', e => {
    e.preventDefault();
    const f = e.target, kind = f.dataset.accForm, v = n => (f.elements[n] ? f.elements[n].value : '');
    if (kind === 'perm') {
      const id = f.dataset.id;
      const menus = [...f.querySelectorAll('input[name="perm"]:checked')].map(c => c.value);
      run(async () => { const r = await auth.change(list => { const a = list.find(x => x.id === id); if (a) a.menus = menus; }); log(MENU, '계정 바꿈', id + ' 메뉴 ' + menus.length + '개'); st.editing = null; saved(r, id + ' 메뉴 권한을 저장했습니다.'); });
    }
    if (kind === 'reset') {
      const id = f.dataset.id, pw = v('pw'), must = !!(f.elements.must && f.elements.must.checked);
      run(async () => {
        if (pw.length < MIN_PW) throw new Error('비밀번호는 ' + MIN_PW + '자 이상으로 정해 주세요.');
        const fresh = await makeAccount({ id, name: '', pw, now: 0 });
        const r = await auth.change(list => { const a = list.find(x => x.id === id); if (a) { a.salt = fresh.salt; a.hash = fresh.hash; a.iter = fresh.iter; if (must && !a.super) a.mustChange = true; else delete a.mustChange; } });
        log(MENU, '계정 바꿈', id + ' 비밀번호 초기화'); st.editing = null; saved(r, id + ' 비밀번호를 바꿨습니다.' + (must && id !== SUPER_ID ? ' 다음 로그인 때 본인이 바꾸게 했습니다.' : ''));
      });
    }
    if (kind === 'create') {
      const id = v('id').trim(), name = v('name').trim(), pw = v('pw');
      run(async () => {
        if (!validId(id)) throw new Error('아이디는 영어 소문자·숫자·밑줄로 2~20자여야 합니다.');
        if (auth.find(id)) throw new Error(id + ' 계정이 이미 있습니다.');
        if (!name) throw new Error('이름을 적어 주세요.');
        if (pw.length < MIN_PW) throw new Error('비밀번호는 ' + MIN_PW + '자 이상으로 정해 주세요.');
        const acc = await makeAccount({ id, name, pw, menus: BUNDLES.deputy, now: Date.now() });
        acc.mustChange = true;   // 임시 비밀번호 → 첫 로그인 때 본인이 바꾼다(2026-12-24)
        const r = await auth.change(list => { list.push(acc); });
        log(MENU, '계정 바꿈', id + ' 만듦');
        saved(r, id + ' 계정을 만들었습니다.');
        f.reset();
      });
    }
  });

  bottom.addEventListener('submit', e => {
    e.preventDefault();
    const f = e.target;
    lg.from = f.elements.from.value || weekAgo; lg.to = f.elements.to.value || today;
    lg.user = f.elements.user.value; lg.action = f.elements.action.value;
    loadLogs();
  });

  st.fs.kind = await fsKind().catch(() => 'none');
  paint();
  paintLogs();
  loadLogs();
}
