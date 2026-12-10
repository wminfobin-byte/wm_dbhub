// 이 파일이 하는 일: DB 유입 예상의 공통 계산 — 매체 코드 분류, 저장 행 펼치기·줄이기, 날짜, 공휴일, 예상에 쓸 행 고르기. 옛 wmdbpick 함수와 같은 답(tests/forecast-core.test.mjs).
// 읽고 쓰는 저장소 키: 없음(순수 함수)
// 부르는 감시 프로그램 파일: 없음

export const DB_TYPES = ['영어', '일본어', '중국어', '스페인어', '프랑스어', '톡이즈'];
export const SEC_LANG_TYPES = ['일본어', '중국어', '스페인어', '프랑스어'];
export const MEDIA_TYPES = ['GFA', '카카오', '메타', 'GDN', '당근', '일반'];
export const WEEK_ORDER = [6, 0, 1, 2, 3, 4, 5];
export const WEEK_LABELS = ['토', '일', '월', '화', '수', '목', '금'];
export const DAY_NAMES = ['일', '월', '화', '수', '목', '금', '토'];
export const AGE_GROUPS = ['00대', '10대', '20대', '30대', '40대', '50대', '60대 이상', '미상'];

// ---------- 분류 ----------
export function classifyDBType(mc) {
  if (!mc) return '영어';
  const c = mc.toLowerCase();
  if (c.includes('talkis')) return '톡이즈';
  if (c.includes('jhp') || c.includes('japer')) return '일본어';
  if (c.includes('chp') || c.includes('chn') || c.includes('cnper')) return '중국어';
  if (c.includes('shp') || c.includes('esper')) return '스페인어';
  if (c.includes('fhp') || c.includes('frper')) return '프랑스어';
  return '영어';
}
export function classifyDBGroup(dt) {
  if (dt === '톡이즈') return '톡이즈';
  if (SEC_LANG_TYPES.indexOf(dt) >= 0) return '제2외국어';
  return '영어';
}
export function classifyMedia(mc) {
  if (!mc) return '일반';
  const c = mc.toLowerCase();
  if (c.includes('naver_tb')) return '타임보드';
  if (c.includes('naver_sp')) return '스페셜';
  if (c.includes('gfa')) return 'GFA';
  if (c.includes('kakao')) return '카카오';
  if (c.includes('facebook') || c.includes('insta') || c.includes('meta')) return '메타';
  if (c.includes('gdn')) return 'GDN';
  if (c.includes('daan')) return '당근';
  return '일반';
}
export function isTimeboard(mc) { return mc && mc.toLowerCase().includes('naver_tb'); }
export function isSpecialMedia(mc) { return mc && mc.toLowerCase().includes('naver_sp'); }
/** row = 엑셀 한 줄 배열(H=7 OB명, P=15 DB정보, T=19 매체 코드) */
export function shouldExclude(row) {
  const ob = row[7] ? String(row[7]) : '', dbInfo = row[15] ? String(row[15]).trim() : '', mc = row[19] ? String(row[19]).trim() : '';
  if (!mc || ob.includes('관리자') || dbInfo.includes('IN') || dbInfo.includes('재콜')) return true;
  if (dbInfo !== '' && dbInfo !== '(재분배)') return true;
  const cl = mc.toLowerCase();
  return cl.includes('callback') || cl.includes('tv_b') || cl.includes('_h_');
}
export function parseMediaTime(mc) {
  if (!mc) return null;
  const m = mc.match(/(\d{1,2})(AM|PM)$/i);
  if (!m) return null;
  let h = parseInt(m[1]); const p = m[2].toUpperCase();
  if (p === 'PM' && h !== 12) h += 12;
  if (p === 'AM' && h === 12) h = 0;
  return h;
}
export function formatHour(h) {
  if (h === null || h === undefined) return '미상';
  const p = h < 12 ? 'AM' : 'PM'; const d = h === 0 ? 12 : h > 12 ? h - 12 : h;
  return d + p;
}
/** naver_tb_tw_1AM → tw, 그 밖은 첫 토막 */
export function extractPackage(mc) {
  if (!mc) return 'unknown';
  const c = mc.toLowerCase();
  const m = c.match(/naver_(?:tb|sp)_([^_]+)/i);
  if (m) return m[1];
  return c.split('_')[0] || 'unknown';
}
export function classifyPackage(mc, dbType) {
  if (dbType === '톡이즈') return '톡이즈';
  if (mc && /(^|_)tw/i.test(mc)) return '더위크';
  if (SEC_LANG_TYPES.indexOf(dbType) >= 0) return dbType;
  return '결합';
}
export function classifyAgeGroup(raw) {
  if (raw === null || raw === undefined || raw === '') return '미상';
  const s = String(raw).trim();
  if (s === '') return '미상';
  const n = parseInt(s);
  if (isNaN(n)) return '미상';
  if (n >= 60) return '60대 이상';
  if (n >= 50) return '50대';
  if (n >= 40) return '40대';
  if (n >= 30) return '30대';
  if (n >= 20) return '20대';
  if (n >= 10) return '10대';
  return '00대';
}

// ---------- 저장 행 ----------
/** 저장 모양(IDB dbData·data.json) → 계산용 행 */
export function expandRecord(d) {
  return { inflowDate: new Date(d.ds + 'T00:00:00'), dateStr: d.ds, dayOfWeek: d.dw, mediaCode: d.mc, media: d.m, dbType: d.dt, dbGroup: classifyDBGroup(d.dt),
    isTimeboard: d.tb, isSpecial: d.sp, broadcastHour: d.bh, customerKey: d.ck, batchDate: d.bd || d.ds, batchPeriod: d.bp || '오전',
    batchDayOfWeek: d.bw !== undefined ? d.bw : d.dw, fileName: d.fn || '', age: d.ag !== undefined && d.ag !== null ? String(d.ag) : '' };
}
export function slimRecord(d) {
  return { ds: d.dateStr, dw: d.dayOfWeek, mc: d.mediaCode, m: d.media, dt: d.dbType, tb: d.isTimeboard, sp: d.isSpecial, bh: d.broadcastHour, ck: d.customerKey,
    bd: d.batchDate, bp: d.batchPeriod, bw: d.batchDayOfWeek, fn: d.fileName || '', ag: d.age !== undefined && d.age !== null ? String(d.age) : '' };
}

// ---------- 날짜 ----------
export function formatDate(d) {
  if (!d) return '';
  return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
}
export function parseExcelDate(v) {
  if (!v) return null;
  if (v instanceof Date && !isNaN(v.getTime())) return v;
  if (typeof v === 'number') return new Date((v - 25569) * 86400 * 1000);
  if (typeof v === 'string') { const d = new Date(v); return isNaN(d.getTime()) ? null : d; }
  return null;
}
/** 유입 시각 → 분배 배치(옛 getBatchInfo): 10:00~14:14 당일 오후, 14:15부터 다음날 오전, 그 전은 당일 오전 */
export function getBatchInfo(dt) {
  const t = dt.getHours() * 60 + dt.getMinutes();
  if (t >= 600 && t < 855) return { batchDate: formatDate(dt), batchPeriod: '오후' };
  if (t >= 855) { const n = new Date(dt); n.setDate(n.getDate() + 1); return { batchDate: formatDate(n), batchPeriod: '오전' }; }
  return { batchDate: formatDate(dt), batchPeriod: '오전' };
}
/** 토요일 시작 주의 토요일 날짜 */
export function getWeekStart(ds) {
  const d = new Date(ds + 'T00:00:00'), dw = d.getDay(), df = dw === 6 ? 0 : dw + 1;
  const s = new Date(d); s.setDate(d.getDate() - df);
  return formatDate(s);
}
export function addDays(ds, n) { const d = new Date(ds + 'T00:00:00'); d.setDate(d.getDate() + n); return formatDate(d); }
export function round5(v) { return Math.round(v / 5) * 5; }
export function removeOutliers(arr) {
  if (arr.length < 3) return arr;
  const sorted = arr.slice().sort((a, b) => a - b);
  const median = sorted[Math.floor(sorted.length / 2)];
  if (median === 0) return arr;
  const filtered = arr.filter(v => v >= median * 0.5);
  return filtered.length >= 2 ? filtered : arr;
}
/** EMA(α 0.35)에 기울기를 0.6/0.4로 섞고 5 단위로 */
export function smartPredict(wv) {
  wv = removeOutliers(wv);
  if (!wv.length) return 0;
  if (wv.length === 1) return round5(wv[0]);
  const n = wv.length, a = 0.35; let ew = wv[0];
  for (let i = 1; i < n; i++) ew = a * wv[i] + (1 - a) * ew;
  let sx = 0, sy = 0, sxy = 0, sx2 = 0;
  for (let i = 0; i < n; i++) { sx += i; sy += wv[i]; sxy += i * wv[i]; sx2 += i * i; }
  const dn = n * sx2 - sx * sx, sl = dn ? (n * sxy - sx * sy) / dn : 0;
  return Math.max(0, round5(0.6 * ew + 0.4 * (ew + sl)));
}

// ---------- 공휴일 ----------
// 아래 목록은 옛 wmdbpick/index.html KR_HOLIDAYS를 그대로 옮긴 것(테스트가 같은지 본다). 공용 파일(wm_worklog holidays.json)이 오면 adoptShared로 고친다.
export const KR_HOLIDAYS = Object.freeze([
    // 2024
    '2024-01-01','2024-02-09','2024-02-10','2024-02-11','2024-02-12','2024-03-01','2024-04-10','2024-05-01','2024-05-05','2024-05-06','2024-05-15','2024-06-06','2024-08-15','2024-09-16','2024-09-17','2024-09-18','2024-10-01','2024-10-03','2024-10-09','2024-12-25',
    // 2025
    '2025-01-01','2025-01-27','2025-01-28','2025-01-29','2025-01-30','2025-03-01','2025-03-03','2025-05-01','2025-05-05','2025-05-06','2025-06-03','2025-06-06','2025-08-15','2025-10-03','2025-10-05','2025-10-06','2025-10-07','2025-10-08','2025-10-09','2025-12-25',
    // 2026 — 설날 2/16~18, 추석 9/24~26(토요일 겹침 → 대체공휴일 없음), 대체공휴일(3/2·5/25·8/17·10/5), 지방선거일(6/3), 제헌절(7/17·재지정) 포함
    '2026-01-01','2026-02-16','2026-02-17','2026-02-18','2026-03-01','2026-03-02','2026-05-01','2026-05-05','2026-05-24','2026-05-25','2026-06-03','2026-06-06','2026-07-17','2026-08-15','2026-08-17','2026-09-24','2026-09-25','2026-09-26','2026-10-03','2026-10-05','2026-10-09','2026-12-25',
    // 2027 — 설날 2/5~7(일요일 겹침 → 대체 2/8), 추석 9/14~16(주말 안 겹침 → 대체 없음), 대체공휴일(2/8·8/16·10/4·10/11·12/27), 제헌절(7/17·재지정) 포함
    '2027-01-01','2027-02-05','2027-02-06','2027-02-07','2027-02-08','2027-03-01','2027-05-01','2027-05-05','2027-05-13','2027-06-06','2027-07-17','2027-08-15','2027-08-16','2027-09-14','2027-09-15','2027-09-16','2027-10-03','2027-10-04','2027-10-09','2027-10-11','2027-12-25','2027-12-27'
]);

export function makeHolidays(dates) {
  const set = new Set(dates);
  return {
    set,
    version: 0,
    has: ds => set.has(ds),
    /** 유입일이 평일(월~금) 공휴일인지 */
    recInflowHoli: d => d.dayOfWeek >= 1 && d.dayOfWeek <= 5 && set.has(d.dateStr),
    /** 배치일이 평일 공휴일인지 */
    recBatchHoli: d => d.batchDayOfWeek >= 1 && d.batchDayOfWeek <= 5 && set.has(d.batchDate),
    isWeekendOrHoliday(ds) { const dow = new Date(ds + 'T00:00:00').getDay(); return dow === 0 || dow === 6 || set.has(ds); },
  };
}
/** 공용 파일이 가진 해는 공용이 정답: 그 해의 기존 날짜 중 공용에 없는 날은 빼고, 새 날은 더한다. 바뀐 날 목록(뺀 날은 '-' 접두) */
export function adoptShared(h, ds) {
  const want = new Set(ds), yrs = new Set(ds.map(d => d.slice(0, 4))), changed = [];
  Array.from(h.set).forEach(d => { if (yrs.has(d.slice(0, 4)) && !want.has(d)) { h.set.delete(d); changed.push('-' + d); } });
  ds.forEach(d => { if (!h.set.has(d)) { h.set.add(d); changed.push(d); } });
  if (changed.length) h.version++;
  return changed;
}

// ---------- 예상에 쓰는 행 ----------
/** 일일 보정(week) = 어제까지 / 차주 = predCutoff까지(''=전체), 마지막 날 빼기면 그 전날까지. 고른 행이 없으면 전체. */
export function effectiveCutoff(rowsFull, { predMode, predCutoff = '', predDropLast, today }) {
  if (predMode === 'week') return addDays(today, -1);
  if (predDropLast) {
    let L = ''; for (const r of rowsFull) if (r.dateStr > L) L = r.dateStr;
    const a = predCutoff && predCutoff < L ? predCutoff : L;
    return a ? addDays(a, -1) : predCutoff;
  }
  return predCutoff;
}
export function effectiveRows(rowsFull, opts) {
  const c = effectiveCutoff(rowsFull, opts);
  const rows = c ? rowsFull.filter(d => d.dateStr <= c) : rowsFull;
  return rows.length ? rows : rowsFull;
}
