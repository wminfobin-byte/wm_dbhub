// 이 파일이 하는 일: 네이버 부킹 파일(네이버_부킹_현황_*.xlsx)을 읽는 곳 하나. 타임보드(월별 부킹현황)·스페셜(스페셜DA) 두 시트에서
//   since 이후 슬롯과 시간대별 정가표(타임보드·스페셜, 모든 달)를 돌려준다. 판정 규칙은 옛 예상 엔진 bkParseSheet·bkClassify와 같다
//   (엔진은 218KB라 목표 화면이 받지 않게 규칙만 옮김, tests/booking-file.test.mjs가 엔진과 같은지 본다).
// 읽고 쓰는 저장소 키: 없음 / 부르는 감시 프로그램 파일: 없음(감시 프로그램이 공용폴더에 둔 booking-latest.xlsx를 부르는 쪽이 넘겨줌)

const TB_SHEET = '월별 부킹현황', SP_SHEET = '스페셜DA';
const FREE_RATE = 0.5, LIST_RATE = 0.7;
const fn = v => (typeof v === 'number' && !isNaN(v) ? v.toLocaleString() : v);
const pad = n => String(n).padStart(2, '0');

function dsOf(XLSX, v) {
  if (typeof v !== 'number') return null;
  const p = XLSX.SSF.parse_date_code(v);
  return p && p.y > 2000 ? p.y + '-' + pad(p.m) + '-' + pad(p.d) : null;
}
const num = c => (c && typeof c.v === 'number' ? c.v : 0);
function rowsOf(XLSX, ws) {
  const R = {};
  for (const k of Object.keys(ws)) { if (k.charAt(0) === '!') continue; const a = XLSX.utils.decode_cell(k); (R[a.r] || (R[a.r] = {}))[a.c] = ws[k]; }
  return R;
}
const isBox = b => { const t = /^(medium|thick)$/; return !!b && t.test(b.left || '') && t.test(b.top || '') && t.test(b.right || ''); };

/** 옛 bkClassify와 같은 판정. cost는 빼고(광고비는 slot-cost.mjs 하나에서) */
function classify(kind, ds, h, cell, wk, we, box, isHol) {
  const v = cell.v, note = cell.c ? cell.c.map(x => x.t || '').join('\n').replace(/\s+/g, ' ').trim() : '';
  const hol = isHol(ds), dayLp = hol ? we : wk;
  const s = { kind, date: ds, hour: h, cellAmount: v, note, cls: '', listPrice: dayLp, discountPct: null, check: false, why: '' };
  let pm;
  if (v < 100) { s.cls = '무상'; if (!dayLp) { s.check = true; s.why = (hol ? '주말' : '평일') + ' 정가 없음'; } }
  else if ((pm = note.match(/미판\s*(\d+)\s*%/))) {
    s.cls = '미판'; s.discountPct = +pm[1];
    if (v === wk || v === we) { s.check = true; s.why = '미판인데 정가 금액'; }
    else if (dayLp && Math.abs(v - dayLp * (1 - s.discountPct / 100)) > 1) { s.check = true; s.why = '메모 ' + s.discountPct + '%와 금액 불일치 (정가 ' + fn(dayLp) + ')'; }
  } else if (/프로모션|보상/.test(note)) { s.cls = '특수'; s.check = true; s.why = '특수 — 금액 직접 입력'; }
  else if (box) { s.cls = '미판'; if (v === wk || v === we) { s.check = true; s.why = '박스(미판)인데 정가 금액'; } }
  else {
    s.cls = '정가';
    if (v === wk) s.listPrice = wk; else if (v === we) s.listPrice = we;
    else { s.check = true; s.why = '정가표(' + fn(dayLp) + ')와 다른 금액 — 정가표 기준'; }
    if (!s.listPrice) { s.check = true; s.why = '정가표 없음'; }
  }
  return s;
}

function parseSheet(XLSX, ws, kind, since, borderOf, warns, isHol, rates) {
  const R = rowsOf(XLSX, ws), out = [];
  const c0 = kind === 'tb' ? 34 : 3, c1 = kind === 'tb' ? 64 : 33;
  for (const r of Object.keys(R).map(Number).sort((a, b) => a - b)) {
    const row = R[r];
    let hdr;
    if (kind === 'tb') { const t = row[34]; if (!t || typeof t.v !== 'string' || !/^\s*\d{1,2}월/.test(t.v)) continue; hdr = r + 1; }
    else { const a = row[0]; if (!a || a.v !== '날짜/시간') continue; hdr = r; }
    const H = R[hdr] || {}, dates = {};
    let first = null;
    for (let c = c0; c <= c1; c++) { const ds = H[c] ? dsOf(XLSX, H[c].v) : null; if (ds) { dates[c] = ds; if (!first) first = ds; } }
    if (!first) continue;
    const card = { weekday: [], weekend: [] };
    for (let h = 0; h < 24; h++) {
      const hr = R[hdr + 1 + h] || {}, wk = num(hr[1]), we = hr[2] ? num(hr[2]) : wk;
      card.weekday.push(wk); card.weekend.push(we);
      for (const cs of Object.keys(dates)) {
        const c = +cs, ds = dates[c];
        if (ds < since) continue;
        const cell = hr[c];
        if (!cell) continue;
        if (typeof cell.v === 'string') { if (cell.v.trim()) warns.push(ds + ' ' + h + '시 ' + (kind === 'tb' ? 'TB' : 'SP') + ' 텍스트 칸 건너뜀: ' + cell.v.trim()); continue; }
        if (typeof cell.v !== 'number' || !cell.v) continue;
        const box = kind === 'tb' && borderOf ? isBox(borderOf(XLSX.utils.encode_cell({ r: hdr + 1 + h, c }))) : false;
        out.push(classify(kind, ds, h, cell, wk, we, box, isHol));
      }
    }
    rates[kind][first.slice(0, 7)] = card;
  }
  return out;
}

/** 옛 bkReadBorders: 칸 주소 → 테두리 {left, top, right, bottom} */
async function readBorders(JSZip, buf, sheetName) {
  const zip = await JSZip.loadAsync(buf);
  const wbx = await zip.file('xl/workbook.xml').async('string'), rels = await zip.file('xl/_rels/workbook.xml.rels').async('string');
  const sh = (wbx.match(/<sheet\s[^>]*>/g) || []).find(t => t.indexOf('name="' + sheetName + '"') >= 0);
  if (!sh) return null;
  const rid = sh.match(/r:id="([^"]+)"/)[1];
  const rel = (rels.match(/<Relationship\s[^>]*>/g) || []).find(t => t.indexOf('Id="' + rid + '"') >= 0);
  if (!rel) return null;
  const target = rel.match(/Target="([^"]+)"/)[1].replace(/^\/?(xl\/)?/, '');
  const xml = await zip.file('xl/' + target).async('string');
  const sheetStyle = {}, re = /<c\s([^>]*?)\/?>/g;
  let m;
  while ((m = re.exec(xml))) { const r = m[1].match(/\br="([A-Z]+\d+)"/), s = m[1].match(/\bs="(\d+)"/); if (r && s) sheetStyle[r[1]] = +s[1]; }
  const sx = await zip.file('xl/styles.xml').async('string');
  const borders = [], bm = sx.match(/<borders\b[^>]*>([\s\S]*?)<\/borders>/);
  if (bm) {
    const rb = /<border\b([^>]*?)(\/>|>([\s\S]*?)<\/border>)/g;
    while ((m = rb.exec(bm[1]))) {
      const inner = m[3] || '', o = {};
      for (const k of ['left', 'top', 'right', 'bottom']) { const mm = inner.match(new RegExp('<' + k + '\\b([^>]*)')); const st = mm && mm[1].match(/style="([^"]+)"/); o[k] = st ? st[1] : ''; }
      borders.push(o);
    }
  }
  const xfs = [], xm = sx.match(/<cellXfs\b[^>]*>([\s\S]*?)<\/cellXfs>/);
  if (xm) { const rx = /<xf\b([^>]*)/g; while ((m = rx.exec(xm[1]))) { const b = m[1].match(/borderId="(\d+)"/); xfs.push(borders[b ? +b[1] : 0] || {}); } }
  return ref => xfs[sheetStyle[ref] || 0] || {};
}

/**
 * buf = ArrayBuffer, libs = { XLSX, JSZip }, isHoliday(ds) = 공휴일(토·일은 여기서 봄), since = 'YYYY-MM-DD'(이날 이후 슬롯만).
 * 돌려줌: { slots: [{kind, date, hour, cls, listPrice, cellAmount, discountPct, note, check, why}], rates: {tb: {ym: card}, sp: {ym: card}}, warnings,
 *   bordersOk: 타임보드 테두리를 읽었나(못 읽으면 메모 없는 박스 미판이 정가로 잡히므로 저절로 반영하지 않는다, QA T2 I-1) }
 */
export async function parseBookingFile(buf, { XLSX, JSZip, isHoliday = () => false, since = '' } = {}) {
  const isHol = ds => { const d = new Date(ds + 'T00:00:00').getDay(); return d === 0 || d === 6 || !!isHoliday(ds); };
  const wb = XLSX.read(buf, { type: 'array', sheets: [TB_SHEET, SP_SHEET], cellFormula: false, cellHTML: false, cellText: false, cellStyles: false });
  const warnings = [], rates = { tb: {}, sp: {} };
  let slots = [], bordersOk = true;
  if (wb.Sheets[TB_SHEET]) {
    let borderOf = null;
    try { borderOf = await readBorders(JSZip, buf, TB_SHEET); } catch { bordersOk = false; warnings.push('테두리(미판 박스)를 읽지 못함 — 메모 없는 미판은 정가로 잡힐 수 있음'); }
    if (!borderOf) bordersOk = false;
    slots = slots.concat(parseSheet(XLSX, wb.Sheets[TB_SHEET], 'tb', since, borderOf, warnings, isHol, rates));
  } else warnings.push('"' + TB_SHEET + '" 시트를 찾을 수 없음');
  if (wb.Sheets[SP_SHEET]) slots = slots.concat(parseSheet(XLSX, wb.Sheets[SP_SHEET], 'sp', since, null, warnings, isHol, rates));
  else warnings.push('"' + SP_SHEET + '" 시트를 찾을 수 없음');
  slots.sort((a, b) => (a.date < b.date ? -1 : a.date > b.date ? 1 : a.hour - b.hour || (a.kind < b.kind ? 1 : -1)));
  return { slots, rates, warnings, bordersOk };
}
