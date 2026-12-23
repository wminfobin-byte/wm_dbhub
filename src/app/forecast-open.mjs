// 이 파일이 하는 일: 예상 메뉴(유입 분석·차주 예상·DB 예상·근무현황·데이터 올리기)와 톡이즈 오전 분배·재콜 분배 화면 모듈을 처음 열 때 한 번만 받아 그린다. 미리 받을 파일 목록도 여기(index.html 머리 목록과 같아야 함 — 테스트로 확인).
// 읽고 쓰는 저장소 키: 없음 / 부르는 감시 프로그램 파일: 없음
import { CHART_CDN } from './cdn.mjs';

/** 예상 화면이 끌어오는 파일 전부(목표 도구 loader.mjs는 머리에서 이미 받음) */
export const FORECAST_ASSETS = [
  'src/forecast/analysis.mjs', 'src/forecast/share.mjs', 'src/forecast/prediction.mjs', 'src/forecast/common.mjs', 'src/forecast/old-styles.mjs', 'src/forecast/sanitize.mjs',
  'src/store/forecast-store.mjs', 'src/store/forecast-remote.mjs', 'src/lib/forecast-core.mjs', 'src/lib/forecast-state.mjs', 'src/lib/forecast-analysis.mjs',
  'src/lib/forecast-share.mjs', 'src/lib/forecast-sink.mjs', 'src/lib/forecast-engine.mjs', 'src/app/cdn.mjs',
  'src/lib/forecast-prediction.mjs', 'src/lib/forecast-session.mjs', 'src/lib/media.mjs', 'src/lib/schedule-link.mjs', 'src/store/target-allocs.mjs', 'src/store/forecast-writer.mjs', 'src/lib/forecast-adopt.mjs', 'src/store/forecast-sync.mjs', 'src/forecast/sync-ui.mjs',
  'src/forecast/booking-form.mjs', 'src/lib/booking-sync.mjs', 'src/lib/slot-cost.mjs',
  'src/forecast/forecast.css',
  ...CHART_CDN,
];

/** 근무현황 화면이 끌어오는 파일(예상 엔진·차트 없음 — 근무현황 엔진은 이 목록에만). index.html HUB_WS 목록과 같아야 함 */
export const WS_ASSETS = [
  'src/forecast/workstatus.mjs', 'src/forecast/ws-model.mjs', 'src/forecast/common.mjs', 'src/forecast/old-styles.mjs', 'src/forecast/sanitize.mjs', 'src/forecast/sync-ui.mjs',
  'src/store/forecast-store.mjs', 'src/store/forecast-remote.mjs', 'src/store/forecast-writer.mjs', 'src/lib/forecast-adopt.mjs', 'src/store/forecast-sync.mjs',
  'src/lib/forecast-core.mjs', 'src/lib/forecast-state.mjs', 'src/lib/forecast-session.mjs', 'src/lib/forecast-sink.mjs',
  'src/lib/forecast-workstatus.mjs', 'src/lib/forecast-ws-engine.mjs', 'src/app/cdn.mjs',
  'src/forecast/forecast.css',
];

/** 데이터 올리기 화면이 끌어오는 파일(예상 엔진·근무현황 엔진·차트 없음 — 공용폴더 근태 가지는 누를 때 근무현황 코드를 받음). index.html HUB_UP 목록과 같아야 함 */
export const UP_ASSETS = [
  'src/forecast/upload.mjs', 'src/forecast/common.mjs', 'src/forecast/sync-ui.mjs', 'src/store/forecast-store.mjs', 'src/store/forecast-remote.mjs', 'src/store/forecast-writer.mjs', 'src/lib/forecast-adopt.mjs', 'src/store/forecast-sync.mjs', 'src/store/forecast-fsstore.mjs', 'src/lib/forecast-core.mjs', 'src/lib/forecast-state.mjs', 'src/lib/forecast-upload.mjs', 'src/lib/forecast-fsplan.mjs', 'src/app/cdn.mjs', 'src/forecast/forecast.css',
];

/** 톡이즈 오전 분배 화면이 끌어오는 파일(예상 엔진·목표 도구·차트 없음). index.html HUB_TZM 목록과 같아야 함 */
export const TZM_ASSETS = ['src/forecast/tzmorning.mjs', 'src/lib/tzm-view.mjs', 'src/lib/tzm-calc.mjs', 'src/lib/tzm-groups.mjs', 'src/forecast/tzmorning.css'];

/** 재콜 분배 화면이 끌어오는 파일(예상 엔진·목표 도구·톡이즈 오전 분배 모델·차트 없음). index.html HUB_RCL 목록과 같아야 함 */
export const RCL_ASSETS = ['src/forecast/recall.mjs', 'src/forecast/recall-settings.mjs', 'src/lib/recall-view.mjs', 'src/lib/recall-edit.mjs', 'src/lib/gunja-edit.mjs', 'src/lib/recall-newbie.mjs', 'src/forecast/recall.css'];

/** 군자 분배 관리 화면이 끌어오는 파일(재콜 화면 파일은 recall-view만 가져옴). index.html HUB_GJA 목록과 같아야 함 */
export const GJA_ASSETS = ['src/forecast/gunja.mjs', 'src/lib/gunja-view.mjs', 'src/lib/recall-view.mjs', 'src/lib/recall-edit.mjs', 'src/lib/gunja-edit.mjs', 'src/lib/recall-newbie.mjs', 'src/forecast/gunja.css'];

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
