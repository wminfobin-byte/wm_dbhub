// 이 파일이 하는 일: 옛 대시보드 함수가 쓰는 가짜 화면(document). 쓴 HTML·입력값을 기억하고, 미리 준 입력값을 돌려준다.
//   허브 화면은 이 가짜 화면에 옛 함수를 돌린 뒤 HTML을 받아 허브 톤으로 바꿔 보이고, 입력값(values)은 진짜 입력칸과 주고받는다.
// 읽고 쓰는 저장소 키: 없음
// 부르는 감시 프로그램 파일: 없음

const noop = () => {};
/** 무엇이든 받아 주는 가짜 화면 요소. 쓴 값은 기억한다. vals·checks는 문서가 같이 쓰는 입력값 표, active = 'active' 클래스가 붙은 id. */
function makeSinkElement(id, vals, checks, active = new Set()) {
  const own = { __id: id };
  const classList = { add: noop, remove: noop, toggle: noop, contains: c => c === 'active' && !!id && active.has(id) };
  return new Proxy(own, {
    get(t, k) {
      if (id && k === 'value') return id in vals ? vals[id] : '';
      if (id && k === 'checked') return id in checks ? checks[id] : false;
      if (k in t) return t[k];
      if (typeof k === 'symbol') return k === Symbol.iterator ? function* () {} : undefined;
      switch (k) {
        case 'then': return undefined;
        case 'classList': return classList;
        case 'style': case 'dataset': return (t[k] = {});
        case 'innerHTML': case 'textContent': case 'innerText': case 'value': case 'className': return '';
        case 'checked': case 'disabled': case 'hidden': return false;
        case 'length': return 0;
        case 'children': case 'childNodes': return [];
        case 'querySelectorAll': return () => [];
        case 'getContext': return () => ({ __id: t.__id });
        default: return () => makeSinkElement(null, vals, checks, active);
      }
    },
    set(t, k, v) {
      if (id && k === 'value') { vals[id] = v; return true; }
      if (id && k === 'checked') { checks[id] = v; return true; }
      t[k] = v; return true;
    },
  });
}

/** values = { 입력칸 id: 값(문자열) 또는 체크(true/false) }, onDownload({name, href}) = 옛 함수가 다운로드 링크를 눌렀을 때,
 *  activeIds = 'active' 클래스가 붙은 것으로 볼 id(옛 근무현황 wsRender는 탭 tab-workstatus가 열려 있어야 그림) */
export function makeSinkDocument({ values = {}, onDownload, activeIds = [] } = {}) {
  const vals = {}, checks = {}, active = new Set(activeIds);
  for (const [k, v] of Object.entries(values)) (typeof v === 'boolean' ? checks : vals)[k] = v;
  const byId = new Map(), bySel = new Map();
  const get = (m, k, id) => { if (!m.has(k)) m.set(k, makeSinkElement(id, vals, checks, active)); return m.get(k); };
  return {
    getElementById: id => get(byId, id, id),
    querySelector: sel => get(bySel, sel, null),
    querySelectorAll: () => [],
    getElementsByClassName: () => [],
    createElement: tag => {
      const el = makeSinkElement(null, vals, checks, active);
      // 옛 함수의 <a download> 클릭 → 허브가 진짜 링크로 받게 넘긴다
      if (String(tag).toLowerCase() === 'a') el.click = () => { if (onDownload && el.download) onDownload({ name: String(el.download), href: String(el.href) }); };
      return el;
    },
    body: makeSinkElement(null, vals, checks),
    head: makeSinkElement(null, vals, checks),
    addEventListener: noop,
    /** 상자 HTML. key = id 또는 querySelector에 쓴 선택자(예: '#specialPredTable tbody') */
    html: key => { const el = byId.get(key) || bySel.get(key); return el ? String(el.innerHTML || '') : ''; },
    /** 지금 입력값 전부(미리 준 값 + 옛 함수가 채운 값) */
    values: () => ({ ...vals, ...checks }),
    /** 입력값을 더 넣는다(버튼 누르기 전에 진짜 입력칸 값을 옮김) */
    setValues: values => { for (const [k, v] of Object.entries(values || {})) (typeof v === 'boolean' ? checks : vals)[k] = v; },
    /** 옛 함수가 id 요소에 직접 바꾼 글자·숨김·색·잠금 { id: {text, display, color, background, disabled} } */
    props: () => {
      const out = {};
      for (const [id, el] of byId) {
        const p = {}, own = k => Object.prototype.hasOwnProperty.call(el, k);
        if (own('textContent')) p.text = String(el.textContent);
        else if (own('innerText')) p.text = String(el.innerText);
        if (own('disabled')) p.disabled = !!el.disabled;
        if (own('style')) for (const k of ['display', 'color', 'background']) if (el.style[k] !== undefined) p[k] = el.style[k];
        if (Object.keys(p).length) out[id] = p;
      }
      return out;
    },
    /** 옛 함수가 HTML을 쓴 상자(id, 선택자) */
    written: () => [...byId.entries(), ...bySel.entries()].filter(([, el]) => Object.prototype.hasOwnProperty.call(el, 'innerHTML')).map(([k]) => k),
  };
}
