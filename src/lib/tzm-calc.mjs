// 이 파일이 하는 일: 톡이즈 오전 분배 계산(엑셀 톡이즈_DB분배 「DB분배 계산」 시트 공식을 그대로 옮김, 설계 3-1장).
//   - 보유 DB(유입일·ML계열)와 사람(그룹·오늘 근태·전날 근태), 분배조정 목록 → 그룹별 수량, CMS 15-14 로직 비중, 개인 수량
//   - 1인당 평균이 상한(35)을 넘는 날은 커트라인 유입일과 보류할 건수(같은 분은 보류 안 함, 보류 여유만큼 늦춤)
//   순수 계산만 한다(브라우저 API·CMS 없음). 전날 근태 기준일 계산은 부르는 쪽이 하고 attPrev에 그 날 값을 넣어 준다.
// 읽고 쓰는 저장소 키: 없음
// 부르는 감시 프로그램 파일: 없음

/** 기준값(엑셀 노란 칸). cap = 1인당 상한, halfToday·absentPrev = 오늘 오전·오후 / 전날 결근 비율,
 *  late = 전날 지각 차감 개수, base = CMS 기준 비중(톡이즈1·2·3), holdSlack = 보류 여유(건), iter = 반복 보정 횟수 */
export const TZM_DEFAULTS = {
  cap: 35, halfToday: 0.5, absentPrev: 0.5,
  late: { m10: 1, m20: 2, over20: 3 },
  base: { hi: [0.48, 0.33, 0.19], lo: [0.09, 0.34, 0.57] },
  holdSlack: 0, teams: ['8', '9', '11', '18'], iter: 10,
};

/** CMS 15-14 로직 seq(상위 = 로직 6, 4계열 = 로직 7, 5·6계열 = 로직 9)와 코디 그룹 seq(톡이즈1~4) */
// 15-14 로직 칸 열쇠(처음 만든 때의 seq). 진짜 seq는 로직을 지우고 새로 만들면 바뀌므로
// cms_auto가 CMS에 갈 때마다 아래 이름으로 찾아 바꿔 끼운다(12-17 사용자: 로직은 마음대로 추가·삭제, 이름은 그대로)
export const TZM_LOGIC = { hi: 24, m4: 25, m56: 54 };
export const TZM_LOGIC_NAME = { hi: '톡이즈 상위', m4: '톡이즈 4계열', m56: '톡이즈 5계열' };
export const TZM_GROUP_SEQ = [9, 10, 11, 20];
export const TZM_GROUPS = ['톡이즈1', '톡이즈2', '톡이즈3', '톡이즈4'];

const has = (s, w) => String(s == null ? '' : s).includes(w);
const div = (a, b) => (b === 0 || !Number.isFinite(a / b) ? 0 : a / b);   // 엑셀 IFERROR(a/b, 0)
const floor = x => Math.floor(x + 1e-9);                                    // 엑셀 ROUNDDOWN(x, 0), 부동소수 꼬리 보정
const pct1 = x => Math.round(x * 1000) / 10;                                // 비율 → 소수 1자리 %
/** 근태 글에서 「 **」 표시를 뗀다(엑셀 SUBSTITUTE(...," **","")) */
const clean = s => String(s == null ? '' : s).split(' **').join('').trim();

function mergeSettings(s = {}) {
  return {
    ...TZM_DEFAULTS, ...s,
    late: { ...TZM_DEFAULTS.late, ...(s.late || {}) },
    base: { ...TZM_DEFAULTS.base, ...(s.base || {}) },
  };
}

/** 오늘 근태 원본(근태 시트 C열) → 엑셀 D열 표시값. 오전·오후·지각이 있으면 「출근(원본)」, 이미 「출근(」로 시작하면 그대로 */
export function tzmShowToday(raw) {
  const v = clean(raw);
  if (v.startsWith('출근(')) return v;
  return has(v, '오전') || has(v, '오후') || has(v, '지각') ? `출근(${v})` : v;
}

/** 인원 환산(엑셀 E). attToday는 표시값(D, 「출근(오전 반차)」 꼴). 출근이 없으면 0 */
export function tzmAttFactor(attToday, attPrev, ratio, s = TZM_DEFAULTS) {
  const d = clean(attToday), f = clean(attPrev);
  if (!has(d, '출근')) return 0;
  const today = has(d, '오전') || has(d, '오후') ? s.halfToday : 1;
  const prev = has(f, '결근') ? s.absentPrev : 1;
  return today * prev * ratio;
}

/** 지각 차감(엑셀 G, 인원 환산이 0인 경우는 부르는 쪽에서 0으로) */
export function tzmLate(attPrev, s = TZM_DEFAULTS) {
  const f = clean(attPrev);
  if (has(f, '20분 초과')) return s.late.over20;
  if (has(f, '20분')) return s.late.m20;
  if (has(f, '10분')) return s.late.m10;
  return 0;
}

/** 조정 사유(엑셀 Q). p = {attToday 또는 attShow, attPrev, factor, late, ratio, adjNote}. 「50%」는 엑셀처럼 글자 그대로 */
export function tzmReason(p) {
  if (!p.factor) return '';
  const d = p.attShow != null ? clean(p.attShow) : tzmShowToday(p.attToday);
  const f = clean(p.attPrev), ratio = p.ratio == null ? 1 : p.ratio, note = p.adjNote || '';
  let q = '';
  if (has(d, '오전') || has(d, '오후')) q += `, 오늘 ${d.slice(3, d.length - 1)} 50%`;
  if (has(f, '결근')) q += `, 전날 ${f} 50%`;
  if (p.late > 0) q += `, 전날 ${f} −${p.late}개`;
  if (ratio !== 1) q += `, 분배조정 ${Math.round(ratio * 100)}%${note ? ` (${note})` : ''}`;
  return q.slice(2, 202);
}

/** 분배일이 기간 안에 드는 첫 조정 줄(엑셀 분배조정 K열 MATCH). 시작·종료·비율이 비면 안 씀.
 *  이름은 빈칸을 무시하고 맞춘다(엑셀 시트와 CMS 이름의 띄어쓰기가 다를 수 있음) */
const nameKey = s => String(s == null ? '' : s).replace(/\s+/g, '');
function adjustOf(name, date, adjust) {
  const k = nameKey(name);
  if (!k) return null;
  for (const a of adjust || []) {
    if (!a || nameKey(a.name) !== k || !a.start || !a.end || a.ratio == null || a.ratio === '') continue;
    if (date >= a.start && date <= a.end) return a;
  }
  return null;
}

const ML = { 0: 'hi', 1: 'hi', 2: 'hi', 3: 'hi', 4: 'm4', 5: 'm56', 6: 'm56' };
function countML(rows) {
  const c = { hi: 0, m4: 0, m56: 0 };
  for (const [, ml] of rows) {
    const m = String(ml == null ? '' : ml).trim();
    const k = /^[0-6]$/.test(m) ? ML[m] : null;
    if (k) c[k]++;
  }
  return { ...c, lo: c.m4 + c.m56 };
}

/** 2×3 반복 보정(엑셀 83~103행): 행 합을 hiN·loN에, 열 합을 targets에 맞추기를 iter번 */
function fitGrid(hiN, loN, targets, base, iter) {
  let hi = base.hi.map(w => hiN * w), lo = base.lo.map(w => loN * w);
  for (let k = 0; k < iter; k++) {
    const sh = hi[0] + hi[1] + hi[2], sl = lo[0] + lo[1] + lo[2];
    hi = hi.map(x => div(x * hiN, sh));
    lo = lo.map(x => div(x * loN, sl));
    const h2 = hi.map((x, j) => div(x * targets[j], x + lo[j]));
    const l2 = lo.map((x, j) => div(x * targets[j], x + hi[j]));
    hi = h2; lo = l2;
  }
  return { hi, lo };
}

/**
 * 오전 분배 계획. inflow = [[유입일 'YYYY-MM-DD HH:MM:SS', ML계열 글자]], people = [{name, group, attToday(원본), attPrev}],
 * adjust = [{name, start, end, ratio, reason}] (날짜 'YYYY-MM-DD'), date = 분배일 'YYYY-MM-DD'.
 * 엑셀 칸: counts = 9행, use = 10행, heads = 12행, avg = C13, total = C14, targets = C76:C78, t4Target = C79,
 * grid = C23:E24, perHead = C27:F27, weights = 17~19행(%), cutoff·holdN = 보류(설계 5-1장).
 */
export function tzmPlan(args = {}) {
  const r1 = planPre(args);
  if (!r1.spill || !r1.spill.length) return r1;
  // 틱톡 잔여 몫은 일반 DB가 줄어든 뒤의 실제 수량 기준으로 다시(그래야 조수호 합이 다른 사람 하루 몫을 넘지 않음)
  const from = {};
  for (const r of r1.people) from[nameKey(r.name)] = r;
  return planPre(args, from);
}

/** 일반 그룹 몫에서 뺄 DB인지(12-21 사용자: 기존 그룹 인원은 틱톡을 뺀 수량으로). 15-14 일반 로직(상위·4계열·5계열·잔량)은 모두 틱톡 제외라
 *  틱톡을 넣고 짜면 그만큼 덜 나간다. 전량 로직(대상자 유무 상관없이)의 내부코드 조건, 전량 로직이 없으면 매체코드에 tiktok */
export function tzmSoloTest(pre = []) {
  const solo = (pre || []).filter(tzmIsSolo);
  const rules = solo.length ? solo : [{ inner: 'tiktok', innerEx: '' }];
  const list = v => String(v == null ? '' : v).split(',').map(x => x.trim().toLowerCase()).filter(Boolean);
  const R = rules.map(l => ({ inc: list(l.inner), exc: list(l.innerEx) }));
  return row => {
    const code = String(row && row[2] != null ? row[2] : '').toLowerCase();
    return !!code && R.some(r => r.inc.some(c => code.includes(c)) && !r.exc.some(c => code.includes(c)));
  };
}

function planPre({ date, inflow = [], people = [], adjust = [], settings, pre = [] } = {}, roomFrom = null) {
  // 틱톡(전량 로직 DB)은 일반 그룹 몫에 넣지 않는다(12-21 사용자). 톡이즈4(전량 로직 대상자)가 받는 날은 평소 수량을 전체로 잡고
  //   (그래야 톡이즈4 평소 수량이 다른 사람과 같음) 일반 인원은 아래 2차 계산에서 틱톡을 뺀 DB로 나눈다.
  //   받을 사람이 없는 날(대상자 없음·톡이즈4 모두 휴무)은 처음부터 틱톡을 빼고 1인 수량·상한일·커트라인을 잡는다.
  //   보류는 15-1에서 시각으로 걸려 커트라인 뒤 틱톡도 같이 보류되므로 보류 건수는 틱톡까지 센다
  //   12-22 사용자: 김병준·조은혜·조수호도 하루 최대 = 다른 사람 기준 수량. 그 안에서만 틱톡을 받고 넘는 틱톡은 오전에 남긴다.
  //   그래서 1인 기준 수량은 「틱톡을 뺀 DB + 실제로 나갈 틱톡」으로 잡는다(나갈 틱톡 = 톡이즈4 평소 수량 합 + 조수호 남은 칸, 기준 수량에 따라 바뀌어 몇 번 맞춤)
  const isTT = tzmSoloTest(pre);
  const regular = inflow.filter(r => !isTT(r)), tt = inflow.length - regular.length;
  const ttRows = inflow.filter(isTT).sort((a, b) => String(a[0] || '').localeCompare(String(b[0] || '')));
  // 전량 로직(틱톡)에 톡이즈4가 있으면 톡이즈4가 아닌 대상자(조수호)는 「남을 때만」 받는 사람(12-21 사용자: 같은 로직 안에서 같이 나가게).
  //   평소 몫 나누기·앞 로직 계산에서는 빼고, 남는 틱톡만 room(기준 수량 − 자기 수량) 안에서 준다
  const { logics, spill } = tzmSoloExtra(pre, people);
  const soloMem = [...new Set(logics.filter(tzmIsSolo).flatMap(l => l.members.map(nameKey)))];
  const spillMem = [...new Set(spill.flatMap(l => (l.members || []).map(nameKey)))];
  const planWith = g => planCore({ date, inflow: g > 0 ? regular.concat(ttRows.slice(0, g)) : regular, people, adjust, settings });
  const roomOf = (p, k) => { const r = p.people.find(x => nameKey(x.name) === k); return r && r.send > 0 ? Math.max(0, p.base - r.send) : 0; };
  const takeOf = p => Math.min(tt, soloMem.reduce((a, k) => a + ((p.people.find(x => nameKey(x.name) === k) || {}).send || 0), 0) + spillMem.reduce((a, k) => a + roomOf(p, k), 0));
  let g = tt, p1 = planWith(g);
  for (let i = 0; i < 8 && tt > 0; i++) {   // 나갈 틱톡이 줄면 기준 수량도 줄어 다시 셈. 늘어나는 쪽(반올림 흔들림)으로는 안 감
    const c = takeOf(p1);
    if (c >= g) break;
    g = c; p1 = planWith(g);
  }
  const absorb = tt > 0 && soloMem.some(k => ((p1.people.find(x => nameKey(x.name) === k) || {}).send || 0) > 0);
  p1.tt = tt; p1.ttAbsorb = absorb; p1.ttLeft = tt;   // 전량 로직 계산이 돌면 아래에서 실제로 남는 수로 바꿈
  if (g < tt && p1.cutoff) { const cm = p1.cutoff.slice(0, 16); p1.holdN = inflow.filter(r => r[0] && String(r[0]).slice(0, 16) > cm).length; }
  if (!logics.length) return { ...p1, pre: null };
  // 앞 로직(15-14에서 「톡이즈 상위」보다 위, 메타·G3 등)이 먼저 가져갈 DB를 뺀다(12-17 사용자).
  // 그 사람 수량(1차 계산)만큼 오래된 DB부터 채운다고 보고, 상한일이면 커트라인까지만 본다
  const cutMin = p1.capDay && p1.cutoff ? p1.cutoff.slice(0, 16) : null;
  const eligible = cutMin ? inflow.filter(r => !r[0] || String(r[0]).slice(0, 16) <= cutMin) : inflow;
  const cap = {};
  for (const r of p1.people) cap[nameKey(r.name)] = r.send;
  // 틱톡 잔여(2026-12-21 사용자): 톡이즈4가 평소 수량까지 받고도 남으면, 남을 때만 받는 사람(분배조정으로 덜 받는 사람)에게
  //   자기 수량과 합해 기준 수량까지만(12-22 사용자). 그래도 남는 틱톡은 남긴다
  const room = {}, spillName = {};
  for (const l of spill) for (const m of l.members || []) {
    const k = nameKey(m), r = (roomFrom && roomFrom[k]) || p1.people.find(x => nameKey(x.name) === k);
    if (!r || !(r.send > 0)) continue;
    const x = Math.max(0, p1.base - r.send);
    if (!x) continue;
    room[k] = x; spillName[k] = { name: r.name, logic: l.name, seq: l.seq };
  }
  const so = tzmSolo({ inflow: eligible, logics, cap, room });
  for (const k of Object.keys(so.raised)) cap[k] = so.sum[k];
  const t = tzmPreTake({ inflow: eligible, pre: logics, cap });
  t.solo = so.list;
  // 틱톡 잔여 몫 DB도 일반 계산에서 뺀다(전량 로직에 맞는 DB 중 아직 안 잡힌 것. 실제로는 같은 로직에서 섞여 나가지만 건수만 맞으면 됨)
  let sx = Object.values(so.spill).reduce((a, b) => a + b, 0);
  if (sx > 0) {
    const solo = logics.filter(tzmIsSolo), ord = eligible.map((r, i) => i).sort((a, b) => String(eligible[a][0] || '').localeCompare(String(eligible[b][0] || '')) || a - b);
    for (const i of ord) { if (!sx) break; if (!t.taken.has(i) && solo.some(l => tzmPreMatch(eligible[i], l))) { t.taken.add(i); sx--; } }
    t.total = t.taken.size;
  }
  const spillOut = Object.entries(so.spill).filter(([, n]) => n > 0).map(([k, n]) => ({ ...spillName[k], n, room: room[k] }));
  p1.ttLeft = so.list.reduce((a, x) => a + (x.left || 0), 0);
  if (!t.total) return { ...p1, pre: t, spill: spillOut };
  const scale = {};
  for (const [k, g] of Object.entries(t.got)) scale[k] = cap[k] > 0 ? Math.max(0, 1 - g / cap[k]) : 0;
  const rest = eligible.filter((r, i) => !t.taken.has(i) && !isTT(r));   // 톡이즈4가 못 받은 틱톡도 일반 몫에는 안 넣음(일반 로직은 틱톡 제외)
  // 2차: 남은 DB·남은 인원으로 비중. 상한일 판단·커트라인·보류는 1차 값(보류는 전체 DB에 거는 것이라)
  const p2 = planCore({ date, inflow: rest, people, adjust, settings: { ...settings, cap: Infinity }, scale, base: p1.capDay ? p1.base : null });
  const out = p2.people.map((r, i) => {
    const g = t.got[nameKey(r.name)] || 0;
    if (!g) return r;
    const r1 = p1.people[i];
    const k = nameKey(r.name), up = Object.prototype.hasOwnProperty.call(so.raised, k);
    const note = up
      ? so.list.filter(x => x.share[k] != null).map(x => `${x.name} ${x.n}건 중 ${x.share[k]}건`).join(', ') + `(평소 ${so.raised[k]}건)`
      : `${t.byPerson[k].join('·')} ${g}건 먼저`;
    // 인원 환산·지각은 1차 값으로 둔다(꽉 찬 사람이 결근처럼 보이지 않게). 2차 수량(남은 몫) + 앞 로직 몫
    const reason = [r1.reason, note].filter(Boolean).join(', ');
    return { ...r, factor: r1.factor, late: r1.late, calc: r.calc + g, send: r.send + g, reason, adjusted: true, pre: g };
  }).map(r => {
    // 틱톡 잔여: send(일반 수량)는 그대로, 따로 받을 틱톡 수는 spill로(실제 분배 때 이 사람 한도에 더함)
    const x = so.spill[nameKey(r.name)] || 0;
    return x ? { ...r, spill: x, reason: [r.reason, `틱톡 잔여 ${x}건 따로`].filter(Boolean).join(', ') } : r;
  });
  return { ...p2, counts: p1.counts, headSum: p1.headSum, avg: p1.avg, capDay: p1.capDay, total: p1.total, cutoff: p1.cutoff, holdN: p1.holdN, base: p1.base, tt, ttAbsorb: p1.ttAbsorb, ttLeft: p1.ttLeft, people: out, pre: t, spill: spillOut };
}

const ALL_AGE = ['10', '20', '30', '40', '50', '60', '00'];
/** DB가 앞 로직 조건에 맞는지. row = [유입일, ML계열, 매체코드, 연령대 코드]. inner·innerEx = 쉼표로 나눈 내부코드(대소문자 무시, 포함),
 *  ml = ML계열 목록(비면 모두), age = 연령대 코드 글('10,20,30', 비거나 전부면 조건 없음, 연령대 없는 옛 데이터는 안 맞음) */
export function tzmPreMatch(row, l) {
  const code = String(row && row[2] != null ? row[2] : '').toLowerCase();
  const list = v => String(v == null ? '' : v).split(',').map(x => x.trim().toLowerCase()).filter(Boolean);
  const inc = list(l.inner), exc = list(l.innerEx);
  if (inc.length && !inc.some(c => code.includes(c))) return false;
  if (exc.some(c => code.includes(c))) return false;
  const ml = (l.ml || []).map(String);
  if (ml.length && !ml.includes(String(row[1] == null ? '' : row[1]).trim())) return false;
  const ages = list(l.age);
  if (!ages.length || ALL_AGE.every(a => ages.includes(a))) return true;
  return row[3] != null && ages.includes(String(row[3]).trim());
}

/**
 * 앞 로직이 가져갈 DB. pre = [{name, inner, innerEx, ml, members:[이름]}](15-14 순서), cap = {이름(빈칸 없앤): 수량}.
 * 로직 순서대로, 맞는 DB를 오래된 것부터 대상자 중 덜 받은 사람에게 하나씩(가중치는 같다고 봄), 수량이 차면 멈춘다.
 * → {total, taken:Set(inflow 순번), got:{이름키:n}, byPerson:{이름키:[로직 이름]}, byLogic:[{name, matched, taken}]}
 */
export function tzmPreTake({ inflow = [], pre = [], cap = {} } = {}) {
  const order = inflow.map((r, i) => i).sort((a, b) => String(inflow[a][0] || '').localeCompare(String(inflow[b][0] || '')) || a - b);
  const taken = new Set(), got = {}, byPerson = {}, byLogic = [];
  for (const l of pre) {
    const mem = [...new Set((l.members || []).map(nameKey))].filter(k => (cap[k] || 0) > 0);
    let matched = 0, n = 0;
    for (const i of order) {
      if (taken.has(i) || !tzmPreMatch(inflow[i], l)) continue;
      matched++;
      const open = mem.filter(k => (got[k] || 0) < cap[k]);
      if (!open.length) continue;
      const k = open.reduce((a, b) => ((got[b] || 0) < (got[a] || 0) ? b : a));
      got[k] = (got[k] || 0) + 1; taken.add(i); n++;
      const ln = byPerson[k] || (byPerson[k] = []);
      if (!ln.includes(l.name)) ln.push(l.name);
    }
    byLogic.push({ name: l.name, matched, taken: n });
  }
  return { total: taken.size, taken, got, byPerson, byLogic };
}

const ALL_ML = ['0', '1', '2', '3', '4', '5', '6', '7', '8', '9'];
/** 전량 로직 = 내부코드 조건이 있고 ML계열을 0~9 전부 고른 앞 로직(지금은 「틱톡」, 매체가 바뀌어도 같은 모양이면 알아봄, 12-18 사용자).
 *  메타·G3처럼 계열을 나눈 로직은 아님 */
export function tzmIsSolo(l) {
  if (!l || !String(l.inner || '').trim()) return false;
  const ml = (l.ml || []).map(x => String(x).trim());
  return ALL_ML.every(x => ml.includes(x));
}

/**
 * 전량 로직마다 그날 맞는 건수를 일하는 대상자(1차 수량 > 0)가 똑같이 나눈 몫(12-18 사용자 B안).
 * 홀수면 명단 앞사람이 1건 더, 한 사람이 쉬면 남은 사람이 다. 몫은 평소 수량까지만(12-22 사용자, 예전 B안 「몫이 크면 그 몫이 수량」은 없앰),
 * 넘는 건 room 사람에게, 그래도 남으면 left(아무도 안 받음, 오전에 남김).
 * 앞선 앞 로직이 가져갈 건 빼고 센다.
 * → {list:[{name, n, share:{이름키:몫}, spill, left}], sum:{이름키:몫 합}, raised:{이름키:평소 수량}(몫이 더 커서 올린 사람 — 이제 생기지 않음), spill}
 */
export function tzmSolo({ inflow = [], logics = [], cap = {}, room = {} } = {}) {
  const idx = logics.map((l, i) => (tzmIsSolo(l) ? i : -1)).filter(i => i >= 0);
  const mems = idx.map(i => [...new Set((logics[i].members || []).map(nameKey))].filter(k => (cap[k] || 0) > 0));
  const open = { ...cap };
  for (const m of mems) for (const k of m) open[k] = Infinity;
  const probe = idx.length ? tzmPreTake({ inflow, pre: logics, cap: open }) : null;
  //   room = {이름키: 틱톡 잔여로 더 받을 수 있는 수}(2026-12-21): 대상자 평소 수량 합을 넘는 몫은 먼저 room 사람에게(고르게)
  //   12-22 사용자: 대상자도 평소 수량(cap)까지만. 그래도 남는 건 아무도 안 받음(left, 오전에 남김)
  const left = { ...room }, spill = {}, capLeft = { ...cap };
  const list = idx.map((i, j) => {
    const n = probe.byLogic[i].matched, mem = mems[j], share = {};
    let over = Math.max(0, n - mem.reduce((a, k) => a + (capLeft[k] || 0), 0)), x = 0;
    while (over > 0) {
      const k = Object.keys(left).filter(k => left[k] > 0).sort((a, b) => (spill[a] || 0) - (spill[b] || 0) || a.localeCompare(b))[0];
      if (!k) break;
      left[k]--; spill[k] = (spill[k] || 0) + 1; over--; x++;
    }
    // 명단 순서로 한 건씩 돌아가며(평소 수량이 찬 사람은 건너뜀) = 넉넉한 날은 예전처럼 고르게, 홀수면 앞사람이 1건 더
    let m = n - x;
    mem.forEach(k => { share[k] = 0; });
    for (let moved = true; m > 0 && moved;) {
      moved = false;
      for (const k of mem) { if (m > 0 && share[k] < (capLeft[k] || 0)) { share[k]++; m--; moved = true; } }
    }
    mem.forEach(k => { capLeft[k] = (capLeft[k] || 0) - share[k]; });
    return { name: logics[i].name, seq: logics[i].seq, n, share, spill: x, left: m };
  });
  const sum = {};
  for (const x of list) for (const [k, v] of Object.entries(x.share)) sum[k] = (sum[k] || 0) + v;
  const raised = {};
  for (const [k, v] of Object.entries(sum)) if (v > (cap[k] || 0)) raised[k] = cap[k] || 0;
  return { list, sum, raised, spill };
}

/**
 * 전량 로직(틱톡) 대상자 나누기(12-21 사용자: 조수호도 같은 로직에서 같이 나가게). 대상자에 톡이즈4가 있으면 톡이즈4가 아닌 사람은
 * 「남을 때만 받는 사람」(extra). people = [{name, group}].
 * → {logics: 앞 로직(전량 로직 대상자는 톡이즈4만 남김, 명단에 없는 이름은 그대로), spill: [{name, seq, members:[extra 이름]}]}
 */
export function tzmSoloExtra(pre = [], people = []) {
  const grp = {};
  for (const r of people || []) if (r && r.name) grp[nameKey(r.name)] = r.group;
  const spill = [];
  const logics = (pre || []).filter(l => l && Array.isArray(l.members) && l.members.length).map(l => {
    if (!tzmIsSolo(l) || !l.members.some(m => grp[nameKey(m)] === '톡이즈4')) return l;
    const extra = l.members.filter(m => grp[nameKey(m)] && grp[nameKey(m)] !== '톡이즈4');
    if (!extra.length) return l;
    spill.push({ name: l.name, seq: l.seq, members: extra });
    return { ...l, members: l.members.filter(m => !extra.includes(m)) };
  });
  return { logics, spill };
}

/** 1차·2차 계산 본체. scale = {이름키: 인원 환산에 곱할 값}(앞 로직으로 일부 찬 사람), base = 1인 기본 수량을 이 값으로 */
function planCore({ date, inflow = [], people = [], adjust = [], settings, scale = null, base: baseIn = null } = {}) {
  const s = mergeSettings(settings);

  // ④ 사람: 인원 환산·지각 차감(그룹 1인당 DB가 나와야 개인 수량을 셀 수 있어 두 번에 나눔)
  const rows = people.map(p => {
    const a = adjustOf(p.name, date, adjust);
    const ratio = a ? Number(a.ratio) : 1;
    const attShow = tzmShowToday(p.attToday), attPrev = clean(p.attPrev);
    const sc = scale && Object.prototype.hasOwnProperty.call(scale, nameKey(p.name)) ? scale[nameKey(p.name)] : 1;
    const factor = tzmAttFactor(attShow, attPrev, ratio, s) * sc;
    const late = factor === 0 || sc < 1 ? 0 : tzmLate(attPrev, s);   // 앞 로직으로 일부 찬 사람은 1차 수량에 이미 차감됨
    return { name: p.name, group: p.group, attToday: clean(p.attToday), attShow, attPrev, ratio, adjNote: a ? a.reason || '' : '', factor, late, part: sc < 1 };
  });
  const heads = TZM_GROUPS.map(g => rows.filter(r => r.group === g).reduce((t, r) => t + r.factor, 0));
  const headSum = heads[0] + heads[1] + heads[2] + heads[3];
  const heads123 = heads[0] + heads[1] + heads[2];

  // ① 보유 DB
  const counts = countML(inflow);
  counts.all = counts.hi + counts.lo;
  const avg = div(counts.all, headSum);
  const capDay = avg > s.cap;
  const t4Target = Math.min((capDay ? s.cap : floor(avg)) * heads[3], counts.m56);
  const total = capDay ? Math.min(counts.all, floor(t4Target + s.cap * heads123)) : counts.all;

  // 상한 초과일: 커트라인(total번째로 이른 유입일)까지만 분배 대상. 보류는 여유만큼 늦추고 같은 분은 남김
  const dated = inflow.filter(r => r[0]).map(r => String(r[0])).sort();
  let use = { hi: counts.hi, m4: counts.m4, m56: counts.m56, lo: counts.lo }, cutoff = null, holdN = 0;
  if (capDay && total >= 1 && dated.length) {
    const excelCut = dated[Math.min(total, dated.length) - 1];
    const u = countML(inflow.filter(r => r[0] && String(r[0]) <= excelCut));
    use = { hi: u.hi, m4: u.m4, m56: u.m56, lo: u.lo };
    cutoff = dated[Math.min(total - 1 + Math.max(0, Math.floor(s.holdSlack) || 0), dated.length - 1)];
    const cutMin = cutoff.slice(0, 16);
    holdN = dated.filter(t => t.slice(0, 16) > cutMin).length;
  }

  // ⑤ 목표와 반복 보정
  const targets = [0, 1, 2].map(j => (capDay ? s.cap * heads[j] : div((counts.all - t4Target) * heads[j], heads123)));
  const loN = use.lo - t4Target;
  const grid = fitGrid(use.hi, loN, targets, s.base, s.iter);

  // ② CMS 비중(17~19행)
  const g23 = grid.hi[0] + grid.hi[1] + grid.hi[2];
  const g24 = grid.lo[0] + grid.lo[1] + grid.lo[2] + t4Target;
  const r17 = grid.hi.map(x => div(x, g23));
  const r18 = grid.lo.map(x => div(x, g24 - t4Target));
  // 5·6계열이 0건이면 엑셀은 모두 0이 되지만, 그날은 톡이즈4 몫이 없으니 4계열 비중을 그대로 씀(내 판단)
  const r19 = use.m56 > 0 ? grid.lo.map(x => div(x * (use.m56 - t4Target) / (g24 - t4Target), use.m56)) : r18.slice();
  const f19 = div(t4Target, use.m56);
  const [g1, g2, g3, g4] = TZM_GROUP_SEQ;
  const weights = {
    [TZM_LOGIC.hi]: { [g1]: pct1(r17[0]), [g2]: pct1(r17[1]), [g3]: pct1(r17[2]) },
    [TZM_LOGIC.m4]: { [g1]: pct1(r18[0]), [g2]: pct1(r18[1]), [g3]: pct1(r18[2]) },
    [TZM_LOGIC.m56]: { [g1]: pct1(r19[0]), [g2]: pct1(r19[1]), [g3]: pct1(r19[2]), [g4]: pct1(f19) },
  };

  // ③ 그룹 1인당 DB, ④ 개인 수량
  const groupSum = [grid.hi[0] + grid.lo[0], grid.hi[1] + grid.lo[1], grid.hi[2] + grid.lo[2], t4Target];
  const perHead = groupSum.map((x, j) => div(x, heads[j]));
  const base = baseIn != null ? baseIn : capDay ? s.cap : floor(avg);
  const out = rows.map(r => {
    const gi = TZM_GROUPS.indexOf(r.group);
    const ph = gi < 0 ? 0 : perHead[gi];
    const calc = r.factor === 0 ? 0 : Math.max(0, Math.round(ph * r.factor + 1e-9) - r.late);
    const reason = tzmReason(r);
    const adjusted = reason !== '';
    const send = r.factor === 0 ? 0 : adjusted || r.part ? calc : base;
    return {
      name: r.name, group: r.group, attToday: r.attToday, attShow: r.attShow, attPrev: r.attPrev,
      ratio: r.ratio, factor: r.factor, late: r.late, calc, reason, adjusted, send,
    };
  });

  return {
    counts, use, heads, headSum, avg, capDay, total, cutoff, holdN, t4Target, targets,
    grid, weights, perHead, base, people: out,
  };
}
