// 이 파일이 하는 일: 로그인 화면(설계 7장·11-1장). 이 PC에 계정 목록이 있으면 아이디·비밀번호,
//   없으면 「공용폴더에서 계정 받기」를 먼저, 「슈퍼 관리자 만들기」(info_bin 비밀번호 정하기)를 다음에 보인다.
//   비밀번호 확인(PBKDF2)은 버튼을 누를 때만 돈다.
// 읽고 쓰는 저장소 키: hub-auth(localStorage hub.accounts·hub.session), 공용폴더 허브_계정.json(받기·올리기)
// 부르는 감시 프로그램 파일: 없음

const esc = v => String(v == null ? '' : v).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
export const MIN_PW = 8;

function fsLine(fs) {
  if (fs && fs.kind === 'unsupported') return '<p class="hub-muted">이 브라우저는 공용폴더를 연결할 수 없습니다. 크롬이나 엣지에서 열어 주세요.</p>';
  return '';
}

// m = {hasList, fs:{kind:'unsupported'|'none'|'prompt'|'granted'}, err, note, busy}
// 로그인 화면에는 왼쪽 메뉴 막대가 없으므로(hub.css) 카드 맨 위에 허브 이름을 둔다
const BRAND = '<p class="hub-login-brand">WM DB 분배 허브</p>';
// 처음 여는 PC가 공용폴더를 혼자 연결하는 순서(2026-12-10 사용자 요청 — 사람마다 연결해 주러 가지 않게)
const FS_STEPS = '<ol class="hub-steps">'
  + '<li>아래 [공용폴더에서 계정 받기]를 누릅니다.</li>'
  + '<li>폴더 고르는 창에서 Y: 드라이브를 열고 <strong>700_영업관리실</strong>을 한 번만 클릭합니다. 안으로 들어가지 않습니다.</li>'
  + '<li>[폴더 선택]을 누릅니다. 권한을 묻는 창이 뜨면 허용합니다. 「방문할 때마다 허용」이 보이면 그것을 고릅니다.</li>'
  + '</ol><p class="hub-muted">이 PC에서 한 번만 하면 됩니다. 다음부터는 로그인만 합니다.</p>';
export function loginHtml(m) {
  const dis = m.busy ? ' disabled' : '';
  const err = m.err ? '<p class="hub-err" role="alert">' + esc(m.err) + '</p>' : '';
  const note = m.note ? '<p class="hub-muted">' + esc(m.note) + '</p>' : '';
  const canFs = !(m.fs && m.fs.kind === 'unsupported');
  if (m.hasList) {
    return '<div class="hub-card hub-login">' + BRAND + '<h2>로그인</h2>' + err + note
      + '<form data-login="login" autocomplete="on">'
      + '<label>아이디<input name="id" autocomplete="username" required></label>'
      + '<label>비밀번호<input name="pw" type="password" autocomplete="current-password" required></label>'
      + '<button class="hub-btn" type="submit"' + dis + '>로그인</button></form>'
      + (canFs ? '<p class="hub-muted hub-login-sub">다른 PC에서 계정을 새로 만들었다면 <button type="button" class="hub-linkbtn" data-login="fetch"' + dis + '>공용폴더에서 계정 받기</button></p>' : '')
      + fsLine(m.fs) + '</div>';
  }
  return '<div class="hub-card hub-login">' + BRAND + '<h2>처음 여는 PC입니다</h2>' + err + note
    + '<p>이 PC에 계정 목록이 없습니다. 공용폴더(Y: 드라이브 700_영업관리실)에서 계정 목록을 받아 주세요.</p>'
    + (canFs ? FS_STEPS + '<p><button type="button" class="hub-btn" data-login="fetch"' + dis + '>공용폴더에서 계정 받기</button></p>' : fsLine(m.fs))
    + '<details class="hub-login-first"><summary>허브를 처음 쓰는 경우에만: 슈퍼 관리자 만들기</summary>'
    + '<p class="hub-muted">공용폴더에 계정 목록이 없을 때만 씁니다. 공용폴더에 목록이 있으면 나중에 연결할 때 그 목록으로 바뀝니다.</p>'
    + '<form data-login="super"><label>info_bin 비밀번호(' + MIN_PW + '자 이상)<input name="pw" type="password" autocomplete="new-password" required></label>'
    + '<label>한 번 더<input name="pw2" type="password" autocomplete="new-password" required></label>'
    + '<button class="hub-btn" type="submit"' + dis + '>슈퍼 관리자 만들기</button></form></details></div>';
}

// deps = {auth, fs, log, onDone, note(처음 보일 안내, 예: 다른 곳에서 바뀌어 로그아웃된 이유)}
export function renderLogin(el, deps) {
  const { auth, fs } = deps;
  const m = { hasList: auth.hasList(), fs: { kind: fs.supported() ? 'none' : 'unsupported' }, err: '', note: deps.note || '', busy: false };
  const paint = () => { m.hasList = auth.hasList(); el.innerHTML = loginHtml(m); const f = el.querySelector('input'); if (f && !m.busy) f.focus(); };
  const run = async fn => {
    if (m.busy) return;
    m.busy = true; m.err = ''; paint();
    try { await fn(); } catch (e) { m.err = (e && e.message) || String(e); } finally { m.busy = false; }
    if (el.isConnected !== false) paint();
  };
  el.onsubmit = e => {
    e.preventDefault();
    const form = e.target, kind = form.dataset.login;
    const v = n => (form.elements[n] ? form.elements[n].value : '');
    if (kind === 'login') run(async () => { const acc = await auth.login(v('id'), v('pw')); deps.log('로그인', '로그인', ''); deps.onDone(acc); });
    if (kind === 'super') run(async () => {
      if (v('pw').length < MIN_PW) throw new Error('비밀번호는 ' + MIN_PW + '자 이상으로 정해 주세요.');
      if (v('pw') !== v('pw2')) throw new Error('두 비밀번호가 다릅니다.');
      await auth.createSuper(v('pw'));
      const acc = await auth.login('info_bin', v('pw'));
      deps.log('로그인', '계정 바꿈', '슈퍼 관리자 만듦');
      deps.onDone(acc);
    });
  };
  el.onclick = e => {
    const b = e.target.closest && e.target.closest('[data-login="fetch"]');
    if (!b) return;
    run(async () => {
      let r = await fs.getRoot();
      if (!r) { const h = await fs.connectRoot(); if (!h) return; }
      const s = await auth.syncFolder({ ask: true });
      if (s.state === 'prompt') throw new Error('공용폴더 권한을 받지 못했습니다. 다시 눌러 허용해 주세요.');
      m.note = s.note || (auth.hasList() ? '공용폴더에서 계정 목록을 받았습니다. 로그인해 주세요.' : '공용폴더에도 계정 목록이 없습니다. 처음 쓰는 경우라면 슈퍼 관리자를 만들어 주세요.');
    });
  };
  paint();
}
