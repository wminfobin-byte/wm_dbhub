// 이 파일이 하는 일: 「톡이즈 오전 분배 › 그룹 바꾸기」 화면 모델(순수, 2026-12-18 사용자 요청).
//   센터가 매주 보내는 요청 글(상위권(…)·중위권(나머지)·하위권(…)·하위전담(…))을 읽어 사람별 바꿀 그룹 표를 만들고,
//   감시 프로그램(cms_auto/tz_groups.mjs)에 보낼 요청 본문(그룹 번호별 user_key)을 만든다.
//   상위권 → 톡이즈1, 중위권 → 톡이즈2, 하위권 → 톡이즈3, 하위전담 → 톡이즈4. 「나머지」 = 지금 톡이즈 그룹에 있는데 글에 이름이 없는 사람
import { TZM_GROUPS, TZM_GROUP_SEQ } from './tzm-calc.mjs';

export const TZG_FILES = { req: 'cms_tzgrp_request.json', status: 'cms_tzgrp_status.json' };
const TIER = { 상위권: '톡이즈1', 중위권: '톡이즈2', 하위권: '톡이즈3', 하위전담: '톡이즈4' };
const ORDER = [...TZM_GROUPS, ''];
// 하위전담은 늘 이 두 사람(2026-12-21 사용자 「김병준, 조은혜는 무조건 톡이즈4」) — 글·「나머지」·드롭다운과 상관없이 톡이즈4
export const TZG_FIXED_T4 = ['김병준', '조은혜'];
const bare = s => String(s == null ? '' : s).replace(/^\([^)]*\)/, '').replace(/\s+/g, '');

/** 요청 글 → {named:{그룹:[이름]}, rest: 그룹|null(「나머지」가 들어간 구간), found:[읽은 구간]} */
export function tzgParse(text) {
  const out = { named: {}, rest: null, found: [] };
  for (const m of String(text || '').matchAll(/(상위\s*권|중위\s*권|하위\s*권|하위\s*전담)\s*[(（]([^)）]*)[)）]/g)) {   // 「하위 전담」처럼 띄어 써도(12-21)
    const t = m[1].replace(/\s+/g, ''), g = TIER[t];
    out.found.push(t);
    for (const n of m[2].split(/[,，、/·\s]+/).map(x => x.trim()).filter(Boolean)) {
      if (n === '나머지') out.rest = g;
      else (out.named[g] = out.named[g] || []).push(n);
    }
  }
  return out;
}

/**
 * people = 지금 톡이즈 그룹 사람 [{name,key,group}], codi = 코디 명단 [{name,key}](그룹 밖 사람 찾기),
 * parsed = tzgParse 결과, edits = {key: 그룹|''}(손으로 고친 것), added = [key](추가한 그룹 밖 사람, 톡이즈2로)
 * → {rows:[{key,name,from,to,edited}], counts:{그룹:n}, changed, unknown:[이름], dup:[이름]}
 */
export function tzgRows({ people = [], codi = [], parsed = { named: {}, rest: null }, edits = {}, added = [] } = {}) {
  const rows = new Map();
  for (const p of people) rows.set(+p.key, { key: +p.key, name: p.name, from: p.group || '', to: p.group || '' });
  // 「나머지」는 톡이즈4(하위전담, 고정)를 끌어가지 않는다 — 글에 하위전담 줄이 없어 김병준·조은혜가 톡이즈2로 가고 틱톡이 안 나간 일(12-18 저장, 12-21 발견)
  if (parsed.rest) for (const r of rows.values()) if (r.from !== TZM_GROUPS[3]) r.to = parsed.rest;
  const unknown = [], dup = [], namedAt = new Map();
  const find = n => {
    const inG = people.filter(p => bare(p.name) === n);
    if (inG.length === 1) return { key: +inG[0].key, name: inG[0].name };
    const all = codi.filter(c => bare(c.name) === n);
    if (inG.length > 1 || all.length > 1) { unknown.push(`${n}(같은 이름 ${Math.max(inG.length, all.length)}명)`); return null; }
    if (!all.length) { unknown.push(n); return null; }
    return { key: +all[0].key, name: all[0].name };
  };
  for (const g of TZM_GROUPS) {
    for (const n of parsed.named[g] || []) {
      const hit = find(n);
      if (!hit) continue;
      if (namedAt.has(hit.key) && namedAt.get(hit.key) !== g && !dup.includes(n)) dup.push(n);
      namedAt.set(hit.key, g);
      if (!rows.has(hit.key)) rows.set(hit.key, { key: hit.key, name: hit.name, from: '', to: g });
      else rows.get(hit.key).to = g;
    }
  }
  for (const k of added) {
    const c = codi.find(x => +x.key === +k);
    if (c && !rows.has(+k)) rows.set(+k, { key: +k, name: c.name, from: '', to: TZM_GROUPS[1] });
  }
  for (const [k, g] of Object.entries(edits)) { const r = rows.get(+k); if (r && ORDER.includes(g)) { r.to = g; r.edited = true; } }
  for (const n of TZG_FIXED_T4) {
    const hit = people.find(p => bare(p.name) === n) || codi.find(c => bare(c.name) === n);
    if (!hit) continue;
    const r = rows.get(+hit.key) || { key: +hit.key, name: hit.name, from: '' };
    rows.set(+hit.key, Object.assign(r, { to: TZM_GROUPS[3], fixed: true, edited: false }));
  }
  const list = [...rows.values()].sort((a, b) => ORDER.indexOf(a.to) - ORDER.indexOf(b.to) || ORDER.indexOf(a.from) - ORDER.indexOf(b.from) || bare(a.name).localeCompare(bare(b.name), 'ko'));
  const counts = Object.fromEntries(ORDER.map(g => [g, list.filter(r => r.to === g).length]));
  return { rows: list, counts, changed: list.filter(r => r.to !== r.from).length, unknown, dup };
}

/** 표 → 요청 본문 {to:{seq:[key]}, from:{seq:[key]}} */
export function tzgRequest(rows) {
  const to = {}, from = {}, names = {};
  TZM_GROUP_SEQ.forEach((s, i) => {
    to[s] = rows.filter(r => r.to === TZM_GROUPS[i]).map(r => r.key);
    from[s] = rows.filter(r => r.from === TZM_GROUPS[i]).map(r => r.key);
  });
  for (const r of rows) if (r.key != null && r.name) names[r.key] = r.name;   // 감시 프로그램 오류 글에 번호 대신 이름(12-27 사용자)
  return { to, from, names };
}

/** 지금 그룹: 오전 데이터(불러온 시각 data.at)와 감시 프로그램이 새로 읽은 것(status.current, status.at) 중 새것 → [{name,key,group}] */
export function tzgCurrent(data, status) {
  const people = (data && data.people) || [];
  if (!status || !status.current || !(+status.at > +((data && data.at) || 0))) return people;
  const out = [];
  TZM_GROUP_SEQ.forEach((s, i) => { for (const u of status.current[s] || []) out.push({ name: u.name, key: u.key, group: TZM_GROUPS[i] }); });
  return out;
}
