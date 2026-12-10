// 이 파일이 하는 일: 목표 도구 ① RAW 단가 「슬롯 상품·비중」 표 위에 차주 예상 스케줄과 맞춰 보는 띠를 붙인다(5단계 한 번 입력).
//   - 스케줄에 매체가 있는데 ① 슬롯이 비었으면 "N개가 비어 있습니다 [스케줄대로 채우기]"
//   - 사람이 넣은 값과 스케줄이 다르면 슬롯마다 "스케줄과 다름 … [스케줄대로 다시 채우기]"(설계 11-1)
//   목표 도구 복사본 코드는 고치지 않는다. 표를 그리는 renderAlloc을 감싸 그 뒤에 띠를 다시 그린다.
//   목표 도구 화면이 뜬 뒤(loader가 쉬는 틈에) 이 파일을 받는다 — 목표 도구 메뉴 여는 속도에 들어가지 않게.
//   다른 창(옛 목표 도구 사이트·다른 허브 탭)이 ①을 바꿨을 수 있어 이 창이 다시 보이거나 포커스를 받으면 ①을 저장소대로 다시 읽는다(QA P5-9).
//   ① 상품·비중을 고치면(합 100이 되면) 그 슬롯 스케줄의 소재·DB 종류 비중도 바꾼다(2026-12-10, target-allocs writeBackMedia).
// 읽고 쓰는 저장소 키: 읽기 — db_forecast_idb schedules(이 PC 것만, 원격은 받지 않음) / 쓰기 — wmTargetDB allocs(버튼을 눌렀을 때만, target-allocs), 스케줄(① 상품·비중을 고쳤을 때, schedule-write)
// 부르는 감시 프로그램 파일: 없음
import { planLink, orphanSlots } from '../lib/schedule-link.mjs';

const KIND_NAME = { tb: '타임보드', sp: '스페셜' };
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const prevDay = ymd => { const [y, m, d] = ymd.split('-').map(Number); return new Date(Date.UTC(y, m - 1, d - 1)).toISOString().slice(0, 10); };

/** '2026-12-14|8|tb' → '12/14 8시 타임보드' */
export function slotLabel(slotId) {
  const [date, hour, kind] = String(slotId).split('|');
  return (+date.slice(5, 7)) + '/' + (+date.slice(8, 10)) + ' ' + hour + '시 ' + (KIND_NAME[kind] || kind);
}
const pairText = list => list.map(a => a.product + ' ' + Math.round((a.share === null || a.share === undefined || a.share === '' ? 1 : +a.share) * 100)).join(' / ');

/** 분배일과 그 전날(전일 저녁 슬롯도 ① 표에 나옴) 슬롯만 본다 */
export function bandModel(schedules, allocs, distDate) {
  const dates = [prevDay(distDate), distDate];
  const p = planLink(schedules, allocs, { dates });
  const fill = [...new Set(p.add.map(a => a.slotId))];
  return { dates, fill, differ: p.differ, orphan: orphanSlots(schedules, allocs, { dates }) };
}

/** 예상 변경 알림에서 띠 스케줄 목록: 스케줄 키를 읽은 결과일 때만(근무현황 등 다른 메뉴 캐시로 비워지지 않게). 아니면 null */
export function schedulesFromChange(d) {
  if (!d || !d.state || !d.base || !Array.isArray(d.base.known) || !d.base.known.includes('schedules')) return null;
  return d.state.schedules || [];
}

export function bandHtml(m) {
  const orphan = (m && m.orphan) || [];
  if (!m || (!m.fill.length && !m.differ.length && !orphan.length)) return '';
  const out = [];
  if (m.fill.length) out.push('<div class="msg warn">스케줄에 매체가 있는 슬롯 ' + m.fill.length + '개가 비어 있습니다(' + esc(m.fill.map(slotLabel).join(', ')) +
    '). <button type="button" class="small" data-hub-fill>스케줄대로 채우기</button></div>');
  for (const d of m.differ) out.push('<div class="msg warn">' + esc(slotLabel(d.slotId) + ' 스케줄과 다름 — 스케줄 ' + pairText(d.want) + ', 지금 ' + pairText(d.have)) +
    ' <button type="button" class="small ghost" data-hub-refill="' + esc(d.scheduleId) + '">스케줄대로 다시 채우기</button></div>');
  for (const o of orphan) out.push('<div class="msg warn">' + esc(slotLabel(o.slotId) + ' ① 값은 스케줄에서 채웠는데 지금 그 슬롯에 매체가 든 스케줄이 없습니다(옮기거나 지웠거나 매체를 고침).') +
    ' <button type="button" class="small ghost" data-hub-clear="' + esc(o.slotId) + '">① 값 지우기</button></div>');
  return out.join('');
}

/** obj[name] 함수를 한 번만 감싼다(원래 함수 뒤에 after). 감쌌으면 true */
export function wrapOnce(obj, name, after) {
  const orig = obj[name];
  if (typeof orig !== 'function') return false;
  if (orig.__hubBand) return true;
  const w = function () { const r = orig.apply(this, arguments); try { after(); } catch (e) { console.error(e); } return r; };
  w.__hubBand = true;
  obj[name] = w;
  return true;
}

/** ① 표 칸(data-*) → 그 슬롯 id. 상품·비중을 바꾸는 칸만(유입 DB 칸은 소재와 상관없음) */
export function allocSlotOf(d) {
  const k = d && (d.ashare || d.adel || d.anew);
  if (!k) return null;
  return String(k).split('|').slice(0, 3).join('|');
}

/** 목표 도구 ① 칸 저장 함수(고전 스크립트 전역)를 감싸, 저장 뒤 그 슬롯 상품·비중을 스케줄 소재로 보낸다(2026-12-10) */
/** ① 소재를 스케줄에 못 썼을 때 ① 위 띠에 붙는 줄(최종 검토 I-5) */
export const mediaFailHtml = note => (note ? '<div class="msg bad">' + esc('스케줄 소재를 고치지 못했습니다. ' + note) + '</div>' : '');

/** onResult(안내 글) — 실패면 그 글, 성공이면 ''. 띠에 보여 준다 */
export function wrapAllocSave(name, links, onResult = () => {}) {
  const orig = globalThis[name];
  if (typeof orig !== 'function' || orig.__hubMedia) return;
  const w = async function (ev) {
    const r = await orig.apply(this, arguments);
    const sid = r && ev && ev.target ? allocSlotOf(ev.target.dataset) : null;
    if (sid) links.writeBackMedia(sid).then(x => onResult(x && x.ok === false ? (x.note || '') : ''))
      .catch(e => { console.error(e); onResult(String((e && e.message) || e)); });
    return r;
  };
  w.__hubMedia = true;
  globalThis[name] = w;
}

let schedules = null;
let busy = false;
let mediaFail = ''; // ① 소재를 스케줄에 못 쓴 이유(띠에 보여 줌)

/** loader가 목표 도구가 뜬 뒤 부른다. deps는 테스트용 */
export async function attach(deps = {}) {
  const [{ localSchedules, onForecastChange }, links] = await Promise.all([import('../store/forecast-store.mjs'), import('../store/target-allocs.mjs')]);
  const ctx = () => links.targetCtx();
  const refresh = () => {
    const table = document.getElementById('allocTable');
    const c = ctx();
    if (!table || !c || !schedules) return;
    let el = document.getElementById('hubSchedBand');
    if (!el) {
      el = document.createElement('div'); el.id = 'hubSchedBand';
      table.parentNode.insertBefore(el, table);
      el.addEventListener('click', onClick);
    }
    const slotNote = (window.HUB_SLOTS && window.HUB_SLOTS.note) || ''; // 오늘 이후 스케줄 없음 등(schedule-slots, 최종 검토 I-3)
    const html = (slotNote ? '<div class="msg warn">' + esc(slotNote) + '</div>' : '') + mediaFailHtml(mediaFail) + bandHtml(bandModel(schedules, c.S.allocs || [], c.S.distDate));
    if (el.innerHTML !== html) el.innerHTML = html;
  };
  async function onClick(ev) {
    const b = ev.target.closest('button');
    if (!b || busy) return;
    const c = ctx();
    if (!c) return;
    busy = true; b.disabled = true;
    try {
      if (b.hasAttribute('data-hub-fill')) await links.linkSchedules(schedules, { dates: bandModel(schedules, c.S.allocs, c.S.distDate).dates });
      else if (b.dataset.hubRefill) {
        const s = schedules.find(x => String(x.id) === b.dataset.hubRefill);
        if (s) await links.refillSlot(s);
      } else if (b.dataset.hubClear) {
        const o = bandModel(schedules, c.S.allocs || [], c.S.distDate).orphan.find(x => x.slotId === b.dataset.hubClear);
        if (o && (!o.inflow || confirm(slotLabel(o.slotId) + ' 줄에 넣은 유입 DB도 같이 지워집니다. 지우시겠습니까?'))) await links.clearSlot(o.slotId);
      }
    } catch (e) { console.error(e); alert('① 슬롯을 채우지 못했습니다: ' + e.message); }
    finally { busy = false; refresh(); }
  }
  wrapOnce(globalThis, 'renderAlloc', refresh);
  const onMedia = note => { mediaFail = note; refresh(); };
  wrapAllocSave('onAllocChange', links, onMedia);
  wrapAllocSave('onAllocClick', links, onMedia);
  onForecastChange(d => { const list = schedulesFromChange(d); if (list) { schedules = list; refresh(); } });
  // 창에 돌아오면 ①과 스케줄을 다시 읽는다(다른 창이 바꿨을 수 있음). ①이 그대로면 reloadAllocs는 다시 그리지 않으므로 띠만 맞춘다
  const again = () => {
    if (document.visibilityState === 'hidden') return;
    Promise.all([links.reloadAllocs(), localSchedules(deps)]).then(([, list]) => { schedules = list; refresh(); }).catch(e => console.error(e));
  };
  document.addEventListener('visibilitychange', again);
  window.addEventListener('focus', again);
  schedules = await localSchedules(deps);
  refresh();
}
