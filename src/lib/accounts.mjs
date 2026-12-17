// 이 파일이 하는 일: 계정 규칙(설계 7장). 비밀번호 해시(PBKDF2-SHA256 + 계정별 솔트), 메뉴 권한, 계정 목록 파일 모양,
//   이 브라우저 목록과 공용폴더 목록 중 어느 쪽을 쓸지 정하기. 화면·저장소를 건드리지 않는 순수 모듈(해시는 WebCrypto).
//   권한은 화면에서만 숨기는 것이다(목적: 대무자가 헷갈리지 않게). 코드를 아는 사람은 우회할 수 있다.
// 읽고 쓰는 저장소 키: 없음 / 부르는 감시 프로그램 파일: 없음
import { ROUTES } from '../app/routes.mjs';

export const SUPER_ID = 'info_bin';
export const ACCOUNTS_PATH = '00_2023년 이전자료/10000_고객사업팀/00 DB_분배/_자동백업/허브_계정.json';
export const ITER = 100000;
export const APP = 'wm_dbhub_accounts';

// 권한을 줄 수 있는 메뉴(계정 관리는 슈퍼 관리자만이라 빼고)
export const MENU_IDS = ROUTES.filter(r => r.id !== 's-accounts').map(r => r.id);
// 메뉴가 아닌 권한: 어떤 화면 안의 일부 기능만 따로 열어 줄 때 쓴다. under = 계정 관리 화면에서 이 칸을 그릴 메뉴 줄
export const EXTRA_PERMS = [{ id: 'recall-edit', label: '재콜 설정 바꾸기', under: 'd-recall' }];
export const PERM_IDS = [...MENU_IDS, ...EXTRA_PERMS.map(p => p.id)];
export const BUNDLES = {
  deputy: ['home', 'd-today', 'd-rooms', 'd-afternoon', 'help'],
  all: PERM_IDS,
};

export const validId = id => typeof id === 'string' && /^[a-z0-9_]{2,20}$/.test(id);

const enc = new TextEncoder();
const b64 = bytes => { let s = ''; for (const b of bytes) s += String.fromCharCode(b); return btoa(s); };
const unb64 = s => Uint8Array.from(atob(s), c => c.charCodeAt(0));

export async function hashPassword(pw, saltB64, iter = ITER) {
  const salt = saltB64 ? unb64(saltB64) : crypto.getRandomValues(new Uint8Array(16));
  const key = await crypto.subtle.importKey('raw', enc.encode(String(pw)), 'PBKDF2', false, ['deriveBits']);
  const bits = await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt, iterations: iter }, key, 256);
  return { salt: b64(salt), hash: b64(new Uint8Array(bits)), iter };
}

export async function verifyPassword(acc, pw) {
  if (!acc || !acc.salt || !acc.hash) return false;
  const h = await hashPassword(pw, acc.salt, acc.iter || ITER);
  return h.hash === acc.hash;
}

export async function makeAccount({ id, name, pw, menus, now }, iter = ITER) {
  const { salt, hash } = await hashPassword(pw, undefined, iter);
  const acc = { id, name: String(name || ''), salt, hash, iter, menus: id === SUPER_ID ? [] : (menus || []).filter(m => PERM_IDS.includes(m)), createdAt: now };
  if (id === SUPER_ID) acc.super = true;
  return acc;
}

export const emptyFile = () => ({ app: APP, v: 1, rev: 0, savedAt: 0, by: '', accounts: [] });

export function parseFile(text) {
  const o = JSON.parse(text);
  if (!o || o.app !== APP || !Array.isArray(o.accounts) || typeof o.rev !== 'number') throw new Error('허브 계정 목록 파일이 아닙니다.');
  return o;
}

// fn(목록 복사본)으로 고친 새 파일. rev를 하나 올린다.
export function withChange(file, fn, { by, now }) {
  const accounts = JSON.parse(JSON.stringify((file && file.accounts) || []));
  fn(accounts);
  return { app: APP, v: 1, rev: ((file && file.rev) || 0) + 1, savedAt: now, by: by || '', accounts };
}

export function canOpen(acc, routeId) {
  if (!acc) return false;
  if (acc.super) return true;
  if (routeId === 's-accounts') return false;
  return Array.isArray(acc.menus) && acc.menus.includes(routeId);
}

// 메뉴가 아닌 권한 확인: 슈퍼 관리자는 늘 true, 나머지는 권한 목록에 그 id가 있을 때만(메뉴만 받은 것으로는 안 열림)
export function can(acc, permId) {
  if (!acc) return false;
  if (acc.super) return true;
  return Array.isArray(acc.menus) && acc.menus.includes(permId);
}

// 처음 보여 줄 화면: 오늘 할 일이 있으면 그것, 없으면 받은 메뉴 중 첫 화면(새 탭 문서 제외)
export function firstAllowed(acc, routes) {
  return routes.find(r => r.kind !== 'link' && canOpen(acc, r.id)) || null;
}

// local = {file, baseRev, dirty} (이 브라우저), remote = 공용폴더 파일(없으면 null)
// - 공용폴더 파일이 없으면 이 PC 목록을 올린다
// - 이 PC에서 고쳤고 그 바탕이 공용폴더 지금 판이면 올린다
// - 그 밖에 공용폴더가 앞서면 공용폴더 것을 쓴다(이 PC에서 고친 것은 버림 → dropped)
export function mergeFiles(local, remote) {
  const out = (use, push, dropped) => ({ use, push, dropped });
  if (!remote) return local && local.file ? out('local', true, false) : out('same', false, false);
  if (!local || !local.file) return out('remote', false, false);
  if (local.dirty) {
    if (local.baseRev != null && local.baseRev === remote.rev) return out('local', true, false);
    return out('remote', false, true);
  }
  if (local.baseRev === remote.rev) return out('same', false, false);
  return out('remote', false, false);
}
