// 이 파일이 하는 일: 좌측 메뉴 목록과 주소(#/그룹/메뉴) 해석. 화면을 건드리지 않는 순수 모듈.
// 읽고 쓰는 저장소 키: 없음 / 부르는 감시 프로그램 파일: 없음


export const GROUPS = [
  { id: 'forecast', label: '예상', cadence: '매주', collapsed: false },
  { id: 'dist', label: '분배', cadence: '매일', collapsed: false },
  { id: 'detail', label: '자세히', collapsed: true },
  { id: 'recall', label: '재콜', cadence: '매일', collapsed: false },
  { id: 'settings', label: '설정', collapsed: false },
];

// superOnly: 슈퍼 관리자만 보는 메뉴(권한을 줄 수 없음)
// kind: accounts(계정 관리, src/app/accounts.mjs) | home(오늘 할 일) | target(목표 도구 화면) | forecast(예상 화면·톡이즈 오전 분배·재콜 분배, module = src/forecast/<module>.mjs) | old(아직 옛 화면) | link(새 탭 문서)
export const ROUTES = [
  { id: 'home', hash: '#/home', group: null, label: '오늘 할 일', kind: 'home', desc: '지금 할 일로 가는 바로가기' },
  { id: 'f-analysis', hash: '#/forecast/analysis', group: 'forecast', label: '유입 분석', kind: 'forecast', module: 'analysis', desc: '지난 DB 유입을 요일·시간·매체별로 봅니다' },
  { id: 'f-prediction', hash: '#/forecast/prediction', group: 'forecast', label: '차주 예상', kind: 'forecast', module: 'prediction', desc: '타임보드·스페셜 스케줄을 넣고 다음 주 유입을 예상합니다' },
  { id: 'f-share', hash: '#/forecast/share', group: 'forecast', label: 'DB 예상', kind: 'forecast', module: 'share', desc: '공유용 DB 예상 화면' },
  { id: 'f-work', hash: '#/forecast/workstatus', group: 'forecast', label: '근무현황', kind: 'forecast', module: 'workstatus', desc: '상담원 근무·주말 근무자 현황' },
  { id: 'f-upload', hash: '#/forecast/upload', group: 'forecast', label: '데이터 올리기', kind: 'forecast', module: 'upload', desc: 'DB 파일·실제 유입 올리기, 공용폴더 자동 불러오기' },
  { id: 'd-morning', hash: '#/dist/morning', group: 'dist', label: '톡이즈 오전 분배', kind: 'forecast', module: 'tzmorning', when: '아침', hours: [9, 12], desc: '근태 확정 뒤 15-14 수량·비중을 넣고 순차 분배합니다' },
  { id: 'd-today', hash: '#/dist/today', group: 'dist', label: '목표 산정 및 보고', kind: 'target', target: { tab: 'today' }, when: '아침', hours: [0, 11], desc: '파일을 올려 목표를 산정하고 보고·공유까지' },
  { id: 'd-rooms', hash: '#/dist/rooms', group: 'dist', label: '분배방 만들기', kind: 'target', target: { tab: 'afternoon', pane: 'rooms' }, when: '종일', desc: 'CMS 분배방을 만듭니다(하루 종일)' },
  { id: 'd-afternoon', hash: '#/dist/afternoon', group: 'dist', label: '오후 분배 수량', kind: 'target', target: { tab: 'afternoon', pane: 'calc' }, when: '14시', hours: [14, 24], desc: '오후 2시 추가 분배 수량을 나눕니다' },
  { id: 'd-recall', hash: '#/recall/manage', group: 'recall', label: '재콜 분배 관리', kind: 'forecast', module: 'recall', when: '저녁', hours: [17, 24], desc: '영어·제2외국어·톡이즈 재콜 분배 계획·결과·설정을 봅니다' },
  { id: 'd-gunja', hash: '#/recall/gunja', group: 'recall', label: '군자 분배 관리', kind: 'forecast', module: 'gunja', when: '주 1회', desc: '헬프콜·헬프재콜 이번 주 계획과 군자센터 공유 표를 봅니다' },
  { id: 'x-raw', hash: '#/detail/raw', group: 'detail', label: 'RAW 단가', kind: 'target', target: { tab: 'raw' }, desc: '① RAW 단가 계산을 자세히 봅니다' },
  { id: 'x-export', hash: '#/detail/export', group: 'detail', label: '광고비·이전계약', kind: 'target', target: { tab: 'export' }, desc: '② 광고비와 이전계약' },
  { id: 'x-coeff', hash: '#/detail/coeff', group: 'detail', label: '계수·목표', kind: 'target', target: { tab: 'coeff' }, desc: '③ 계수와 목표 계산' },
  { id: 'x-report', hash: '#/detail/report', group: 'detail', label: '보고', kind: 'target', target: { tab: 'report' }, desc: '④ 보고 문구와 발송' },
  { id: 's-post', hash: '#/settings/post', group: 'settings', label: '온마 광고비', kind: 'target', target: { tab: 'settings', sub: 'post' }, desc: '온마 광고비 성과 글' },
  { id: 's-booking', hash: '#/settings/booking', group: 'settings', label: '부킹', kind: 'target', target: { tab: 'settings', sub: 'booking' }, desc: '네이버 부킹 슬롯과 상품·비중' },
  { id: 's-base', hash: '#/settings/base', group: 'settings', label: '기본값·ID 매핑', kind: 'target', target: { tab: 'settings', sub: 'base' }, desc: '기본값, 보고 그룹, ID 매핑, 설정 나누기' },
  { id: 's-accounts', hash: '#/settings/accounts', group: 'settings', label: '계정 관리', kind: 'accounts', superOnly: true, desc: '계정 만들기·메뉴 권한·작업 기록(슈퍼 관리자만)' },
  { id: 'help', hash: 'help.html', group: null, label: '사용설명서', kind: 'link', desc: '새 탭으로 사용설명서를 엽니다' },
];

const BY_ID = new Map(ROUTES.map(r => [r.id, r]));
const BY_HASH = new Map(ROUTES.filter(r => r.hash.startsWith('#/')).map(r => [r.hash, r]));
// 옛 주소 → 지금 주소(즐겨찾기·DM 링크가 그대로 열리게. 셸이 주소창도 새 주소로 바꾼다)
export const OLD_HASHES = { '#/dist/recall': '#/recall/manage' };
/** 옛 주소면 지금 주소, 아니면 null */
export function oldHashOf(hash) {
  let h = String(hash || '');
  try { h = decodeURIComponent(h); } catch (e) { /* 그대로 */ }
  return OLD_HASHES[h.split('?')[0].replace(/\/+$/, '')] || null;
}

export function routeById(id) { return BY_ID.get(id) || BY_ID.get('home'); }

export function parseHash(hash) {
  let h = String(hash || '');
  try { h = decodeURIComponent(h); } catch (e) { /* 깨진 인코딩은 그대로 */ }
  h = h.split('?')[0].replace(/\/+$/, '');
  return BY_HASH.get(OLD_HASHES[h] || h) || BY_ID.get('home');
}

export function targetToHash(tab, sub, pane) {
  const r = ROUTES.find(x => x.target && x.target.tab === tab
    && (!x.target.sub || x.target.sub === sub)
    && (!x.target.pane || x.target.pane === pane));
  return r ? r.hash : null;
}

// 지금 시각(그 PC 시계)에 할 분배 메뉴. 메뉴에서 옅게 칠한다. hours = [시작 시, 끝 시) — 종일 메뉴는 칠하지 않는다.
export function nowRouteIds(d) {
  const h = d.getHours() + d.getMinutes() / 60;
  return ROUTES.filter(r => r.hours && h >= r.hours[0] && h < r.hours[1]).map(r => r.id);
}
