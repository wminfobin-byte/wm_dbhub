// 이 파일이 하는 일: 신입 재콜 예약 규칙(순수, 12-23 사용자). 「재콜 분배 관리」에 신입 이름·상품·재콜 시작일·신규 DB 분배일(비워도 됨)을
//   적어 두면, 재콜 분배가 그날(분배일, 10:00) 분배 직전에 1-3 사용자 관리 재콜그룹을 바꾼다.
//   재콜 시작일부터는 신입 그룹(영어 4 · 제2외국어 8 · 톡이즈 9), 신규 DB 분배일부터는 기존 인원과 같은 그룹(영어 2 · 제2외국어 7 · 톡이즈 9).
//   허브(src/forecast/recall*.mjs)와 감시 프로그램(cms_auto/recall_newbie.mjs)이 같이 부른다. 브라우저 API·파일 접근 없음.
// 설정 모양: settings.newbies = [{ name:'(R_유성)최민선', prod:'english'|'second'|'talkis', recallFrom:'YYYY-MM-DD', dbFrom:'YYYY-MM-DD'|'' }]

export const NB_GROUPS = {
  english: { label: '영어', recall: '4', db: '2' },
  second: { label: '제2외국어', recall: '8', db: '7' },
  talkis: { label: '톡이즈', recall: '9', db: '9' },
};
export const NB_PRODUCTS = Object.keys(NB_GROUPS);
const DAY = /^\d{4}-\d{2}-\d{2}$/;
const isObj = v => v !== null && typeof v === 'object' && !Array.isArray(v);
const md = d => { const m = /^\d{4}-(\d{2})-(\d{2})$/.exec(String(d || '')); return m ? `${+m[1]}/${+m[2]}` : ''; };

/** 같은 사람·상품을 가리키는 열쇠(감시 프로그램 기록에 씀) */
export const nbKey = e => `${e && e.prod}|${String((e && e.name) || '').trim()}`;

/** 분배일 D에 그 신입이 있어야 할 재콜그룹 → {stage:'recall'|'db', group} | null(재콜 시작일 전) */
export function nbWant(e, D) {
  const g = isObj(e) ? NB_GROUPS[e.prod] : null;
  if (!g || !DAY.test(D || '')) return null;
  if (DAY.test(e.dbFrom || '') && D >= e.dbFrom) return { stage: 'db', group: g.db };
  if (DAY.test(e.recallFrom || '') && D >= e.recallFrom) return { stage: 'recall', group: g.recall };
  return null;
}

/** 저장 전 검사(빈 배열이면 통과). cms_auto validateSettings도 같은 글을 쓴다 */
export function nbErrors(list) {
  if (list === undefined) return [];
  if (!Array.isArray(list)) return ['신입 재콜 예약 모양이 맞지 않습니다'];
  const out = [], seen = new Set();
  list.forEach((e, i) => {
    if (!isObj(e)) { out.push(`신입 ${i + 1}번째: 모양이 맞지 않습니다`); return; }
    const name = String(e.name || '').trim(), who = name ? `신입 ${name}` : `신입 ${i + 1}번째`;
    if (!name) out.push(`${who}: 이름을 적어 주세요`);
    if (!NB_GROUPS[e.prod]) out.push(`${who}: 상품(영어·제2외국어·톡이즈)을 골라 주세요`);
    if (!DAY.test(e.recallFrom || '')) out.push(`${who}: 재콜 시작일을 적어 주세요`);
    if (e.dbFrom && !DAY.test(e.dbFrom)) out.push(`${who}: 신규 DB 분배일이 날짜가 아닙니다`);
    if (DAY.test(e.dbFrom || '') && DAY.test(e.recallFrom || '') && e.dbFrom < e.recallFrom) out.push(`${who}: 신규 DB 분배일이 재콜 시작일보다 앞입니다`);
    const k = nbKey(e);
    if (name && seen.has(k)) out.push(`${who}: 같은 상품에 두 번 들어 있습니다`);
    seen.add(k);
  });
  return out;
}

/** 한 사람 글: '(R_유성)최민선 영어 — 12/28부터 재콜(4그룹), 12/29부터 신규 DB(2그룹)' */
export function nbText(e) {
  if (!isObj(e)) return '';
  const g = NB_GROUPS[e.prod] || { label: e.prod, recall: '?', db: '?' };
  const db = DAY.test(e.dbFrom || '') ? `, ${md(e.dbFrom)}부터 신규 DB(${g.db}그룹)` : ', 신규 DB 분배일 미정';
  return `${String(e.name || '').trim()} ${g.label} — ${md(e.recallFrom)}부터 재콜(${g.recall}그룹)${db}`;
}

/** 목록 글(변경 기록용) */
export const nbListText = list => (Array.isArray(list) && list.length ? list.map(nbText).join(' / ') : '없음');

/** 감시 프로그램 기록(state[nbKey] = {recall?:{at, D, from, to}, db?:{…}})으로 본 한 사람 상태 글 */
export function nbStatus(e, st, today) {
  const s = (isObj(st) && st[nbKey(e)]) || {};
  const g = NB_GROUPS[e.prod];
  if (!g) return '';
  const done = x => `${md(x.D)} 분배 전 ${x.from || '없음'}→${x.to}그룹`;
  if (s.db) return `끝남 · ${done(s.db)}`;
  if (s.recall) return `재콜 중 · ${done(s.recall)}${DAY.test(e.dbFrom || '') ? ` · ${md(e.dbFrom)} 분배 전 ${g.db}그룹으로` : ' · 신규 DB 분배일을 적으면 그날 바꿈'}`;
  if (DAY.test(today || '') && e.recallFrom <= today) return '바꿀 차례(그날 재콜 분배 직전에 바꿈)';
  return `예정 · ${md(e.recallFrom)} 분배 전 ${g.recall}그룹으로`;
}

// ── 고치기(설정을 새로 만들어 돌려줌, 원본은 그대로) ──
const clone = o => JSON.parse(JSON.stringify(o || {}));
const clean = e => ({ name: String(e.name || '').trim(), prod: String(e.prod || ''), recallFrom: String(e.recallFrom || ''), dbFrom: String(e.dbFrom || '') });
/** 한 사람 넣기 */
export function nbAdd(settings, e) {
  const s = clone(settings);
  s.newbies = [...(Array.isArray(s.newbies) ? s.newbies : []), clean(e)];
  return s;
}
/** nbKey로 한 사람 빼기(목록이 비면 칸을 지움) */
export function nbDel(settings, key) {
  const s = clone(settings);
  s.newbies = (Array.isArray(s.newbies) ? s.newbies : []).filter(e => nbKey(e) !== key);
  if (!s.newbies.length) delete s.newbies;
  return s;
}
/** nbKey로 한 사람 날짜 바꾸기(patch = {recallFrom?, dbFrom?}) */
export function nbSet(settings, key, patch) {
  const s = clone(settings);
  s.newbies = (Array.isArray(s.newbies) ? s.newbies : []).map(e => (nbKey(e) === key ? clean({ ...e, ...patch }) : e));
  return s;
}
/** 저장 전 미리 보기 글: 넣음·뺌·바꿈 */
export function nbChangeLines(before, after) {
  const B = Array.isArray(before) ? before : [], A = Array.isArray(after) ? after : [];
  const bk = new Map(B.map(e => [nbKey(e), e])), ak = new Map(A.map(e => [nbKey(e), e]));
  const out = [];
  for (const [k, e] of ak) {
    const o = bk.get(k);
    if (!o) out.push(`신입 재콜 예약 추가: ${nbText(e)}.`);
    else if (o.recallFrom !== e.recallFrom || (o.dbFrom || '') !== (e.dbFrom || '')) out.push(`신입 재콜 예약 변경: ${nbText(e)}.`);
  }
  for (const [k, e] of bk) if (!ak.has(k)) out.push(`신입 재콜 예약 삭제: ${String(e.name || '').trim()} ${(NB_GROUPS[e.prod] || { label: e.prod }).label}.`);
  return out;
}
