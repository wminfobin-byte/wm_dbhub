// 이 파일이 하는 일: 옛 대시보드 「데이터 업로드」의 자료 단계(DB 파일·실제 유입 올리기, 파일 지우기, 오래된 데이터 정리)를 순수 함수로 한다(5-1단계).
//   옛 handleFiles·processFile·handleActualInflowFile·removeUploadedFile·removeActualFile·purgeAndPersist와 저장값이 같다(tests/forecast-upload.test.mjs가 옛 함수와 대조).
//   다른 점 하나: 실제 유입 고객 이름(name)은 빈 글로 저장한다(고객 이름은 브라우저 밖으로 나가지 않는다 — 이 키는 data.json으로 동기화됨).
//   DB 행은 IDB 모양(slim 14필드) 그대로 다룬다(15만 행을 펼치지 않음). 입력은 바꾸지 않는다.
// 읽고 쓰는 저장소 키: 없음(돌려주는 puts = db_forecast_idb의 dbData·dbFiles 또는 actualInflowData·actualInflowFiles — 쓰기는 화면이 writeForecast로)
// 부르는 감시 프로그램 파일: 없음
import { shouldExclude, parseExcelDate, formatDate, classifyDBType, classifyMedia, classifyDBGroup, isTimeboard, isSpecialMedia, parseMediaTime, getBatchInfo } from './forecast-core.mjs';
import { retentionCutoff } from './forecast-state.mjs';

/** 엑셀 첫 시트의 줄 배열(옛과 같은 읽기 옵션) */
export function sheetRowsOf(buf, XLSX) {
  const wb = XLSX.read(buf, { type: 'array', cellDates: true });
  return XLSX.utils.sheet_to_json(wb.Sheets[wb.SheetNames[0]], { header: 1, defval: '' });
}

/** 고객관리 DB 줄 → slim 레코드(옛 processFile, fn은 비움) */
export function dbRecordsOf(rows) {
  const out = [];
  for (let i = 1; i < rows.length; i++) {
    const row = rows[i];
    if (!row || !row.length || shouldExclude(row)) continue;
    const inf = parseExcelDate(row[9]), mc = row[19] ? String(row[19]).trim() : '', ck = row[6] ? String(row[6]).trim() : '';
    if (!inf || !ck) continue;
    const tb = isTimeboard(mc), sp = isSpecialMedia(mc), ba = getBatchInfo(inf);
    const ag = row[11] !== undefined && row[11] !== null && row[11] !== '' ? String(row[11]).trim() : '';
    out.push({ ds: formatDate(inf), dw: inf.getDay(), mc, m: classifyMedia(mc), dt: classifyDBType(mc), tb, sp, bh: (tb || sp) ? parseMediaTime(mc) : null, ck,
      bd: ba.batchDate, bp: ba.batchPeriod, bw: new Date(ba.batchDate + 'T00:00:00').getDay(), fn: '', ag });
  }
  return out;
}

/**
 * 옛은 저장할 때 모든 행을 slimRecord(expandRecord(행))로 다시 쓴다(빠진 bd·bp·bw·fn을 채우고 ag를 글로). 같은 모양을 Date 없이 만든다(QA P51-M1).
 */
export function normRow(d) {
  return { ds: d.ds, dw: d.dw, mc: d.mc, m: d.m, dt: d.dt, tb: d.tb, sp: d.sp, bh: d.bh, ck: d.ck, bd: d.bd || d.ds, bp: d.bp || '오전',
    bw: d.bw !== undefined ? d.bw : d.dw, fn: d.fn || '', ag: d.ag !== undefined && d.ag !== null ? String(d.ag) : '' };
}

const cuts = (opt = {}) => {
  const now = opt.now || new Date();
  return { dbCut: retentionCutoff(now, opt.dbWeeks || 12), acCut: retentionCutoff(now, opt.acWeeks || 2) };
};
/** 옛 purgeOldData의 DB 쪽: 보관 기간 밖 행을 빼고, 남은 행이 없는 파일을 목록에서 뺀다 */
function purgeDb(data, files, dbCut) {
  const kept = data.filter(d => d.ds >= dbCut);
  const keep = new Set(); for (const d of kept) if (d.fn) keep.add(d.fn);
  return { data: kept, files: files.filter(f => keep.has(f)) };
}

/**
 * 옛 handleFiles. files = [{fileName, rows}] 또는 [{fileName, error}](읽기 실패), 올린 순서대로.
 * 돌려줌 { puts: {dbData, dbFiles}, added, notice, errors: ['파일명: 메시지'] }
 */
export function mergeDbUploads(raw, files, opt = {}) {
  let data = (raw.dbData || []).map(normRow);
  let list = (raw.dbFiles || []).slice();
  // 옛은 파일마다 (고객키|날짜) → 위치 지도를 새로 만든다(같은 키면 마지막 위치). 같은 결과를 증분으로: 파일이 끝날 때 그 파일 새 행을 더한다
  const at = new Map();
  data.forEach((d, i) => at.set(d.ck + '|' + d.ds, i));
  let added = 0, dc = 0;
  const errors = [];
  for (const f of files) {
    const isRe = list.indexOf(f.fileName) >= 0;
    let recs;
    try {
      if (f.error) throw new Error(f.error);
      recs = dbRecordsOf(f.rows || []);
    } catch (e) { errors.push(f.fileName + ': ' + e.message); continue; }
    const nr = [];
    let patched = 0;
    for (const x of recs) {
      const i = at.get(x.ck + '|' + x.ds);
      if (i !== undefined) {
        if (!data[i].ag && x.ag) { data[i] = { ...data[i], ag: x.ag }; patched++; } // 연령만 빈 칸이면 채움(정리 뒤라 숫자 0은 '0' → 채우지 않음, 옛과 같음)
      } else nr.push({ ...x, fn: f.fileName }); // 같은 파일 안 중복은 둘 다 들어감(옛과 같음)
    }
    if (nr.length) { nr.forEach((x, j) => at.set(x.ck + '|' + x.ds, data.length + j)); data = data.concat(nr); added += nr.length; }
    if (!isRe) list.push(f.fileName);
    if (isRe && patched > 0) dc = -1;
    else if (isRe && patched === 0) dc++;
  }
  const p = purgeDb(data, list, cuts(opt).dbCut);
  const notice = dc === -1 ? '기존 데이터의 연령대 정보가 갱신되었습니다.' : dc > 0 ? dc + '개 파일이 이미 업로드되어 건너뛰었습니다.' : null;
  return { puts: { dbData: p.data, dbFiles: p.files }, added, notice, errors };
}

/** 실제 유입 줄 → 레코드(옛 processActualInflowFile). 고객 이름은 건너뛸지 판단에만 쓰고 빈 글로 둔다 */
export function actualRecordsOf(rows) {
  const out = [];
  const s = v => (v ? String(v).trim() : '');
  for (let i = 1; i < rows.length; i++) {
    const row = rows[i];
    if (!row || row.length < 15) continue;
    const inflowDate = parseExcelDate(row[2]), hasName = !!s(row[3]), code = s(row[14]);
    if (!inflowDate && !hasName && !code) continue;
    const dt = classifyDBType(code);
    out.push({ inflowDate: inflowDate ? formatDate(inflowDate) : '', name: '', ageGroup: s(row[4]), code, brand: s(row[12]), dbType: dt, dbTypeRaw: s(row[13]),
      media: classifyMedia(code), dbGroup: classifyDBGroup(dt), prodType: s(row[15]), region: s(row[11]), tier: s(row[9]) });
  }
  return out;
}

/**
 * CMS 15-1 랜딩DB 목록(감시 프로그램 유입DB_결과.json의 inflow.aoa, 첫 줄 = 머리글) → 실제 유입 기록(2026-12-24 사용자: 센터장 회의 때 분배 전 유입 DB).
 * 칸은 머리글 이름으로 찾는다. 15-1에는 이름·연령대·지역이 없어 빈 글. 유입일은 날짜(YYYY-MM-DD)만 둔다.
 */
export function actualRecordsOf151(aoa) {
  const head = (aoa && aoa[0]) || [], at = n => head.indexOf(n);
  const iD = at('유입일'), iT = at('계열'), iB = at('브랜드'), iY = at('DB타입'), iC = at('코드'), iP = at('제품(코드)타입');
  if (iD < 0 || iC < 0) return [];
  const s = (row, i) => (i >= 0 && row[i] != null ? String(row[i]).trim() : '');
  const out = [];
  for (let i = 1; i < aoa.length; i++) {
    const row = aoa[i];
    if (!Array.isArray(row)) continue;
    const m = /(\d{4})[-./](\d{1,2})[-./](\d{1,2})/.exec(s(row, iD)), code = s(row, iC);
    const inflowDate = m ? m[1] + '-' + m[2].padStart(2, '0') + '-' + m[3].padStart(2, '0') : '';
    if (!inflowDate && !code) continue;
    const dt = classifyDBType(code);
    out.push({ inflowDate, name: '', ageGroup: '', code, brand: s(row, iB), dbType: dt, dbTypeRaw: s(row, iY),
      media: classifyMedia(code), dbGroup: classifyDBGroup(dt), prodType: s(row, iP), region: '', tier: s(row, iT) });
  }
  return out;
}

/** 옛 handleActualInflowFile(덮어쓰기). 정리 뒤 남은 행이 없으면 파일 목록도 비움 */
export function putActualUpload(raw, fileName, records, opt = {}) {
  const { acCut } = cuts(opt);
  const data = records.filter(d => d.inflowDate >= acCut);
  return { puts: { actualInflowData: data, actualInflowFiles: data.length ? [fileName] : [] }, count: records.length };
}

/** 옛 removeUploadedFile: 그 파일 행과 목록 이름을 뺀다(정리는 하지 않음) */
export function removeDbFile(raw, fileName) {
  const files = (raw.dbFiles || []).slice();
  const i = files.indexOf(fileName);
  if (i >= 0) files.splice(i, 1);
  return { puts: { dbData: (raw.dbData || []).map(normRow).filter(d => d.fn !== fileName), dbFiles: files } };
}

/** 옛 removeActualFile: 덮어쓰기형이라 자료 전체를 비운다 */
export function removeActual(raw, idx) {
  const files = (raw.actualInflowFiles || []).slice();
  files.splice(idx, 1);
  return { puts: { actualInflowData: [], actualInflowFiles: files } };
}

/** 옛 purgeAndPersist([오래된 데이터 정리]). 지운 게 있을 때만 네 키를 쓴다 */
export function purgeAll(raw, opt = {}) {
  const { dbCut, acCut } = cuts(opt);
  const db = purgeDb((raw.dbData || []).map(normRow), raw.dbFiles || [], dbCut);
  const ac = (raw.actualInflowData || []).filter(d => d.inflowDate >= acCut);
  const dbRem = (raw.dbData || []).length - db.data.length, acRem = (raw.actualInflowData || []).length - ac.length;
  if (!dbRem && !acRem) return { puts: {}, dbRem, acRem };
  return { puts: { dbData: db.data, dbFiles: db.files, actualInflowData: ac, actualInflowFiles: ac.length ? (raw.actualInflowFiles || []).slice() : [] }, dbRem, acRem };
}

/** 옛 업로드 창 요약 줄과 파일 목록 머리(마지막 데이터 날) */
export function summaryOf(raw, predCutoff) {
  const data = raw.dbData || [];
  const days = new Set();
  let lastDs = '';
  for (const d of data) { days.add(d.ds); if (d.ds > lastDs) lastDs = d.ds; } // 옛 predFullLastDs와 같음
  const dk = [...days].sort();
  const text = data.length ? '총 ' + data.length.toLocaleString() + '건 | ' + dk[0] + ' ~ ' + dk[dk.length - 1] + ' (' + dk.length + '일)' + (predCutoff ? ' · 예상은 ' + predCutoff + '까지 사용' : '') : '';
  return { files: (raw.dbFiles || []).length, lastDs, total: data.length, first: dk[0] || '', last: dk[dk.length - 1] || '', days: dk.length, text };
}
