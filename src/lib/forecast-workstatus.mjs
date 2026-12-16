// 이 파일이 하는 일: 「근무현황」을 옛 코드 그대로 돌리는 세션. 옛 wsRender가 쓴 #wsRoot HTML에서 표 자리만 <div data-wsmodel="i">로 비우고,
//   그 표의 셀 모델(models[i])을 따로 돌려준다(허브는 모델을 허브 클래스로 그림, src/forecast/ws-model.mjs).
//   버튼은 옛 함수를 그대로 부른 뒤 그 함수가 저장하려던 {키: 값}(옛 idbPut)을 돌려준다. 옛 근무현황은 그리면서도 저장한다(보관·명단·이력) → render()도 puts를 돌려준다.
//   한 세션은 엔진 하나를 계속 써서 화면 상태(_wsHsMode·_wsReportDs·붙여넣기 미리보기)가 버튼 사이에 이어진다. 바깥 변경·날짜 바뀜이면 새 세션.
// 읽고 쓰는 저장소 키: 없음(저장값을 돌려주기만, 저장은 화면이 forecast-writer로)
// 부르는 감시 프로그램 파일: 없음
import { makeEngine } from './forecast-ws-engine.mjs'; // 근무현황만의 엔진(예상 메뉴 엔진과 따로 — 서로 받지 않게)
import { makeSinkDocument } from './forecast-sink.mjs';

/** 옛 근무현황 탭·붙여넣기 창에서 옛 함수가 HTML을 쓰는 상자 */
export const WS_BOXES = ['wsRoot', 'wsPastePreview'];

/** 옛 버튼 함수(엔진 WS_ACTION_ROOTS와 같음) */
export const WS_ACTIONS = ['wsSetMgr', 'wsToggleCenter', 'wsToggleHoliday', 'wsToggleOvList', 'wsUndoOverride', 'wsClearOverrides', 'wsOpenDir', 'wsSaveDir',
  'wsCopyReport', 'wsHsPick', 'wsHsDownloadWorkers', 'wsDownloadExcel', 'hwPrepUpload', 'wsApplyPaste',
  'wsCellToggle', 'wsHsSetMode', 'wsHsPickIf', 'wsReportSetDs', 'wsAttendanceUpload', 'wsSetViewMonth'];
// 붙여넣기 미리보기(옛 oninput)도 버튼처럼 부른다
const CALLABLE = [...WS_ACTIONS, 'wsPreviewPaste'];

/** 0 → 'A', 25 → 'Z', 26 → 'AA' (SheetJS XLSX.utils.encode_col과 같음) */
export function encodeCol(i) {
  let s = '';
  for (let n = i + 1; n > 0; n = Math.floor((n - 1) / 26)) s = String.fromCharCode(65 + ((n - 1) % 26)) + s;
  return s;
}
/**
 * 옛 그리기는 XLSX.utils.encode_col만 쓴다 → SheetJS(약 900KB)를 받지 않고 그리게, encode_col은 바로 되고 나머지는 부를 때 전역 SheetJS로 넘긴다.
 * 근태 올리기·엑셀 받기는 화면이 SheetJS를 먼저 받은 뒤 부른다.
 */
export function lazyXlsx(win = globalThis) {
  const need = () => { if (!win.XLSX) throw new Error('엑셀 라이브러리(SheetJS)를 아직 받지 않음'); return win.XLSX; };
  const utils = new Proxy({}, { get: (_, k) => (k === 'encode_col' ? encodeCol : need().utils[k]) });
  return new Proxy({}, { get: (_, k) => (k === 'utils' ? utils : need()[k]) });
}

const clone = v => (v === undefined ? undefined : structuredClone(v));
/** 부를 때 전역을 보는 대리자: 옛 함수가 세션을 만든 뒤에 라이브러리를 받아도(if(!window.JSZip) → loadScript) 쓴다 */
const lazyGlobal = (name, win = globalThis) => new Proxy({}, { get: (_, k) => { const g = win[name]; if (!g) throw new Error(name + '을(를) 아직 받지 않음'); return g[k]; } });
class NoChart { constructor() {} destroy() {} update() {} static getChart() { return undefined; } static register() {} }

/**
 * state = forecast-state 상태(옛 전역 이름), holidays = makeHolidays(), today = 'YYYY-MM-DD'.
 * opt = { Date, confirm, alert, prompt, fetch, localStorage, XLSX, JSZip, FileReader, loadScript, loadStyleXlsx, onDownload, base } — 없으면 브라우저 것.
 */
export function newWsSession(state, holidays, today, opt = {}) {
  const doc = makeSinkDocument({ onDownload: opt.onDownload, activeIds: ['tab-workstatus'] });
  const puts = new Map();
  let models = [];
  // 옛 함수는 wsOverrides 등을 제자리에서 바꾼다 → 저장소 메모리를 건드리지 않게 복사본(DB 행은 근무현황이 안 씀 → 그대로)
  const own = {};
  for (const [k, v] of Object.entries(state)) own[k] = k === 'allDataFull' || k === 'allData' ? v : clone(v);
  const env = { ...own, KR_HOLI_SET: holidays.set, today, document: doc, Chart: NoChart, XLSX: lazyXlsx(), JSZip: lazyGlobal('JSZip'),
    onPut: (k, v) => puts.set(k, clone(v)),
    onModel: m => { models.push(clone(m)); return `<div data-wsmodel="${models.length - 1}"></div>`; } };
  for (const k of ['Date', 'confirm', 'alert', 'prompt', 'fetch', 'localStorage', 'XLSX', 'JSZip', 'FileReader', 'loadScript', 'loadStyleXlsx']) if (opt[k] !== undefined) env[k] = opt[k];
  const e = makeEngine(env);
  let last = { html: {}, models: [] };

  function snapshot() {
    const html = {};
    for (const k of WS_BOXES) html[k] = doc.html(k);
    // 이번에 다시 그리지 않았으면(표 자리가 그대로) 앞 모델을 그대로 쓴다
    const ms = models.length || !/data-wsmodel=/.test(html.wsRoot) ? models : last.models;
    last = { html, models: ms };
    return { html, models: ms, values: doc.values(), props: doc.props(), puts: Object.fromEntries(puts) };
  }
  return {
    today,
    base: opt.base,
    engine: e,
    /** 옛 화면이 탭을 열 때 그리는 것. puts = 그리면서 저장한 값(옛 wsArchiveCurrent·wsUpdateRoster·wsHistSync) */
    render() { puts.clear(); models = []; e.wsRender(); return snapshot(); },
    /** 옛 버튼 함수를 부른다. values = 진짜 입력칸 값 */
    async act(name, args = [], values = {}) {
      if (!CALLABLE.includes(name)) throw new Error('근무현황에 없는 버튼: ' + name);
      doc.setValues(values);
      puts.clear(); models = [];
      const r = e[name](...args);
      if (r && typeof r.then === 'function') await r;
      const render = snapshot();
      return { puts: render.puts, render };
    },
    vars() { return e.__vars(); },
  };
}
