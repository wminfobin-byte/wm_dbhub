// 이 파일이 하는 일: 공용폴더 자동 불러오기에서 어떤 파일을 어떤 순서로 읽을지 정한다(옛 fsAutoLoad 4454-4500과 같은 규칙, 5-1단계).
//   DB수: 「1-2 고객관리 DB수/YYYY-MM/WM_고객관리_YYYY-MM-DD.xlsx」 중 마지막 데이터 날 하루 전부터, 이미 읽은 파일(이름+수정 시각)은 건너뜀, 이름 오름차순.
//   근태: 「2-8 그룹표기엑셀/WM_근태보고_그룹_YYYYMM.xls(x)」 중 가장 새 달 하나, 지금 근태보다 새로울 때만.
//   폴더는 File System Access 핸들(entries·getDirectoryHandle·getFile)이면 되고 읽기만 한다.
// 읽고 쓰는 저장소 키: 없음(autoDbSeen 값을 만들어 돌려줌 — 쓰기는 forecast-fsstore)
// 부르는 감시 프로그램 파일: 없음
import { formatDate } from './forecast-core.mjs';

export const FS_DB_DIR = '1-2 고객관리 DB수';
export const FS_AT_DIR = '2-8 그룹표기엑셀';

const dayBefore = ds => { const d = new Date(ds + 'T00:00:00'); d.setDate(d.getDate() - 1); return formatDate(d); };

/** 읽기 시작 날: 마지막 데이터 날 하루 전(없으면 보관 시작일), 보관 시작일보다 이르면 보관 시작일 */
export function fsDbFrom(lastDs, keep) {
  let from = lastDs ? dayBefore(lastDs) : keep;
  if (from < keep) from = keep;
  return from;
}

/**
 * dbDir = 「1-2 고객관리 DB수」 핸들. 돌려줌 { cand: File[](이름 오름차순), seen: 건너뛴 파일을 기록한 새 autoDbSeen }
 * 손으로 올린 파일(목록에 있고 기록 없음)은 건너뛰며 「봤음」으로 기록(옛과 같음).
 */
export async function planDbFiles(dbDir, { from, uploadedFiles = [], seen = {} }) {
  const next = { ...seen }, cand = [];
  for await (const [mn, mh] of dbDir.entries()) {
    if (mh.kind !== 'directory' || !/^\d{4}-\d{2}$/.test(mn) || mn < from.slice(0, 7)) continue;
    for await (const [fn, fh] of mh.entries()) {
      const m = fn.match(/^WM_고객관리_(\d{4}-\d{2}-\d{2})\.xlsx$/);
      if (fh.kind !== 'file' || !m || m[1] < from) continue;
      const f = await fh.getFile(), inList = uploadedFiles.indexOf(fn) >= 0;
      if (next[fn] === f.lastModified || (inList && next[fn] === undefined)) { next[fn] = f.lastModified; continue; }
      cand.push(f);
    }
  }
  cand.sort((a, b) => a.name.localeCompare(b.name));
  return { cand, seen: next };
}

/** 처리한 파일을 기록(오류 난 파일도 — 옛처럼 다시 시도하지 않음) */
export function markSeen(seen, files) {
  const next = { ...seen };
  for (const f of files) next[f.name] = f.lastModified;
  return next;
}

/** 가장 새 달 근태 파일. 돌려줌 { file, ym:'YYYY-MM', ext, asOf:'YYYY-MM-DD'(수정일), synth: 옛이 붙이던 이름, lastModified } | null */
export async function pickAttendance(atDir) {
  let best = null;
  for await (const [an, ah] of atDir.entries()) {
    const am = an.match(/^WM_근태보고_그룹_(\d{6})(\.xlsx?)$/);
    if (ah.kind === 'file' && am && (!best || am[1] > best.ym6)) best = { ym6: am[1], ext: am[2], h: ah };
  }
  if (!best) return null;
  const file = await best.h.getFile(), asOf = formatDate(new Date(file.lastModified));
  return { file, ym: best.ym6.slice(0, 4) + '-' + best.ym6.slice(4), ext: best.ext, asOf,
    synth: 'WM_근태보고_그룹_' + best.ym6 + '_' + asOf.replace(/-/g, '') + best.ext, lastModified: file.lastModified };
}

/** 근태 파일 이름의 날짜(옛 wsFileDate) */
export function fileDateOf(name) { const m = String(name || '').match(/(\d{4})(\d{2})(\d{2})/); return m ? m[1] + '-' + m[2] + '-' + m[3] : ''; }

/** 지금 근태보다 새로운가(옛 newer 식). 손으로 올린 근태가 같거나 더 새 날이면 그대로 둔다 */
export function attendanceNewer(pick, { attendanceMonth = '', fileDate = '', firstFile = '', seenAtt } = {}) {
  return pick.ym > attendanceMonth || (pick.ym === attendanceMonth && (!fileDate || pick.asOf > fileDate || (firstFile === pick.synth && seenAtt !== pick.lastModified)));
}

/** 연결됨 줄의 결과 글(옛 fsRenderStatus와 같은 내용). res = { at: Date, db: 새 행 수, dbFiles, att, err: [] } */
export function statusText(res) {
  if (!res) return '';
  const t = String(res.at.getHours()).padStart(2, '0') + ':' + String(res.at.getMinutes()).padStart(2, '0');
  return t + ' 확인 · ' + (res.dbFiles ? 'DB 파일 ' + res.dbFiles + '개 (새 ' + res.db.toLocaleString() + '건)' : '새 DB 파일 없음') +
    (res.att ? ' · 근태 갱신' : '') + (res.err && res.err.length ? ' · 오류 ' + res.err.length + '건' : '');
}
