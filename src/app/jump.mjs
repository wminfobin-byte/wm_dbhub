// 이 파일이 하는 일: 모든 화면 우측 하단 ☰ 버튼. 누르면 지금 화면의 항목 목록이 뜨고, 고르면 그 항목으로 내려간다(사용자 12-10).
//   항목 = 화면에 바로가기 버튼 줄(DB 예상의 「일별 종합 예상」 등)이 있으면 그 이름 그대로, 없으면 보이는 소제목(h3), 소제목이 하나 이하면 큰 제목(h2).
//   제목·버튼에 data-jump-hot이 있으면 자주 쓰는 항목이라 목록에서 색을 다르게 한다(차주 예상 「타임보드 / 스페셜 스케줄」, 사용자 12-16).
//   항목이 둘 미만이면 버튼을 숨긴다. 화면이 바뀌면 0.25초 뒤 한 번만 다시 센다(큰 표를 그리는 동안 매번 세지 않음).
// 읽고 쓰는 저장소 키: 없음 / 부르는 감시 프로그램 파일: 없음

const MAX = 40;
/** 화면에 이미 있는 바로가기 줄: 예상 화면의 버튼 줄(data-to = 상자 id), 오늘 작업 맨 위 단계 띠(href = #상자 id) */
export const QUICK = '[data-act="jump"][data-to], #todaySteps a[href^="#tdStep"]';

/** 바로가기 이름: 단계 띠의 번호·✓(<i>)는 뺀다 */
export function quickLabel(el) {
  const i = el.querySelector('i');
  const t = String(el.textContent || '');
  return i && t.startsWith(i.textContent) ? t.slice(i.textContent.length) : t;
}

/** 이름 정리: 공백은 하나로, 길면 줄임 */
export function cleanLabel(s) {
  const t = String(s == null ? '' : s).replace(/\s+/g, ' ').trim();
  return t.length > MAX ? t.slice(0, MAX - 1) + '…' : t;
}

/** quick = [{label, i, hot?}] 바로가기 버튼, heads = [{level 2|3, label, i, hot?}] 보이는 제목 → [{label, i, src, hot}] */
export function pickSections({ quick = [], heads = [] }) {
  const named = (arr, src) => arr.map(x => ({ label: cleanLabel(x.label), i: x.i, src, hot: !!x.hot })).filter(x => x.label);
  const q = named(quick, 'quick');
  if (q.length) return q;
  const h3 = named(heads.filter(h => h.level === 3), 'head');
  if (h3.length >= 2) return h3;
  return named(heads.filter(h => h.level === 2), 'head');
}

/** 고른 항목으로 갈 스크롤 위치: 위에 붙은 머리 띠(목표 도구 header) 아래 끝만큼 덜 내려가고 12px 여유 */
export function jumpTop(elTop, scrollY, stickyBottom) {
  return Math.max(0, Math.round(scrollY + elTop - stickyBottom - 12));
}

export function startJump(doc = document) {
  if (doc.querySelector('.hub-jump')) return;
  const wrap = doc.createElement('div');
  wrap.className = 'hub-jump';
  wrap.hidden = true;
  wrap.innerHTML = '<div class="hub-jump-list" id="hubJumpList" role="menu" aria-label="이 화면 항목" hidden></div>'
    + '<button type="button" class="hub-jump-btn" aria-label="이 화면 항목으로 이동" title="이 화면 항목으로 이동" aria-haspopup="menu" aria-expanded="false" aria-controls="hubJumpList">'
    + '<span class="hub-jump-bar"></span><span class="hub-jump-bar"></span><span class="hub-jump-bar"></span></button>';
  doc.body.appendChild(wrap);
  const list = wrap.querySelector('.hub-jump-list'), btn = wrap.querySelector('.hub-jump-btn');
  let items = [];

  const scope = () => {
    if (doc.body.dataset.hubGroup === 'login') return null;
    const v = doc.getElementById('hubView'), h = doc.getElementById('targetHost');
    return v && !v.hidden ? v : h && !h.hidden ? h : null;
  };
  const shown = el => el.getClientRects().length > 0;
  const collect = () => {
    const s = scope();
    if (!s) return [];
    const qEls = [...s.querySelectorAll(QUICK)].filter(shown);
    const hEls = [...s.querySelectorAll('h2, h3')].filter(shown);
    const picked = pickSections({
      quick: qEls.map((el, i) => ({ label: quickLabel(el), i, hot: el.hasAttribute('data-jump-hot') })),
      heads: hEls.map((el, i) => ({ level: el.tagName === 'H2' ? 2 : 3, label: el.textContent, i, hot: el.hasAttribute('data-jump-hot') })),
    });
    return picked.map(p => ({ label: p.label, hot: p.hot, el: p.src === 'quick' ? doc.getElementById(qEls[p.i].dataset.to || (qEls[p.i].getAttribute('href') || '').slice(1)) : hEls[p.i] })).filter(x => x.el);
  };

  const close = () => { list.hidden = true; btn.setAttribute('aria-expanded', 'false'); };
  const open = () => {
    items = collect();
    list.replaceChildren(...items.map((it, k) => {
      const b = doc.createElement('button');
      b.type = 'button'; b.className = it.hot ? 'hub-jump-item hot' : 'hub-jump-item'; b.setAttribute('role', 'menuitem'); b.dataset.k = String(k); b.textContent = it.label;
      return b;
    }));
    list.hidden = false;
    btn.setAttribute('aria-expanded', 'true');
    const first = list.querySelector('button');
    if (first) first.focus();
  };

  let pending = 0;
  const refresh = () => {
    if (pending) return;
    pending = setTimeout(() => {
      pending = 0;
      if (!list.hidden) close(); // 열린 채 다시 그려지면 이름과 갈 곳이 어긋날 수 있음(QA P7-12 M-2)
      items = collect();
      wrap.hidden = items.length < 2;
    }, 250);
  };

  btn.addEventListener('click', () => (list.hidden ? open() : close()));
  list.addEventListener('click', e => {
    const b = e.target.closest('.hub-jump-item');
    if (!b) return;
    const it = items[Number(b.dataset.k)];
    close();
    if (!it || !it.el.isConnected) return;
    const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
    let sticky = 0;
    const s = scope();
    if (s) for (const h of s.querySelectorAll('header')) {
      const cs = getComputedStyle(h);
      if ((cs.position === 'sticky' || cs.position === 'fixed') && h.getClientRects().length) sticky = Math.max(sticky, (parseFloat(cs.top) || 0) + h.offsetHeight);
    }
    window.scrollTo({ top: jumpTop(it.el.getBoundingClientRect().top, window.scrollY, sticky), behavior: still ? 'auto' : 'smooth' });
    // 다음 Tab이 그 항목 다음 칸으로 가게 초점을 옮긴다(화면은 움직이지 않게, QA P7-13 M-4)
    if (!it.el.hasAttribute('tabindex') && !/^(A|BUTTON|INPUT|SELECT|TEXTAREA)$/.test(it.el.tagName)) it.el.setAttribute('tabindex', '-1');
    it.el.focus({ preventScroll: true });
  });
  list.addEventListener('keydown', e => {
    if (e.key !== 'ArrowDown' && e.key !== 'ArrowUp') return;
    e.preventDefault();
    const bs = [...list.querySelectorAll('.hub-jump-item')];
    const k = bs.indexOf(doc.activeElement);
    const n = bs[(k + (e.key === 'ArrowDown' ? 1 : bs.length - 1)) % bs.length];
    if (n) n.focus();
  });
  wrap.addEventListener('focusout', e => { if (!list.hidden && !wrap.contains(e.relatedTarget)) close(); }); // Tab으로 나가면 닫음
  doc.addEventListener('click', e => { if (!list.hidden && !wrap.contains(e.target)) close(); });
  doc.addEventListener('keydown', e => { if (e.key === 'Escape' && !list.hidden) { close(); btn.focus(); } });
  window.addEventListener('hashchange', () => { close(); refresh(); });

  const mo = new MutationObserver(refresh);
  for (const id of ['hubView', 'targetHost']) {
    const el = doc.getElementById(id);
    if (el) mo.observe(el, { childList: true, subtree: true, attributes: true, attributeFilter: ['hidden'] });
  }
  mo.observe(doc.body, { attributes: true, attributeFilter: ['data-hub-group'] });
  refresh();
}
