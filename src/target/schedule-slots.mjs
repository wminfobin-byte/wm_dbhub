// 이 파일이 하는 일: 목표 도구 슬롯(S.slots)을 차주 예상 스케줄에서 만든다(2026-12-10, 부킹 ↔ 스케줄 한 목록).
//   스케줄 = 부킹 슬롯 하나. 이 PC 옛 슬롯(wmTargetDB slots)은 지우지 않고, 오늘 전 날짜·옛 수기 슬롯·광고비만 넣은 스케줄의 원금으로만 쓴다(booking-sync.mjs mergeLegacySlots).
//   스케줄이 바뀔 때마다(이 창·다른 창·공용폴더 받기) 슬롯을 다시 만들고 목표 도구를 다시 그린다. 목표 도구 복사본 코드(ui-core.js)는 고치지 않고 감싼다.
//   설정 → 부킹 [확인]은 window.HUB_SLOTS.confirm: 스케줄 슬롯은 스케줄 bk.confirmed, 옛 슬롯은 이 PC 슬롯 저장소.
// 읽고 쓰는 저장소 키: 읽기 — db_forecast_idb schedules, wmTargetDB slots / 쓰기 — wmTargetDB slots(옛 슬롯 [확인]만), 스케줄은 booking-feed confirm으로
// 부르는 감시 프로그램 파일: 없음
import { slotsFromSchedules, mergeLegacySlots } from '../lib/booking-sync.mjs';
import { RATES } from '../lib/slot-cost.mjs';

/** ⑤ 대행비(agencyRateTb/Sp), 없으면 0.8 / 0.85 */
export function agencyOf(settings) {
  const s = settings || {};
  return { tb: Number(s.agencyRateTb) > 0 ? Number(s.agencyRateTb) : RATES.agency.tb, sp: Number(s.agencyRateSp) > 0 ? Number(s.agencyRateSp) : RATES.agency.sp };
}

/** 목표 도구 슬롯 = 스케줄 슬롯 + 이 PC 옛 슬롯(오늘 전·수기) */
export function slotsFor(schedules, legacy, today, settings) {
  return mergeLegacySlots(slotsFromSchedules(schedules, { agency: agencyOf(settings) }), legacy, today);
}

/** [확인]할 슬롯 id → { sched: 부킹 칸 있는 스케줄 슬롯, legacy: 옛 슬롯(이 PC 저장소) } */
export function splitConfirm(ids, slots, schedules) {
  const byId = new Map((slots || []).map(s => [s.id, s]));
  const withBk = new Set((schedules || []).filter(s => s && s.bk).map(s => s.id));
  const out = { sched: [], legacy: [] };
  for (const id of ids || []) {
    const s = byId.get(id);
    if (!s) continue;
    (s.schedId != null && withBk.has(s.schedId) ? out.sched : out.legacy).push(id);
  }
  return out;
}

/**
 * 목표 도구 슬롯에 쓸 스케줄을 어디서 가져오나(최종 검토 I-3). rts = 공용 파일 시각(undefined·null = 못 읽음)
 * 'local' 이 PC / 'adopt' 받아서 이 PC(뒤처졌고 안 올린 변경 없음 — 5분 자동과 같은 규칙) / 'remote' 공용 파일을 읽기만(맞춘 적 없는 PC)
 */
export function slotSource({ folder, lts, dirty, rts }) {
  if (!folder || !rts) return 'local';
  if (!lts) return 'remote';
  if (dirty) return 'local';
  return rts > lts ? 'adopt' : 'local';
}

export const NO_SLOTS_NOTE = '이 PC에 오늘 이후 스케줄이 없습니다. 부킹 슬롯이 ① 단가·오후 수량에서 빠집니다. 공용폴더를 연결하거나 차주 예상에서 [원격 받기]를 눌러 주세요.';
export const REMOTE_SLOTS_NOTE = '이 PC는 공용폴더와 맞춘 적이 없어서 공용폴더 스케줄을 읽어 슬롯을 만들었습니다(이 PC에는 저장하지 않음).';
/** ① 위 안내: 오늘 이후 스케줄이 없으면 경고, 공용 파일을 읽기만 했으면 그 사실 */
export function slotsNote(schedules, today, source) {
  if (!(schedules || []).some(s => s && s.schedDate >= today)) return NO_SLOTS_NOTE;
  return source === 'remote' ? REMOTE_SLOTS_NOTE : '';
}

/** 슬롯표 소재 칸 */
export const mediaCell = s => (s && Array.isArray(s.media) ? s.media.map(x => x.code + ' ' + x.pct).join(' / ') : '');

const sig = list => JSON.stringify(list || []);
const pad = n => String(n).padStart(2, '0');
const todayStr = () => { const d = new Date(); return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()); };

let started = null;
/** loader가 목표 도구가 뜬 뒤 부른다 */
export function attach() {
  if (!started) started = run().catch(e => { started = null; throw e; });
  return started;
}

async function run() {
  const [{ localSchedules: readLocal, onForecastChange, onHubWrite, remoteSyncTs, fetchRemotePayload }, { targetCtx }, { schedulesFromChange }, { remoteFetch, remoteMode }, { adoptRemote }] = await Promise.all([
    import('../store/forecast-store.mjs'), import('../store/target-allocs.mjs'), import('./schedule-band.mjs'), import('../store/forecast-remote.mjs'), import('../store/forecast-writer.mjs')]);
  // 부킹 파일을 직접 반영하지 못하는 PC도 오늘 슬롯이 나오게: 1분에 한 번 공용 파일 시각을 보고 받거나(뒤처짐) 읽기만(맞춘 적 없음) — 최종 검토 I-3
  let source = 'local', remoteList = null, remoteAt = '', checkedAt = 0;
  async function pickSource() {
    if (Date.now() - checkedAt < 60000) return;
    checkedAt = Date.now();
    try {
      const st = globalThis.localStorage, folder = remoteMode(st) === 'folder';
      const net = remoteFetch(globalThis.fetch.bind(globalThis));
      const rts = folder ? await remoteSyncTs(net) : undefined;
      let src = slotSource({ folder, lts: st.getItem('lastSyncTime') || '', dirty: st.getItem('localDirty') === '1', rts });
      if (src === 'adopt') { const a = await adoptRemote(); src = a === 'adopted' || a === 'same' ? 'local' : 'remote'; }
      if (src === 'remote' && remoteAt !== rts) {
        const p = await fetchRemotePayload(net);
        if (p && Array.isArray(p.schedules)) { remoteList = p.schedules; remoteAt = rts; } else src = 'local';
      }
      source = src === 'remote' && remoteList ? 'remote' : 'local';
    } catch (e) { console.error(e); source = 'local'; }
  }
  const localSchedules = async () => { await pickSource(); return source === 'remote' ? remoteList : readLocal(); };
  const M = () => (0, eval)('M');
  const settings = () => { try { return (0, eval)('cfg')(); } catch { return {}; } };
  let schedules = await localSchedules();
  let chain = Promise.resolve();
  // 바꾸기는 차례로(옛 슬롯 읽기가 겹쳐 앞 결과가 뒤 결과를 덮지 않게)
  const apply = () => (chain = chain.then(async () => {
    const c = targetCtx();
    if (!c) return;
    const legacy = await M().store.all('slots').catch(() => []);
    const next = slotsFor(schedules, legacy, todayStr(), settings());
    const note = slotsNote(schedules, todayStr(), source);
    if (sig(next) === sig(c.S.slots) && note === (window.HUB_SLOTS || {}).note) return;
    c.S.slots = next;
    if (window.HUB_SLOTS) window.HUB_SLOTS.note = note; // ① 위 띠(schedule-band)가 보여 줌
    c.rerender();
  }).catch(e => console.error(e)));

  onForecastChange(d => { const l = schedulesFromChange(d); if (l) { schedules = l; apply(); } });
  // 저장소를 다시 읽고 맞춤. 이 탭에서 스케줄을 쓰거나 받으면(부킹 파일 반영·[확인]·① 소재) 예상 캐시가 없어도 부른다(최종 검토 I-2)
  const reread = () => localSchedules().then(l => { schedules = l; return apply(); }).catch(e => console.error(e));
  onHubWrite(keys => { if (keys.includes('schedules')) reread(); });
  const again = () => { if (document.visibilityState !== 'hidden') reread(); };
  document.addEventListener('visibilitychange', again);
  window.addEventListener('focus', again);
  // 목표 도구가 저장소를 다시 읽으면(공용폴더 설정 받기 등) S.slots가 옛 슬롯으로 돌아간다 → 읽은 뒤 다시 맞춤
  const orig = globalThis.loadStored;
  if (typeof orig === 'function' && !orig.__hubSlots) {
    const w = async function () { const r = await orig.apply(this, arguments); await apply(); return r; };
    w.__hubSlots = true;
    globalThis.loadStored = w;
  }

  window.HUB_SLOTS = {
    note: '',
    async confirm(ids, on) {
      const c = targetCtx();
      const { sched, legacy } = splitConfirm(ids, c ? c.S.slots : [], schedules);
      if (sched.length) {
        const feed = await window.HUB_BOOKING_READY;
        if (!feed) throw new Error('부킹 반영을 불러오지 못했습니다. 새로고침해 주세요.');
        const r = await feed.confirm(sched, on);
        if (r && r.ok === false) throw new Error(r.note);
      }
      if (legacy.length) {
        const want = new Set(legacy);
        const changed = (await M().store.all('slots')).filter(s => want.has(s.id)).map(s => ({ ...s, confirmed: on }));
        if (changed.length) await M().store.putMany('slots', changed);
      }
      schedules = await localSchedules();
      await apply();
    },
    refresh: reread,
  };
  await apply();
}
