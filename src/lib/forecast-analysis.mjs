// 이 파일이 하는 일: 「유입 분석」 화면이 그리는 숫자를 한 번에 계산한다(차트 6개, 주간 예상 vs 실제, 매체×요일, 패키지×매체).
//   계산은 옛 대시보드 함수 원문(forecast-engine.mjs)을 그대로 쓰고, 여기서는 묶기만 한다.
// 읽고 쓰는 저장소 키: 없음(순수 계산)
// 부르는 감시 프로그램 파일: 없음
import { makeEngine } from './forecast-engine.mjs';
import { DB_TYPES, WEEK_ORDER, WEEK_LABELS, formatDate } from './forecast-core.mjs';

export const ANALYSIS_LANGS = ['영어', '제2외국어', '톡이즈'];
export const ANALYSIS_LANGS_SUB = ['일본어', '중국어', '스페인어', '프랑스어'];
export const ANALYSIS_MEDIA = ['GFA', '카카오', '메타', 'GDN', '당근', '일반'];
export const PERIODS = ['전체', '오전', '오후'];

const memo = new WeakMap(); // rows → { holidays, version, model }

/** rows = 예상 기준으로 고른 행(effectiveRows), holidays = makeHolidays() */
export function analysisModel(rows, holidays) {
  const hit = memo.get(rows);
  if (hit && hit.holidays === holidays && hit.version === holidays.version) return hit.model;
  const e = makeEngine({ allData: rows, KR_HOLI_SET: holidays.set, today: '' });
  const mediaDOW = {}, mediaDOWByPeriod = {};
  for (const dt of DB_TYPES) {
    mediaDOW[dt] = e.getMediaDOWTable(dt);
    mediaDOWByPeriod[dt] = { 오전: e.getMediaDOWTableByPeriod(dt, '오전'), 오후: e.getMediaDOWTableByPeriod(dt, '오후') };
  }
  let lastDataDate = '';
  for (const d of rows) if (d.dateStr && d.dateStr > lastDataDate) lastDataDate = d.dateStr;
  const model = {
    daily: e.getDailySummary(),
    dowByType: e.getDOWAverageByType(),
    dbType: e.getDBTypeBreakdown(),
    mediaGroup: e.getMediaGroupBreakdown(),
    tbTime: e.getSpecialTimeAverage('timeboard'),
    spTime: e.getSpecialTimeAverage('special'),
    weekly: e.getDowLangMediaByWeek(),
    mediaDOW, mediaDOWByPeriod,
    packageMedia: e.getPackageMediaBreakdown(),
    lastDataDate,
    engine: e,
  };
  memo.set(rows, { holidays, version: holidays.version, model });
  return model;
}

/** 주 고르기 목록(최근 주가 위, 기본 선택 = 최근 주) */
export function weekOptions(model) {
  const set = new Set();
  for (const p of PERIODS) Object.keys(model.weekly[p]).forEach(w => set.add(w));
  const keys = [...set].sort();
  const last = keys[keys.length - 1];
  return keys.slice().reverse().map(w => ({ value: w, label: model.engine.formatWeekRangeLabel(w), selected: w === last }));
}

const fnum = v => (typeof v === 'number' && !isNaN(v) ? v.toLocaleString() : v);
const diffText = d => (d === null ? '-' : (d >= 0 ? '+' : '') + fnum(d));
const diffSign = d => (d === null ? '' : d >= 0 ? 'up' : 'down');

/** 주간 예상 vs 실제 표 하나(옛 buildOneLangComparisonTable과 같은 칸). rows[0] = 합계, 그다음 매체 6줄.
 *  각 줄: [이름, (요일마다 실제·예상·차이)×7, 합계 실제·예상·차이] 글자. signs는 차이 칸의 up/down. */
export function comparisonCells(model, period, week, lang) {
  const periodData = model.weekly[period], sortedKeys = Object.keys(periodData).sort();
  const ws = new Date(week + 'T00:00:00'), last = model.lastDataDate;
  const days = WEEK_ORDER.map((dow, idx) => {
    const dd = new Date(ws); dd.setDate(ws.getDate() + idx);
    const ds = formatDate(dd);
    return { dow, dateStr: ds, inFuture: !!(last && ds > last), label: WEEK_LABELS[idx] + ' ' + (dd.getMonth() + 1) + '/' + String(dd.getDate()).padStart(2, '0') };
  });
  const dayAct = days.map(() => 0), dayFc = days.map(() => 0), dayHas = days.map(() => false);
  const mediaRows = [], mediaSigns = [];
  for (const m of ANALYSIS_MEDIA) {
    const row = [m], signs = [];
    let rAct = 0, rFc = 0, rHas = false;
    days.forEach((di, i) => {
      const cell = periodData[week] && periodData[week][di.dow] && periodData[week][di.dow][lang];
      const act = cell ? cell[m] : 0;
      const fc = model.engine.getDailyForecast(periodData, sortedKeys, week, di.dow, lang, m);
      rAct += act; dayAct[i] += act;
      if (fc !== null) { rFc += fc; rHas = true; dayFc[i] += fc; dayHas[i] = true; }
      const diff = fc !== null && !di.inFuture ? act - fc : null;
      row.push(di.inFuture ? '-' : fnum(act), fc === null ? '-' : fnum(fc), diffText(diff)); signs.push(diffSign(diff));
    });
    const rDiff = rHas ? rAct - rFc : null;
    row.push(fnum(rAct), rHas ? fnum(rFc) : '-', diffText(rDiff)); signs.push(diffSign(rDiff));
    mediaRows.push(row); mediaSigns.push(signs);
  }
  const total = ['합계'], tSigns = [];
  let gAct = 0, gFc = 0, gHas = false;
  days.forEach((di, i) => {
    const a = dayAct[i], f = dayHas[i] ? dayFc[i] : null;
    gAct += a; if (f !== null) { gFc += f; gHas = true; }
    const diff = f !== null && !di.inFuture ? a - f : null;
    total.push(di.inFuture ? '-' : fnum(a), f === null ? '-' : fnum(f), diffText(diff)); tSigns.push(diffSign(diff));
  });
  const gDiff = gHas ? gAct - gFc : null;
  total.push(fnum(gAct), gHas ? fnum(gFc) : '-', diffText(gDiff)); tSigns.push(diffSign(gDiff));
  return { days, rows: [total, ...mediaRows], signs: [tSigns, ...mediaSigns] };
}
