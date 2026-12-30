// 이 파일이 하는 일: 「재콜 분배 관리」 화면의 설정 부분 HTML(순수 — DOM 없이 글만 만든다). 재콜을 모르는 사람도 고칠 수 있게
//   위에 「무엇을 하시겠습니까?」 할 일 네 가지(새 DB 코드·새 센터·회수 날짜·실제 분배)와 단계별 패널, 아래에 「지금 설정」 카드(영어·제2외국어·공통)를
//   문장으로 보여 주고, 카드마다 [수정]을 누르면 그 카드만 입력 칸이 된다. 저장하면 바뀌는 것은 문장으로 미리 보여 준다(recall-edit describeChanges).
//   저장·파일 쓰기·누름 처리는 src/forecast/recall.mjs가 한다(저장은 한 함수로만). 고객 이름·전화번호는 다루지 않는다.
// 읽고 쓰는 저장소 키: 없음 / 부르는 감시 프로그램 파일: 없음(설정 파일 모양은 cms_auto/recall_rules.mjs DEFAULT_SETTINGS)
import {
  codeLists, CODE_KINDS, taskPlan, describeChanges, dateTag, groupSentence, newbieSentence, stageSentence, callSentence, prodName,
} from '../lib/recall-edit.mjs';
import { editErrors } from '../lib/recall-view.mjs';
import { NB_GROUPS, NB_PRODUCTS, nbKey, nbText, nbStatus } from '../lib/recall-newbie.mjs';

const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const dots = a => (a || []).map(String).join(' · ');
const CHIP_SHOW = 5;

export const TASKS = [
  ['code', '새 DB 코드가 생겼습니다', '어느 상품 DB인지만 고르면 됩니다'],
  ['center', '새 센터가 생겼습니다', '회수할지 말지만 고르면 됩니다'],
  ['date', '회수 날짜를 바꾸겠습니다', '며칠 전 분배분을 회수할지'],
  ['live', '실제 분배로 켜겠습니다', '시험 → 실제, 또는 다시 시험으로'],
];
const TASK_TITLE = { code: '새 DB 코드 넣기', center: '새 센터 넣기', date: '회수 날짜 바꾸기', live: '실제 분배로 켜기 · 시험으로 되돌리기' };
const NOT_LIVE_HINT = '실제로 바꿔도 감시 프로그램 쪽에서 허락해야 분배됩니다(이 PC 감시 프로그램 설정 unitsLive).';

const row = (k, v, hint = '', cls = '') => `<div class="rcl-row${cls}"><div class="rcl-k">${esc(k)}</div><div class="rcl-v">${v}${hint ? `<div class="rcl-hint">${hint}</div>` : ''}</div></div>`;
const opt = (field, value, label, on, extra = '') => `<button type="button" class="rcl-opt${on ? ' on' : ''}" data-rcl="task-opt" data-field="${esc(field)}" data-value="${esc(value)}"${on ? ' aria-pressed="true"' : ' aria-pressed="false"'}>${esc(label)}${extra}</button>`;
const step = (n, title, body) => `<div class="rcl-step"><div class="rcl-num">${n}</div><div class="rcl-step-b"><p class="rcl-step-t">${esc(title)}</p>${body}</div></div>`;

// ── 할 일 상자 ──
function taskBoxHtml(S) {
  return `<div class="rcl-tasks"><p class="rcl-tasks-t">무엇을 하시겠습니까?</p><div class="rcl-task-btns">`
    + TASKS.map(([id, label, sub]) => `<button type="button" class="rcl-task${S.task && S.task.kind === id ? ' on' : ''}" data-rcl="task" data-task="${id}">${esc(label)}<small>${esc(sub)}</small></button>`).join('')
    + '</div></div>';
}

/** 할 일 패널의 미리 보기(입력 중에는 이 부분만 다시 그린다) */
export function taskPreviewHtml(S, env) {
  const t = S.task;
  if (!t) return '';
  const p = taskPlan(env.base, t, { plan: env.plan, now: env.now });
  const errs = p.ready ? editErrors(p.settings) : [];
  const parts = [];
  if (p.error) parts.push(`<p class="rcl-warn-t">${esc(p.error)}</p>`);
  if (p.tag) parts.push(`<p><span class="rcl-date">${esc(p.tag)}</span></p>`);
  if (p.lines.length) parts.push(`<div class="rcl-preview"><ul>${p.lines.map(l => `<li>${esc(l)}</li>`).join('')}</ul></div>`);
  if (p.notes.length) parts.push(`<ul class="rcl-notes">${p.notes.map(l => `<li>${esc(l)}</li>`).join('')}</ul>`);
  if (errs.length) parts.push(`<ul class="rcl-errs">${errs.map(e => `<li>${esc(e)}</li>`).join('')}</ul>`);
  const ok = p.ready && !errs.length && !S.sending;
  return parts.join('') + `<div class="rcl-btns"><button type="button" class="hub-btn" data-rcl="task-save"${ok ? '' : ' disabled'}>저장</button><button type="button" class="hub-btn hub-btn-soft" data-rcl="task-cancel">취소</button></div>`;
}

function prodOpts(env, t, field = 'product') {
  return Object.keys(env.base.products || {}).map(id => opt(field, id, prodName(env.base, id), t[field] === id)).join('');
}

function taskPanelHtml(S, env) {
  const t = S.task;
  if (!t) return '';
  let body = '';
  if (t.kind === 'code') {
    body = step(1, '코드 이름을 넣어 주세요', `<input type="text" class="rcl-in rcl-in-m" data-rcl-task="code" value="${esc(t.code || '')}" placeholder="예: ger26" autocomplete="off">`)
      + step(2, '어느 상품 DB인지 골라 주세요', CODE_KINDS.map(([id, label]) => opt('product', id, label, t.product === id)).join(''));
  } else if (t.kind === 'center') {
    body = step(1, '센터 이름을 넣어 주세요', `<input type="text" class="rcl-in rcl-in-m" data-rcl-task="name" value="${esc(t.name || '')}" placeholder="예: 판교" autocomplete="off"><div class="rcl-hint">상담원 이름 앞 (R_판교)의 「판교」 부분입니다.</div>`)
      + step(2, '이 센터 DB를 회수하시겠습니까?', opt('side', 'recover', '회수', t.side === 'recover', '<small>이 센터 상담원에게 나간 DB도 회수합니다</small>')
        + opt('side', 'other', '회수 제외', t.side === 'other', '<small>이 센터 DB는 회수하지 않습니다</small>'));
  } else if (t.kind === 'date') {
    const prod = t.product && env.base.products[t.product];
    const stages = prod ? (prod.stages || []).map((s, i) => opt('stage', String(i), `${s.label || s.id} (지금 ${s.back}영업일 전 · 재콜 분배 ${s.times}회)`, String(t.stage) === String(i))).join('') : '<p class="hub-muted">먼저 상품을 골라 주세요.</p>';
    body = step(1, '어느 상품입니까?', prodOpts(env, t))
      + step(2, '어느 단계입니까?', stages)
      + step(3, '며칠 전에 나간 DB를 회수하시겠습니까?', `<label class="rcl-lab"><input type="text" inputmode="numeric" class="rcl-in num" data-rcl-task="back" value="${esc(t.back ?? '')}">영업일 전</label>`
        + `<label class="rcl-lab">재콜 분배 횟수 <input type="text" inputmode="numeric" class="rcl-in num" data-rcl-task="times" value="${esc(t.times ?? '')}">회</label>`
        + '<div class="rcl-hint">영업일 전은 분배일에서 주말·공휴일을 빼고 센 날수입니다. 재콜 분배 횟수는 그 DB가 이미 재콜로 다시 나간 횟수입니다(재콜 0, 재재콜 1, 회수콜 2). 보통은 그대로 둡니다.</div>');
  } else if (t.kind === 'live') {
    const prod = t.product && env.base.products[t.product];
    const now = prod ? (prod.dry === false ? '지금은 실제 분배입니다.' : '지금은 시험입니다(조회만 하고 분배하지 않음).') : '';
    body = step(1, '어느 상품입니까?', prodOpts(env, t) + (now ? `<div class="rcl-hint">${esc(now)}</div>` : ''))
      + step(2, '어떻게 바꾸시겠습니까?', opt('to', 'live', '실제 분배로 켜기', t.to === 'live') + opt('to', 'dry', '시험으로 되돌리기', t.to === 'dry')
        + '<p class="rcl-warn-t">실제로 바꾸면 그날부터 손으로 분배하면 안 됩니다. 이 PC 감시 프로그램 쪽 허락(unitsLive)도 있어야 실제로 분배됩니다.</p>');
  }
  const n = { code: 3, center: 3, date: 4, live: 3 }[t.kind];
  return `<div class="rcl-wiz"><h4>${esc(TASK_TITLE[t.kind] || '')}</h4>${body}`
    + step(n, '저장하면 이렇게 바뀝니다', `<div data-rcl-preview>${taskPreviewHtml(S, env)}</div>`) + '</div>';
}

// ── 지금 설정 카드 ──
function chipsHtml(S, codes, key, edit, p, list) {
  const open = edit || (S.expand && S.expand.has(key));
  const show = open ? codes : codes.slice(0, CHIP_SHOW);
  const chips = show.map(c => `<span class="rcl-chip">${esc(c)}${edit ? `<button type="button" class="rcl-chip-x" data-rcl="chip-del" data-p="${esc(p)}" data-list="${esc(list)}" data-code="${esc(c)}" aria-label="${esc(c)} 빼기">×</button>` : ''}</span>`).join('');
  const more = !edit && codes.length > CHIP_SHOW ? ` <button type="button" class="hub-linkbtn rcl-more" data-rcl="expand" data-key="${esc(key)}">${open ? '접기' : `외 ${codes.length - CHIP_SHOW}개 펼치기`}</button>` : '';
  const add = edit ? `<span class="rcl-chip-add"><input type="text" class="rcl-in rcl-in-s" data-rcl-chipin="${esc(p + '.' + list)}" value="${esc((S.chipIn || {})[p + '.' + list] || '')}" placeholder="코드" autocomplete="off"><button type="button" class="hub-linkbtn" data-rcl="chip-add" data-p="${esc(p)}" data-list="${esc(list)}">넣기</button></span>` : '';
  return (chips || (edit ? '' : '<span class="hub-muted">없음</span>')) + more + add;
}

const CODE_WORD = { in: '회수', ex: '회수 제외', '': '빈칸' };
function perStageHtml(S, L, edit, set) {
  if (!edit && !L.perStage) return '';
  const rows = edit
    ? Object.keys(set.codes || {}).filter(c => L.stages.some(s => set.codes[c] && set.codes[c][s.key])).sort((a, b) => a.localeCompare(b))
    : L.diff.map(d => d.code);
  const note = Object.fromEntries(L.diff.map(d => [d.code, d.note]));
  const head = `<tr><th>코드</th>${L.stages.map(s => `<th>${esc(s.label)}</th>`).join('')}<th></th></tr>`;
  const body = rows.map(c => `<tr><th scope="row">${esc(c)}</th>${L.stages.map(s => {
    const v = (set.codes[c] && set.codes[c][s.key]) || '';
    if (!edit) return `<td>${esc(CODE_WORD[v] ?? v)}</td>`;
    const o = (x, t) => `<option value="${x}"${v === x ? ' selected' : ''}>${t}</option>`;
    return `<td><select class="rcl-sel" data-rcl-stagecode="${esc(s.key)}" data-code="${esc(c)}" aria-label="${esc(c)} ${esc(s.label)}">${o('', '빈칸')}${o('in', '회수')}${o('ex', '회수 제외')}</select></td>`;
  }).join('')}<td class="rcl-hint">${esc(note[c] || '')}</td></tr>`).join('');
  const open = edit ? S.stageOpen && S.stageOpen.has(L.product) : true;
  return `<details class="rcl-perstage" data-rcl-details="${esc(L.product)}"${open ? ' open' : ''}><summary>단계마다 다르게${L.diff.length ? ` (${L.diff.length}개 코드)` : ''}</summary>`
    + `<p class="rcl-hint">${edit ? '한 단계만 다르게 하려면 여기서 고칩니다. 보통은 위 목록만 고치면 모든 단계에 같이 들어갑니다.' : '아래 코드는 단계마다 회수 여부가 다릅니다. 일부러 그런 것인지 한 번 더 봐 주세요.'}</p>`
    + `<div class="rcl-wrap"><table class="rcl-t rcl-codes"><thead>${head}</thead><tbody>${body}</tbody></table></div></details>`;
}

// 단계 한 줄의 숫자 칸 셋: 며칠 전·재콜 분배 횟수(⑦ n회)·신입이 먼저 받는 건수
function stageInputs(p, i, s) {
  const f = (k, before, after, v) => `<label class="rcl-lab">${esc(before)}<input type="text" inputmode="numeric" class="rcl-in num" data-rcl-cell="products.${esc(p)}.stages.${i}.${k}" value="${esc(v)}">${esc(after)}</label>`;
  return f('back', '', '영업일 전', s.back) + f('times', '재콜 분배 횟수 ', '회', s.times) + f('newbieExtra', '신입 먼저 ', '건', s.newbieExtra ?? 0);
}

function productCardHtml(S, env, p, L) {
  const set = env.shown, prod = set.products[p], name = prodName(set, p);
  const edit = S.editCard === p && env.editable;
  const plannedDry = (env.plan && Array.isArray(env.plan.units) ? env.plan.units : []).filter(u => String(u.key).split('.')[0] === p);
  const notAllowed = prod.dry === false && plannedDry.length && plannedDry.every(u => u.dry);
  const badge = prod.dry === false ? '<span class="rcl-badge live">실제 분배</span>' : '<span class="rcl-badge test">시험 중 · 분배 안 함</span>';
  let rows = '';
  if (!edit) {
    const nb = newbieSentence(prod);
    rows += row('받는 사람', esc(groupSentence(prod)), [nb, (prod.callStates || []).length ? callSentence(prod) : ''].filter(Boolean).map(esc).join('<br>'));
    (prod.stages || []).forEach((s, i) => {
      const tag = dateTag(env.plan, s.back, env.now);
      rows += row(s.label || s.id, esc(stageSentence(s)) + (tag ? `<span class="rcl-date">${esc(tag)}</span>` : ''),
        esc(s.times === 0 ? `처음 받은 상담원이 ${s.back}영업일 동안 갖고 있던 DB를 회수해 다시 나눕니다.` : `재콜로 이미 ${s.times}번 다시 나간 뒤 ${s.back}영업일이 지난 DB를 회수해 다시 나눕니다.`));
    });
    if (L.include.length) rows += row('회수 코드', chipsHtml(S, L.include, `${p}.in`, false, p, 'in'), esc(`이 코드 DB만 ${name} 재콜에서 회수합니다.`));
    if (L.exclude.length || !L.include.length) rows += row('회수 제외 코드', chipsHtml(S, L.exclude, `${p}.ex`, false, p, 'ex'), esc(L.include.length ? `이 코드 DB는 회수하지 않습니다.` : `이 코드 DB는 ${name} 재콜에서 회수하지 않습니다. 나머지 DB는 모두 회수합니다.`));
    if (notAllowed) rows += row('알림', `<span class="rcl-warn-t">${esc('실제로 바꿨지만 이 PC 감시 프로그램 쪽 허락(unitsLive)이 없어 아직 시험으로 돕니다.')}</span>`);
  } else {
    const v = (path, val, ph = '') => `<input type="text" class="rcl-in" data-rcl-cell="${esc(path)}" value="${esc(Array.isArray(val) ? val.join(', ') : val)}"${ph ? ` placeholder="${esc(ph)}"` : ''}>`;
    rows += row('시험 여부', `<select class="rcl-sel" data-rcl-cell="products.${esc(p)}.dry"><option value="true"${prod.dry !== false ? ' selected' : ''}>시험(조회만, 분배 안 함)</option><option value="false"${prod.dry === false ? ' selected' : ''}>실제 분배</option></select>`, esc(NOT_LIVE_HINT));
    rows += row('받는 그룹', v(`products.${p}.groups`, prod.groups), '쉼표로 나눠 적습니다. 예: 1, 2, 3, 4');
    rows += row('신입 그룹', v(`products.${p}.newbieGroups`, prod.newbieGroups || []), '이 그룹은 신입으로 보고 「신입 먼저」 건수를 먼저 받습니다.');
    rows += row('상담상태', v(`products.${p}.callStates`, prod.callStates || [], '전체'), '비우면 상담상태 상관없이 회수합니다.');
    (prod.stages || []).forEach((s, i) => {
      rows += row(s.label || s.id, stageInputs(p, i, s), i === 0 ? '영업일 전은 분배일에서 주말·공휴일을 빼고 센 날수입니다. 재콜 분배 횟수는 그 DB가 이미 재콜로 다시 나간 횟수입니다(처음 재콜이면 0).' : '');
    });
    rows += row('회수 코드', chipsHtml(S, L.include, `${p}.in`, true, p, 'in'), '하나라도 있으면 이 코드 DB만 회수합니다.');
    rows += row('회수 제외 코드', chipsHtml(S, L.exclude, `${p}.ex`, true, p, 'ex'), '회수 코드가 없으면 이 코드를 뺀 나머지 DB를 모두 회수합니다.');
  }
  const btn = env.editable && !S.editCard && !S.task ? `<div class="rcl-edit"><button type="button" class="hub-btn hub-btn-soft" data-rcl="card-edit" data-card="${esc(p)}">수정</button></div>` : '';
  return `<div class="rcl-card${edit ? ' editing' : ''}"><div class="rcl-card-h"><b>${esc(name)}</b>${badge}</div>${rows}${perStageHtml(S, L, edit, set)}${edit ? cardFootHtml(S, env) : btn}</div>`;
}

function commonCardHtml(S, env) {
  const c = env.shown.common, edit = S.editCard === 'common' && env.editable;
  let rows = '';
  if (!edit) {
    rows += row('회수 센터', esc(dots(c.recoverCenters)), '이 센터 상담원에게 나간 DB만 회수합니다.');
    rows += row('회수 제외 센터', esc(dots(c.otherCenters) || '없음'), '이 센터 DB는 회수하지 않습니다. 이름이 (R_로 시작하지 않는 계정도 늘 빠집니다.');
    rows += row('계열', esc(`${(c.series || []).join('·')}계열 DB만 회수합니다`));
    rows += row('매체그룹 해제', esc(dots(c.mediaOff) || '없음'), '이 매체그룹 DB는 회수하지 않습니다.');
    rows += row('최대 건수', esc(c.maxCount > 0 ? `한 번에 ${c.maxCount}건을 넘으면 그 상품을 멈춥니다` : '제한 없음'));
  } else {
    const v = (path, val, ph = '') => `<input type="text" class="rcl-in" data-rcl-cell="${esc(path)}" value="${esc(Array.isArray(val) ? val.join(', ') : val ?? '')}"${ph ? ` placeholder="${esc(ph)}"` : ''}>`;
    rows += row('회수 센터', v('common.recoverCenters', c.recoverCenters || []), '쉼표로 나눠 적습니다. 예: 대전, 강동');
    rows += row('회수 제외 센터', v('common.otherCenters', c.otherCenters || []), '한 센터를 두 목록에 같이 넣으면 저장되지 않습니다.');
    rows += row('계열', v('common.series', c.series || []), '예: 0, 1, 2, 3, 4');
    rows += row('매체그룹 해제', v('common.mediaOff', c.mediaOff || []), 'CMS 매체그룹 이름 그대로 적습니다.');
    rows += row('최대 건수', v('common.maxCount', c.maxCount > 0 ? c.maxCount : '', '제한 없음'), '비우면 제한 없음입니다. 숫자를 넣으면 한 상품이 그보다 많을 때 멈춥니다.');
  }
  const btn = env.editable && !S.editCard && !S.task ? '<div class="rcl-edit"><button type="button" class="hub-btn hub-btn-soft" data-rcl="card-edit" data-card="common">수정</button></div>' : '';
  return `<div class="rcl-card wide${edit ? ' editing' : ''}"><div class="rcl-card-h"><b>공통</b><span class="hub-muted">모든 상품에 같이 씁니다</span></div>${rows}${edit ? cardFootHtml(S, env) : btn}</div>`;
}

function cardFootHtml(S, env) {
  const lines = describeChanges(env.base, env.shown, { plan: env.plan, now: env.now });
  const errs = editErrors(env.shown);
  const pv = lines.length ? `<div class="rcl-preview"><p><strong>저장하면 이렇게 바뀝니다</strong></p><ul>${lines.map(l => `<li>${esc(l)}</li>`).join('')}</ul></div>` : '<p class="hub-muted">아직 바꾼 것이 없습니다.</p>';
  const er = [...(S.cardErr ? [S.cardErr] : []), ...errs];
  return pv + (er.length ? `<ul class="rcl-errs">${er.map(e => `<li>${esc(e)}</li>`).join('')}</ul>` : '')
    + `<div class="rcl-btns"><button type="button" class="hub-btn" data-rcl="card-save"${lines.length && !errs.length && !S.sending ? '' : ' disabled'}>저장</button><button type="button" class="hub-btn hub-btn-soft" data-rcl="card-cancel">취소</button></div>`;
}

/** 설정 부분 전체. env = { base(파일 설정 또는 기본값), shown(고치는 중이면 그것), rev, file, editable(지금 고칠 수 있음), plan, now } */
export function settingsSectionHtml(S, env) {
  const f = env.file;
  const who = f ? `<span class="hub-muted">rev ${esc(f.rev ?? 0)} · 마지막 저장 ${esc(f.savedAt || '')}${f.by ? ' ' + esc(f.by) : ''}</span>` : '';
  const lists = codeLists(env.shown);
  const cards = lists.map(L => productCardHtml(S, env, L.product, L)).join('') + commonCardHtml(S, env);
  const ro = S.canEdit ? '' : '<p class="hub-muted">설정을 바꾸려면 「재콜 설정 바꾸기」 권한이 필요합니다. 지금은 보기만 합니다.</p>';
  const missing = S.setKind === 'missing'
    ? '<p class="rcl-band">설정 파일 없음 — 기본값을 보여 줍니다. 파일이 생기기 전에는 감시 프로그램이 영어·제2외국어를 분배하지 않습니다.'
      + (env.editable ? ' <button type="button" class="hub-btn hub-btn-soft" data-rcl="create-file">기본값으로 설정 파일 만들기</button>' : '') + '</p>'
    : '';
  const msg = S.saveMsg ? `<p class="rcl-band ok">${esc(S.saveMsg)}</p>` : '';
  const errs = (S.saveErrs || []).length ? `<ul class="rcl-errs">${S.saveErrs.map(e => `<li>${esc(e)}</li>`).join('')}</ul>` : '';
  return `<section class="hub-card rcl-set"><h3>설정<small>영업일 10:00에 감시 프로그램이 이 설정대로 그날 재콜을 분배합니다</small></h3>
${missing}${ro}<p>${who}</p>${msg}${errs}
${env.editable ? taskBoxHtml(S) + taskPanelHtml(S, env) : ''}
<p class="rcl-label">지금 설정</p>
<div class="rcl-cards">${cards}</div>
<p class="hub-muted">저장한 설정은 다음 실행부터 씁니다. 설정이 바뀌면 다음 분배일 09:00에 바뀐 것과 그날 10:00 계획을 DM으로 미리 알립니다.</p>
</section>`;
}

/** 신입 재콜 예약 카드(12-23 사용자). env = settingsEnv + { nbState(감시 프로그램 기록), today('YYYY-MM-DD') }.
 *  고칠 수 있으면 사람마다 날짜 칸·[날짜 저장]·[삭제], 아래에 넣기 칸. 입력 중인 값은 S.nbIn(새로)·S.nbEdit[열쇠](날짜)에 있다 */
export function newbieSectionHtml(S, env) {
  const list = Array.isArray(env.base && env.base.newbies) ? env.base.newbies : [];
  const ed = env.editable && !S.draft;
  const date = (attr, v) => `<input type="date" class="rcl-in rcl-in-d" ${attr} value="${esc(v || '')}">`;
  const rows = list.map(e => {
    const k = nbKey(e), g = NB_GROUPS[e.prod] || { label: e.prod, recall: '?', db: '?' }, x = (S.nbEdit || {})[k] || {};
    const rf = x.recallFrom ?? e.recallFrom, df = x.dbFrom ?? e.dbFrom;
    const cells = ed
      ? `<td>${date(`data-rcl-nbdate="${esc(k)}" data-f="recallFrom"`, rf)}</td><td>${date(`data-rcl-nbdate="${esc(k)}" data-f="dbFrom"`, df)}</td>`
      : `<td>${esc(e.recallFrom)}</td><td>${esc(e.dbFrom || '미정')}</td>`;
    const btns = ed ? `<td class="rcl-nowrap"><button type="button" class="hub-btn hub-btn-soft" data-rcl="nb-upd" data-key="${esc(k)}"${S.sending ? ' disabled' : ''}>날짜 저장</button> <button type="button" class="hub-btn hub-btn-soft" data-rcl="nb-del" data-key="${esc(k)}"${S.sending ? ' disabled' : ''}>삭제</button></td>` : '';
    return `<tr><td>${esc(e.name)}</td><td>${esc(g.label)}</td>${cells}<td>${esc(nbStatus(e, env.nbState, env.today))}</td>${btns}</tr>`;
  }).join('');
  const table = rows
    ? `<table class="rcl-t"><thead><tr><th>이름</th><th>상품</th><th>재콜 시작일</th><th>신규 DB 분배일</th><th>상태</th>${ed ? '<th></th>' : ''}</tr></thead><tbody>${rows}</tbody></table>`
    : '<p class="hub-muted">예약한 신입이 없습니다.</p>';
  const n = S.nbIn || {};
  const opts = NB_PRODUCTS.map(p => `<option value="${p}"${(n.prod || 'english') === p ? ' selected' : ''}>${esc(NB_GROUPS[p].label)}</option>`).join('');
  const add = ed ? `<p class="rcl-label">신입 넣기</p><div class="rcl-daypick">
<label class="rcl-lab">이름 <input type="text" class="rcl-in rcl-in-s" data-rcl-nbin="name" value="${esc(n.name || '')}" placeholder="최민선"></label>
<label class="rcl-lab">상품 <select class="rcl-sel" data-rcl-nbin="prod">${opts}</select></label>
<label class="rcl-lab">재콜 시작일 ${date('data-rcl-nbin="recallFrom"', n.recallFrom)}</label>
<label class="rcl-lab">신규 DB 분배일 ${date('data-rcl-nbin="dbFrom"', n.dbFrom)}</label>
<button type="button" class="hub-btn" data-rcl="nb-add"${S.sending ? ' disabled' : ''}>넣기</button></div>
<p class="hub-muted">이름은 1-3 사용자 관리 이름입니다. 앞의 (R_센터)는 빼고 적어도 됩니다. 신규 DB 분배일은 모르면 비워 두고 나중에 적어 주세요.</p>`
    : (env.editable && S.draft ? '<p class="hub-muted">위 설정 카드를 고치는 중에는 신입 예약을 바꿀 수 없습니다. 저장하거나 취소한 뒤 바꿔 주세요.</p>' : '');
  const err = S.nbErr ? `<ul class="rcl-errs"><li>${esc(S.nbErr)}</li></ul>` : '';
  return `<section class="hub-card"><h3>신입 재콜 예약<small>재콜 시작일부터 영어 4 · 제2외국어 8 · 톡이즈 9그룹, 신규 DB 분배일부터 영어 2 · 제2외국어 7 · 톡이즈 9그룹</small></h3>
<p class="hub-muted">분배일 10:00 재콜 분배 직전에 감시 프로그램이 1-3 사용자 관리의 재콜그룹을 바꾸고 결과를 DM으로 알립니다. 신규 DB 분배일부터는 기존 인원과 같은 그룹이라 같은 수량으로 분배됩니다.</p>
${table}${err}${add}</section>`;
}
