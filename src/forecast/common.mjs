// 이 파일이 하는 일: 예상 메뉴 화면(유입 분석·DB 예상)이 함께 쓰는 도우미 — CSS 한 번 붙이기, 오늘 날짜, 숫자 글자, 데이터 색 이름, 화면 다시 그리기 등록.
// 읽고 쓰는 저장소 키: 없음
// 부르는 감시 프로그램 파일: 없음
import { formatDate } from '../lib/forecast-core.mjs';

/** DB 종류·매체 → tokens.css 데이터 색 이름(설계 5-1: 데이터 색은 눈에 익은 색 그대로, 한곳에) */
export const DB_COLOR = { 영어: 'db-en', 일본어: 'db-ja', 중국어: 'db-zh', 스페인어: 'db-es', 프랑스어: 'db-fr', 톡이즈: 'db-tz', 제2외국어: 'db-2nd', 타임보드: 'db-timeboard', 스페셜: 'db-special' };
export const MEDIA_COLOR = { GFA: 'media-gfa', 카카오: 'media-kakao', 메타: 'media-meta', GDN: 'media-gdn', 당근: 'media-daangn', 일반: 'media-etc' };

/** 옛 화면과 같은 오늘(대조할 때 window._wkTodayOverride로 고정) */
export function todayStr() { return (globalThis.window && window._wkTodayOverride) || formatDate(new Date()); }

/** 옛 fn: 숫자는 천 단위 쉼표 */
export const fnum = v => (typeof v === 'number' && !isNaN(v) ? v.toLocaleString() : v);
/** 옛 fnd: 0·빈 값은 '-' */
export const fnd = v => (v == null || v === '' || v === 0 ? '-' : typeof v === 'number' ? v.toLocaleString() : v);
export const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

let cssReady = null;
/** forecast.css를 한 번만 붙이고 다 읽을 때까지 기다린다(모양이 깨진 채 보이지 않게) */
export function ensureCss(doc = document) {
  if (cssReady) return cssReady;
  const href = new URL('./forecast.css', import.meta.url).href;
  const have = [...doc.querySelectorAll('link[rel="stylesheet"]')].find(l => l.href === href);
  if (have && have.sheet) return (cssReady = Promise.resolve());
  cssReady = new Promise(resolve => {
    const l = have || doc.createElement('link');
    l.rel = 'stylesheet'; l.href = href;
    l.onload = () => resolve(); l.onerror = () => resolve();
    if (!have) doc.head.appendChild(l);
  });
  return cssReady;
}

/** 대조용: 지금 열린 예상 화면을 메모리 데이터로 다시 계산해 그린다(window.HUB_FORECAST_RERENDER) */
let rerender = null;
export function setRerender(fn) { rerender = fn; if (globalThis.window) window.HUB_FORECAST_RERENDER = () => (rerender ? rerender() : undefined); }
