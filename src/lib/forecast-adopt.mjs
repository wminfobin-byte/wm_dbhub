// 이 파일이 하는 일: 원격 예상 데이터(payload)를 이 PC 저장소(db_forecast_idb)에 넣을 {키: 값}으로 바꾼다(7단계).
//   옛 loadFromJSON이 받은 값을 전역에 넣고 saveToStorage·idbPut으로 쓰던 것과 같은 키·같은 값(설계 8장).
//   원격에 없는 키는 넣지 않는다(옛은 메모리 값 = 이 PC 저장 값을 다시 썼다). 실제 유입 고객 이름은 빈 글(5-1단계 규칙).
// 읽고 쓰는 저장소 키: 없음(순수) / 부르는 감시 프로그램 파일: 없음
import { expandRecord, slimRecord, DB_TYPES } from './forecast-core.mjs';

/** 옛 규칙: 원격 DB 행이 있어야 하고, 이 PC 자료가 있으면 이 PC 시각이 원격보다 오래됐을 때만 */
export function shouldAdopt(p, { hasLocal, localTs }) {
  if (!p || !Array.isArray(p.dbData) || !p.dbData.length) return false;
  const remoteTs = p.lastSyncTime || '';
  if (hasLocal && localTs && remoteTs && localTs >= remoteTs) return false;
  return true;
}

export function adoptPuts(p) {
  const out = {
    dbData: p.dbData.map(r => slimRecord(expandRecord(r))),
    dbFiles: p.dbFiles || [],
  };
  if (p.predCutoff !== undefined) out.predCutoff = p.predCutoff || '';
  if (p.predMode) out.predMode = p.predMode === 'week' ? 'week' : 'next';
  if (p.predDropLast !== undefined) out.predDropLast = !!p.predDropLast;
  if (p.weekAdj) out.weekAdj = Object.assign({ ratioOn: true, strength: 50, hold: {} }, p.weekAdj);
  if (p.schedules) out.schedules = p.schedules;
  if (p.attendanceData) out.attendData = p.attendanceData;
  if (p.attendanceFiles) out.attendFiles = p.attendanceFiles;
  if (p.attendanceMonth) out.attendMonth = p.attendanceMonth;
  if (p.actualInflowData) out.actualInflowData = p.actualInflowData.map(r => ({ ...r, name: '' }));
  if (p.actualInflowFiles) out.actualInflowFiles = p.actualInflowFiles;
  if (p.manualAdjust) out.manualAdjust = Object.assign(Object.fromEntries(DB_TYPES.map(t => [t, { level: 0, offset: 0 }])), p.manualAdjust);
  for (const k of ['wsManagers', 'wsOverrides', 'wsHoliExtra', 'wsRoster', 'wsMgrDir', 'wsAttArchive', 'wsHist']) if (p[k]) out[k] = p[k];
  if (p.wsCenters) out.wsCenters = p.wsCenters;
  if (p.yesangLearn !== undefined) out.yesangLearn = p.yesangLearn;
  // 영업일 토글은 허브가 같이 올림(2026-12-10 공유). 원격에 있을 때만 받는다
  if (Array.isArray(p.workingDays) && p.workingDays.length === 7) out.workingDays = p.workingDays;
  if (p.holidayClosed && typeof p.holidayClosed === 'object' && !Array.isArray(p.holidayClosed)) out.holidayClosed = p.holidayClosed;
  return out;
}
