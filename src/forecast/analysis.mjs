// 이 파일이 하는 일: 「유입 분석」 메뉴 화면(옛 DB 유입 예상 대시보드 유입 분석 탭). 숫자는 옛 계산 그대로, 모양은 허브 톤.
//   처음 누를 때 받는다(셸의 동적 import). 차트 라이브러리도 이때 받는다.
// 읽고 쓰는 저장소 키: 읽기만 — forecast-store(analysis 키: dbData, predCutoff, predMode, predDropLast)
// 부르는 감시 프로그램 파일: 없음
import { loadForecast, onHolidays, onForecastChange } from '../store/forecast-store.mjs';
import { effectiveRows, DB_TYPES, MEDIA_TYPES, WEEK_ORDER, WEEK_LABELS, formatHour } from '../lib/forecast-core.mjs';
import { analysisModel, weekOptions, comparisonCells, ANALYSIS_LANGS, ANALYSIS_LANGS_SUB, PERIODS } from '../lib/forecast-analysis.mjs';
import { loadCharts, loadScriptOnce, replaceChart, chartColor, sweepCharts } from '../app/cdn.mjs';
import { TARGET_CDN } from '../target/loader.mjs';
import { DB_COLOR, MEDIA_COLOR, todayStr, fnum, fnd, esc, ensureCss, setRerender, allowHtml, noteBarHtml } from './common.mjs';

export const CHART_IDS = ['dailyTrendChart', 'dowChart', 'dbTypeChart', 'mediaGroupChart', 'tbTimeChart', 'spTimeChart'];
const PKG_COLS = ['더위크', '결합', '일본어', '중국어', '스페인어', '프랑스어', '톡이즈'];
const PKG_MEDIA_ROWS = ['GFA', '카카오', '메타', 'GDN', '당근'];

// ---------- HTML(순수) ----------
const hasData = td => MEDIA_TYPES.some(m => WEEK_ORDER.some(d => td[m][d] > 0));
const head = (first, cols) => `<thead><tr><th>${first}</th>${cols.map(c => `<th class="n">${c}</th>`).join('')}</tr></thead>`;

/** 옛 buildTableHtml과 같은 줄: 합이 0인 매체는 빼고 마지막에 합계 */
function mediaDowTable(td) {
  const tt = WEEK_ORDER.map(() => 0);
  let body = '';
  for (const m of MEDIA_TYPES) {
    const vs = WEEK_ORDER.map((d, i) => { const v = td[m][d]; tt[i] += v; return v; });
    const rt = vs.reduce((a, b) => a + b, 0);
    if (!rt) continue;
    body += `<tr><td>${m}</td>${vs.map(v => `<td class="n">${fnd(v)}</td>`).join('')}<td class="n"><b>${fnum(rt)}</b></td></tr>`;
  }
  body += `<tr class="fc-total"><td>합계</td>${tt.map(t => `<td class="n">${fnum(t)}</td>`).join('')}<td class="n"><b>${fnum(tt.reduce((a, b) => a + b, 0))}</b></td></tr>`;
  return `<div class="fc-tw"><table class="fc-t">${head('매체', [...WEEK_LABELS, '합계'])}<tbody>${body}</tbody></table></div>`;
}

function cmpTable(model, period, week, lang) {
  const { days, rows, signs } = comparisonCells(model, period, week, lang);
  let h = '<div class="fc-tw"><table class="fc-t fc-cmp"><thead><tr><th rowspan="2" class="fc-sep">매체</th>';
  days.forEach(d => { h += `<th colspan="3" class="fc-sep fc-c">${d.label}${d.inFuture ? ' <span class="fc-muted">(미도래)</span>' : ''}</th>`; });
  h += '<th colspan="3" class="fc-c">합계</th></tr><tr>';
  days.forEach(() => { h += '<th class="n">실제</th><th class="n">예상</th><th class="n fc-sep">차이</th>'; });
  h += '<th class="n">실제</th><th class="n">예상</th><th class="n">차이</th></tr></thead><tbody>';
  rows.forEach((r, ri) => {
    const sg = signs[ri];
    h += `<tr${ri === 0 ? ' class="fc-total"' : ''}><td class="fc-sep"><b>${r[0]}</b></td>`;
    for (let k = 1; k < r.length; k += 3) {
      const di = (k - 1) / 3, cls = sg[di] ? ` fc-${sg[di]}` : '';
      const b = s => (ri === 0 || k === r.length - 3 ? `<b>${s}</b>` : s);
      h += `<td class="n">${b(r[k])}</td><td class="n">${b(r[k + 1])}</td><td class="n${k < r.length - 3 ? ' fc-sep' : ''}${cls}">${b(r[k + 2])}</td>`;
    }
    h += '</tr>';
  });
  return h + '</tbody></table></div>';
}

/** 선택한 주의 예상 vs 실제(시간대 3개) */
export function cmpBody(model, week) {
  const weekEnd = new Date(week + 'T00:00:00'); weekEnd.setDate(weekEnd.getDate() + 6);
  const we = `${weekEnd.getFullYear()}-${String(weekEnd.getMonth() + 1).padStart(2, '0')}-${String(weekEnd.getDate()).padStart(2, '0')}`;
  let h = model.lastDataDate && model.lastDataDate < we ? `<p class="fc-note fc-warn">선택한 주는 아직 진행 중입니다(마지막 데이터: ${model.lastDataDate}).</p>` : '';
  for (const p of PERIODS) {
    h += `<h4 class="fc-period">${p}</h4>`;
    for (const lang of ANALYSIS_LANGS) {
      h += `<p class="fc-cap">${lang}</p>` + cmpTable(model, p, week, lang);
      if (lang === '제2외국어') {
        h += '<details class="fc-more"><summary>제2외국어 세부 펼치기 (일본어·중국어·스페인어·프랑스어)</summary>';
        for (const sub of ANALYSIS_LANGS_SUB) h += `<p class="fc-cap">${sub}</p>` + cmpTable(model, p, week, sub);
        h += '</details>';
      }
    }
  }
  return h;
}

function pkgSection(model) {
  const bd = model.packageMedia;
  if (!bd) return '';
  const c = bd.counts, r = bd.range, colSum = {};
  let grand = 0;
  PKG_COLS.forEach(p => { colSum[p] = 0; });
  PKG_MEDIA_ROWS.forEach(m => PKG_COLS.forEach(p => { colSum[p] += c[m][p]; grand += c[m][p]; }));
  if (!grand) return '';
  let h = `<section class="fc-card" data-sec="pkg"><div class="fc-row"><h3>최근 한주간 패키지별 매체별 DB 유입 <span class="fc-muted">(${r.startStr} ~ ${r.endStr})</span></h3>`;
  h += '<button type="button" class="fc-btn ghost small" data-act="pkg-xlsx">엑셀 받기</button></div>';
  h += `<p class="fc-cap">DB수</p><div class="fc-tw"><table class="fc-t">${head('매체', [...PKG_COLS, '합계'])}<tbody>`;
  for (const m of PKG_MEDIA_ROWS) {
    let rs = 0;
    h += `<tr><td>${m}</td>` + PKG_COLS.map(p => { const v = c[m][p]; rs += v; return `<td class="n">${fnd(v)}</td>`; }).join('') + `<td class="n"><b>${fnum(rs)}</b></td></tr>`;
  }
  h += `<tr class="fc-total"><td>합계</td>${PKG_COLS.map(p => `<td class="n"><b>${fnum(colSum[p])}</b></td>`).join('')}<td class="n"><b>${fnum(grand)}</b></td></tr></tbody></table></div>`;
  h += `<p class="fc-cap">비중 (패키지별 100%)</p><div class="fc-tw"><table class="fc-t">${head('매체', PKG_COLS)}<tbody>`;
  for (const m of PKG_MEDIA_ROWS) h += `<tr><td>${m}</td>` + PKG_COLS.map(p => { const v = c[m][p], pct = colSum[p] > 0 ? (v / colSum[p]) * 100 : 0; return `<td class="n">${pct > 0 ? pct.toFixed(1) + '%' : '-'}</td>`; }).join('') + '</tr>';
  h += `<tr class="fc-total"><td>합계</td>${PKG_COLS.map(p => `<td class="n"><b>${colSum[p] > 0 ? '100.0%' : '-'}</b></td>`).join('')}</tr></tbody></table></div>`;
  const tw = colSum['더위크'] || 0, gh = colSum['결합'] || 0, tg = tw + gh;
  if (tg > 0) h += `<p class="fc-note">더위크 : 결합 = ${((tw / tg) * 100).toFixed(1)}% : ${((gh / tg) * 100).toFixed(1)}% <span class="fc-muted">(더위크 ${fnum(tw)} / 결합 ${fnum(gh)})</span></p>`;
  return h + '</section>';
}

/** 화면 HTML. model이 없으면 안내 한 줄. */
export function analysisHtml(model, { week, note } = {}) {
  if (!model) return `<div class="fc" data-fc="analysis"><p class="fc-empty">${esc(note || '보여 줄 데이터가 없습니다.')}</p>${allowHtml(note)}</div>`;
  const chart = (id, title, wide) => `<div class="fc-card fc-chart${wide ? ' wide' : ''}"><h3>${title}</h3><div class="fc-cv"><canvas id="${id}"></canvas></div></div>`;
  let h = '<div class="fc" data-fc="analysis">';
  h += `<div class="fc-grid g32">${chart('dailyTrendChart', '일별 유입 추이')}${chart('dowChart', '요일별 평균 유입')}</div>`;
  h += `<div class="fc-grid g11">${chart('dbTypeChart', 'DB 종류별 비중')}${chart('mediaGroupChart', '매체 유형별 비중')}</div>`;
  const weeks = weekOptions(model);
  if (weeks.length) {
    const sel = week || weeks[0].value;
    h += '<section class="fc-card" data-sec="cmp"><div class="fc-row"><h3>일자별 예상 vs 실제 (주차 선택)</h3>';
    h += `<label class="fc-field">주차 <select data-act="week">${weeks.map(w => `<option value="${w.value}"${w.value === sel ? ' selected' : ''}>${w.label}</option>`).join('')}</select></label></div>`;
    h += `<div data-cmp-body>${cmpBody(model, sel)}</div></section>`;
  }
  h += '<div data-sec="dbtype">';
  for (const dt of DB_TYPES) {
    const ta = model.mediaDOW[dt];
    if (!hasData(ta)) continue;
    const am = model.mediaDOWByPeriod[dt]['오전'], pm = model.mediaDOWByPeriod[dt]['오후'];
    h += `<section class="fc-card"><h3>${dt} - 매체별 / 요일별 평균 DB수</h3><p class="fc-cap">전체</p>${mediaDowTable(ta)}`;
    if (hasData(am)) h += `<p class="fc-cap">오전</p>${mediaDowTable(am)}`;
    if (hasData(pm)) h += `<p class="fc-cap">오후</p>${mediaDowTable(pm)}`;
    h += '</section>';
  }
  h += '</div>';
  h += pkgSection(model);
  h += `<section class="fc-card" data-sec="tbsp"><h3>타임보드 / 스페셜 시간대별 분석</h3><div class="fc-grid g11">`;
  h += `<div class="fc-chart"><h3>타임보드 시간대별 평균</h3><div class="fc-cv"><canvas id="tbTimeChart"></canvas></div></div>`;
  h += `<div class="fc-chart"><h3>스페셜 시간대별 평균</h3><div class="fc-cv"><canvas id="spTimeChart"></canvas></div></div></div></section>`;
  return h + '</div>';
}

// ---------- 차트 설정(순수) — 옛 updateCharts와 같은 데이터, 색은 토큰 ----------
export function chartConfigs(model, color) {
  const daily = model.daily, dow = model.dowByType;
  const sec = d => (d['일본어'] || 0) + (d['중국어'] || 0) + (d['스페인어'] || 0) + (d['프랑스어'] || 0);
  const line = (label, data, key) => ({ label, data, borderColor: color(DB_COLOR[key]), backgroundColor: color(DB_COLOR[key]) + '20', fill: true, tension: 0.3 });
  const legend = pos => ({ legend: { position: pos, labels: { font: { size: 11 } } } });
  const base = type => ({ responsive: true, maintainAspectRatio: false, plugins: legend(type === 'doughnut' ? 'right' : 'top') });
  const hours = t => Object.keys(t).filter(k => k !== 'unknown').sort((a, b) => a - b);
  const dbL = DB_TYPES.filter(t => model.dbType[t] > 0), mL = MEDIA_TYPES.filter(m => model.mediaGroup[m] > 0);
  const tbH = hours(model.tbTime), spH = hours(model.spTime);
  return [
    { id: 'dailyTrendChart', type: 'line', data: { labels: daily.map(d => d.dateStr.slice(5)), datasets: [line('영어', daily.map(d => d['영어']), '영어'), line('제2외국어', daily.map(sec), '제2외국어'), line('톡이즈', daily.map(d => d['톡이즈']), '톡이즈')] }, options: base('line') },
    { id: 'dowChart', type: 'bar', data: { labels: WEEK_LABELS, datasets: [
      { label: '영어', data: WEEK_ORDER.map(d => dow['영어'][d]), backgroundColor: color(DB_COLOR['영어']) },
      { label: '제2외국어', data: WEEK_ORDER.map(d => (dow['일본어'][d] || 0) + (dow['중국어'][d] || 0) + (dow['스페인어'][d] || 0) + (dow['프랑스어'][d] || 0)), backgroundColor: color(DB_COLOR['제2외국어']) },
      { label: '톡이즈', data: WEEK_ORDER.map(d => dow['톡이즈'][d]), backgroundColor: color(DB_COLOR['톡이즈']) }] }, options: { ...base('bar'), scales: { x: { stacked: true }, y: { stacked: true } } } },
    { id: 'dbTypeChart', type: 'doughnut', data: { labels: dbL, datasets: [{ data: dbL.map(t => model.dbType[t]), backgroundColor: dbL.map(t => color(DB_COLOR[t])) }] }, options: base('doughnut') },
    { id: 'mediaGroupChart', type: 'doughnut', data: { labels: mL, datasets: [{ data: mL.map(m => model.mediaGroup[m]), backgroundColor: mL.map(m => color(MEDIA_COLOR[m])) }] }, options: base('doughnut') },
    // 옛 화면처럼 시간 키가 있을 때만 그린다
    tbH.length && { id: 'tbTimeChart', type: 'bar', data: { labels: tbH.map(h => formatHour(parseInt(h))), datasets: [{ label: '평균 DB수', data: tbH.map(h => model.tbTime[h]), backgroundColor: color(DB_COLOR['타임보드']) }] }, options: base('bar') },
    spH.length && { id: 'spTimeChart', type: 'bar', data: { labels: spH.map(h => formatHour(parseInt(h))), datasets: [{ label: '평균 DB수', data: spH.map(h => model.spTime[h]), backgroundColor: color(DB_COLOR['스페셜']) }] }, options: base('bar') },
  ].filter(Boolean);
}

// ---------- 화면 ----------
// 펼친 행 배열 기준으로 메모(DB 예상을 열며 상태가 새로 만들어져도 같은 행이면 다시 계산하지 않음)
const rowsMemo = new WeakMap(); // allDataFull → { key, rows }
function rowsFor(state) {
  const today = todayStr(), key = [state.predMode, state.predCutoff, state.predDropLast, today].join('|');
  const hit = rowsMemo.get(state.allDataFull);
  if (hit && hit.key === key) return hit.rows;
  const rows = effectiveRows(state.allDataFull, { ...state, today });
  rowsMemo.set(state.allDataFull, { key, rows });
  return rows;
}

let screen = null; // { root, model, charts }
let holidaysHooked = false;

/** root에 차트를 그린다. 앞서 그려 화면에서 빠진 차트는 먼저 destroy. opt = 테스트용 {font, color} */
export function drawCharts(root, model, lib, opt = {}) {
  if (!lib || !lib.Chart) {
    root.querySelectorAll('.fc-cv').forEach(el => { el.innerHTML = '<p class="fc-muted">차트를 불러오지 못했습니다. 인터넷 연결을 확인한 뒤 새로고침해 주세요.</p>'; });
    return;
  }
  sweepCharts(lib.Chart);
  const font = opt.font !== undefined ? opt.font : getComputedStyle(document.documentElement).getPropertyValue('--font').trim();
  lib.Chart.defaults.font.family = font || lib.Chart.defaults.font.family;
  for (const cfg of chartConfigs(model, opt.color || (n => chartColor(n)))) {
    const cv = root.querySelector('#' + cfg.id);
    if (cv) replaceChart(lib.Chart, cv, { type: cfg.type, data: cfg.data, options: cfg.options });
  }
}

async function paint(view, data, lib) {
  if (data.source === 'empty') { view.innerHTML = analysisHtml(null, { note: data.note }); screen = { root: view.firstElementChild, data, lib }; return; }
  const model = analysisModel(rowsFor(data.state), data.holidays);
  view.innerHTML = analysisHtml(model, {});
  const root = view.querySelector('[data-fc="analysis"]');
  root.insertAdjacentHTML('afterbegin', noteBarHtml(data.note)); // 공용폴더를 확인 못 한 채 이 PC 자료(folder 모드)
  screen = { root, model, data, lib };
  root.addEventListener('change', e => {
    const s = e.target.closest('[data-act="week"]');
    if (s) root.querySelector('[data-cmp-body]').innerHTML = cmpBody(model, s.value);
  });
  root.addEventListener('click', async e => {
    const b = e.target.closest('[data-act="pkg-xlsx"]');
    if (!b) return;
    b.disabled = true;
    try {
      if (!globalThis.XLSX) await loadScriptOnce(TARGET_CDN.find(u => u.includes('xlsx')));
      model.engine.downloadPackageMediaExcel();
    } catch (err) { console.error(err); b.textContent = '엑셀을 만들지 못했습니다'; }
    finally { b.disabled = false; }
  });
  drawCharts(root, model, lib);
}

/** 메뉴에 마우스를 잠깐 올리면 셸이 부른다: 데이터·차트 라이브러리·CSS만 미리 받는다(계산은 클릭 뒤) */
export function prefetch() {
  return Promise.all([ensureCss(), loadForecast('analysis'), loadCharts().catch(() => null)]);
}

/** 셸이 부른다. m = measureNav 결과(숫자를 다 채운 뒤 done) */
export async function render(view, { m } = {}) {
  view.innerHTML = '<div class="fc" data-fc="analysis"><p class="fc-loading">계산 중입니다…</p></div>';
  const [, data, lib] = await Promise.all([ensureCss(), loadForecast('analysis'), loadCharts().catch(e => { console.warn(e); return null; })]);
  await paint(view, data, lib);
  setRerender(() => paint(view, screen ? screen.data : data, lib));
  if (!holidaysHooked) {
    holidaysHooked = true;
    const live = () => screen && screen.root && screen.root.isConnected;
    onHolidays(() => { if (live()) paint(screen.root.parentElement, screen.data, screen.lib); });
    // 옛 화면에서 바꾼 것을 뒤에서 다시 읽어 바뀌었으면 다시 그림
    onForecastChange(d => { if (live()) paint(screen.root.parentElement, d, screen.lib); });
  }
  if (m) m.done();
}
