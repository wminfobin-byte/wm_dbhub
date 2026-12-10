// 이 파일이 하는 일: 차주 예상 스케줄 매체를 목표 도구 ① 슬롯 상품·비중(wmTargetDB allocs)에 잇는다(5단계 한 번 입력).
//   빈 슬롯만 채우고 사람이 넣은 값은 덮지 않는다(계획은 src/lib/schedule-link.mjs). 다시 채우기는 사람이 버튼을 눌렀을 때만.
//   목표 도구 화면이 이 페이지에 떠 있으면 그 화면 메모리(S.allocs)도 맞추고 다시 그린다(안 그러면 화면이 옛 값을 다시 씀).
// 읽고 쓰는 저장소 키: IndexedDB wmTargetDB/allocs(읽기·쓰기, 모양은 목표 도구 그대로 + from:'schedule')
// 부르는 감시 프로그램 파일: 없음
import { planLink, refillPlan, orphanSlots } from '../lib/schedule-link.mjs';
import { loadScriptOnce } from '../app/cdn.mjs';

/** 목표 도구 저장소(store.js, 같은 DB 이름·버전). 목표 도구 화면을 아직 안 열었으면 그 파일만 받아 쓴다 */
export async function targetStore() {
  if (!(globalThis.WMT && globalThis.WMT.store)) await loadScriptOnce('src/lib/store.js');
  return globalThis.WMT.store;
}

/** 목표 도구 화면이 떠 있으면 그 메모리와 다시 그리기. 목표 도구 S는 고전 스크립트 const라 전역 eval로만 닿는다 */
export function targetCtx() {
  if (!globalThis.UI_READY) return null;
  try { return { S: (0, eval)('S'), rerender: () => (0, eval)('rerender')() }; } catch { return null; }
}

const ctxOf = deps => (deps.targetCtx !== undefined ? deps.targetCtx : targetCtx());

function syncMemory(ctx, del, put) {
  if (!ctx || !ctx.S) return;
  const gone = new Set([...del, ...put.map(a => a.key)]);
  ctx.S.allocs = ctx.S.allocs.filter(a => !gone.has(a.key)).concat(put.map(a => ({ ...a })));
  try { if (ctx.rerender) ctx.rerender(); } catch (e) { console.error(e); }
}

const sig = list => (list || []).map(a => [a.key, a.slotId, String(a.product).toLowerCase(), a.share ?? null, a.inflowDb ?? null].join('\u0001')).sort().join('\u0002');

/**
 * 다른 창(옛 목표 도구 사이트·다른 허브 탭)이 같은 저장소의 ①을 바꿨으면 이 화면 메모리를 저장소대로 맞추고 다시 그린다(QA P5-9).
 * 목표 도구는 칸마다 바로 저장하므로 저장소가 맞는 값이다. 같으면 아무것도 안 함. 바뀌었으면 true
 */
export async function reloadAllocs(deps = {}) {
  const ctx = ctxOf(deps);
  if (!ctx || !ctx.S) return false;
  const store = deps.store || await targetStore();
  const fresh = await store.all('allocs');
  if (sig(fresh) === sig(ctx.S.allocs)) return false;
  ctx.S.allocs = fresh;
  try { if (ctx.rerender) ctx.rerender(); } catch (e) { console.error(e); }
  return true;
}

/** 매체 스케줄 → 빈 슬롯 채우기. 돌려줌 {added, differ, skipped} */
export async function linkSchedules(schedules, opt = {}, deps = {}) {
  const store = deps.store || await targetStore();
  const plan = planLink(schedules, await store.all('allocs'), opt);
  if (plan.add.length) {
    await store.putMany('allocs', plan.add);
    syncMemory(ctxOf(deps), [], plan.add);
  }
  return { added: plan.add.length, differ: plan.differ, skipped: plan.skipped };
}

/** 매체 스케줄이 없어진 슬롯에서 스케줄로 채운 줄만 지운다(사람이 넣은 줄은 남김). 돌려줌 {del} */
export async function clearSlot(slotId, deps = {}) {
  const store = deps.store || await targetStore();
  const hit = orphanSlots([], (await store.all('allocs')).filter(a => a.slotId === slotId));
  const keys = hit.length ? hit[0].keys : [];
  for (const k of keys) await store.del('allocs', k);
  if (keys.length) syncMemory(ctxOf(deps), keys, []);
  return { del: keys.length };
}

/** 그 슬롯을 스케줄대로 다시 채움(같은 상품 유입 DB는 남김). 돌려줌 {put, del} */
export async function refillSlot(schedule, deps = {}) {
  const store = deps.store || await targetStore();
  const plan = refillPlan(schedule, await store.all('allocs'));
  // 먼저 새 값을 쓰고(같은 key는 덮음) 스케줄에 없는 상품만 지운다 — 중간에 실패해도 사람이 넣은 값이 통째로 사라지지 않게
  if (plan.put.length) await store.putMany('allocs', plan.put);
  const keep = new Set(plan.put.map(a => a.key));
  for (const k of plan.del) if (!keep.has(k)) await store.del('allocs', k);
  syncMemory(ctxOf(deps), plan.del, plan.put);
  return { put: plan.put.length, del: plan.del.length };
}
