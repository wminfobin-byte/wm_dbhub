// 이 파일이 하는 일: 공용폴더 자동 불러오기의 기록(연결한 폴더 핸들, 이미 읽은 파일 표)을 옛 대시보드와 같은 저장소 키에 바로 읽고 쓴다(5-1단계).
//   옛도 이 두 키는 동기화하지 않고 「바뀜」 표시(markDirty)도 하지 않는다 → 쓰기 모듈(writeForecast)을 거치지 않는다(localDirty·옛 탭 다시 읽기가 붙지 않게).
// 읽고 쓰는 저장소 키: IndexedDB db_forecast_idb/store의 fsRoot(「09_WM_데일리 성과 RAW」 폴더 핸들), autoDbSeen({파일명: 수정 시각, '@att': 근태 수정 시각})
// 부르는 감시 프로그램 파일: 없음

function defaultIdb() {
  const open = () => new Promise((resolve, reject) => {
    const req = indexedDB.open('db_forecast_idb', 1);
    req.onupgradeneeded = e => { const d = e.target.result; if (!d.objectStoreNames.contains('store')) d.createObjectStore('store'); };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error || new Error('IndexedDB를 열지 못함'));
    req.onblocked = () => reject(new Error('IndexedDB가 다른 탭에 막혀 있음'));
  });
  const run = async (mode, fn) => {
    const db = await open();
    try {
      return await new Promise((resolve, reject) => {
        const tx = db.transaction('store', mode), r = fn(tx.objectStore('store'));
        tx.oncomplete = () => resolve(r && r.result);
        tx.onerror = () => reject(tx.error || new Error('저장소 오류'));
        tx.onabort = () => reject(tx.error || new Error('저장 취소됨')); // 저장 공간 부족 등(끝나지 않는 약속으로 자동 불러오기가 잠기지 않게, QA P51-2 M-3)
      });
    } finally { db.close(); }
  };
  return { get: k => run('readonly', st => st.get(k)), put: (k, v) => run('readwrite', st => { st.put(v, k); }) };
}
const idbOf = deps => (deps && deps.idb) || defaultIdb();

export async function getFsRoot(deps) { return (await idbOf(deps).get('fsRoot')) || null; }
export async function putFsRoot(h, deps) { await idbOf(deps).put('fsRoot', h); }
export async function getAutoDbSeen(deps) { const v = await idbOf(deps).get('autoDbSeen'); return v && typeof v === 'object' ? v : {}; }
export async function putAutoDbSeen(seen, deps) { await idbOf(deps).put('autoDbSeen', seen); }
