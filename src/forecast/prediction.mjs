// 이 파일이 하는 일: 「차주 예상」 메뉴 화면(옛 DB 유입 예상 대시보드 차주 예상 탭). 계산·버튼 동작은 옛 함수 그대로(forecast-prediction 세션),
//   여기서는 허브 톤 틀을 그리고, 옛 함수가 쓴 상자 HTML을 허브 클래스로 바꿔 넣고, 버튼은 위임 하나로 받아 세션에 넘긴 뒤
//   저장할 값이 있으면 쓰기 모듈(forecast-writer)로 저장한다.
// 읽고 쓰는 저장소 키: 읽기 — forecast-store(prediction 키) / 쓰기 — forecast-writer의 WRITABLE_KEYS(버튼을 눌렀을 때만)
// 부르는 감시 프로그램 파일: 없음
import { loadForecast, onHolidays, onForecastChange, oldAssetFetch, markForecastStale, refreshForecast } from '../store/forecast-store.mjs';
import { remoteFetch } from '../store/forecast-remote.mjs';
export { oldAssetFetch };
import { writeForecast, mergeBase } from '../store/forecast-writer.mjs';
import { startAutoSync } from '../store/forecast-sync.mjs';
import { linkSchedules } from '../store/target-allocs.mjs';
import { log } from '../app/session.mjs';
import { band, showSync, clickSync, clickAdopt, openNote, syncLabel, SAVE_FAIL } from './sync-ui.mjs';
export { openNote, syncLabel, SAVE_FAIL };
import { newSession, needsNewSession, beforeAct, actChain, PRED_ACTIONS } from '../lib/forecast-prediction.mjs';
import { DB_TYPES, formatDate } from '../lib/forecast-core.mjs';
import { parseMediaText, pctsFromMedia, mediaText, mediaLangNotes } from '../lib/media.mjs';
import { loadCharts, loadScriptOnce, replaceChart, chartColor, sweepCharts } from '../app/cdn.mjs';
import { TARGET_CDN } from '../target/loader.mjs';
import { DB_COLOR, MEDIA_COLOR, todayStr, esc, ensureCss, setRerender, allowHtml } from './common.mjs';
import { sanitizeOld, propClasses, PROP_CLASSES } from './sanitize.mjs';
import { bkFormHtml, bkState, keptBkState, attachBk, bkFieldsFor, readBkRates, agencyNow, readBkValues, applyBkForm, setBkFields, EMPTY_BK, markBookingRows, fileEditNote, markBkListTyped } from './booking-form.mjs';
import { fillCalc } from '../lib/booking-sync.mjs';

const ACTIONS = new Set(PRED_ACTIONS);
/** 옛 함수가 값을 읽는 틀 입력칸(id는 옛 것 그대로) */
export const FRAME_INPUTS = ['schedType', 'schedDate', 'schedHour', 'schedMedia', ...DB_TYPES.map(t => 'pct_' + t), 'manualDB', 'adCost',
  'secWeightUpper', 'secWeightLower', 'secBasisUpper', 'secBasisLower'];
/** 엑셀 라이브러리가 있어야 하는 버튼(누를 때 받는다) */
const NEEDS_XLSX = new Set(['ysLearnUpload', 'wkHoldUpload', 'downloadPredExcel', 'downloadYesangExcel']); // bkUpload는 부킹 반영(booking-feed)이 받는다
const DATE_EDIT_NOTE = '날짜가 바뀌어 화면을 새로 계산했습니다. 고치던 일정은 표에서 [수정]을 다시 눌러 주세요.';
export const EXTERNAL_NOTE = '다른 창이나 공용폴더에서 바뀐 내용을 반영했습니다. 고치던 스케줄은 다시 눌러 주세요.';

const HTML2CANVAS_URL = 'https://cdn.jsdelivr.net/npm/html2canvas@1.4.1/dist/html2canvas.min.js';

/** 옛 captureTotalPred와 같은 파일 이름 */
export const pngName = (d = new Date()) => '차주_종합_예상_' + formatDate(d) + '.png';

/** 진짜 링크로 내려받기 */
function download({ name, href }) {
  const a = document.createElement('a');
  a.href = href; a.download = name;
  document.body.appendChild(a); a.click(); a.remove();
}

const act = (fn, args = [], on = 'click', extra = '') => `data-act="${fn}" data-on="${on}" data-args='${JSON.stringify(args)}'${extra}`;
const HOURS_NOTE = '5PM 이후 타임보드/스페셜은 자동으로 다음날 분배에 포함';
const MEDIA_NOTE = '넣으면 아래 DB 종류 비중이 저절로 맞춰지고, 저장할 때 ① 슬롯 상품·비중 빈 칸도 채워집니다. 코드와 비중 사이는 띄어 써 주세요.';

/** 매체 칸 글 → 비중 칸을 어떻게 둘지. lock = 매체 값으로 잠금, warn = 글이 틀림 */
export function mediaFormState(text) {
  const r = parseMediaText(text);
  if (r.error) return { lock: false, warn: true, note: r.error, pcts: null };
  if (!r.media) return { lock: false, warn: false, note: MEDIA_NOTE, pcts: null };
  const pcts = pctsFromMedia(r.media);
  const odd = mediaLangNotes(r.media);
  return { lock: true, warn: false, pcts, note: 'DB 종류 비중: ' + DB_TYPES.filter(t => pcts[t]).map(t => t + ' ' + pcts[t] + '%').join(', ') + (odd ? '. ' + odd : '') };
}

/** 스케줄 저장 뒤 ① 슬롯에 이을 스케줄 id: 이번에 새로 만든 것 또는 고친 것 중 매체가 있는 것. pre = 누르기 전 {ids, editing} */
export function linkIdsAfterSave(name, puts, pre) {
  if (name !== 'addSchedule' || !puts || !Array.isArray(puts.schedules)) return [];
  const ids = pre.editing != null ? [pre.editing] : puts.schedules.filter(x => !pre.ids.has(x.id)).map(x => x.id);
  return ids.filter(id => puts.schedules.some(x => x.id === id && Array.isArray(x.media) && x.media.length));
}

const TYPE_LABEL = { timeboard: '타임보드', special: '스페셜' };
const schedText = x => (x ? String(x.schedDate || '').slice(5).replace('-', '/').replace(/^0/, '').replace('/0', '/') + ' ' + x.hour + '시 ' + (TYPE_LABEL[x.type] || x.type || '') : '').trim();

/** 같은 날짜·같은 시각에 같은 종류(타임보드끼리, 스페셜끼리) 스케줄이 이미 있으면 그것. 고치는 스케줄 자신은 뺀다. 시각 없음은 비교하지 않는다(사용자 12-10) */
export function dupSchedule(list, values, editingId) {
  const type = values.schedType, date = values.schedDate, hour = values.schedHour === '' || values.schedHour == null ? null : parseInt(values.schedHour, 10);
  if (!date || hour == null || Number.isNaN(hour)) return null;
  const orig = editingId != null ? (list || []).find(x => x.id === editingId) : null;
  if (orig && orig.type === type && orig.schedDate === date && orig.hour === hour) return null; // 자리 그대로 고침은 막지 않음(옛 중복 쌍도 고칠 수 있게)
  return (list || []).find(x => x.id !== editingId && x.type === type && x.schedDate === date && x.hour === hour) || null;
}
export const dupNote = x => schedText(x) + ' 스케줄이 이미 있습니다. 같은 날짜·같은 시각에는 타임보드 하나, 스페셜 하나만 넣을 수 있습니다. 바꾸려면 목록에서 그 스케줄을 [수정]해 주세요.';
/** 저장한 스케줄 변화 → 작업 기록 [[종류, 내용]] (설계 7장: 날짜·시각·종류만) */
export function scheduleLogs(name, puts, pre) {
  if (!puts || !Array.isArray(puts.schedules)) return [];
  const after = puts.schedules, before = pre.list || [];
  const added = after.filter(x => !pre.ids.has(x.id));
  const gone = before.filter(x => !after.some(y => y.id === x.id));
  if (name === 'addSchedule') {
    if (pre.editing != null) return [['스케줄 고침', schedText(after.find(x => x.id === pre.editing))]];
    return added.map(x => ['스케줄 추가', schedText(x)]);
  }
  if (name === 'removeSchedule') return gone.map(x => ['스케줄 지움', schedText(x)]);
  if (name === 'clearAllSchedules') return gone.length ? [['스케줄 지움', gone.length + '개 모두']] : [];
  if (name === 'bkRegister' || name === 'bkManual') return added.length ? [['스케줄 추가', '부킹에서 ' + added.length + '개']] : [];
  return [];
}

/** ① 슬롯 잇기 결과 → 띠 글('' = 알릴 것 없음) */
export function linkNote(r, err) {
  if (err) return '스케줄은 저장했습니다. ① 슬롯은 채우지 못했습니다: ' + err.message;
  if (!r) return '';
  const out = [];
  if (r.added) out.push('① 슬롯 상품·비중 ' + r.added + '칸을 스케줄대로 채웠습니다.');
  if (r.differ.length) out.push('① 슬롯에 이미 다른 상품·비중이 있어 그대로 두었습니다. ① RAW 단가에서 [스케줄대로 다시 채우기]를 눌러 주세요.');
  if (r.skipped.some(x => x.reason === '시각 없음')) out.push('시각이 없는 스케줄은 ① 슬롯에 잇지 않습니다.');
  if (r.skipped.some(x => x.reason === '같은 슬롯 스케줄이 둘')) out.push('같은 날짜·시각 스케줄이 둘이라 앞 것만 ① 슬롯에 이었습니다.');
  return out.join(' ');
}

/** 매체 칸 상태를 진짜 화면에 적용(비중 칸 6개 + 합계 + 안내 줄) */
function applyMediaForm(root) {
  const inp = root.querySelector('#schedMedia');
  if (!inp) return;
  const st = mediaFormState(inp.value);
  for (const t of DB_TYPES) {
    const el = root.querySelector('#pct_' + CSS.escape(t));
    if (!el) continue;
    if (st.lock) el.value = String(st.pcts[t]);
    el.disabled = st.lock;
  }
  if (st.lock) { const tot = root.querySelector('#pctTotal'); if (tot) { tot.textContent = '합계: 100%'; tot.classList.remove('fc-bad'); tot.classList.add('fc-ok'); } }
  const info = root.querySelector('[data-mediainfo]');
  if (info) { info.textContent = st.note; info.classList.toggle('fc-warnc', st.warn); }
}

/** 스케줄 표: media 있는 줄의 비중 칸에 매체 글(옛 표는 DB 종류 비중만 보임). 옛 표 HTML이 같으면 칸을 다시 안 쓰므로
 *  붙은 글이 지금 매체와 다르면 고치고, 매체가 없어졌으면 지운다(QA P5-7) */
export function markMediaRows(root, schedules) {
  const byId = new Map((schedules || []).filter(s => s && Array.isArray(s.media) && s.media.length).map(s => [s.id, s]));
  for (const b of root.querySelectorAll('#specialPredTable tbody [data-act="editSchedule"]')) {
    let id; try { id = JSON.parse(b.dataset.args || '[]')[0]; } catch { continue; }
    const td = b.closest('tr').querySelectorAll('td')[3];
    if (!td) continue;
    const s = byId.get(id), tag = td.querySelector('.fc-media-tag');
    if (!s) { if (tag) tag.remove(); continue; }
    const text = mediaText(s.media);
    if (tag) { if (tag.textContent !== text) tag.textContent = text; continue; }
    td.insertAdjacentHTML('beforeend', ' <span class="fc-media-tag" title="매체 코드·비중">' + esc(text) + '</span>');
  }
}

/** 매체 코드·비중, DB 종류별 비중 칸에서 엔터를 누르면 [추가]/[수정](같은 버튼)을 누른다(사용자 12-10). 한글 조합을 끝내는 엔터는 빼고 */
export const ENTER_FIELDS = '#schedMedia, [id^="pct_"]';
export function enterSubmits(e) {
  return !!e && e.key === 'Enter' && !e.isComposing && !e.repeat && !!e.target && typeof e.target.matches === 'function' && e.target.matches(ENTER_FIELDS);
}

/** 고치는 중인 스케줄의 매체 글(고치는 중이 아니면 null). 메뉴를 다녀온 뒤 매체 칸을 다시 채운다(QA P5-6) */
export function editingMedia(vars) {
  if (!vars || vars.editingScheduleId == null) return null;
  const s = (vars.schedules || []).find(x => x.id === vars.editingScheduleId);
  return s && s.media ? mediaText(s.media) : '';
}

/** 차주 예상 틀(정적 부분). 옛 388~511줄을 허브 톤으로. 상자 안은 옛 함수가 채운다. */
export function predFrame() {
  const pct = DB_TYPES.map(t => `<label class="fc-pct">${t} <input type="number" id="pct_${t}" value="${t === '영어' ? 100 : 0}" min="0" max="100" class="fc-in fc-in-xs" ${act('updatePctTotal', [], 'input')}></label>`).join('');
  return `<div class="fc fc-pred" data-fc="pred">
<div class="fc-actions">
  <button type="button" class="fc-btn ghost small" ${act('downloadPredExcel')}>엑셀 통합 다운로드</button>
  <button type="button" class="fc-btn ghost small" ${act('downloadYesangExcel')} title="주간예상 비교파일 양식(DB 예상안) 그대로, D등급 포함">주간 예상표 (양식)</button>
  <button type="button" class="fc-btn ghost small" data-png>종합 예상 PNG 캡쳐</button>
  <button type="button" class="fc-btn small" data-sync hidden>동기화</button> <button type="button" class="fc-btn small" data-adopt hidden>원격 받기</button> <button type="button" class="fc-btn small" data-fsallow hidden>공용폴더 허용</button>
</div>
<p class="fc-band" data-band hidden></p>
<section class="fc-card fc-pred-head"><p id="predWeekLabel" class="fc-muted"></p><div class="wd-toggle-row" id="workingDayToggles"></div></section>
<section class="fc-card" id="manualAdjustSection">
  <div class="fc-row"><h3>수동 조정 <span class="fc-chip warn">실제 감각 반영</span></h3><button type="button" class="fc-btn ghost small" ${act('resetManualAdjust')}>초기화</button></div>
  <p class="fc-subtxt">AI 추세 예측 대비 실제 유입 감각을 반영합니다. <b>퍼센트 → 주 총량 오프셋</b> 순으로 적용되며, 요일별 분포(월/화 많고 금 적은 패턴)는 유지됩니다.</p>
  <div id="manualAdjustRows"></div>
</section>
<div id="predictionTables" class="fc-boxes"></div>
<section class="fc-card" id="sched-section">
  <div class="fc-row"><h3 data-jump-hot>타임보드 / 스페셜 스케줄</h3><button type="button" id="toggleOldBtn" class="fc-btn ghost small" hidden ${act('toggleOldSchedules')}></button></div>
  <p class="fc-subtxt">${HOURS_NOTE}</p>
  <div class="fc-bkdrop" data-bkdrop>
    <label class="fc-file" title="네이버_부킹_현황_*.xlsx — 월별 부킹현황(타임보드)·스페셜DA(스페셜) 시트에서 오늘 이후 슬롯과 광고비를 읽어 스케줄에 맞춥니다">네이버 부킹 파일 반영 (클릭 또는 끌어놓기)<input type="file" accept=".xlsx" hidden ${act('bkUpload', ['$el'], 'change')}></label>
    <span class="fc-subtxt">부킹 파일은 저절로 반영됩니다. 다른 파일을 바로 반영할 때만 씁니다.</span>
  </div>
  <div id="bkPreview" hidden></div>
  <div class="fc-schedform" data-schedform>
    <div class="fc-sf-row"><span class="fc-sf-k">슬롯</span><div class="fc-sf-v fc-flexrow">
      <select id="schedType"><option value="timeboard">타임보드</option><option value="special">스페셜</option></select>
      <input type="date" id="schedDate" class="fc-in">
      <select id="schedHour"></select>
    </div></div>
    ${bkFormHtml()}
    <div class="fc-sf-row"><span class="fc-sf-k">매체</span><div class="fc-sf-v">
      <input type="text" id="schedMedia" class="fc-in fc-in-lg" placeholder="예: tw 70, japer 30" autocomplete="off" data-media>
      <p class="fc-subtxt" data-mediainfo>${MEDIA_NOTE}</p>
    </div></div>
    <div class="fc-sf-row"><span class="fc-sf-k">DB 비중</span><div class="fc-sf-v fc-flexrow">${pct}<span id="pctTotal" class="fc-b fc-ok">합계: 100%</span></div></div>
    <div class="fc-sf-row"><span class="fc-sf-k">예상 DB수</span><div class="fc-sf-v fc-flexrow">
      <input type="number" id="manualDB" value="" min="0" class="fc-in fc-in-md" placeholder="자동"> <span class="fc-muted">비우면 자동계산</span>
      <span class="fc-sf-btns"><button type="button" id="schedAddBtn" class="fc-btn" ${act('addSchedule')}>추가</button>
      <button type="button" id="schedCancelBtn" class="fc-btn ghost" hidden ${act('cancelEdit')}>취소</button></span>
    </div></div>
  </div>
  <div class="fc-tw table-wrap"><table id="specialPredTable"><thead><tr><th>유형</th><th>날짜</th><th>시간</th><th>비중</th><th class="num">예상 DB수</th><th class="num">광고비</th><th>분배일</th><th></th></tr></thead><tbody></tbody></table></div>
</section>
<details class="fc-card fc-fold" id="tierSection">
  <summary><h3>계열별 분배 설정</h3></summary>
  <p class="section-sub">계열별 비중 (%)</p>
  <div class="tier-grid" id="tierWeightInputs"></div>
  <p class="section-sub">1인 분배 학습 (등급별 계열 비중)</p>
  <div id="ysLearnBox"></div>
  <div class="group-config" id="groupConfigDisplay" hidden></div>
  <p class="section-sub">제2외국어 계열별 비중 (%)</p>
  <div class="fc-flexrow">
    <label class="fc-pct">상위 (0~2계열) <input type="number" id="secWeightUpper" value="46" min="0" max="100" class="fc-in fc-in-xs" ${act('syncSecWeights', ['upper'], 'change', ' data-then="saveTierConfig"')}></label>
    <label class="fc-pct">하위 (3~5계열) <input type="number" id="secWeightLower" value="54" min="0" max="100" class="fc-in fc-in-xs" ${act('syncSecWeights', ['lower'], 'change', ' data-then="saveTierConfig"')}></label>
    <span id="secWeightTotal" class="fc-b fc-ok">합계: 100%</span>
  </div>
  <div hidden><input type="number" id="secBasisUpper" value="20"><input type="number" id="secBasisLower" value="25"></div>
  <button type="button" class="fc-btn small" ${act('saveTierConfig', [], 'click', ' data-then="render"')}>설정 적용</button>
</details>
<section class="fc-card" id="tierPredSection" hidden><h3>계열별 예상 유입 수량</h3><div id="tierPredTables"></div></section>
<section class="fc-card" id="groupDistSection" hidden><h3>등급별 / 계열별 1인 분배 예상</h3><div id="groupDistTables"></div></section>
<section class="fc-card" id="totalPredSection">
  <h3>차주 종합 예상 <span id="adjustBadge" class="fc-chip warn" hidden></span></h3>
  <div class="fc-tw table-wrap"><table id="totalPredTable"><thead id="totalPredHead"></thead><tbody></tbody></table></div>
  <h3 class="fc-mt">차주 예상 유입 추이</h3>
  <div class="fc-cv"><canvas id="predChart"></canvas></div>
</section>
</div>`;
}

// ---------- 화면 ----------
// 엑셀·zip 라이브러리는 누를 때 받으므로 세션에는 "부를 때 전역을 보는" 대리자를 준다(ExcelJS·JSZip은 옛 함수가 loadScript로 받음)
const lazyGlobal = name => new Proxy({}, { get: (_, k) => (globalThis[name] || {})[k] });

let screen = null; // { view, root, data, lib, session, lastHtml, busy }
let hooked = false;
let selfWrite = false;

function makeSession(data) {
  const ses = newSession(data.state, data.holidays, todayStr(), {
    XLSX: lazyGlobal('XLSX'), ExcelJS: lazyGlobal('ExcelJS'), JSZip: lazyGlobal('JSZip'), loadScript: src => loadScriptOnce(src),
    fetch: remoteFetch(globalThis.fetch.bind(globalThis)), onDownload: download,
  });
  // 기준값은 세션과 함께: 이 세션이 계산에 쓴 저장소 값. 저장 직전 확인이 이것과 비교한다
  ses.base = data.base;
  return ses;
}

const dataColor = (label, color) => color(DB_COLOR[label] || MEDIA_COLOR[label] || 'media-etc');

/** 세션 render 결과를 화면에 넣는다. 바뀐 상자만 다시 쓰고, 입력 중인 칸은 건드리지 않는다. */
export function applyRender(root, r, state, lib, color = n => chartColor(n), typed = null) {
  for (const [key, html] of Object.entries(r.html)) {
    if (state.lastHtml.get(key) === html) continue;
    const el = key.includes(' ') || key.startsWith('#') ? root.querySelector(key) : root.querySelector('#' + CSS.escape(key));
    if (!el) continue;
    const out = sanitizeOld(html, { actions: ACTIONS });
    if (out.unknown.length) console.warn('차주 예상: 모르는 옛 모양', out.unknown);
    el.innerHTML = out.html;
    state.lastHtml.set(key, html);
  }
  const { apply, unknown } = propClasses(r.props);
  if (unknown.length) console.warn('차주 예상: 모르는 옛 색', unknown);
  for (const [id, a] of Object.entries(apply)) {
    const el = root.querySelector('#' + CSS.escape(id));
    if (!el) continue;
    if (a.text !== undefined) el.textContent = a.text;
    if (a.hidden !== undefined) el.hidden = a.hidden;
    if (a.cls !== undefined) { el.classList.remove(...PROP_CLASSES); if (a.cls) el.classList.add(...a.cls.split(' ')); }
    if (a.disabled !== undefined) el.disabled = a.disabled;
  }
  const active = root.ownerDocument && root.ownerDocument.activeElement;
  for (const [id, v] of Object.entries(r.values)) {
    const el = root.querySelector('#' + CSS.escape(id));
    if (!el || el === active || el.type === 'file' || !/^(INPUT|SELECT|TEXTAREA)$/.test(el.tagName)) continue;
    if (typed && keepTyped(el.type === 'checkbox' ? el.checked : el.value, typed[id])) continue;
    if (typeof v === 'boolean') { if (el.checked !== v) el.checked = v; } else if (el.value !== String(v)) el.value = String(v);
  }
  const ch = r.charts.find(c => c.id === 'predChart');
  const cv = root.querySelector('#predChart');
  if (ch && cv && lib && lib.Chart) {
    const datasets = ch.data.datasets.map(d => ({ ...d, backgroundColor: dataColor(d.label, color) }));
    replaceChart(lib.Chart, cv, { type: ch.type, data: { labels: ch.data.labels, datasets }, options: ch.options });
  }
}

/** 진짜 입력칸 값 전부(옛 함수는 버튼과 상관없는 칸도 읽는다) */
function readInputs(root) {
  const v = {};
  root.querySelectorAll('input[id], select[id]').forEach(el => { if (el.type !== 'file') v[el.id] = el.type === 'checkbox' ? el.checked : el.value; });
  return v;
}
function argsOf(raw, el) {
  let args = [];
  try { args = JSON.parse(raw || '[]'); } catch { args = []; }
  return args.map(a => (a === '$value' ? el.value : a === '$checked' ? el.checked : a === '$el' ? el : a));
}

/** 저장소 메모리(저장 전 그대로)로 세션을 새로 만들어 다시 그림 */
function rebuild(s) {
  s.session = makeSession(s.data); s.lastHtml = new Map();
  s.lastRender = s.session.render();
  applyRender(s.root, s.lastRender, s, s.lib);
  afterRender(s, { clear: true });
}

/** 그린 뒤: 매체 칸([수정]이면 그 스케줄 매체, 저장·취소 뒤면 비움)·비중 칸 잠금·표의 매체 글 */
/** 다시 그린 뒤 매체 칸에 넣을 값(null = 그대로). 저장하는 사이 사람이 넣은 매체는 지우지 않음(QA P7-13 I-1) */
export function mediaAfterRender(cur, { fill, clear, typed } = {}) {
  if (fill) return fill.media ? mediaText(fill.media) : '';
  if (clear) return typed && keepTyped(cur, typed.schedMedia) ? null : '';
  return null;
}
function afterRender(s, { fill, clear, typed } = {}) {
  const inp = s.root.querySelector('#schedMedia');
  const v = inp ? mediaAfterRender(inp.value, { fill, clear, typed }) : null;
  if (v !== null) inp.value = v;
  applyMediaForm(s.root);
  // 부킹 광고비 칸: [수정]이면 그 스케줄 값, 저장·취소 뒤면 비움(저장하는 사이 사람이 넣은 값은 둠)
  if (fill && fill.type) { setBkFields(s.root, bkFieldsFor(fill, agencyNow())); const fn = fileEditNote(fill); if (fn) band(s.root, fn); }
  else if (clear && !(typed && ['bkList', 'bkPct', 'bkAmount'].some(k => keepTyped((s.root.querySelector('#' + k) || {}).value, typed[k])))) setBkFields(s.root, EMPTY_BK);
  updateBk(s);
  const list = s.session ? s.session.vars().schedules : [];
  markMediaRows(s.root, list);
  markBookingRows(s.root, list);
}
const holOf = s => ds => !!(s.data && s.data.holidays && s.data.holidays.set && s.data.holidays.set.has(ds));
/** 칸이 바뀔 때마다 광고비 다시 계산 */
function bkValues(root) { return { ...readInputs(root), ...readBkValues(root) }; }
function editingSched(s) { const v = s.session && s.session.vars(); return v && v.editingScheduleId != null ? (v.schedules || []).find(x => x.id === v.editingScheduleId) || null : null; }
function updateBk(s) { return applyBkForm(s.root, bkValues(s.root), readBkRates(), holOf(s), agencyNow(), editingSched(s)); }

/** t = data-act 요소, args = 정해 준 인자(끌어다 놓은 파일처럼 요소에서 못 읽는 것) */
/** 계산 중(앞 동작이 아직 도는 중)에 누른 [추가]/[수정]은 버리지 않고 끝난 뒤 한 번 누른다. 다른 동작은 예전처럼 건너뜀 */
export function queueWhileBusy(s, t, editing = null) {
  if (!s.busy || !t || !t.dataset || t.dataset.act !== 'addSchedule') return false;
  s.queued = { t, editing };
  return true;
}
/** 줄 선 클릭을 지금 눌러도 되나: 줄 설 때 고치던 스케줄이 그대로여야(그사이 지워져 수정이 풀렸으면 새로 추가하지 않음, QA P7-13 M-1) */
export function queuedStillValid(q, nowEditing) {
  return !!q && (q.editing ?? null) === (nowEditing ?? null);
}
/** 다시 그릴 때 이 칸을 그대로 둘까: 누를 때 값(snap)과 지금 값이 다르면 계산하는 사이 사람이 고친 것 */
export function keepTyped(now, snap) {
  return snap !== undefined && String(now) !== String(snap);
}

/** 부킹 파일 상자: 엔진 미리보기 대신 부킹 반영(booking-feed)으로 스케줄에 바로 맞춘다 */
async function uploadBooking(s, a, input) {
  const file = a[0] && a[0].files && a[0].files[0];
  if (!file) return;
  try {
    const feed = await window.HUB_BOOKING_READY;
    if (!feed) { band(s.root, '부킹 반영을 불러오지 못했습니다. 새로고침해 주세요.'); return; }
    const r = await feed.applyBuffer(await file.arrayBuffer(), file.name, file.lastModified);
    band(screen ? screen.root : s.root, r.note); // 반영하면 화면을 새로 그리므로 지금 화면에
  } finally { if (input && input.type === 'file') input.value = ''; }
}

/** 부킹 파일로 새로 생긴 스케줄(needCalc)의 예상 DB를 이 PC 엔진으로 계산해 저장.
 *  스케줄 고치기 길(updateSchedules)로: 공용폴더보다 뒤처진 PC는 먼저 받고, 받은 목록에 채울 것이 없으면 쓰지 않는다(QA T6 I-1).
 *  쓰면 저장소 알림으로 화면을 새로 그린다. 못 쓰면(권한·막힘) 1분 동안 다시 하지 않는다 */
let fillTried = 0;
async function fillNeedCalc(s) {
  const live = s.session && s.session.vars().schedules;
  if (!live || !live.some(x => x && x.needCalc) || Date.now() - fillTried < 60000) return;
  fillTried = Date.now();
  try {
    const { updateSchedules } = await import('../store/schedule-write.mjs');
    const ses = s.session;
    const r = await updateSchedules(list => { const f = fillCalc(list, p => ses.engine.makeSchedule(p)); return f.n ? f.list : null; });
    if (r.ok) fillTried = 0; else console.warn('예상 DB 채우기를 저장하지 못했습니다', r.note);
  } catch (e) { console.warn('예상 DB 채우기를 저장하지 못했습니다', e); }
}

async function runAct(t, args) {
  const s = screen;
  // 줄 설 때는 앞 동작이 시작할 때 고치던 스케줄(사람이 본 상태)을 기억한다 — 앞 동작이 지우기였으면 이미 풀려 있으므로(QA P7-13 M-1)
  if (!s || queueWhileBusy(s, t, s.busyEditing ?? null) || s.busy) return;
  s.busy = true;
  s.busyEditing = s.session ? s.session.vars().editingScheduleId : null;
  const lock = t.tagName === 'BUTTON' ? t : null;
  if (lock) lock.disabled = true;
  try {
    const name = t.dataset.act;
    if (NEEDS_XLSX.has(name) && !globalThis.XLSX) await loadScriptOnce(TARGET_CDN.find(u => u.includes('xlsx')));
    const plan = beforeAct(s.session, todayStr());
    if (plan === 'stop') { rebuild(s); band(s.root, DATE_EDIT_NOTE); return; }
    if (plan === 'new') { s.session = makeSession(s.data); s.lastHtml = new Map(); s.session.render(); }
    if (name === 'bkUpload') { await uploadBooking(s, args || argsOf(t.dataset.args, t), t); return; }
    const values = bkValues(s.root);
    const pv = s.session.vars();
    const pre = { ids: new Set((pv.schedules || []).map(x => x.id)), editing: pv.editingScheduleId, list: (pv.schedules || []).map(x => ({ id: x.id, schedDate: x.schedDate, hour: x.hour, type: x.type })) };
    const wasEditing = pre.editing != null;
    let st = null, prevBk = null, prevKey = null;
    if (name === 'addSchedule') {
      const d = dupSchedule(pv.schedules, values, pre.editing); if (d) { band(s.root, dupNote(d)); return; }
      // 광고비는 부킹 구분대로 계산한 값만(수기로 숫자를 넣는 칸 없음)
      const ed = pre.editing != null ? (pv.schedules || []).find(x => x.id === pre.editing) : null;
      st = keptBkState(values, ed, agencyNow()) || bkState(values, readBkRates(), holOf(s), agencyNow());
      if (st.adCost == null) { band(s.root, st.preview); return; }
      values.adCost = String(st.adCost);
      prevBk = ed && ed.bk ? ed.bk : null;
      prevKey = ed ? ed.type + '|' + ed.schedDate + '|' + ed.hour : null;
    }
    const r = await actChain(s.session, name, args || argsOf(t.dataset.args, t), values, (t.dataset.then || '').split(' ').filter(Boolean));
    const puts = r.puts;
    if (st && Array.isArray(puts.schedules)) {
      // 옛 함수는 스케줄을 새로 만든다 → 부킹 칸(bk)을 붙여 저장하고, 세션 안 스케줄에도 붙인다(다음 저장에서 빠지지 않게)
      const key = values.schedType + '|' + values.schedDate + '|' + parseInt(values.schedHour, 10);
      puts.schedules = attachBk(puts.schedules, key, st.bk, prevBk, prevKey);
      const saved = puts.schedules.find(x => x && x.type + '|' + x.schedDate + '|' + x.hour === key);
      for (const x of s.session.vars().schedules || []) if (saved && x.id === saved.id) { x.bk = structuredClone(saved.bk); delete x.needCalc; }
    }
    if (Object.keys(puts).length) {
      try {
        selfWrite = true;
        // base = 이 세션이 계산에 쓴 저장소 값. 그사이 다른 창이 썼으면 막힘. 저장소 메모리도 고침 → 아래 onForecastChange가 screen.data를 새 것으로
        const ses = s.session;
        await writeForecast(puts, { base: ses.base });
        ses.base = mergeBase(ses.base, puts); // 바깥 변경은 기준에 넣지 않음(저장 중 들어온 다시 읽기를 세션이 모르면 다음 저장이 막힘)
      } catch (err) {
        console.error(err);
        selfWrite = false;
        if (err.code === 'conflict') {
          // 그사이 다른 창이 씀 → 최신 내용을 다시 읽어 그림(구독자가 화면을 새로 그림), 안내
          markForecastStale();
          const changed = await refreshForecast().catch(() => false);
          if (!changed) rebuild(s);
          band(screen.root, err.message);
          return;
        }
        // 저장 전 상태로: 저장소 메모리(안 바뀜)로 세션을 새로 만들어 다시 그림
        rebuild(s);
        band(s.root, err.code === 'blocked' ? err.message : SAVE_FAIL);
        return;
      } finally { selfWrite = false; }
      for (const [action, summary] of scheduleLogs(name, puts, pre)) log('차주 예상', action, summary);
    }
    // 매체 스케줄을 저장했으면 ① 슬롯 빈 칸을 채운다(실패해도 스케줄 저장은 그대로)
    let note = '';
    const linkIds = linkIdsAfterSave(name, puts, pre);
    if (linkIds.length) {
      try { note = linkNote(await linkSchedules(puts.schedules, { ids: linkIds })); } catch (e) { console.error(e); note = linkNote(null, e); }
    }
    band(s.root, note);
    s.lastRender = r.render;
    applyRender(s.root, r.render, s, s.lib, undefined, values); // 계산하는 사이 고친 칸은 덮지 않음
    const v = s.session.vars();
    const usedArgs = args || argsOf(t.dataset.args, t);
    afterRender(s, {
      fill: name === 'editSchedule' ? (v.schedules || []).find(x => x.id === usedArgs[0]) || {} : null,
      clear: (name === 'addSchedule' && !!puts.schedules) || (wasEditing && v.editingScheduleId == null),
      typed: values,
    });
    showSync(s.root);
  } catch (err) {
    console.error(err);
    // 옛 함수가 중간에 멈추면 세션 복사본이 반쯤 바뀐 채 남는다 → 저장소 메모리로 새로 만들어 다시 그림([수정] 모양도 [추가]로)
    try { rebuild(s); } catch (e2) { console.error(e2); s.session = null; s.lastRender = null; }
    band(s.root, '처리하지 못했습니다: ' + err.message);
  } finally {
    s.busy = false;
    if (lock && lock.isConnected) lock.disabled = false;
    if (s.queued) { const q = s.queued; s.queued = null; if (q.t.isConnected && queuedStillValid(q, s.session ? s.session.vars().editingScheduleId : null)) runAct(q.t); }
  }
}

/** 종합 예상 PNG: 옛 captureTotalPred는 진짜 화면을 찍으므로 엔진으로 못 돌린다 → 허브의 종합 예상 상자를 같은 설정으로 찍는다 */
async function capturePng(btn) {
  const el = screen && screen.root.querySelector('#totalPredSection');
  if (!el) return;
  btn.disabled = true;
  try {
    if (!globalThis.html2canvas) await loadScriptOnce(HTML2CANVAS_URL);
    const bg = getComputedStyle(document.documentElement).getPropertyValue('--card').trim();
    const canvas = await globalThis.html2canvas(el, { scale: 2, backgroundColor: bg || null, useCORS: true });
    download({ name: pngName(), href: canvas.toDataURL('image/png') });
  } catch (err) { console.error(err); band(screen.root, '캡쳐하지 못했습니다: ' + err.message); }
  finally { btn.disabled = false; }
}

/** 메뉴에 다시 들어올 때 마지막 계산 결과를 다시 써도 되나(같은 데이터·같은 날). 옛 화면은 탭을 숨겼다 보이기만 한다. */
export function canReuse(prev, data, today) {
  // 저장소는 부를 때마다 새 결과 객체를 주지만 상태·공휴일은 바뀔 때만 새 객체
  return !!(prev && prev.data && prev.data.state === data.state && prev.data.holidays === data.holidays && prev.data.source === data.source
    && prev.holVer === (data.holidays && data.holidays.version) // 공용 공휴일이 오면 같은 객체를 고치고 version만 올린다
    && !prev.busy && prev.session && prev.lastRender && !needsNewSession(prev.session, today));
}

/** 탭에 돌아왔을 때: 날이 바뀌었으면 다시 그린다(null = 그대로). 고치던 중이었으면 안내 글과 함께 */
export function returnPlan(scr, today) {
  if (!scr || !scr.session || scr.busy) return null;
  const p = beforeAct(scr.session, today);
  return p === 'keep' ? null : { note: p === 'stop' ? DATE_EDIT_NOTE : '' };
}

function paint(view, data, lib, note, { reuse = false } = {}) {
  if (data.source === 'empty') {
    view.innerHTML = `<div class="fc fc-pred" data-fc="pred"><p class="fc-empty">${esc(data.note || '보여 줄 데이터가 없습니다.')}</p>${allowHtml(data.note)}</div>`;
    screen = { view, root: view.firstElementChild, data, lib, session: null, lastHtml: new Map(), busy: false };
    return;
  }
  if (lib && lib.Chart) { sweepCharts(lib.Chart); lib.Chart.defaults.font.family = chartColor('font') || lib.Chart.defaults.font.family; }
  view.innerHTML = predFrame();
  const root = view.querySelector('[data-fc="pred"]');
  const keep = reuse && canReuse(screen, data, todayStr());
  const session = keep ? screen.session : makeSession(data);
  const first = keep ? screen.lastRender : session.render();
  screen = { view, root, data, lib, session, lastHtml: new Map(), busy: false, lastRender: first, holVer: data.holidays && data.holidays.version };
  applyRender(root, first, screen, lib);
  // 고치던 스케줄로 돌아왔으면 매체 칸을 그 스케줄 매체로(세션 입력값의 빈 매체 칸이 media를 지우지 않게)
  const em = editingMedia(session.vars());
  const sv = session.vars(), ed = sv.editingScheduleId != null ? (sv.schedules || []).find(x => x.id === sv.editingScheduleId) : null;
  afterRender(screen, em === null ? {} : { fill: { ...(ed || {}), media: em ? parseMediaText(em).media : null } });
  if (!lib || !lib.Chart) root.querySelector('.fc-cv').innerHTML = '<p class="fc-muted">차트를 불러오지 못했습니다. 인터넷 연결을 확인한 뒤 새로고침해 주세요.</p>';
  band(root, openNote(data, note));
  showSync(root);
  // 파일 끌어다 놓기: 부킹 상자·예상 파일 학습 라벨(상자는 다시 그려지므로 root에서 받는다)
  const zoneOf = e => (e.target && e.target.closest ? e.target.closest(DROP_ZONES) : null);
  const hasFiles = e => e.dataTransfer && [...(e.dataTransfer.types || [])].includes('Files');
  root.addEventListener('dragover', e => { const z = zoneOf(e); if (!z || !hasFiles(e)) return; e.preventDefault(); e.dataTransfer.dropEffect = 'copy'; z.classList.add('over'); });
  root.addEventListener('dragleave', e => { const z = zoneOf(e); if (z && !z.contains(e.relatedTarget)) z.classList.remove('over'); });
  root.addEventListener('drop', e => {
    const z = zoneOf(e); if (!z) return;
    e.preventDefault(); z.classList.remove('over');
    const p = dropPlan(e.target, [...((e.dataTransfer && e.dataTransfer.files) || [])]);
    if (p) runAct(p.input, p.args);
  });
  for (const ev of ['click', 'input', 'change']) {
    root.addEventListener(ev, e => {
      if (ev === 'click') {
        const p = e.target.closest('[data-png]'); if (p) { capturePng(p); return; }
        const y = e.target.closest('[data-sync]'); if (y) { clickSync(y, () => screen); return; }
        const ad = e.target.closest('[data-adopt]'); if (ad) { clickAdopt(ad, () => screen); return; }
      }
      if (ev === 'input' && e.target.matches && e.target.matches('[data-media]')) { applyMediaForm(root); return; }
      if (ev === 'input' && e.target.id === 'bkList') markBkListTyped(e.target); // 사람이 고친 정가는 그대로, 지우면 다시 정가표 값
      if (e.target.matches && e.target.matches('[data-bkform] input, #schedType, #schedDate, #schedHour') && screen && screen.root === root) updateBk(screen);
      const t = e.target.closest('[data-act]');
      if (!t || !root.contains(t) || (t.dataset.on || 'click') !== ev) return;
      if (ev === 'click' && t.tagName === 'LABEL') return; // 파일 상자 label은 input의 change로
      runAct(t);
    });
  }
  fillNeedCalc(screen);
  root.addEventListener('keydown', e => {
    if (!enterSubmits(e)) return;
    e.preventDefault();
    const b = root.querySelector('#schedAddBtn');
    if (b && !b.disabled && !b.hidden) b.click();
  });
}

// 끌어놓을 수 있는 곳 → 옛 함수가 받는 모양. 부킹(bkUpload)은 {files}, 예상 파일 학습(ysLearnUpload)은 파일 배열(옛 화면 문서 위임과 같게)
const DROP_ZONES = '[data-bkdrop], [data-drop="ys"]';
export function dropPlan(target, files) {
  if (!target || !target.closest || !files || !files.length) return null;
  const bk = target.closest('[data-bkdrop]');
  if (bk) return { input: bk.querySelector('input[type="file"]'), args: [{ files }] };
  const ys = target.closest('[data-drop="ys"]');
  if (ys) return { input: ys.querySelector('input[type="file"]'), args: [files] };
  return null;
}

/** 차주 예상을 열 때 공용폴더 자동 불러오기 결과 → 띠 글('' = 알릴 것 없음). r = upload.mjs autoFsLoad 결과 */
export function fsAutoNote(r) {
  if (!r) return '';
  if (!r.ran) return r.perm === 'prompt' || r.perm === 'denied' ? '공용폴더 읽기 권한이 없어 새 DB 파일을 가져오지 못했습니다. 「예상 → 데이터 올리기」에서 [권한 허용]을 눌러 주세요.' : '';
  const res = r.res || {};
  if (res.dbFiles > 0) return `공용폴더에서 새 DB 파일 ${res.dbFiles}개를 가져와 다시 계산했습니다.`;
  if (res.err && res.err.length) return '공용폴더에서 읽지 못했습니다: ' + res.err.join(' / ');
  return '';
}

/** 메뉴에 마우스를 잠깐 올리면 셸이 부른다: 데이터·차트 라이브러리·CSS만 미리 받는다(계산은 클릭 뒤) */
export function prefetch() {
  return Promise.all([ensureCss(), loadForecast('prediction'), loadCharts().catch(() => null)]);
}

/** 셸이 부른다. m = measureNav 결과(숫자를 다 채운 뒤 done) */
export async function render(view, { m } = {}) {
  view.innerHTML = '<div class="fc fc-pred" data-fc="pred"><p class="fc-loading">계산 중입니다…</p></div>';
  const [, data, lib] = await Promise.all([ensureCss(), loadForecast('prediction'), loadCharts().catch(e => { console.warn(e); return null; })]);
  paint(view, data, lib, '', { reuse: true });
  // 새 DB수 파일을 공용폴더에서 가져온다(12-24). 쓰면 onForecastChange가 다시 그리고, 그 뒤 띠로 알린다
  (globalThis.requestIdleCallback || (f => setTimeout(f, 300)))(() => {
    import('./upload.mjs').then(u => u.autoFsLoad()).then(r => {
      const t = fsAutoNote(r);
      if (t && screen && screen.root && screen.root.isConnected) band(screen.root, t);
    }).catch(e => console.warn('공용폴더 자동 불러오기 실패:', e));
  });
  setRerender(() => paint(view, screen ? screen.data : data, lib));
  if (!hooked) {
    hooked = true;
    const live = () => screen && screen.root && screen.root.isConnected;
    onHolidays(() => { if (live()) paint(screen.view, screen.data, screen.lib); });
    // 창을 켜 둔 채 날이 바뀌고 돌아오면 어제 기준 화면이 남는다 → 다시 계산(옛 화면도 열 때마다 오늘 기준)
    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState !== 'visible' || !live()) return;
      const p = returnPlan(screen, todayStr());
      if (p) paint(screen.view, screen.data, screen.lib, p.note);
    });
    // 옛 화면처럼 5분마다 동기화(옛 탭이 열려 있으면 허브는 쉼). 차주 예상을 처음 연 뒤부터.
    startAutoSync({ onDone: () => { if (live()) showSync(screen.root); } });
    // 옛 화면(다른 탭)에서 바뀜 → 세션을 새로 만들어 다시 그림. 허브가 방금 쓴 것은 이미 화면에 있음
    onForecastChange(d => {
      if (selfWrite) { if (screen) screen.data = d; return; }
      if (!live()) return;
      const editing = screen.session && screen.session.vars().editingScheduleId != null;
      paint(screen.view, d, screen.lib, editing ? EXTERNAL_NOTE : '');
    });
  }
  if (m) m.done();
}
