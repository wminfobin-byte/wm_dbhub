// 이 파일이 하는 일: 옛 DB 유입 예상 대시보드가 만든 HTML을 허브 HTML로 바꾼다.
//   인라인 style은 대응표(old-styles.mjs)로 허브 클래스, onclick 같은 인라인 핸들러는 data-act·data-on·data-args로(화면이 위임 하나로 받음).
//   옛 함수가 틀 요소에 직접 바꾼 글자·숨김·색(세션 render.props)도 여기서 허브 클래스로 바꾼다.
//   모르는 모양·핸들러는 unknown으로 알려 주고 테스트가 잡는다.
// 읽고 쓰는 저장소 키: 없음 / 부르는 감시 프로그램 파일: 없음
import { OLD_STYLE_CLASS, OLD_PROP_CLASS } from './old-styles.mjs';

const ATTR = /\s([a-zA-Z-]+)(?:="([^"]*)"|='([^']*)')?/g;
const TAG = /<([a-z][a-z0-9]*)((?:\s+[a-zA-Z-]+(?:="[^"]*"|='[^']*')?)*)\s*(\/?)>/g;

/** 옛 핸들러 인자 글자 하나 → 값. 못 읽으면 undefined */
function argOf(s) {
  s = s.trim();
  let m;
  if ((m = /^'([^'\\]*)'$/.exec(s))) return m[1];
  if (/^-?\d+(\.\d+)?$/.test(s)) return Number(s);
  if (s === 'true' || s === 'false') return s === 'true';
  if ((m = /^this\.dataset\.([a-zA-Z]+)$/.exec(s))) return '$data:' + m[1]; // 요소의 data-이름 값(옛 [되돌리기])
  return { 'this.value': '$value', 'this.checked': '$checked', this: '$el' }[s];
}
/** 'a',1,this.value → 쉼표로 나눔(따옴표 안 쉼표는 그대로) */
function splitArgs(s) {
  const out = []; let cur = '', q = false;
  for (const ch of s) {
    if (ch === "'") q = !q;
    if (ch === ',' && !q) { out.push(cur); cur = ''; } else cur += ch;
  }
  if (cur.trim()) out.push(cur);
  return out;
}
/** "fn(인자)" 한 번 부르기 → {fn, args}. 여러 문장·식이면 null */
export function parseCall(code) {
  const m = /^\s*([A-Za-z_$][\w$]*)\(([^()]*)\)\s*;?\s*$/.exec(code);
  if (!m) return null;
  const args = splitArgs(m[2]).map(argOf);
  return args.some(a => a === undefined) ? null : { fn: m[1], args };
}
/** 옛 HTML의 여러 문장 핸들러 → 엔진에 더한 같은 동작 함수와 인자(tools/extract-forecast.cjs ADDED). 스크롤 지키기는 허브 화면이 함 */
const OLD_HANDLER_ALIAS = {
  '_bkPreview=null;bkRender()': { fn: 'bkClose', args: [] },
  '_wsReportDs=this.value;var y=window.scrollY;wsRender();window.scrollTo(0,y);': { fn: 'wsReportSetDs', args: ['$value'] },
  'if(this.value)wsHsPick(this.value);': { fn: 'wsHsPickIf', args: ['$value'] },
  "_wsHsMode='work';var y=window.scrollY;wsRender();window.scrollTo(0,y);": { fn: 'wsHsSetMode', args: ['work'] },
  "_wsHsMode='off';var y=window.scrollY;wsRender();window.scrollTo(0,y);": { fn: 'wsHsSetMode', args: ['off'] },
};
/** data-args='…'에 넣을 JSON(작은따옴표 속성 안에서 깨지지 않게) */
export const attrJson = v => JSON.stringify(v).replace(/&/g, '&amp;').replace(/'/g, '&#39;');

/** 옛 HTML → { html, unknown }. actions = 허브가 받아 줄 옛 함수 이름 */
export function sanitizeOld(html, { actions = new Set() } = {}) {
  const unknown = [];
  let out = String(html || '').replace(/<div class="banner-logo">[\s\S]*?<\/div>/g, '').replace(/<img\b[^>]*>/g, '');
  out = out.replace(TAG, (m, tag, attrs, selfClose) => {
    const kept = [], cls = [];
    for (const [, name, v1, v2] of attrs.matchAll(ATTR)) {
      const val = v1 !== undefined ? v1 : v2;
      if (name === 'style') {
        if (val in OLD_STYLE_CLASS) { if (OLD_STYLE_CLASS[val]) cls.push(OLD_STYLE_CLASS[val]); } else unknown.push(`${tag} | ${val}`);
      } else if (name === 'class') cls.unshift(val);
      else if (/^on/i.test(name)) {
        const j = /^scrollToSection\('([a-zA-Z0-9_-]+)'\)$/.exec(val);
        const c = j ? null : OLD_HANDLER_ALIAS[val] || parseCall(val);
        if (j) kept.push(`data-act="jump" data-to="${j[1]}"`);
        else if (c && actions.has(c.fn)) kept.push(`data-act="${c.fn}" data-on="${name.slice(2).toLowerCase()}" data-args='${attrJson(c.args)}'`);
        else unknown.push(`${tag} | ${name}=${val}`);
      } else if (name === 'href' && /^\s*javascript:/i.test(val)) kept.push('role="button" tabindex="0"'); // 허브는 주소 # 로 메뉴를 고름 → 링크 대신 버튼처럼(누르면 data-act)
      else if (val === undefined) kept.push(name);
      else kept.push(`${name}="${val}"`);
    }
    if (cls.length) kept.unshift(`class="${cls.join(' ')}"`);
    return `<${tag}${kept.length ? ' ' + kept.join(' ') : ''}${selfClose ? ' /' : ''}>`;
  });
  return { html: out, unknown };
}

/** 대응표에 있는 틀 상태 클래스 전부(바꾸기 전에 뺀다) */
export const PROP_CLASSES = [...new Set(Object.values(OLD_PROP_CLASS).flatMap(t => Object.values(t)).filter(Boolean))];

/**
 * 세션 render.props({id: {text, display, color, background, disabled}}) → { apply: {id: {text, hidden, cls[, disabled]}}, unknown }.
 * cls: undefined = 그대로 둠, '' = 상태 클래스 뺌.
 */
export function propClasses(props = {}) {
  const apply = {}, unknown = [];
  for (const [id, p] of Object.entries(props)) {
    const cls = [];
    let touched = false;
    for (const k of ['color', 'background']) {
      if (p[k] === undefined) continue;
      touched = true;
      const v = String(p[k]).trim();
      if (v in OLD_PROP_CLASS[k]) { if (OLD_PROP_CLASS[k][v]) cls.push(OLD_PROP_CLASS[k][v]); } else unknown.push(`${id} ${k} ${v}`);
    }
    const a = { text: p.text, hidden: p.display === undefined ? undefined : p.display === 'none', cls: touched ? cls.join(' ') : undefined };
    if (p.disabled !== undefined) a.disabled = !!p.disabled;
    apply[id] = a;
  }
  return { apply, unknown };
}
