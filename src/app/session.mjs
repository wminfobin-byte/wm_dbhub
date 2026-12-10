// 이 파일이 하는 일: 이 창의 로그인(auth)과 작업 기록(worklog)을 하나씩 만들어 나눠 쓴다.
//   log(menu, action, summary)는 동기로 대기열에 넣고, 쉬는 틈에 공용폴더로 올린다(쓰기 허용이 이미 있을 때만).
// 읽고 쓰는 저장소 키: hub-auth·worklog-store를 보라 / 부르는 감시 프로그램 파일: 없음
import { makeAuth } from '../store/hub-auth.mjs';
import { makeWorklog } from '../store/worklog-store.mjs';
import { realFs } from '../store/hub-fs.mjs';

const ls = (() => { try { return window.localStorage; } catch (e) { return null; } })() || { getItem: () => null, setItem() {}, removeItem() {} };
export const fs = realFs;
export const auth = makeAuth({ ls, fs });
export const worklog = makeWorklog({ ls, fs, auth });

let timer = null;
export function flushSoon() {
  clearTimeout(timer);
  timer = setTimeout(() => {
    const go = () => worklog.flush().catch(e => console.warn('작업 기록을 올리지 못했습니다', e));
    if (typeof requestIdleCallback === 'function') requestIdleCallback(go, { timeout: 5000 }); else go();
  }, 1500);
}

export function log(menu, action, summary) {
  try { const e = worklog.log(menu, action, summary); if (e) flushSoon(); return e; }
  catch (e) { console.warn('작업 기록을 남기지 못했습니다', e); return null; }
}
