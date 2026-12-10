// 이 파일이 하는 일: 「오늘 할 일」 화면(바로가기 몇 줄). 지울 때는 이 파일과 routes.mjs의 home 한 줄만 손보면 된다.
//   로그인한 계정이 볼 수 있는 메뉴만 링크로 보인다.
// 읽고 쓰는 저장소 키: 없음 / 부르는 감시 프로그램 파일: 없음
import { ROUTES } from './routes.mjs';
import { canOpen } from '../lib/accounts.mjs';

const LINKS = [
  ['아침', '목표 산정·공유', '#/dist/today'],
  ['오전 분배 뒤', '분배 현황 보고', '#/detail/report'],
  ['오후 2시', '오후 수량 나누기', '#/dist/afternoon'],
];

export function homeLinks(acc) {
  return LINKS.filter(([, , h]) => { const r = ROUTES.find(x => x.hash === h); return r && canOpen(acc, r.id); });
}

export function renderHome(el, acc) {
  const links = homeLinks(acc);
  el.innerHTML = '<div class="hub-card"><h2>오늘 할 일</h2>'
    + (links.length ? '<ul class="hub-links">' + links.map(([t, title, h]) => `<li><span class="hub-muted">${t}</span> · <a href="${h}">${title}</a></li>`).join('') + '</ul>'
      : '<p class="hub-muted">왼쪽 메뉴에서 할 일을 골라 주세요.</p>')
    + '</div>';
}
