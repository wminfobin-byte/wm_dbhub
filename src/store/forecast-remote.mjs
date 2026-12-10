// 이 파일이 하는 일: 예상 데이터의 원격 통로(설계 226줄). 바꾸는 날 전에는 옛 사이트의 공개 data.json(GitHub),
//   뒤에는 공용폴더 _자동백업/예상_데이터.json. 옛 동기화 함수(saveToGitHub·loadFromJSON 규칙)는 그대로 두고
//   fetch만 바꿔 끼운다 — data.json 읽기와 GitHub contents GET/PUT을 공용폴더 파일 읽기·쓰기로.
// 읽고 쓰는 저장소 키: localStorage hub.remoteMode(시험용으로 모드를 바꿀 때만) / 공용폴더 FOLDER_DATA_PATH
// 부르는 감시 프로그램 파일: 없음
import { realFs } from './hub-fs.mjs';

// 바꾸는 날(docs/swap-day.md) 'folder'로 바꿔 배포한다
export const REMOTE_MODE = 'folder'; // 12-10 바꾸는 날: 예상 데이터 원본 = 공용폴더 예상_데이터.json
export const FOLDER_DATA_PATH = '00_2023년 이전자료/10000_고객사업팀/00 DB_분배/_자동백업/예상_데이터.json';

const ls = () => { try { return globalThis.localStorage || null; } catch (e) { return null; } };
/** 시험용 덮어쓰기(hub.remoteMode)는 folder 쪽으로만 듣는다 — 바꾼 뒤 github 값이 남은 PC가 공개 레포에 다시 올리지 않게 */
/** 기본 모드. 테스트 실행기만 __HUB_TEST_REMOTE_MODE로 고정한다(tests/setup-mode.mjs — REMOTE_MODE를 바꿔도 github 전제 테스트가 그대로 돌게). 화면에서는 늘 REMOTE_MODE */
export function defaultRemoteMode() {
  const g = globalThis.__HUB_TEST_REMOTE_MODE;
  return g === 'github' || g === 'folder' ? g : REMOTE_MODE;
}
export function remoteMode(storage = ls(), def = defaultRemoteMode()) {
  let m = null;
  try { m = storage && storage.getItem('hub.remoteMode'); } catch (e) { /* 없음 */ }
  return m === 'folder' ? 'folder' : def;
}

/** 옛 함수가 부르는 상대 주소(data.json, yesang_template.xlsx)를 옛 사이트 것으로 — 허브 폴더에는 없다 */
export function oldAssetFetch(f) {
  return (u, o) => f(/^(data\.json|yesang_template\.xlsx)/.test(String(u)) ? '../wmdbpick/' + u : u, o);
}

const isData = u => /^(\.\.\/wmdbpick\/)?data\.json(\?|$)/.test(String(u));
const isApi = u => /^https:\/\/api\.github\.com\/repos\/[^/]+\/[^/]+\/contents\//.test(String(u));
const resp = (body, status) => new Response(body, { status, headers: { 'content-type': 'application/json' } });
// 옛 PUT 본문: btoa(unescape(encodeURIComponent(글))) → 글
const unB64 = b64 => { const bin = atob(b64); const u = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) u[i] = bin.charCodeAt(i); return new TextDecoder('utf-8', { ignoreBOM: true }).decode(u); };
const rangeOf = o => { const h = o && o.headers; const v = h && (typeof h.get === 'function' ? h.get('Range') : h.Range || h.range); const m = v && /bytes=0-(\d+)/.exec(v); return m ? Number(m[1]) + 1 : 0; };
export const MISSING_NOTE = '공용폴더에 예상_데이터.json이 아직 없어서 올리지 않았습니다. 바꾸는 날 체크리스트대로 파일을 먼저 옮겨 주세요.';

/** 공용폴더 통로. 뿌리가 없거나 쓰기 허용 전이면 503(묻지 않음 — 묻는 것은 화면 버튼). base = 데이터가 아닌 주소를 받을 fetch.
 *  쓰기(PUT)는 이 통로로 바로 앞에 원격 파일을 제대로 읽었을 때만 한다(QA P7-1 I-1·I-2): 옛 saveToGitHub는 읽기 실패를 삼키고
 *  그대로 올리는데, 공용폴더는 남이 쓰는 순간 읽기만 실패할 수 있다 → 더 새 파일을 확인 없이 덮지 않게. 파일이 없으면(바꾸는 날
 *  복사 전) 오래된 PC가 자기 자료로 원본을 만들지 않게 쓰지 않는다. 통로는 동기화 한 번마다 새로 만든다(forecast-sync). */
export function folderFetch(fs, base) {
  const root = async () => { const r = fs && await fs.getRoot(); return r && r.permission === 'granted' ? r.handle : null; };
  const assets = base ? oldAssetFetch(base) : null;
  let lastRead = null; // null = 안 읽음 | 'ok' | 'missing' | 'failed'
  return async (u, o = {}) => {
    if (isData(u)) {
      const h = await root();
      if (!h) { lastRead = 'failed'; return resp('', 503); }
      const n = rangeOf(o);
      let text;
      try { text = n && fs.readHead ? await fs.readHead(h, FOLDER_DATA_PATH, n) : await fs.readText(h, FOLDER_DATA_PATH); }
      catch (e) { lastRead = 'failed'; return resp('', 503); }
      lastRead = text == null ? 'missing' : 'ok';
      return text == null ? resp('', 404) : resp(text, 200);
    }
    if (isApi(u)) {
      const h = await root();
      if (!h) return resp(JSON.stringify({ message: '공용폴더를 연결해 주세요' }), 503);
      if ((o.method || 'GET') !== 'PUT') return resp(JSON.stringify({ sha: 'folder' }), 200);
      if (lastRead !== 'ok') return resp(JSON.stringify({ message: lastRead === 'missing' ? MISSING_NOTE : '공용폴더의 예상 데이터를 읽지 못해서 올리지 않았습니다. 잠시 뒤 다시 해 주세요.' }), 503);
      const body = JSON.parse(o.body || '{}');
      await fs.writeText(h, FOLDER_DATA_PATH, unB64(body.content || ''));
      return resp(JSON.stringify({ content: { sha: 'folder' } }), 200);
    }
    if (!assets) throw new Error('알 수 없는 주소 ' + u);
    return assets(u, o);
  };
}

/** 모드에 맞는 통로 */
export function remoteFetch(base, fs = realFs, storage = ls()) {
  return remoteMode(storage) === 'folder' ? folderFetch(fs, base) : oldAssetFetch(base);
}

/** folder 모드면 옛 saveToGitHub가 토큰을 묻거나 지우지 않게 gh_token 자리만 바꾼 저장소 */
export function syncStorage(storage) {
  if (remoteMode(storage) !== 'folder') return storage;
  return {
    getItem: k => (k === 'gh_token' ? 'folder' : storage.getItem(k)),
    setItem: (k, v) => { if (k !== 'gh_token') storage.setItem(k, v); },
    removeItem: k => { if (k !== 'gh_token') storage.removeItem(k); },
  };
}
