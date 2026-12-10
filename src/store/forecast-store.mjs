// 이 파일이 하는 일: 「유입 분석」「DB 예상」「차주 예상」이 쓸 예상 데이터를 읽는다. 쓰기는 forecast-writer.mjs가 하고 결과를 applyLocalPuts로 알려 준다.
//   1) 이 브라우저 IndexedDB db_forecast_idb에서 그 메뉴가 쓰는 키만 읽는다.
//   2) 옛 대시보드 data.json(공개 레포) 앞부분의 저장 시각을 보고, 원격이 더 새것일 때만 전체를 받아 메모리에서 덮는다(옛 loadFromJSON 규칙).
//   3) 공휴일은 마지막으로 받아 둔 목록을 먼저 쓰고, 공용 파일을 뒤에서 받아 바뀌면 구독자에게 알린다.
//   한 번 읽은 것은 메모리에 두어 메뉴를 다시 열 때 저장소·네트워크를 다시 부르지 않는다.
//   4) 허브 탭으로 돌아오거나 옛 화면이 저장소 표시를 바꾸면 '다시 확인' 표시를 하고, 화면은 지금 것으로 먼저 그린 뒤
//      뒤에서 다시 읽어 바뀐 게 있으면 onForecastChange 구독자에게 알린다.
//   5) 옛 화면과 BroadcastChannel 'wm-forecast'로 서로 "썼다"를 알린다(옛 탭이 낡은 메모리로 덮어쓰지 않게).
// 읽고 쓰는 저장소 키: 읽기만 — IndexedDB db_forecast_idb/store(dbData, attendData, attendFiles, attendMonth, tierConfig, workingDays, schedules, actualInflowData,
//   manualAdjust, holidayClosed, ws*, yesangLearn, predCutoff, predMode, weekAdj, predDropLast), localStorage lastSyncTime·localDirty·shared_holidays_v1·
//   dbRetentionWeeks·actualRetentionWeeks
// 부르는 감시 프로그램 파일: 없음
import { oldAssetFetch, remoteFetch, remoteMode } from './forecast-remote.mjs';
import { stateFromIdb, overlayPayload, purgeOld } from '../lib/forecast-state.mjs';
import { makeHolidays, adoptShared, KR_HOLIDAYS } from '../lib/forecast-core.mjs';

export const DATA_URL = '../wmdbpick/data.json';
export const HOLIDAYS_URL = 'https://wminfobin-byte.github.io/wm_worklog/holidays.json';
const ANALYSIS_KEYS = ['dbData', 'predCutoff', 'predMode', 'predDropLast'];
export const FORECAST_KEYS = {
  analysis: ANALYSIS_KEYS,
  share: [...ANALYSIS_KEYS, 'attendData', 'attendFiles', 'attendMonth', 'tierConfig', 'workingDays', 'schedules', 'actualInflowData', 'manualAdjust', 'holidayClosed',
    'wsManagers', 'wsOverrides', 'wsCenters', 'wsHoliExtra', 'wsRoster', 'wsMgrDir', 'wsAttArchive', 'wsHist', 'yesangLearn', 'weekAdj'],
};
// 차주 예상 = DB 예상이 읽는 것 + 실제 유입 파일 목록(holidayClosed는 이미 share에) + 올린 DB 파일 목록(동기화 때 data.json에 같이 올림)
FORECAST_KEYS.prediction = [...new Set([...FORECAST_KEYS.share, 'actualInflowFiles', 'holidayClosed', 'dbFiles'])];
// 근무현황 = 근태·ws 키만(DB 행 15만은 읽지 않음, 속도). 이 PC 자료가 있는지는 DB 파일 목록(dbFiles)으로 안다
FORECAST_KEYS.workstatus = ['attendData', 'attendFiles', 'attendMonth', 'wsManagers', 'wsOverrides', 'wsCenters', 'wsHoliExtra', 'wsRoster',
  'wsMgrDir', 'wsAttArchive', 'wsHist', 'holidayClosed', 'dbFiles'];


// 데이터 올리기(5-1단계): 첫 그림은 파일 목록 같은 작은 키만(uploadLite), 요약·올리기는 그 뒤 DB 행까지(upload)
FORECAST_KEYS.uploadLite = ['dbFiles', 'actualInflowFiles', 'attendFiles', 'attendMonth', 'predCutoff'];
FORECAST_KEYS.upload = [...FORECAST_KEYS.uploadLite, 'dbData', 'actualInflowData'];

/** 이 PC에 예상 자료가 있나: DB 행이 있거나(읽은 메뉴) DB 파일 목록이 있으면(근무현황처럼 행을 안 읽는 메뉴) */
export function localPresent(raw) {
  return !!((raw && Array.isArray(raw.dbData) && raw.dbData.length) || (raw && Array.isArray(raw.dbFiles) && raw.dbFiles.length));
}
export const EMPTY_NOTE = '아직 예상 데이터가 없습니다. 「예상 → 데이터 올리기」에서 DB 파일을 올리고 [동기화]를 눌러 주세요.';
export const OFFLINE_NOTE = '예상 데이터를 받지 못했습니다. 인터넷 연결을 확인하고 메뉴를 다시 눌러 주세요.';
/** folder 모드(바꾸는 날 뒤)에서 못 받음 — 대개 크롬을 다시 켜서 공용폴더 권한이 풀린 것 */
export const FOLDER_OFFLINE_NOTE = '공용폴더의 예상 데이터를 읽지 못했습니다. Y: 드라이브가 연결되어 있는지 확인하고, 권한이 없으면 [공용폴더 허용]을 눌러 주세요.';
/** 공용폴더는 읽히는데 예상_데이터.json이 없을 때(바꾸는 날 복사 전·누가 지움). 권한 버튼은 소용없으므로 따로 안내(QA P7-6 M-3) */
export const FOLDER_MISSING_NOTE = '공용폴더에 예상 데이터 파일(예상_데이터.json)이 없습니다. 관리자에게 알려 주세요. 파일이 생길 때까지 이 PC 자료로 고치거나 올리지 않습니다.';

export const NO_SYNC_TS_NOTE = '이 PC는 공용폴더 예상 데이터와 한 번도 맞춘 적이 없어서 올리지 않았습니다. [원격 받기]로 최신 데이터를 받은 뒤 다시 고쳐 주세요.';
/** folder 모드에서 한 번도 맞춘 적 없는데(lastSyncTime 없음) 안 올린 변경이 있는 PC: 비교할 기준이 없어 올릴 수 없으므로 쓰기를 막고 [원격 받기]로 보낸다(QA P7-6 M-1) */
function neverSynced(storage) {
  try { return remoteMode(storage) === 'folder' && !storage.getItem('lastSyncTime') && storage.getItem('localDirty') === '1'; } catch (e) { return false; }
}

/** data.json 글자 → payload. {ts, z}면 z(gzip+base64)를 푼다. */
export async function decodePayload(text) {
  const raw = JSON.parse(text);
  if (!raw || !raw.z) return raw;
  const bin = atob(raw.z), bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
  const stream = new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip'));
  return JSON.parse(await new Response(stream).text());
}

/** 옛 loadFromJSON: 로컬 데이터가 있고 로컬 시각 ≥ 원격 시각이면 로컬 */
export function useRemote({ hasLocal, localTs, remoteTs }) {
  return !(hasLocal && localTs && remoteTs && localTs >= remoteTs);
}

// ---------- IndexedDB(읽기만) ----------
function defaultIdb() {
  return {
    async getMany(keys) {
      if (typeof indexedDB === 'undefined') return {};
      const db = await new Promise(resolve => {
        const req = indexedDB.open('db_forecast_idb', 1);
        // DB가 없으면 만들지 않는다(옛 사이트가 처음 열 때 직접 만들게). 만들기를 취소하면 open은 실패한다.
        req.onupgradeneeded = e => { e.target.transaction.abort(); };
        req.onsuccess = () => resolve(req.result);
        req.onerror = () => resolve(null);
        req.onblocked = () => resolve(null);
      });
      if (!db) return {};
      try {
        if (!db.objectStoreNames.contains('store')) return {};
        const tx = db.transaction('store', 'readonly'), st = tx.objectStore('store');
        const vals = await Promise.all(keys.map(k => new Promise(res => { const r = st.get(k); r.onsuccess = () => res(r.result); r.onerror = () => res(undefined); })));
        const out = {};
        keys.forEach((k, i) => { if (vals[i] !== undefined && vals[i] !== null) out[k] = vals[i]; });
        return out;
      } finally { db.close(); }
    },
  };
}

// ---------- 원격 data.json ----------
// 원격 통로(GitHub data.json 또는 공용폴더)는 forecast-remote가 고른다. oldAssetFetch는 예전 자리에서도 부를 수 있게 다시 내보냄
export { oldAssetFetch };
/** 원격 data.json 앞머리 시각(200바이트만). undefined = 못 받음, null = 받았지만 시각 없음 */
export function remoteSyncTs(fetchImpl) { return remoteTs(fetchImpl); }
let lastStatus = 0; // 마지막 원격 응답 상태(404 = 공용폴더 파일 없음)
async function remoteTs(fetchImpl) {
  lastStatus = 0; // 예외로 끝나면 앞선 404가 남아 「파일 없음」으로 잘못 알리지 않게(QA P7-9 M-1)
  try {
    const r = await fetchImpl(DATA_URL + '?t=' + Date.now(), { headers: { Range: 'bytes=0-199' }, cache: 'no-store' });
    lastStatus = r.status;
    if (!r.ok) return undefined;
    const m = (await r.text()).slice(0, 200).match(/^\s*\{\s*"ts"\s*:\s*"([^"]*)"/);
    return m ? m[1] : null;
  } catch { return undefined; } // undefined = 못 받음, null = 받았지만 시각 없음
}
async function remotePayload(fetchImpl) {
  lastStatus = 0;
  try {
    const r = await fetchImpl(DATA_URL + '?t=' + Date.now(), { cache: 'no-store' });
    lastStatus = r.status;
    if (!r.ok) return undefined;
    return await decodePayload(await r.text());
  } catch { return undefined; } // undefined = 못 받음
}

/** 원격 payload(7단계 [원격 받기]). undefined = 못 받음·못 풂 */
export function fetchRemotePayload(fetchImpl) { return remotePayload(fetchImpl || envOf(lastDeps).fetchImpl); }
/** 이 PC에 예상 자료가 있나(DB 파일 목록만 읽음 — 행 15만은 읽지 않음) */
export async function localHasData(deps = lastDeps) { return localPresent(await envOf(deps).idb.getMany(['dbFiles'])); }

// ---------- 공휴일 ----------
let holidaySubs = [];
/** 공휴일이 바뀌면 fn(holidays). 돌려주는 함수를 부르면 그만 받는다. */
export function onHolidays(fn) { holidaySubs.push(fn); return () => { holidaySubs = holidaySubs.filter(f => f !== fn); }; }
function startHolidays(storage, fetchImpl) {
  const h = makeHolidays(KR_HOLIDAYS);
  try { const c = JSON.parse(storage.getItem('shared_holidays_v1') || 'null'); if (c && Array.isArray(c.dates) && c.dates.length) { adoptShared(h, c.dates); h.version = 0; } } catch { /* 캐시가 깨졌으면 기본 목록 */ }
  Promise.resolve().then(() => fetchImpl(HOLIDAYS_URL, { cache: 'no-store' }))
    .then(r => (r && r.ok ? r.json() : null))
    .then(j => {
      const ds = Object.keys((j && j.items) || {});
      if (!ds.length) return;
      if (adoptShared(h, ds).length) holidaySubs.forEach(fn => { try { fn(h); } catch (e) { console.error(e); } });
    })
    .catch(() => {});
  return h;
}

// ---------- 읽기(메모리에 둠) ----------
let cache = null; // { keys:Set, raw:{}, state, source, holidays, remote, offline }
let chain = Promise.resolve(); // 부르는 순서대로 하나씩(미리 받기와 클릭이 겹쳐도 IDB·data.json은 한 번)
let stale = false; // 옛 화면이 저장소를 바꿨을 수 있음 → 다음 기회에 다시 읽기
let changeSubs = [];
let lastDeps = {};
export function resetForecastCache() { cache = null; chain = Promise.resolve(); stale = false; }

/** 데이터가 바뀌어 다시 그렸으면 fn(result). 돌려주는 함수를 부르면 그만 받는다. */
export function onForecastChange(fn) { changeSubs.push(fn); return () => { changeSubs = changeSubs.filter(f => f !== fn); }; }
/** 옛 화면이 저장소를 바꿨을 수 있다고 표시(허브 탭으로 돌아올 때, storage 이벤트) */
export function markForecastStale() { stale = true; }

function run(fn) {
  const r = chain.then(fn);
  chain = r.catch(() => {});
  return r;
}

/**
 * menu = 'analysis' | 'share'. deps는 테스트용(기본 = 브라우저 indexedDB·fetch·localStorage).
 * 돌려줌: { state, holidays, source: 'local'|'remote'|'empty', note? }
 * 다시 확인 표시가 있으면 지금 데이터를 먼저 돌려주고 뒤에서 refreshForecast를 돌린다.
 */
export function loadForecast(menu, deps = {}) {
  lastDeps = deps;
  const r = run(() => loadNow(menu, deps));
  if (stale) r.then(() => refreshForecast(deps)).catch(() => {});
  return r;
}

/** 다시 확인 표시가 있으면 읽어 둔 키를 다시 읽고 원격 시각을 다시 본다. 바뀌었으면 구독자를 부르고 true. */
export function refreshForecast(deps = lastDeps) {
  return run(() => refreshNow(deps));
}

/**
 * 목표 도구 ① 「스케줄」 띠(5단계)용 스케줄. 이 PC 것만 읽고 원격 data.json은 받지 않는다 —
 * 예상 자료가 없는 다른 PC에서 목표 도구를 열 때 3MB를 받아 풀며 멈추지 않게(QA P5-10). 이미 연 예상 메뉴가 있으면 그 스케줄
 * (그 메뉴가 원격을 받았으면 원격 스케줄일 수 있음 — 네트워크는 쓰지 않음).
 */
export async function localSchedules(deps = {}) {
  if (cache && cache.state && cache.keys.has('schedules')) return cache.state.schedules || [];
  const raw = await envOf(deps).idb.getMany(['schedules']);
  return Array.isArray(raw.schedules) ? raw.schedules : [];
}

function envOf(deps) {
  return {
    idb: deps.idb || defaultIdb(),
    fetchImpl: deps.fetchImpl || remoteFetch((...a) => fetch(...a)),
    storage: deps.storage || globalThis.localStorage || { getItem: () => null },
    now: deps.now || (() => new Date()),
  };
}

async function loadNow(menu, deps) {
  const want = FORECAST_KEYS[menu];
  if (!want) throw new Error('알 수 없는 메뉴 ' + menu);
  // 원격을 못 받아 비어 있으면(offline) 다시 받아 본다
  // 잠긴 동안(공용폴더 확인 못 함)은 열 때마다 다시 읽는다 — Y:를 다시 붙이고 메뉴를 다시 누르면 풀리는 길(QA P7-6 M-6은 이 길을 지키려고 그대로 둠)
  if (cache && want.every(k => cache.keys.has(k)) && !cache.offline && !cache.unchecked) return result();
  const e = envOf(deps);
  try {
    if (!cache) cache = { keys: new Set(), raw: {}, state: null, source: 'local', holidays: startHolidays(e.storage, e.fetchImpl), remote: undefined, offline: false };
    const missing = want.filter(k => !cache.keys.has(k));
    if (missing.length) {
      Object.assign(cache.raw, await e.idb.getMany(missing));
      cache.keys = new Set([...cache.keys, ...missing]);
    }
    const base = stateFromIdb(cache.raw);
    // 원격 확인은 처음 한 번만(옛 사이트도 열 때 한 번). 못 받아 비었을 때만 다음에 다시.
    if (cache.remote === undefined || cache.offline || cache.unchecked) {
      const r = await checkRemote(localPresent(cache.raw), e, null);
      cache.offline = r === undefined;
      cache.remote = r === undefined ? null : r;
      cache.unchecked = uncheckedNow(e);
      cache.missing = missingNow(e);
    }
    build(base, e);
    return result();
  } catch (err) {
    cache = null; // 반쯤 만든 캐시를 남기지 않음
    throw err;
  }
}

/**
 * 원격 data.json을 쓸지(옛 boot + loadFromJSON 규칙). prev = 지금 쓰는 원격 payload(시각이 같으면 그대로 씀).
 * 돌려줌: payload(원격을 씀) | null(로컬을 씀) | undefined(로컬이 없는데 원격을 못 받음)
 */
let lastUnchecked = false; // 마지막 checkRemote가 이 PC 자료를 쓰기로 한 까닭이 「원격을 못 읽음」인가
/** folder 모드에서 원격(공용폴더)을 확인 못 한 채 이 PC 자료를 쓰는 중 — 크롬을 다시 켜 권한이 풀린 경우. 안내를 달고 쓰기를 막는다(최종 리뷰 I-2).
 *  github 모드는 예전처럼(인터넷이 끊겨도 이 PC 자료로 일함) */
const uncheckedNow = e => lastUnchecked && remoteMode(e.storage) === 'folder';
let lastMissing = false; // 마지막 checkRemote가 못 읽은 까닭이 「파일 없음(404)」인가
const missingNow = e => lastMissing && remoteMode(e.storage) === 'folder';
async function checkRemote(hasLocal, e, prev) {
  lastUnchecked = false; lastMissing = false;
  if (hasLocal && e.storage.getItem('localDirty') === '1') return null; // 동기화 안 한 이 PC 수정이 우선(옛: if(!localDirty||!allDataFull.length))
  const localTs = e.storage.getItem('lastSyncTime') || '';
  if ((hasLocal && localTs) || prev) {
    const rts = await remoteTs(e.fetchImpl);
    if (rts === undefined) { lastUnchecked = hasLocal; lastMissing = lastStatus === 404; return hasLocal ? null : (prev || undefined); }
    if (hasLocal && localTs && !useRemote({ hasLocal, localTs, remoteTs: rts })) return null;
    if (prev && rts && rts === (prev.lastSyncTime || '')) return prev;
  }
  const p = await remotePayload(e.fetchImpl);
  if (p === undefined) { lastUnchecked = hasLocal; lastMissing = lastStatus === 404; return hasLocal ? null : (prev || undefined); }
  return p && p.dbData && p.dbData.length && useRemote({ hasLocal, localTs, remoteTs: p.lastSyncTime || '' }) ? p : null;
}

function build(base, e) {
  let state = base;
  if (cache.remote) { state = overlayPayload(state, cache.remote); cache.source = 'remote'; }
  else cache.source = localPresent(cache.raw) ? 'local' : 'empty';
  // 옛 화면이 열 때 하는 보관 기간 정리(purgeOldData)를 메모리에서만 — 저장은 옛 화면 몫
  state = purgeOld(state, { now: e.now(), dbWeeks: parseInt(e.storage.getItem('dbRetentionWeeks')) || 12, acWeeks: parseInt(e.storage.getItem('actualRetentionWeeks')) || 2 });
  cache.state = state;
}

// DB 행(15만)은 필드끼리 바로 비교(JSON 글자로 바꾸지 않음). 쓰기 모듈의 저장 직전 확인도 쓴다
export function sameRows(a, b) {
  if (a === b) return true;
  if (!Array.isArray(a) || !Array.isArray(b) || a.length !== b.length) return false;
  for (let i = 0; i < a.length; i++) {
    const x = a[i], y = b[i];
    if (x === y) continue;
    if (!x || !y) return false;
    const ks = Object.keys(x);
    if (ks.length !== Object.keys(y).length) return false;
    for (const k of ks) if (x[k] !== y[k]) return false;
  }
  return true;
}
const sameVal = (k, a, b) => (k === 'dbData' ? sameRows(a, b) : JSON.stringify(a) === JSON.stringify(b));

async function refreshNow(deps) {
  if (!cache || !stale || !cache.state) return false;
  stale = false;
  const e = envOf(deps);
  const keys = [...cache.keys];
  const w0 = writes; // 읽는 사이 저장(이 탭)·쓰기 알림(다른 탭)이 오면 읽은 값이 낡음 → 처음부터 다시
  try {
    const got = await e.idb.getMany(keys);
    let changed = false;
    const raw = {};
    for (const k of keys) {
      const a = cache.raw[k], b = got[k];
      if (a === undefined && b === undefined) continue;
      if (a !== undefined && b !== undefined && sameVal(k, a, b)) raw[k] = a; // 같으면 옛 값(같은 배열 → 펼친 행 메모가 이어짐)
      else { changed = true; if (b !== undefined) raw[k] = b; }
    }
    const base = stateFromIdb(raw);
    const remote = await checkRemote(localPresent(raw), e, cache.remote);
    const nextRemote = remote === undefined ? null : remote;
    const nextUnchecked = uncheckedNow(e), nextMissing = missingNow(e);
    if (nextRemote !== cache.remote || nextUnchecked !== !!cache.unchecked || nextMissing !== !!cache.missing) changed = true;
    if (writes !== w0) { stale = true; return refreshNow(deps); }
    if (!changed) return false;
    cache.raw = raw;
    cache.remote = nextRemote;
    cache.offline = remote === undefined;
    cache.unchecked = nextUnchecked;
    cache.missing = nextMissing;
    build(base, e);
  } catch (err) {
    stale = true; // 다음 기회에 다시
    console.error(err);
    return false;
  }
  const r = result();
  changeSubs.slice().forEach(fn => { try { fn(r); } catch (err) { console.error(err); } });
  return true;
}

// 쓰기 횟수(허브가 씀 + 옛 탭·다른 허브 탭이 썼다는 알림). 동기화가 올리는 사이 새 변경이 생겼는지 안다.
let writes = 0;
export function writeCount() { return writes; }

/** 허브가 지금 화면을 만든 기준 값(IDB에서 읽었거나 허브가 쓴 값). 읽지 않은 키는 known에 없음. 쓰기 전 충돌 확인용 */
export function baseValues(keys) {
  const known = [], raw = {};
  if (cache && cache.raw && cache.keys) for (const k of keys) if (cache.keys.has(k)) { known.push(k); raw[k] = cache.raw[k]; }
  return { known, raw };
}

export const WRITE_BLOCKED_NOTE = '이 PC의 예상 데이터가 원격보다 오래됐거나 없습니다. [원격 받기]를 눌러 최신 데이터를 받은 뒤 다시 해 주세요.';
/** 지금 저장하면 안 되는 이유(없으면 null). 원격 자료를 보여 주는 중이면 막는다 — 옛 화면은 원격을 이 PC에 먼저 저장한 뒤 고친다. */
const lockNote = () => (cache && cache.missing ? FOLDER_MISSING_NOTE : FOLDER_OFFLINE_NOTE);
/** 공용폴더를 확인 못 한 채 이 PC 자료로 연 중인가(5분 자동 동기화가 원격을 읽으면 다시 읽어 푼다, QA P7-6 M-2) */
export function forecastUnchecked() { return !!(cache && cache.unchecked); }
/** 데이터 올리기를 잠그는 안내(원격 확인 못 함·파일 없음·맞춘 적 없음) */
export const isLockNote = n => n === OFFLINE_NOTE || n === FOLDER_OFFLINE_NOTE || n === FOLDER_MISSING_NOTE || n === NO_SYNC_TS_NOTE;
export function writeBlockedReason() {
  if (cache && cache.source === 'remote') return WRITE_BLOCKED_NOTE;
  if (cache && cache.unchecked) return lockNote();
  if (cache && cache.source === 'local' && neverSynced(envOf(lastDeps).storage)) return NO_SYNC_TS_NOTE;
  return null;
}

/** 허브가 IDB에 쓴 값을 메모리에도 넣고 상태를 다시 만든다(IDB를 다시 읽지 않음). 구독자를 부른다. */
export function applyLocalPuts(puts) {
  writes++;
  if (!cache || !cache.state) return;
  Object.assign(cache.raw, puts);
  cache.keys = new Set([...cache.keys, ...Object.keys(puts)]);
  build(stateFromIdb(cache.raw), envOf(lastDeps));
  const r = result();
  changeSubs.slice().forEach(fn => { try { fn(r); } catch (err) { console.error(err); } });
}

function result() {
  const r = { state: cache.state, holidays: cache.holidays, source: cache.source };
  // base: 이 결과를 만든 저장소 값(얕은 복사). 화면은 이 값으로 계산하므로 저장 직전 확인도 이것과 비교한다
  //   (저장소만 다시 읽고 화면이 아직 낡았을 때 낡은 값으로 덮지 않게). 값 객체는 바꾸지 않고 갈아 끼우므로 얕은 복사로 충분.
  r.base = { known: [...cache.keys], raw: { ...cache.raw } };
  if (cache.source === 'empty') r.note = !cache.offline ? EMPTY_NOTE : remoteMode(envOf(lastDeps).storage) === 'folder' ? lockNote() : OFFLINE_NOTE;
  else if (cache.unchecked) r.note = lockNote();
  else if (cache.source === 'local' && neverSynced(envOf(lastDeps).storage)) r.note = NO_SYNC_TS_NOTE;
  return r;
}

// 브라우저: 허브 탭을 5초 넘게 떠났다가 돌아오거나 옛 화면(다른 탭)이 localStorage를 바꾸면 다시 확인.
//   다시 읽기는 DB 행(15만)을 IDB에서 꺼내느라 화면이 0.2초쯤 멈춘다 → 창 focus마다는 하지 않음.
if (typeof window !== 'undefined' && typeof document !== 'undefined' && window.addEventListener) {
  const poke = () => { markForecastStale(); if (cache && changeSubs.length) refreshForecast().catch(() => {}); };
  let hiddenAt = 0;
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'hidden') hiddenAt = Date.now();
    else if (Date.now() - hiddenAt >= 5000) poke();
  });
  window.addEventListener('storage', poke);
}

// ---------- 옛 화면과 서로 알리기(BroadcastChannel 'wm-forecast') ----------
// 옛 탭이 IDB에 쓰면 {from:'old', type:'write', keys}, 열려 있는 동안 60초마다 {from:'old', type:'alive'}.
// 허브가 쓰면 {from:'hub', type:'write', keys} → 옛 탭이 IDB를 다시 읽는다.
let channel = null;
let lastOldAt = 0;
/** 채널을 잇는다(테스트는 가짜, null이면 끊음). 브라우저에서는 이 파일이 열릴 때 저절로 잇는다. */
export function connectChannel(ch) {
  if (channel && channel !== ch) channel.onmessage = null;
  channel = ch || null;
  lastOldAt = 0;
  if (!channel) return;
  channel.onmessage = e => {
    const d = (e && e.data) || {};
    if (d.from !== 'old' && d.from !== 'hub') return;
    if (d.from === 'old') lastOldAt = Date.now();
    // 옛 탭이나 다른 허브 탭(같은 PC)이 썼다 → 다시 읽기. 다른 허브 탭도 덮지 않게(BroadcastChannel은 자기 메시지를 받지 않음)
    if (d.type === 'write') { writes++; markForecastStale(); if (cache) refreshForecast().catch(() => {}); }
  };
}
/** 옛 탭이 살아 있나(마지막 옛 메시지가 120초 안) */
export function oldTabAlive(now = Date.now()) { return lastOldAt > 0 && now - lastOldAt <= 120000; }
/** 허브가 IDB에 쓴 뒤 옛 탭에 알린다 */
let hubWriteSubs = [];
/** 이 탭이 IDB에 쓰거나 원격을 받은 뒤 부른다(예상 캐시가 없어도). 캐시 없이 IDB를 읽는 화면(목표 도구 슬롯)용 — 최종 검토 I-2 */
export function onHubWrite(fn) { hubWriteSubs.push(fn); return () => { hubWriteSubs = hubWriteSubs.filter(f => f !== fn); }; }
export function postHubWrite(keys) {
  if (channel) try { channel.postMessage({ from: 'hub', type: 'write', keys: [...keys] }); } catch { /* 닫힌 채널 */ }
  for (const f of hubWriteSubs) try { f([...keys]); } catch (e) { console.error(e); }
}
if (typeof BroadcastChannel !== 'undefined' && typeof window !== 'undefined') {
  try { connectChannel(new BroadcastChannel('wm-forecast')); } catch { /* 지원 안 함 */ }
}
