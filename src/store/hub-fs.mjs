// 이 파일이 하는 일: 목표 도구와 같은 공용폴더(700_영업관리실) 핸들로 허브 계정 목록·작업 기록 파일을 읽고 쓴다.
//   핸들은 목표 도구가 IndexedDB wmTargetFS(kv)의 root 키에 기억해 둔 것을 그대로 쓴다(fsaccess.js와 같은 이름, 테스트로 대조).
//   권한은 묻지 않고 지금 상태만 본다. 묻기(askWrite·connectRoot)는 버튼 클릭 안에서만 부른다.
// 읽고 쓰는 저장소 키: IndexedDB wmTargetFS/kv/root / 부르는 감시 프로그램 파일: 없음

export const KV_DB = 'wmTargetFS';
export const MARKERS = ['04_영업관리실 성과', '00_2023년 이전자료'];

function kv() {
  return new Promise((res, rej) => {
    const r = indexedDB.open(KV_DB, 1);
    r.onupgradeneeded = () => r.result.createObjectStore('kv');
    r.onsuccess = () => res(r.result);
    r.onerror = () => rej(r.error);
    r.onblocked = () => rej(new Error('공용폴더 기억 저장소가 다른 창에 막혀 있습니다.'));
  });
}
async function kvGet(k) {
  try { const d = await kv(); return await new Promise(r => { const q = d.transaction('kv').objectStore('kv').get(k); q.onsuccess = () => r(q.result); q.onerror = () => r(null); }); }
  catch (e) { return null; }
}
async function kvSet(k, v) {
  const d = await kv();
  await new Promise((ok, bad) => { const t = d.transaction('kv', 'readwrite'); t.objectStore('kv').put(v, k); t.oncomplete = ok; t.onerror = () => bad(t.error); t.onabort = () => bad(t.error); });
}

export const supported = () => typeof window !== 'undefined' && typeof window.showDirectoryPicker === 'function';

// 기억해 둔 핸들과 쓰기 권한 상태: {handle, permission:'granted'|'prompt'|'denied'} 또는 null
export async function getRoot() {
  if (typeof indexedDB === 'undefined') return null;
  const h = await kvGet('root');
  if (!h) return null;
  try { return { handle: h, permission: await h.queryPermission({ mode: 'readwrite' }) }; }
  catch (e) { return null; }
}

export async function isRoot(h) {
  for (const m of MARKERS) { try { await h.getDirectoryHandle(m); return true; } catch (e) { /* 다음 */ } }
  return false;
}

/** 폴더를 잘못 골랐을 때(흔히 700_영업관리실을 두 번 눌러 안으로 들어간 경우) */
export const wrongFolderNote = name => '고른 폴더: ' + name + '\nY: 드라이브 바로 아래의 700_영업관리실 폴더를 골라 주세요. 700_영업관리실을 한 번만 클릭하고(안으로 들어가지 않습니다) [폴더 선택]을 누릅니다.';

// 버튼 클릭 안에서. 취소하면 null. 목표 도구 [공용폴더 연결]과 같은 창 id·같은 확인.
export async function connectRoot() {
  if (!supported()) throw new Error('이 브라우저는 폴더 연결을 지원하지 않습니다. 크롬이나 엣지에서 열어 주세요.');
  let h;
  try { h = await window.showDirectoryPicker({ id: 'wmtarget', mode: 'readwrite' }); }
  catch (e) { if (e && e.name === 'AbortError') return null; throw e; }
  if (!await isRoot(h)) throw new Error(wrongFolderNote(h.name));
  await kvSet('root', h);
  return h;
}

// 버튼 클릭 안에서, 다른 await보다 먼저
export async function askWrite(h) {
  try { if ((await h.queryPermission({ mode: 'readwrite' })) === 'granted') return true; } catch (e) { /* 아래에서 묻는다 */ }
  try { return (await h.requestPermission({ mode: 'readwrite' })) === 'granted'; } catch (e) { return false; }
}

const split = rel => String(rel || '').split(/[\\/]+/).filter(Boolean);
async function dirOf(root, parts, create) {
  let d = root;
  for (const p of parts) d = await d.getDirectoryHandle(p, create ? { create: true } : undefined);
  return d;
}
const notFound = e => e && (e.name === 'NotFoundError' || /NotFound/.test(String(e.message || e)));

// 파일 글. 파일이나 폴더가 없으면 null
export async function readText(root, rel) {
  const parts = split(rel);
  try {
    const d = await dirOf(root, parts.slice(0, -1), false);
    const fh = await d.getFileHandle(parts[parts.length - 1]);
    return await (await fh.getFile()).text();
  } catch (e) { if (notFound(e)) return null; throw e; }
}

// 파일 앞 n바이트 글(시각만 볼 때 — 큰 파일을 통째로 읽지 않게). 파일이나 폴더가 없으면 null
export async function readHead(root, rel, n) {
  const parts = split(rel);
  try {
    const d = await dirOf(root, parts.slice(0, -1), false);
    const fh = await d.getFileHandle(parts[parts.length - 1]);
    return await (await fh.getFile()).slice(0, n).text();
  } catch (e) { if (notFound(e)) return null; throw e; }
}

// 파일 바이트(부킹 엑셀처럼 글이 아닌 파일). 파일이나 폴더가 없으면 null
export async function readBytes(root, rel) {
  const parts = split(rel);
  try {
    const d = await dirOf(root, parts.slice(0, -1), false);
    const fh = await d.getFileHandle(parts[parts.length - 1]);
    return await (await fh.getFile()).arrayBuffer();
  } catch (e) { if (notFound(e)) return null; throw e; }
}

// 통째로 쓰기(폴더가 없으면 만든다)
export async function writeText(root, rel, text) {
  const parts = split(rel);
  const d = await dirOf(root, parts.slice(0, -1), true);
  const fh = await d.getFileHandle(parts[parts.length - 1], { create: true });
  const w = await fh.createWritable();
  try { await w.write(text); await w.close(); }
  catch (e) { try { await w.abort(); } catch (e2) { /* 이미 닫힘 */ } throw e; }
}

// 끝에 이어 쓰기(작업 기록 jsonl). 계정·날짜마다 파일이 달라 두 사람이 같은 파일에 쓰지 않는다.
export async function appendText(root, rel, text) {
  const parts = split(rel);
  const d = await dirOf(root, parts.slice(0, -1), true);
  const fh = await d.getFileHandle(parts[parts.length - 1], { create: true });
  const size = (await fh.getFile()).size;
  const w = await fh.createWritable({ keepExistingData: true });
  try { await w.seek(size); await w.write(text); await w.close(); }
  catch (e) { try { await w.abort(); } catch (e2) { /* 이미 닫힘 */ } throw e; }
}

// 폴더 안 파일 이름(없으면 빈 목록)
export async function listNames(root, relDir) {
  let d;
  try { d = await dirOf(root, split(relDir), false); } catch (e) { return []; }
  const out = [];
  for await (const [name, h] of d.entries()) if (h.kind === 'file') out.push(name);
  return out.sort();
}

export const realFs = { getRoot, connectRoot, askWrite, readText, readBytes, readHead, writeText, appendText, listNames, supported };
