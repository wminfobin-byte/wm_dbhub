// 이 파일이 하는 일: 「톡이즈 오전 분배」 화면 모델(순수). 감시 프로그램이 쓴 데이터·근태 확정·상태 파일과 기준값·그날 고친 수량을 받아
//   계산(tzm-calc)을 돌리고, 화면에 그릴 줄·버튼을 켤지(저장·실행·다시 실행·보류 해제)·요청 본문·계획 키를 만든다.
//   브라우저 API는 그날 고친 수량(localStorage)에만 쓰고, 그것도 저장소를 넘겨받을 수 있게 둔다(시험).
// 읽고 쓰는 저장소 키: localStorage tzm_manual = {date, ov:{이름:수량}, slack:null|n} (그날만, 날짜가 바뀌면 비움),
//                      tzm_last_save = 그날 마지막 [CMS 저장] 상태(실행 버튼을 켤지 볼 때, 확인만 뒤에도 남게)
// 부르는 감시 프로그램 파일: cms_auto/tz_morning.mjs(요청 고리 handleMorning), tz_morning_run.mjs(결과 파일)
//   공용폴더 RAW\데일리 성과 메일 발송 자료\ tz_morning_data.json·tz_morning_confirm.json·cms_tzam_request.json·cms_tzam_status.json·tz_morning_result.json
//     ·tz_morning_topup.json(보충 결과, tz_topup.mjs)·tz_afternoon_saved.json(오후 저장 기록)
//   공용폴더 00 DB_분배\_자동백업\톡이즈_오전분배_설정.json
import { tzmPlan, tzmSoloExtra, TZM_DEFAULTS, TZM_LOGIC, TZM_LOGIC_NAME, TZM_GROUPS } from './tzm-calc.mjs';

export const TZM_BRIDGE = '04_영업관리실 성과/09_WM_데일리 성과 RAW/데일리 성과 메일 발송 자료/';
export const TZM_FILES = {
  data: 'tz_morning_data.json', confirm: 'tz_morning_confirm.json', req: 'cms_tzam_request.json',
  status: 'cms_tzam_status.json', result: 'tz_morning_result.json',
  topup: 'tz_morning_topup.json', afternoon: 'tz_afternoon_saved.json',
};
/** 감시 프로그램이 받은 1-2 원본(톡이즈_오전분배_1-2_YYMMDD.xlsx)이 있는 공용폴더 칸 */
export const TZM_DIR12 = '04_영업관리실 성과/09_WM_데일리 성과 RAW/톡이즈 오전분배/';
export const TZM_SETTINGS_PATH = '00_2023년 이전자료/10000_고객사업팀/00 DB_분배/_자동백업/톡이즈_오전분배_설정.json';
export const TZM_MANUAL_KEY = 'tzm_manual';
export const TZM_SAVE_KEY = 'tzm_last_save';
/** 상태가 'running'인데 이만큼 새로 안 쓰였으면 감시 프로그램이 멈춘 것으로 보고 버튼을 막지 않는다 */
export const TZM_STALE_MS = 15 * 60000;

export const TZM_LOGIC_ROWS = [
  { seq: TZM_LOGIC.hi, label: TZM_LOGIC_NAME.hi },
  { seq: TZM_LOGIC.m4, label: TZM_LOGIC_NAME.m4 },
  { seq: TZM_LOGIC.m56, label: TZM_LOGIC_NAME.m56 },
];
const GROUP_NAME = { 9: '톡이즈1', 10: '톡이즈2', 11: '톡이즈3', 20: '톡이즈4' };
export const MODE_TEXT = { load: '불러오기', check: '확인만', save: 'CMS 저장', run: '순차 분배 실행', release: '보류 해제', fetch12: '1-2 다시 받기', topup: '보충 실행', restore: '보충 되돌리기' };
/** 보충 실행 화면 글. 감시 프로그램 cms_auto/tz_topup.mjs TOPUP_TEXT와 같은 글(시험이 대조) */
const TOPUP_AFTERNOON = '오후 분배를 저장해서 보충은 쓸 수 없습니다. 오후 분배가 덜 받은 사람을 따라잡습니다';
const TOPUP_PENDING = '앞 보충을 되돌리지 못했습니다. [되돌리기 다시]를 눌러 주세요';
/** 감시 프로그램의 TOPUP_TEXT.stagedPending과 같은 글(오전 단계 분배를 되돌리지 못함) */
export const TZM_STAGED_PENDING = '오전 단계 분배를 되돌리지 못했습니다. [되돌리기 다시]를 눌러 주세요';
const isTopupMode = m => m === 'topup' || m === 'restore';

const pad = n => String(n).padStart(2, '0');

/** 근태 이슈 종류 순서(화면 정렬·색): 미출근 → 오늘 반차 → 전날 결근·지각 → 분배조정 → 근태 확인 → 이슈 없음('') */
export const TZM_ISSUE_ORDER = ['off', 'half', 'prev', 'adj', 'check', ''];
const attText = s => String(s == null ? '' : s).split(' **').join('').trim();
/**
 * 근태 글 → 2-8 근태관리 칸 색(2026-12-16 사용자: 2-8과 같은 색으로).
 * 2-8: 연차·휴가·장기공석 skyblue, 반차 lightgreen, 결근 orangered, 오전·오후 결근 orange, 지각 yellow
 */
export function tzmAttTone(t) {
  const s = attText(t);
  if (s.includes('결근')) return s.includes('오전') || s.includes('오후') ? 'orange' : 'red';
  if (s.includes('반차')) return 'green';
  if (s.includes('지각')) return 'yellow';
  return s ? 'sky' : 'check';
}
/** 사람 줄의 근태 이슈 → {kind, labels, tones}. kind는 가장 앞선 종류 하나(정렬), labels는 이름 옆 꼬리표 전부, tones는 꼬리표마다 2-8 색(tones[0]이 줄 색) */
export function tzmIssue(r) {
  const t = attText(r.attShow || r.attToday), f = attText(r.attPrev);
  if (r.factor === 0) return { kind: 'off', labels: [t || '근태 없음'], tones: [tzmAttTone(t)] };
  const out = [];
  if (t.includes('오전') || t.includes('오후')) out.push(['half', `오늘 ${t.startsWith('출근(') ? t.slice(3, -1) : t}`, tzmAttTone(t)]);
  if (f.includes('결근')) out.push(['prev', `전날 ${f}`, tzmAttTone(f)]);
  else if (r.late > 0) out.push(['prev', `전날 ${f}`, 'yellow']);
  if (r.ratio != null && r.ratio !== 1) out.push(['adj', `분배조정 ${Math.round(r.ratio * 100)}%`, 'adj']);
  if (r.warn) out.push(['check', '근태 확인', 'check']);
  return { kind: out.length ? out[0][0] : '', labels: out.map(x => x[1]), tones: out.map(x => x[2]) };
}
/** 근태 이슈 있는 사람을 위로, 종류 순서대로(같은 종류 안에서는 원래 순서) */
export function tzmSortRows(rows) {
  const rank = r => { const i = TZM_ISSUE_ORDER.indexOf(r.issue ? r.issue.kind : ''); return i < 0 ? TZM_ISSUE_ORDER.length : i; };
  return rows.map((r, i) => [r, i]).sort((a, b) => rank(a[0]) - rank(b[0]) || a[1] - b[1]).map(x => x[0]);
}
const nameKey = s => String(s == null ? '' : s).replace(/\s+/g, '');
export const teamNo = s => String(s == null ? '' : s).trim().replace(/팀$/, '').trim();
/** 이 PC 시계로 오늘 'YYYY-MM-DD' */
export const localDay = (d = new Date()) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
/** ms → 'HH:MM'(이 PC 시계) */
export const hhmmOf = ms => (Number.isFinite(ms) ? (d => `${pad(d.getHours())}:${pad(d.getMinutes())}`)(new Date(ms)) : '-');
/** 'YYYY-MM-DD HH:MM:SS' → 같은 날이면 'HH:MM', 아니면 'MM-DD HH:MM' */
export function clockOf(t, day) {
  const s = String(t == null ? '' : t);
  if (!/^\d{4}-\d{2}-\d{2} \d{2}:\d{2}/.test(s)) return s;
  return s.slice(0, 10) === day ? s.slice(11, 16) : `${s.slice(5, 10)} ${s.slice(11, 16)}`;
}

// ── 기준값: 빈 값(undefined·null·'')과 숫자 아닌 값은 버리고 기본값 위에 얹는다(Task 1 검토: {cap: undefined}면 상한일 판정이 깨짐) ──
const num = v => (v === '' || v == null || typeof v === 'boolean' ? NaN : Number(v));
const putNum = (o, k, v) => { const n = num(v); if (Number.isFinite(n)) o[k] = n; };
/** 설정 파일의 settings → 빈 값을 뺀 깨끗한 기준값(기본값과 합친 꼴) */
export function tzmCleanSettings(s) {
  const src = s && typeof s === 'object' ? s : {};
  const out = {};
  for (const k of ['cap', 'halfToday', 'absentPrev', 'holdSlack', 'iter']) putNum(out, k, src[k]);
  const late = {};
  for (const k of ['m10', 'm20', 'over20']) putNum(late, k, src.late && src.late[k]);
  const base = {};
  for (const k of ['hi', 'lo']) {
    const a = src.base && src.base[k];
    if (Array.isArray(a) && a.length === 3 && a.every(v => Number.isFinite(num(v)))) base[k] = a.map(Number);
  }
  const teams = Array.isArray(src.teams) ? src.teams.map(teamNo).filter(Boolean) : [];
  return {
    ...TZM_DEFAULTS, ...out,
    late: { ...TZM_DEFAULTS.late, ...late },
    base: { ...TZM_DEFAULTS.base, ...base },
    teams: teams.length ? teams : TZM_DEFAULTS.teams.slice(),
    staged: src.staged !== false,
    afternoonFit: src.afternoonFit !== false,
  };
}
/** 설정 파일 꼴({version, settings, adjust}) → {settings(깨끗), adjust(이름이 있는 줄만)} */
export function tzmSettingsOf(file) {
  const f = file && typeof file === 'object' ? file : {};
  const adjust = (Array.isArray(f.adjust) ? f.adjust : []).filter(a => a && nameKey(a.name));
  return { settings: tzmCleanSettings(f.settings), adjust };
}

// ── 그날 고친 수량(localStorage tzm_manual) — 오후 af_tz_manual과 같은 방식: 그날만, 날짜가 바뀌면 비움 ──
const memLs = (() => { const m = new Map(); return { getItem: k => (m.has(k) ? m.get(k) : null), setItem: (k, v) => m.set(k, String(v)), removeItem: k => m.delete(k) }; })();
const lsOf = ls => ls || (() => { try { return globalThis.localStorage || memLs; } catch (e) { return memLs; } })();
const toCount = v => { const t = String(v == null ? '' : v).trim(); if (t === '') return null; const n = Math.floor(Number(t)); return Number.isFinite(n) ? Math.max(0, n) : null; };
/** {date, ov:{이름:수량}, slack:null|n} — 다른 날 것이면 빈 것 */
export function tzmManual(today = localDay(), ls) {
  let g = null;
  try { g = JSON.parse(lsOf(ls).getItem(TZM_MANUAL_KEY) || 'null'); } catch (e) { g = null; }
  if (!g || g.date !== today) return { date: today, ov: {}, slack: null };
  const ov = {};
  if (g.ov && typeof g.ov === 'object') for (const [k, v] of Object.entries(g.ov)) { const n = toCount(v); if (n != null) ov[k] = n; }
  return { date: today, ov, slack: toCount(g.slack) };
}
function saveManual(m, ls) { try { lsOf(ls).setItem(TZM_MANUAL_KEY, JSON.stringify(m)); } catch (e) { /* 저장 못 해도 화면은 그대로 */ } return m; }
/** 한 사람 보낼 수량 고치기. 빈 글이면 고친 값을 지운다(계산 값으로 돌아감) */
export function tzmSetSend(name, v, today = localDay(), ls) {
  const m = tzmManual(today, ls), n = toCount(v);
  if (n == null) delete m.ov[name]; else m.ov[name] = n;
  return saveManual(m, ls);
}
/** 고친 수량 모두 지우기(보류 여유는 그대로) */
export function tzmClearSend(today = localDay(), ls) { const m = tzmManual(today, ls); m.ov = {}; return saveManual(m, ls); }
/** 그날 보류 여유(건). 빈 글이면 기준값으로 */
export function tzmSetSlack(v, today = localDay(), ls) { const m = tzmManual(today, ls); m.slack = toCount(v); return saveManual(m, ls); }

/** 그날 마지막 [CMS 저장] 상태를 남기고 읽는다(확인만·보류 해제를 한 뒤에도 실행 버튼을 켤 수 있게) */
export function tzmRememberSave(st, ls) {
  if (!st || st.mode !== 'save' || st.state === 'running') return;
  const keep = { mode: 'save', reqAt: st.reqAt ?? null, date: st.date ?? null, planKey: st.planKey ?? null, state: st.state, saved: !!st.saved, error: st.error || null };
  try { lsOf(ls).setItem(TZM_SAVE_KEY, JSON.stringify(keep)); } catch (e) { /* 그대로 */ }
}
export function tzmLastSave(today = localDay(), ls) {
  let g = null;
  try { g = JSON.parse(lsOf(ls).getItem(TZM_SAVE_KEY) || 'null'); } catch (e) { g = null; }
  return g && g.date === today ? g : null;
}

/** 짧은 해시(FNV-1a 32비트, 36진수) */
function hash(s) {
  let h = 0x811c9dc5;
  for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 0x01000193) >>> 0; }
  return h.toString(36);
}
/** 열쇠를 정렬한 JSON 글(같은 값이면 늘 같은 글) */
const canon = v => (v && typeof v === 'object' && !Array.isArray(v)
  ? '{' + Object.keys(v).sort().map(k => JSON.stringify(k) + ':' + canon(v[k])).join(',') + '}'
  : JSON.stringify(v));
/** 계획 키 = 날짜 + 사람별 보낼 수량 + 로직 비중 + 보류(커트라인·건수)를 정렬해 이은 글의 짧은 해시 */
export function tzmPlanKey({ date, rows, weights, hold, solo }) {
  const people = (rows || []).map(r => `${r.name}=${r.send}`).sort().join(',');
  const h = hold ? `${hold.cutoff}/${hold.n}` : '-';
  // 전량 로직 먼저 돌리기가 있는 날만 뒤에 붙임(없는 날은 예전 키 그대로)
  const sp = (solo || []).length ? '|' + solo.map(l => `${l.seq}:` + l.give.map(g => `${g.key}=${g.n}${g.extra ? '+' : ''}`).sort().join(',')).sort().join(';') : '';
  return hash(`${date}|${people}|${canon(weights || {})}|${h}${sp}`);
}

/** 근태 확정 표. 오늘 것 중 새로 읽은 쪽(확정 파일 또는 데이터 파일의 confirm)을 쓰고, 기준값 팀만 본다 */
export function tzmConfirmView({ confirm, data, teams, today }) {
  const cand = [];
  if (confirm && confirm.date === today && Array.isArray(confirm.rows) && confirm.rows.length) cand.push({ at: +confirm.at || 0, rows: confirm.rows, from: 'confirm' });
  if (data && data.date === today && Array.isArray(data.confirm) && data.confirm.length) cand.push({ at: +data.at || 0, rows: data.confirm, from: 'data' });
  cand.sort((a, b) => b.at - a.at);
  const pick = cand[0] || null;
  const by = new Map();
  for (const r of (pick ? pick.rows : [])) by.set(teamNo(r.team), r);
  const rows = (teams || []).map(t => {
    const r = by.get(teamNo(t));
    // n = 확정 누른 횟수(15-2 「(n)」, cnt−1). 2 이상이면 CMS처럼 빨갛게(again) — 근태가 바뀌었을 수 있다(2026-12-16 사용자)
    const cnt = r && r.cnt != null ? +r.cnt : null, n = cnt != null && cnt >= 2 ? cnt - 1 : null;
    return { team: teamNo(t), temp: r ? r.temp || 'X' : null, confirmed: r ? r.confirmed || 'N' : null, ok: !!r && r.confirmed === 'Y', cnt, n, again: n != null && n >= 2 };
  });
  const missing = rows.filter(r => !r.ok);
  const stopped = !!(confirm && confirm.date === today && confirm.stoppedAt && !confirm.ok);
  return {
    rows, ok: rows.length > 0 && missing.length === 0, at: pick ? pick.at : null, from: pick ? pick.from : null, stopped,
    text: missing.map(r => (r.confirmed == null ? `${r.team}팀 표에 없음` : `${r.team}팀 ${r.temp}/${r.confirmed}`)).join(', '),
  };
}

/** 확정 횟수 글: 2 → 「(1)」, 1 → 「임시저장」, 0·없음 → 「X」 */
export const tzmCntText = c => (c == null || +c < 1 ? 'X' : +c === 1 ? '임시저장' : `(${+c - 1})`);
const cntDesc = list => (list || []).map(c => `${teamNo(c.team)}팀 ${tzmCntText(c.from)}→${tzmCntText(c.to)}`).join(', ');
const ATT_WHAT = { 오늘: '오늘', 전날: '전날', 그룹: '그룹' };
function attChangeText(a) {
  if (a.what === '명단') return a.from == null ? `${a.name} 명단에 새로 들어옴(${a.to || '-'})` : `${a.name} 명단에서 빠짐`;
  return `${a.name} ${ATT_WHAT[a.what] || a.what} ${a.from || '빈칸'} → ${a.to || '빈칸'}`;
}
/** 감시 프로그램이 확정 횟수가 바뀌어 다시 불러온 기록(오늘) → [{at, text, n}] */
function attChangeLines(confirm, today) {
  const list = confirm && confirm.date === today && Array.isArray(confirm.changes) ? confirm.changes : [];
  return list.map(ch => {
    const att = Array.isArray(ch.att) ? ch.att : [];
    const who = att.length ? '바뀐 사람: ' + att.map(attChangeText).join(', ') : '바뀐 사람은 없습니다.';
    return { at: ch.at, n: new Set(att.map(a => a.name)).size, text: `${hhmmOf(+ch.at)} ${cntDesc(ch.teams)} 확정이 다시 눌려 근태를 다시 불러왔습니다. ${who}` };
  });
}
/** 확정이 다시 눌렸는데 아직 새 근태로 계산하지 못했으면 막는 글, 아니면 null */
function againWhyOf(confirm, data, teams, today) {
  if (!confirm || confirm.date !== today) return null;
  if (confirm.stale) return `근태 확정이 다시 눌렸습니다(${cntDesc(confirm.staleTeams) || '팀 확인 중'}). 다시 모두 확정되면 근태를 새로 불러옵니다. 그때까지 저장과 실행을 막습니다`;
  if (!data || data.date !== today || !Array.isArray(data.confirm) || !data.confirm.length || !Array.isArray(confirm.rows) || !confirm.rows.length) return null;
  if (!(+confirm.at > +data.at)) return null;   // 확정 표가 데이터보다 새것일 때만 비교
  const cntOf = (rows, t) => { const r = rows.find(x => teamNo(x.team) === teamNo(t)); return r && r.cnt != null ? +r.cnt : null; };
  // 불러올 때 이미 확정(cnt 2 이상)이던 팀만 본다. 그때 미확정이던 팀은 확정되면 감시 프로그램이 처음 불러오기를 한다
  const diff = (teams || []).filter(t => { const a = cntOf(data.confirm, t); return a != null && a >= 2 && a !== cntOf(confirm.rows, t); }).map(t => ({ team: t, from: cntOf(data.confirm, t), to: cntOf(confirm.rows, t) }));
  return diff.length ? `근태 확정이 다시 눌렸습니다(${cntDesc(diff)}). 감시 프로그램이 근태를 다시 불러오는 중입니다(30초 안). 그때까지 저장과 실행을 막습니다` : null;
}

const busyOf = (status, today, now) => !!status && status.state === 'running' && status.date === today
  && Number.isFinite(+status.updatedAt) && now - +status.updatedAt < TZM_STALE_MS;

/**
 * 화면 모델. data = tz_morning_data.json, settings = 설정 파일, manual = tzmManual(), status = cms_tzam_status.json,
 * saved = tzmLastSave()(없으면 status가 save일 때 그것), confirm = tz_morning_confirm.json, today = 'YYYY-MM-DD', now = ms
 * → {blocked, notToday, rows, totals:{send, plan, people}, weights, hold, canSave, canCheck, canRun, canForce, canRelease, planKey, request, …}
 */
export function tzmView({ data, settings, manual, status, saved, confirm, today = localDay(), now = Date.now(), draftAdjust = null } = {}) {
  const cfg = tzmSettingsOf(settings);
  // 분배조정을 고치는 중이면(저장 전) 다 쓴 줄로 ③을 미리 계산한다. 저장된 것과 다르면 CMS 저장은 막음(12-17 사용자)
  let preview = false;
  if (Array.isArray(draftAdjust)) {
    const d = tzmPreviewAdjust(draftAdjust);
    preview = JSON.stringify(d) !== JSON.stringify(tzmPreviewAdjust(cfg.adjust));
    if (preview) cfg.adjust = d;
  }
  const out = {
    today, date: null, prevDate: null, loadedAt: null, notToday: false, blocked: null, busy: busyOf(status, today, now),
    confirm: tzmConfirmView({ confirm, data, teams: cfg.settings.teams, today }), settings: cfg.settings, adjust: cfg.adjust,
    summary: null, rows: [], totals: { send: 0, plan: 0, people: 0 }, weights: [], hold: null, warnings: [],
    canSave: false, canCheck: false, canRun: false, canForce: false, canRelease: false, planKey: null, request: null, slack: cfg.settings.holdSlack, preview,
    attChanges: attChangeLines(confirm, today), again: null,
  };
  if (!data || typeof data !== 'object' || !Array.isArray(data.people)) {
    out.blocked = '불러온 데이터가 없습니다. [불러오기]를 눌러 주세요';
    return out;
  }
  out.date = data.date || null; out.prevDate = data.prevDate || null; out.loadedAt = Number.isFinite(+data.at) ? +data.at : null;
  out.notToday = data.date !== today;
  const m = manual && manual.date === today ? manual : { ov: {}, slack: null };
  const slack = m.slack != null ? m.slack : cfg.settings.holdSlack;
  out.slack = slack;
  const plan = tzmPlan({ date: data.date, inflow: data.inflow || [], people: data.people, adjust: cfg.adjust, settings: { ...cfg.settings, holdSlack: slack }, pre: data.pre || [], loss: data.loss, logicSeq: data.cms && data.cms.logicSeq });
  out.plan = plan;
  out.summary = { all: plan.counts.all, hi: plan.counts.hi, m4: plan.counts.m4, m56: plan.counts.m56, heads: plan.headSum, avg: plan.avg, base: plan.base, capDay: plan.capDay, cap: cfg.settings.cap, tt: plan.tt || 0, ttAbsorb: !!plan.ttAbsorb, ttLeft: plan.ttLeft || 0 };
  // 전량 로직(틱톡) 나누기: 대상자 몫 + 틱톡 잔여 몫(12-21)
  const solo = ((plan.pre && plan.pre.solo) || []).filter(x => x.n > 0);
  if (solo.length) out.summary.solo = solo.map(x => ({ name: x.name, n: x.n, share: Object.entries(x.share).map(([k, n]) => ({ name: k, n })), spill: x.spill || 0, left: x.left || 0 }));
  // 전 영업일과 달라진 15-14 로직(감시 프로그램이 불러올 때 비교, 12-17 사용자: 로직이 바뀌면 알려 주기)
  const ld = data.logicDiff;
  if (ld && Array.isArray(ld.lines) && ld.lines.length) out.summary.logicDiff = { since: ld.since || null, lines: ld.lines.map(String) };
  // 앞 로직(메타·G3 등, 15-14에서 「톡이즈 상위」보다 위)이 먼저 가져갈 DB — 빼고 비중을 냄(12-17)
  const preLogics = Array.isArray(data.pre) ? data.pre : [];
  if (preLogics.length) {
    const p = plan.pre || { total: 0, byLogic: [] };
    out.summary.pre = { total: p.total, logics: (p.byLogic || []).filter(l => l.matched > 0 || l.taken > 0), names: preLogics.map(l => l.name),
      people: plan.people.filter(r => r.pre > 0).length };
  }

  // ③ 사람별 줄
  const flag = list => new Set((list || []).map(nameKey));
  const noAtt = flag(data.notInAtt), dup = flag(data.dupAtt);
  out.rows = plan.people.map((p, i) => {
    const src = data.people[i] || {};
    const ov = Object.prototype.hasOwnProperty.call(m.ov || {}, p.name) ? m.ov[p.name] : null;
    const send = ov != null ? ov : p.send;
    const warn = noAtt.has(nameKey(p.name)) ? '2-8 근태에 없습니다' : dup.has(nameKey(p.name)) ? '2-8에 같은 이름이 두 줄입니다(첫 줄을 씀)' : '';
    return { ...p, key: src.key != null ? String(src.key) : '', plan: p.send, send, edited: ov != null && ov !== p.send, absent: p.factor === 0, warn, issue: tzmIssue({ ...p, warn }) };
  });
  out.totals = { send: out.rows.reduce((a, r) => a + r.send, 0), plan: out.rows.reduce((a, r) => a + r.plan, 0), people: out.rows.filter(r => r.send > 0).length };

  // ② CMS 비중(지금 → 바뀔 값)
  const nowW = (data.cms && data.cms.weights) || {};
  // 중복·불량 시뮬레이션(12-23): 그룹별 계획·그대로 두면·바꾸면 받을 수
  out.lossSim = plan.lossSim || null;
  out.weights = TZM_LOGIC_ROWS.map(l => ({
    seq: l.seq, label: l.label,
    groups: Object.keys(plan.weights[l.seq] || {}).map(g => {
      const cur = nowW[l.seq] && nowW[l.seq][g] != null ? +nowW[l.seq][g] : null, want = plan.weights[l.seq][g];
      return { seq: +g, name: GROUP_NAME[g] || g, now: cur, want, changed: cur == null || Math.abs(cur - want) > 0.05 };
    }),
  }));

  // 상한일 보류
  if (plan.capDay && plan.cutoff) {
    const dated = (data.inflow || []).filter(r => r && r[0]).length;
    const left = dated - plan.holdN;
    out.hold = { cutoff: plan.cutoff, n: plan.holdN, left, slack, text: `커트라인 ${clockOf(plan.cutoff, data.date)} · 보류 ${plan.holdN}건 · 남는 ${left}건` };
  }

  // 경고
  const allGrade = '0,1,2,3,4,5,6,7,8,9';
  const odd = preLogics.filter(l => (l.dbInfo || '') !== '' || ((l.grade || '') !== '' && l.grade !== allGrade));
  if (odd.length) out.warnings.push(`앞 로직 ${odd.map(l => `「${l.name}」`).join(' ')}에 DB정보·등급 조건이 있습니다. 매체코드·계열·연령대로만 빼서 실제와 조금 다를 수 있습니다`);
  if (preLogics.length && (data.inflow || []).length && (data.inflow || []).every(r => !r || r[2] == null)) out.warnings.push('불러온 데이터에 매체코드가 없어 메타·G3 로직 몫을 빼지 못했습니다. [불러오기]를 다시 눌러 주세요');
  else if (preLogics.some(l => (l.age || '') !== '' && l.age !== '10,20,30,40,50,60,00') && (data.inflow || []).length && (data.inflow || []).every(r => !r || r[3] == null)) out.warnings.push('불러온 데이터에 연령대가 없어 연령 조건이 있는 앞 로직 몫을 빼지 못했습니다. [불러오기]를 다시 눌러 주세요');
  if ((data.notInAtt || []).length) out.warnings.push(`2-8 근태에 없는 사람 ${data.notInAtt.length}명: ${data.notInAtt.join(', ')} (근태가 비어 수량이 0으로 계산됩니다)`);
  if ((data.notInCodi || []).length) out.warnings.push(`그룹에는 있는데 코디 관리에 없는 코디 ${data.notInCodi.length}명(user_key ${data.notInCodi.join(', ')})은 명단에 넣지 못했습니다`);
  if ((data.dupAtt || []).length) out.warnings.push(`2-8에 같은 이름이 두 줄인 사람 ${data.dupAtt.length}명: ${data.dupAtt.join(', ')} (첫 줄을 씁니다)`);
  const extra = tzmSoloExtra(data.pre, data.people).spill;
  const noKey = out.rows.filter(r => !r.key).map(r => r.name);
  if (noKey.length) out.warnings.push(`user_key가 없는 사람: ${noKey.join(', ')}`);

  // 요청 본문·계획 키
  const send = {};
  for (const r of out.rows) if (r.key) send[r.key] = r.send;
  const hold = out.hold ? { cutoff: out.hold.cutoff, n: out.hold.n } : null;
  // 전량 로직(틱톡) 먼저 돌리기(12-21): 실행 때 순차 분배 전에 그 로직만, 대상자 한도 = 받은 수 + 몫으로 돌려 계획한 건수가 섞여 나가게.
  //   give = 대상자 전원(몫 0인 사람 포함 = 이 단계에서 안 받게). extra = 평소 수량에 더해 틱톡을 받는 사람(조수호, 12-22) → 끝나면 한도 = 계획 + 실제로 받은 수
  const rowOf = m => out.rows.find(q => nameKey(q.name) === nameKey(m));
  const spill = [], first = [];
  for (const x of plan.spill || []) { const r = rowOf(x.name); if (r && r.key) spill.push({ name: r.name, key: r.key, seq: +x.seq, logic: x.logic, n: x.n }); }
  for (const x of (plan.pre && plan.pre.solo) || []) {
    if (!(x.n > 0) || !(+x.seq > 0)) continue;
    const give = [];
    for (const [k, n] of Object.entries(x.share)) { const r = rowOf(k); if (r && r.key) give.push({ name: r.name, key: r.key, n, extra: false }); }
    for (const l of extra.filter(l => +l.seq === +x.seq)) for (const m of l.members) {
      const r = rowOf(m), sp = spill.find(q => q.seq === +x.seq && nameKey(q.name) === nameKey(m));
      if (r && r.key && !give.some(g => g.key === r.key)) give.push({ name: r.name, key: r.key, n: sp ? sp.n : 0, extra: true });
    }
    if (give.length) first.push({ seq: +x.seq, logic: x.name, give });
  }
  out.spill = spill;
  out.solo = first;
  out.planKey = tzmPlanKey({ date: data.date, rows: out.rows, weights: plan.weights, hold, solo: first });
  out.request = first.length ? { send, weights: plan.weights, hold, solo: first } : { send, weights: plan.weights, hold };

  // 막는 까닭(맨 앞 하나만 글로). 계산 미리 보기는 늘 그린다
  out.again = out.notToday ? null : againWhyOf(confirm, data, cfg.settings.teams, today);
  const why = out.notToday ? `오늘 데이터가 아닙니다(${data.date || '날짜 없음'} 데이터). [불러오기]를 눌러 주세요`
    : !out.rows.length ? '명단이 비어 있습니다. [불러오기]를 다시 눌러 주세요'
    : noKey.length ? 'user_key가 없는 사람이 있어 저장할 수 없습니다. [불러오기]를 다시 눌러 주세요'
    : out.again ? out.again
    : preview ? '분배조정을 고친 뒤 아직 저장하지 않았습니다. ③은 고친 비율로 미리 계산한 값입니다. [분배조정 저장]을 누르면 CMS에 넣을 수 있습니다'
    : !out.confirm.ok ? `근태가 아직 확정되지 않았습니다(${out.confirm.text || '확정 표 없음'}). 모두 Y가 되면 저장할 수 있습니다`
    : out.totals.send <= 0 ? '보낼 수량이 모두 0입니다'
    : null;
  out.blocked = why;
  out.canCheck = !out.notToday && out.rows.length > 0 && !noKey.length && out.totals.send > 0 && !out.busy;
  out.canSave = !why && !out.busy;

  // 실행: 같은 날·같은 계획 키로 저장이 끝까지 됐을 때만. 같은 계획을 이미 실행했으면(응답 Y·모름) 막고, 모름이면 [그래도 다시 실행]
  const st = status && status.date === today ? status : null;
  const last = st && st.mode === 'save' ? st : saved && saved.date === today ? saved : null;
  const saveOk = !!last && last.mode === 'save' && last.state === 'done' && last.saved === true && !last.error && last.planKey === out.planKey;
  const ranSame = !!st && st.mode === 'run' && st.planKey === out.planKey && (st.outcome === 'ok' || st.outcome === 'unknown');
  out.saveOk = saveOk;
  out.canRun = saveOk && !out.notToday && out.confirm.ok && !out.again && !ranSame && !out.busy;
  out.canForce = !!st && st.mode === 'run' && st.outcome === 'unknown' && st.planKey === out.planKey && !out.notToday && !out.busy;
  out.canRelease = tzmHoldMayRemain(st) && !out.busy;
  return out;
}

/** 오늘 상태로 보아 15-1 보류가 걸려 있을 수 있는가([보류 해제] 버튼) */
export function tzmHoldMayRemain(st) {
  if (!st) return false;
  if ((st.mode === 'run' || st.mode === 'release') && st.holdLeft === true) return true;
  if (st.mode === 'save' && st.state === 'error') {
    if (st.step === 'hold') return true;   // 보류 단계 실패·앞 보류가 남아 저장 거절
    if (st.hold && (st.hold.applied === true || st.hold.applied === 'unknown')) return true;
  }
  return false;
}

/**
 * 상태 파일 → 화면 글. planHoldN = 화면 계획의 보류 건수(저장 상태의 hold.n은 보류 목록 전체라 비교에 쓰지 않음)
 * → {notToday, running, tone:'run'|'ok'|'bad', title, lines:[글], warn:[글], codi, weights, unknown}
 */
export function tzmStatusView(st, { today = localDay(), planHoldN = null } = {}) {
  if (!st || typeof st !== 'object' || !MODE_TEXT[st.mode]) return null;   // 모르는 mode(시험용 요청 등)는 보이지 않음
  if (isTopupMode(st.mode)) return null;   // 보충·되돌리기는 ⑤ 카드(tzmTopupView)가 따로 보임
  const what = MODE_TEXT[st.mode] || st.mode;
  const out = { mode: st.mode, notToday: !!st.date && st.date !== today, running: st.state === 'running', tone: 'ok', title: '', lines: [], warn: [], codi: null, weights: null, unknown: false, at: st.updatedAt || null };
  if (out.notToday) out.lines.push(`오늘 작업 기록이 아닙니다(${st.date}).`);
  if (st.state === 'running') { out.tone = 'run'; out.title = `${what} 진행 중입니다${st.step && st.step !== st.mode ? `(${st.step})` : ''}`; return out; }
  if (st.warn) out.warn.push(st.warn);
  if (Array.isArray(st.dialogs) && st.dialogs.length) out.warn.push(`CMS 화면에 뜻밖의 알림이 떴습니다: ${st.dialogs.slice(0, 3).join(' / ')}`);
  if (st.state === 'error') { out.tone = 'bad'; out.title = `${what} 실패`; out.lines.push(st.error || '알 수 없는 오류'); }
  else out.title = `${what} 끝`;

  if (st.mode === 'load' && st.state === 'done') {
    out.lines.push(`보유 ${st.inflow ?? '-'}건, ${st.people ?? '-'}명을 불러왔습니다.`);
  }
  if (st.mode === 'check' || st.mode === 'save') {
    const c = st.codi;
    if (c && Array.isArray(c.changed)) {
      out.codi = c.changed.map(x => ({ name: x.name, from: x.from, to: x.to, flagFrom: x.flagFrom }));
      out.lines.push(`코디 관리 ${c.total ?? '-'}명 중 바뀌는 사람 ${c.changed.length}명. 보낼 사람 ${c.sendN ?? '-'}명, 합계 ${c.sendSum ?? '-'}건${c.zeroed ? `, 0으로 바뀌는 사람 ${c.zeroed}명` : ''}`);
    }
    if (st.weights && typeof st.weights === 'object') {
      out.weights = TZM_LOGIC_ROWS.filter(l => st.weights[l.seq]).map(l => {
        const w = st.weights[l.seq], keys = Object.keys(w.want || w.before || {});
        return { label: l.label, groups: keys.map(g => ({ name: GROUP_NAME[g] || g, before: w.before ? w.before[g] : null, want: w.want ? w.want[g] : null, after: w.after ? w.after[g] : null })) };
      });
    }
    const h = st.hold;
    if (h) {
      const plan = Number.isFinite(planHoldN) ? planHoldN : h.want;
      if (st.mode === 'check') out.lines.push(`보류 예정: 유입일 ${h.from} ~ ${h.to}, 보류할 건수 ${plan ?? '-'}건(지금 보류 목록 ${h.before ?? '-'}건)`);
      else {
        const added = h.added == null ? '알 수 없음' : `${h.added}건`;
        out.lines.push(`보류: 유입일 ${h.from} ~ ${h.to}. 계획 ${plan ?? '-'}건, 보류 목록이 실제로 늘어난 건수 ${added}`);
        if (Number.isFinite(plan) && Number.isFinite(h.added) && h.added !== plan) out.warn.push(`보류가 계획(${plan}건)과 다르게 ${h.added}건 늘었습니다. 15-1 [분배 보류/해제]에서 확인해 주세요`);
      }
    }
    if (st.mode === 'save' && Array.isArray(st.savedLogics) && st.state === 'error' && st.savedLogics.length) out.lines.push(`저장된 로직 seq: ${st.savedLogics.join(', ')}`);
    if (st.cnt) out.lines.push(`분배수량 전체조회 합계 ${st.cnt.total}건`);
    if (st.mode === 'save' && st.state === 'done') out.title = 'CMS 저장 끝. [순차 분배 실행]을 누를 수 있습니다';
  }
  if (st.mode === 'run') {
    if (st.outcome === 'ok') { out.title = '순차 분배 실행 응답 Y'; if (st.state === 'error') out.tone = 'bad'; }
    else if (st.outcome === 'unknown') { out.unknown = true; out.tone = 'bad'; out.title = '실행됐는지 알 수 없습니다. ④ 1-2 결과를 보고 판단해 주세요'; }
    else if (st.outcome === 'refused') out.title = 'CMS가 순차 분배 실행을 거절했습니다';
    if (st.runAt) out.lines.push(`실행 요청 ${hhmmOf(st.runAt)}`);
    for (const l of Array.isArray(st.solo) ? st.solo : []) out.lines.push(`「${l.logic}」 먼저 ${l.dis ?? '-'}건: ${(l.give || []).map(g => `${g.name} ${g.got ?? '-'}건(계획 ${g.n})`).join(', ')}`);
    if (st.release) out.lines.push(`보류 해제 ${st.release.released ?? '-'}건`);
    // 앞 로직만 나가고 멈춘 때는 오류 글이 다음에 할 일을 말하므로 [보류 해제] 안내를 붙이지 않는다(다시 실행하면 풀림)
    if (st.holdLeft) out.warn.push('15-1 보류가 아직 걸려 있을 수 있습니다' + (String(st.error ?? '').startsWith('앞 로직만 나갔습니다') ? '' : '. 확인한 뒤 [보류 해제]를 눌러 주세요'));
    if (st.total != null) out.lines.push(`1-2 오늘 분배 ${st.total}건`);
    if (st.fetchError) out.warn.push(st.fetchError);
    if (st.staged) stagedInto(out, st.staged);
  }
  if (st.mode === 'release') {
    if (st.release) out.lines.push(`유입일 ${st.from ?? '-'} ~ ${st.to ?? '-'} 보류 해제 ${st.release.released ?? '-'}건`);
    if (st.holdLeft) out.warn.push('보류가 아직 걸려 있을 수 있습니다');
  }
  if (st.mode === 'fetch12' && st.state === 'done') out.lines.push(`1-2를 다시 받았습니다. 오늘 분배 ${st.total ?? '-'}건`);
  return out;
}

/**
 * 실행 상태의 단계 분배(staged = {front:[{name, dis}], people, applied, restored, warn}) → 줄·경고·색.
 * 되돌리지 못해 순차 분배를 안 한 때(applied false, restored false)는 오류 글이 이미 있어 줄을 넣지 않는다
 */
function stagedInto(out, sg) {
  const sum = (Array.isArray(sg.front) ? sg.front : []).reduce((a, l) => a + (+l.dis || 0), 0);   // dis null = 거절·응답 없음
  if (sg.applied) out.lines.push(`단계 분배: 앞 로직 ${sum}건 먼저 → 코디별 가중치 ${sg.people}명 → 순차 분배 → ${sg.restored ? '되돌림 끝' : '되돌리지 못함'}`);
  else if (sg.restored !== false && !(sg.warn && !sg.front?.length)) out.lines.push(sum ? `단계 분배: 앞 로직 ${sum}건 먼저, 가중치는 그대로입니다` : '단계 분배: 앞 로직 0건이라 가중치를 바꾸지 않았습니다');
  if (sg.warn && !out.warn.some(w => w.includes(sg.warn))) out.warn.push(sg.warn);   // 상태 warn에 이미 들어 있으면 한 번만
  if (sg.restored === false) out.tone = 'bad';
}

/**
 * ⑤ 보충 실행 카드 모델. status = cms_tzam_status.json, topup = tz_morning_topup.json, afternoon = tz_afternoon_saved.json,
 * pending = 화면이 보내고 아직 답을 못 받은 요청({at, mode}) 또는 null
 * → {blocked, running, restoreFailed, preview, result, error, message, warn, canCheck, canRun, canRestore}
 */
export function tzmTopupView({ status, topup, afternoon, today = localDay(), now = Date.now(), pending = null } = {}) {
  const st = status && typeof status === 'object' ? status : null;
  const res = topup && typeof topup === 'object' ? topup : null;
  const mine = st && isTopupMode(st.mode) ? st : null;
  const todays = mine && mine.date === today ? mine : null;
  const todayRes = res && res.date === today && res.check !== true ? res : null;

  const blocked = afternoon && afternoon.date === today ? TOPUP_AFTERNOON : '';
  const running = busyOf(st, today, now) || (!!pending && (!st || st.reqAt !== pending.at || st.state === 'running'));
  // 되돌리지 못한 것은 날짜와 상관없이 본다(R7). 쓰기 단계에서 감시 프로그램이 멈췄거나(오래된 running, 확인만은 read에서 끝남),
  // 앞 보충 때문에 거절된 상태도 [되돌리기 다시]를 눌러야 풀린다
  const died = !!mine && mine.state === 'running' && mine.step !== 'read' && !busyOf(mine, today, now);
  const stagedFailed = !!(res && res.kind === 'staged' && res.restoreFailed) || !!(st && st.error === TZM_STAGED_PENDING);
  const restoreFailed = stagedFailed || !!(res && res.restoreFailed) || !!(mine && mine.restoreFailed) || died || !!(st && st.error === TOPUP_PENDING);

  const checked = todays && todays.mode === 'topup' && todays.check && todays.state === 'done' ? todays : null;
  const preview = checked ? {
    short: (checked.short || []).map(p => ({ name: p.name, target: p.target, got: p.got, miss: p.miss })),
    none: checked.none || [], left: checked.left ?? null, totalMiss: checked.totalMiss || 0,
  } : null;
  // 되돌리기 다시·손으로 정리만 적힌 결과 파일(outcome·after 없음)은 실행 결과로 보지 않는다
  const ran = todayRes && todayRes.kind !== 'staged' && (todayRes.outcome != null || todayRes.after != null) ? todayRes : null;
  const after = ran ? ran.after || [] : [];
  const result = ran ? { after, still: after.filter(a => a.miss > 0).map(a => ({ name: a.name, miss: a.miss })), outcome: ran.outcome ?? null } : null;

  const open = !blocked && !running && !restoreFailed;
  return {
    blocked, running, restoreFailed, preview, result,
    error: (todays && todays.state === 'error' ? (todays.error === TZM_STAGED_PENDING ? '' : todays.error) : todayRes && todayRes.error) || '',
    message: stagedFailed ? TZM_STAGED_PENDING : (todays && todays.state === 'done' && todays.message) || '',
    warn: (todays && todays.warn) || '',   // 결과 파일에는 없고 상태에만 있음(보충 뒤 1-2 다시 받기 실패)
    canCheck: open,
    canRun: open && !!preview && preview.short.length > 0 && preview.left > 0,
    canRestore: restoreFailed && !running,
  };
}

/** 요청 본문. mode = load·check·save·run·release·fetch12·topup(check면 확인만)·restore, view = tzmView 결과 */
export function tzmRequest(mode, view, { by = '', at = Date.now(), force = false, check = false } = {}) {
  const base = { mode, date: view.today, at, by };
  if (mode === 'topup') return check ? { ...base, check: true } : base;
  if (mode === 'check' || mode === 'save') return { ...base, planKey: view.planKey, ...view.request };
  if (mode === 'run') return force ? { ...base, planKey: view.planKey, force: true } : { ...base, planKey: view.planKey };
  return base;
}

/**
 * ④ 분배 결과. result = tz_morning_result.json({date, file, runAt, fetchedAt, summary}), rows = 화면 사람 줄(name, send)
 * → {title, notToday, note, at, runAt, file, total, plan, diff:[{name, plan, actual, gap}](차이 있는 사람만, |차이| 큰 순),
 *    bySeries|null, seriesNote, other, otherBy} 또는 null(결과 없음)
 */
export function tzmResultView(result, rows, { today = localDay() } = {}) {
  if (!result || typeof result !== 'object' || !result.summary) return null;
  const sm = result.summary;
  const by = new Map(Object.entries(sm.byPerson || {}).map(([k, n]) => [nameKey(k), +n || 0]));
  const diff = [];
  let plan = 0;
  (rows || []).forEach((r, i) => {
    plan += +r.send || 0;
    const actual = by.get(nameKey(r.name)) || 0, gap = actual - (+r.send || 0);
    if (gap !== 0) diff.push({ name: r.name, plan: +r.send || 0, actual, gap, i });
  });
  diff.sort((a, b) => Math.abs(b.gap) - Math.abs(a.gap) || a.i - b.i);
  const notToday = result.date !== today;
  return {
    title: '1-2 기준 오늘 분배 전체', notToday, note: notToday ? '오늘 결과가 아닙니다' : null,
    date: result.date || null, at: result.fetchedAt ?? sm.at ?? null, runAt: result.runAt ?? null, file: result.file || null,
    total: +sm.total || 0, plan, diff: diff.map(({ i, ...d }) => d),
    bySeries: sm.bySeries || null, seriesNote: sm.bySeries ? null : '1-2에 ML계열 칸이 없습니다',
    other: +sm.other || 0, otherBy: sm.otherBy || {},
  };
}

// ── ⚙ 기준값 저장 검사 ──
const filled = v => !(v === undefined || v === null || (typeof v === 'string' && v.trim() === ''));
const isDay = s => /^\d{4}-\d{2}-\d{2}$/.test(String(s || '')) && !Number.isNaN(Date.parse(s + 'T00:00:00Z'));
/** 분배조정 비율 최대(엑셀 안내 「120% = 평소보다 20% 더」 → 300%까지) */
export const TZM_RATIO_MAX = 3;
/** 분배조정 비율 글 → 숫자(0.5 = 50%). 「50%」·「120%」는 %로, % 없이 3보다 크면 %로 본다(「50」 = 50%, 「1.2」 = 120%). 못 읽으면 NaN */
export function tzmRatioOf(v) {
  const t = typeof v === 'number' ? String(v) : String(v == null ? '' : v).trim().replace(/\s+/g, '');
  if (!t) return NaN;
  const pct = t.endsWith('%'), n = Number(pct ? t.slice(0, -1) : t);
  if (!Number.isFinite(n)) return NaN;
  return pct || n > TZM_RATIO_MAX ? n / 100 : n;
}
/** 분배조정 줄 중 다 쓴 줄만 계산용 꼴로(비율은 숫자). 이름·날짜·비율이 맞지 않는 줄은 뺀다 */
export function tzmPreviewAdjust(adjust) {
  return (Array.isArray(adjust) ? adjust : []).map(a => {
    const r = a || {}, name = String(r.name == null ? '' : r.name).trim(), start = String(r.start || '').trim(), end = String(r.end || '').trim();
    const ratio = r.ratio == null || r.ratio === '' ? NaN : tzmRatioOf(r.ratio);
    return { name, start, end, ratio, reason: String(r.reason == null ? '' : r.reason).trim() };
  }).filter(a => a.name && isDay(a.start) && isDay(a.end) && a.start <= a.end && Number.isFinite(a.ratio) && a.ratio >= 0 && a.ratio <= TZM_RATIO_MAX);
}
/** 0.5 → 「50%」(입력 칸에 보일 글). 숫자가 아니면 글 그대로 */
export const tzmRatioText = v => (typeof v === 'number' && Number.isFinite(v) ? `${Math.round(v * 1000) / 10}%` : String(v == null ? '' : v));
/**
 * 분배조정 이름 고르기: 친 글자가 이름 어디에 있든 찾는다(띄어쓰기·대소문자 무시, 센터 표시 포함).
 * 센터를 뺀 이름이 친 글자로 시작하는 사람이 먼저, 그다음 가나다순. 빈 글자면 모두(가나다순). 2026-12-17 사용자
 */
export function tzmNameMatches(names, q, limit = 60) {
  const key = s => String(s == null ? '' : s).replace(/\s+/g, '').toLowerCase();
  const bare = s => String(s == null ? '' : s).replace(/^\s*\([^)]*\)\s*/, '');
  const list = [...new Set((names || []).filter(Boolean))].sort((a, b) => a.localeCompare(b, 'ko'));
  const k = key(q);
  if (!k) return list.slice(0, limit);
  const rank = n => key(bare(n)).startsWith(k) ? 0 : 1;
  return list.filter(n => key(n).includes(k)).sort((a, b) => rank(a) - rank(b) || a.localeCompare(b, 'ko')).slice(0, limit);
}

/**
 * 분배조정 칸 모델(엑셀 분배조정 시트의 「오늘 상태·그룹·오늘 분배수량」). adjust = 고치는 중인 줄, rows = tzmView rows, date = 분배일
 * → {list:[{i, state:'on'|'wait'|'end'|'bad', stateText, inList, group, send}], on}
 */
export function tzmAdjustView({ adjust, rows, date }) {
  const key = s => String(s == null ? '' : s).replace(/\s+/g, '');
  const by = new Map((rows || []).map(r => [key(r.name), r]));
  const list = (adjust || []).map((a, i) => {
    const r = by.get(key(a.name)), start = String(a.start || ''), end = String(a.end || ''), ratio = tzmRatioOf(a.ratio);
    let state = 'bad';
    if (key(a.name) && isDay(start) && isDay(end) && start <= end && Number.isFinite(ratio) && ratio >= 0 && ratio <= TZM_RATIO_MAX && date) state = date < start ? 'wait' : date > end ? 'end' : 'on';
    const stateText = { on: '적용 중', wait: '예정', end: '종료', bad: '입력 확인' }[state];
    return { i, state, stateText, inList: !!r, group: r ? r.group : '', send: r && state === 'on' ? r.send : null };
  });
  return { list, on: list.filter(x => x.state === 'on' && x.inList).length };   // 명단에 없는 이름은 계산에 안 쓰이므로 세지 않음
}
/**
 * 화면에서 고친 기준값·분배조정 목록 → 설정 파일에 쓰기 전 검사. 빈 값(undefined·null·'')은 버리고 기본값 위에 얹는다.
 * settings = {cap, halfToday, absentPrev, holdSlack, late:{m10,m20,over20}, base:{hi:[3], lo:[3]}, teams: '8, 9, 11' 또는 목록, staged(false만 끔), afternoonFit(false만 끔)}
 * adjust = [{name, start, end, ratio, reason}] (모든 칸이 빈 줄은 버림)
 * → {ok, errors:[글], file:{version:1, settings, adjust, updatedAt, by}|null}
 */
export function tzmSettingsSave(settings, adjust, { by = '', now = Date.now() } = {}) {
  const src = settings && typeof settings === 'object' ? settings : {};
  const errors = [];
  const out = {};
  const check = (label, v, { min = 0, max = Infinity, int = false, gt = false } = {}) => {
    if (!filled(v)) return undefined;
    const n = Number(v);
    if (!Number.isFinite(n) || (gt ? n <= min : n < min) || n > max || (int && !Number.isInteger(n))) {
      errors.push(`${label}: ${v} — ${int ? '0 이상 정수' : gt ? `${min}보다 큰 숫자` : `${min}~${max} 사이 숫자`}로 넣어 주세요`);
      return undefined;
    }
    return n;
  };
  const put = (o, k, v) => { if (v !== undefined) o[k] = v; };
  put(out, 'cap', check('상한(1인당)', src.cap, { min: 0, gt: true }));
  put(out, 'halfToday', check('오늘 오전·오후 비율', src.halfToday, { max: 1 }));
  put(out, 'absentPrev', check('전날 결근 비율', src.absentPrev, { max: 1 }));
  put(out, 'holdSlack', check('보류 여유(건)', src.holdSlack, { int: true }));
  const late = {};
  const LATE = { m10: '지각 10분 차감', m20: '지각 20분 차감', over20: '지각 20분 초과 차감' };
  for (const k of Object.keys(LATE)) put(late, k, check(LATE[k], src.late && src.late[k], { int: true }));
  const base = {};
  for (const [k, label] of [['hi', '상위 기준 비중'], ['lo', '하위 기준 비중']]) {
    const a = src.base && Array.isArray(src.base[k]) ? src.base[k] : [];
    if (a.length === 3 && a.every(filled)) {
      const vals = a.map((v, j) => check(`${label} 톡이즈${j + 1}`, v, { max: 1 }));
      if (vals.every(v => v !== undefined)) base[k] = vals;
    }
  }
  let teams;
  const tsrc = Array.isArray(src.teams) ? src.teams.join(',') : String(src.teams == null ? '' : src.teams);
  if (tsrc.trim()) {
    const raw = tsrc.split(/[\s,·]+/).filter(t => teamNo(t));
    const list = raw.map(teamNo);
    const badT = raw.filter(t => !/^\d+$/.test(teamNo(t)));
    if (badT.length) errors.push(`근태 확정 팀은 숫자로 넣어 주세요: ${badT.join(', ')}`);
    else teams = [...new Set(list)];
  }
  const adj = [];
  (Array.isArray(adjust) ? adjust : []).forEach((a, i) => {
    const r = a || {};
    if (!['name', 'start', 'end', 'ratio', 'reason'].some(k => filled(r[k]))) return;   // 빈 줄
    const at = `분배조정 ${i + 1}줄`;
    const name = String(r.name == null ? '' : r.name).trim();
    if (!name) errors.push(`${at}: 이름을 넣어 주세요`);
    const start = String(r.start == null ? '' : r.start).trim(), end = String(r.end == null ? '' : r.end).trim();
    if (!isDay(start) || !isDay(end)) errors.push(`${at}: 날짜는 YYYY-MM-DD로 넣어 주세요`);
    else if (start > end) errors.push(`${at}: 시작일이 종료일보다 늦습니다`);
    const ratio = filled(r.ratio) ? tzmRatioOf(r.ratio) : NaN;
    if (!Number.isFinite(ratio) || ratio < 0 || ratio > TZM_RATIO_MAX) errors.push(`${at}: 비율은 0~300%로 넣어 주세요(예: 50%, 120%)`);
    adj.push({ name, start, end, ratio, reason: String(r.reason == null ? '' : r.reason).trim() });
  });
  if (errors.length) return { ok: false, errors, file: null };
  const clean = tzmCleanSettings({ ...out, late, base, teams, staged: src.staged, afternoonFit: src.afternoonFit });
  return { ok: true, errors: [], file: { version: 1, settings: clean, adjust: adj, updatedAt: now, by } };
}

export { TZM_GROUPS };
