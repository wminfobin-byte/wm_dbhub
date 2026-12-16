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
export const TZM_LOGIC = { hi: 24, m4: 25, m56: 54 };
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
export function tzmPlan({ date, inflow = [], people = [], adjust = [], settings } = {}) {
  const s = mergeSettings(settings);

  // ④ 사람: 인원 환산·지각 차감(그룹 1인당 DB가 나와야 개인 수량을 셀 수 있어 두 번에 나눔)
  const rows = people.map(p => {
    const a = adjustOf(p.name, date, adjust);
    const ratio = a ? Number(a.ratio) : 1;
    const attShow = tzmShowToday(p.attToday), attPrev = clean(p.attPrev);
    const factor = tzmAttFactor(attShow, attPrev, ratio, s);
    const late = factor === 0 ? 0 : tzmLate(attPrev, s);
    return { name: p.name, group: p.group, attToday: clean(p.attToday), attShow, attPrev, ratio, adjNote: a ? a.reason || '' : '', factor, late };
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
  const base = capDay ? s.cap : floor(avg);
  const out = rows.map(r => {
    const gi = TZM_GROUPS.indexOf(r.group);
    const ph = gi < 0 ? 0 : perHead[gi];
    const calc = r.factor === 0 ? 0 : Math.max(0, Math.round(ph * r.factor + 1e-9) - r.late);
    const reason = tzmReason(r);
    const adjusted = reason !== '';
    const send = r.factor === 0 ? 0 : adjusted ? calc : base;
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
