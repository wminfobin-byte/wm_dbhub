// 이 파일이 하는 일: 저장된 예상 데이터(data.json payload, IndexedDB 키)를 옛 대시보드 전역과 같은 이름·같은 규칙의 상태로 바꾼다.
//   옛 loadFromJSON(payload)·loadFromStorage(IDB)의 대입 규칙을 그대로 옮겼다. 저장은 하지 않는다.
// 읽고 쓰는 저장소 키: 없음(받은 값만 바꿈)
// 부르는 감시 프로그램 파일: 없음
import { expandRecord, formatDate } from './forecast-core.mjs';

// 같은 원본 배열은 한 번만 펼친다(메뉴가 키를 더 읽어 상태를 다시 만들어도 펼친 행은 같은 배열 → 화면 메모가 이어짐)
const expanded = new WeakMap();
function expandAll(arr) {
  let out = expanded.get(arr);
  if (!out) { out = arr.map(expandRecord); expanded.set(arr, out); }
  return out;
}

const MANUAL_DEFAULT = () => ({ 영어: { level: 0, offset: 0 }, 일본어: { level: 0, offset: 0 }, 중국어: { level: 0, offset: 0 }, 스페인어: { level: 0, offset: 0 }, 프랑스어: { level: 0, offset: 0 }, 톡이즈: { level: 0, offset: 0 } });
const WEEKADJ_DEFAULT = () => ({ ratioOn: true, strength: 50, hold: {} });

/** ForecastState = 옛 전역 이름 그대로(엔진 env). 없는 키는 엔진이 옛 처음 값을 쓴다. */
function base() {
  return { allDataFull: [], uploadedFiles: [], predMode: 'next', predCutoff: '', predDropLast: false, weekAdj: WEEKADJ_DEFAULT(), manualAdjust: MANUAL_DEFAULT() };
}

/** data.json payload → 상태 (옛 loadFromJSON 대입 규칙) */
export function stateFromPayload(p) {
  const s = base();
  s.allDataFull = p.dbData ? expandAll(p.dbData) : [];
  s.uploadedFiles = p.dbFiles || [];
  if (p.predCutoff !== undefined) s.predCutoff = p.predCutoff || '';
  if (p.predMode) s.predMode = p.predMode === 'week' ? 'week' : 'next';
  if (p.predDropLast !== undefined) s.predDropLast = !!p.predDropLast;
  if (p.weekAdj) s.weekAdj = Object.assign(WEEKADJ_DEFAULT(), p.weekAdj);
  for (const k of ['schedules', 'attendanceData', 'attendanceFiles', 'attendanceMonth', 'actualInflowData', 'actualInflowFiles',
    'wsManagers', 'wsOverrides', 'wsCenters', 'wsHoliExtra', 'wsRoster', 'wsMgrDir', 'wsAttArchive', 'wsHist']) if (p[k]) s[k] = p[k];
  if (p.manualAdjust) s.manualAdjust = Object.assign(MANUAL_DEFAULT(), p.manualAdjust);
  if (p.yesangLearn !== undefined) s.yesangLearn = p.yesangLearn;
  // 영업일 토글은 허브가 같이 올림(2026-12-10 공유). 원격에 있을 때만(없으면 overlayPayload가 이 PC 값을 둠)
  if (Array.isArray(p.workingDays) && p.workingDays.length === 7) s.workingDayToggle = p.workingDays;
  if (p.holidayClosed && typeof p.holidayClosed === 'object' && !Array.isArray(p.holidayClosed)) s.holidayClosed = p.holidayClosed;
  return s;
}

/** 옛 tierConfig 이전 규칙(W/E/N → A/B/C, H 등은 버림) */
function migrateTierConfig(tc) {
  if (!tc || !tc.groups) return tc;
  const keyMap = { W: 'A', E: 'B', N: 'C', A: 'A', B: 'B', C: 'C', D: 'D' };
  const migrated = {};
  Object.keys(tc.groups).forEach(oldK => {
    const newK = keyMap[oldK];
    if (!newK) return;
    const old = tc.groups[oldK] || {};
    const basis = [0, 0, 0, 0, 0, 0];
    (old.tiers || []).forEach((t, i) => { if (t >= 0 && t <= 5) basis[t] = (old.basis || [])[i] || 0; });
    migrated[newK] = { tiers: [0, 1, 2, 3, 4, 5], basis };
  });
  ['A', 'B', 'C', 'D'].forEach(k => { if (!migrated[k]) migrated[k] = { tiers: [0, 1, 2, 3, 4, 5], basis: [0, 0, 0, 0, 0, 0] }; });
  return { ...tc, groups: { A: migrated.A, B: migrated.B, C: migrated.C, D: migrated.D } };
}

/** IndexedDB db_forecast_idb 키 값 → 상태 (옛 loadFromStorage 대입 규칙). r = { 키: 값 } */
export function stateFromIdb(r) {
  const s = base();
  if (r.predMode === 'week' || r.predMode === 'next') s.predMode = r.predMode;
  if (typeof r.predDropLast === 'boolean') s.predDropLast = r.predDropLast;
  if (r.weekAdj) s.weekAdj = Object.assign(WEEKADJ_DEFAULT(), r.weekAdj);
  if (r.yesangLearn) s.yesangLearn = r.yesangLearn;
  if (typeof r.predCutoff === 'string') s.predCutoff = r.predCutoff;
  for (const k of ['wsManagers', 'wsOverrides', 'wsCenters', 'wsHoliExtra', 'wsRoster', 'wsMgrDir', 'wsAttArchive', 'wsHist']) if (r[k]) s[k] = r[k];
  if (r.dbData && r.dbData.length) s.allDataFull = expandAll(r.dbData);
  if (r.dbFiles) s.uploadedFiles = r.dbFiles;
  if (r.attendData) s.attendanceData = r.attendData;
  if (r.attendFiles) s.attendanceFiles = r.attendFiles;
  if (r.attendMonth) s.attendanceMonth = r.attendMonth;
  if (r.tierConfig) s.tierConfig = migrateTierConfig(r.tierConfig);
  if (r.workingDays) s.workingDayToggle = r.workingDays;
  if (r.schedules) s.schedules = r.schedules;
  if (r.actualInflowData) s.actualInflowData = r.actualInflowData;
  if (r.actualInflowFiles) s.actualInflowFiles = r.actualInflowFiles;
  if (r.manualAdjust) s.manualAdjust = Object.assign(MANUAL_DEFAULT(), r.manualAdjust);
  if (r.holidayClosed) s.holidayClosed = r.holidayClosed;
  return s;
}

/** 원격 payload를 로컬 상태 위에 덮는다(옛 loadFromJSON: 원격에 있는 키만 바꿈, tierConfig는 로컬 것 유지).
 *  영업일 토글(workingDays·holidayClosed)은 2026-12-10 사용자 결정으로 공유 → 원격에 있으면 원격 값 */
export function overlayPayload(local, p) {
  const r = stateFromPayload(p);
  const keep = ['tierConfig'];
  const out = { ...local, ...r };
  for (const k of keep) if (local[k] !== undefined) out[k] = local[k];
  if (!p.weekAdj) out.weekAdj = local.weekAdj;
  if (!p.manualAdjust) out.manualAdjust = local.manualAdjust;
  if (p.predMode === undefined || p.predMode === '') out.predMode = local.predMode;
  if (p.predDropLast === undefined) out.predDropLast = local.predDropLast;
  if (p.predCutoff === undefined) out.predCutoff = local.predCutoff;
  return out;
}

// ---------- 보관 기간(옛 purgeOldData를 메모리에서만) ----------
export function retentionCutoff(now, weeks) { const d = new Date(now.getTime()); d.setHours(0, 0, 0, 0); d.setDate(d.getDate() - weeks * 7); return formatDate(d); }
const purged = new WeakMap(); // allDataFull → { cut, out }
/** 옛 화면이 열 때 하는 정리: DB 행은 dbWeeks주, 실제 유입은 acWeeks주보다 오래된 것을 뺀다. 원래 상태·배열은 그대로 두고 새 상태를 돌려준다. */
export function purgeOld(state, { now = new Date(), dbWeeks = 12, acWeeks = 2 } = {}) {
  const dbCut = retentionCutoff(now, dbWeeks), acCut = retentionCutoff(now, acWeeks);
  const src = state.allDataFull || [];
  let hit = purged.get(src);
  if (!hit || hit.cut !== dbCut) {
    const kept = src.filter(d => d.dateStr >= dbCut);
    hit = { cut: dbCut, out: kept, files: new Set(kept.map(d => d.fileName).filter(Boolean)) };
    purged.set(src, hit);
  }
  const out = { ...state, allDataFull: hit.out };
  // 옛 purgeOldData: 남은 행에 없는 DB 파일은 목록에서 빼고, 실제 유입이 다 지워지면 그 파일 목록도 비운다
  if (Array.isArray(state.uploadedFiles)) out.uploadedFiles = state.uploadedFiles.filter(f => hit.files.has(f));
  if (Array.isArray(state.actualInflowData)) {
    out.actualInflowData = state.actualInflowData.filter(d => d.inflowDate >= acCut);
    if (!out.actualInflowData.length) out.actualInflowFiles = [];
  }
  return out;
}
