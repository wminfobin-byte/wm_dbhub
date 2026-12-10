// 이 파일이 하는 일: 차주 예상 [동기화]와 5분 자동 동기화. 옛 saveToGitHub를 엔진에서 원문 그대로 돌려 옛 화면과 같은 data.json을 올린다.
//   옛 5분 타이머와 같은 규칙: 이 PC 변경이 있으면 올리고(원격이 더 새것이면 자동은 쉼), 없으면 원격 시각만 보고 더 새것이면 다시 읽는다.
//   옛 탭이 살아 있으면(BroadcastChannel 2분 안 소식) 자동은 쉰다 — 옛 탭도 5분마다 올리므로 두 곳이 번갈아 올리지 않게.
//   옛 [취소](원격 받기)·loadFromJSON 자리에서는 원격을 이 PC에 받는다(adoptRemote, 7단계).
// 읽고 쓰는 저장소 키: localStorage gh_token(읽기), lastSyncTime·localDirty(옛 함수가 씀), hub.remoteMode / 바꾸는 날 전 GitHub wminfobin-byte/wmdbpick data.json, 뒤 공용폴더 _자동백업/예상_데이터.json(올림)
// 부르는 감시 프로그램 파일: 없음
import { formatDate } from '../lib/forecast-core.mjs';
import { loadForecast, markForecastStale, refreshForecast, oldTabAlive, writeCount, remoteSyncTs, NO_SYNC_TS_NOTE, forecastUnchecked } from './forecast-store.mjs';
import { remoteFetch, syncStorage, remoteMode } from './forecast-remote.mjs';
import { realFs } from './hub-fs.mjs';
import { adoptRemote } from './forecast-writer.mjs';

export const AUTO_SYNC_MS = 5 * 60 * 1000;
export const PULLED_NOTE = '원격의 더 새 예상 데이터를 이 PC에 받았습니다. 이 PC에서 바꾼 것 중 올리지 않은 것은 지워졌습니다.';
export const PULL_FAIL_NOTE = '원격 예상 데이터를 받지 못했습니다. 연결을 확인하고 [원격 받기]를 눌러 주세요.';
export const SYNC_REMOTE_NOTE = '이 PC의 예상 데이터가 원격보다 오래됐거나 없어서 올리지 않았습니다. [원격 받기]를 눌러 최신 데이터를 받은 뒤 다시 해 주세요.';
export const FOLDER_CONNECT_NOTE = '공용폴더 권한이 없어서 예상 데이터를 올리거나 받을 수 없습니다. [공용폴더 허용]을 눌러 주세요.';
export { NO_SYNC_TS_NOTE };
export const PULL_CHANGED_NOTE = '받는 사이 이 PC에서 저장한 것이 있어서 원격 예상 데이터를 받지 않았습니다. 다시 눌러 주세요.';
export const NO_TOKEN_NOTE = '아직 올리지 않은 변경이 있는데 이 PC에 GitHub 토큰이 없습니다(만료됐을 수 있습니다). 옛 DB 유입 예상 대시보드에서 [동기화]를 눌러 토큰을 다시 넣어 주세요.';

let running = false;
let current = null; // 돌고 있는 동기화가 끝나면 풀리는 약속
let queued = null; // 끝난 뒤 한 번 더 돌 동기화(여럿 불러도 하나)

/**
 * 화면 밖 저장(부킹 파일 반영·[확인]·① 소재) 뒤 올리기. 올리는 중이면 'skipped'로 버리지 않고 끝난 뒤 한 번 더 올린다
 * (그 사이 저장한 것은 지금 올리는 data.json에 없으므로 — 최종 검토 I-5). 기다리는 것이 이미 있으면 그것을 같이 기다린다.
 */
export function syncQueued(opts, deps = {}) {
  if (!running) return syncNow(opts, deps);
  if (!queued) queued = current.then(() => { queued = null; return syncNow(opts, deps); });
  return queued;
}

function defaults(deps) {
  const raw = deps.storage || globalThis.localStorage;
  const fetch = deps.fetch || (globalThis.fetch && globalThis.fetch.bind(globalThis));
  const folder = remoteMode(raw) === 'folder';
  return {
    folder,
    // folder 모드: 공용폴더 쓰기 허용이 있나(묻지 않음). 없으면 세션을 만들기 전에 쉰다(QA P7-1 M-4)
    canFolder: async () => { try { const r = await (deps.fs || realFs).getRoot(); return !!r && r.permission === 'granted'; } catch { return false; } },
    // 원격 통로(바꾸는 날 전 GitHub, 뒤 공용폴더)와 그에 맞춘 저장소(folder 모드면 토큰 자리만 바꿈)
    storage: syncStorage(raw),
    net: remoteFetch(fetch, deps.fs, raw),
    oldTabAlive: deps.oldTabAlive || oldTabAlive,
    markStale: deps.markStale || markForecastStale,
    refresh: deps.refresh || (() => refreshForecast()),
    onNote: deps.onNote || (() => {}),
    load: deps.load || (() => loadForecast('prediction', deps.storeDeps || {})),
    writeCount: deps.writeCount || writeCount,
    adopt: deps.adopt || (() => adoptRemote()),
    unchecked: deps.unchecked || forecastUnchecked,
  };
}

/**
 * 동기화 한 번. auto = 5분 타이머(조용히), 아니면 [동기화] 버튼(옛 창·안내 그대로).
 * 돌려줌: 'pushed'(올림) | 'skipped'(올릴 것 없음·쉼·원격이 더 새것) | 'failed'(올리다 실패, localDirty 그대로)
 */
export async function syncNow({ auto }, deps = {}) {
  const d = defaults(deps);
  if (auto && d.oldTabAlive()) return 'skipped';
  if (running) return 'skipped'; // 옛: 버튼이 잠겨 있으면(올리는 중) 타이머는 건너뜀
  const token = d.storage.getItem('gh_token');
  if (auto && !token) return 'skipped';
  running = true;
  let release;
  current = new Promise(r => { release = r; });
  try {
    if (d.folder && !await d.canFolder()) { if (!auto) d.onNote(FOLDER_CONNECT_NOTE); return 'skipped'; }
    // 맞춘 시각이 없으면 옛 규칙은 원격 시각을 비교하지 않고 바로 올린다 → folder 모드에서는 권한 있는 모든 PC라 더 새 공용 파일을 덮을 수 있다(최종 리뷰 I-1)
    if (d.folder && !d.storage.getItem('lastSyncTime') && d.storage.getItem('localDirty') === '1') { if (!auto) d.onNote(NO_SYNC_TS_NOTE); return 'skipped'; }
    const dirty = d.storage.getItem('localDirty') === '1';
    if (auto && !dirty) {
      // 옛 5분 타이머: 시각만(200바이트) 보고 원격이 더 새것일 때만(세션을 만들지 않음).
      //   github 모드는 다시 읽기(원격 자료를 보여 줌), folder 모드는 옛 화면이 없으니 이 PC에 받는다(옛 loadFromJSON 자리)
      const rts = await remoteSyncTs(d.net);
      const lts = d.storage.getItem('lastSyncTime') || '';
      if (rts && lts && rts > lts) {
        if (d.folder) await d.adopt();
        else { d.markStale(); await d.refresh(); }
      } else if (rts !== undefined && d.unchecked()) { d.markStale(); await d.refresh(); } // Y:가 다시 붙음·다른 탭에서 허용 → 잠긴 화면을 푼다(QA P7-6 M-2)
      return 'skipped';
    }
    // 올리기 전에는 늘 저장소(IDB)를 다시 읽는다 — 다른 허브 탭·옛 탭이 막 바꾼 것을 빼고 올리지 않게
    if (!deps.data) { d.markStale(); await d.refresh(); }
    const data = deps.data || await d.load();
    if (!data || !data.state) return 'skipped';
    // 원격 자료를 보여 주는 중(이 PC 자료가 없거나 오래됨)이면 올리지 않는다 — 연 때의 사본으로 더 새 원격을 덮지 않게
    if (data.source === 'remote') { if (!auto) d.onNote(SYNC_REMOTE_NOTE); return 'skipped'; }
    if (auto && !(data.state.allDataFull || []).length) return 'skipped';
    const seq = d.writeCount();
    let put = null; // 마지막 PUT 결과: null = 안 올림, true/false = 성공/실패
    const base = d.net;
    const fetchImpl = async (u, o = {}) => {
      if (o.method !== 'PUT') return base(u, o);
      try { const r = await base(u, o); put = !!r.ok; return r; } catch (err) { put = false; throw err; }
    };
    let pulled = null; // 원격 받기 결과(버튼으로 눌렀을 때만 안내)
    // 옛 saveToGitHub는 예상 엔진(218KB) 안에 있다 → 올릴 때만 받는다(근무현황만 연 화면이 엔진을 받지 않게)
    const { newSession } = await import('../lib/forecast-prediction.mjs');
    const s = newSession({ ...data.state, localDirty: dirty }, data.holidays, deps.today || formatDate(new Date()), {
      Date: deps.Date, fetch: fetchImpl, localStorage: d.storage,
      alert: deps.alert, confirm: deps.confirm, prompt: deps.prompt,
      // 옛 loadFromJSON 자리: 원격을 이 PC에 받는다(옛 규칙대로 이 PC가 더 새것이면 받지 않음)
      onPull: async () => { const r = await d.adopt(); if (!auto) pulled = r; },
    });
    await s.engine.saveToGitHub(!!auto);
    if (pulled === 'adopted') d.onNote(PULLED_NOTE);
    else if (pulled === 'offline') d.onNote(PULL_FAIL_NOTE);
    else if (pulled === 'changed') d.onNote(PULL_CHANGED_NOTE);
    // 올리는 사이 새로 저장한 것(이 탭·다른 탭·옛 탭)은 이번 data.json에 없다 → 옛 clearDirty가 지운 표시를 다시 켠다
    if (put === true && d.writeCount() !== seq) { try { d.storage.setItem('localDirty', '1'); } catch { /* 저장 공간 없음 */ } }
    return put === null ? 'skipped' : put ? 'pushed' : 'failed';
  } finally {
    running = false;
    release();
  }
}

/** 5분마다 syncNow({auto:true}), 끝나면 deps.onDone(결과). 돌려주는 함수를 부르면 멈춘다. */
/** 자동 동기화를 하는 주소(github 모드). Live Server 같은 개발 주소는 작업 폴더의 data.json(git pull 때만 바뀜)으로 원격 시각을 보므로
 *  늘 "원격이 더 오래됨"으로 나와 다른 PC의 새 자료를 덮을 수 있다 → 자동은 배포 주소에서만([동기화] 버튼은 그대로). folder 모드는 어디서나 */
export const AUTO_SYNC_ORIGIN = 'https://wminfobin-byte.github.io';

let autoStop = null; // 타이머는 하나(차주 예상·근무현황 어느 화면에서 먼저 열든)
/** 이 주소에서 자동 동기화를 하나: 배포 주소이거나 folder 모드(공용폴더가 원본이라 개발 주소에서도 맞음). 데이터 올리기의 「읽은 뒤 자동 동기화」도 같은 규칙 */
export function autoSyncAllowed(origin, storage) {
  return origin === AUTO_SYNC_ORIGIN || remoteMode(storage) === 'folder';
}
export function startAutoSync(deps = {}) {
  const origin = 'origin' in deps ? deps.origin : (globalThis.location && globalThis.location.origin);
  if (!autoSyncAllowed(origin, deps.storage || globalThis.localStorage)) return () => {};
  if (autoStop) return autoStop;
  const si = deps.setInterval || globalThis.setInterval, ci = deps.clearInterval || globalThis.clearInterval;
  const id = si(() => { syncNow({ auto: true }, deps).then(r => { if (deps.onDone) deps.onDone(r); }).catch(() => {}); }, AUTO_SYNC_MS);
  autoStop = () => { ci(id); autoStop = null; };
  return autoStop;
}
