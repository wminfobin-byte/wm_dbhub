// 이 파일이 하는 일: 외부 라이브러리(CDN)를 쓰는 메뉴에서 처음 필요할 때 한 번만 받는다. 차트 그리기 도우미.
//   첫 화면(「오늘 할 일」)은 이 파일이 받는 것을 기다리지 않는다.
// 읽고 쓰는 저장소 키: 없음
// 부르는 감시 프로그램 파일: 없음

/** 옛 DB 유입 예상 대시보드와 같은 판 */
export const CHART_CDN = [
  'https://cdn.jsdelivr.net/npm/chart.js@4.4.1/dist/chart.umd.min.js',
  'https://cdn.jsdelivr.net/npm/chartjs-plugin-datalabels@2.2.0/dist/chartjs-plugin-datalabels.min.js',
];

let pending = new Map(); // url → Promise
export function _resetCdn() { pending = new Map(); }

/** url 스크립트를 한 번만 붙인다. 실패하면 기억을 지워 다음에 다시 시도한다. */
export function loadScriptOnce(url, doc = globalThis.document) {
  if (pending.has(url)) return pending.get(url);
  const p = new Promise((resolve, reject) => {
    const s = doc.createElement('script');
    s.async = false; // 여러 개를 붙여도 붙인 순서대로 실행
    s.onload = () => resolve();
    s.onerror = () => { pending = new Map([...pending].filter(([u]) => u !== url)); reject(new Error('받지 못함: ' + url)); };
    s.src = url;
    doc.head.appendChild(s);
  });
  pending.set(url, p);
  return p;
}

/** Chart.js + datalabels(전역 등록은 하지 않음 — 옛 화면처럼 쓰는 차트에만 plugins로 넣는다) */
export async function loadCharts(doc = globalThis.document, win = globalThis) {
  await Promise.all(CHART_CDN.map(u => loadScriptOnce(u, doc)));
  return { Chart: win.Chart, ChartDataLabels: win.ChartDataLabels };
}

/** 그 canvas의 기존 차트를 지우고 새로 그린다(메뉴를 오가도 "Canvas is already in use"가 나지 않게) */
/** 화면에서 빠진 canvas(innerHTML로 갈아 끼움, 메뉴 이동)의 차트를 destroy. 돌려줌 = 지운 개수 */
export function sweepCharts(Chart = globalThis.Chart) {
  if (!Chart || !Chart.instances) return 0;
  let n = 0;
  for (const c of Object.values(Chart.instances)) if (c && c.canvas && !c.canvas.isConnected) { c.destroy(); n++; }
  return n;
}

export function replaceChart(Chart, canvas, config) {
  const old = Chart.getChart(canvas);
  if (old) old.destroy();
  return new Chart(canvas, config);
}

/** tokens.css 변수 값. name은 '--' 없이(예: 'db-en') */
export function chartColor(name, root = globalThis.document && globalThis.document.documentElement, gcs = globalThis.getComputedStyle) {
  return gcs(root).getPropertyValue('--' + name).trim();
}
