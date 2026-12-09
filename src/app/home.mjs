// 이 파일이 하는 일: 「오늘 할 일」 화면(바로가기 몇 줄). 지울 때는 이 파일과 routes.mjs의 home 한 줄만 손보면 된다.
// 읽고 쓰는 저장소 키: 없음 / 부르는 감시 프로그램 파일: 없음

const LINKS = [
  ['아침', '목표 산정·공유', '#/dist/today'],
  ['오전 분배 뒤', '분배 현황 보고', '#/detail/report'],
  ['오후 2시', '오후 수량 나누기', '#/dist/afternoon'],
];

export function renderHome(el) {
  el.innerHTML = '<div class="hub-card"><h2>오늘 할 일</h2><ul class="hub-links">'
    + LINKS.map(([t, title, h]) => `<li><span class="hub-muted">${t}</span> · <a href="${h}">${title}</a></li>`).join('')
    + '</ul></div>';
}
