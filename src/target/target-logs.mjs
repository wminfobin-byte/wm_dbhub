// 이 파일이 하는 일: 목표 도구 화면이 한 일을 작업 기록에 남긴다(설계 7장). 목표 도구 사본(same-as-old)은 고치지 않고 감싼다.
//   - WMT.fsaccess.writeFile: 쓰기가 끝난 뒤 경로 이름으로 종류를 정한다(결과 파일·설정 올리기·목표 공유·보고 발송·15-1·특수매체)
//   - afBridgeDir: 분배방·톡이즈 요청 파일을 만들 때(확인 창에서 취소하면 여기까지 오지 않음)
//   - navigator.clipboard.writeText: 목표 도구 화면이 보일 때 복사
//   요청 본문·파일 내용은 보지 않는다(사람 이름이 기록에 들어가지 않게).
// 읽고 쓰는 저장소 키: 없음(log 함수가 받음) / 부르는 감시 프로그램 파일: cms_rooms_request.json·cms_tz_request.json 이름만 안다
import { classifyWrite } from '../lib/worklog.mjs';

export const REQ_FILES = { 'cms_rooms_request.json': '분배방 요청', 'cms_tz_request.json': '톡이즈 요청' };

// 폴더 핸들을 그대로 쓰되 getFileHandle(만들기)만 엿본다
function watchDir(d, onCreate) {
  if (!d || typeof d.getFileHandle !== 'function') return d;
  return new Proxy(d, {
    get(t, k) {
      if (k === 'getFileHandle') return (name, o) => { if (o && o.create) onCreate(name); return t.getFileHandle(name, o); };
      const v = t[k];
      return typeof v === 'function' ? v.bind(t) : v;
    },
  });
}

/** 감쌌으면 true, 이미 감싼 창이면 false */
export function hookTargetLogs({ WMT, win, log, menuOf, visible }) {
  if (!win || win.__hubLogs) return false;
  win.__hubLogs = true;
  const say = (action, summary) => { try { log(menuOf(), action, summary); } catch (e) { /* 기록 실패는 일을 막지 않는다 */ } };

  const fsx = WMT && WMT.fsaccess;
  if (fsx && typeof fsx.writeFile === 'function') {
    const orig = fsx.writeFile;
    fsx.writeFile = async function (root, rel) {
      const res = await orig.apply(this, arguments);
      const c = classifyWrite(rel);
      if (c) say(c.action, c.summary);
      return res;
    };
  }

  let how = '';
  const before = (name, fn) => {
    const orig = win[name];
    if (typeof orig !== 'function') return;
    win[name] = function () { fn(...arguments); return orig.apply(this, arguments); };
  };
  before('afRoomRequest', (save, chain) => { how = save ? (chain ? '저장·차례로' : '저장') : '확인만'; });
  before('afTzRequest', mode => { how = mode === 2 ? '저장·순차 분배' : mode ? '저장' : '확인만'; });
  if (typeof win.afBridgeDir === 'function') {
    const orig = win.afBridgeDir;
    win.afBridgeDir = async function () {
      const d = await orig.apply(this, arguments);
      return watchDir(d, name => { if (REQ_FILES[name]) say(REQ_FILES[name], how); });
    };
  }

  const cb = win.navigator && win.navigator.clipboard;
  if (cb && typeof cb.writeText === 'function') {
    const orig = cb.writeText.bind(cb);
    try { cb.writeText = async t => { const r = await orig(t); if (visible()) say('보고 복사', ''); return r; }; } catch (e) { /* 못 감싸면 복사 기록만 빠짐 */ }
  }
  return true;
}
