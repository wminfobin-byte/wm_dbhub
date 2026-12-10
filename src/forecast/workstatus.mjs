// 이 파일이 하는 일: 「근무현황」 메뉴 화면(옛 DB 유입 예상 대시보드 근무현황 탭). 계산·버튼 동작은 옛 함수 그대로(forecast-workstatus 세션),
//   여기서는 허브 톤 틀을 그리고, 옛 wsRender가 쓴 #wsRoot HTML을 허브 클래스로 바꿔 넣고(표는 셀 모델 → ws-model.mjs),
//   버튼은 위임 하나로 받아 세션에 넘긴 뒤 저장할 값이 있으면 쓰기 모듈(forecast-writer)로 저장한다.
//   옛 근무현황은 그리면서도 저장한다(이번 달 근태 보관·명단·인원 이력) → 처음 열 때 나온 저장도 같은 길로 쓴다.
// 읽고 쓰는 저장소 키: 읽기 — forecast-store(workstatus 키) / 쓰기 — forecast-writer의 WRITABLE_KEYS(근무현황 ws*·근태 attend*)
// 부르는 감시 프로그램 파일: 없음
import { loadForecast, onHolidays, onForecastChange, markForecastStale, refreshForecast } from '../store/forecast-store.mjs';
import { writeForecast, mergeBase } from '../store/forecast-writer.mjs';
import { startAutoSync } from '../store/forecast-sync.mjs';
import { newWsSession, WS_ACTIONS } from '../lib/forecast-workstatus.mjs';
import { beforeAct, needsNewSession } from '../lib/forecast-session.mjs'; // 예상 엔진 없이
import { loadScriptOnce, loadStyleXlsx } from '../app/cdn.mjs';
import { TARGET_CDN } from '../target/loader.mjs';
import { todayStr, esc, ensureCss, setRerender, allowHtml } from './common.mjs';
import { sanitizeOld } from './sanitize.mjs';
import { renderWsModel, applyWsLayout } from './ws-model.mjs';
import { band, showSync, clickSync, clickAdopt, liveRedraw, openNote, SAVE_FAIL } from './sync-ui.mjs';

/** 가짜 화면에서는 못 하는 옛 버튼 → 이 화면이 직접(옛 동작 그대로). 붙여넣기 칸 열기·닫기, 담당자 명부 열기, 보고 문구 복사 */
export const LOCAL_ACTS = new Set(['wsOpenPaste', 'wsClosePaste', 'wsOpenDir', 'wsCopyReport']);
const ACTIONS = new Set([...WS_ACTIONS, 'wsPreviewPaste', ...LOCAL_ACTS]);
/** 옛 함수가 찾는 틀 id(그린 HTML 밖) */
export const WS_FRAME_IDS = ['wsRoot', 'wsPasteText', 'wsPasteMode', 'wsPastePreview', 'wsPasteApply'];
/** 읽기용 SheetJS가 있어야 하는 버튼(누를 때 받는다). 엑셀 받기는 xlsx-js-style(loadStyleXlsx), 휴일 파일 준비는 JSZip만 써서 SheetJS를 받지 않는다 */
export const NEEDS_XLSX = new Set(['wsAttendanceUpload', 'wsHsDownloadWorkers']);
export const EXTERNAL_NOTE = '다른 창이나 공용폴더에서 바뀐 내용을 반영했습니다.';

const act = (fn, args = [], on = 'click', extra = '') => `data-act="${fn}" data-on="${on}" data-args='${JSON.stringify(args)}'${extra}`;

/** 근무현황 틀. #wsRoot 안은 옛 wsRender가 채운다. 붙여넣기는 옛 모달 대신 접는 칸(글은 옛 것 그대로) */
export function wsFrame() {
  return `<div class="fc fc-ws" data-fc="ws">
<div class="fc-actions"><button type="button" class="fc-btn small" data-sync hidden>동기화</button> <button type="button" class="fc-btn small" data-adopt hidden>원격 받기</button> <button type="button" class="fc-btn small" data-fsallow hidden>공용폴더 허용</button></div>
<p class="fc-band" data-band hidden></p>
<p class="fc-band" data-synchint hidden></p>
<div data-wsatt></div>
<section class="fc-card ws-paste" data-wspaste hidden>
  <div class="fc-row"><h3>휴일근무 명단 붙여넣기</h3><button type="button" class="fc-btn ghost small" ${act('wsClosePaste')}>닫기</button></div>
  <p class="fc-subtxt">메신저로 받은 명단을 그대로 붙여넣어 주세요. 날짜(<b>10월 31일</b> / <b>10/31</b>)·센터명(충청·수도권도 인식)·이름을 자동으로 찾고, <b>"매니저 : 김OO"</b>·<b>"김OO 매니저"</b>는 휴일 담당 칸에 넣습니다. 센터마다 양식이 달라도, 여러 센터 명단을 한 번에 붙여넣어도 됩니다.</p>
  <textarea id="wsPasteText" rows="9" class="ws-ta" placeholder="[10월 31일 (토) 당산센터 휴무근무 신청 명단]&#10;일본어팀 : 김선숙,김현진,임남희, 황인태,신선희,임소영,이경임&#10;*총  7명 입니다" ${act('wsPreviewPaste', [], 'input')}></textarea>
  <label class="ws-row ws-mt8">적용 방식
    <select id="wsPasteMode" class="ws-in" ${act('wsPreviewPaste', [], 'change')}>
      <option value="add" selected>출근 체크 (1.0)</option>
      <option value="replace">이 명단으로 교체 (해당 센터·날짜에서 명단에 없는 사람은 해제)</option>
      <option value="remove">출근 삭제</option>
    </select>
  </label>
  <div id="wsPastePreview" class="ws-mt8"></div>
  <div class="ws-row ws-mt8"><button type="button" class="fc-btn ghost small" ${act('wsClosePaste')}>취소</button><button type="button" class="fc-btn small" id="wsPasteApply" ${act('wsApplyPaste')}>적용</button></div>
</section>
<div id="wsRoot"></div>
</div>`;
}

/** 세션 render → #wsRoot에 넣을 HTML(옛 모양 → 허브 클래스, 표 자리 → 셀 모델 표). layouts = 표마다 크기(그린 뒤 applyWsLayout) */
export function buildWsHtml(r, disp) {
  const out = sanitizeOld(r.html.wsRoot || '', { actions: ACTIONS });
  const layouts = [], unknown = [...out.unknown];
  const html = out.html.replace(/<div data-wsmodel="(\d+)"><\/div>/g, (m, i) => {
    const model = r.models[+i];
    if (!model) { unknown.push('표 모델 없음 ' + i); return ''; }
    const t = renderWsModel(model, { disp });
    unknown.push(...t.unknown);
    layouts.push(t.layout);
    return t.html;
  });
  return { html, layouts, unknown };
}
/** 붙여넣기 미리보기 HTML */
export function buildPreview(html) {
  return sanitizeOld(html || '', { actions: ACTIONS });
}

/** 옛 wsRender의 근태 없음 화면(empty-state — 옛 [데이터 업로드]를 가리킴)인가 */
export function isEmptyWs(html) { return /class="empty-state"/.test(html || ''); }

/** 근태보고 파일 상자: 근태가 없으면 큰 끌어놓기 상자, 있으면 작은 [근태 파일 바꾸기]. 클릭·끌어놓기 둘 다(SheetJS는 놓을 때 받음) */
export function attBox(empty) {
  const inp = `<input type="file" accept=".xls,.xlsx" hidden ${act('wsAttendanceUpload', ['$el'], 'change')}>`;
  if (empty) return `<label class="ws-drop ws-att-big">근태보고 파일(WM_근태보고_그룹_YYYYMMDD.xls)을 여기에 놓아 주세요<span class="ws-att-sub">클릭해서 고를 수도 있습니다. 종합현황·근무일정·휴일 통계가 이 파일로 만들어집니다. 공용폴더의 WM_근태보고_그룹_YYYYMM.xls도 그대로 넣으면 됩니다(파일 수정일을 기준일로).</span>${inp}</label>`;
  return `<div class="ws-attbar"><label class="btn ws-drop" title="WM_근태보고_그룹_YYYYMMDD.xls — 클릭 또는 끌어놓기. 공용폴더의 _YYYYMM.xls도 그대로">근태 파일 바꾸기${inp}</label></div>`;
}

/** alert를 띠로 모으는 버튼(옛은 창으로 띄움) */
export const BAND_ALERT_ACTS = new Set(['wsAttendanceUpload']);
/** 옛 함수의 alert: collect(fn) 동안은 모아서 돌려주고, 그 밖에는 옛처럼 창(fallback) */
export function makeAlert(fallback = m => globalThis.alert(m)) {
  let sink = null;
  const alert = m => { if (sink) sink.push(String(m)); else fallback(m); };
  alert.collect = async fn => { sink = []; try { await fn(); return sink; } finally { sink = null; } };
  return alert;
}
const wsAlert = makeAlert();

/** data-args 글자 → 인자. $value·$checked = 요소 값, $el = 요소, $data:이름 = 요소의 data-이름 */
export function argsOf(raw, el) {
  let args = [];
  try { args = JSON.parse(raw || '[]'); } catch { args = []; }
  if (!Array.isArray(args)) return [];
  return args.map(a => (a === '$value' ? el.value : a === '$checked' ? el.checked : a === '$el' ? el
    : typeof a === 'string' && a.startsWith('$data:') ? el.dataset[a.slice(6)] : a));
}

/** 근무 통계 표에서 고른 범위 → 탭·줄바꿈 글자(옛 copy 리스너와 같음, 엑셀에 그대로 붙여넣기) */
export function hsCopyText(tb, s) {
  const r0 = Math.min(s.r0, s.r1), r1 = Math.max(s.r0, s.r1), c0 = Math.min(s.c0, s.c1), c1 = Math.max(s.c0, s.c1), out = [];
  for (let r = r0; r <= r1; r++) {
    const row = tb.rows[r], v = [];
    for (let c = c0; c <= c1; c++) v.push(row && row.cells[c] ? String(row.cells[c].textContent).trim() : '');
    out.push(v.join('\t'));
  }
  return out.join('\r\n');
}

/**
 * 세션을 만들고 처음 그린다. 그리면서 나온 저장(옛 wsArchiveCurrent·wsUpdateRoster·wsHistSync)은 기준값과 함께 한 번에 쓴다.
 * 저장이 막히거나 실패해도 화면은 그린 그대로 둔다(다음에 열 때 다시 시도) → { session, render, error }
 */
export async function openSession(data, { write = writeForecast, sessionOpt = {}, watch = onForecastChange } = {}) {
  const session = newWsSession(data.state, data.holidays, todayStr(), { ...sessionOpt, base: data.base });
  const render = session.render();
  let error = null, after = data;
  if (Object.keys(render.puts).length) {
    // 저장하면 저장소가 새 자료를 알린다 → 화면은 그 자료를 들고 있어야 다시 그릴 때 같은 저장을 낡은 기준으로 다시 하지 않음(QA P4-15)
    const off = watch(d => { after = d; });
    try {
      await write(render.puts, { base: session.base });
      session.base = mergeBase(session.base, render.puts);
    } catch (err) { error = err; } finally { off(); }
  }
  return { session, render, error, data: after };
}

/**
 * 버튼 저장이 안 됐을 때 세션을 다시 만들고 띠 글을 돌려준다. 충돌이면 다시 읽은 뒤 바뀌었든 아니든 최신 자료(s.data)로 —
 * 처리 중에는 저장소 구독자가 s.data만 바꾸고 다시 그리지 않으므로(QA P4-14). 막힘·실패는 저장 전 자료로.
 */
export async function recoverAfterSaveError(s, err, { refresh = refreshForecast, markStale = markForecastStale, rebuildFn = rebuild } = {}) {
  if (err.code === 'conflict') {
    markStale();
    await refresh().catch(() => false);
    await rebuildFn(s);
    return err.message;
  }
  await rebuildFn(s);
  return err.code === 'blocked' ? err.message : SAVE_FAIL;
}

/**
 * 처음 열 때 그리기 저장이 안 됐을 때: 'none' 없음 / 'quiet' 조용히(화면은 맞게 그렸고 다음에 열 때 다시 시도 —
 * 원격 자료면 "저장할 수 없음"은 openNote가 이미 알림) / 'refresh' 그사이 다른 창이 씀 → 다시 읽어 그림
 */
export function openErrorPlan(error) {
  if (!error) return 'none';
  return error.code === 'conflict' ? 'refresh' : 'quiet';
}

// ---------- 화면 ----------
const xlsxUrl = () => TARGET_CDN.find(u => u.includes('xlsx'));

let screen = null; // { view, root, data, session, lastRender, lastHtml, lastModels, busy, holVer }
let hooked = false;
let selfWrite = false;

function download({ name, href }) {
  const a = document.createElement('a');
  a.href = href; a.download = name;
  document.body.appendChild(a); a.click(); a.remove();
}
/** 세션 opt: 라이브러리는 버튼을 누를 때만 받는다. JSZip·XLSX는 세션 기본값(부를 때 전역을 봄) */
export function sessionOpt() {
  return { loadScript: src => loadScriptOnce(src), loadStyleXlsx: () => loadStyleXlsx(document, globalThis), onDownload: download, alert: wsAlert };
}

/** 옛 wsCopyReport: 보고 문구 칸 글을 복사하고 "복사했습니다"를 1.5초. clipboard가 안 되면 선택 + execCommand('copy') */
export function copyReport(root, nav = globalThis.navigator, doc = globalThis.document) {
  const el = root.querySelector('#wsReportText');
  if (!el) return Promise.resolve();
  const done = () => { const m = root.querySelector('#wsReportMsg'); if (m) { m.textContent = '복사했습니다'; setTimeout(() => { m.textContent = ''; }, 1500); } };
  const fb = () => { el.select(); try { doc.execCommand('copy'); } catch { /* 옛과 같이 무시 */ } done(); };
  if (nav && nav.clipboard && nav.clipboard.writeText) return nav.clipboard.writeText(el.value).then(done, fb);
  fb();
  return Promise.resolve();
}

/** 세션 render를 화면에 넣는다. #wsRoot는 바뀌었을 때만 다시 쓰고, 표 크기를 넣고, 스크롤(창·근무일정 표)을 지킨다 */
function applyRender(s, r) {
  const root = s.root;
  const box = root.querySelector('#wsRoot');
  const empty = isEmptyWs(r.html.wsRoot);
  if (s.lastEmpty !== empty) {
    const att = root.querySelector('[data-wsatt]');
    if (att) att.innerHTML = attBox(empty);
    if (box) box.hidden = empty;
    s.lastEmpty = empty;
  }
  if (box && (s.lastHtml !== r.html.wsRoot || s.lastModels !== r.models)) {
    const wrap = box.querySelector('#wsSchedWrap');
    const sx = wrap ? wrap.scrollLeft : 0, sy = wrap ? wrap.scrollTop : 0, y = globalThis.scrollY || 0;
    const w = buildWsHtml(r, s.session.engine.wsDisp);
    if (w.unknown.length) console.warn('근무현황: 모르는 옛 모양', w.unknown);
    box.innerHTML = w.html;
    box.querySelectorAll('table.ws-x').forEach((t, i) => { if (w.layouts[i]) applyWsLayout(t, w.layouts[i]); });
    const w2 = box.querySelector('#wsSchedWrap');
    if (w2) { w2.scrollLeft = sx; w2.scrollTop = sy; }
    if (globalThis.scrollTo) globalThis.scrollTo(0, y);
    s.lastHtml = r.html.wsRoot; s.lastModels = r.models;
  }
  const pv = root.querySelector('#wsPastePreview');
  if (pv && s.lastPreview !== r.html.wsPastePreview) {
    const out = buildPreview(r.html.wsPastePreview);
    if (out.unknown.length) console.warn('근무현황: 모르는 옛 모양', out.unknown);
    pv.innerHTML = out.html;
    s.lastPreview = r.html.wsPastePreview;
  }
  s.lastRender = r;
}

/** 진짜 입력칸 값 전부(옛 함수는 버튼과 상관없는 칸도 읽는다). 파일 칸은 빼고 */
function readInputs(root) {
  const v = {};
  root.querySelectorAll('input[id], select[id], textarea[id]').forEach(el => { if (el.type !== 'file') v[el.id] = el.type === 'checkbox' ? el.checked : el.value; });
  return v;
}

async function makeAndOpen(data) {
  const o = await openSession(data, { sessionOpt: sessionOpt() });
  return o;
}

/** 저장소 메모리(저장 전 그대로)로 세션을 새로 만들어 다시 그림 */
async function rebuild(s) {
  const o = await makeAndOpen(s.data);
  s.data = o.data;
  s.session = o.session; s.lastHtml = null; s.lastModels = null; s.lastPreview = null;
  applyRender(s, o.render);
}

function localAct(name, t) {
  const root = screen.root;
  if (name === 'wsOpenPaste') {
    const sec = root.querySelector('[data-wspaste]');
    root.querySelector('#wsPasteText').value = '';
    root.querySelector('#wsPastePreview').innerHTML = '';
    screen.lastPreview = null;
    sec.hidden = false;
    sec.scrollIntoView({ block: 'nearest' });
    setTimeout(() => root.querySelector('#wsPasteText').focus(), 50);
  } else if (name === 'wsClosePaste') {
    root.querySelector('[data-wspaste]').hidden = true;
  } else if (name === 'wsOpenDir') {
    const w = root.querySelector('#wsDirBox');
    if (w) w.classList.toggle('fc-hide');
  } else if (name === 'wsCopyReport') {
    copyReport(root);
  }
}

/** 처리 중에 누른 것. 근무일정 칸·날짜 칸은 줄에 두었다가 차례로(옛 리스너는 동기라 쌓인 클릭을 다 처리함, 인자는 지금 읽음 — 다시 그리면 칸 요소가 바뀜).
 *  미리보기(글 입력)는 마지막 글로 한 번. 다른 버튼은 옛 화면처럼 두 번 눌림을 막음(false) */
const QUEUE_ACTS = new Set(['wsCellToggle', 'wsToggleHoliday']);
export function holdWhileBusy(s, name, t, args) {
  if (QUEUE_ACTS.has(name)) { (s.queue = s.queue || []).push({ t, args: args || argsOf(t.dataset.args, t) }); return true; }
  if (name === 'wsPreviewPaste') { s.pendingPreview = t; return true; }
  return false;
}

/** 처리가 실패했을 때 줄에 둔 칸을 버림(앞 클릭이 빠졌는데 뒤 클릭만 적용되지 않게). 돌려줌 = 띠에 덧붙일 글 */
export function dropQueued(s) {
  const n = (s.queue || []).length;
  s.queue = [];
  return n ? ` 처리 중에 누른 ${n}칸도 적용하지 않았습니다.` : '';
}

/** 성공했을 때 띠에 쓸 글. null = 띠를 그대로 둠(줄에 둔 칸이 앞 동작의 오류 띠를 지우지 않게, QA P5-5) */
export function successBand(notes, { queued } = {}) {
  const msg = (notes || []).join(' ');
  return queued && !msg ? null : msg;
}

/** t = data-act 요소, args = 정해 준 인자(끌어다 놓은 파일처럼 요소에서 못 읽는 것), opt.queued = 처리 중에 눌러 줄에 뒀던 것 */
async function runAct(t, args, opt = {}) {
  const s = screen;
  if (!s || !s.session) return;
  const name = t.dataset.act;
  if (LOCAL_ACTS.has(name)) { localAct(name, t); return; }
  if (s.busy) { holdWhileBusy(s, name, t, args); return; }
  s.busy = true;
  const lock = t.tagName === 'BUTTON' ? t : null;
  if (lock) lock.disabled = true;
  try {
    if (NEEDS_XLSX.has(name) && !globalThis.XLSX) await loadScriptOnce(xlsxUrl());
    const plan = beforeAct(s.session, todayStr());
    if (plan !== 'keep') { await rebuild(s); band(s.root, ''); if (plan === 'stop') return; }
    const values = readInputs(s.root);
    const call = () => s.session.act(name, args || argsOf(t.dataset.args, t), values);
    let r, notes = [];
    if (BAND_ALERT_ACTS.has(name)) notes = await wsAlert.collect(async () => { r = await call(); });
    else r = await call();
    if (Object.keys(r.puts).length) {
      try {
        selfWrite = true;
        const ses = s.session;
        await writeForecast(r.puts, { base: ses.base });
        ses.base = mergeBase(ses.base, r.puts);
      } catch (err) {
        console.error(err);
        selfWrite = false;
        band(s.root, (await recoverAfterSaveError(s, err)) + dropQueued(s));
        return;
      } finally { selfWrite = false; }
      // 붙여넣기 [적용]이 저장까지 됐으면 칸을 닫는다(옛: 적용 뒤 모달 닫기. 명단 없음·교체 센터 없음 경고면 열린 채)
      if (name === 'wsApplyPaste') s.root.querySelector('[data-wspaste]').hidden = true;
    }
    const msg = successBand(notes, opt);
    if (msg !== null) band(s.root, msg);
    applyRender(s, r.render);
    showSync(s.root);
  } catch (err) {
    console.error(err);
    try { await rebuild(s); } catch (e2) { console.error(e2); s.session = null; }
    band(s.root, '처리하지 못했습니다: ' + err.message + dropQueued(s));
  } finally {
    s.busy = false;
    if (lock && lock.isConnected) lock.disabled = false;
    if (t.type === 'file') t.value = ''; // 같은 파일을 다시 골라도 change가 나게
    const q = s.queue && s.queue.shift();
    if (q) { if (screen === s) runAct(q.t, q.args, { queued: true }); }
    else {
      const pv = s.pendingPreview;
      s.pendingPreview = null;
      if (pv && screen === s && pv.isConnected) runAct(pv);
    }
  }
}

/** 저장소가 바뀌었다는 알림. 이 화면이 쓴 것이면 자료만 바꿈(세션 기준값이 이미 맞음).
 *  다른 창이 바꿨는데 안 보이거나 처리 중이면 자료를 넣고 낡았다고 표시(다음에 열 때 canReuse가 새로 만들게). true = 지금 다시 그림 */
export function noteExternalChange(s, d, { self, live }) {
  if (!s) return false;
  s.data = d;
  if (self) return false;
  if (!live || s.busy) { s.stale = true; return false; }
  return true;
}

/** 메뉴에 다시 들어올 때 마지막 결과를 다시 써도 되나(같은 데이터·같은 날·공휴일 그대로·처리 중 아님) */
export function canReuse(prev, data, today) {
  return !!(prev && prev.data && prev.data.state === data.state && prev.data.holidays === data.holidays && prev.data.source === data.source
    && prev.holVer === (data.holidays && data.holidays.version)
    && !prev.busy && !prev.stale && prev.session && prev.lastRender && !needsNewSession(prev.session, today));
}

/** 근무 통계 표(table.ws-hs) 드래그·Shift+클릭 범위 고르기 → Ctrl+C로 탭 구분 복사(옛 근무현황과 같음) */
function wireHsSelect(root) {
  let sel = null, drag = false;
  const cellOf = e => { const c = e.target.closest && e.target.closest('table.ws-hs td, table.ws-hs th'); return c && root.contains(c) ? { tb: c.closest('table'), r: c.parentNode.rowIndex, c: c.cellIndex } : null; };
  const paintSel = () => {
    root.querySelectorAll('table.ws-hs .ws-sel').forEach(x => x.classList.remove('ws-sel'));
    if (!sel || !sel.tb.isConnected) return;
    const r0 = Math.min(sel.r0, sel.r1), r1 = Math.max(sel.r0, sel.r1), c0 = Math.min(sel.c0, sel.c1), c1 = Math.max(sel.c0, sel.c1);
    for (let r = r0; r <= r1; r++) { const row = sel.tb.rows[r]; for (let c = c0; c <= c1; c++) if (row && row.cells[c]) row.cells[c].classList.add('ws-sel'); }
  };
  root.addEventListener('mousedown', e => {
    const p = cellOf(e);
    if (!p) { if (sel) { sel = null; paintSel(); } return; }
    if (e.button !== 0) return;
    if (e.shiftKey && sel && sel.tb === p.tb) { sel.r1 = p.r; sel.c1 = p.c; } else sel = { tb: p.tb, r0: p.r, c0: p.c, r1: p.r, c1: p.c };
    drag = true; paintSel(); e.preventDefault();
  });
  root.addEventListener('mouseover', e => {
    if (!drag || !sel) return;
    const p = cellOf(e);
    if (p && p.tb === sel.tb && (p.r !== sel.r1 || p.c !== sel.c1)) { sel.r1 = p.r; sel.c1 = p.c; paintSel(); }
  });
  const up = () => { drag = false; };
  const copy = e => {
    if (!root.isConnected) { cleanup(); return; }
    if (!sel || !sel.tb.isConnected) return;
    const a = document.activeElement;
    if (a && (a.tagName === 'INPUT' || a.tagName === 'TEXTAREA')) return;
    e.clipboardData.setData('text/plain', hsCopyText(sel.tb, sel));
    e.preventDefault();
    const cells = sel.tb.querySelectorAll('.ws-sel');
    cells.forEach(x => x.classList.add('ws-copied'));
    setTimeout(() => cells.forEach(x => x.classList.remove('ws-copied')), 500);
  };
  const key = e => { if (!root.isConnected) { cleanup(); return; } if (e.key === 'Escape' && sel) { sel = null; paintSel(); } };
  function cleanup() { document.removeEventListener('mouseup', up); document.removeEventListener('copy', copy); document.removeEventListener('keydown', key); }
  document.addEventListener('mouseup', up);
  document.addEventListener('copy', copy);
  document.addEventListener('keydown', key);
  return cleanup;
}

/** 휴일 파일 준비(.hw-drop)에 파일 끌어놓기 → 옛 hwPrepUpload(파일 배열) */
function wireDrop(root) {
  const zone = e => (e.target.closest ? e.target.closest('.ws-drop') : null);
  const hasFiles = e => e.dataTransfer && [...(e.dataTransfer.types || [])].includes('Files');
  root.addEventListener('dragover', e => { const z = zone(e); if (!z || !hasFiles(e)) return; e.preventDefault(); e.dataTransfer.dropEffect = 'copy'; z.classList.add('over'); });
  root.addEventListener('dragleave', e => { const z = zone(e); if (z && !z.contains(e.relatedTarget)) z.classList.remove('over'); });
  root.addEventListener('drop', e => {
    const z = zone(e);
    if (!z || !hasFiles(e)) return;
    e.preventDefault(); z.classList.remove('over');
    const inp = z.querySelector('input[type="file"]');
    if (inp) runAct(inp, [[...(e.dataTransfer.files || [])]]);
  });
}

async function paint(view, data, note, { reuse = false } = {}) {
  if (screen && screen.cleanup) screen.cleanup();
  if (data.source === 'empty') {
    view.innerHTML = `<div class="fc fc-ws" data-fc="ws"><p class="fc-empty">${esc(data.note || '보여 줄 데이터가 없습니다.')}</p>${allowHtml(data.note)}</div>`;
    screen = { view, root: view.firstElementChild, data, session: null, busy: false };
    return;
  }
  view.innerHTML = wsFrame();
  const root = view.querySelector('[data-fc="ws"]');
  const keep = reuse && canReuse(screen, data, todayStr());
  let session, first, error = null;
  if (keep) { session = screen.session; first = screen.lastRender; }
  else ({ session, render: first, error, data } = await makeAndOpen(data));
  screen = { view, root, data, session, lastRender: null, lastHtml: null, lastModels: null, lastPreview: null, busy: false, holVer: data.holidays && data.holidays.version };
  applyRender(screen, first);
  band(root, openNote(data, note));
  const plan = openErrorPlan(error);
  if (plan === 'quiet') console.warn('근무현황: 그리면서 나온 저장을 못 함(다음에 열 때 다시)', error);
  if (plan === 'refresh') { markForecastStale(); refreshForecast().catch(e => console.warn(e)); } // 바뀌었으면 onForecastChange가 다시 그림
  showSync(root);
  for (const ev of ['click', 'input', 'change']) {
    root.addEventListener(ev, e => {
      if (ev === 'click') {
        const y = e.target.closest('[data-sync]'); if (y) { clickSync(y, () => screen); return; }
        const ad = e.target.closest('[data-adopt]'); if (ad) { clickAdopt(ad, () => screen, { redraw: liveRedraw(() => screen && screen.root === root && root.isConnected, () => loadForecast('workstatus'), d => paint(view, d)) }); return; }
      }
      const t = e.target.closest('[data-act]');
      if (!t || !root.contains(t) || (t.dataset.on || 'click') !== ev) return;
      if (ev === 'click' && t.tagName === 'LABEL') return; // 파일 상자 label은 input의 change로
      runAct(t);
    });
  }
  // 버튼처럼 바꾼 옛 링크([수동 변경 n건 ▼])는 Enter로도
  root.addEventListener('keydown', e => { if (e.key === 'Enter' && e.target.matches && e.target.matches('[role="button"][data-act]')) { e.preventDefault(); runAct(e.target); } });
  wireDrop(root);
  screen.cleanup = wireHsSelect(root);
}

/** 메뉴에 마우스를 잠깐 올리면 셸이 부른다: 데이터·CSS만 미리 받는다(계산은 클릭 뒤). 엑셀 라이브러리는 누를 때 */
export function prefetch() {
  return Promise.all([ensureCss(), loadForecast('workstatus')]);
}

/** 셸이 부른다. m = measureNav 결과(숫자를 다 채운 뒤 done) */
export async function render(view, { m } = {}) {
  view.innerHTML = '<div class="fc fc-ws" data-fc="ws"><p class="fc-loading">근무현황을 만드는 중입니다…</p></div>';
  const [, data] = await Promise.all([ensureCss(), loadForecast('workstatus')]);
  await paint(view, data, '', { reuse: true });
  setRerender(() => paint(view, screen ? screen.data : data));
  if (!hooked) {
    hooked = true;
    const live = () => screen && screen.root && screen.root.isConnected && screen.root.dataset.fc === 'ws';
    onHolidays(() => { if (live() && !screen.busy) paint(screen.view, screen.data); });
    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState !== 'visible' || !live() || screen.busy || !screen.session) return;
      if (beforeAct(screen.session, todayStr()) !== 'keep') paint(screen.view, screen.data);
    });
    // 옛 화면처럼 5분마다 동기화(한 타이머 — 먼저 연 화면 것. 이 화면은 자기 버튼 글만 다시 씀)
    startAutoSync({ onDone: () => { if (live()) showSync(screen.root); } });
    onForecastChange(d => {
      if (noteExternalChange(screen, d, { self: selfWrite, live: !!live() })) paint(screen.view, d, EXTERNAL_NOTE);
    });
  }
  if (m) m.done();
}
