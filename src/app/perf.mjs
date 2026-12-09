// 이 파일이 하는 일: 화면이 뜨기까지 걸린 시간 재기. 첫 화면(firstView), 메뉴 처음(menuFirst), 메뉴 다시(menuRepeat).
//   주소에 ?perf=1을 붙이면 오른쪽 아래에 숫자를 띄운다. 콘솔에서는 HUB_PERF.samples(), HUB_PERF.overBudget().
// 읽고 쓰는 저장소 키: 없음 / 부르는 감시 프로그램 파일: 없음

export const BUDGET = { firstView: 2000, menuFirst: 1000, menuRepeat: 300 };

export function overBudget(samples, budget = BUDGET) {
  return samples.filter(s => budget[s.kind] != null && s.ms > budget[s.kind])
    .map(s => ({ kind: s.kind, route: s.route, ms: s.ms, limit: budget[s.kind] }));
}

const list = [];
const seen = new Set();
let first = true;

const now = () => (typeof performance !== 'undefined' ? performance.now() : Date.now());
const paint = () => new Promise(ok => {
  if (typeof requestAnimationFrame !== 'function') return ok();
  requestAnimationFrame(() => requestAnimationFrame(() => ok()));
});

export function samples() { return list.slice(); }

// 메뉴를 열기 시작할 때 부르고, 화면을 다 그린 뒤 done()을 부른다.
export function measureNav(routeId) {
  const kind = first ? 'firstView' : seen.has(routeId) ? 'menuRepeat' : 'menuFirst';
  const t0 = first ? 0 : now();   // 첫 화면은 페이지를 열기 시작한 때부터
  first = false;
  seen.add(routeId);
  let finished = false;
  return {
    async done() {
      if (finished) return null;
      finished = true;
      await paint();
      const s = { kind, route: routeId, ms: Math.round(now() - t0) };
      list.push(s);
      show();
      return s.ms;
    },
  };
}

function show() {
  if (typeof location === 'undefined' || !/[?&]perf=1\b/.test(location.search)) return;
  let box = document.getElementById('hubPerf');
  if (!box) {
    box = document.createElement('div'); box.id = 'hubPerf';
    box.style.cssText = 'position:fixed;right:10px;bottom:10px;z-index:99;background:#111827;color:#fff;font:12px/1.5 monospace;padding:8px 10px;border-radius:8px;max-height:40vh;overflow:auto;opacity:.92';
    document.body.appendChild(box);
  }
  const bad = new Set(overBudget(list).map(o => o.kind + o.route + o.ms));
  box.innerHTML = list.slice(-12).map(s => `<div style="color:${bad.has(s.kind + s.route + s.ms) ? '#fca5a5' : '#d1fae5'}">${s.kind} ${s.route} ${s.ms}ms</div>`).join('');
}

if (typeof window !== 'undefined') window.HUB_PERF = { samples, overBudget: () => overBudget(list), BUDGET };
