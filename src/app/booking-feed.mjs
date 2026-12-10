// 이 파일이 하는 일: 부킹 파일이 들어오면 차주 예상 스케줄에 저절로 반영한다(2026-12-10, 부킹 ↔ 스케줄 한 목록).
//   감시 프로그램이 공용폴더 _자동백업에 둔 booking-latest.json(이름·시각)이 이 PC가 본 것과 다르면 booking-latest.xlsx를 읽어
//   오늘 이후 슬롯을 스케줄에 맞춘다(booking-sync.mjs). 어느 PC든 이미 반영한 파일(스케줄 bk.file)이면 다시 하지 않는다.
//   차주 예상 메뉴 권한이 있는 계정만 쓴다. 정가표(타임보드·스페셜)는 이 PC에 두고 차주 예상 입력 칸이 쓴다.
//   목표 도구 화면(설정 → 부킹)은 window.HUB_BOOKING으로 부른다.
//   직접 올린 파일이 공용 파일보다 새것이면 공용 파일로 되돌리지 않는다([다시 불러오기]만 되돌림).
// 읽고 쓰는 저장소 키: localStorage hubBookingSeen(본 파일)·hubBookingFail(막힌 파일, 30분 쉼)·hubBookingRates(정가표)·shared_holidays_v1(읽기),
//   스케줄은 schedule-write.mjs로(db_forecast_idb schedules)
// 부르는 감시 프로그램 파일: 공용폴더 00 DB_분배/_자동백업/booking-latest.json·booking-latest.xlsx(cms_auto가 둠, 읽기만)
import { parseBookingFile } from '../lib/booking-file.mjs';
import { planBookingSync, alreadyApplied, newestAppliedTime, schedKey, typeOf } from '../lib/booking-sync.mjs';
import { RATES } from '../lib/slot-cost.mjs';

export const FEED_DIR = '00_2023년 이전자료/10000_고객사업팀/00 DB_분배/_자동백업/';
const SEEN = 'hubBookingSeen', FAIL = 'hubBookingFail', RATES_KEY = 'hubBookingRates';
const RETRY_MS = 30 * 60000;
const MISSING_SHEET = { tb: '"월별 부킹현황" 시트를 찾을 수 없음', sp: '"스페셜DA" 시트를 찾을 수 없음' };

export const NOTES = {
  applied: (name, s) => '부킹 파일을 반영했습니다(' + name + '). 새 스케줄 ' + s.added + '개(영어 100%, 소재 확인 필요), 광고비 고침 ' + s.updated + '개, 지움 ' + s.removed + '개, 부킹 파일에 없음 ' + s.missing + '개.',
  unchanged: name => '부킹 파일(' + name + '): 바뀐 슬롯이 없습니다.',
  seen: name => '부킹 파일(' + name + '): 이미 반영한 파일입니다.',
  older: name => '공용폴더 부킹 파일(' + name + ')이 이미 반영한 파일보다 오래돼 반영하지 않았습니다. 반영하려면 [다시 불러오기]를 눌러 주세요.',
  readFail: (name, why) => '부킹 파일을 읽지 못했습니다(' + name + '): ' + why,
  perm: '차주 예상 메뉴 권한이 없어 부킹 파일을 스케줄에 반영하지 않았습니다.',
  folder: '공용폴더를 허용하면 부킹 파일을 저절로 반영합니다.',
  noFile: '공용폴더 _자동백업에 부킹 파일이 없습니다. 감시 프로그램이 꺼져 있을 수 있습니다.',
  borders: '테두리(미판 박스)를 읽지 못해 반영하지 않았습니다. [다시 불러오기]를 눌러 주세요.',
};

/** 'perm' 권한 없음 | 'folder' 공용폴더 없음 | 'seen' 이 PC가 본 파일 | 'apply' 반영 */
export function decideFeed({ canWrite, hasRoot, sig, seenSig, force = false }) {
  if (!canWrite) return 'perm';
  if (!hasRoot) return 'folder';
  if (!force && sig && sig === seenSig) return 'seen';
  return 'apply';
}

const canWriteOf = acc => !!acc && (acc.super || (Array.isArray(acc.menus) && acc.menus.includes('f-prediction')));

/**
 * deps = { account, getRoot, readText, readBytes, libs, isHoliday, today, storage, update, agency, log, now }
 * 돌려줌: { run({force}), applyBuffer(buf, name), confirm(ids, on), rates() }
 */
export function makeBookingFeed(deps) {
  let inFlight = null, tail = Promise.resolve();
  // 확인·[다시 불러오기]·직접 올리기는 하나씩 차례로(두 번 읽고 두 번 쓰지 않게)
  const queue = fn => { const p = tail.then(fn, fn); tail = p.catch(() => {}); return p; };
  const set = (k, v) => { try { deps.storage.setItem(k, v); } catch { /* 저장 공간 없음 */ } };
  const failOf = sig => { try { const f = JSON.parse(deps.storage.getItem(FAIL) || 'null'); return f && f.sig === sig && deps.now() - f.at < RETRY_MS ? f : null; } catch { return null; } };
  const getRates = () => { try { return JSON.parse(deps.storage.getItem(RATES_KEY) || 'null') || { tb: {}, sp: {} }; } catch { return { tb: {}, sp: {} }; } };
  const saveRates = r => {
    const cur = getRates();
    const next = { tb: { ...cur.tb, ...r.tb }, sp: { ...cur.sp, ...r.sp } };
    try { deps.storage.setItem(RATES_KEY, JSON.stringify(next)); } catch { /* 저장 공간 없음 */ }
  };

  // shared = 공용폴더 파일(본 파일·막힌 파일 기록), fileTime = 파일 시각(ms)
  async function apply(buf, name, sig, force, fileTime, shared) {
    // 반영 못 한 공용 파일은 30분 동안 다시 읽지 않는다(2.2MB 읽기·해석이 다른 화면을 느리게 함)
    const fail = (cls, note, warnings) => { if (shared) set(FAIL, JSON.stringify({ sig, at: deps.now(), cls, note })); return { cls, note, warnings }; };
    let parsed;
    try {
      const { XLSX, JSZip } = await deps.libs();
      parsed = await parseBookingFile(buf, { XLSX, JSZip, isHoliday: deps.isHoliday, since: deps.today() });
    } catch (e) { console.error(e); return fail('bad', NOTES.readFail(name, e.message), []); }
    saveRates(parsed.rates);
    if (parsed.bordersOk === false) return fail('bad', NOTES.readFail(name, NOTES.borders), parsed.warnings);
    // 시트를 못 찾은 파일로 맞추면 오늘 이후 파일 스케줄이 모두 지워지거나 「없음」이 된다 → 읽은 슬롯이 없고 경고가 있으면 멈춤,
    // 한 시트만 없으면 읽은 종류만 맞춘다
    if (!parsed.slots.length && parsed.warnings.length) return fail('bad', NOTES.readFail(name, parsed.warnings[0]), parsed.warnings);
    const kinds = ['tb', 'sp'].filter(k => !parsed.warnings.includes(MISSING_SHEET[k]));
    let stats = null, already = false, older = false;
    const r = await deps.update(list => {
      if (!force && alreadyApplied(list, sig)) { already = true; return null; }
      if (!force && newestAppliedTime(list, deps.today()) > fileTime) { older = true; return null; }
      const p = planBookingSync(list, parsed.slots, { today: deps.today(), file: sig, now: deps.now(), agency: deps.agency(), kinds });
      stats = p;
      return p.changed ? p.next : null;
    });
    if (!r.ok) return fail('warn', r.note, parsed.warnings);
    if (shared) { set(SEEN, sig); set(FAIL, ''); }
    if (already) return { cls: 'ok', note: NOTES.seen(name), warnings: parsed.warnings };
    if (older) return { cls: 'ok', note: NOTES.older(name), warnings: parsed.warnings };
    if (!stats || !stats.changed) return { cls: 'ok', note: NOTES.unchanged(name), warnings: parsed.warnings };
    deps.log('부킹', '반영', name + ' 새 ' + stats.added + ' 고침 ' + stats.updated + ' 지움 ' + stats.removed + ' 없음 ' + stats.missing);
    return { cls: 'ok', note: NOTES.applied(name, stats), warnings: parsed.warnings, stats };
  }

  async function runOnce(force) {
    const root = await deps.getRoot();
    const hasRoot = !!root && root.permission === 'granted';
    const pre = decideFeed({ canWrite: canWriteOf(deps.account()), hasRoot, sig: null, seenSig: null, force });
    if (pre === 'perm') return { cls: 'warn', note: NOTES.perm, warnings: [] };
    if (pre === 'folder') return { cls: 'warn', note: NOTES.folder, warnings: [] };
    let meta = null;
    try { meta = JSON.parse((await deps.readText(root, FEED_DIR + 'booking-latest.json')) || 'null'); } catch { meta = null; }
    if (!meta || !meta.name) return { cls: 'warn', note: NOTES.noFile, warnings: [] };
    const sig = meta.name + '|' + meta.mtime;
    if (decideFeed({ canWrite: true, hasRoot: true, sig, seenSig: deps.storage.getItem(SEEN), force }) === 'seen') return { cls: 'ok', note: NOTES.seen(meta.name), warnings: [] };
    const f = !force && failOf(sig);
    if (f) return { cls: f.cls || 'warn', note: f.note, warnings: [] };
    const buf = await deps.readBytes(root, FEED_DIR + 'booking-latest.xlsx');
    if (!buf) return { cls: 'warn', note: NOTES.noFile, warnings: [] };
    return apply(buf, meta.name, sig, force, Number(meta.mtime) || 0, true);
  }

  return {
    /** 공용폴더 부킹 파일 확인·반영. 같이 부르면 한 번만(force는 따로) */
    run({ force = false } = {}) {
      if (force) return queue(() => runOnce(true));
      if (!inFlight) inFlight = queue(() => runOnce(false)).finally(() => { inFlight = null; });
      return inFlight;
    },
    /** 직접 올린 부킹 파일: 늘 반영. mtime = 파일 시각(File.lastModified), 0 = 모름(뒤에 오는 공용 파일을 막지 않음), 안 넘기면 지금 */
    async applyBuffer(buf, name, mtime) {
      if (!canWriteOf(deps.account())) return { cls: 'warn', note: NOTES.perm, warnings: [] };
      const t = mtime === undefined || mtime === null ? deps.now() : Number(mtime) || 0;
      return queue(() => apply(buf, name, name + '|' + t, true, t, false));
    },
    /** 설정 → 부킹 [확인]: 목표 슬롯 id(date|hour|kind) → 그 스케줄 bk.confirmed */
    async confirm(ids, on) {
      const want = new Set(ids.map(id => { const [d, h, k] = id.split('|'); return typeOf(k) + '|' + d + '|' + h; }));
      return deps.update(list => {
        let n = 0;
        const next = list.map(s => (s && s.bk && want.has(schedKey(s)) && !!s.bk.confirmed !== on ? (n++, { ...s, bk: { ...s.bk, confirmed: on } }) : s));
        return n ? next : null;
      });
    },
    rates: getRates,
  };
}

// ---------- 브라우저 ----------
const pad = n => String(n).padStart(2, '0');
const todayStr = () => { const d = new Date(); return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()); };

let feed = null;
/** 셸이 로그인 화면을 그린 뒤 부른다: 쉬는 틈에 한 번, 그 뒤 10분마다·메뉴를 옮길 때(1분에 한 번까지) */
export async function startBookingFeed() {
  if (feed) return feed;
  const [{ auth, log }, { realFs }, { updateSchedules }, { loadScriptOnce }, { TARGET_CDN }, { KR_HOLIDAYS }] = await Promise.all([
    import('./session.mjs'), import('../store/hub-fs.mjs'), import('../store/schedule-write.mjs'), import('./cdn.mjs'), import('../target/loader.mjs'), import('../lib/forecast-core.mjs')]);
  const holidays = () => {
    const s = new Set(KR_HOLIDAYS);
    try { const c = JSON.parse(localStorage.getItem('shared_holidays_v1') || 'null'); if (c && Array.isArray(c.dates)) c.dates.forEach(d => s.add(d)); } catch { /* 기본 목록 */ }
    return s;
  };
  feed = makeBookingFeed({
    account: () => auth.current(),
    getRoot: () => realFs.getRoot().catch(() => null),
    readText: realFs.readText, readBytes: realFs.readBytes,
    libs: async () => { for (const u of TARGET_CDN) await loadScriptOnce(u); return { XLSX: globalThis.XLSX, JSZip: globalThis.JSZip }; },
    isHoliday: ds => holidays().has(ds),
    today: todayStr,
    storage: localStorage,
    update: mutate => updateSchedules(mutate),
    // ⑤ 대행비: 목표 도구 화면이 떠 있으면 그 설정, 아니면 기본(0.8 / 0.85)
    agency: () => { try { const c = (0, eval)('cfg')(); return { tb: c.agencyRateTb || RATES.agency.tb, sp: c.agencyRateSp || RATES.agency.sp }; } catch { return RATES.agency; } },
    log,
    now: () => Date.now(),
  });
  window.HUB_BOOKING = feed;
  let last = 0;
  const tick = () => { if (!auth.current() || Date.now() - last < 60000) return; last = Date.now(); feed.run().catch(e => console.error(e)); };
  const later = () => tick();
  if (typeof requestIdleCallback === 'function') requestIdleCallback(later, { timeout: 5000 }); else setTimeout(later, 2000);
  setInterval(() => { last = 0; tick(); }, 10 * 60000);
  window.addEventListener('hashchange', tick);
  return feed;
}
