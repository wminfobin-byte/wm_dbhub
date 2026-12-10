// 이 파일이 하는 일: 계정 목록 맞추기로 이 창 로그인이 풀렸을 때(설계 7장) 어디서 맞췄든 같게 처리한다.
//   이유 글을 남기고 오늘 할 일 주소로 새로 연다(앞 사람 목표 도구 자료가 남지 않게). 로그인 화면이 이유 글을 한 번 보여 준다.
// 읽고 쓰는 저장소 키: sessionStorage hub.loginNote / 부르는 감시 프로그램 파일: 없음
export const NOTE_KEY = 'hub.loginNote';

const env = () => {
  let store = null;
  try { store = window.sessionStorage; } catch (e) { /* 없어도 새로 열기는 함 */ }
  return { store, loc: window.location };
};

// 새로 열기는 바로 일어나지 않는다. 그 사이 화면을 다시 그리면 로그인 화면이 이유 글을 먼저 읽어 지워 버리므로 그리지 않게 알린다
let going = false;
export const restarting = () => going;

// r = syncFolder()·change()의 결과. 새로 열었으면 true
export function restartIfLoggedOut(r, { store, loc } = env()) {
  if (!r || !r.loggedOut) return false;
  going = true;
  try { if (store) store.setItem(NOTE_KEY, r.note || ''); } catch (e) { /* 이유 글 없이 */ }
  loc.replace(loc.pathname + '#/home');
  loc.reload();
  return true;
}

// 로그인 화면이 처음 그릴 때 한 번 읽고 지운다
export function takeLoginNote(store = env().store) {
  try { const n = (store && store.getItem(NOTE_KEY)) || ''; if (store) store.removeItem(NOTE_KEY); return n; } catch (e) { return ''; }
}
