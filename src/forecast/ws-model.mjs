// 이 파일이 하는 일: 옛 근무현황 셀 모델(종합현황·근무일정 표 — 엑셀 다운로드와 같은 모델)을 허브 클래스 표로 그린다.
//   옛 wsModelHTML은 칸마다 인라인 style을 썼다. 여기서는 색·굵기·정렬·테두리를 클래스로(색은 tokens.css --ws-*),
//   열 너비·행 높이·고정 열 위치는 layout 숫자로 돌려주고 화면이 그린 뒤 넣는다(HTML에 style을 쓰지 않음).
//   칸 글자는 옛 wsDisp(엔진) 그대로. 클릭 칸은 data-act(화면 위임 하나가 받음).
// 읽고 쓰는 저장소 키: 없음
// 부르는 감시 프로그램 파일: 없음
import { attrJson } from './sanitize.mjs';

/** 옛 WS_C 값(엑셀 RGB) → 클래스 이름(--ws-<이름>). 옛 키를 소문자-하이픈으로 */
export const WS_COLOR_NAME = {
  '203864': 'hdr', 'AFABAB': 'gray', 'DAE3F3': 'hol', 'F8CBAD': 'sat', '44546A': 'wk-s', '7F7F7F': 'wk-g', '333F50': 'dcol', 'E2F0D9': 'green',
  'FFFF00': 'yellow', '8FAADC': 'total', 'C5E0B4': 'half', 'FFC000': 'half-abs', '00B0F0': 'blue', 'FF0000': 'red', 'C39BE1': 'purple', 'FFFFFF': 'white',
};
// 옛 글씨 크기(엑셀 pt) 중 기본(9 = 12px)이 아닌 것. forecast.css .ws-sz-<pt>
const SIZES = [11];
const ALIGN = { center: 'c', left: 'l', right: 'r' };
const BORDER = { none: 'ws-bd-n', hdrL: 'ws-bd-l', hdrM: 'ws-bd-m', hdrR: 'ws-bd-r' };
const esc = s => String(s == null ? '' : s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

/** 옛 wsModelHTML의 크기 계산: 열 = w*8+5px, 행 = (ht||16.5)*1.333px, 고정 열 left = 앞 열 너비 누적. 숨김 행·열은 뺀다. stickyLeft 키 = 보이는 열 순번 */
export function wsLayout(model) {
  const vis = [];
  model.cols.forEach((c, i) => { if (!c.hidden) vis.push(i); });
  const px = model.cols.map(c => Math.round(c.w * 8 + 5));
  const left = {};
  let acc = 0;
  for (let i = 0; i < (model.stickyCols || 0); i++) { left[i] = acc; acc += px[i]; }
  const stickyLeft = {};
  vis.forEach((ci, pos) => { if (left[ci] !== undefined) stickyLeft[pos] = left[ci]; });
  const rowPx = model.rows.filter(r => !r.hidden).map(r => Math.round((r.ht || 16.5) * 1.333));
  const colPx = vis.map(i => px[i]);
  return { colPx, rowPx, stickyLeft, width: colPx.reduce((a, b) => a + b, 0) };
}

/**
 * model = 옛 셀 모델 {cols, rows, stickyCols}, disp = 엔진 wsDisp(칸 → 글자).
 * 돌려줌 { html, layout, unknown } — unknown = 대응 클래스가 없는 색·크기·정렬(테스트가 0인지 봄)
 */
export function renderWsModel(model, { disp }) {
  const unknown = [];
  const layout = wsLayout(model);
  const vis = [];
  model.cols.forEach((c, i) => { if (!c.hidden) vis.push(i); });
  const sticky = new Set(Object.keys(layout.stickyLeft).map(Number));
  const color = (kind, v) => {
    const n = WS_COLOR_NAME[String(v).toUpperCase()];
    if (!n) { unknown.push(`${kind} ${v}`); return null; }
    return `ws-${kind}-${n}`;
  };
  let h = `<table class="ws-x"><colgroup>${vis.map(() => '<col>').join('')}</colgroup>`;
  for (const r of model.rows) {
    if (r.hidden) continue;
    h += `<tr${r.hdr ? ' class="ws-hdr"' : ''}>`;
    vis.forEach((ci, pos) => {
      const sp = (r.cells && r.cells[ci]) || { v: '', bd: 'none' };
      const cls = [];
      let at = '';
      if (sp.bd) { if (BORDER[sp.bd]) cls.push(BORDER[sp.bd]); else unknown.push('bd ' + sp.bd); }
      if (sp.fill) { const c = color('f', sp.fill); if (c) cls.push(c); }
      if (sp.bold) cls.push('ws-b');
      if (sp.color) { const c = color('c', sp.color); if (c) cls.push(c); }
      if (sp.sz && sp.sz !== 9) { if (SIZES.includes(sp.sz)) cls.push('ws-sz-' + sp.sz); else unknown.push('sz ' + sp.sz); }
      const al = sp.h === undefined ? 'center' : (sp.h || (typeof sp.v === 'number' ? 'right' : 'left'));
      if (ALIGN[al]) cls.push('ws-al-' + ALIGN[al]); else unknown.push('h ' + al);
      if (sp.wrap) cls.push('ws-wrap');
      if (sticky.has(pos)) { cls.push('ws-st'); if (!sp.fill) cls.push('ws-f-white'); }
      if (sp.attrs) { cls.push('ws-tg'); at += ` data-act="wsCellToggle" data-on="click" data-args='${attrJson([sp.attrs.ds, sp.attrs.nm])}' title="클릭: 출근(1.0) ↔ 해제"`; }
      if (sp.ov) cls.push('ws-ov');
      if (sp.hd) { cls.push('ws-hd'); at += ` data-act="wsToggleHoliday" data-on="click" data-args='${attrJson([sp.hd])}' title="클릭: 휴일(공휴일) 지정 ↔ 해제"`; }
      h += `<td${cls.length ? ` class="${cls.join(' ')}"` : ''}${at}>${esc(disp(sp))}</td>`;
    });
    h += '</tr>';
  }
  return { html: h + '</table>', layout, unknown };
}

/** 그린 표에 layout 숫자를 넣는다(화면이 innerHTML 뒤에 부름). 표 너비·열 너비·행 높이·고정 열 left */
export function applyWsLayout(table, layout) {
  table.style.width = layout.width + 'px';
  table.style.minWidth = layout.width + 'px';
  table.querySelectorAll('col').forEach((c, i) => { c.style.width = layout.colPx[i] + 'px'; });
  table.querySelectorAll('tr').forEach((tr, y) => {
    tr.style.height = layout.rowPx[y] + 'px';
    for (const [pos, px] of Object.entries(layout.stickyLeft)) { const td = tr.children[pos]; if (td) td.style.left = px + 'px'; }
  });
}
