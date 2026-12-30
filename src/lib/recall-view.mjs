// 이 파일이 하는 일: 「재콜 분배」 화면 모델(순수). 감시 프로그램(cms_auto)이 공용폴더에 쓴 계획·결과·상태 파일과
//   허브가 쓰는 설정 파일을 받아 화면에 그릴 글·표·경고를 만들고, 설정 저장 본문(rev+1·바뀐 칸 기록)을 만든다.
//   허브는 cms_auto를 import하지 않으므로 설정 검사 규칙(editErrors)은 cms_auto/recall_rules.mjs validateSettings를 그대로 옮겨 둔 것이다
//   (tests/recall-view.test.mjs가 같은 경우를 양쪽에 먹여 맞춘다). 브라우저 API·파일 접근 없음, 고객 이름·전화번호는 다루지 않는다.
// 읽고 쓰는 공용폴더 파일(RCL_BRIDGE 아래): recall_plan.json · recall_result.json · cms_recall_status.json (cms_auto가 씀),
//   재콜 분배 이력\recall_YYYYMM.json(40일보다 오래된 결과)·YYMMDD.png(그날 이력 표 그림) (cms_auto가 씀, 읽기만),
//   cms_recall_request.json (허브가 씀, 읽으면 지워짐), 설정 재콜분배_설정.json (허브가 씀)
// 부르는 쪽: 「재콜 분배」 화면(src/forecast/recall.mjs). 파일 모양은 cms_auto/recall_bridge.mjs·recall.mjs(planBody·unitsStatus·handleRequest)·recall_engine.mjs(runUnits) 참고.
//   기본 설정(rclDefaults)도 cms_auto/recall_rules.mjs DEFAULT_SETTINGS를 옮겨 둔 것이다(테스트가 같은지 본다).
import { weeklyErrors, weeklyPathText, timesText } from './gunja-edit.mjs';
import { nbErrors, nbListText } from './recall-newbie.mjs';

// 톡이즈 오전 분배(tzm-view.mjs TZM_BRIDGE)와 같은 통로. 그 모듈을 끌어오지 않게 글로 둔다(테스트가 같은지 본다)
export const RCL_BRIDGE = '04_영업관리실 성과/09_WM_데일리 성과 RAW/데일리 성과 메일 발송 자료/';
export const RCL_FILES = { plan: 'recall_plan.json', result: 'recall_result.json', status: 'cms_recall_status.json', req: 'cms_recall_request.json', newbie: 'recall_newbie_state.json' };
export const RCL_SETTINGS_NAME = '재콜분배_설정.json';
export const RCL_SETTINGS_PATH = '00_2023년 이전자료/10000_고객사업팀/00 DB_분배/_자동백업/' + RCL_SETTINGS_NAME;
export const RCL_LOG_MAX = 200;
export const RCL_HISTORY_DIR = RCL_BRIDGE + '재콜 분배 이력/';
/** 그날 결과가 든 달별 보관 파일 경로('2026-12-18' → …/재콜 분배 이력/recall_202612.json) */
export const historyFileOf = D => `${RCL_HISTORY_DIR}recall_${String(D).slice(0, 4)}${String(D).slice(5, 7)}.json`;
/** 그날 이력 표 그림 경로('2026-12-18' → …/재콜 분배 이력/261218.png) */
export const historyPngOf = D => `${RCL_HISTORY_DIR}${String(D).slice(2, 4)}${String(D).slice(5, 7)}${String(D).slice(8, 10)}.png`;

const DAY_NAMES = ['일', '월', '화', '수', '목', '금', '토'];
const isObj = v => v !== null && typeof v === 'object' && !Array.isArray(v);
const KST_MS = 9 * 3600e3;
const msOf = now => (now instanceof Date ? now.getTime() : Number.isFinite(+now) ? +now : Date.now());
/** 'YYYY-MM-DD' → '12/18 금' */
export function dayLabel(day) {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(day || ''));
  if (!m) return String(day || '');
  const w = new Date(Date.UTC(+m[1], +m[2] - 1, +m[3])).getUTCDay();
  return `${+m[2]}/${+m[3]} ${DAY_NAMES[w]}`;
}
const md = day => { const m = /^\d{4}-(\d{2})-(\d{2})$/.exec(String(day || '')); return m ? `${+m[1]}/${+m[2]}` : String(day || ''); };
const kstDay = now => new Date(msOf(now) + KST_MS).toISOString().slice(0, 10);
const kstClock = now => new Date(msOf(now) + KST_MS).toISOString().slice(0, 19).replace('T', ' ');

// 설정에 없는 상품(톡이즈)의 단계 이름
const STAGE_DEFAULT = { recall: '재콜', rerecall: '재재콜', collect: '회수콜' };
const productName = (id, settings) => String((settings && settings.products && settings.products[id] && settings.products[id].label) || ({ english: '영어', seongnam: '영어 성남', second: '제2외국어', talkis: '톡이즈' })[id] || id).replace(/^뇌새김\s*/, '');
const stageName = (id, sid, settings) => {
  const st = settings && settings.products && settings.products[id] && settings.products[id].stages;
  return ((Array.isArray(st) ? st : []).find(x => x && x.id === sid) || {}).label || STAGE_DEFAULT[sid] || sid;
};
/** 'english.recall' → '영어 재콜', 'english.recall.newbie' → '영어 재콜 신입분'(설정이 없으면 키 그대로) */
export function unitLabel(key, settings) {
  if (!settings) return String(key);
  const [id, sid, extra] = String(key).split('.');
  return `${productName(id, settings)} ${stageName(id, sid, settings)}` + (extra === 'newbie' ? ' 신입분' : '');
}

// ── 계획 ──
/** 계획 파일(+상태) → 위쪽 제목과 상품별 줄. 설정이 문제면 줄 없이 이유만. D가 없는 옛 계획 파일은 「실행 없음」 */
export function planView(plan, status, now, settings) {
  const p = isObj(plan) ? plan : null;
  if (!p) return { title: '계획 파일이 아직 없습니다', rows: [], note: '감시 프로그램이 계획을 쓰면 여기에 나옵니다.' };
  const today = kstDay(now);
  if (!p.D) return { title: p.day === today ? '오늘 실행 없음' : '다음 실행 없음', rows: [], note: p.why || `${dayLabel(p.day)} 영업일이 아닙니다.` };
  // 매일 분배는 분배일 당일 10:00(18:00 전까지 따라잡기). 계획 파일은 오늘이 영업일이고 18시 전이면 오늘, 아니면 다음 영업일
  const tomorrow = kstDay(msOf(now) + 86400e3);
  const title = p.D === today ? `오늘 10:00 실행(${dayLabel(p.D)} 분, 18:00 전까지)`
    : p.D === tomorrow ? `내일 10:00 실행 예정(${dayLabel(p.D)} 분)`
    : `다음 영업일 ${dayLabel(p.D)} 10:00 실행 예정`;
  const errs = Array.isArray(p.errors) ? p.errors : [];
  const byProd = new Map();
  for (const u of Array.isArray(p.units) ? p.units : []) {
    const id = String(u.key).split('.')[0];
    if (!byProd.has(id)) byProd.set(id, { parts: [], dry: false });
    const g = byProd.get(id);
    g.parts.push(`${u.label} ← ${md(u.from)}(재콜 분배 ${u.times}회)`);
    if (u.dry) g.dry = true;
  }
  const rows = [...byProd].map(([id, g]) => ({ product: productName(id, settings), text: g.parts.join(' · '), mode: g.dry ? '시험' : '실제' }));
  let note = '';
  if (errs.length) note = '설정에 문제가 있어 실행하지 않습니다: ' + errs.join(' / ');
  else if (p.source && p.source !== 'file') note = '설정 파일이 없어 실행하지 않습니다. 설정을 한 번 저장해 주세요.';
  else if (!rows.length) note = '실행할 분배가 없습니다.';
  else if (isObj(status) && status.D === p.D && status.state === 'running') note = '지금 실행 중입니다.';
  return { title, rows, note };
}

// ── 결과 ──
/** 결과 파일의 그날 요약 → 상품별 줄 + 사람별(상담원 이름·건수만) 표 */
export function resultView(result, D, settings) {
  const s = isObj(result) && isObj(result.days) ? result.days[D] : null;
  if (!s) return { lines: [`${dayLabel(D)} 결과가 아직 없습니다.`], people: [] };
  const lines = [], byName = new Map();
  for (const [id, P] of Object.entries(s.products || {})) {
    const name = productName(id, settings);
    const sname = sid => stageName(id, sid, settings);
    const parts = [];
    let people = 0, nbN = 0, nbC = 0;
    for (const [sid, u] of Object.entries(P.units || {})) {
      if (u.newbie) { nbN = Math.max(nbN, u.newbie.n || 0); nbC += u.newbie.count || 0; }
      const st = u.status;
      if (st === 'done' || st === 'dry' || st === 'empty') {
        parts.push(`${sname(sid)} ${u.count || 0}건(${md(u.from)}분)`);
        people = Math.max(people, Number(u.people) || 0);
        // 사람별(상담원 이름·건수만): 전원분 byPerson + 실제 분배면 신입분 newbieByPerson
        for (const q of [...(Array.isArray(u.byPerson) ? u.byPerson : []), ...(st === 'done' && Array.isArray(u.newbieByPerson) ? u.newbieByPerson : [])]) {
          const nm = String(q && q.name || ''), n = Number(q && q.count) || 0;
          if (!nm) continue;
          if (!byName.has(nm)) byName.set(nm, {});
          byName.get(nm)[sid] = (byName.get(nm)[sid] || 0) + n;
        }
      } else if (st === 'skipped-done') parts.push(`${sname(sid)} 이미 분배됨`);
    }
    const word = P.status === 'dry' ? '시험(분배 안 함)' : P.status === 'done' ? '완료' : P.status === 'empty' ? '분배할 것 없음' : P.status === 'stopped' ? '멈춤' : P.status || '';
    let line = `${name} ${word}` + (parts.length ? ': ' + parts.join(' · ') : '');
    if (P.dryWhy) line += ` (${P.dryWhy})`;
    if (people) line += `, 받는 사람 ${people}명`;
    if (nbC) line += `, 신입 ${nbN}명 +${nbC}`;
    if (P.status === 'stopped' && P.why) line += ` — ${P.why}`;
    lines.push(line);
  }
  if (s.halted && !Object.values(s.products || {}).some(P => P.why === s.halted)) lines.push('멈춤: ' + s.halted);
  if ((s.registered || []).length) lines.push('근태 등록: ' + s.registered.join(', '));
  for (const n of s.notes || []) lines.push(n);
  return { lines, people: [...byName].map(([name, byUnit]) => ({ name, byUnit })) };
}

// ── 멈춤 ──
export const RERUN_RULE = '다시 하기는 분배일 10:00부터 18:00 전까지, 톡이즈 분배가 끝난 뒤에만 됩니다.';
/** 상태 파일 → 멈춤 글과 [분배됐음][다시 하기] 버튼을 켤지. 다시 하기는 분배일 10:00 ~ 18:00, 톡이즈가 끝난 뒤에만 받아들여진다 */
export function stoppedView(status, settings) {
  const st = isObj(status) ? status : {};
  const stopped = Array.isArray(st.stopped) ? st.stopped : [];
  const canResolve = !!st.needsResolve;
  const canRerun = stopped.length > 0 && !st.halted && !canResolve;
  const lines = [];
  if (st.halted) lines.push(`전체 멈춤: ${st.halted}`);
  for (const x of stopped) lines.push(`${x.label || x.product} 멈춤: ${x.why || '이유 모름'}`);
  if (canResolve) {
    const n = st.needsResolve;
    lines.push(`CMS 15-2-2에서 ${md(n.D)} ${unitLabel(n.key, settings)} 분배가 실제로 됐는지 확인한 뒤 [분배됐음] 또는 [안 됐음(다시 하게 표시)]을 눌러 주세요.`);
  }
  if (canRerun) lines.push(RERUN_RULE);
  return { text: lines.join('\n'), canResolve, canRerun };
}

// 상품의 분배 단위 열(상품·단계 순서)
const unitCols = settings => Object.entries(settings.products || {}).flatMap(([p, prod]) =>
  (prod.stages || []).map((s, i) => ({ key: `${p}.${s.id}`, label: `${productName(p, settings)} ${s.label || s.id}`, product: p, stage: i })));
export { unitCols };

// ── 바뀐 칸·저장 ──
/** 두 설정의 바뀐 칸. 객체와 객체 배열(stages)은 파고들어 점 경로로, 글·숫자 배열은 통째로 비교. 없던 칸/지운 칸은 null */
export function diffSettings(a, b) {
  const out = [];
  const walk = (x, y, path) => {
    const nest = v => isObj(v) || (Array.isArray(v) && v.length > 0 && v.every(isObj));
    // 신입 재콜 예약(newbies)은 목록 통째로 한 칸(사람별 번호 칸으로 쪼개면 기록이 읽기 어려움)
    if (path !== 'newbies' && nest(x) && nest(y) && Array.isArray(x) === Array.isArray(y)) {
      const keys = new Set([...Object.keys(x), ...Object.keys(y)]);
      for (const k of keys) walk(x[k], y[k], path ? `${path}.${k}` : k);
      return;
    }
    if (JSON.stringify(x ?? null) !== JSON.stringify(y ?? null)) out.push({ path, from: x ?? null, to: y ?? null });
  };
  walk(a || {}, b || {}, '');
  return out;
}

/** 설정 파일에 쓸 본문. draft = { baseRev(편집을 시작할 때 파일 rev), settings } */
export function saveBody(file, draft, by, now) {
  const f = isObj(file) ? file : {};
  const cur = Number.isFinite(f.rev) ? f.rev : 0;
  if (!draft || draft.baseRev !== cur) return { ok: false, error: '다른 사람이 먼저 저장했습니다. 다시 불러와 주세요' };
  const changes = diffSettings(f.settings || {}, draft.settings || {});
  if (!changes.length) return { ok: false, error: '바뀐 칸이 없습니다' };
  const errs = editErrors(draft.settings);
  if (errs.length) return { ok: false, error: errs.join(' / ') };
  const at = kstClock(now), rev = cur + 1;
  const log = [{ at, by, rev, changes }, ...(Array.isArray(f.log) ? f.log : [])].slice(0, RCL_LOG_MAX);
  return { ok: true, body: { app: 'wm_recall', v: 1, rev, savedAt: at, by, settings: draft.settings, log } };
}

/** 저장 전 검사 글(빈 배열이면 통과). cms_auto/recall_rules.mjs validateSettings와 같은 규칙·같은 글 */
export function editErrors(draft) {
  const settings = isObj(draft) && isObj(draft.settings) && !isObj(draft.common) ? draft.settings : draft;
  if (!isObj(settings) || !isObj(settings.common) || !isObj(settings.products)) return ['설정 모양이 맞지 않습니다.'];
  const errs = [], { common, products, codes } = settings;
  if (!common.recoverCenters?.length) errs.push('회수 센터가 비어 있습니다.');
  const both = (common.recoverCenters || []).filter(c => (common.otherCenters || []).includes(c));
  if (both.length) errs.push(`회수 센터와 회수 제외 센터에 같은 센터가 있습니다: ${both.join(', ')}`);
  const mc = common.maxCount;
  if (!(mc == null || (Number.isInteger(mc) && mc >= 0))) errs.push('최대 건수는 비우거나 0 이상 정수여야 합니다.');
  for (const [p, prod] of Object.entries(products)) {
    if (!prod.groups?.length) errs.push(`${prod.label || p}: 그룹이 비어 있습니다.`);
    if (typeof prod.dry !== 'boolean') errs.push(`${prod.label || p}: 시험 여부는 시험 또는 실제여야 합니다.`);
    for (const s of prod.stages || [])
      if (!(s.back >= 1)) errs.push(`${prod.label || p} ${s.label || s.id}: 며칠 전(back)은 1 이상이어야 합니다.`);
  }
  const keys = new Set(Object.entries(products).flatMap(([p, prod]) => (prod.stages || []).map(s => `${p}.${s.id}`)));
  for (const [code, m] of Object.entries(codes || {})) {
    if (!isObj(m)) { errs.push(`코드 ${code}: 칸 모양이 맞지 않습니다.`); continue; }
    for (const [k, v] of Object.entries(m)) {
      if (!keys.has(k)) errs.push(`코드 ${code}: 없는 분배 단위(${k})입니다.`);
      else if (v !== 'in' && v !== 'ex') errs.push(`코드 ${code} ${k}: 값은 in 또는 ex여야 합니다.`);
    }
  }
  if (settings.weekly != null) errs.push(...weeklyErrors(settings.weekly));   // 군자 분배(헬프콜) 코드, 12-22
  errs.push(...nbErrors(settings.newbies));   // 신입 재콜 예약(12-23). 감시 프로그램은 이 검사로 분배를 멈추지 않고 잘못된 줄만 건너뜀
  return errs;
}

// ── 기본 설정(설정 파일이 없을 때 보이는 값, 첫 저장의 바탕). cms_auto/recall_rules.mjs DEFAULT_SETTINGS와 같아야 한다 ──
const ENGLISH_EX = ['talkis', 'tj24', 'trans23', 'hp_in', 'hp2_in', 'callback', 'tv_b', 'talk25', 'jhp_in', 'japer', 'jp24',
  'chn', 'Cnper25', 'chp', 'Aircon25', 'esper25', 'Rew_galaxyB', 'shp_in', 'gunja25', 'fhp_in', 'frper'];
const SECOND_IN = ['japer', 'jp24', 'chn', 'Cnper25', 'esper25', 'shp_in', 'frper', 'tj24'];

/** 기본 설정 새 사본(고쳐도 다음 부름에 영향 없음) */
export function rclDefaults() {
  const codes = {};
  for (const c of ENGLISH_EX) codes[c] = { 'english.recall': 'ex', 'english.rerecall': 'ex' };
  for (const c of SECOND_IN) {
    codes[c] = codes[c] || {};
    for (const k of ['second.recall', 'second.rerecall', 'second.collect']) codes[c][k] = 'in';
  }
  return {
    common: {
      mediaOff: ['O_콜백_rental', 'O_홈페이지렌탈IN_PC'], series: [0, 1, 2, 3, 4],
      recoverCenters: ['대전', '강동', '당산', '유성', '성남'], otherCenters: ['군자', '송내', '인천', '평촌'],
      // maxCount 없음 = 상한 없음(12-17 사용자)
    },
    products: {
      english: {
        label: '뇌새김 영어', dry: true, groups: [1, 2, 3, 4], newbieGroups: [4], callStates: [],
        stages: [{ id: 'recall', label: '재콜', back: 5, times: 0, newbieExtra: 5 },
          { id: 'rerecall', label: '재재콜', back: 3, times: 1, newbieExtra: 5 }],
      },
      second: {
        label: '뇌새김 제2외국어', dry: true, groups: [5, 6, 7, 8], newbieGroups: [8], callStates: [],
        stages: [{ id: 'recall', label: '재콜', back: 5, times: 0, newbieExtra: 5 },
          { id: 'rerecall', label: '재재콜', back: 3, times: 1, newbieExtra: 5 },
          { id: 'collect', label: '회수콜', back: 3, times: 2, newbieExtra: 0 }],
      },
    },
    codes,
  };
}

/** 설정 파일 글 → { kind:'missing' } | { kind:'bad', why } | { kind:'file', file }. 모양 검사는 cms_auto readSettings와 같다 */
export function settingsFileOf(text) {
  if (text == null) return { kind: 'missing' };
  let j;
  try { j = JSON.parse(text); } catch (e) { return { kind: 'bad', why: '설정 파일 JSON이 깨졌습니다' }; }
  const s = isObj(j) ? j.settings : null;
  if (!isObj(s) || !isObj(s.common) || !isObj(s.products) || (s.codes !== undefined && !isObj(s.codes))) return { kind: 'bad', why: '설정 파일 모양이 맞지 않습니다' };
  return { kind: 'file', file: j };
}

// ── 고치기(분배 표 칸·코드표 칸) ──
const FIELD_KIND = { groups: 'nums', newbieGroups: 'nums', series: 'nums', callStates: 'strs', mediaOff: 'strs', recoverCenters: 'strs', otherCenters: 'strs', back: 'int', times: 'int', newbieExtra: 'int', maxCount: 'limit', dry: 'bool' };
/** 설정 칸 경로 → 'nums'|'strs'|'int'|'limit'(빈칸 = 제한 없음)|'bool' */
export const cellKind = path => FIELD_KIND[String(path).split('.').pop()] || 'strs';

/** 칸에 친 글 → 값. 숫자 목록·글 목록은 쉼표로 나눈다 */
export function parseCell(path, text) {
  const kind = cellKind(path), t = String(text ?? '').trim();
  if (kind === 'bool') return { ok: true, value: t === 'true' };
  if (kind === 'limit') return t === '' ? { ok: true, value: null } : /^\d+$/.test(t) ? { ok: true, value: +t } : { ok: false, error: '비우거나 0 이상 정수를 넣어 주세요(비우면 제한 없음)' };
  if (kind === 'int') return /^\d+$/.test(t) ? { ok: true, value: +t } : { ok: false, error: '0 이상 정수를 넣어 주세요' };
  if (kind === 'nums') {
    const parts = t.split(/[,\s]+/).filter(Boolean);
    return parts.every(p => /^\d+$/.test(p)) ? { ok: true, value: parts.map(Number) } : { ok: false, error: '숫자를 쉼표로 나눠 넣어 주세요' };
  }
  return { ok: true, value: t.split(',').map(x => x.trim()).filter(Boolean) };
}

const clone = o => JSON.parse(JSON.stringify(o));
/** path(점 경로, stages는 번호) 칸을 value로 바꾼 사본 */
export function withCell(settings, path, value) {
  const out = clone(settings), keys = String(path).split('.');
  let o = out;
  for (const k of keys.slice(0, -1)) o = o[k];
  o[keys[keys.length - 1]] = value;
  return out;
}

/** 코드표 칸을 'in'|'ex'|''(빈칸 = 칸 지움)로 바꾼 사본. 없던 코드면 새 줄 */
export function withCode(settings, code, unit, v) {
  const out = clone(settings);
  if (!isObj(out.codes)) out.codes = {};
  const m = isObj(out.codes[code]) ? out.codes[code] : {};
  if (v === 'in' || v === 'ex') m[unit] = v; else delete m[unit];
  out.codes[code] = m;
  return out;
}

/** 새 코드 글 검사(빈 글이면 통과) */
export function addCodeError(settings, code) {
  const c = String(code ?? '');
  if (!c) return '코드를 넣어 주세요';
  if (/\s/.test(c)) return '코드에 띄어쓰기를 넣을 수 없습니다';
  if (c.includes(',')) return '코드에 쉼표를 넣을 수 없습니다';
  if (c.includes('.')) return '코드에 점(.)을 넣을 수 없습니다';
  if (['__proto__', 'prototype', 'constructor'].includes(c)) return `코드 이름으로 ${c}는 쓸 수 없습니다`;
  const have = Object.keys((settings && settings.codes) || {}).find(k => k.toLowerCase() === c.toLowerCase());
  return have ? `이미 있는 코드입니다: ${have}` : '';
}

/** 설정 파일이 아직 없을 때 첫 저장 본문(rev 1). 기록 첫 칸은 「첫 설정」, 기본값에서 바꾼 칸이 있으면 뒤에 붙인다 */
export function saveNew(draft, by, now) {
  if (!draft || draft.baseRev !== 0) return { ok: false, error: '설정 파일이 그 사이에 없어졌습니다. 다시 불러와 주세요' };
  const errs = editErrors(draft.settings);
  if (errs.length) return { ok: false, error: errs.join(' / ') };
  const at = kstClock(now);
  const changes = [{ path: '*', from: '', to: '첫 설정' }, ...diffSettings(rclDefaults(), draft.settings)];
  return { ok: true, body: { app: 'wm_recall', v: 1, rev: 1, savedAt: at, by, settings: draft.settings, log: [{ at, by, rev: 1, changes }] } };
}

// ── 바뀐 칸 글 ──
const FIELD_LABEL = {
  groups: '받는 그룹', newbieGroups: '신입 그룹', back: '원래 분배일(영업일 앞)', times: '재콜 분배 횟수', newbieExtra: '신입 추가분', callStates: '상담상태', dry: '시험 여부',
  series: '계열', mediaOff: '매체그룹 해제', recoverCenters: '회수 센터', otherCenters: '회수 제외 센터', maxCount: '최대 건수', label: '이름', stages: '단계',
};
const inEx = v => (v === 'in' ? '포함' : v === 'ex' ? '제외' : '빈칸');

function pathText(p, settings) {
  const k = String(p).split('.');
  const wk = weeklyPathText(p, settings);
  if (wk) return wk;
  if (k[0] === 'newbies') return '신입 재콜 예약';
  if (k[0] === 'codes') return k.length >= 4 ? `코드 ${k[1]} ${unitLabel(k.slice(2).join('.'), settings)}` : k.length === 2 ? `코드 ${k[1]}` : '코드표';
  if (k[0] === 'common') return k[1] ? FIELD_LABEL[k[1]] || k[1] : '공통 설정';
  if (k[0] === 'products' && k[1]) {
    const prod = productName(k[1], settings);
    if (k[2] === 'stages' && k[3] != null) {
      const st = settings && settings.products && settings.products[k[1]] && settings.products[k[1]].stages;
      const sl = (Array.isArray(st) && st[+k[3]] && (st[+k[3]].label || st[+k[3]].id)) || `${+k[3] + 1}단계`;
      return k[4] ? `${prod} ${sl} ${FIELD_LABEL[k[4]] || k[4]}` : `${prod} ${sl}`;
    }
    return k[2] ? `${prod} ${FIELD_LABEL[k[2]] || k[2]}` : prod;
  }
  return String(p);
}

function valueText(v, p, settings) {
  const k = String(p).split('.'), field = k[k.length - 1];
  if (k[0] === 'codes' && k.length >= 4) return inEx(v);
  if (k[0] === 'weekly' && k.length === 1) return v == null ? '프로그램 고정값' : '허브에서 저장한 값';
  if (k[0] === 'newbies') return nbListText(v);
  if (k[0] === 'weekly' && k[1] === 'helpRecall' && field === 'times') return timesText(v);   // 12-28
  if (field === 'maxCount' && (v == null || v === 0)) return '제한 없음';
  if (v == null) return '없음';
  if (k[0] === 'codes' && k.length === 2 && isObj(v)) {
    const parts = Object.entries(v).map(([u, x]) => `${unitLabel(u, settings)} ${inEx(x)}`);
    return parts.length ? parts.join(', ') : '빈칸';
  }
  if (field === 'dry' && typeof v === 'boolean') return v ? '시험' : '실제';
  if (Array.isArray(v)) return v.length ? v.join(', ') : field === 'callStates' ? '전체' : '빈칸';
  if (typeof v === 'object') return JSON.stringify(v);
  return String(v);
}

/** 바뀐 칸 하나 → '코드 abc25 영어 재콜: 빈칸 → 제외' */
export function changeLine(c, settings) {
  if (!c) return '';
  if (c.path === '*') return String(c.to || '첫 설정');
  return `${pathText(c.path, settings)}: ${valueText(c.from, c.path, settings)} → ${valueText(c.to, c.path, settings)}`;
}

/** 설정 파일의 변경 기록 최근 n개 → [{at, by, rev, lines}] */
export function changeLogView(file, settings, n = 20) {
  const log = isObj(file) && Array.isArray(file.log) ? file.log : [];
  return log.slice(0, n).filter(isObj).map(e => ({ at: String(e.at || ''), by: String(e.by || ''), rev: e.rev, lines: (Array.isArray(e.changes) ? e.changes : []).map(c => changeLine(c, settings)) }));
}

// ── 결과 자세히 ──
/** 결과 파일에서 가장 최근 분배일(없으면 null) */
export function lastResultDay(result) {
  const days = isObj(result) && isObj(result.days) ? Object.keys(result.days).sort() : [];
  return days.length ? days[days.length - 1] : null;
}

const UNIT_WORD = { done: '분배함', dry: '시험', empty: '나갈 것 없음', 'skipped-done': '이미 분배됨', skipped: '하지 않음', stopped: '멈춤' };
/** 그날 단위별 줄: 원래 분배일·재콜 분배 횟수·건수·받은 사람·1인당·신입분·상태 */
export function resultUnits(result, D, settings) {
  const s = isObj(result) && isObj(result.days) ? result.days[D] : null;
  if (!s) return [];
  const rows = [];
  for (const [id, P] of Object.entries(s.products || {}))
    for (const [sid, u] of Object.entries((P && P.units) || {})) {
      const count = u.count ?? null, people = typeof u.people === 'number' ? u.people : Array.isArray(u.people) ? u.people.length : null;
      rows.push({
        product: productName(id, settings), stage: stageName(id, sid, settings), from: md(u.from), times: u.times ?? null, count, people,
        per: people > 0 && Number.isFinite(count) ? (count / people).toFixed(1) : '',
        newbie: u.newbie && u.newbie.count ? `${u.newbie.n || 0}명 +${u.newbie.count}` : '',
        status: UNIT_WORD[u.status] || u.status || '',
      });
    }
  return rows;
}

// ── 요청(허브 → 감시 프로그램) ──
/** cms_recall_request.json 본문. cms_auto takeRequest가 받는 모양 그대로 */
export function rclRequest(action, { D, how, product, by, at }) {
  return action === 'resolve' ? { at, by, action: 'resolve', D, how } : { at, by, action: 'rerun', D, product };
}

/** 상태 파일 request가 보낸 요청의 결과인지. 보낸 뒤 새로 생겼고(at이 보내기 전과 다름) 같은 요청이면 {ok, why}, 아니면 null.
 *  시계가 PC마다 다를 수 있어 시각 크기는 비교하지 않는다. 감시 프로그램이 요청 파일을 못 읽으면 action 없이 거절만 적는다 */
export function requestDone(status, sent) {
  const r = isObj(status) && isObj(status.request) ? status.request : null;
  if (!r || !sent || r.at === sent.prevAt) return null;
  if (r.action) {
    if (r.action !== sent.action || r.D !== sent.D) return null;
    if (sent.action === 'rerun' && r.product !== sent.product) return null;
    if (sent.action === 'resolve' && r.how !== sent.how) return null;
    if (r.by && sent.by && r.by !== sent.by) return null;
  }
  return { ok: !!r.ok, why: String(r.why || '') };
}

// ── 분배 이력(영어 | 제2외국어 | 톡이즈) ──
// cms_auto/recall_history.mjs historyTables와 같은 표(그쪽이 PNG·엑셀을 만든다. 시험이 같은지 본다)
export const HISTORY_PRODUCTS = [['english', '영어'], ['seongnam', '영어 성남'], ['second', '제2외국어'], ['talkis', '톡이즈']];
// 그날 결과에 있을 때만 칸을 두는 상품(12-21 영어 성남 전담: 3그룹, galaxyB·ultra). 없는 날은 예전처럼 세 칸
const HISTORY_OPTIONAL = new Set(['seongnam']);
const TALKIS_STAGES = { recall: '재콜', rerecall: '재재콜' };
const HIST_STAGE = (id, sid, settings) => (id === 'talkis' ? TALKIS_STAGES[sid] || sid
  : ((((settings && settings.products && settings.products[id] && settings.products[id].stages) || []).find(x => x && x.id === sid) || {}).label || ({ recall: '재콜', rerecall: '재재콜', collect: '회수콜' })[sid] || sid));

/** 하루 요약 → 세 칸 [{ id, label, status, why, dryWhy, rows:[{stage, from, count, people, newbie, status}], stages, people:[{name, counts}] }] */
export function historyTables(day, settings) {
  const prods = isObj(day) && isObj(day.products) ? day.products : {};
  return HISTORY_PRODUCTS.filter(([id]) => !HISTORY_OPTIONAL.has(id) || isObj(prods[id])).map(([id, label]) => {
    const P = prods[id];
    if (!isObj(P)) return { id, label, status: '', why: '', rows: [], stages: [], people: [], hasAtt: false };
    const units = Object.entries(isObj(P.units) ? P.units : {});
    const rows = units.map(([sid, u]) => ({
      stage: HIST_STAGE(id, sid, settings), from: md(u.from), count: u.count ?? null,
      people: typeof u.people === 'number' ? u.people : null,
      newbie: u.newbie && u.newbie.count ? `${u.newbie.n || 0}명 +${u.newbie.count}` : '',
      status: UNIT_WORD[u.status] || u.status || '',
    }));
    const stages = units.map(([sid]) => HIST_STAGE(id, sid, settings));
    const byName = new Map();
    units.forEach(([, u], i) => {
      const add = list => { for (const x of Array.isArray(list) ? list : []) {
        const name = String((x && x.name) || ''); if (!name) continue;
        if (!byName.has(name)) byName.set(name, stages.map(() => 0));
        byName.get(name)[i] += Number(x.count) || 0;
      } };
      add(u.byPerson);
      if (u.status !== 'dry') add(u.newbieByPerson);
    });
    // 근태(12-17 사용자): 결과에 그 상품 재콜그룹 사람마다 그날 근태가 있으면 못 받은 사람(연차 등)까지 넣고 근태 칸을 둔다.
    //  받은 사람 먼저(이름순), 그다음 못 받은 사람(이름순). 근태가 없는 예전 결과는 예전 표 그대로
    const attList = Array.isArray(P.attendance) ? P.attendance : null;
    const akey = s => String(s || '').replace(/\s+/g, '');
    const attBy = new Map((attList || []).map(a => [akey(a && a.name), String((a && a.att) || '')]));
    if (attList) for (const a of attList) { const name = String((a && a.name) || ''); if (name && ![...byName.keys()].some(n => akey(n) === akey(name))) byName.set(name, stages.map(() => 0)); }
    const got = c => c.some(x => x > 0) ? 0 : 1;
    const people = [...byName].sort((a, b) => (attList ? got(a[1]) - got(b[1]) : 0) || a[0].localeCompare(b[0], 'ko'))
      .map(([name, counts]) => (attList ? { name, att: attBy.get(akey(name)) ?? '', counts } : { name, counts }));
    return { id, label, status: UNIT_WORD[P.status] || P.status || '', why: P.why || '', dryWhy: P.dryWhy || '', rows, stages, people, hasAtt: !!attList };
  });
}

/** 결과 파일(최근 40일)에 없으면 달별 보관 파일(archives = { 'YYYYMM': 파일 })에서 그날 요약 */
export function dayOf(result, archives, D) {
  if (isObj(result) && isObj(result.days) && isObj(result.days[D])) return result.days[D];
  const a = isObj(archives) ? archives[String(D).slice(0, 4) + String(D).slice(5, 7)] : null;
  return isObj(a) && isObj(a.days) && isObj(a.days[D]) ? a.days[D] : null;
}

/** 결과 파일의 날짜들(최근이 앞) */
export function resultDays(result) {
  return isObj(result) && isObj(result.days) ? Object.keys(result.days).filter(d => /^\d{4}-\d{2}-\d{2}$/.test(d)).sort().reverse() : [];
}

/** 분배 결과 기본 날짜 = 상품 결과가 든 가장 최근 날(헬프콜 주간 계획만 든 다음 분배일은 건너뜀, 12-18 사용자). 없으면 가장 늦은 날 */
export function lastDistDay(result) {
  const days = resultDays(result);
  return days.find(d => isObj(result.days[d].products) && Object.keys(result.days[d].products).length) || days[0];
}
