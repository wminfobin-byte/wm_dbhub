// 이 파일이 하는 일: 「재콜 › 군자 분배 관리」 화면의 글·표 모델(순수 함수). 이번 주 계획(recall_plan.json weekly), 지난 결과(days[D].weekly), 공유 표 그림 경로.
//   화면은 src/forecast/gunja.mjs. 공용폴더 파일 경로·날짜 글은 recall-view에서 가져온다.
// 읽고 쓰는 저장소 키: 없음 / 부르는 감시 프로그램 파일: 없음(읽기 모델만)
import { RCL_HISTORY_DIR, dayOf, resultDays } from './recall-view.mjs';

const isObj = v => v !== null && typeof v === 'object' && !Array.isArray(v);
const DAY_NAMES = ['일', '월', '화', '수', '목', '금', '토'];
const md2 = day => { const m = /^\d{4}-(\d{2})-(\d{2})$/.exec(String(day || '')); return m ? `${m[1]}/${m[2]}` : String(day || ''); };
/** '2026-12-21' → '12/21(월)' */
export function weekDayLabel(day) {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(day || ''));
  if (!m) return String(day || '');
  return `${m[2]}/${m[3]}(${DAY_NAMES[new Date(Date.UTC(+m[1], +m[2] - 1, +m[3])).getUTCDay()]})`;
}
export const PRODUCT_NAME = { brain: '뇌새김', talkis: '톡이즈' };
const STATUS_WORD = { done: '완료', dry: '시험', empty: '대상 없음', error: '오류', skipped: '건너뜀', stopped: '멈춤', pending: '대기', 'skipped-done': '이미 함', failed: '실패' };
export const statusWord = s => STATUS_WORD[s] || String(s || '');

/** 공유 표 그림 경로('2026-12-21' → …/재콜 분배 이력/헬프콜_261221.png) */
export const sharePngOf = D => `${RCL_HISTORY_DIR}헬프콜_${String(D).slice(2, 4)}${String(D).slice(5, 7)}${String(D).slice(8, 10)}.png`;

const stepsText = steps => (Array.isArray(steps) ? steps : []).map(s => `${s.times}회 ← ${md2(s.from)}`).join(' · ');
const codeText = c => {
  if (!isObj(c)) return '';
  const a = Array.isArray(c.in) && c.in.length ? `포함 ${c.in.join(', ')}` : '', b = Array.isArray(c.ex) && c.ex.length ? `제외 ${c.ex.join(', ')}` : '';
  return [a, b].filter(Boolean).join(' / ');
};

/** recall_plan.json → 이번 주 계획 표. weekly가 없으면 { none: true, text: '계획 없음' } */
export function weeklyPlanView(plan) {
  const w = isObj(plan) && isObj(plan.weekly) ? plan.weekly : null;
  if (!w) return { none: true, text: '계획 없음', D: '', label: '', mode: '', helpRecall: '', bundles: [], codes: {} };
  const hr = isObj(w.helpRecall) ? `${md2(w.helpRecall.from)}~${md2(w.helpRecall.to)}` : '';
  const codes = {};
  if (isObj(w.codes)) for (const k of ['helpRecall', 'brain', 'talkis']) { const t = codeText(w.codes[k]); if (t) codes[k] = t; }
  return {
    none: false, text: '', D: w.D, label: weekDayLabel(w.D), mode: plan.weeklyLive ? '실제' : '시험', helpRecall: hr,
    bundles: (Array.isArray(w.bundles) ? w.bundles : []).map(b => ({
      product: PRODUCT_NAME[b.product] || b.product || '', label: b.label || '', helpDay: md2(b.helpDay), newDay: md2(b.newDay), steps: stepsText(b.steps),
    })),
    codes,
  };
}

/** 카톡 올림 글: ok → '올림 hh:mm', ok===false → '못 올림: why'(unknown이면 '올렸는지 모름: why', 보냈을 수도 있는 경우), 없으면 '아직' */
export function kakaoText(k) {
  if (!isObj(k)) return '아직';
  if (k.ok === true) { const m = /(\d{2}:\d{2})/.exec(String(k.at || '')); return m ? `올림 ${m[1]}` : '올림'; }
  if (k.ok === false && k.unknown === true) return '올렸는지 모름' + (k.why ? ': ' + k.why : '');
  if (k.ok === false) return '못 올림' + (k.why ? ': ' + k.why : '');
  return '아직';
}

/** days[D].weekly → { none, D, mode, halted, lines(멈춘·메모), rows(묶음·단계 줄), totals, help, share, archive, kakao } */
export function weeklyResultView(day) {
  const w = isObj(day) && isObj(day.weekly) ? day.weekly : isObj(day) && (Array.isArray(day.bundles) || day.helpRecall) ? day : null;
  if (!w) return { none: true, text: '기록 없음', rows: [], lines: [], totals: [], help: null, share: null, archive: null, kakao: '아직' };
  const rows = [];
  for (const b of Array.isArray(w.bundles) ? w.bundles : []) {
    const steps = Array.isArray(b.steps) ? b.steps : [];
    if (!steps.length) rows.push({ bundle: b.label || PRODUCT_NAME[b.product] || '', product: PRODUCT_NAME[b.product] || b.product || '', step: '', from: '', count: null, status: '', why: '' });
    steps.forEach((s, i) => rows.push({
      bundle: i === 0 ? (b.label || '') : '', product: PRODUCT_NAME[b.product] || b.product || '', step: `${s.times}회`, from: md2(s.from),
      count: Number.isFinite(s.count) ? s.count : null, status: statusWord(s.status), why: s.why || '',
    }));
  }
  const lines = [];
  if (w.halted) lines.push('멈췄습니다' + (typeof w.halted === 'string' ? ': ' + w.halted : ''));
  for (const n of Array.isArray(w.notes) ? w.notes : []) lines.push(String(n));
  const t = isObj(w.total) ? w.total : {};
  const totals = [['뇌새김', t.brain], ['톡이즈', t.talkis], ['헬프재콜', t.helpRecall]].filter(([, v]) => v != null).map(([name, n]) => ({ name, count: n }));
  const h = isObj(w.helpRecall) ? w.helpRecall : null, sh = isObj(w.share) ? w.share : null, ar = isObj(w.archive) ? w.archive : null;
  return {
    none: false, D: w.D || '', mode: w.dry ? '시험' : '실제', account: w.account || '', halted: !!w.halted, lines, rows, totals,
    help: h ? { range: `${md2(h.from)}~${md2(h.to)}`, count: Number.isFinite(h.count) ? h.count : null, status: statusWord(h.status), why: h.why || '' } : null,
    share: sh ? { total: Number.isFinite(sh.total) ? sh.total : null, png: !!sh.png, xlsx: !!sh.xlsx, status: statusWord(sh.status), why: sh.why || '' } : null,
    archive: ar ? { saved: !!ar.saved, status: statusWord(ar.status), why: ar.why || '' } : null,
    kakao: kakaoText(w.kakao), kakaoFailed: isObj(w.kakao) && w.kakao.ok === false,
  };
}

/** 표기일(.weekly가 있는 날) 목록, 최근이 앞. result(최근 40일) + 달별 보관 파일들 */
export function weeklyDays(result, archives) {
  const set = new Set();
  for (const d of resultDays(result)) if (isObj(result.days[d]) && isObj(result.days[d].weekly)) set.add(d);
  for (const a of Object.values(isObj(archives) ? archives : {})) {
    if (!isObj(a) || !isObj(a.days)) continue;
    for (const d of Object.keys(a.days)) if (/^\d{4}-\d{2}-\d{2}$/.test(d) && isObj(a.days[d]) && isObj(a.days[d].weekly)) set.add(d);
  }
  return [...set].sort().reverse();
}
/** 15초 새로 읽기 때 그림을 다시 읽을지: 고른 날이 바뀌었거나, 아직 못 읽은 그림만(읽은 그림은 그대로) */
export const shouldReloadPng = (png, D) => !png || png.D !== D || !png.url;
/** 그림 읽기가 끝났을 때 결과를 버려야 하는지(더 새 읽기가 시작됐거나, 다른 날로 바뀌었거나, 화면이 사라졌거나) */
export const pngStale = ({ seq, curSeq, D, pngD, connected }) => seq !== curSeq || pngD !== D || !connected;
export { dayOf };
