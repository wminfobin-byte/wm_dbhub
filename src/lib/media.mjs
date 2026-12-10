// 이 파일이 하는 일: 매체 코드 판정을 한곳에서(설계 6장 「매체 코드 판정 하나로」).
//   - dbTypeOf: 매체 코드 → DB 종류(대시보드 classifyDBType 그대로, forecast-core에 옮겨 둔 것)
//   - 스케줄 매체 글("tw 70, japer 30") 읽기·쓰기와 DB 종류 비중(pcts) 계산(5단계 한 번 입력)
//   - 목표 도구 언어 판정(isLang /ja|cn|es|fr/)과 다른 코드 찾기(두 규칙을 하나로 바꾸기 전 확인용)
//   옛 두 사이트가 쓰는 동안 목표 도구 복사본(isLang)과 엔진(classifyDBType)은 그대로 두고, 새 코드만 여기를 쓴다.
// 읽고 쓰는 저장소 키: 없음
// 부르는 감시 프로그램 파일: 없음
import { classifyDBType, DB_TYPES } from './forecast-core.mjs';

export const dbTypeOf = classifyDBType;
const isLang = c => /ja|cn|es|fr/i.test(String(c || ''));

/**
 * "tw 70, japer 30" → {media:[{code,pct}]}. 빈 글이면 {media:null}. 잘못되면 {media:null, error}
 * 코드는 목표 도구 ① 상품처럼 글자만(naver_tb_tw26_… → tw). 연도를 붙여 쳐도(tw26 70) 글자만 남기고,
 * 띄어 쓰지 않은 tw70은 연도인지 비중인지 몰라 막는다(QA P5-1).
 */
export function parseMediaText(text) {
  // 전각(ｔｗ ７０，)·보이지 않는 글자(복사해 온 zero-width)는 정리(QA P5-2)
  const s = String(text == null ? '' : text).normalize('NFKC').replace(/[\u200b-\u200d\u2060\ufeff]/g, '').trim().toLowerCase();
  if (!s) return { media: null };
  const fail = error => ({ media: null, error });
  if (/[\uac00-\ud7a3]/.test(s)) return fail('매체 코드는 tw·japer처럼 영문 상품 코드로 넣어 주세요(DB 종류 이름이 아니라)');
  const toks = s.match(/[a-z][a-z0-9_]*|\d+(?:\.\d+)?|[^\sa-z0-9_.,/%]+/g) || [];
  const media = [];
  for (let i = 0; i < toks.length; i++) {
    const t = toks[i];
    if (/^[a-z]/.test(t)) {
      const code = t.match(/^[a-z]+/)[0];
      if (code !== t && !/^\d+$/.test(toks[i + 1] || '')) return fail(`${t}: 코드와 비중을 띄어 써 주세요(예: ${code} 70). 상품 코드는 글자만 씁니다`);
      if (!/^[a-z]+\d*$/.test(t)) return fail(`${t}: 상품 코드는 tw·japer처럼 글자만 넣어 주세요`);
      media.push({ code, pct: null }); continue;
    }
    if (!/^\d/.test(t)) return fail(`매체 글에 알 수 없는 글자가 있습니다: ${t} (예: tw 70, japer 30)`);
    if (!media.length || media[media.length - 1].pct !== null) return fail('숫자 앞에 매체 코드를 넣어 주세요(예: tw 70, japer 30)');
    if (!/^\d+$/.test(t)) return fail(`비중은 정수로 넣어 주세요: ${media[media.length - 1].code} ${t}`);
    media[media.length - 1].pct = +t;
  }
  if (!media.length) return fail('매체 코드를 넣어 주세요(예: tw 70, japer 30)');
  if (media.length === 1 && media[0].pct === null) media[0].pct = 100;
  const seen = new Set();
  for (const x of media) {
    if (seen.has(x.code)) return fail(`${x.code}를 두 번 넣었습니다. 한 번만 넣어 주세요`);
    seen.add(x.code);
    if (x.pct === null) return fail(`${x.code}의 비중이 빠졌습니다(예: ${x.code} 30)`);
    if (x.pct === 0) return fail(`${x.code}가 0%입니다. 쓰지 않는 매체는 빼 주세요`);
  }
  const sum = media.reduce((a, x) => a + x.pct, 0);
  if (sum !== 100) return fail(`매체 비중 합이 100%가 아닙니다(지금 ${sum}%)`);
  return { media };
}

/** 매체 비중 → DB 종류 비중(6종 모두 키, 정수) */
export function pctsFromMedia(media) {
  const out = {};
  for (const t of DB_TYPES) out[t] = 0;
  for (const x of media || []) out[dbTypeOf(x.code)] += x.pct;
  return out;
}

/** 화면에 보이는 매체 글: tw 70 / japer 30 */
export const mediaText = media => (media || []).map(x => x.code + ' ' + x.pct).join(' / ');

/** 고른 상품 중 대시보드가 영어로 세는데 목표 도구는 언어 상품으로 보는 것(비중 칸이 잠기니 화면에 한 줄로) */
export function mediaLangNotes(media) {
  const odd = langRuleDisagreements((media || []).map(x => x.code));
  return odd.length ? odd.join(', ') + '는 DB 종류로는 영어로 셉니다(목표 도구 단가는 언어 상품으로 계산)' : '';
}

/** 상품 코드(글자만)를 넣는다. CMS 매체코드 전체를 넣으면 소재 이름 글자(tesm2의 es 등) 때문에 거짓 경보가 난다(QA P5-4).
 *  대시보드는 외국어로 보지 않는데 목표 도구는 언어 상품으로 보거나(반대도) 하는 코드(톡이즈는 목표 도구가 따로 봄) */
export function langRuleDisagreements(codes) {
  return [...new Set(codes)].filter(c => c && dbTypeOf(c) !== '톡이즈' && (dbTypeOf(c) !== '영어') !== isLang(c));
}
