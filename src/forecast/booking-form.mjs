// 이 파일이 하는 일: 차주 예상 입력 칸의 부킹 광고비 부분(2026-12-10, 부킹 ↔ 스케줄 한 목록).
//   광고비 입력은 옛 목표 도구 수기 부킹 입력 그대로(구분·정가·미판 %·금액·휴일·계산 미리보기), 광고비 칸은 계산 결과(읽기 전용).
//   저장한 스케줄에 부킹 칸(bk)을 붙이고, [수정] 때 입력 칸을 채우고, 스케줄 표에 구분·확인 필요·부킹 파일에 없음을 표시한다.
// 읽고 쓰는 저장소 키: localStorage hubBookingRates(읽기, booking-feed.mjs가 부킹 파일에서 둠)
// 부르는 감시 프로그램 파일: 없음
import { RATES, adCostMan, baseCost, costPreview, cardFor, DEFAULT_CARDS, DEFAULT_CARD_YEAR } from '../lib/slot-cost.mjs';
import { bkFromForm, kindOf } from '../lib/booking-sync.mjs';
import { esc } from './common.mjs';

const CLASSES = ['정가', '미판', '무상', '특수'];
const TIPS = { 정가: '그날 정가 × 70%', 무상: '그날 정가 × 50%(토·일·공휴일이면 주말 정가)', 특수: '금액 칸에 원금(만원)을 넣습니다' };
const radio = c => `<label class="fc-pct" title="${TIPS[c] || ''}"><input type="radio" name="bkCls" value="${c}"${c === '정가' ? ' checked' : ''}> ${c === '특수' ? '특수(금액 직접)' : c}</label>`;

/** 입력 칸 틀(광고비 줄). 차주 예상 입력 칸 한 덩어리(prediction.mjs data-schedform)의 둘째 줄. 미판 %는 미판 옆, 금액 칸은 미판 칸 금액·특수 원금.
 *  정가 칸은 날짜·시간을 고르면 정가표 정가가 저절로 들어간다(data-auto="1"). 사람이 고치면 그 값으로 계산한다. */
export function bkFormHtml() {
  return `<div class="fc-sf-row" data-bkform><span class="fc-sf-k">광고비</span><div class="fc-sf-v">
    <div class="fc-flexrow">${radio('정가')}<label class="fc-pct"><input type="radio" name="bkCls" value="미판"> 미판 <input type="number" id="bkPct" min="1" max="99" class="fc-in fc-in-xs" placeholder="%"> %</label>${radio('무상')}${radio('특수')}<label class="fc-pct"><input type="checkbox" id="bkHol"> 휴일(주말 정가)</label></div>
    <div class="fc-flexrow">
      <label class="fc-pct">정가 <input type="text" id="bkList" class="fc-in fc-in-md" inputmode="decimal" autocomplete="off" data-auto="1"> 만원</label>
      <label class="fc-pct">금액 <input type="text" id="bkAmount" class="fc-in fc-in-md" inputmode="decimal" autocomplete="off" placeholder="미판 칸·특수 원금"> 만원</label>
      <label class="fc-pct fc-em">광고비 <input type="number" id="adCost" value="0" readonly tabindex="-1" class="fc-in fc-in-md"> 만원</label>
    </div>
    <p class="fc-subtxt" data-bkpreview></p>
  </div></div>`;
}

/** 이 PC에 둔 정가표 {tb: {ym: card}, sp: {ym: card}} */
export function readBkRates(storage = globalThis.localStorage) {
  try { const r = JSON.parse(storage.getItem('hubBookingRates') || 'null'); if (r && r.tb && r.sp) return r; } catch { /* 깨졌으면 빈 표 */ }
  return { tb: {}, sp: {} };
}

/** ⑤ 대행비: 목표 도구 화면이 떠 있으면 그 설정, 아니면 기본 */
export function agencyNow() {
  try { const c = (0, eval)('cfg')(); return { tb: c.agencyRateTb || RATES.agency.tb, sp: c.agencyRateSp || RATES.agency.sp }; } catch { return RATES.agency; }
}

const isWeekend = ds => { const d = new Date(ds + 'T00:00:00').getDay(); return d === 0 || d === 6; };
const manOf = won => (won ? String(Math.round(won / 1000) / 10) : '');

/**
 * 입력 칸 값 → { bk, kind, adCost(만원|null), preview, listMan(정가표 값, 만원), ym(쓴 정가표 달) }.
 * isHoliday(ds) = 공휴일, agency = 대행비
 */
export function bkState(values, rates, isHoliday, agency = RATES.agency) {
  const kind = kindOf(values.schedType);
  const date = values.schedDate || '', hourOk = values.schedHour !== '' && values.schedHour != null && !Number.isNaN(parseInt(values.schedHour, 10));
  if (!date || !hourOk) return { bk: null, kind, adCost: null, preview: '날짜와 시간을 고르면 정가표에서 정가를 불러옵니다.', listMan: null, ym: null };
  // 이 PC 정가표(부킹 파일)에 그 달·앞 달이 없으면 기본 정가표(slot-cost DEFAULT_CARDS)
  const found = cardFor((rates || {})[kind], date), dflt = !found.card;
  const card = found.card || DEFAULT_CARDS[kind], ym = found.ym;
  const isHol = isWeekend(date) || !!isHoliday(date);
  const bk = bkFromForm(values, card, isHol);
  const fromCard = bkFromForm({ ...values, bkList: '' }, card, isHol).listPrice;
  const adCost = adCostMan(bk, kind, agency);
  let preview = costPreview(bk, kind, agency);
  if (adCost != null && ym && ym !== date.slice(0, 7) && !values.bkList) preview += ' (' + (+ym.slice(5)) + '월 정가표)';
  if (adCost != null && dflt && !values.bkList) preview += ' (' + DEFAULT_CARD_YEAR + '년 기본 정가표' + (date.slice(0, 4) === DEFAULT_CARD_YEAR ? '' : ', 새 정가 확인 필요') + ')';
  return { bk, kind, adCost, preview, listMan: fromCard ? Math.round(fromCard / 1000) / 10 : null, ym };
}

const sameCost = (a, b) => !!a && !!b && a.cls === b.cls && baseCost(a) === baseCost(b);

/** 저장한 스케줄(열쇠 type|date|hour)에 bk를 붙인다. 같은 자리에서 앞 bk와 구분·원금이 같으면 앞 것(파일·확인함) 그대로, 다르거나 자리를 옮겼으면 수기 */
export function attachBk(list, key, formBk, prevBk, prevKey = key) {
  return (list || []).map(s => {
    if (!s || s.type + '|' + s.schedDate + '|' + s.hour !== key) return s;
    const bk = prevKey === key && sameCost(prevBk, formBk) ? { ...prevBk, auto: false } : { ...formBk, file: null, auto: false, confirmed: false, missing: false };
    const o = { ...s, bk };
    delete o.needCalc;
    return o;
  });
}

/** [수정] 때 입력 칸 값. bk 없는 옛 스케줄은 특수, 원금 = 광고비 ÷ 대행비 */
export function bkFieldsFor(s, agency = RATES.agency) {
  const bk = s && s.bk;
  if (!bk) return { bkCls: '특수', bkList: '', bkPct: '', bkAmount: s && s.adCost ? String(Math.round(s.adCost / agency[kindOf(s.type)] * 10) / 10) : '', bkHol: false };
  return {
    bkCls: CLASSES.includes(bk.cls) ? bk.cls : '정가',
    bkList: bk.listExplicit ? manOf(bk.listPrice) : '', // 정가표 값이면 비워 둠 → 시간·날짜를 옮기면 그 자리 정가
    bkPct: bk.cls === '미판' && bk.discountPct != null ? String(bk.discountPct) : '',
    bkAmount: bk.cls === '특수' ? (bk.manualMan != null ? String(bk.manualMan) : '') : bk.cls === '미판' ? manOf(bk.cellAmount) : '',
    bkHol: !!bk.holiday,
  };
}

/**
 * [수정]에서 자리(유형·날짜·시간)도 광고비 칸도 처음 채운 그대로면 앞 bk와 그 광고비를 그대로 쓴다(소재만 고침).
 * 정가표 그날 정가로 다시 계산하면 파일 금액(평일 공휴일 칸 등)·확인함이 바뀌고, 정가표가 없는 PC는 저장이 막힌다(QA 최종 수정 I-1·M-1)
 */
export function keptBkState(values, ed, agency = RATES.agency) {
  if (!ed || !ed.bk) return null;
  if (values.schedType + '|' + values.schedDate + '|' + parseInt(values.schedHour, 10) !== ed.type + '|' + ed.schedDate + '|' + ed.hour) return null;
  const f = bkFieldsFor(ed, agency);
  if (!['bkCls', 'bkList', 'bkPct', 'bkAmount'].every(k => String(values[k] ?? '') === String(f[k] ?? '')) || !!values.bkHol !== !!f.bkHol) return null;
  const kind = kindOf(ed.type), adCost = adCostMan(ed.bk, kind, agency);
  return adCost == null ? null : { bk: ed.bk, kind, adCost, preview: costPreview(ed.bk, kind, agency) };
}

/** 스케줄 표 줄 표시 */
export function bookingTags(s) {
  const bk = s && s.bk;
  if (!bk) return [];
  const out = [{ text: bk.cls + (bk.cls === '미판' && bk.discountPct != null ? ' ' + bk.discountPct + '%' : ''), warn: false }];
  if (bk.check && !bk.confirmed) out.push({ text: '확인 필요', warn: true });
  if (bk.missing) out.push({ text: '부킹 파일에 없음', warn: true });
  return out;
}

export const FILE_EDIT_NOTE = '부킹 파일에서 온 스케줄입니다. 소재(매체·비중)는 그대로 남지만, 구분·금액을 고치면 다음 부킹 파일이 올 때 파일 값으로 돌아갑니다.';
/** [수정]을 누른 스케줄이 부킹 파일에서 왔으면 안내 글 */
export const fileEditNote = s => (s && s.bk && s.bk.source === 'file' ? FILE_EDIT_NOTE : '');

// ---------- 화면(브라우저) ----------
/** 입력 칸 값 읽기(라디오 포함) */
export function readBkValues(root) {
  const g = id => root.querySelector('#' + id);
  const cls = root.querySelector('input[name="bkCls"]:checked');
  const li = g('bkList');
  return { bkCls: cls ? cls.value : '정가', bkList: li && !(li.dataset && li.dataset.auto === '1') ? li.value : '', bkPct: g('bkPct') ? g('bkPct').value : '', bkAmount: g('bkAmount') ? g('bkAmount').value : '', bkHol: !!(g('bkHol') && g('bkHol').checked) };
}

/** 칸이 바뀔 때마다: 광고비 칸·미리보기·정가 칸 안내 글 */
export function applyBkForm(root, values, rates, isHoliday, agency, ed) {
  const base = bkState(values, rates, isHoliday, agency), kept = keptBkState(values, ed, agency);
  const st = kept ? { ...base, ...kept } : base; // [수정]에서 안 건드렸으면 앞 광고비 그대로
  const ad = root.querySelector('#adCost'), pv = root.querySelector('[data-bkpreview]'), li = root.querySelector('#bkList');
  if (ad) ad.value = st.adCost == null ? '' : String(st.adCost);
  if (pv) { pv.textContent = st.preview; pv.classList.toggle('fc-warnc', st.adCost == null); }
  if (li) {
    if (!li.dataset || li.dataset.auto !== '0') { li.value = st.listMan ? String(st.listMan) : ''; if (li.dataset) li.dataset.auto = '1'; }
    li.placeholder = st.listMan ? '' : '정가표에 없음';
  }
  const cls = values.bkCls;
  const pct = root.querySelector('#bkPct'), amt = root.querySelector('#bkAmount');
  if (pct) pct.disabled = cls !== '미판';
  if (amt) amt.disabled = cls !== '미판' && cls !== '특수';
  return st;
}

/** 입력 칸에 값 넣기([수정]·[추가] 뒤 비우기) */
export function setBkFields(root, f) {
  const r = root.querySelector('input[name="bkCls"][value="' + f.bkCls + '"]');
  if (r) r.checked = true;
  for (const id of ['bkList', 'bkPct', 'bkAmount']) { const el = root.querySelector('#' + id); if (el) el.value = f[id]; }
  const li = root.querySelector('#bkList'); if (li && li.dataset) li.dataset.auto = f.bkList ? '0' : '1'; // 비었으면 정가표 값이 저절로
  const h = root.querySelector('#bkHol'); if (h) h.checked = !!f.bkHol;
}
/** 정가 칸을 사람이 고침: 값이 있으면 그 값으로 계산, 지우면 다시 정가표 값이 저절로 */
export function markBkListTyped(el) {
  if (el && el.dataset) el.dataset.auto = String(el.value || '').trim() === '' ? '1' : '0';
}
export const EMPTY_BK = { bkCls: '정가', bkList: '', bkPct: '', bkAmount: '', bkHol: false };

/** 스케줄 표 유형 칸에 구분·확인 필요·부킹 파일에 없음(옛 표 HTML이 같으면 칸을 다시 안 쓰므로 붙은 표시를 고친다) */
export function markBookingRows(root, schedules) {
  const byId = new Map((schedules || []).filter(Boolean).map(s => [s.id, s]));
  for (const b of root.querySelectorAll('#specialPredTable tbody [data-act="editSchedule"]')) {
    let id; try { id = JSON.parse(b.dataset.args || '[]')[0]; } catch { continue; }
    const td = b.closest('tr').querySelectorAll('td')[0];
    if (!td) continue;
    const html = bookingTags(byId.get(id)).map(t => '<span class="fc-chip' + (t.warn ? ' warn' : '') + '">' + esc(t.text) + '</span>').join(' ');
    let box = td.querySelector('.fc-bk-tags');
    if (!html) { if (box) box.remove(); continue; }
    if (!box) { td.insertAdjacentHTML('beforeend', ' <span class="fc-bk-tags"></span>'); box = td.querySelector('.fc-bk-tags'); }
    if (box.innerHTML !== html) box.innerHTML = html;
  }
}
