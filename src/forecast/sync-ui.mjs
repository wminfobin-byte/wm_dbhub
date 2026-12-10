// 이 파일이 하는 일: DB 유입 예상 화면(차주 예상·근무현황)이 같이 쓰는 띠 안내·[동기화] 버튼·처음 안내.
//   다른 화면 파일을 통째로 부르지 않게(근무현황을 처음 열 때 차주 예상 화면 코드를 받지 않게) 따로 둔다.
// 읽고 쓰는 저장소 키: localStorage gh_token·localDirty·hub.remoteMode 읽기(버튼 보이기만) / 동기화는 forecast-sync가 함 / [공용폴더 허용]은 wmTargetFS root 권한
// 부르는 감시 프로그램 파일: 없음
import { WRITE_BLOCKED_NOTE, writeBlockedReason, markForecastStale, FOLDER_OFFLINE_NOTE, FOLDER_MISSING_NOTE } from '../store/forecast-store.mjs';
import { syncNow, NO_TOKEN_NOTE, PULL_FAIL_NOTE, PULL_CHANGED_NOTE } from '../store/forecast-sync.mjs';
import { adoptRemote } from '../store/forecast-writer.mjs';
import { syncStorage, remoteMode } from '../store/forecast-remote.mjs';
import { realFs } from '../store/hub-fs.mjs';
import { log } from '../app/session.mjs';

export const SAVE_FAIL = '저장하지 못했습니다. 바뀐 내용은 저장 전으로 되돌렸습니다. 잠시 뒤 다시 눌러 주세요.';

/** 화면 위 안내 띠([data-band]). 빈 글이면 숨김 */
export function band(root, text) {
  const b = root && root.querySelector('[data-band]');
  if (!b) return;
  b.textContent = text || '';
  b.hidden = !text;
}

const storage = () => { try { return globalThis.localStorage || null; } catch { return null; } };
/** [동기화]는 GitHub 토큰이 있는 PC에서만(옛 화면에서 한 번 넣으면 같은 주소라 같이 씀). folder 모드는 토큰 없이 늘. 이 PC 변경이 있으면 ● */
export function syncLabel(st) {
  st = st && syncStorage(st);
  if (!st || !st.getItem('gh_token')) return null;
  return st.getItem('localDirty') === '1' ? '● 동기화' : '동기화';
}
/** 토큰이 없는데(만료돼 지워졌을 수도) 올리지 않은 변경이 있으면 안내 글 */
export function syncHint(st) {
  st = st && syncStorage(st);
  return st && !st.getItem('gh_token') && st.getItem('localDirty') === '1' ? NO_TOKEN_NOTE : null;
}
/** [원격 받기]: 원격 자료를 보여 주는 중(이 PC 자료가 없거나 원격보다 오래됨)일 때만 보인다 */
export function showAdopt(root) {
  const b = root && root.querySelector('[data-adopt]');
  if (!b || b.disabled) return;
  b.hidden = !adoptVisible(writeBlockedReason());
}
/** [원격 받기]를 보일까: 원격 자료를 보여 주는 중·맞춘 적 없음이면 보임. 공용폴더를 못 읽어 잠긴 때는 눌러도 못 받으므로 숨김(QA P7-6 M-4) */
export function adoptVisible(reason) {
  return !!reason && reason !== FOLDER_OFFLINE_NOTE && reason !== FOLDER_MISSING_NOTE;
}
export const REMOTE_EMPTY_NOTE = '원격 예상 데이터가 비어 있어서 받지 않았습니다. 이 PC 자료는 그대로입니다.';
export const ADOPT_CONFIRM = '이 PC에서 바꾼 것 중 아직 올리지 않은 것은 지워집니다. 원격 예상 데이터를 받으시겠습니까?';
export const ADOPTED_NOTE = '원격 예상 데이터를 이 PC에 받았습니다.';
export const SAME_NOTE = '이 PC 예상 데이터가 이미 원격과 같거나 더 새것입니다.';
export const ADOPT_CHANGED_NOTE = PULL_CHANGED_NOTE;
/** 다시 그리기를 그 화면이 아직 떠 있을 때만(받는 사이 다른 메뉴로 가면 그 메뉴를 덮지 않게, QA P7-fix I-1) */
export function liveRedraw(isLive, load, draw) {
  return async () => { if (!isLive()) return; const d = await load(); if (!isLive()) return; await draw(d); };
}
/** [원격 받기] 누름. 이 PC에 올리지 않은 변경이 있으면 먼저 묻는다(옛 [취소]와 같은 뜻). deps.redraw = 받은 뒤 화면 다시 그리기, 나머지는 테스트용 */
export async function clickAdopt(b, cur, deps = {}) {
  const s = cur();
  if (!s || s.busy) return;
  const dirty = deps.dirty || (() => { const st = storage(); return !!st && st.getItem('localDirty') === '1'; });
  const ask = deps.confirm || (m => globalThis.confirm(m));
  if (dirty() && !ask(ADOPT_CONFIRM)) return;
  b.disabled = true; b.textContent = '받는 중…';
  s.busy = true;
  let r = null;
  try { r = await (deps.adopt || adoptRemote)(); }
  catch (err) { console.error(err); band(cur().root, '원격 예상 데이터를 받지 못했습니다: ' + err.message); }
  finally { s.busy = false; b.disabled = false; b.textContent = '원격 받기'; }
  // 받는 동안 busy라 화면이 저장소 바뀜 알림을 버렸다 → 받았으면 누른 화면을 새 자료로 다시 그린다(QA P7-2 I-1)
  if (r === 'adopted' && deps.redraw) { try { await deps.redraw(); } catch (err) { console.error(err); } }
  if (r === 'adopted') { band(cur().root, ADOPTED_NOTE); (deps.log || log)('예상', '데이터 동기화', '원격 받기'); }
  else if (r === 'same') band(cur().root, SAME_NOTE);
  else if (r === 'empty') band(cur().root, REMOTE_EMPTY_NOTE);
  else if (r === 'offline') band(cur().root, PULL_FAIL_NOTE);
  else if (r === 'changed') band(cur().root, ADOPT_CHANGED_NOTE);
  showAdopt(cur().root);
}

// ── [공용폴더 허용](folder 모드): 크롬을 다시 켜면 공용폴더 쓰기 권한이 'prompt'로 돌아간다. 권한은 버튼 누름 안에서만 받을 수 있다 ──
export const FOLDER_ALLOWED_NOTE = '공용폴더 권한을 받았습니다.';
export const FOLDER_DENIED_NOTE = '공용폴더 권한을 받지 못했습니다. 다시 눌러 허용해 주세요.';
const lsOr = st => st || storage();
/** folder 모드에서 권한이 없을 때만 버튼을 보인다(묻지 않음) */
export async function showFolderAllow(root, deps = {}) {
  const b = root && root.querySelector('[data-fsallow]');
  if (!b) return;
  if (remoteMode(lsOr(deps.storage)) !== 'folder') { b.hidden = true; return; }
  let ok = false;
  try { const r = await (deps.fs || realFs).getRoot(); ok = !!r && r.permission === 'granted'; } catch { ok = false; }
  b.hidden = ok;
}
/** 누름: 기억한 폴더면 권한을 묻고, 없으면 폴더를 고르게 한다. 받으면 예상 데이터를 다시 읽고 지금 메뉴를 다시 연다 */
export async function clickFolderAllow(b, cur, deps = {}) {
  if (b.disabled) return; // 빠르게 두 번 눌러도 한 번(QA P7-4 M-4)
  b.disabled = true;
  try {
    const fs = deps.fs || realFs;
    const where = () => (cur && cur() && cur().root) || null;
    const hash = globalThis.location ? globalThis.location.hash : '';
    let ok = false;
    try {
      const r = await fs.getRoot();
      ok = r ? await fs.askWrite(r.handle) : !!(await fs.connectRoot());
    } catch (err) { band(where(), err.message); return; }
    if (!ok) { band(where(), FOLDER_DENIED_NOTE); return; }
    b.hidden = true;
    band(where(), FOLDER_ALLOWED_NOTE);
    await (deps.reload || (async () => {
      // 다시 확인 표시만 하고 지금 메뉴를 다시 연다(여는 길이 공용폴더를 바로 다시 읽음). 구독자 다시 그리기까지 하면 두 번 그린다(QA P7-5 M-8).
      //   그사이 다른 메뉴로 갔으면 그 메뉴는 건드리지 않는다(다음에 열 때 다시 확인 표시로 읽음)
      markForecastStale();
      if (globalThis.dispatchEvent && globalThis.location && globalThis.location.hash === hash) globalThis.dispatchEvent(new Event('hashchange'));
    }))();
  } finally { b.disabled = false; }
}
// 누름은 common.mjs가 문서 전체에서 받아 여기 clickFolderAllow를 부른다(sync-ui를 안 부르는 DB 예상·유입 분석 빈 화면도)

export function showSync(root) {
  showAdopt(root);
  showFolderAllow(root);
  const hint = root && root.querySelector('[data-synchint]');
  if (hint) { const h = syncHint(storage()); hint.hidden = !h; hint.textContent = h || ''; }
  const b = root && root.querySelector('[data-sync]');
  if (!b || b.disabled) return;
  const label = syncLabel(storage());
  b.hidden = !label;
  if (label) b.textContent = label;
}
/** [동기화] 누름. cur() = 지금 화면 {root, busy}(누르는 동안 다시 그려질 수 있어 매번 새로 읽음) */
export async function clickSync(b, cur) {
  const s = cur();
  if (!s || s.busy) return;
  b.disabled = true; b.textContent = '동기화 중…';
  s.busy = true; // 올리는 동안 다른 버튼은 잠금
  let r = 'failed';
  // 데이터는 넘기지 않는다 → syncNow가 저장소를 다시 읽고 올림(다른 창이 막 바꾼 것까지)
  try { r = await syncNow({ auto: false }, { onNote: n => band(cur().root, n) }); }
  catch (err) { console.error(err); band(s.root, '동기화하지 못했습니다: ' + err.message); }
  finally { s.busy = false; }
  if (r === 'pushed') log('예상', '데이터 동기화', '');
  if (r === 'pushed') { b.textContent = '완료'; await new Promise(res => setTimeout(res, 2000)); }
  b.disabled = false;
  showSync(cur().root);
}

/** 화면을 열 때 띄울 안내: 정해 준 안내가 없고 원격 자료로 열었으면 "저장할 수 없음"을 먼저 알린다 */
export function openNote(data, note) {
  return note || (data && data.note) || (data && data.source === 'remote' ? WRITE_BLOCKED_NOTE : '');
}
