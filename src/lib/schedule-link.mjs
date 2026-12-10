// 이 파일이 하는 일: 차주 예상 스케줄의 매체 코드·비중(media)을 목표 도구 ① 슬롯 상품·비중(wmTargetDB allocs)으로 잇는 계획(순수 계산).
//   설계 11-1 「한 번 입력 연결 방식」: 빈 슬롯만 채우고, 사람이 넣은 값은 덮지 않는다. 열쇠는 날짜 + 시각 + 타임보드/스페셜.
//   alloc 모양은 목표 도구 그대로({key, slotId, product, share 0~1, inflowDb})에 from:'schedule'만 더한다.
// 읽고 쓰는 저장소 키: 없음(계획만 돌려줌. 쓰기는 src/store/target-allocs.mjs)
// 부르는 감시 프로그램 파일: 없음

const KIND = { timeboard: 'tb', special: 'sp' };

/** 스케줄 → 목표 도구 slotId('YYYY-MM-DD|H|tb'). 시각이 없거나 모르는 유형이면 null */
export function slotIdOf(s) {
  if (!s || !s.schedDate || s.hour === null || s.hour === undefined || !KIND[s.type]) return null;
  const h = String(s.hour).trim();
  if (!/^\d{1,2}$/.test(h) || +h > 23) return null; // 0~23 정수만(손으로 고친 '9시'·8.5 등은 잇지 않음, QA P5-8)
  return s.schedDate + '|' + (+h) + '|' + KIND[s.type];
}

/** 스케줄 매체 → alloc 목록(목표 도구 모양 + from) */
export function allocsOf(s) {
  const id = slotIdOf(s);
  if (!id || !Array.isArray(s.media) || !s.media.length) return [];
  return s.media.map(x => {
    const product = String(x.code).toLowerCase();
    return { key: id + '|' + product, slotId: id, product, share: x.pct / 100, inflowDb: null, from: 'schedule' };
  });
}

const shareOf = a => (a.share === null || a.share === undefined || a.share === '' ? 1 : +a.share);
const pairs = list => list.map(a => ({ product: String(a.product).toLowerCase(), share: a.share }));
function same(want, have) {
  if (want.length !== have.length) return false;
  const m = new Map(have.map(a => [String(a.product).toLowerCase(), shareOf(a)]));
  return want.every(a => m.has(a.product) && Math.abs(m.get(a.product) - a.share) < 0.0001);
}

/**
 * schedules 중 media가 있는 것 → { add: 채울 alloc, differ: 사람 값과 다른 슬롯, skipped: [{id, reason}] }
 * opt.dates = 슬롯 날짜로 거름, opt.ids = 스케줄 id로 거름
 */
export function planLink(schedules, allocs, opt = {}) {
  const out = { add: [], differ: [], skipped: [] };
  const dates = opt.dates ? new Set(opt.dates) : null, ids = opt.ids ? new Set(opt.ids) : null;
  const bySlot = new Map();
  for (const a of allocs || []) { if (!bySlot.has(a.slotId)) bySlot.set(a.slotId, []); bySlot.get(a.slotId).push(a); }
  const seen = new Set();
  for (const s of schedules || []) {
    if (!s || !Array.isArray(s.media) || !s.media.length) continue;
    if (ids && !ids.has(s.id)) continue;
    const id = slotIdOf(s);
    if (!id) { out.skipped.push({ id: s.id, reason: '시각 없음' }); continue; }
    if (dates && !dates.has(s.schedDate)) continue;
    if (seen.has(id)) { out.skipped.push({ id: s.id, reason: '같은 슬롯 스케줄이 둘' }); continue; }
    seen.add(id);
    const want = allocsOf(s), have = bySlot.get(id) || [];
    if (!have.length) { out.add.push(...want); continue; }
    if (!same(pairs(want), have)) out.differ.push({ slotId: id, scheduleId: s.id, want: pairs(want), have: pairs(have) });
  }
  return out;
}

/**
 * 스케줄에서 채운 ① 값(from:'schedule')인데 그 슬롯에 매체가 든 스케줄이 이제 없는 슬롯 — 스케줄을 옮기거나 지웠거나,
 * 옛 화면 [수정]이 매체를 지운 경우. 그대로 두면 아무 스케줄도 말하지 않는 비중으로 단가가 매겨진다(최종 리뷰 I-1).
 * 돌려줌 [{slotId, keys: 스케줄에서 채운 줄만, inflow: 그 줄에 유입 DB가 있나}]. 사람이 넣은 줄은 넣지 않는다.
 */
export function orphanSlots(schedules, allocs, opt = {}) {
  const dates = opt.dates ? new Set(opt.dates) : null;
  const live = new Set();
  for (const s of schedules || []) if (s && Array.isArray(s.media) && s.media.length) { const id = slotIdOf(s); if (id) live.add(id); }
  const out = new Map();
  for (const a of allocs || []) {
    if (!a || a.from !== 'schedule' || live.has(a.slotId)) continue;
    if (dates && !dates.has(String(a.slotId).split('|')[0])) continue;
    if (!out.has(a.slotId)) out.set(a.slotId, { slotId: a.slotId, keys: [], inflow: false });
    const o = out.get(a.slotId);
    o.keys.push(a.key);
    if (a.inflowDb !== null && a.inflowDb !== undefined && a.inflowDb !== '') o.inflow = true;
  }
  return [...out.values()];
}

/** 그 슬롯 alloc을 스케줄대로 바꾸는 계획. 같은 상품의 유입 DB는 남긴다 */
export function refillPlan(s, allocs) {
  const id = slotIdOf(s);
  const have = (allocs || []).filter(a => a.slotId === id);
  const db = new Map(have.map(a => [String(a.product).toLowerCase(), a.inflowDb]));
  return {
    del: have.map(a => a.key),
    put: allocsOf(s).map(a => ({ ...a, inflowDb: db.has(a.product) && db.get(a.product) !== undefined ? db.get(a.product) : null })),
  };
}
