// 이 파일이 하는 일: 부킹과 차주 예상 스케줄을 한 목록으로(2026-12-10). 원본은 스케줄 목록(공용폴더 예상_데이터.json의 schedules).
//   - planBookingSync: 부킹 파일 슬롯 → 스케줄(새 슬롯은 영어 100%로 만들고, 있는 슬롯은 구분·광고비만, 파일에서 빠진 슬롯은 지우거나 표시)
//   - bkFromForm: 차주 예상 입력 칸의 부킹 칸 → 스케줄 bk
//   - slotsFromSchedules·mergeLegacySlots: 목표 도구 슬롯(S.slots)을 스케줄에서 만든다
//   - fillCalc: 저절로 만든 스케줄의 예상 DB를 옛 엔진 makeSchedule로 채운다
//   스케줄 bk = { cls, listPrice, cellAmount, discountPct, manualMan, holiday, note, check, why, source: 'file'|'manual', file, auto, confirmed, missing }
//   금액은 원(대행비 전), manualMan만 만원. 광고비(adCost)는 만원·대행비 뺀 값.
// 읽고 쓰는 저장소 키: 없음(순수 함수) / 부르는 감시 프로그램 파일: 없음
import { RATES, adCostMan, baseCost, dayListPrice } from './slot-cost.mjs';

const DB_TYPES = ['영어', '일본어', '중국어', '스페인어', '프랑스어', '톡이즈'];
export const schedKey = s => s.type + '|' + s.schedDate + '|' + s.hour;
export const kindOf = type => (type === 'special' ? 'sp' : 'tb');
export const typeOf = kind => (kind === 'sp' ? 'special' : 'timeboard');
const slotKeyOf = sl => typeOf(sl.kind) + '|' + sl.date + '|' + sl.hour;
const FILE_FIELDS = ['cls', 'listPrice', 'cellAmount', 'discountPct', 'note', 'check', 'why'];
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);

/** 옛 엔진 sortSchedules와 같은 순서: 지난 날짜는 뒤로, 그다음 날짜·시각(같으면 원래 순서) */
export function sortSchedules(list, today) {
  return list.slice().sort((a, b) => {
    const ad = a.schedDate || '', bd = b.schedDate || '';
    const ap = ad < today, bp = bd < today;
    if (ap !== bp) return ap ? 1 : -1;
    if (ad !== bd) return ad.localeCompare(bd);
    return (a.hour != null ? a.hour : 0) - (b.hour != null ? b.hour : 0);
  });
}

/** 이 부킹 파일(name|mtime)을 어느 PC든 이미 반영했는가 */
export const alreadyApplied = (schedules, file) => (schedules || []).some(s => s && s.bk && s.bk.file === file);
/** 스케줄에 남은 부킹 파일 열쇠(이름|시각)의 시각 중 가장 새 것(없으면 0). 더 옛 공용 파일로 되돌리지 않으려고 쓴다 */
export const newestAppliedTime = (schedules, today = '') => (schedules || []).reduce((m, s) => {
  if (today && !(s && s.schedDate >= today)) return m; // 지난 스케줄은 다음 파일에 안 나오므로 보지 않음(QA T6 M-1)
  const f = s && s.bk && s.bk.file;
  const t = f ? Number(String(f).slice(String(f).lastIndexOf('|') + 1)) : 0;
  return Number.isFinite(t) && t > m ? t : m;
}, 0);

function fileBk(sl, prevBk, file) {
  const bk = { cls: sl.cls, listPrice: sl.listPrice, cellAmount: sl.cellAmount, discountPct: sl.discountPct, manualMan: null, holiday: false, note: sl.note, check: sl.check, why: sl.why,
    source: 'file', file, auto: prevBk ? !!prevBk.auto : true, confirmed: false, missing: false };
  if (prevBk) {
    // 특수 원금을 사람이 넣었으면 그 값과 확인함을 이어 간다(① 단가가 다시 막히지 않게, QA T6 M-3)
    if (prevBk.cls === '특수' && sl.cls === '특수' && prevBk.manualMan != null) { bk.manualMan = prevBk.manualMan; bk.confirmed = true; }
    if (prevBk.confirmed && prevBk.cls === sl.cls && prevBk.cellAmount === sl.cellAmount) bk.confirmed = true;
  }
  return bk;
}

/**
 * schedules = 지금 목록, fileSlots = parseBookingFile 슬롯, opt = { today, file: 'name|mtime', now: 새 id 시작, agency }.
 * 돌려줌: { next, added, updated, removed, missing, changed }
 */
export function planBookingSync(schedules, fileSlots, { today, file, now = Date.now(), agency = RATES.agency, kinds = ['tb', 'sp'] } = {}) {
  const list = schedules || [];
  const slots = (fileSlots || []).filter(sl => sl.date >= today && kinds.includes(sl.kind));
  const inFile = new Map(slots.map(sl => [slotKeyOf(sl), sl]));
  const seen = new Set();
  let added = 0, updated = 0, removed = 0, missing = 0;
  const next = [];
  for (const s of list) {
    const k = schedKey(s);
    const sl = s.schedDate >= today ? inFile.get(k) : null;
    if (sl) {
      seen.add(k);
      const bk = fileBk(sl, s.bk, file);
      const ad = adCostMan(bk, sl.kind, agency);
      const n = { ...s, adCost: ad == null ? 0 : ad, bk };
      if (!same(n, s)) updated++;
      next.push(n);
      continue;
    }
    if (s.schedDate >= today && s.bk && s.bk.source === 'file' && kinds.includes(kindOf(s.type))) {
      if (s.bk.auto && s.needPct && !(s.media && s.media.length)) { removed++; continue; }
      missing++;
      next.push(s.bk.missing ? s : { ...s, bk: { ...s.bk, missing: true } });
      continue;
    }
    next.push(s);
  }
  for (const sl of slots) {
    const k = slotKeyOf(sl);
    if (seen.has(k)) continue;
    seen.add(k);
    const bk = fileBk(sl, null, file);
    const ad = adCostMan(bk, sl.kind, agency);
    const pcts = {}; for (const t of DB_TYPES) pcts[t] = t === '영어' ? 100 : 0;
    next.push({ id: now + added, type: typeOf(sl.kind), day: new Date(sl.date + 'T00:00:00').getDay(), hour: sl.hour, schedDate: sl.date, pcts,
      totalPredicted: 0, breakdown: {}, dayType: '', adCost: ad == null ? 0 : ad, manualDB: 0, needPct: true, needCalc: true, bk });
    added++;
  }
  const sorted = added || removed ? sortSchedules(next, today) : next;
  return { next: sorted, added, updated, removed, missing, changed: !same(sorted, list) };
}

/** needCalc 스케줄을 옛 엔진 makeSchedule로 계산(id·bk·media·needPct는 그대로, needCalc는 지움) */
export function fillCalc(schedules, makeSchedule) {
  let n = 0;
  const list = (schedules || []).map(s => {
    if (!s || !s.needCalc) return s;
    n++;
    const d = makeSchedule({ type: s.type, schedDate: s.schedDate, hour: s.hour, pcts: s.pcts, manualDB: s.manualDB || 0, adCost: s.adCost || 0 });
    const o = { ...s, ...d, id: s.id };
    for (const k of ['bk', 'media', 'needPct']) if (k in s) o[k] = s[k];
    delete o.needCalc;
    return o;
  });
  return { list, n };
}

const toNum = v => { if (v === '' || v == null) return null; const x = Number(String(v).replace(/,/g, '')); return Number.isFinite(x) ? x : null; };

/**
 * 차주 예상 입력 칸 → bk. values: bkCls, bkList(정가 만원), bkPct, bkAmount(만원), bkHol, schedHour.
 * card = 그 달 정가표(종류별), isHol = 그날이 토·일·공휴일인가.
 */
export function bkFromForm(values, card, isHol) {
  const cls = values.bkCls || '정가', hour = parseInt(values.schedHour, 10), holiday = !!values.bkHol;
  const list = toNum(values.bkList), amt = toNum(values.bkAmount), pct = toNum(values.bkPct);
  return {
    cls,
    listPrice: list != null ? Math.round(list * 10000) : dayListPrice(card, hour, isHol || holiday),
    cellAmount: cls === '미판' && amt != null ? Math.round(amt * 10000) : null,
    discountPct: cls === '미판' && pct != null && pct > 0 && pct < 100 ? pct : null,
    manualMan: cls === '특수' && amt != null ? amt : null,
    holiday, note: '', check: false, why: '', source: 'manual',
    listExplicit: list != null, // 정가 칸에 직접 넣었는지([수정] 때 정가표 값이면 칸을 비워 옮긴 자리 정가를 다시 씀)
  };
}

const slotOrder = (a, b) => (a.date < b.date ? -1 : a.date > b.date ? 1 : (a.hour - b.hour) || (a.kind < b.kind ? -1 : a.kind > b.kind ? 1 : 0));

/** 목표 도구 슬롯(booking.js slotCost가 같은 값을 내는 모양). bk 없는 옛 스케줄은 광고비를 대행비로 되돌린 특수 슬롯, 광고비 0이면 뺌 */
export function slotsFromSchedules(schedules, { agency = RATES.agency } = {}) {
  const out = [];
  for (const s of schedules || []) {
    if (!s || !s.schedDate || s.hour == null) continue;
    const kind = kindOf(s.type), id = s.schedDate + '|' + s.hour + '|' + kind;
    const base = { id, date: s.schedDate, hour: s.hour, kind, freeBase: null, schedId: s.id, media: s.media || null };
    const bk = s.bk;
    if (!bk) {
      if (!(s.adCost > 0)) continue;
      const mc = Math.round(s.adCost * 10000 / agency[kind]);
      out.push({ ...base, class: '특수', listPrice: 0, cellAmount: null, discountPct: null, manualCost: mc, cost: mc, check: false, confirmed: false, source: 'manual', note: '광고비만 넣은 스케줄', fromAdCost: true });
      continue;
    }
    const manualCost = bk.cls === '특수' && bk.manualMan > 0 ? Math.round(bk.manualMan * 10000) : null;
    out.push({ ...base, class: bk.cls, listPrice: bk.listPrice || 0, cellAmount: bk.cellAmount ?? null,
      discountPct: bk.discountPct ?? null, manualCost, cost: baseCost(bk), check: !!bk.check, confirmed: !!bk.confirmed,
      source: bk.source === 'file' ? 'file' : 'manual', note: bk.note || '' });
  }
  return out.sort(slotOrder);
}

/**
 * 이 PC 옛 슬롯(wmTargetDB slots)을 더한다: 스케줄에 같은 슬롯이 없고 오늘 전 날짜이거나 수기 슬롯일 때(오늘 이후 옛 파일 슬롯은 부킹 파일 반영이 대신, QA T3 I-1).
 * bk 없는 옛 스케줄(광고비를 대행비로 되돌린 슬롯)은 같은 id 옛 슬롯이 있으면 옛 슬롯을 쓴다 — 구분·확인함·정확한 원금(QA T3 I-2). 소재·스케줄 id는 스케줄 것
 */
export function mergeLegacySlots(fromSched, legacy, today) {
  const byId = new Map((legacy || []).map(s => [s.id, s]));
  const ids = new Set((fromSched || []).map(s => s.id));
  const out = (fromSched || []).map(s => (s.fromAdCost && byId.has(s.id) ? { ...byId.get(s.id), schedId: s.schedId, media: s.media } : s));
  const old = (legacy || []).filter(s => !ids.has(s.id) && (s.date < today || s.source === 'manual'));
  return out.concat(old).sort(slotOrder);
}
