// 이 파일이 하는 일: 「차주 예상」·「근무현황」·「데이터 올리기」에서 바꾼 값을 옛 대시보드와 같은 IndexedDB 키·모양으로 저장한다.
//   허용한 키만, 한 트랜잭션으로 쓴다. 다 쓴 뒤에만 ① localStorage localDirty='1'(옛 markDirty와 같은 뜻, 다음 동기화 대상)
//   ② 옛 탭에 "허브가 썼다" 알림(옛 탭이 IDB를 다시 읽음) ③ 허브 메모리 반영(구독 화면 다시 그림)을 한다.
//   원격 자료를 보여 주는 중이면 쓰지 않는다(옛 대시보드가 원격을 먼저 이 PC에 저장한 뒤 고치는 규칙을 지키려고).
//   쓰기 직전 같은 트랜잭션에서 지금 IDB 값을 읽어 허브가 화면을 만든 값과 다르면(옛 탭·다른 허브 탭이 그사이 씀) 쓰지 않는다(code 'conflict').
//   저장마다 같은 트랜잭션에 hubRev(저장 번호)도 새로 쓴다. [원격 받기]는 받기 전 hubRev와 다르면 그사이 저장이 있었다고 보고 덮지 않는다.
// 읽고 쓰는 저장소 키: IndexedDB db_forecast_idb/store의 WRITABLE_KEYS와 hubRev(쓰기), localStorage localDirty(쓰기)
// 부르는 감시 프로그램 파일: 없음
import { applyLocalPuts, postHubWrite, writeBlockedReason, baseValues, sameRows, fetchRemotePayload, localHasData, markForecastStale, refreshForecast, writeCount } from './forecast-store.mjs';
import { adoptPuts, shouldAdopt } from '../lib/forecast-adopt.mjs';

/** 허브가 쓸 수 있는 키. 공용폴더 기록(fsRoot, autoDbSeen)은 여기로 쓰지 않는다(forecast-fsstore — 동기화 대상이 아님). */
export const WRITABLE_KEYS = ['schedules', 'workingDays', 'manualAdjust', 'tierConfig', 'yesangLearn', 'predMode', 'predCutoff',
  'predDropLast', 'weekAdj', 'holidayClosed', 'actualInflowData', 'actualInflowFiles',
  // 근무현황(4단계)
  'wsManagers', 'wsOverrides', 'wsCenters', 'wsHoliExtra', 'wsRoster', 'wsMgrDir', 'wsAttArchive', 'wsHist', 'attendData', 'attendFiles', 'attendMonth',
  // 데이터 올리기(5-1단계)
  'dbData', 'dbFiles'];

/** 이 PC에만 남는 키(forecast-state overlayPayload가 로컬 값 유지): 이것만 쓰면 localDirty를 켜지 않는다 */
export const LOCAL_ONLY_KEYS = ['workingDays', 'holidayClosed'];

function openDb() {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open('db_forecast_idb', 1);
    req.onupgradeneeded = e => { const d = e.target.result; if (!d.objectStoreNames.contains('store')) d.createObjectStore('store'); };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error || new Error('IndexedDB를 열지 못함'));
    req.onblocked = () => reject(new Error('IndexedDB가 다른 탭에 막혀 있음'));
  });
}
/** 허브 저장 번호(같은 트랜잭션에서 바꿈). 받기는 시작 때 번호와 쓰기 직전 번호를 비교해 그사이 저장을 덮지 않는다(QA P7-4 I-1) */
export const REV_KEY = 'hubRev';
const newRev = () => Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 8);

function defaultIdb() {
  return {
    async getOne(k) {
      const db = await openDb();
      try { return await new Promise((resolve, reject) => { const q = db.transaction('store').objectStore('store').get(k); q.onsuccess = () => resolve(q.result); q.onerror = () => reject(q.error); }); }
      finally { db.close(); }
    },
    async putMany(entries, check) {
      const db = await openDb(); // 옛 openIDB와 같게: 처음이면 store를 만든다
      try {
        await new Promise((resolve, reject) => {
          const tx = db.transaction('store', 'readwrite'), st = tx.objectStore('store');
          let conflict = false;
          tx.oncomplete = () => resolve();
          tx.onerror = () => reject(tx.error || new Error('저장 실패'));
          tx.onabort = () => reject(conflict ? conflictError() : (tx.error || new Error('저장 취소됨')));
          // 같은 트랜잭션 안에서 지금 값을 읽고 → 허브가 본 값과 같을 때만 쓴다(그사이 다른 탭이 쓴 것을 덮지 않게)
          const cur = {};
          let left = entries.length;
          const write = () => {
            if (check && !check(cur)) { conflict = true; tx.abort(); return; }
            for (const [k, v] of entries) st.put(v, k);
          };
          // 읽을 키: 확인이 정한 것(check.readKeys — 원격 받기는 hubRev 하나, 15만 행을 다시 읽지 않게) 또는 쓰는 키 전부.
          //   읽기가 끝난 뒤(앞에 줄 선 저장 트랜잭션이 끝난 뒤) 확인한다
          const readKeys = check ? (check.readKeys || entries.map(e => e[0])) : [];
          if (!readKeys.length) { write(); return; }
          left = readKeys.length;
          for (const k of readKeys) {
            const r = st.get(k);
            r.onsuccess = () => { cur[k] = r.result; if (--left === 0) write(); };
          }
        });
      } finally { db.close(); }
    },
  };
}

/** 통째로 갈아 끼우는 큰 키: 기준에 이 키를 읽은 적이 없으면(메뉴가 덜 읽었거나 메모리가 빔) 충돌 확인을 할 수 없어 쓰지 않는다(QA P51-2 I-1) */
export const NEEDS_BASE = ['dbData', 'dbFiles', 'actualInflowData', 'actualInflowFiles'];
export const UNREAD_NOTE = '저장된 자료를 아직 다 읽지 못해 저장하지 않았습니다. 잠시 뒤 다시 해 주세요.';
export const CONFLICT_NOTE = '다른 창에서 먼저 바꾼 내용이 있어 저장하지 않았습니다. 최신 내용으로 다시 불러왔으니 한 번 더 해 주세요.';
function conflictError() { const e = new Error(CONFLICT_NOTE); e.code = 'conflict'; return e; }
// 저장소는 읽을 때 null을 뺀다(옛 [학습 초기화]가 null을 씀) → 확인에서도 null과 없음을 같게 본다
const norm = v => (v === undefined ? null : v);
/** 저장 직전 확인의 같음. DB 행(15만)은 JSON 글자로 바꾸면 트랜잭션 안에서 화면이 멈춰 행 필드 비교 */
export function sameStored(k, a, b) {
  if (k === 'dbData') return sameRows(norm(a), norm(b));
  return JSON.stringify(norm(a)) === JSON.stringify(norm(b));
}

/**
 * puts = { 키: 값 }. deps = { idb, storage, post }는 테스트용.
 * 실패하면 reject(무엇도 바꾸지 않음).
 */
/** 내 저장이 끝난 뒤의 기준값: 앞 기준 + 내가 쓴 값(그사이 바깥 변경은 넣지 않음 → 세션이 모르는 변경은 다음 저장에서 막힘) */
export function mergeBase(base, puts) {
  const b = base || { known: [], raw: {} };
  return { known: [...new Set([...b.known, ...Object.keys(puts)])], raw: { ...b.raw, ...puts } };
}

/**
 * 원격 예상 데이터를 이 PC에 받는다(7단계, 옛 loadFromJSON·[취소] 자리). 이 PC 값을 버리고 받는 것이라 충돌 확인 없이 한 트랜잭션에 덮는다.
 * 다 쓴 뒤에만 lastSyncTime = 원격 시각, localDirty 지움(옛 clearDirty), 옛 탭 알림, 허브 메모리 다시 읽기.
 * 돌려줌: 'adopted' | 'same'(이 PC가 같거나 더 새것) | 'empty'(원격 DB 행 없음) | 'offline'(못 받음·못 풂) | 'changed'(받는 사이 이 PC에서 새로 저장함, 안 씀). 쓰기 실패는 던진다.
 */
export async function adoptRemote(deps = {}) {
  const storage = deps.storage || globalThis.localStorage;
  const count = deps.writeCount || writeCount;
  const idb = deps.idb || defaultIdb();
  // 받기 시작할 때의 저장 수·변경 표시·허브 저장 번호. 받는 사이(3MB 몇 초) 이 탭·다른 탭이 저장하면 덮지 않는다(QA P7-3 I-1, P7-4 I-1)
  const seq = count(), dirty0 = storage.getItem('localDirty') === '1';
  const rev0 = idb.getOne ? await idb.getOne(REV_KEY) : undefined;
  // expect = { seq, rev }: 부른 쪽이 자기 저장 직후 본 저장 수·번호. 그 뒤 이 PC에 다른 저장이 있었으면 받지 않는다(최종 검토 I-1)
  const ex = deps.expect;
  if (ex && (ex.seq !== seq || (ex.rev !== undefined && rev0 !== undefined && rev0 !== ex.rev))) return 'changed';
  const p = await (deps.fetchRemote || fetchRemotePayload)();
  if (p === undefined) return 'offline';
  if (!Array.isArray(p.dbData) || !p.dbData.length) return 'empty'; // 원격이 비었으면 「같거나 더 새것」이 아니라 따로 알림(QA P7-2 M-3)
  const hasLocal = await (deps.hasLocal || localHasData)();
  if (!shouldAdopt(p, { hasLocal, localTs: storage.getItem('lastSyncTime') || '' })) return 'same';
  const puts = adoptPuts(p);
  const keys = Object.keys(puts);
  // 값 충돌은 보지 않는다(이 PC 값을 버리고 받는 것 = 옛 [취소]). 같은 트랜잭션 안에서 hubRev만 읽어(앞서 시작한 저장이 끝난 뒤) 그사이 새 저장만 본다
  const untouched = cur => (cur[REV_KEY] ?? null) === (rev0 ?? null) && count() === seq && (dirty0 || storage.getItem('localDirty') !== '1');
  untouched.readKeys = [REV_KEY];
  try { await idb.putMany(keys.map(k => [k, puts[k]]), untouched); }
  catch (err) { if (err && err.code === 'conflict') return 'changed'; throw err; }
  try {
    if (p.lastSyncTime) storage.setItem('lastSyncTime', p.lastSyncTime);
    storage.removeItem('localDirty');
  } catch { /* 저장 공간 없음 — IDB는 이미 씀 */ }
  (deps.post || postHubWrite)(keys);
  await (deps.refresh || (async () => { markForecastStale(); await refreshForecast(); }))();
  return 'adopted';
}

export async function writeForecast(puts, deps = {}) {
  const keys = Object.keys(puts || {});
  if (!keys.length) return;
  const bad = keys.filter(k => !WRITABLE_KEYS.includes(k));
  if (bad.length) throw new Error('허브가 쓸 수 없는 키: ' + bad.join(', '));
  const blocked = writeBlockedReason();
  if (blocked) { const e = new Error(blocked); e.code = 'blocked'; throw e; }
  const idb = deps.idb || defaultIdb();
  const storage = deps.storage || globalThis.localStorage;
  const post = deps.post || postHubWrite;
  const base = deps.base || baseValues(keys);
  if (keys.some(k => NEEDS_BASE.includes(k) && !base.known.includes(k))) { const e = new Error(UNREAD_NOTE); e.code = 'blocked'; throw e; }
  const check = cur => keys.every(k => !base.known.includes(k) || sameStored(k, cur[k], base.raw[k]));
  const rev = newRev();
  try { await idb.putMany([...keys.map(k => [k, puts[k]]), [REV_KEY, rev]], check); }
  catch (err) { if (err && err.code === 'conflict' && err.message !== CONFLICT_NOTE) throw conflictError(); throw err; }
  // 원격 받기에서 이 PC 값을 그대로 두는 키(영업일 토글)만 바꿨으면 동기화할 것이 없다 → ● 동기화를 띄우지 않음(QA M-1)
  if (!keys.every(k => LOCAL_ONLY_KEYS.includes(k))) { try { storage.setItem('localDirty', '1'); } catch { /* 저장 공간 없음 — IDB는 이미 씀 */ } }
  post(keys);
  applyLocalPuts(puts);
  return { rev };
}
