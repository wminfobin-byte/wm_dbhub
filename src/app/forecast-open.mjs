// 이 파일이 하는 일: 예상 메뉴(유입 분석·DB 예상) 화면 모듈을 처음 열 때 한 번만 받아 그린다. 미리 받을 파일 목록도 여기(index.html 머리 목록과 같아야 함 — 테스트로 확인).
// 읽고 쓰는 저장소 키: 없음 / 부르는 감시 프로그램 파일: 없음
import { CHART_CDN } from './cdn.mjs';

/** 예상 화면이 끌어오는 파일 전부(목표 도구 loader.mjs는 머리에서 이미 받음) */
export const FORECAST_ASSETS = [
  'src/forecast/analysis.mjs', 'src/forecast/share.mjs', 'src/forecast/common.mjs', 'src/forecast/old-styles.mjs',
  'src/store/forecast-store.mjs', 'src/lib/forecast-core.mjs', 'src/lib/forecast-state.mjs', 'src/lib/forecast-analysis.mjs',
  'src/lib/forecast-share.mjs', 'src/lib/forecast-engine.mjs', 'src/app/cdn.mjs',
  'src/forecast/forecast.css',
  ...CHART_CDN,
];

/** importer(name) → 모듈. 같은 화면은 한 번만 받고, 못 받으면 다음에 다시 시도한다.
 *  open.prefetch(r): 메뉴에 마우스를 올리거나 초점이 가면 모듈을 받고 그 모듈의 prefetch(데이터·차트 받기)를 한 번 부른다. 실패는 조용히(클릭 때 다시). */
export function makeForecastOpener(importer = name => import(`../forecast/${name}.mjs`)) {
  const mods = new Map(), pre = new Set();
  const get = name => {
    if (!mods.has(name)) mods.set(name, importer(name).catch(e => { mods.delete(name); throw e; }));
    return mods.get(name);
  };
  async function open(r, view, m) {
    const mod = await get(r.module);
    await mod.render(view, { m });
  }
  open.prefetch = async r => {
    if (pre.has(r.module)) return;
    pre.add(r.module);
    try { const mod = await get(r.module); if (mod.prefetch) await mod.prefetch(); } catch (e) { pre.delete(r.module); }
  };
  return open;
}
