// 이 파일이 하는 일: 로그인(설계 7장·11-1장). 이 브라우저에 받아 둔 계정 목록과 세션을 읽고(동기, 첫 화면을 늦추지 않음),
//   로그인 버튼을 누를 때만 비밀번호를 확인한다(PBKDF2). 계정 목록은 공용폴더 _자동백업/허브_계정.json과 맞춘다(mergeFiles 규칙).
//   공용폴더 권한은 여기서 묻지 않는다. 묻는 것은 화면 버튼(hub-fs.askWrite)이 한다.
// 읽고 쓰는 저장소 키: localStorage hub.accounts({file, baseRev, dirty}), hub.session({id, h, at}), wmt.shareBy(비어 있을 때만 이름)
//   공용폴더 00 DB_분배/_자동백업/허브_계정.json / 부르는 감시 프로그램 파일: 없음
import { SUPER_ID, ACCOUNTS_PATH, ITER, emptyFile, parseFile, withChange, makeAccount, verifyPassword, mergeFiles } from '../lib/accounts.mjs';

export const WRONG_NOTE = '아이디 또는 비밀번호가 맞지 않습니다.';
export const NEED_SUPER_NOTE = '계정 목록은 슈퍼 관리자로 로그인한 뒤 고칠 수 있습니다.';
export const LOGGED_OUT_NOTE = '다른 곳에서 비밀번호가 바뀌었거나 계정이 지워져 로그아웃했습니다. 다시 로그인해 주세요.';
export const LOCAL_DROPPED_NOTE = '공용폴더에 이미 계정 목록이 있어서 이 PC에서 만든 계정 목록은 쓰지 않습니다. 공용폴더 목록의 아이디로 로그인해 주세요. 이 PC에서 만든 계정이 필요하면 다시 만들어 주세요.';
export const OWN_FOLDER_NOTE = '공용폴더에 올리지 못해 새 비밀번호를 저장하지 않았습니다. 공용폴더 권한을 허용한 뒤 다시 눌러 주세요(다른 PC에서도 같은 비밀번호로 로그인하려면 공용폴더에 올라가야 합니다).';
export const DROPPED_NOTE = '다른 곳에서 바뀐 계정 목록을 받았습니다. 이 PC에서 고친 내용은 다시 해 주세요.';
const K_LIST = 'hub.accounts', K_SESSION = 'hub.session';

export function makeAuth({ ls, fs, now = () => Date.now(), iter = ITER, win = (typeof window !== 'undefined' ? window : {}) } = {}) {
  const readJson = k => { try { const t = ls.getItem(k); return t ? JSON.parse(t) : null; } catch (e) { return null; } };
  const writeJson = (k, v) => { try { ls.setItem(k, JSON.stringify(v)); } catch (e) { /* 저장 못 하면 이번 창만 */ } };
  const state = () => readJson(K_LIST);
  const list = () => { const s = state(); return (s && s.file && Array.isArray(s.file.accounts)) ? s.file.accounts : []; };
  const find = id => list().find(a => a.id === id) || null;

  // 세션 = {id, h(로그인할 때의 비밀번호 해시)}. 목록의 해시와 다르면(다른 곳에서 비밀번호가 바뀌었거나,
  // 새 PC에서 만든 슈퍼 관리자가 공용폴더 목록으로 바뀜) 로그인이 풀린다(QA P6-1 I-1).
  function current() {
    const s = readJson(K_SESSION);
    const acc = s && s.id ? find(s.id) : null;
    return acc && s.h && acc.hash === s.h ? acc : null;
  }
  const setUser = acc => { try { win.authUser = acc ? { id: acc.id, name: acc.name || '', super: !!acc.super } : null; } catch (e) { /* 읽기 전용 창 */ } };
  setUser(current());

  async function login(id, pw) {
    const acc = find(String(id || '').trim());
    if (!acc || !(await verifyPassword(acc, pw))) throw new Error(WRONG_NOTE);
    writeJson(K_SESSION, { id: acc.id, h: acc.hash, at: now() });
    setUser(acc);
    try { if (acc.name && !ls.getItem('wmt.shareBy')) ls.setItem('wmt.shareBy', acc.name); } catch (e) { /* 없어도 됨 */ }
    return acc;
  }
  function logout() { try { ls.removeItem(K_SESSION); } catch (e) { /* 이미 없음 */ } setUser(null); }

  async function createSuper(pw) {
    if (list().length) throw new Error('이미 계정 목록이 있습니다. 공용폴더 목록을 쓰거나 관리자에게 물어 주세요.');
    const acc = await makeAccount({ id: SUPER_ID, name: '관리자', pw, now: now() }, iter);
    const file = withChange(emptyFile(), l => { l.push(acc); }, { by: SUPER_ID, now: now() });
    writeJson(K_LIST, { file, baseRev: null, dirty: true });
    return acc;
  }

  // 공용폴더와 맞추기. ask=true면 버튼 클릭 안에서 쓰기 허용을 묻는다.
  // prevH = change()가 자기 비밀번호를 바꾸기 전 세션 지문. 바꾼 것이 밀려(dropped) 목록이 옛 해시로 돌아가면 그 세션을 이어 간다.
  async function syncFolder({ ask = false, prevH = null } = {}) {
    const r = fs && await fs.getRoot();
    if (!r) return { state: 'none' };
    if (r.permission !== 'granted') {
      if (!ask || !(await fs.askWrite(r.handle))) return { state: 'prompt' };
    }
    let remote = null;
    const text = await fs.readText(r.handle, ACCOUNTS_PATH);
    if (text != null) remote = parseFile(text);
    const local = state();
    const d = mergeFiles(local, remote);
    let out = { state: 'ok' };
    if (d.use === 'remote') {
      writeJson(K_LIST, { file: remote, baseRev: remote.rev, dirty: false });
      if (d.dropped) out = { state: 'dropped', note: local && local.baseRev == null ? LOCAL_DROPPED_NOTE : DROPPED_NOTE };
    } else if (d.push) {
      await fs.writeText(r.handle, ACCOUNTS_PATH, JSON.stringify(local.file, null, 1));
      writeJson(K_LIST, { file: local.file, baseRev: local.file.rev, dirty: false });
      out = { state: 'pushed' };
    }
    const s = readJson(K_SESSION);
    if (s && s.id && !current()) {
      const acc = prevH ? find(s.id) : null;
      if (acc && acc.hash === prevH) writeJson(K_SESSION, { ...s, h: prevH });
      else {
        logout();
        const note = out.note === LOCAL_DROPPED_NOTE ? out.note : out.note ? out.note + ' 다시 로그인해 주세요.' : LOGGED_OUT_NOTE;
        return { ...out, loggedOut: true, note };
      }
    }
    setUser(current());
    return out;
  }

  // 목록 고치기: 이 브라우저에 먼저 저장(dirty), 그다음 공용폴더에 올려 본다. 올리지 못해도 오류를 던지지 않는다.
  async function change(fn, { by } = {}) {
    const me = current();
    if (!me || !me.super) throw new Error(NEED_SUPER_NOTE);
    const s = state();
    const file = withChange(s && s.file, fn, { by: by || (current() || {}).id || '', now: now() });
    writeJson(K_LIST, { file, baseRev: s ? s.baseRev : null, dirty: true });
    // 자기 비밀번호를 바꿨으면 이 창 로그인은 이어 간다
    const mine = file.accounts.find(x => x.id === me.id);
    if (mine && mine.hash !== me.hash) { const ss = readJson(K_SESSION) || {}; writeJson(K_SESSION, { ...ss, h: mine.hash }); }
    try { return await syncFolder({ prevH: me.hash }); }
    catch (e) { return { state: 'error', note: '공용폴더에 올리지 못했습니다(' + (e && e.message || e) + '). 이 PC에는 저장했습니다.' }; }
  }

  // 본인 비밀번호 바꾸기(2026-12-24 사용자: 관리자가 정한 초기 비밀번호를 다음 로그인 때 본인이 바꾼다). 슈퍼 관리자가 아니어도 자기 줄만 고친다.
  //   공용폴더 최신 목록을 먼저 받고(다른 PC 변경을 덮지 않게) 바꾼 뒤 바로 올린다. 올리지 못하면 저장하지 않는다(PC마다 비밀번호가 달라지지 않게).
  async function changeOwn(oldPw, newPw) {
    const me = current();
    if (!me) throw new Error('로그인이 풀렸습니다. 다시 로그인해 주세요.');
    if (!(await verifyPassword(me, oldPw))) throw new Error('지금 비밀번호가 맞지 않습니다.');
    const r = fs && await fs.getRoot();
    if (!r || !(await fs.askWrite(r.handle))) throw new Error(OWN_FOLDER_NOTE);
    const pre = await syncFolder({ ask: true });
    if (pre.state === 'prompt' || pre.state === 'none') throw new Error(OWN_FOLDER_NOTE);
    if (pre.loggedOut) throw new Error(pre.note || LOGGED_OUT_NOTE);
    const before = state();
    const fresh = await makeAccount({ id: me.id, name: '', pw: newPw, now: 0 }, iter);
    const file = withChange(before && before.file, l => { const a = l.find(x => x.id === me.id); if (a) { a.salt = fresh.salt; a.hash = fresh.hash; a.iter = fresh.iter; delete a.mustChange; a.pwChangedAt = now(); } }, { by: me.id, now: now() });
    writeJson(K_LIST, { file, baseRev: before ? before.baseRev : null, dirty: true });
    const ss = readJson(K_SESSION) || {}; const mine = file.accounts.find(x => x.id === me.id);
    writeJson(K_SESSION, { ...ss, h: mine.hash });
    let out;
    try { out = await syncFolder({ prevH: me.hash }); } catch (e) { out = { state: 'error' }; }
    if (out.state !== 'pushed') {   // 올리지 못함 → 되돌린다
      writeJson(K_LIST, before); writeJson(K_SESSION, { ...ss, h: me.hash }); setUser(current());
      throw new Error(OWN_FOLDER_NOTE);
    }
    setUser(current());
    return current();
  }

  const pending = () => !!(state() || {}).dirty;
  const hasList = () => list().length > 0;
  return { current, login, logout, createSuper, syncFolder, change, changeOwn, list, find, pending, hasList };
}
