// 이 파일이 하는 일: 「오늘 할 일」 현황판의 줄 상태를 정한다(순수 함수, 2026-12-10 설계 docs/superpowers/specs/2026-12-10-hub-today-board-design.md).
//   하루 순서(사용자 확정): 준비(감시 프로그램·온마 광고비 글·부킹) → 아침(분배방·오전 보고 발송·결과 파일·목표 공유)
//   → 오후(15-1·오후 수량 나누기·오후 분배방·추가 분배 보고 발송) → 이번 주(차주 예상).
//   「했다」 = 공용폴더 작업기록(모든 계정) + 감시 프로그램 결과 파일. 결과 파일의 보낸 사람 이름(by)·문구(message)는 쓰지 않는다.
// 읽고 쓰는 저장소 키: 없음(home.mjs가 읽어 넘김) / 부르는 감시 프로그램 파일: 없음(감시_상태_*.json·목표공유_결과.json·보고발송_결과.json 모양만 안다)

export const BEAT_MS = 3 * 60 * 1000;
export const SPLIT_HOUR = 13; // 작업기록은 오전·오후가 같은 이름 → 이 시각 전/후로 나눈다
export const PM_HOUR = 14; // 오후 줄이 「지금 할 일」이 되는 시각
export const WATCH_OFF_NOTE = '사용자 PC의 감시 프로그램이 꺼져 있습니다. 분배방·보고 발송·목표 공유가 처리되지 않습니다.';

const pad = n => String(n).padStart(2, '0');
const dayOf = t => { const d = new Date(t); return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()); };
const hourOf = t => new Date(t).getHours();
const num = v => (typeof v === 'number' && Number.isFinite(v) ? v : null);
const short = s => String(s || '').slice(0, 60);

const ROWS = [
  { id: 'watch', group: '준비', label: '감시 프로그램(사용자 PC)' },
  { id: 'perf', group: '준비', label: '온마 광고비 글' },
  { id: 'booking', group: '준비', label: '부킹 파일', href: '#/settings/booking' },
  { id: 'rooms-am', group: '아침', label: '분배방 만들기(오전 일반)', href: '#/dist/rooms', action: '분배방 요청', half: 'am' },
  { id: 'report-am', group: '아침', label: '오전 분배 보고 발송', href: '#/detail/report', action: '보고 발송', half: 'am' },
  { id: 'result', group: '아침', label: '결과 파일 만들기', href: '#/dist/today', action: '결과 파일' },
  { id: 'share', group: '아침', label: '목표 공유(메터모스트·현황판)', href: '#/dist/today', action: '목표 공유' },
  { id: 'inflow', group: '오후', label: '15-1 불러오기 → 오후 수량 나누기', href: '#/dist/afternoon', action: '15-1 불러오기', half: 'pm' },
  { id: 'rooms-pm', group: '오후', label: '오후 분배방', href: '#/dist/rooms', action: '분배방 요청', half: 'pm' },
  { id: 'report-pm', group: '오후', label: '추가 분배 보고 발송', href: '#/detail/report', action: '보고 발송', half: 'pm' },
  { id: 'week', group: '이번 주', label: '차주 예상', href: '#/forecast/prediction' },
];

/** input → { next, rows, localOnly } (rows 모양은 계획서 Task 2) */
export function boardModel(input) {
  const i = input || {};
  const now = num(i.now) ?? Date.now(), today = i.today || dayOf(now);
  const isToday = t => num(t) != null && dayOf(t) === today;
  const half = t => (hourOf(t) < SPLIT_HOUR ? 'am' : 'pm');
  const logs = (Array.isArray(i.logs) ? i.logs : []).filter(e => e && isToday(e.at)).sort((a, b) => a.at - b.at);
  const lastLog = (action, h) => { let x = null; for (const e of logs) if (e.action === action && (!h || half(e.at) === h)) x = e; return x; };

  // 보고 발송 결과: 오늘 분배일만. 「분배 현황 보고 · 오전 일반」만 오전(시각보다 우선).
  //   그 밖(추가 보고·재보고 — 재보고 이름에도 「오전 일반 + …」이 들어감)은 13시 이후 것만 오후, 오전 타임보드 추가 보고는 줄에 쓰지 않음(QA I-1)
  const reports = { am: null, pm: null };
  if (i.reportRes && typeof i.reportRes === 'object') {
    for (const r of Object.values(i.reportRes)) {
      if (!r || typeof r !== 'object' || !isToday(r.at) || (r.distDate && r.distDate !== today)) continue;
      const h = /^분배 현황 보고 · 오전 일반$/.test(String(r.what || '').trim()) ? 'am' : half(r.at) === 'pm' ? 'pm' : null;
      if (!h) continue;
      if (!reports[h] || r.at >= reports[h].at) reports[h] = r;
    }
  }
  const share = i.shareRes && typeof i.shareRes === 'object' && isToday(i.shareRes.at) ? i.shareRes : null;

  const rows = ROWS.map(d => {
    const r = { id: d.id, group: d.group, label: d.label, state: 'todo', note: '' };
    if (d.href) r.href = d.href;
    return r;
  });
  const get = id => rows.find(r => r.id === id);
  const done = (r, at, user) => { r.state = 'done'; if (at != null) r.at = at; if (user) r.user = user; };

  // 준비
  const b = i.beats || {}, w = get('watch');
  const alive = k => num(b[k]) != null && now - b[k] <= BEAT_MS;
  if (alive('watch') && alive('rooms')) done(w, Math.min(b.watch, b.rooms)); else { w.state = 'warn'; w.note = WATCH_OFF_NOTE; }
  const p = get('perf');
  if (isToday(i.perfAt)) done(p, i.perfAt); else { p.state = 'warn'; p.note = '오늘 온마 광고비 글을 아직 못 불러왔습니다.'; }
  const bk = get('booking'), cc = Number(i.checkCount) || 0;
  if (!i.booking || typeof i.booking !== 'object') { bk.state = 'warn'; bk.note = '공용폴더에 부킹 파일이 없습니다.'; }
  else if (cc > 0) { bk.state = 'warn'; bk.note = '확인 필요 ' + cc + '개'; if (num(i.booking.copiedAt) != null) bk.at = i.booking.copiedAt; }
  else done(bk, num(i.booking.copiedAt));

  // 아침·오후
  for (const d of ROWS.filter(x => x.action)) {
    const r = get(d.id), e = lastLog(d.action, d.half);
    if (e) done(r, e.at, e.user);
  }
  for (const h of ['am', 'pm']) {
    const res = reports[h], r = get('report-' + h);
    if (!res) continue;
    if (res.ok) { if (r.state !== 'done') done(r, res.at); }
    else { r.state = 'warn'; r.note = short(res.error || '보고 발송에 실패했습니다.'); r.at = res.at; }
  }
  if (share) {
    const r = get('share');
    if ((share.mm && share.mm.ok === false) || share.error) { r.state = 'warn'; r.note = short(share.error || (share.mm && share.mm.error) || '목표 공유에 실패했습니다.'); r.at = share.at; }
    else if (r.state !== 'done') done(r, share.at);
  }

  // 지금 할 일: 아침 → 오후 순서에서 아직 안 한 첫 줄. 오후 줄은 14시 전이면 「14시부터」
  let next = null;
  for (const r of rows.filter(x => x.group === '아침' || x.group === '오후')) {
    if (r.state === 'done' || r.state === 'warn') continue;
    if (r.group === '오후' && hourOf(now) < PM_HOUR) { r.state = 'later'; r.note = '14시부터'; continue; }
    if (!next) { next = r; r.state = 'now'; }
  }

  // 이번 주
  const wk = get('week'), nw = i.nextWeek && typeof i.nextWeek === 'object' ? i.nextWeek : { count: 0, dirty: false };
  wk.note = '다음 주 스케줄 ' + (Number(nw.count) || 0) + '개';
  if (nw.dirty) { wk.state = 'warn'; wk.note += ' · 올리지 않은 변경이 있습니다'; } else wk.state = 'done';

  return { next, rows, localOnly: !!i.localOnly };
}
