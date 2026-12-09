// 이 파일이 하는 일: 「DB 예상」 메뉴 화면(옛 DB 유입 예상 대시보드 공유 탭: 종합 / 영어 + 제2외국어 / 톡이즈).
//   계산과 HTML은 옛 코드 그대로(forecast-share runShare), 여기서는 인라인 모양을 허브 클래스로 바꾸고 차트를 토큰 색으로 다시 그린다.
// 읽고 쓰는 저장소 키: 읽기만 — forecast-store(share 키)
// 부르는 감시 프로그램 파일: 없음
import { loadForecast, onHolidays, onForecastChange } from '../store/forecast-store.mjs';
import { runShare, SHARE_TABS } from '../lib/forecast-share.mjs';
import { loadCharts, replaceChart, chartColor, sweepCharts } from '../app/cdn.mjs';
import { DB_COLOR, MEDIA_COLOR, todayStr, esc, ensureCss, setRerender } from './common.mjs';
import { OLD_STYLE_CLASS } from './old-styles.mjs';

export const SUBS = Object.keys(SHARE_TABS); // all, brain, talkiz
export const SUB_LABEL = { all: '종합', brain: '영어 + 제2외국어', talkiz: '톡이즈' };
export const SUB_CHARTS = {
  all: ['shareStackChart', 'sharePieChart'],
  brain: ['shareBrainStackChart', 'shareBrainPieChart'],
  talkiz: ['shareTalkizChart', 'shareTalkizPieChart'],
};

// ---------- 계산(공휴일 판이 바뀔 때만 다시) ----------
const memo = new WeakMap(); // state → { hol, key, model }
export function shareModel(state, holidays, today, opts = {}) {
  const key = [holidays.version, today, state.predMode, state.predCutoff, state.predDropLast].join('|');
  const hit = memo.get(state);
  if (hit && hit.hol === holidays && hit.key === key) return hit.model;
  const model = runShare(state, holidays, today, opts);
  memo.set(state, { hol: holidays, key, model });
  return model;
}

// ---------- HTML 다듬기 ----------
const attrRe = /\s([a-zA-Z-]+)="([^"]*)"/g;
/** 옛 HTML → 허브 HTML. style은 대응표로 클래스, 바로가기 onclick은 data-act, 로고 그림은 뺀다. */
export function sanitizeShare(html) {
  const unknown = [];
  let out = String(html || '').replace(/<div class="banner-logo">[\s\S]*?<\/div>/g, '').replace(/<img\b[^>]*>/g, '');
  out = out.replace(/<([a-z][a-z0-9]*)((?:\s[a-zA-Z-]+="[^"]*")*)\s*(\/?)>/g, (m, tag, attrs, selfClose) => {
    const kept = [];
    const cls = [];
    for (const [, name, val] of attrs.matchAll(attrRe)) {
      if (name === 'style') {
        if (val in OLD_STYLE_CLASS) { if (OLD_STYLE_CLASS[val]) cls.push(OLD_STYLE_CLASS[val]); } else unknown.push(`${tag} | ${val}`);
      } else if (name === 'class') cls.unshift(val);
      else if (/^on/i.test(name)) {
        const j = /^scrollToSection\('([a-zA-Z0-9_-]+)'\)$/.exec(val);
        if (j) kept.push(`data-act="jump" data-to="${j[1]}"`); else unknown.push(`${tag} | ${name}`);
      } else kept.push(`${name}="${val}"`);
    }
    if (cls.length) kept.unshift(`class="${cls.join(' ')}"`);
    return `<${tag}${kept.length ? ' ' + kept.join(' ') : ''}${selfClose ? ' /' : ''}>`;
  });
  return { html: out, unknown };
}

/** 하위 탭 하나의 화면 HTML. model이 없으면 안내 한 줄. */
export function shareHtml(model, sub, { note } = {}) {
  if (!model) return `<p class="fc-empty">${esc(note || '보여 줄 데이터가 없어요.')}</p>`;
  const raw = model.html[sub];
  if (!raw) return '<p class="fc-empty">차주 예상을 만들 데이터가 없어요. 옛 DB 유입 예상 대시보드에서 데이터를 올린 뒤 다시 열어 주세요.</p>';
  const { html, unknown } = sanitizeShare(raw);
  if (unknown.length) console.warn('DB 예상: 모르는 옛 모양', unknown);
  return `<div class="fc-share">${html}</div>`;
}

// ---------- 차트 ----------
function plugins(color) {
  const font = (w, px) => `${w} ${px}px ${color('font') || 'sans-serif'}`;
  const stackTotal = {
    id: 'stackTotal',
    afterDatasetsDraw(chart) {
      if (chart.config.type !== 'bar') return;
      const ctx = chart.ctx; ctx.save();
      ctx.font = font('bold', 11); ctx.fillStyle = color('ink'); ctx.textAlign = 'center'; ctx.textBaseline = 'bottom';
      chart.data.labels.forEach((_, i) => {
        let total = 0;
        chart.data.datasets.forEach((ds, di) => { if (!chart.getDatasetMeta(di).hidden) total += ds.data[i] || 0; });
        if (total === 0) return;
        let topY = null;
        for (let di = chart.data.datasets.length - 1; di >= 0; di--) {
          const m = chart.getDatasetMeta(di); if (m.hidden) continue;
          const bar = m.data[i]; if (bar && bar.y !== undefined) { topY = bar.y; break; }
        }
        if (topY !== null) ctx.fillText(total.toLocaleString(), chart.getDatasetMeta(0).data[i].x, topY - 4);
      });
      ctx.restore();
    },
  };
  const doughnutCenter = {
    id: 'doughnutCenter',
    beforeDraw(chart) {
      if (chart.config.type !== 'doughnut') return;
      let total = 0; chart.data.datasets[0].data.forEach(v => { total += v; });
      const ctx = chart.ctx; ctx.save(); ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      const cx = (chart.chartArea.left + chart.chartArea.right) / 2, cy = (chart.chartArea.top + chart.chartArea.bottom) / 2;
      ctx.font = font('bold', 14); ctx.fillStyle = color('ink'); ctx.fillText(total.toLocaleString(), cx, cy - 8);
      ctx.font = font(500, 10); ctx.fillStyle = color('sub'); ctx.fillText('전체', cx, cy + 10);
      ctx.restore();
    },
  };
  return { stackTotal, doughnutCenter };
}

const dataColor = (label, color) => color(DB_COLOR[label] || MEDIA_COLOR[label] || 'media-etc');

/** 하위 탭 차트 설정: 데이터·옵션은 옛 것 그대로, 색은 토큰, 플러그인은 진짜 ChartDataLabels + 이 파일의 두 플러그인 */
export function chartConfigs(model, sub, color, lib = {}) {
  const own = plugins(color);
  return model.charts.filter(ch => SUB_CHARTS[sub].includes(ch.id)).map(ch => {
    const datasets = ch.data.datasets.map(d => ({
      ...d,
      backgroundColor: ch.type === 'doughnut' ? ch.data.labels.map(l => dataColor(l, color)) : dataColor(d.label, color),
    }));
    const p = ch.options.plugins || {};
    const options = { ...ch.options, plugins: { ...p, ...(p.datalabels ? { datalabels: { ...p.datalabels, color: color('card') } } : {}) } };
    const pl = ch.plugins.map(x => (x.id === 'datalabels' ? lib.ChartDataLabels : own[x.id])).filter(Boolean);
    return { id: ch.id, type: ch.type, data: { labels: ch.data.labels, datasets }, options, plugins: pl };
  });
}

/** 하위 탭 바꾸기: 그 탭 HTML을 넣고 그 탭 차트만 다시 그린다(옛 화면의 100ms 지연 없음) */
export function makeSwitcher({ root, model, lib, color = n => chartColor(n), draw = replaceChart }) {
  let cur = null;
  function show(sub) {
    cur = sub;
    root.querySelectorAll('[data-act="sub"]').forEach(b => b.classList.toggle('on', b.dataset.sub === sub));
    root.querySelector('[data-share-body]').innerHTML = shareHtml(model, sub);
    if (!lib || !lib.Chart) return;
    sweepCharts(lib.Chart); // 앞 하위 탭 차트(방금 빠진 canvas)
    for (const cfg of chartConfigs(model, sub, color, lib)) {
      const cv = root.querySelector('#' + cfg.id);
      if (cv) draw(lib.Chart, cv, { type: cfg.type, data: cfg.data, options: cfg.options, plugins: cfg.plugins });
    }
  }
  return { show, current: () => cur };
}

// ---------- 화면 ----------
let screen = null; // { view, data, lib, sub }
let holidaysHooked = false;

function frame(sub) {
  return `<div class="fc" data-fc="share"><div class="fc-subtabs" role="tablist">${SUBS.map(s => `<button type="button" role="tab" data-act="sub" data-sub="${s}"${s === sub ? ' class="on"' : ''}>${SUB_LABEL[s]}</button>`).join('')}</div><div data-share-body></div></div>`;
}

function paint(view, data, lib, sub) {
  if (data.source === 'empty') { view.innerHTML = `<div class="fc" data-fc="share">${shareHtml(null, 'all', { note: data.note })}</div>`; screen = { view, data, lib, sub }; return; }
  const model = shareModel(data.state, data.holidays, todayStr());
  view.innerHTML = frame(sub);
  const root = view.querySelector('[data-fc="share"]');
  if (lib && lib.Chart) lib.Chart.defaults.font.family = chartColor('font') || lib.Chart.defaults.font.family;
  const sw = makeSwitcher({ root, model, lib });
  root.addEventListener('click', e => {
    const t = e.target.closest('[data-act]');
    if (!t) return;
    if (t.dataset.act === 'sub' && t.dataset.sub !== sw.current()) { sw.show(t.dataset.sub); screen.sub = t.dataset.sub; }
    if (t.dataset.act === 'jump') { const el = root.querySelector('#' + t.dataset.to); if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' }); }
  });
  sw.show(sub);
  if (!lib || !lib.Chart) root.querySelectorAll('canvas').forEach(cv => { cv.outerHTML = '<p class="fc-muted">차트를 불러오지 못했어요. 인터넷 연결을 확인한 뒤 새로고침해 주세요.</p>'; });
  screen = { view, data, lib, sub };
}

/** 메뉴에 마우스를 잠깐 올리면 셸이 부른다: 데이터·차트 라이브러리·CSS만 미리 받는다(계산은 클릭 뒤) */
export function prefetch() {
  return Promise.all([ensureCss(), loadForecast('share'), loadCharts().catch(() => null)]);
}

/** 셸이 부른다. m = measureNav 결과(숫자를 다 채운 뒤 done) */
export async function render(view, { m } = {}) {
  view.innerHTML = '<div class="fc" data-fc="share"><p class="fc-loading">계산 중이에요…</p></div>';
  const [, data, lib] = await Promise.all([ensureCss(), loadForecast('share'), loadCharts().catch(e => { console.warn(e); return null; })]);
  const sub = (screen && screen.data === data && screen.sub) || 'all';
  paint(view, data, lib, sub);
  setRerender(() => paint(view, screen ? screen.data : data, lib, (screen && screen.sub) || 'all'));
  if (!holidaysHooked) {
    holidaysHooked = true;
    const live = () => screen && screen.view.isConnected && screen.view.querySelector('[data-fc="share"]');
    onHolidays(() => { if (live()) paint(screen.view, screen.data, screen.lib, screen.sub); });
    // 옛 화면에서 바꾼 것을 뒤에서 다시 읽어 바뀌었으면 보던 하위 탭 그대로 다시 그림
    onForecastChange(d => { if (live()) paint(screen.view, d, screen.lib, screen.sub); });
  }
  if (m) m.done();
}
