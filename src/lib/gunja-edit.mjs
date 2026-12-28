// 이 파일이 하는 일: 「재콜 › 군자 분배 관리」의 헬프콜·헬프재콜 포함·제외 코드 고치기 모델(순수 함수, 12-22 사용자 결정).
//   공유 설정 재콜분배_설정.json의 settings.weekly에 저장한다. 없으면 프로그램 고정값(cms_auto/recall_weekly_rules.mjs DEFAULT_WEEKLY)을 쓴다.
//   고정값 사본은 아래 GUNJA_DEFAULT_WEEKLY — cms_auto 시험(recall_weekly_rules.test.mjs)이 둘이 같은지 본다.
//   검사(weeklyErrors)도 cms_auto validateWeekly와 같은 규칙·같은 글. 고정값에 코드가 있던 목록을 비우면 저장도 실행도 막는다.
// 읽고 쓰는 저장소 키: 없음 / 부르는 감시 프로그램 파일: 없음(모델만, 저장은 src/forecast/gunja.mjs)

const ALL_OTHER = ['대전', '강동', '당산', '유성', '성남', '송내', '인천', '평촌'];

export const GUNJA_DEFAULT_WEEKLY = {
  helpRecall: {
    label: '헬프재콜', recoverCenters: ['군자'], otherCenters: ALL_OTHER, callStatesExcept: ['통화예약'], times: null, codeIn: [],   // times null = ⑦ n회 빈칸(횟수 조건 없음, 12-28 사용자)
    codeEx: ['tj24', 'trans23', 'hp_in', 'hp2_in', 'callback', 'tv_b', 'jhp_in', 'chp', 'Aircon25', 'Rew_galaxyB', 'shp_in', 'fhp_in'],
  },
  helpCall: [
    {
      id: 'brain', label: '뇌새김 헬프콜', back: 15,
      steps: [{ times: 3, at: 11 }, { times: 2, at: 8 }, { times: 1, at: 5 }, { times: 0, at: 0 }],
      callStates: [], codeIn: [],
      codeEx: ['talkis', 'tj24', 'trans23', 'hp_in', 'hp2_in', 'callback', 'tv_b', 'talk25', 'jhp_in', 'chp', 'Aircon25', 'Rew_galaxyB', 'shp_in', 'gunja25', 'fhp_in'],
    },
    {
      id: 'talkis', label: '톡이즈 헬프콜', back: 20,
      steps: [{ times: 2, at: 15 }, { times: 1, at: 10 }, { times: 0, at: 0 }],
      callStates: ['통화', '부재중'], codeIn: ['talkis', 'talk25'], codeEx: [],
      recoverCenters: ALL_OTHER, otherCenters: ['군자'],
    },
  ],
};

/** 화면 줄 순서: 헬프재콜 → 뇌새김 → 톡이즈 */
export const GJ_ROWS = [{ key: 'helpRecall', name: '헬프재콜' }, { key: 'brain', name: '뇌새김 헬프콜' }, { key: 'talkis', name: '톡이즈 헬프콜' }];

const isObj = v => v !== null && typeof v === 'object' && !Array.isArray(v);
const clone = v => JSON.parse(JSON.stringify(v));

/** settings → { weekly(사본), saved: 허브에서 저장한 값인지 } */
export function weeklyFrom(settings) {
  const w = isObj(settings) ? settings.weekly : undefined;
  return w == null ? { weekly: clone(GUNJA_DEFAULT_WEEKLY), saved: false } : { weekly: clone(w), saved: true };
}

const partOf = (weekly, key) => (key === 'helpRecall' ? weekly && weekly.helpRecall : (weekly && Array.isArray(weekly.helpCall) ? weekly.helpCall.find(h => h && h.id === key) : null));

/** weekly → [{ key, name, codeIn, codeEx }] (GJ_ROWS 순서, 없는 줄은 빈 목록) */
export function codeRows(weekly) {
  return GJ_ROWS.map(({ key, name }) => {
    const o = partOf(weekly, key) || {};
    return { key, name, codeIn: Array.isArray(o.codeIn) ? o.codeIn.slice() : [], codeEx: Array.isArray(o.codeEx) ? o.codeEx.slice() : [] };
  });
}

/** 입력 글 → 코드 목록(쉼표·띄어쓰기·줄바꿈으로 나눔, 같은 코드는 한 번, 대소문자는 그대로) */
export function parseCodes(text) {
  const out = [], seen = new Set();
  for (const c of String(text == null ? '' : text).split(/[\s,]+/)) {
    const t = c.trim();
    if (!t || seen.has(t.toLowerCase())) continue;
    seen.add(t.toLowerCase()); out.push(t);
  }
  return out;
}

/** settings + { key: { codeIn, codeEx } } → 새 settings(사본). weekly가 없으면 고정값 사본에 코드만 바꿔 넣는다 */
export function withCodes(settings, edits) {
  const next = clone(isObj(settings) ? settings : {});
  next.weekly = weeklyFrom(settings).weekly;
  for (const [key, e] of Object.entries(edits || {})) {
    const o = partOf(next.weekly, key);
    if (!o || !e) continue;
    if (Array.isArray(e.codeIn)) o.codeIn = e.codeIn.slice();
    if (Array.isArray(e.codeEx)) o.codeEx = e.codeEx.slice();
  }
  return next;
}

// ── 헬프재콜 회수 기준(12-28 사용자: 「군자 분배 관리」에서 보고 ⑦ n회를 고친다) ──
/** ⑦ n회 값 → 글. null·undefined·'' = 빈칸(횟수 조건 없음) */
export const timesText = t => (t == null || t === '' ? '빈칸(횟수 조건 없음)' : `${t}회`);

/** 입력 글 → { ok, value(null 또는 0 이상 정수), error } */
export function parseTimes(text) {
  const t = String(text == null ? '' : text).trim().replace(/회$/, '').trim();
  if (t === '') return { ok: true, value: null };
  if (/^\d+$/.test(t)) return { ok: true, value: Number(t) };
  return { ok: false, error: '⑦ n회는 비우거나 0 이상 정수로 넣어 주세요' };
}

/** settings + times → 새 settings(사본). weekly가 없으면 고정값 사본에 넣는다 */
export function withHrTimes(settings, times) {
  const next = clone(isObj(settings) ? settings : {});
  next.weekly = weeklyFrom(settings).weekly;
  if (isObj(next.weekly.helpRecall)) next.weekly.helpRecall.times = times;
  return next;
}

/** weekly + 공통 설정 → 회수 기준 줄 [{ name, value }]. 프로그램(recall_weekly_rules.mjs weeklyUnitsFor)이 15-2-2에 넣는 값과 같은 순서 */
export function hrCriteriaRows(weekly, common) {
  const hr = (weekly && weekly.helpRecall) || {}, c = isObj(common) ? common : {};
  const list = (a, none) => (Array.isArray(a) && a.length ? a.join(', ') : none);
  return [
    { name: '회수 대상', value: `${list(hr.recoverCenters, '없음')}센터 상담원(이름 앞 「(R_센터)」로 구분)` },
    { name: '① 분배일', value: '지난번 헬프재콜 끝 날짜 다음 날 ~ 표기일 5영업일 전(공휴일은 영업일에서 뺌)' },
    { name: '⑤ 상담상태', value: Array.isArray(hr.callStatesExcept) && hr.callStatesExcept.length ? `${hr.callStatesExcept.join(', ')}만 빼고 전부` : '전부' },
    { name: '⑦ 재콜 n회', value: timesText(hr.times), key: 'times' },
    { name: '④ 계열', value: Array.isArray(c.series) && c.series.length ? c.series.map(x => x + '계열').join(', ') + ' (재콜 분배 관리 공통 설정)' : '전체 (재콜 분배 관리 공통 설정)' },
    { name: '③ 매체그룹 해제', value: `${list(c.mediaOff, '없음')} (재콜 분배 관리 공통 설정)` },
    { name: '③ 코드', value: '아래 「헬프콜·헬프재콜 코드」의 헬프재콜 줄' },
    { name: '받는 곳', value: '0그룹(헬프콜 계정) · 근태 미반영 · ⑫ 출력 조건 특가판매' },
  ];
}

const strList = a => Array.isArray(a) && a.every(s => typeof s === 'string' && s.trim() !== '');

/** 주간 설정 검사 글(빈 배열이면 통과). cms_auto/recall_weekly_rules.mjs validateWeekly와 같은 규칙·같은 글 */
export function weeklyErrors(weekly) {
  if (!isObj(weekly)) return ['주간 설정(weekly) 모양이 맞지 않습니다.'];
  const errs = [], hr = weekly.helpRecall, D = GUNJA_DEFAULT_WEEKLY;
  const notEmpty = (name, o, d) => {
    if (!d) return;
    if (d.codeIn.length && Array.isArray(o.codeIn) && !o.codeIn.length) errs.push(`${name}: 포함 코드가 비어 있습니다(고정값 ${d.codeIn.length}개). 허브 「군자 분배 관리」에서 다시 넣어 주세요.`);
    if (d.codeEx.length && Array.isArray(o.codeEx) && !o.codeEx.length) errs.push(`${name}: 제외 코드가 비어 있습니다(고정값 ${d.codeEx.length}개). 허브 「군자 분배 관리」에서 다시 넣어 주세요.`);
  };
  const centers = (name, o) => {
    if (o.recoverCenters != null && !(strList(o.recoverCenters) && o.recoverCenters.length)) errs.push(`${name}: 회수 센터가 비어 있거나 모양이 맞지 않습니다.`);
    if (o.otherCenters != null && !strList(o.otherCenters)) errs.push(`${name}: 회수 제외 센터 모양이 맞지 않습니다.`);
    const both = (o.recoverCenters || []).filter(c => (o.otherCenters || []).includes(c));
    if (both.length) errs.push(`${name}: 회수 센터와 회수 제외 센터에 같은 센터가 있습니다: ${both.join(', ')}`);
  };
  const codes = (name, o) => {
    if (!strList(o.codeIn)) errs.push(`${name}: 포함 코드 모양이 맞지 않습니다.`);
    if (!strList(o.codeEx)) errs.push(`${name}: 제외 코드 모양이 맞지 않습니다.`);
  };
  if (!hr || typeof hr !== 'object') errs.push('헬프재콜 설정이 없습니다.');
  else {
    if (!hr.recoverCenters?.length) errs.push('헬프재콜: 회수 센터가 비어 있습니다.');
    if (!(hr.times == null || (Number.isInteger(hr.times) && hr.times >= 0))) errs.push('헬프재콜: ⑦ n회는 비우거나 0 이상 정수여야 합니다.');
    centers('헬프재콜', hr);
    codes('헬프재콜', hr);
    notEmpty('헬프재콜', hr, D.helpRecall);
  }
  const calls = Array.isArray(weekly.helpCall) ? weekly.helpCall : [];
  if (!calls.length) errs.push('헬프콜 설정이 비어 있습니다.');
  else for (const d of D.helpCall)
    if (!calls.some(h => h && h.id === d.id)) errs.push(`${d.label} 설정이 없습니다.`);
  for (const h of calls) {
    if (!h || typeof h !== 'object') { errs.push('헬프콜 설정 모양이 맞지 않습니다.'); continue; }
    const n = h.label || h.id || '헬프콜', d = D.helpCall.find(x => x.id === h.id);
    if (!d) errs.push(`모르는 헬프콜 상품입니다: ${h.id}`);
    notEmpty(n, h, d);
    if (!(Number.isInteger(h.back) && h.back > 0)) errs.push(`${n}: 며칠 전(back)은 1 이상 정수여야 합니다.`);
    if (!Array.isArray(h.steps) || !h.steps.length) errs.push(`${n}: 단계(steps)가 비어 있습니다.`);
    for (const s of h.steps || []) {
      if (!(Number.isInteger(s?.times) && s.times >= 0)) errs.push(`${n}: 통화 횟수(times)는 0 이상 정수여야 합니다.`);
      if (!(Number.isInteger(s?.at) && s.at >= 0)) errs.push(`${n}: 시작 영업일(at)은 0 이상 정수여야 합니다.`);
    }
    codes(n, h);
    centers(n, h);
  }
  return errs;
}

/** 두 weekly의 코드 차이 → ['뇌새김 헬프콜 제외 코드: abc 추가, def 뺌'] (대소문자 무시로 비교) */
export function codeChangeLines(before, after) {
  const a = codeRows(before), b = codeRows(after), out = [];
  const low = l => new Set(l.map(x => x.toLowerCase()));
  for (let i = 0; i < GJ_ROWS.length; i++)
    for (const [f, word] of [['codeIn', '포함'], ['codeEx', '제외']]) {
      const A = low(a[i][f]), B = low(b[i][f]);
      const add = b[i][f].filter(x => !A.has(x.toLowerCase())), del = a[i][f].filter(x => !B.has(x.toLowerCase()));
      if (!add.length && !del.length) continue;
      out.push(`${GJ_ROWS[i].name} ${word} 코드: ${[add.length ? `${add.join(', ')} 추가` : '', del.length ? `${del.join(', ')} 뺌` : ''].filter(Boolean).join(' · ')}`);
    }
  return out;
}

/** 설정 변경 기록 경로(weekly…) → 글. 아니면 null */
export function weeklyPathText(path, settings) {
  const k = String(path).split('.');
  if (k[0] !== 'weekly') return null;
  if (k.length === 1) return '군자 분배 코드';
  const word = { codeIn: '포함 코드', codeEx: '제외 코드', times: '⑦ n회' };
  if (k[1] === 'helpRecall') return `헬프재콜${k[2] ? ' ' + (word[k[2]] || k[2]) : ''}`;
  if (k[1] === 'helpCall' && k[2] != null) {
    const w = isObj(settings) && isObj(settings.weekly) && Array.isArray(settings.weekly.helpCall) ? settings.weekly.helpCall[+k[2]] : null;
    const name = (w && w.label) || (GUNJA_DEFAULT_WEEKLY.helpCall[+k[2]] || {}).label || `헬프콜 ${+k[2] + 1}`;
    return `${name}${k[3] ? ' ' + (word[k[3]] || k[3]) : ''}`;
  }
  return `군자 분배 ${k.slice(1).join(' ')}`;
}
