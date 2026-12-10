// 이 파일이 하는 일: 로그인한 계정으로 메뉴 거르기(설계 7장). 보이는 메뉴, 막힌 주소 카드, 메뉴 아래 계정 줄. 순수 모듈.
//   권한은 화면에서만 숨긴다(목적: 대무자가 헷갈리지 않게). 코드를 아는 사람은 우회할 수 있다.
// 읽고 쓰는 저장소 키: 없음 / 부르는 감시 프로그램 파일: 없음
import { ROUTES } from './routes.mjs';
import { canOpen, firstAllowed } from '../lib/accounts.mjs';

const esc = v => String(v == null ? '' : v).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

export const visibleRoutes = acc => ROUTES.filter(r => canOpen(acc, r.id));

// {ok:true} | {ok:false, redirect: hash} | {ok:false, html}
export function guardRoute(acc, r) {
  if (canOpen(acc, r.id)) return { ok: true };
  if (r.id === 'home') {
    const f = firstAllowed(acc, ROUTES);
    if (f) return { ok: false, redirect: f.hash };
    return { ok: false, html: '<div class="hub-card"><h2>열 수 있는 메뉴가 없습니다</h2><p>이 계정에는 아직 받은 메뉴가 없습니다. info_bin 관리자에게 메뉴 권한을 받아 주세요.</p></div>' };
  }
  return { ok: false, html: '<div class="hub-card"><h2>' + esc(r.label) + '</h2><p>이 계정에서는 쓰지 않는 메뉴입니다. 필요하면 info_bin 관리자에게 말해 주세요.</p></div>' };
}

export function userLine(acc) {
  if (!acc) return '';
  return '<div class="hub-user"><span class="hub-user-id" title="' + esc(acc.name) + '">' + esc(acc.id) + (acc.name ? ' <small>' + esc(acc.name) + '</small>' : '') + '</span>'
    + '<button type="button" class="hub-linkbtn" data-logout>로그아웃</button></div>';
}
