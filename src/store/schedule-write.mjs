// 이 파일이 하는 일: 차주 예상 화면 밖(부킹 파일 반영, 설정 → 부킹 [확인], ① 슬롯 소재)에서 스케줄 목록을 고쳐 쓰는 길 하나.
//   쓰기 전에 공용폴더 권한과 「이 PC가 공용 파일과 맞는가」를 보고(공용 파일이 더 새것이면 안 올린 변경이 없을 때만 받아 온 뒤),
//   지금 저장된 schedules를 기준으로 고친 목록을 쓴다(그사이 다른 창이 썼으면 한 번 다시 읽어 다시). 쓴 뒤 바로 공용폴더에 올린다.
// 읽고 쓰는 저장소 키: IndexedDB db_forecast_idb/store schedules(읽기·쓰기는 forecast-writer로), localStorage lastSyncTime·localDirty(읽기)
// 부르는 감시 프로그램 파일: 없음
import { writeForecast, adoptRemote, CONFLICT_NOTE } from './forecast-writer.mjs';
import { writeBlockedReason, remoteSyncTs, writeCount, NO_SYNC_TS_NOTE, WRITE_BLOCKED_NOTE, FOLDER_OFFLINE_NOTE } from './forecast-store.mjs';
import { remoteMode, remoteFetch } from './forecast-remote.mjs';
import { realFs } from './hub-fs.mjs';

export const FOLDER_NOTE = '공용폴더 권한이 없어서 스케줄을 고치지 않았습니다. [공용폴더 허용]을 눌러 주세요.';
export const SAVE_NOTE = '스케줄을 저장하지 못했습니다. 잠시 뒤 다시 해 주세요.';

function readIdb() {
  return {
    async getMany(keys) {
      const db = await new Promise((resolve, reject) => {
        const q = indexedDB.open('db_forecast_idb');
        q.onupgradeneeded = () => { if (!q.result.objectStoreNames.contains('store')) q.result.createObjectStore('store'); };
        q.onsuccess = () => resolve(q.result); q.onerror = () => reject(q.error);
      });
      try {
        const st = db.transaction('store').objectStore('store');
        const out = {};
        await Promise.all(keys.map(k => new Promise((resolve, reject) => { const r = st.get(k); r.onsuccess = () => { out[k] = r.result; resolve(); }; r.onerror = () => reject(r.error); })));
        return out;
      } finally { db.close(); }
    },
  };
}

function defaults(deps) {
  const storage = deps.storage || globalThis.localStorage;
  return {
    storage,
    folder: deps.folder ?? remoteMode(storage) === 'folder',
    canFolder: deps.canFolder || (async () => { try { const r = await realFs.getRoot(); return !!r && r.permission === 'granted'; } catch { return false; } }),
    remoteTs: deps.remoteTs || (() => remoteSyncTs(remoteFetch(globalThis.fetch.bind(globalThis)))),
    adopt: deps.adopt || (expect => adoptRemote(expect ? { expect } : {})),
    count: deps.count || writeCount,
    blocked: deps.blocked || writeBlockedReason,
    idb: deps.idb || readIdb(),
    write: deps.write || writeForecast,
    // 쓴 뒤 올리기: 5분 자동 동기화와 같은 길(예상 화면을 안 연 PC도 바로 올라가게). 결과: 'pushed' | 'skipped' | 'failed'
    sync: deps.sync || (() => import('./forecast-sync.mjs').then(m => m.syncQueued({ auto: true }))), // 올리는 중이면 끝난 뒤 한 번 더(I-5)
  };
}

/**
 * mutate(list) → 고친 목록(새 배열) 또는 null(안 바꿈). 다시 할 때 또 부르므로 지금 목록만 보고 고친다.
 * 돌려줌: { ok: true, changed, synced?: Promise<올리기 결과> } | { ok: false, note }
 */
export function updateSchedules(mutate, deps = {}) { return attempt(mutate, deps, false); }

async function attempt(mutate, deps, retried) {
  const d = defaults(deps);
  if (d.folder) {
    if (!await d.canFolder()) return { ok: false, note: FOLDER_NOTE };
    const lts = d.storage.getItem('lastSyncTime') || '';
    if (!lts) return { ok: false, note: NO_SYNC_TS_NOTE };
    const rts = await d.remoteTs();
    if (rts === undefined) return { ok: false, note: FOLDER_OFFLINE_NOTE }; // Y: 끊김 — 미루고 알린다(QA T4 I-1)
    if (rts && rts > lts) {
      if (d.storage.getItem('localDirty') === '1') return { ok: false, note: WRITE_BLOCKED_NOTE };
      const a = await d.adopt();
      if (a !== 'adopted' && a !== 'same') return { ok: false, note: WRITE_BLOCKED_NOTE };
    }
  }
  const blocked = d.blocked();
  if (blocked) return { ok: false, note: blocked };
  const wasClean = d.storage.getItem('localDirty') !== '1';
  for (let i = 0; i < 2; i++) {
    const raw = await d.idb.getMany(['schedules']);
    const list = Array.isArray(raw.schedules) ? raw.schedules : [];
    const next = mutate(list);
    if (!next) return { ok: true, changed: false };
    let mark;
    try {
      const w = await d.write({ schedules: next }, { base: { known: ['schedules'], raw: { schedules: raw.schedules } } });
      mark = { seq: d.count(), rev: w && w.rev }; // 내 저장 직후. 받기 전에 이 PC에 다른 저장이 있었으면 받지 않는다(최종 검토 I-1)
    } catch (err) {
      if (err && err.code === 'conflict') continue;
      if (err && err.code === 'blocked') return { ok: false, note: err.message };
      console.error(err);
      return { ok: false, note: SAVE_NOTE };
    }
    // 쓰고 올리는 사이 다른 PC가 먼저 올렸으면 이 PC는 안 올린 변경을 든 채 뒤처져 다음 쓰기가 모두 막힌다(QA T4 I-2).
    //   쓰기 전에 깨끗했으면(방금 쓴 것뿐) 원격을 받아 그 위에 한 번 다시 고친다. 원래 안 올린 변경이 있었으면 사람이 [동기화]로 고른다
    const synced = (async () => {
      const res = await d.sync();
      if (res === 'pushed' || retried || !wasClean || !d.folder) return res;
      const rts2 = await d.remoteTs();
      if (!(rts2 && rts2 > (d.storage.getItem('lastSyncTime') || ''))) return res;
      if (d.count() !== mark.seq) return res; // 그사이 이 PC에서 또 저장함 → 받으면 그 저장이 지워짐. 안 올린 채 두고 [동기화]로
      if (await d.adopt(mark) !== 'adopted') return res;
      const again = await attempt(mutate, deps, true);
      return again.ok ? (again.synced ? await again.synced : 'skipped') : 'failed';
    })().catch(e => { console.error(e); return 'failed'; });
    return { ok: true, changed: true, synced };
  }
  return { ok: false, note: CONFLICT_NOTE };
}
