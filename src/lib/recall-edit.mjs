// 이 파일이 하는 일: 「재콜 분배 관리」 설정 화면의 고치기 도우미(순수). 재콜을 모르는 사람도 고칠 수 있게
//   카드 글(받는 사람·단계·코드를 문장으로), 상품별 코드 목록(회수 코드·회수 제외 코드), 할 일 네 가지(새 코드·새 센터·회수 날짜·실제 분배)의
//   설정 바꾸기, 저장하면 바뀌는 것을 문장으로(describeChanges), 저장 본문 만들기·저장 확인(planSave·verifySaved)을 만든다.
//   설정 모양은 그대로: settings.codes[코드][상품.단계] = 'in'|'ex'(없으면 빈칸). 상품 단위로 고치면 그 상품의 모든 단계에 같은 값을 쓴다.
//   브라우저 API·파일 접근 없음, 고객 이름·전화번호는 다루지 않는다.
// 읽고 쓰는 저장소 키: 없음 / 부르는 감시 프로그램 파일: 없음(화면 src/forecast/recall-settings.mjs가 부른다)
import { settingsFileOf, saveNew, saveBody, changeLine, addCodeError, diffSettings } from './recall-view.mjs';
import { nbChangeLines } from './recall-newbie.mjs';

const isObj = v => v !== null && typeof v === 'object' && !Array.isArray(v);
const clone = o => JSON.parse(JSON.stringify(o));
const md = d => { const m = /^\d{4}-(\d{2})-(\d{2})$/.exec(String(d || '')); return m ? `${+m[1]}/${+m[2]}` : ''; };
const KST_MS = 9 * 3600e3;
const kstDay = now => new Date((now instanceof Date ? now.getTime() : +now) + KST_MS).toISOString().slice(0, 10);

/** 상품 id → '영어'(설정 이름에서 「뇌새김」을 뺌) */
export const prodName = (settings, id) => String((settings && settings.products && settings.products[id] && settings.products[id].label) || ({ english: '영어', seongnam: '영어 성남', second: '제2외국어', talkis: '톡이즈' })[id] || id).replace(/^뇌새김\s*/, '');
const stagesOf = (settings, p) => ((settings.products[p] && settings.products[p].stages) || []).map((s, i) => ({ id: s.id, label: s.label || s.id, key: `${p}.${s.id}`, i }));
const valOf = (m, key) => (isObj(m) && (m[key] === 'in' || m[key] === 'ex') ? m[key] : '');

// 받침 있으면 a, 없으면 b(과/와, 이/가, 은/는, 을/를)
const josa = (word, a, b) => {
  const c = String(word).charCodeAt(String(word).length - 1);
  return c >= 0xac00 && c <= 0xd7a3 && (c - 0xac00) % 28 ? a : b;
};
const dots = a => a.join('·');

/** 상품이 「회수 코드에 있는 것만 회수」하는지(어느 단계든 포함 코드가 있으면 그렇다. 없으면 「회수 제외 코드만 빼고 모두」) */
export function includeMode(settings, p) {
  const keys = stagesOf(settings, p).map(s => s.key);
  return Object.values(settings.codes || {}).some(m => keys.some(k => valOf(m, k) === 'in'));
}

// 단계마다 값이 다른 코드의 안내(포함이 한 단계에만 있거나 빠진 경우만): '재콜·재재콜과 회수콜이 다름'
function diffNote(stages, vals) {
  if (!vals.includes('in') || vals.every(v => v === 'in')) return '';
  const groups = [];
  for (const v of vals) if (!groups.includes(v)) groups.push(v);
  const names = groups.map(g => dots(stages.filter((s, i) => vals[i] === g).map(s => s.label)));
  if (names.length === 2) return `${names[0]}${josa(names[0], '과', '와')} ${names[1]}${josa(names[1], '이', '가')} 다름`;
  return `${names.join(', ')}이(가) 서로 다름`;
}

/** 상품별 코드 목록. 모든 단계가 같은 값인 코드만 include·exclude에, 단계마다 다르면 perStage·diff에 */
export function codeLists(settings) {
  return Object.keys(settings.products || {}).map(p => {
    const stages = stagesOf(settings, p);
    const include = [], exclude = [], diff = [];
    for (const [code, m] of Object.entries(settings.codes || {})) {
      const vals = stages.map(s => valOf(m, s.key));
      if (vals.every(v => v === vals[0])) { if (vals[0] === 'in') include.push(code); else if (vals[0] === 'ex') exclude.push(code); }
      else diff.push({ code, values: Object.fromEntries(stages.map((s, i) => [s.id, vals[i]])), note: diffNote(stages, vals) });
    }
    const perStage = diff.length ? Object.fromEntries(stages.map(s => [s.id, {
      include: diff.filter(d => d.values[s.id] === 'in').map(d => d.code), exclude: diff.filter(d => d.values[s.id] === 'ex').map(d => d.code) }])) : null;
    return { product: p, label: prodName(settings, p), stages: stages.map(({ id, label, key }) => ({ id, label, key })), include, exclude, perStage, diff };
  });
}

// 코드 칸 하나를 바꾸고, 그 코드에 남은 칸이 없으면 줄을 지운다
function put(out, code, key, v) {
  if (!isObj(out.codes)) out.codes = {};
  const m = isObj(out.codes[code]) ? out.codes[code] : {};
  if (v === 'in' || v === 'ex') m[key] = v; else delete m[key];
  if (Object.keys(m).length) out.codes[code] = m; else delete out.codes[code];
}
/** 상품의 모든 단계에 코드를 list('in' 회수 코드 | 'ex' 회수 제외 코드)로 넣은 사본 */
export function addCode(settings, p, code, list) {
  const out = clone(settings);
  for (const s of stagesOf(out, p)) put(out, code, s.key, list);
  return out;
}
/** 상품의 모든 단계에서 코드를 뺀 사본(다른 상품 칸은 그대로) */
export function removeCode(settings, p, code) {
  const out = clone(settings);
  for (const s of stagesOf(out, p)) put(out, code, s.key, '');
  return out;
}
/** 한 단계 칸만 바꾼 사본(「단계마다 다르게」) */
export function setStageCode(settings, key, code, v) {
  const out = clone(settings);
  put(out, code, key, v);
  return out;
}

// ── 할 일 1: 새 DB 코드 ──
export const CODE_KINDS = [['english', '영어'], ['second', '제2외국어 (일본어·중국어·스페인어·프랑스어 등)'], ['talkis', '톡이즈'], ['other', '그 외 (재콜 안 함)']];
/** 새 코드를 넣은 사본. 지금 설정의 방식을 따른다(기본값과 같은 규칙):
 *  그 상품 DB면 「회수 코드만」 상품은 회수 코드에, 「회수 제외 코드만 빼고 모두」 상품은 그대로(이미 회수함).
 *  다른 상품 DB면 「회수 제외 코드만 빼고 모두」 상품은 회수 제외 코드에, 「회수 코드만」 상품은 그대로(이미 회수 안 함). */
export function newCodeSettings(settings, code, kind) {
  let out = clone(settings);
  for (const p of Object.keys(settings.products || {})) {
    const inc = includeMode(settings, p), mine = kind === p;
    const v = mine ? (inc ? 'in' : '') : (inc ? '' : 'ex');
    if (v) out = addCode(out, p, code, v);
  }
  return out;
}
/** 새 코드를 넣어도 칸이 안 바뀌는 상품의 안내(이미 회수하거나 이미 회수 안 함) */
export function newCodeNotes(settings, code, kind) {
  const out = [];
  for (const p of Object.keys(settings.products || {})) {
    const inc = includeMode(settings, p), mine = kind === p, name = prodName(settings, p);
    if (mine && !inc) out.push(`${name}${josa(name, '은', '는')} 회수 제외 코드에 없는 DB를 모두 회수하므로 ${code} DB도 따로 넣지 않아도 회수합니다.`);
    if (!mine && inc) out.push(`${name}${josa(name, '은', '는')} 회수 코드에 있는 DB만 회수하므로 ${code} DB는 따로 넣지 않아도 회수하지 않습니다.`);
  }
  return out;
}
/** 새 코드 이름 검사(addCodeError와 같음) */
export const newCodeError = (settings, code) => addCodeError(settings, String(code ?? '').trim());

// ── 할 일 2: 새 센터 ──
const CENTER_LIST = { recover: ['recoverCenters', '회수 센터'], other: ['otherCenters', '회수 제외 센터'] };
/** 센터를 회수 센터(side 'recover') 또는 회수 제외 센터('other')에 넣은 사본. '(R_성남)'처럼 적어도 '성남'으로 */
export function addCenter(settings, name, side) {
  const c = String(name ?? '').trim().replace(/^\(\s*r_\s*/i, '').replace(/\)\s*$/, '').trim();
  if (!c) return { ok: false, error: '센터 이름을 넣어 주세요' };
  if (/[,\s()]/.test(c)) return { ok: false, error: '센터 이름에는 띄어쓰기·쉼표·괄호를 넣을 수 없습니다(예: 성남)' };
  const [field, word] = CENTER_LIST[side] || CENTER_LIST.recover;
  const [ofield, oword] = side === 'other' ? CENTER_LIST.recover : CENTER_LIST.other;
  const has = (f) => ((settings.common && settings.common[f]) || []).some(x => String(x) === c);
  if (has(field)) return { ok: false, error: `${c}${josa(c, '은', '는')} 이미 ${word}에 있습니다` };
  if (has(ofield)) return { ok: false, error: `${c}${josa(c, '은', '는')} 이미 ${oword}에 있습니다. 한 센터가 두 목록에 같이 있으면 회수할지 말지 정할 수 없어 저장하지 않습니다. 옮기려면 공통 카드의 [수정]에서 ${oword}에서 먼저 빼 주세요` };
  const out = clone(settings);
  out.common[field] = [...(out.common[field] || []), c];
  return { ok: true, settings: out, name: c };
}

// ── 날짜 ──
/** 계획 파일의 앞 영업일 목록으로 「back영업일 전」 날짜(없거나 범위 밖이면 null) */
export function fromOfBack(plan, back) {
  const b = isObj(plan) && Array.isArray(plan.bizDays) ? plan.bizDays : [];
  return Number.isInteger(back) && back >= 1 && back <= b.length ? b[b.length - back] : null;
}
/** 초록 날짜 표: '오늘 10:00 → 12/11 분배분'. 계획 분배일이 내일이면 '내일 10:00', 그 뒤(주말·공휴일 건너뜀)면 '1/4 10:00'. 계획이 없으면 '' */
export function dateTag(plan, back, now = Date.now()) {
  const f = fromOfBack(plan, back);
  if (!f) return '';
  const ms = now instanceof Date ? now.getTime() : +now;
  const when = plan.D === kstDay(ms) ? '오늘' : plan.D === kstDay(ms + 86400e3) ? '내일' : md(plan.D);
  return `${when} 10:00 → ${md(f)} 분배분`;
}

// ── 카드 글 ──
/** '1·2·3·4그룹 출근자에게 똑같이 나눕니다' */
export const groupSentence = prod => `${dots((prod.groups || []).map(String))}그룹 출근자에게 똑같이 나눕니다`;
/** 신입 추가분 안내(없으면 '') */
export function newbieSentence(prod) {
  const st = (prod.stages || []).filter(s => s.newbieExtra > 0);
  if (!st.length || !(prod.newbieGroups || []).length) return '';
  const who = `신입(${dots(prod.newbieGroups.map(String))}그룹)은`;
  const same = st.every(s => s.newbieExtra === st[0].newbieExtra);
  return same ? `${who} ${dots(st.map(s => s.label || s.id))} 때 각 ${st[0].newbieExtra}건씩 먼저 받습니다`
    : `${who} ${st.map(s => `${s.label || s.id} ${s.newbieExtra}건`).join(', ')}씩 먼저 받습니다`;
}
/** '5영업일 전에 나간 DB 중 재콜 분배 0회인 것'(times = 15-2-2 ⑦ n회 = 그 DB가 이미 재콜로 다시 나간 횟수, 통화 횟수가 아님) */
export const stageSentence = st => `${st.back}영업일 전에 나간 DB 중 재콜 분배 ${st.times}회인 것`;
/** 상담상태 글('전체'면 조건 없음) */
export const callSentence = prod => ((prod.callStates || []).length ? `상담상태가 ${prod.callStates.join('·')}인 DB만` : '상담상태 상관없이(통화예약 DB까지) 회수합니다');

// ── 저장하면 바뀌는 것(문장) ──
const listDiff = (a, b) => ({ add: (b || []).filter(x => !(a || []).includes(x)), del: (a || []).filter(x => !(b || []).includes(x)) });
const codeWord = { in: '회수 코드', ex: '회수 제외 코드', '': '빈칸' };

/** 두 설정 사이 바뀐 것을 사람이 읽는 문장으로. ctx = { plan, now } (날짜·「다음 실행부터」 줄) */
export function describeChanges(before, after, ctx = {}) {
  const out = [], done = new Set();
  const B = before || {}, A = after || {};
  // 코드: 상품마다 단계 값을 비교
  const codes = new Set([...Object.keys(B.codes || {}), ...Object.keys(A.codes || {})]);
  for (const p of Object.keys(A.products || {})) {
    const stages = stagesOf(A, p), name = prodName(A, p), all = dots(stages.map(s => s.label));
    const incA = includeMode(A, p);
    if (incA && !includeMode(B, p)) out.push(`주의: 이제 ${name}${josa(name, '은', '는')} 회수 코드에 있는 DB만 회수합니다(회수 코드가 처음 생김).`);
    for (const code of codes) {
      const bv = stages.map(s => valOf((B.codes || {})[code], s.key)), av = stages.map(s => valOf((A.codes || {})[code], s.key));
      if (bv.every((v, i) => v === av[i])) continue;
      stages.forEach(s => done.add(`codes.${code}.${s.key}`));
      if (av.every(v => v === av[0])) {
        const v = av[0];
        if (v === 'in') out.push(`${name} ${all}에서 ${code} DB를 회수합니다(회수 코드에 넣음).`);
        else if (v === 'ex') out.push(`${name} ${all}에서는 ${code} DB를 회수하지 않습니다(회수 제외 코드에 넣음).`);
        else if (bv.includes('in')) out.push(`${name} ${all}: ${code}를 회수 코드에서 뺍니다. ${incA ? '이제 이 코드 DB는 회수하지 않습니다.' : '회수 코드가 하나도 없어 이제 회수 제외 코드에 없는 DB를 모두 회수합니다.'}`);
        else out.push(`${name} ${all}: ${code}를 회수 제외 코드에서 뺍니다. ${incA ? '' : '이제 이 코드 DB도 회수합니다.'}`.trim());
      } else {
        out.push(`${name} ${code}: 단계마다 다르게 — ${stages.map((s, i) => `${s.label} ${codeWord[av[i]]}`).join(', ')}.`);
      }
    }
  }
  for (const code of codes) if (!(A.codes || {})[code] && (B.codes || {})[code]) done.add(`codes.${code}`);
  // 센터
  for (const [f, word, inWord] of [['recoverCenters', '회수 센터', '이 센터 상담원에게 나간 DB도 회수합니다.'], ['otherCenters', '회수 제외 센터', '이 센터 DB는 회수하지 않습니다.']]) {
    const d = listDiff((B.common || {})[f], (A.common || {})[f]);
    for (const x of d.add) out.push(`${word}에 ${x}${josa(x, '을', '를')} 넣습니다. ${inWord}`);
    for (const x of d.del) out.push(`${word}에서 ${x}${josa(x, '을', '를')} 뺍니다.`);
    done.add(`common.${f}`);
  }
  // 최대 건수
  const bm = (B.common || {}).maxCount, am = (A.common || {}).maxCount;
  if ((bm || null) !== (am || null)) {
    out.push(am ? `최대 건수: 한 번에 ${am}건을 넘으면 그 상품을 멈춥니다(전에는 ${bm ? bm + '건' : '제한 없음'}).` : '최대 건수: 제한을 없앱니다. 건수가 많아도 멈추지 않습니다.');
  }
  done.add('common.maxCount');
  // 상품·단계
  for (const p of Object.keys(A.products || {})) {
    const a = A.products[p], b = (B.products || {})[p] || {}, name = prodName(A, p);
    if (a.dry !== b.dry) {
      out.push(a.dry === false
        ? `${name}: 시험 → 실제 분배. 다음 실행부터 감시 프로그램이 실제로 분배하니 손으로 분배하면 안 됩니다. 이 PC 감시 프로그램 쪽 허락(unitsLive)도 있어야 실제로 분배됩니다.`
        : `${name}: 실제 → 시험. 조회만 하고 분배하지 않습니다. 그날부터는 손으로 분배해 주세요.`);
      done.add(`products.${p}.dry`);
    }
    (a.stages || []).forEach((s, i) => {
      const o = ((b.stages || [])[i]) || {}, sl = `${name} ${s.label || s.id}`;
      if (o.back !== s.back) {
        const tag = ctx.plan ? fromOfBack(ctx.plan, s.back) : null;
        out.push(`${sl}: ${o.back ?? '?'}영업일 전 → ${s.back}영업일 전에 나간 DB를 회수합니다${tag ? `(다음 실행은 ${md(tag)} 분배분)` : ''}.`);
      }
      if (o.times !== s.times) out.push(`${sl}: 재콜 분배 ${o.times ?? '?'}회 → ${s.times}회인 DB를 회수합니다.`);
      if (o.newbieExtra !== s.newbieExtra) out.push(`${sl}: 신입이 먼저 받는 건수 ${o.newbieExtra ?? 0}건 → ${s.newbieExtra}건.`);
      for (const f of ['back', 'times', 'newbieExtra']) done.add(`products.${p}.stages.${i}.${f}`);
    });
    if (JSON.stringify(a.groups) !== JSON.stringify(b.groups)) out.push(`${name} 받는 사람: ${groupSentence(a)}.`);
    if (JSON.stringify(a.newbieGroups) !== JSON.stringify(b.newbieGroups)) out.push(`${name} 신입 그룹: ${(b.newbieGroups || []).join('·') || '없음'} → ${(a.newbieGroups || []).join('·') || '없음'}그룹.`);
    if (JSON.stringify(a.callStates || []) !== JSON.stringify(b.callStates || [])) out.push(`${name}: ${callSentence(a)}.`);
    for (const f of ['groups', 'newbieGroups', 'callStates']) done.add(`products.${p}.${f}`);
  }
  // 신입 재콜 예약(12-23): 사람마다 한 줄
  out.push(...nbChangeLines(B.newbies, A.newbies));
  done.add('newbies');
  // 나머지는 기록 글 그대로
  for (const c of diffSettings(B, A)) {
    const k = c.path.split('.');
    const covered = done.has(c.path) || (k[0] === 'codes' && (done.has(`codes.${k[1]}`) || k.length === 2));
    if (!covered) out.push(changeLine(c, A) + '.');
  }
  if (out.length && ctx.plan && ctx.plan.D) out.push(`${md(ctx.plan.D)} 분배분부터 적용됩니다(이미 돈 분배는 바뀌지 않습니다).`);
  return out;
}

// ── 저장 ──
/** 저장 바로 앞에 다시 읽은 설정 파일 글 → 쓸 본문. 없으면 첫 저장, 깨졌거나 모양이 틀리면 덮어쓰지 않음, rev 경쟁은 거절 */
export function planSave(curText, draft, by, now) {
  const cur = settingsFileOf(curText);
  if (cur.kind === 'bad') return { ok: false, error: `${cur.why}. 덮어쓰면 변경 기록이 사라지므로 저장하지 않았습니다. 파일을 확인해 주세요` };
  return cur.kind === 'missing' ? saveNew(draft, by, now) : saveBody(cur.file, draft, by, now);
}
/** 쓴 뒤 다시 읽은 글이 내 저장인지(savedAt·by·rev가 같은지) */
export function verifySaved(text, body) {
  const f = settingsFileOf(text);
  return f.kind === 'file' && f.file.savedAt === body.savedAt && f.file.by === body.by && f.file.rev === body.rev;
}
export const SAVE_RACE = '다른 사람 저장과 겹쳤습니다. 다시 불러와 주세요';

// ── 할 일 패널(무엇을 하시겠습니까?) ──
/** 할 일 칸 → { ready, error, lines(바뀌는 것), notes(안내), settings(저장할 설정), tag(날짜 표) }.
 *  task = { kind:'code', code, product } | { kind:'center', name, side } | { kind:'date', product, stage(번호), back(글), times(글, 재콜 분배 횟수) } | { kind:'live', product, to:'live'|'dry' } */
export function taskPlan(base, task, ctx = {}) {
  const none = (error = '', extra = {}) => ({ ready: false, error, lines: [], notes: [], settings: null, tag: '', ...extra });
  const t = task || {};
  const done = (after, notes = [], tag = '') => {
    const lines = describeChanges(base, after, ctx);
    return lines.length ? { ready: true, error: '', lines, notes, settings: after, tag }
      : none('', { notes: notes.length ? notes : ['지금 설정과 같아 바꿀 것이 없습니다.'], tag });
  };
  if (t.kind === 'code') {
    const c = String(t.code ?? '').trim();
    if (!c) return none();
    const err = newCodeError(base, c);
    if (err) return none(err);
    if (!t.product) return none();
    return done(newCodeSettings(base, c, t.product), newCodeNotes(base, c, t.product));
  }
  if (t.kind === 'center') {
    if (!String(t.name ?? '').trim()) return none();
    const r = addCenter(base, t.name, t.side || 'recover');
    if (!t.side) {
      // 어느 쪽인지 고르기 전에도 이미 있는 센터·잘못된 이름은 알려 준다
      const o = addCenter(base, t.name, 'other');
      return none(!r.ok && !o.ok ? (/이미 회수 센터/.test(r.error) ? r.error : o.error) : '');
    }
    return r.ok ? done(r.settings) : none(r.error);
  }
  if (t.kind === 'date') {
    const prod = base.products && base.products[t.product];
    const st = prod && (prod.stages || [])[t.stage];
    if (!st) return none();
    const s = String(t.back ?? '').trim(), n = String(t.times ?? st.times).trim();
    if (!s) return none('', { notes: [`지금은 ${st.back}영업일 전입니다.`] });
    if (!/^\d+$/.test(s) || +s < 1) return none('영업일 전에는 1 이상 숫자를 넣어 주세요');
    if (!/^\d+$/.test(n)) return none('재콜 분배 횟수에는 0 이상 숫자를 넣어 주세요');
    const after = clone(base);
    after.products[t.product].stages[t.stage].back = +s;
    after.products[t.product].stages[t.stage].times = +n;
    return done(after, [], dateTag(ctx.plan, +s, ctx.now));
  }
  if (t.kind === 'live') {
    const prod = base.products && base.products[t.product];
    if (!prod || !t.to) return none();
    const after = clone(base);
    after.products[t.product].dry = t.to !== 'live';
    return done(after);
  }
  return none();
}
