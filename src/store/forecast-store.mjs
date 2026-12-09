// 이 파일이 하는 일: 「유입 분석」「DB 예상」이 쓸 예상 데이터를 읽는다. 읽기만 한다(2단계).
//   1) 이 브라우저 IndexedDB db_forecast_idb에서 그 메뉴가 쓰는 키만 읽는다.
//   2) 옛 대시보드 data.json(공개 레포) 앞부분의 저장 시각을 보고, 원격이 더 새것일 때만 전체를 받아 메모리에서 덮는다(옛 loadFromJSON 규칙).
//   3) 공휴일은 마지막으로 받아 둔 목록을 먼저 쓰고, 공용 파일을 뒤에서 받아 바뀌면 구독자에게 알린다.
//   한 번 읽은 것은 메모리에 두어 메뉴를 다시 열 때 저장소·네트워크를 다시 부르지 않는다.
//   4) 허브 탭으로 돌아오거나 옛 화면이 저장소 표시를 바꾸면 '다시 확인' 표시를 하고, 화면은 지금 것으로 먼저 그린 뒤
//      뒤에서 다시 읽어 바뀐 게 있으면 onForecastChange 구독자에게 알린다.
// 읽고 쓰는 저장소 키: 읽기만 — IndexedDB db_forecast_idb/store(dbData, attendData, attendFiles, attendMonth, tierConfig, workingDays, schedules, actualInflowData,
//   manualAdjust, holidayClosed, ws*, yesangLearn, predCutoff, predMode, weekAdj, predDropLast), localStorage lastSyncTime·localDirty·shared_holidays_v1·
//   dbRetentionWeeks·actualRetentionWeeks
// 부르는 감시 프로그램 파일: 없음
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
export const EMPTY_NOTE = '아직 예상 데이터가 없어요. 옛 DB 유입 예상 대시보드에서 DB 파일을 올리고 [동기화]를 눌러 주세요.';
export const OFFLINE_NOTE = '예상 데이터를 받지 못했어요. 인터넷 연결을 확인하고 메뉴를 다시 눌러 주세요.';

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
async function remoteTs(fetchImpl) {
  try {
    const r = await fetchImpl(DATA_URL + '?t=' + Date.now(), { headers: { Range: 'bytes=0-199' }, cache: 'no-store' });
    if (!r.ok) return undefined;
    const m = (await r.text()).slice(0, 200).match(/^\s*\{\s*"ts"\s*:\s*"([^"]*)"/);
    return m ? m[1] : null;
  } catch { return undefined; } // undefined = 못 받음, null = 받았지만 시각 없음
}
async function remotePayload(fetchImpl) {
  try {
    const r = await fetchImpl(DATA_URL + '?t=' + Date.now(), { cache: 'no-store' });
    if (!r.ok) return undefined;
    return await decodePayload(await r.text());
  } catch { return undefined; } // undefined = 못 받음
}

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

function envOf(deps) {
  return {
    idb: deps.idb || defaultIdb(),
    fetchImpl: deps.fetchImpl || ((...a) => fetch(...a)),
    storage: deps.storage || globalThis.localStorage || { getItem: () => null },
    now: deps.now || (() => new Date()),
  };
}

async function loadNow(menu, deps) {
  const want = FORECAST_KEYS[menu];
  if (!want) throw new Error('알 수 없는 메뉴 ' + menu);
  // 원격을 못 받아 비어 있으면(offline) 다시 받아 본다
  if (cache && want.every(k => cache.keys.has(k)) && !cache.offline) return result();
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
    if (cache.remote === undefined || cache.offline) {
      const r = await checkRemote(base.allDataFull.length > 0, e, null);
      cache.offline = r === undefined;
      cache.remote = r === undefined ? null : r;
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
async function checkRemote(hasLocal, e, prev) {
  if (hasLocal && e.storage.getItem('localDirty') === '1') return null; // 동기화 안 한 이 PC 수정이 우선(옛: if(!localDirty||!allDataFull.length))
  const localTs = e.storage.getItem('lastSyncTime') || '';
  if ((hasLocal && localTs) || prev) {
    const rts = await remoteTs(e.fetchImpl);
    if (rts === undefined) return hasLocal ? null : (prev || undefined);
    if (hasLocal && localTs && !useRemote({ hasLocal, localTs, remoteTs: rts })) return null;
    if (prev && rts && rts === (prev.lastSyncTime || '')) return prev;
  }
  const p = await remotePayload(e.fetchImpl);
  if (p === undefined) return hasLocal ? null : (prev || undefined);
  return p && p.dbData && p.dbData.length && useRemote({ hasLocal, localTs, remoteTs: p.lastSyncTime || '' }) ? p : null;
}

function build(base, e) {
  let state = base;
  if (cache.remote) { state = overlayPayload(state, cache.remote); cache.source = 'remote'; }
  else cache.source = state.allDataFull.length ? 'local' : 'empty';
  // 옛 화면이 열 때 하는 보관 기간 정리(purgeOldData)를 메모리에서만 — 저장은 옛 화면 몫
  state = purgeOld(state, { now: e.now(), dbWeeks: parseInt(e.storage.getItem('dbRetentionWeeks')) || 12, acWeeks: parseInt(e.storage.getItem('actualRetentionWeeks')) || 2 });
  cache.state = state;
}

// DB 행(15만)은 필드끼리 바로 비교(JSON 글자로 바꾸지 않음)
function sameRows(a, b) {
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
    const remote = await checkRemote(base.allDataFull.length > 0, e, cache.remote);
    const nextRemote = remote === undefined ? null : remote;
    if (nextRemote !== cache.remote) changed = true;
    if (!changed) return false;
    cache.raw = raw;
    cache.remote = nextRemote;
    cache.offline = remote === undefined;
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

function result() {
  const r = { state: cache.state, holidays: cache.holidays, source: cache.source };
  if (cache.source === 'empty') r.note = cache.offline ? OFFLINE_NOTE : EMPTY_NOTE;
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
