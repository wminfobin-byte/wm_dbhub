// 이 파일이 하는 일: 「차주 예상」을 옛 코드 그대로 돌리는 세션. 옛 화면 HTML(상자별)·차트 설정·입력값을 가짜 화면에 받아 돌려주고,
//   버튼은 옛 함수를 그대로 부른 뒤 그 함수가 저장하려던 {키: 값}(옛 idbPut)을 돌려준다. 저장은 화면이 forecast-writer로 한다.
//   한 세션은 엔진 하나를 계속 써서 [수정] 중 상태(editingScheduleId)가 버튼 사이에 이어진다. 바깥 변경·날짜 바뀜이면 새 세션.
// 읽고 쓰는 저장소 키: 없음(저장값을 돌려주기만)
// 부르는 감시 프로그램 파일: 없음
import { makeEngine } from './forecast-engine.mjs';
import { effectiveRows } from './forecast-core.mjs';
import { makeSinkDocument } from './forecast-sink.mjs';
import { DATALABELS_MARK } from './forecast-share.mjs';
import { parseMediaText, pctsFromMedia } from './media.mjs';

/** 옛 차주 예상 탭에서 옛 함수가 HTML을 쓰는 상자(id 또는 선택자). 화면은 이 자리마다 받은 HTML을 넣는다. */
export const PRED_BOXES = ['predWeekLabel', 'workingDayToggles', 'manualAdjustRows', 'predictionTables', '#specialPredTable tbody', 'bkPreview',
  'tierWeightInputs', 'ysLearnBox', 'groupConfigDisplay', 'tierPredTables', 'groupDistTables', 'totalPredHead', '#totalPredTable tbody',
  'adjustBadge', 'schedHour'];

/** 옛 버튼 함수(엔진 ACTION_ROOTS와 같음) */
export const PRED_ACTIONS = ['addSchedule', 'editSchedule', 'cancelEdit', 'removeSchedule', 'clearAllSchedules', 'toggleOldSchedules', 'updatePctTotal',
  'toggleWorkingDay', 'setAdjustLevel', 'setAdjustOffset', 'resetManualAdjust', 'setPredMode', 'setPredDropLast', 'setPredCutoff',
  'wkSetStrength', 'wkSetRatio', 'wkSetHold', 'wkHoldUpload', 'wkClearHold', 'saveTierConfig', 'syncSecWeights', 'ysLearnUpload', 'ysLearnReset',
  'bkUpload', 'bkSel', 'bkSelAll', 'bkRegister', 'bkManual', 'bkClose', 'downloadPredExcel', 'downloadYesangExcel', 'saveToGitHub',
  'saveWorkdayDefault'];

const clone = v => (v === undefined ? undefined : structuredClone(v));

/**
 * state = forecast-state 상태(옛 전역 이름), holidays = makeHolidays(), today = 'YYYY-MM-DD'.
 * opt = { Date, confirm, alert, prompt, fetch, localStorage, XLSX, ExcelJS, JSZip, FileReader } — 없으면 브라우저 것. loadScript(src) = 옛 함수가 라이브러리를 받을 때. onDownload({name, href}) = 옛 함수가 링크로 내려받을 때.
 */
export function newSession(state, holidays, today, opt = {}) {
  const rows = effectiveRows(state.allDataFull || [], { ...state, today });
  const doc = makeSinkDocument({ onDownload: opt.onDownload });
  const charts = new Map();
  class CaptureChart {
    constructor(canvas, config) {
      this.canvas = canvas; this.config = config; this.data = config && config.data;
      const id = canvas && canvas.__id;
      if (id) charts.set(id, { id, type: config.type, data: config.data, options: config.options, plugins: config.plugins || [] });
    }
    destroy() {} update() {} resize() {}
    static register() {}
    static getChart() { return undefined; }
  }
  CaptureChart.defaults = { font: {}, plugins: {} };
  const puts = new Map();
  // 옛 버튼 함수는 schedules·manualAdjust 등을 제자리에서 바꾼다 → 저장소 메모리를 건드리지 않게 자료 말고는 복사본을 준다
  const own = {};
  for (const [k, v] of Object.entries(state)) own[k] = k === 'allDataFull' || k === 'allData' ? v : clone(v);
  // isLoggedIn: 옛 화면은 로그인한 사람에게만 모드 전환·기준일 고르기를 보인다. 허브는 로그인이 없어(6단계) 차주 예상을 쓰는 사람 = 고칠 수 있는 사람
  const env = { isLoggedIn: true, ...own, allData: rows, KR_HOLI_SET: holidays.set, today, document: doc, Chart: CaptureChart, ChartDataLabels: DATALABELS_MARK,
    onPut: (k, v) => puts.set(k, clone(v)),
    // 5단계: 스케줄 매체 칸(calcSchedule)이 쓰는 매체 글 읽기·DB 종류 비중 계산
    parseMedia: parseMediaText, pctsFromMedia };
  for (const k of ['Date', 'confirm', 'alert', 'prompt', 'fetch', 'localStorage', 'XLSX', 'ExcelJS', 'JSZip', 'FileReader', 'loadScript', 'onPull']) if (opt[k] !== undefined) env[k] = opt[k];
  const e = makeEngine(env);
  e.populateHourSelector(); // 옛 화면은 열 때 한 번
  // 새 세션은 고치는 중이 아니다 → 틀의 [추가]/[취소] 모양도 처음부터 그렇게(고치던 세션을 바꿔 끼워도 [수정]이 남지 않게)
  e.cancelEdit();

  function snapshot() {
    const html = {};
    for (const k of doc.written()) if (PRED_BOXES.includes(k)) html[k] = doc.html(k);
    return { html, charts: [...charts.values()], values: doc.values(), props: doc.props() };
  }
  return {
    today,
    engine: e,
    /** 옛 화면이 탭을 열 때 그리는 것 전부 */
    render() { e.renderTierConfigUI(); e.updatePrediction(); return snapshot(); },
    /** 옛 버튼 함수를 부른다. values = 진짜 입력칸 값 */
    async act(name, args = [], values = {}) {
      if (!PRED_ACTIONS.includes(name)) throw new Error('차주 예상에 없는 버튼: ' + name);
      doc.setValues(values);
      puts.clear();
      const r = e[name](...args);
      if (r && typeof r.then === 'function') await r;
      return { puts: Object.fromEntries(puts), render: snapshot() };
    },
    vars() { return e.__vars(); },
    /** 옛 함수가 HTML을 쓴 상자 전부(공유 탭 상자 포함) — 시험에서 PRED_BOXES 빠짐 확인용 */
    writtenBoxes() { return doc.written(); },
  };
}

/**
 * 버튼 하나 + 이어 부르는 것(data-then: 함수 이름 또는 'render'). values = 누를 때 진짜 입력칸 값.
 * 이어 부르는 함수는 앞 함수가 바꾼 칸 값을 그대로 읽는다(가짜 화면 값을 이어 씀) — 진짜 칸은 아직 다시 그리기 전이라 옛 값.
 * 돌려줌: { puts: 모든 단계의 저장값을 합친 것, render: 마지막 화면 }
 */
export async function actChain(session, name, args, values, thens = []) {
  let r = await session.act(name, args, values);
  const puts = { ...r.puts };
  for (const then of thens) {
    if (then === 'render') r = { puts: {}, render: session.render() };
    else { r = await session.act(then, [], {}); Object.assign(puts, r.puts); }
  }
  return { puts, render: r.render };
}

/** 날짜가 바뀌었으면 새 세션을 만들어야 한다(다음 주 범위가 달라짐) */
export { needsNewSession, beforeAct } from './forecast-session.mjs'; // 근무현황도 씀(엔진 없이)
