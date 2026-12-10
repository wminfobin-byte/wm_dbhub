// 이 파일이 하는 일: 예상 메뉴 화면(유입 분석·DB 예상)이 함께 쓰는 도우미 — CSS 한 번 붙이기, 오늘 날짜, 숫자 글자, 데이터 색 이름, 화면 다시 그리기 등록.
// 읽고 쓰는 저장소 키: 없음
// 부르는 감시 프로그램 파일: 없음
import { formatDate } from '../lib/forecast-core.mjs';
import { FOLDER_OFFLINE_NOTE, FOLDER_MISSING_NOTE } from '../store/forecast-store.mjs';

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

/** 빈 화면 안내가 공용폴더 권한 문제면 [공용폴더 허용] 버튼(누름은 아래에서 문서 전체로 받음) */
// 버튼을 그릴 때 누름 처리 모듈(sync-ui)을 미리 받아 둔다. 느린 첫 접속에서 누른 뒤 받기 시작하면 5초 넘게 걸려
//   크롬의 누름 활성화가 지나 권한 창이 안 뜬다(QA P7-5 M-5)
let warmed = false;
function warmAllow() { if (warmed) return; warmed = true; import('./sync-ui.mjs').catch(() => { warmed = false; }); }
export function allowHtml(note) {
  if (note !== FOLDER_OFFLINE_NOTE) return '';
  warmAllow();
  return '<p class="fc-actions"><button type="button" class="fc-btn small" data-fsallow>공용폴더 허용</button></p>';
}
/** 자료는 있는데 공용폴더를 확인 못 한 채 이 PC 자료를 보여 줄 때(DB 예상·유입 분석) 위에 다는 안내 띠 + [공용폴더 허용] */
export function noteBarHtml(note) {
  return note === FOLDER_OFFLINE_NOTE || note === FOLDER_MISSING_NOTE ? `<p class="fc-band">${esc(note)}</p>${allowHtml(note)}` : '';
}
// [공용폴더 허용] 누름을 어느 예상 화면에서나 받는다. sync-ui(동기화 코드)는 누를 때만 받는다 — DB 예상 첫 화면이 그 코드를 받지 않게
if (globalThis.document && !globalThis.__hubFsAllow) {
  globalThis.__hubFsAllow = true;
  document.addEventListener('click', e => {
    const b = e.target && e.target.closest && e.target.closest('[data-fsallow]');
    if (!b) return;
    import('./sync-ui.mjs').then(m => m.clickFolderAllow(b, () => ({ root: b.closest('.fc') }))).catch(err => console.error(err));
  });
}
