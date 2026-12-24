// 이 파일이 하는 일: 「예상 → 데이터 올리기」 화면(옛 DB 유입 예상 대시보드 「데이터 업로드」 창, 5-1단계).
//   카드 셋: 공용폴더 자동 불러오기(옛 fs*) / DB 파일 올리기·지우기·오래된 데이터 정리 / 실제 유입 올리기·지우기. 근태는 「근무현황」에서 올린다.
//   계산은 forecast-upload(옛 함수와 저장값 대조), 공용폴더 순서는 forecast-fsplan, 쓰기는 forecast-writer(공용폴더 기록만 forecast-fsstore).
//   첫 그림은 파일 목록 같은 작은 키(uploadLite)만 읽고, DB 행(15만)은 그 뒤에 읽어 요약을 채운다 — 그때까지 올리기·지우기는 잠금.
// 읽고 쓰는 저장소 키: 읽기 — forecast-store(uploadLite·upload, 근태 가지만 workstatus) / 쓰기 — dbData·dbFiles, actualInflowData·actualInflowFiles,
//   근태 가지는 근무현황과 같은 attend*·ws*(writeForecast), fsRoot·autoDbSeen(forecast-fsstore). localStorage dbRetentionWeeks·actualRetentionWeeks 읽기
// 부르는 감시 프로그램 파일: 없음
import { loadForecast, onForecastChange, markForecastStale, refreshForecast, WRITE_BLOCKED_NOTE, OFFLINE_NOTE, FOLDER_OFFLINE_NOTE, isLockNote } from '../store/forecast-store.mjs';
const isOffline = isLockNote; // 원격을 확인 못 함(인터넷·공용폴더 권한·파일 없음)·맞춘 적 없음 → 올리기 잠금(QA P7-7 M-5)
import { writeForecast } from '../store/forecast-writer.mjs';
import { log, fs as hubFs } from '../app/session.mjs';
import { getFsRoot, putFsRoot, getAutoDbSeen, putAutoDbSeen } from '../store/forecast-fsstore.mjs';
import { syncNow, startAutoSync, autoSyncAllowed } from '../store/forecast-sync.mjs';
import { sheetRowsOf, mergeDbUploads, actualRecordsOf, actualRecordsOf151, putActualUpload, removeDbFile, removeActual, purgeAll, summaryOf } from '../lib/forecast-upload.mjs';
import { FS_DB_DIR, FS_AT_DIR, fsDbFrom, planDbFiles, markSeen, pickAttendance, fileDateOf, attendanceNewer, statusText } from '../lib/forecast-fsplan.mjs';
import { retentionCutoff } from '../lib/forecast-state.mjs';
import { loadScriptOnce } from '../app/cdn.mjs';
import { TARGET_CDN } from '../target/loader.mjs';
import { esc, ensureCss, setRerender } from './common.mjs';
import { band, showSync, clickSync, clickAdopt, SAVE_FAIL } from './sync-ui.mjs';

export const FS_PICK_NOTE = `'09_WM_데일리 성과 RAW' 폴더를 골라 주세요(안에 '${FS_DB_DIR}', '${FS_AT_DIR}' 폴더가 있어야 합니다).`;
const DAYS = ['일', '월', '화', '수', '목', '금', '토'];
const FS_EVERY_MS = 30 * 60 * 1000;

// 15-1 DB 유입 현황 가져오기(2026-12-24 사용자: 월요일 08:30 센터장 회의 때 분배 전 유입 DB로 분배 계획 보고).
//   허브가 공용폴더 _자동백업에 유입DB_요청.json을 두면 담당자 PC 감시 프로그램(cms_auto/inflow_fetch.mjs)이 15-1 랜딩DB 목록(뇌새김·톡이즈)을 읽어
//   유입DB_결과.json에 둔다. 목록만 읽는다(transfer:false — [신규DB를 CMS로 가져오기]는 누르지 않음). 고객 이름·전화번호는 결과에 없다.
export const IN151_DIR = '00_2023년 이전자료/10000_고객사업팀/00 DB_분배/_자동백업/';
export const IN151_WAIT_NOTE = '150초 안에 감시 프로그램 답이 없어 15-1 목록을 못 가져왔습니다. 담당자 PC의 감시 프로그램이 켜져 있는지 확인해 주세요.';
/** 요청을 두고 답을 기다린다 → { aoa, at, counts }. 실패는 Error(화면에 그대로 보일 글) */
export async function fetch151({ fsApi = hubFs, now = Date.now, sleep = ms => new Promise(r => setTimeout(r, ms)), tries = 100, today } = {}) {
  const r = await fsApi.getRoot();
  if (!r || !r.handle) throw new Error('공용폴더(700_영업관리실)가 연결돼 있지 않습니다. 홈 화면에서 [공용폴더 허용]을 눌러 주세요.');
  if (!(await fsApi.askWrite(r.handle))) throw new Error('공용폴더에 쓸 권한이 없어 감시 프로그램에 요청하지 못했습니다. [공용폴더 허용]을 눌러 주세요.');
  const id = now().toString(36) + Math.random().toString(36).slice(2, 6);
  const date = today || new Date(now()).toLocaleDateString('sv-SE');
  await fsApi.writeText(r.handle, IN151_DIR + '유입DB_요청.json', JSON.stringify({ id, at: now(), date, transfer: false, sheet: false }));
  for (let i = 0; i < tries; i++) {
    await sleep(1500);
    let o = null;
    try { o = JSON.parse((await fsApi.readText(r.handle, IN151_DIR + '유입DB_결과.json')) || 'null'); } catch (e) { o = null; }
    if (!o || o.id !== id) continue;
    if (o.inflow && Array.isArray(o.inflow.aoa)) return { aoa: o.inflow.aoa, at: o.at || now(), counts: o.inflow.counts || {} };
    throw new Error('15-1 목록을 읽지 못했습니다' + ((o.errors || []).length ? ': ' + o.errors.join(' / ') : '.'));
  }
  throw new Error(IN151_WAIT_NOTE);
}

/** 실제 유입 요약 줄(옛 actualSummary) */
export function actualTextOf(rows) {
  if (!rows || !rows.length) return '';
  const n = { 영어: 0, 제2외국어: 0, 톡이즈: 0 };
  for (const d of rows) n[d.dbGroup === '영어' ? '영어' : d.dbGroup === '톡이즈' ? '톡이즈' : '제2외국어']++;
  return `총 ${rows.length.toLocaleString()}건 (영어 ${n.영어.toLocaleString()} / 제2외 ${n.제2외국어.toLocaleString()} / 톡이즈 ${n.톡이즈.toLocaleString()})`;
}

function fsHtml(f, lockAll) {
  if (f.kind === 'unsupported') return '<p class="up-fs-line">이 브라우저는 공용폴더 자동 불러오기를 쓸 수 없습니다(크롬·엣지에서 열어 주세요). 아래에서 직접 올려 주세요.</p>';
  if (f.kind === 'none') return `<p class="up-fs-line"><b>공용폴더 자동 불러오기</b><span class="fc-subtxt">'09_WM_데일리 성과 RAW' 폴더를 한 번 연결하면 DB수·근태를 저절로 가져옵니다</span>
  <button type="button" class="fc-btn small" data-up="fsconnect"${lockAll ? ' disabled' : ''}>공용폴더 연결</button></p>`;
  if (f.kind === 'prompt') return `<p class="up-fs-line"><b>공용폴더</b><span class="fc-subtxt">${esc(f.name || '')} · 읽기 권한을 다시 허용해야 합니다</span>
  <button type="button" class="fc-btn small" data-up="fsconnect"${lockAll ? ' disabled' : ''}>권한 허용</button></p>`;
  const r = f.busy ? '불러오는 중…' : statusText(f.res);
  const tip = f.res && f.res.err && f.res.err.length ? ` title="${esc(f.res.err.join('\n'))}"` : '';
  return `<p class="up-fs-line up-fs-on"><b class="up-ok">● 공용폴더 연결됨</b><span${tip}>${esc(f.name || '')}${r ? ' · ' + esc(r) : ''}</span>
  <button type="button" class="fc-btn ghost small" data-up="fsload"${f.busy || lockAll ? ' disabled' : ''}>지금 불러오기</button>
  <span class="fc-subtxt">이 메뉴를 처음 열 때와 30분마다 저절로 확인합니다</span></p>`;
}

/**
 * 화면 안쪽 HTML(순수). m = { fs:{kind,name,busy,res}, remote, offline, ready(DB 행까지 읽음), busy, open(파일 목록 펼침),
 *   dbFiles, summary(summaryOf 결과 | null = 계산 중), actualFiles, actualText(null = 계산 중), attend }
 */
export function viewHtml(m) {
  const blocked = m.remote || m.offline;
  // 공용폴더 확인 중에도 손 올리기는 막지 않는다(느리거나 끊긴 공용폴더가 화면을 잡지 않게, 최종 리뷰 1). 둘이 겹쳐 쓰면 저장 직전 확인이 늦은 쪽을 conflict로 막는다
  const lock = blocked || !m.ready || m.busy;
  const waitText = m.loadError ? 'DB 데이터를 읽지 못했습니다. 메뉴를 다시 눌러 주세요.' : '계산 중…';
  const dis = lock ? ' disabled' : '';
  const sum = m.summary;
  const lockNote = m.remote ? WRITE_BLOCKED_NOTE : m.offline ? (m.offlineNote || OFFLINE_NOTE) : '';
  const lastDs = sum && sum.lastDs ? `${sum.lastDs}(${DAYS[new Date(sum.lastDs + 'T00:00:00').getDay()]})` : '-';
  let list;
  if (!m.dbFiles.length) list = '<p class="fc-subtxt">업로드된 DB 파일이 없습니다</p>';
  else {
    list = `<button type="button" class="up-fold" data-up="toggle" aria-expanded="${m.open ? 'true' : 'false'}">${m.open ? '▼' : '▶'} 파일 ${m.dbFiles.length}개 · 마지막 데이터 <b>${lastDs}</b> <span class="fc-subtxt">(${m.open ? '접기' : '펼치기'})</span></button>`;
    if (m.open) list += '<ul class="up-files">' + m.dbFiles.slice().sort((a, b) => b.localeCompare(a)).map(f =>
      `<li><span>${esc(f)}</span><button type="button" class="fc-btn ghost small" data-up="rmdb" data-name="${esc(f)}"${dis}>지우기</button></li>`).join('') + '</ul>';
  }
  const acList = m.actualFiles.length ? '<ul class="up-files">' + m.actualFiles.map((f, i) =>
    `<li><span>${esc(f)}</span><button type="button" class="fc-btn ghost small" data-up="rmac" data-idx="${i}"${dis}>지우기</button></li>`).join('') + '</ul>' : '';
  return `<div class="fc-actions"><button type="button" class="fc-btn small" data-sync hidden>동기화</button> <button type="button" class="fc-btn small" data-adopt hidden>원격 받기</button> <button type="button" class="fc-btn small" data-fsallow hidden>공용폴더 허용</button></div>
<p class="fc-band" data-band hidden></p>
${lockNote ? `<p class="fc-band">${esc(lockNote)}</p>` : ''}
<section class="fc-card up-fs">${fsHtml(m.fs || { kind: 'none' }, blocked)}</section>
<section class="fc-card">
  <div class="fc-row"><h3>실제 유입(센터장 회의)</h3><button type="button" class="fc-btn small" data-up="ac151"${dis}>${m.busy151 ? '15-1 가져오는 중…' : '15-1 DB 유입 현황 가져오기'}</button><label class="up-drop${lock ? ' is-off' : ''}">실제 유입 파일 올리기<input type="file" hidden data-up="ac" accept=".xlsx,.xls"${dis}></label></div>
  <p class="fc-subtxt">[15-1 DB 유입 현황 가져오기]를 누르면 지금 CMS 15-1에 있는 분배 전 뇌새김·톡이즈 DB 목록을 실제 유입으로 넣습니다(목록만 읽고 CMS는 바꾸지 않습니다). 새로 넣으면 앞 자료를 바꿉니다(하나만 둡니다). 고객 이름은 저장하지 않습니다.</p>
  ${acList}
  <p class="up-sum">${m.actualText === null ? (m.loadError ? '' : '계산 중…') : esc(m.actualText || '')}</p>
</section>
<section class="fc-card">
  <div class="fc-row"><h3>DB 파일</h3><label class="up-drop${lock ? ' is-off' : ''}">DB 파일 올리기<input type="file" hidden data-up="db" multiple accept=".xlsx,.xls"${dis}></label><button type="button" class="fc-btn ghost small" data-up="purge"${dis}>오래된 데이터 정리</button></div>
  <p class="fc-subtxt">대부분 위 공용폴더에서 저절로 가져옵니다. 손으로 올릴 때만 [DB 파일 올리기]를 눌러 고객관리 DB 파일(WM_고객관리_YYYY-MM-DD.xlsx)을 고르거나 그 버튼 위에 끌어 놓아 주세요. 이미 올린 파일은 건너뛰고 빈 연령대만 채웁니다.</p>
  <p class="up-sum" data-upsum>${sum ? esc(sum.text || '') : waitText}</p>
  ${list}
</section>
<p class="fc-subtxt up-att">근태보고 파일은 <a href="#/forecast/workstatus">근무현황</a>에서 올립니다.${m.attend ? ' ' + esc(m.attend) : ''}</p>`;
}

/**
 * 공용폴더 한 번 불러오기(옛 fsAutoLoad 순서). deps = { root, load(menu), readRows(file), write(puts,{base}), ensureXlsx(), rename(pick)→File,
 *   attend(file)→{ok, errors}, getSeen(), putSeen(seen), sync(), now(), opt:{dbWeeks, acWeeks} }
 * 돌려줌 res = { at, db: 새 행 수, dbFiles: 읽은 DB 파일 수, att: 바꾼 근태 이름, err: [] }
 * 옛과 다른 점: 저장이 안 된 DB 파일·근태는 「읽었음」으로 적지 않는다(다음에 다시 읽음), 근태가 오류면 「근태 갱신」으로 세지 않는다.
 */
export async function runFsLoad(d) {
  const now = d.now ? d.now() : new Date();
  const res = { at: now, db: 0, dbFiles: 0, att: '', err: [] };
  const opt = { now, ...(d.opt || {}) };
  try {
    let data = await d.load('upload'); // DB 행까지 읽은 기준이어야 쓸 수 있다(writeForecast가 막음)
    // 화면 잠금과 같은 규칙: 원격 자료를 보는 중이거나, 이 PC 자료가 없는데 원격도 못 받았으면(원격을 확인 못 함) 쓰지 않는다(QA P51-3 I-1)
    if (data.source === 'remote') { res.err.push(WRITE_BLOCKED_NOTE); return res; }
    if (isOffline(data.note)) { res.err.push(data.note); return res; } // 비었거나(원격 못 받음) 공용폴더를 확인 못 함
    let raw = data.base.raw;
    let seen = await d.getSeen();
    // ---- DB수 ----
    const from = fsDbFrom(summaryOf(raw).lastDs, retentionCutoff(now, opt.dbWeeks || 12));
    const plan = await planDbFiles(await d.root.getDirectoryHandle(FS_DB_DIR), { from, uploadedFiles: raw.dbFiles || [], seen });
    seen = plan.seen;
    if (plan.cand.length) {
      await d.ensureXlsx();
      const files = [];
      for (const f of plan.cand) {
        try { files.push({ fileName: f.name, rows: await d.readRows(f) }); } catch (e) { files.push({ fileName: f.name, error: e.message }); }
      }
      const r = mergeDbUploads(raw, files, opt);
      res.err.push(...r.errors);
      try {
        await d.write(r.puts, { base: data.base });
        res.db = r.added; res.dbFiles = plan.cand.length;
        seen = markSeen(seen, plan.cand);
      } catch (e) { res.err.push(e.message); }
    }
    // ---- 근태 ----
    const pick = await pickAttendance(await d.root.getDirectoryHandle(FS_AT_DIR));
    if (pick) {
      data = await d.load('uploadLite'); // DB를 막 썼으면 그 뒤 값
      raw = data.base.raw;
      const af = raw.attendFiles || [];
      if (attendanceNewer(pick, { attendanceMonth: raw.attendMonth || '', fileDate: fileDateOf(af[0]), firstFile: af[0] || '', seenAtt: seen['@att'] })) {
        await d.ensureXlsx();
        const a = await d.attend(d.rename(pick));
        if (a.ok) { seen = { ...seen, '@att': pick.lastModified }; res.att = pick.synth; } else res.err.push(...a.errors);
      }
    }
    await d.putSeen(seen);
    if (res.db || res.att) d.sync();
  } catch (e) {
    console.error('공용폴더 불러오기 실패:', e);
    res.err.push(e.message);
  }
  return res;
}

// ---------- 화면 ----------
const xlsxUrl = () => TARGET_CDN.find(u => u.includes('xlsx'));
const ensureXlsx = () => (globalThis.XLSX ? Promise.resolve() : loadScriptOnce(xlsxUrl()));
function retOpt() {
  let st = null;
  try { st = globalThis.localStorage || null; } catch { st = null; }
  const n = k => (st && parseInt(st.getItem(k))) || 0;
  return { now: new Date(), dbWeeks: n('dbRetentionWeeks') || 12, acWeeks: n('actualRetentionWeeks') || 2 };
}

let screen = null; // { view, root, lite, full, open, busy, bandText }
const fsState = { kind: '', root: null, perm: '', busy: false, res: null };
let hooked = false;
let sumMemo = { rows: null, pc: null, val: null };

const live = () => !!(screen && screen.root && screen.root.isConnected);

function summaryMemo(raw) {
  if (sumMemo.rows !== raw.dbData || sumMemo.pc !== raw.predCutoff) sumMemo = { rows: raw.dbData, pc: raw.predCutoff, val: summaryOf(raw, raw.predCutoff) };
  return sumMemo.val;
}
function fsKind() {
  if (!globalThis.showDirectoryPicker) return 'unsupported';
  if (!fsState.root) return 'none';
  return fsState.perm === 'granted' ? 'granted' : 'prompt';
}
function modelOf(s) {
  const d = s.full || s.lite, raw = (d.base && d.base.raw) || {};
  const af = raw.attendFiles || [];
  return {
    fs: { kind: fsKind(), name: fsState.root ? fsState.root.name : '', busy: fsState.busy, res: fsState.res },
    remote: d.source === 'remote', offline: isOffline(d.note), offlineNote: d.note, ready: !!s.full, busy: s.busy, busy151: !!s.busy151, open: s.open, loadError: !s.full && !!s.loadError,
    dbFiles: raw.dbFiles || [], summary: s.full ? summaryMemo(raw) : null,
    actualFiles: raw.actualInflowFiles || [], actualText: s.full ? actualTextOf(raw.actualInflowData) : null,
    attend: raw.attendMonth ? `지금 근태: ${raw.attendMonth}${af[0] ? ' · ' + af[0] : ''}` : '',
  };
}
function paint() {
  const s = screen;
  if (!live()) return;
  s.root.innerHTML = viewHtml(modelOf(s));
  band(s.root, s.bandText || '');
  showSync(s.root);
}
function setBand(text) { if (screen) { screen.bandText = text; if (live()) band(screen.root, text); } }

/** 저장 안 됐을 때 띠 글(근무현황과 같은 규칙): 충돌이면 다시 읽고 그 안내, 막힘이면 그 안내, 그 밖은 저장 실패 */
async function saveErrorText(err) {
  if (err && err.code === 'conflict') { markForecastStale(); await refreshForecast().catch(() => false); return err.message; }
  if (err && err.code === 'blocked') return err.message;
  console.error(err);
  return SAVE_FAIL;
}
/** 쓰기 한 번. 15만 행을 쓰는 동안 화면이 잠깐 멈추므로 「저장 중…」을 먼저 그린다(QA P51-2 M-1). 돌려줌 = 저장했나 */
async function save(puts, base) {
  setBand('저장 중…');
  await new Promise(r => setTimeout(r, 30));
  try { await writeForecast(puts, { base }); return true; } catch (err) { setBand(await saveErrorText(err)); return false; }
}

/** 버튼 하나 처리: 잠그고 → DB 행까지 읽은 최신 자료로 fn → 풀고 다시 그림 */
async function guarded(fn) {
  const s = screen;
  if (!s || s.busy) return;
  s.busy = true; s.bandText = '';
  paint();
  try {
    const d = await loadForecast('upload');
    s.full = d;
    if (d.source === 'remote') { setBand(WRITE_BLOCKED_NOTE); return; }
    await fn(d);
  } catch (err) {
    console.error(err);
    setBand('처리하지 못했습니다: ' + err.message);
  } finally {
    s.busy = false;
    if (screen === s) {
      try { s.full = await loadForecast('upload'); } catch (e) { console.error(e); }
      paint();
    }
  }
}

const readRows = async f => sheetRowsOf(await f.arrayBuffer(), globalThis.XLSX);

function uploadDb(files) {
  if (!files.length) return;
  return guarded(async d => {
    setBand('파일을 읽는 중…');
    await ensureXlsx();
    const list = [];
    for (const f of files) {
      try { list.push({ fileName: f.name, rows: await readRows(f) }); } catch (e) { list.push({ fileName: f.name, error: e.message }); }
    }
    const r = mergeDbUploads(d.base.raw, list, retOpt());
    if (!(await save(r.puts, d.base))) return;
    log('데이터 올리기', '데이터 올리기', 'DB 파일 ' + files.length + '개, 새 ' + r.added + '건');
    const msg = [`새 ${r.added.toLocaleString()}건을 넣었습니다.`];
    if (r.notice) msg.push(r.notice);
    if (r.errors.length) msg.push('읽지 못한 파일 — ' + r.errors.join(', '));
    setBand(msg.join(' '));
  });
}
function uploadActual(file) {
  if (!file) return;
  return guarded(async d => {
    setBand('파일을 읽는 중…');
    await ensureXlsx();
    const r = putActualUpload(d.base.raw, file.name, actualRecordsOf(await readRows(file)), retOpt());
    if (await save(r.puts, d.base)) { log('데이터 올리기', '데이터 올리기', '실제 유입 ' + r.count + '건'); setBand(`실제 유입 ${r.count.toLocaleString()}건을 넣었습니다.`); }
  });
}
function uploadActual151() {
  return guarded(async d => {
    screen.busy151 = true; paint();
    setBand('감시 프로그램에 15-1 목록을 요청했습니다. 길면 2분쯤 걸립니다…');
    try {
      const r = await fetch151();
      const recs = actualRecordsOf151(r.aoa);
      if (!recs.length) { setBand('15-1에 분배 전 DB가 없습니다(0건). 실제 유입은 그대로 둡니다.'); return; }
      const t = new Date(r.at), p2 = n => String(n).padStart(2, '0');
      const name = `CMS 15-1 ${p2(t.getMonth() + 1)}/${p2(t.getDate())} ${p2(t.getHours())}:${p2(t.getMinutes())}`;
      const p = putActualUpload(d.base.raw, name, recs, retOpt());
      if (await save(p.puts, d.base)) { log('데이터 올리기', '데이터 올리기', '실제 유입 15-1 ' + p.count + '건'); setBand(`${name} 기준 ${actualTextOf(recs)}을 실제 유입으로 넣었습니다. 「예상 → DB 예상」의 실제 유입 분석에서 볼 수 있습니다.`); }
    } finally { screen.busy151 = false; }
  });
}
function removeDb(name) {
  if (!globalThis.confirm(name + ' 파일의 데이터를 지우시겠습니까?')) return;
  return guarded(async d => {
    const before = (d.base.raw.dbData || []).length;
    const r = removeDbFile(d.base.raw, name);
    if (await save(r.puts, d.base)) {
      const n = before - r.puts.dbData.length;
      log('데이터 올리기', '데이터 올리기', 'DB 파일 지움 ' + n + '건');
      setBand(`${name} 파일의 데이터 ${n.toLocaleString()}건을 지웠습니다.`);
    }
  });
}
function removeAc(idx) {
  const s = screen, raw = (s.full || s.lite).base.raw, fn = (raw.actualInflowFiles || [])[idx];
  if (fn === undefined || !globalThis.confirm(fn + ' 실제 유입 데이터를 지우시겠습니까?')) return;
  return guarded(async d => {
    const r = removeActual(d.base.raw, idx);
    if (await save(r.puts, d.base)) { log('데이터 올리기', '데이터 올리기', '실제 유입 파일 지움'); setBand('실제 유입 데이터를 지웠습니다.'); }
  });
}
function purge() {
  const o = retOpt();
  if (!globalThis.confirm(`보관 기간이 지난 데이터를 정리하시겠습니까?\n\n- DB 데이터: ${o.dbWeeks}주 이전 삭제\n- 실제 유입: ${o.acWeeks}주 이전 삭제\n\n예상 수치에는 영향이 없습니다.`)) return;
  return guarded(async d => {
    const r = purgeAll(d.base.raw, retOpt());
    if (Object.keys(r.puts).length && !(await save(r.puts, d.base))) return;
    log('데이터 올리기', '데이터 올리기', '정리 DB ' + r.dbRem + '건, 실제 유입 ' + r.acRem + '건');
    setBand(`정리했습니다. DB ${r.dbRem.toLocaleString()}건, 실제 유입 ${r.acRem.toLocaleString()}건을 지웠습니다.`);
  });
}

// ---- 공용폴더 ----
async function fsValidate(h) {
  try { await h.getDirectoryHandle(FS_DB_DIR); await h.getDirectoryHandle(FS_AT_DIR); return true; } catch { return false; }
}
async function fsInit() {
  if (!globalThis.showDirectoryPicker) return;
  try {
    if (!fsState.root) fsState.root = await getFsRoot();
    if (fsState.root) fsState.perm = await fsState.root.queryPermission({ mode: 'read' });
  } catch { fsState.perm = ''; }
}
/** 근태 가지: 근무현황과 같은 세션으로 옛 wsAttendanceUpload를 부르고 그 저장을 쓴다(근무현황 코드는 이때만 받음) */
async function attendFromFs(file) {
  const [ws, data] = await Promise.all([import('./workstatus.mjs'), loadForecast('workstatus')]);
  const alert = ws.makeAlert(() => {});
  const o = await ws.openSession(data, { sessionOpt: { ...ws.sessionOpt(), alert } });
  let r = null;
  const notes = await alert.collect(async () => { r = await o.session.act('wsAttendanceUpload', [file]); });
  if (notes.length) return { ok: false, errors: notes };
  if (!r || !Object.keys(r.puts).length) return { ok: false, errors: ['근태 파일을 저장하지 못했습니다'] };
  try { await writeForecast(r.puts, { base: o.session.base }); } catch (err) { return { ok: false, errors: [await saveErrorText(err)] }; }
  return { ok: true, errors: [] };
}
function fsDeps() {
  return {
    root: fsState.root, load: m => loadForecast(m), readRows, write: (p, o) => writeForecast(p, o), ensureXlsx,
    rename: p => new File([p.file], p.synth, { lastModified: p.lastModified }), attend: attendFromFs,
    getSeen: () => getAutoDbSeen(), putSeen: s => putAutoDbSeen(s), opt: retOpt(),
    // 옛: 새 것을 읽었으면 0.8초 뒤 조용히 올림. 허브는 자동 동기화 규칙대로(배포 주소 또는 folder 모드, 토큰이 있을 때만 — syncNow가 봄)
    sync: () => {
      if (!globalThis.location || !autoSyncAllowed(globalThis.location.origin, globalThis.localStorage)) return;
      setTimeout(() => { syncNow({ auto: true }).then(() => { if (live()) showSync(screen.root); }).catch(() => {}); }, 800);
    },
  };
}
/**
 * 다른 메뉴(차주 예상)를 열 때 부른다(12-24 사용자: 「데이터 올리기」를 안 열어 12/18부터 DB수가 안 들어감).
 * 공용폴더가 연결돼 있고 읽기 권한이 이미 있을 때만 이 메뉴의 자동 불러오기와 똑같이 한 번 돌린다. 권한은 묻지 않는다(클릭 없이는 못 물음).
 * → { ran, perm: 'none'|'prompt'|'denied'|'granted'|'', res? }
 */
export async function autoFsLoad() {
  await fsInit();
  if (!fsState.root) return { ran: false, perm: 'none' };
  if (fsState.perm !== 'granted') return { ran: false, perm: fsState.perm || '' };
  if (fsState.busy || (screen && screen.busy)) return { ran: false, perm: 'granted', busy: true };
  fsState.busy = true;
  try { fsState.res = await runFsLoad(fsDeps()); } finally { fsState.busy = false; }
  if (live()) paint();
  return { ran: true, perm: 'granted', res: fsState.res };
}
async function fsRun(manual) {
  if (fsState.busy || !fsState.root || (screen && screen.busy)) return;
  fsState.busy = true; // 권한 확인을 기다리는 사이 두 번 돌지 않게(QA P51-3 M-3). 손 올리기는 막지 않음 — 겹치면 저장 직전 확인이 막음
  paint(); // 잠긴 모양을 바로 보여 줌(그 사이 고른 파일이 조용히 무시되지 않게, QA P51-4 M-1)
  try { fsState.perm = await fsState.root.queryPermission({ mode: 'read' }); } catch { fsState.perm = ''; }
  if (fsState.perm !== 'granted') { fsState.busy = false; paint(); return; }
  paint();
  try { fsState.res = await runFsLoad(fsDeps()); } finally { fsState.busy = false; }
  if (screen) {
    try { screen.full = await loadForecast('upload'); } catch (e) { console.error(e); }
    if (manual && fsState.res.err.length) screen.bandText = '공용폴더에서 읽지 못한 것 — ' + fsState.res.err.join(' / ');
  }
  paint();
}
async function fsConnect() {
  if (!globalThis.showDirectoryPicker) { setBand('이 브라우저에서는 공용폴더를 연결할 수 없습니다. 크롬이나 엣지에서 열어 주세요.'); return; }
  try {
    if (fsState.root && fsState.perm !== 'granted') {
      fsState.perm = await fsState.root.requestPermission({ mode: 'read' });
      paint();
      if (fsState.perm === 'granted') await fsRun(true);
      return;
    }
    const h = await globalThis.showDirectoryPicker({ id: 'wmraw', mode: 'read' });
    if (!(await fsValidate(h))) { setBand(FS_PICK_NOTE); return; }
    fsState.root = h; fsState.perm = 'granted';
    await putFsRoot(h);
    paint();
    await fsRun(true);
  } catch (e) { if (e.name !== 'AbortError') setBand('폴더를 연결하지 못했습니다: ' + e.message); }
}

function onClick(e) {
  const y = e.target.closest('[data-sync]');
  if (y) { clickSync(y, () => screen); return; }
  const ad = e.target.closest('[data-adopt]');
  if (ad) { clickAdopt(ad, () => screen, { redraw: async () => {
    const s = screen, d = await loadForecast('upload');
    if (screen === s) { s.full = d; s.lite = d; s.bandText = ''; paint(); }
  } }); return; }
  const t = e.target.closest('button[data-up]');
  if (!t || t.disabled || !screen.root.contains(t)) return;
  const k = t.dataset.up;
  if (k === 'toggle') { screen.open = !screen.open; paint(); }
  else if (k === 'fsconnect') fsConnect();
  else if (k === 'fsload') fsRun(true);
  else if (k === 'rmdb') removeDb(t.dataset.name);
  else if (k === 'rmac') removeAc(+t.dataset.idx);
  else if (k === 'purge') purge();
  else if (k === 'ac151') uploadActual151();
}
function onChange(e) {
  const t = e.target;
  if (!t.matches || !t.matches('input[type="file"][data-up]')) return;
  const files = [...(t.files || [])];
  if (t.dataset.up === 'db') uploadDb(files); else if (t.dataset.up === 'ac') uploadActual(files[0]);
}
function wireDrop(root) {
  const zone = e => (e.target.closest ? e.target.closest('.up-drop') : null);
  const ok = (e, z) => z && !z.classList.contains('is-off') && e.dataTransfer && [...(e.dataTransfer.types || [])].includes('Files');
  root.addEventListener('dragover', e => { const z = zone(e); if (!ok(e, z)) return; e.preventDefault(); e.dataTransfer.dropEffect = 'copy'; z.classList.add('over'); });
  root.addEventListener('dragleave', e => { const z = zone(e); if (z && !z.contains(e.relatedTarget)) z.classList.remove('over'); });
  root.addEventListener('drop', e => {
    const z = zone(e);
    if (!ok(e, z)) return;
    e.preventDefault(); z.classList.remove('over');
    const inp = z.querySelector('input[type="file"]'), files = [...(e.dataTransfer.files || [])];
    if (!inp || inp.disabled) return;
    if (inp.dataset.up === 'db') uploadDb(files); else uploadActual(files[0]);
  });
}

/** 메뉴에 마우스를 잠깐 올리면 셸이 부른다: CSS·작은 키만 미리(DB 행은 열고 나서) */
export function prefetch() {
  return Promise.all([ensureCss(), loadForecast('uploadLite')]);
}

/** 셸이 부른다. m = measureNav 결과 */
export async function render(view, { m } = {}) {
  view.innerHTML = '<div class="fc fc-up" data-fc="up"><p class="fc-loading">데이터 올리기 화면을 여는 중입니다…</p></div>';
  const [, lite] = await Promise.all([ensureCss(), loadForecast('uploadLite'), fsInit()]);
  view.innerHTML = '<div class="fc fc-up" data-fc="up"></div>';
  const root = view.firstElementChild;
  screen = { view, root, lite, full: null, open: false, busy: false, bandText: '' };
  paint();
  root.addEventListener('click', onClick);
  root.addEventListener('change', onChange);
  wireDrop(root);
  setRerender(() => paint());
  if (m) m.done();
  // DB 행(15만)은 첫 그림 뒤에 읽어 요약을 채우고 버튼을 푼다
  const s = screen;
  loadForecast('upload').then(d => { if (screen === s) { s.full = d; if (!s.busy) paint(); } })
    .catch(e => { console.error(e); if (screen === s) { s.loadError = true; paint(); } }); // 「계산 중…」에 멈추지 않게(최종 리뷰 2)
  if (!hooked) {
    hooked = true;
    onForecastChange(d => {
      if (!live() || screen.busy || fsState.busy) return;
      if (d.base && d.base.known.includes('dbData')) screen.full = d; else screen.lite = d;
      paint();
    });
    startAutoSync({ onDone: () => { if (live()) showSync(screen.root); } });
    // 공용폴더: 메뉴를 처음 연 뒤 한가할 때 한 번, 그 뒤 30분마다(타이머 하나). 권한이 있을 때만(묻지 않음)
    const idle = globalThis.requestIdleCallback || (f => setTimeout(f, 300));
    idle(() => { fsRun(false); });
    setInterval(() => { if (fsState.perm === 'granted') fsRun(false); }, FS_EVERY_MS);
  }
}
