// 이 파일이 하는 일: 「DB 예상」(옛 공유 탭)을 옛 코드 그대로 계산한다. 옛 화면 HTML 세 개(전체·뇌새김·톡이즈)와 차트 설정을 가짜 화면에 받아 돌려준다.
//   허브 화면(src/forecast/share.mjs)은 이 HTML을 허브 톤으로 바꿔 보이고, 차트는 받은 데이터로 새로 그린다.
// 읽고 쓰는 저장소 키: 없음(엔진의 저장 함수는 빈 함수)
// 부르는 감시 프로그램 파일: 없음
import { makeEngine } from './forecast-engine.mjs';
import { effectiveRows } from './forecast-core.mjs';
import { makeSinkDocument } from './forecast-sink.mjs';
export { makeSinkDocument };

/** 하위 탭 → 옛 화면 상자 id */
export const SHARE_TABS = { all: 'shareBody', brain: 'shareBodyBrain', talkiz: 'shareBodyTalkiz' };
/** 옛 차트 플러그인 자리표(허브 화면이 진짜 플러그인으로 바꾼다) */
export const DATALABELS_MARK = Object.freeze({ id: 'datalabels' });

/**
 * state = forecast-state의 상태(옛 전역 이름), holidays = makeHolidays(), today = 'YYYY-MM-DD'.
 * 돌려줌: { html: {all, brain, talkiz}, charts: [{id, type, data, options, plugins}], pred: lastPredData, engine }
 */
export function runShare(state, holidays, today, { Date: DateImpl } = {}) {
  const rows = effectiveRows(state.allDataFull || [], { ...state, today });
  const doc = makeSinkDocument();
  const made = new Map();
  class CaptureChart {
    constructor(canvas, config) {
      this.canvas = canvas; this.config = config; this.data = config && config.data;
      const id = canvas && canvas.__id;
      if (id) made.set(id, { id, type: config.type, data: config.data, options: config.options, plugins: config.plugins || [] });
    }
    destroy() {} update() {} resize() {}
    static register() {}
    static getChart() { return undefined; }
  }
  CaptureChart.defaults = { font: {}, plugins: {} };
  const e = makeEngine({ ...state, allData: rows, KR_HOLI_SET: holidays.set, today, document: doc, Chart: CaptureChart, ChartDataLabels: DATALABELS_MARK, Date: DateImpl });
  e.refreshPredictions();
  e.renderShareCharts();
  const html = {};
  for (const [tab, id] of Object.entries(SHARE_TABS)) html[tab] = doc.html(id);
  const shareIds = new Set(['shareStackChart', 'sharePieChart', 'shareBrainStackChart', 'shareBrainPieChart', 'shareTalkizChart', 'shareTalkizPieChart']);
  return { html, charts: [...made.values()].filter(c => shareIds.has(c.id)), pred: e.__vars().lastPredData, engine: e };
}
