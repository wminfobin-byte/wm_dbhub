// 이 파일이 하는 일: 「재콜 › 군자 분배 관리」 메뉴 화면. 이번 주 헬프콜·헬프재콜 계획 → 헬프재콜 회수 기준(⑦ n회 고치기, 12-28) → 포함·제외 코드(고치기, 12-22) → 지난 결과(표기일 고르기) → 공유 표 그림.
//   글·표는 src/lib/gunja-view.mjs·gunja-edit.mjs가 만들고, 여기서는 공용폴더 파일을 읽어 그린다. 화면을 열면 읽고 15초마다 다시 읽는다(코드를 고치는 중에는 다시 그리지 않음).
//   코드 저장은 「재콜 분배 관리」와 같은 설정 파일·같은 순서(저장 바로 앞에 다시 읽기 → planSave(rev 확인) → 쓰기 → 다시 읽어 내 저장인지 확인). 권한 「재콜 설정 바꾸기」.
// 읽고 쓰는 저장소 키: 없음
// 부르는 감시 프로그램 파일: 공용폴더 RAW\데일리 성과 메일 발송 자료\ recall_plan.json·recall_result.json(읽기),
//   재콜 분배 이력\recall_YYYYMM.json·헬프콜_YYMMDD.png(읽기, 지난 표기일·공유 표 그림) — cms_auto 주 1회 헬프콜 분배가 씀.
//   설정 재콜분배_설정.json(읽기·쓰기, settings.weekly) — cms_auto recall_weekly_rules.mjs가 그날 밤 읽음
import { fs, auth, log } from '../app/session.mjs';
import { can } from '../lib/accounts.mjs';
import { RCL_BRIDGE, RCL_FILES, RCL_SETTINGS_PATH, historyFileOf, dayOf, settingsFileOf, editErrors, rclDefaults } from '../lib/recall-view.mjs';
import { planSave, verifySaved, SAVE_RACE } from '../lib/recall-edit.mjs';
import { weeklyPlanView, weeklyResultView, weeklyDays, sharePngOf, weekDayLabel, shouldReloadPng, pngStale } from '../lib/gunja-view.mjs';
import { GJ_ROWS, weeklyFrom, codeRows, parseCodes, withCodes, codeChangeLines, hrCriteriaRows, parseTimes, withHrTimes, timesText } from '../lib/gunja-edit.mjs';

const MENU = '군자 분배 관리';

const REFRESH_MS = 15000;
const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const errText = e => (e && e.message ? e.message : String(e));

let cssReady = null;
function ensureCss(doc = document) {
  if (cssReady) return cssReady;
  const href = new URL('./gunja.css', import.meta.url).href;
  const have = [...doc.querySelectorAll('link[rel="stylesheet"]')].find(l => l.href === href);
  if (have && have.sheet) return (cssReady = Promise.resolve());
  cssReady = new Promise(resolve => {
    const l = have || doc.createElement('link');
    l.rel = 'stylesheet'; l.href = href;
    l.addEventListener('load', () => resolve()); l.addEventListener('error', () => resolve());
    if (!have) doc.head.appendChild(l);
  });
  return cssReady;
}

async function readJson(root, rel) {
  const t = await fs.readText(root, rel);
  if (!t) return null;
  try { return JSON.parse(t); } catch (e) { return null; }
}

async function reload(S) {
  let r = null;
  try { r = await fs.getRoot(); } catch (e) { r = null; }
  S.root = r;
  if (!r) { S.folder = 'none'; return; }
  if (r.permission !== 'granted') { S.folder = 'perm'; return; }
  S.folder = 'ok';
  try {
    const [plan, result] = await Promise.all([readJson(r.handle, RCL_BRIDGE + RCL_FILES.plan), readJson(r.handle, RCL_BRIDGE + RCL_FILES.result)]);
    S.plan = plan || S.plan; S.result = result || S.result;
    S.readErr = '';
  } catch (e) { S.readErr = '공용폴더 파일을 읽지 못했습니다: ' + errText(e); }
  // 재콜 설정 파일(코드). 좋은 파일을 읽은 적이 있는데 지금 깨져 보이면 쓰는 중으로 보고 앞의 것을 둔다(재콜 분배 관리와 같음)
  let sf;
  try { sf = settingsFileOf(await fs.readText(r.handle, RCL_SETTINGS_PATH)); } catch (e) { sf = { kind: 'bad', why: '설정 파일을 읽지 못했습니다: ' + errText(e) }; }
  if (sf.kind === 'file') { S.setFile = sf.file; S.setKind = 'file'; S.setWhy = ''; }
  else if (sf.kind === 'missing') { S.setFile = null; S.setKind = 'missing'; S.setWhy = ''; }
  else if (S.setKind !== 'file') { S.setKind = 'bad'; S.setWhy = sf.why; }
  // 고른 날(없으면 가장 최근 표기일)의 그림·지난 달 보관 파일
  const D = shownDay(S);
  if (D) {
    const ym = D.slice(0, 4) + D.slice(5, 7);
    if (!dayOf(S.result, S.archives, D) && !S.archives[ym]) {
      try { const j = await readJson(r.handle, historyFileOf(D)); if (j) S.archives[ym] = j; } catch (e) { /* 다음 차례에 */ }
    }
    if (shouldReloadPng(S.png, D)) await loadPng(S, D);
  }
}

function shownDay(S) {
  const days = weeklyDays(S.result, S.archives);
  return S.day && days.includes(S.day) ? S.day : (days[0] || '');
}

async function loadPng(S, D) {
  const seq = ++S.pngSeq;
  if (!S.png || S.png.D !== D) { if (S.png && S.png.url) URL.revokeObjectURL(S.png.url); S.png = { D, url: '' }; }
  let url = '';
  try {
    const buf = S.root ? await fs.readBytes(S.root.handle, sharePngOf(D)) : null;
    if (buf) url = URL.createObjectURL(new Blob([buf], { type: 'image/png' }));
  } catch (e) { /* 그림 없음으로 */ }
  if (!url) return;
  if (pngStale({ seq, curSeq: S.pngSeq, D, pngD: S.png && S.png.D, connected: S.box.isConnected })) { URL.revokeObjectURL(url); return; }
  if (S.png.url) URL.revokeObjectURL(S.png.url);
  S.png.url = url;
}

function folderHtml(S) {
  if (S.folder === 'none') return '<p class="gj-band bad">공용폴더가 연결돼 있지 않습니다. [공용폴더 연결]을 누르고 Y: 드라이브의 700_영업관리실 폴더를 골라 주세요. <button type="button" class="hub-btn hub-btn-soft" data-gj="allow">공용폴더 연결</button></p>';
  if (S.folder === 'perm') return '<p class="gj-band">공용폴더를 읽으려면 허용이 필요합니다. <button type="button" class="hub-btn hub-btn-soft" data-gj="allow">공용폴더 허용</button></p>';
  return S.readErr ? `<p class="gj-band bad">${esc(S.readErr)}</p>` : '';
}

export function planHtml(S) {
  const v = weeklyPlanView(S.plan);
  let body;
  if (v.none) body = `<p class="hub-muted">${esc(v.text)}</p>`;
  else {
    const rows = v.bundles.map(b => `<tr><td>${esc(b.label || b.product)}</td><td>${esc(b.helpDay)}</td><td>${esc(b.newDay)}</td><td>${esc(b.steps)}</td></tr>`).join('');
    body = `<p>표기일 <b>${esc(v.label)}</b> <span class="gj-tag${v.mode === '실제' ? ' ok' : ' warn'}">${esc(v.mode)}</span>
 · 헬프재콜 기간 <b>${esc(v.helpRecall)}</b></p>
<table class="gj-t"><thead><tr><th>상품</th><th>헬프콜 날짜</th><th>신규 분배일</th><th>걷는 것</th></tr></thead><tbody>${rows}</tbody></table>`;
  }
  return `<section class="hub-card"><h2>재콜 › 군자 분배 관리</h2>${folderHtml(S)}
<h3>이번 주 계획</h3>${body}
<p class="hub-muted">프로그램이 표기일 전날 저녁에 분배하고, 표기일 오전 9시 30분에 공유 표를 카카오톡 「특가판매(군자센터)전용 요청방」에 올립니다. 포함·제외 코드는 아래에서 고칩니다.</p>
</section>`;
}

const cnt = n => (n == null ? '' : esc(typeof n === 'number' ? n.toLocaleString('en-US') : n));
const tag = s => `<span class="gj-tag${s === '완료' ? ' ok' : s === '오류' || s === '멈춤' ? ' bad' : s === '시험' || s === '건너뜀' ? ' warn' : ''}">${esc(s)}</span>`;

export function resultHtml(S) {
  const days = weeklyDays(S.result, S.archives), D = shownDay(S);
  if (!D) return '<section class="hub-card"><h3>지난 결과</h3><p class="hub-muted">아직 결과가 없습니다.</p></section>';
  const v = weeklyResultView(dayOf(S.result, S.archives, D));
  const pick = `<div class="gj-pick"><label for="gj-day">표기일</label><select id="gj-day" data-gj="day">${days.map(d => `<option value="${esc(d)}"${d === D ? ' selected' : ''}>${esc(weekDayLabel(d))}</option>`).join('')}</select></div>`;
  if (v.none) return `<section class="hub-card"><h3>지난 결과</h3>${pick}<p class="hub-muted">${esc(v.text)}</p></section>`;
  const lines = v.lines.map(l => `<p class="gj-line gj-bad">${esc(l)}</p>`).join('');
  const rows = v.rows.map(r => `<tr><td>${esc(r.bundle)}</td><td>${esc(r.step)}</td><td>${esc(r.from)}</td><td class="n">${cnt(r.count)}</td><td>${r.status ? tag(r.status) : ''}</td><td${r.status === '오류' ? ' class="gj-bad"' : ''}>${esc(r.why)}</td></tr>`).join('');
  const tot = v.totals.length ? `<p>합계 ${v.totals.map(t => `${esc(t.name)} <b>${cnt(t.count)}</b>건`).join(' · ')}</p>` : '';
  const h = v.help ? `<p>헬프재콜 ${esc(v.help.range)}: <b>${cnt(v.help.count)}</b>건 ${tag(v.help.status)}${v.help.why ? ` <span class="gj-bad">${esc(v.help.why)}</span>` : ''}</p>` : '';
  const sh = v.share ? `<p>공유 표 합계 <b>${cnt(v.share.total)}</b>건 · 그림 ${v.share.png ? '있음' : '없음'} · 엑셀 ${v.share.xlsx ? '있음' : '없음'} ${tag(v.share.status)}${v.share.why ? ` <span class="gj-bad">${esc(v.share.why)}</span>` : ''}</p>` : '<p class="hub-muted">공유 표: 아직</p>';
  const ar = v.archive ? `<p>보관용 1-2 ${v.archive.saved ? '저장함' : '아직'} ${tag(v.archive.status)}${v.archive.why ? ` <span class="gj-bad">${esc(v.archive.why)}</span>` : ''}</p>` : '';
  return `<section class="hub-card"><h3>지난 결과</h3>${pick}
<p>${esc(weekDayLabel(D))} <span class="gj-tag${v.mode === '실제' ? ' ok' : ' warn'}">${esc(v.mode)}</span>${v.account ? ` · 계정 ${esc(v.account)}` : ''}</p>
${lines}
${rows ? `<table class="gj-t"><thead><tr><th>묶음</th><th>회수</th><th>분배일부터</th><th class="n">건수</th><th>상태</th><th>이유</th></tr></thead><tbody>${rows}</tbody></table>` : ''}
${tot}${h}${sh}${ar}
<p>카카오톡 올림: <b${v.kakaoFailed ? ' class="gj-bad"' : ''}>${esc(v.kakao)}</b></p>
</section>`;
}

export function pngHtml(S) {
  const D = shownDay(S);
  if (!D) return '';
  const p = S.png && S.png.D === D ? S.png : null;
  const inner = p && p.url ? `<img class="gj-png" src="${esc(p.url)}" alt="${esc(weekDayLabel(D))} 헬프콜 분배 공유 표">` : '<p class="hub-muted">공유 표 그림이 아직 없습니다. 분배가 끝나면 생깁니다.</p>';
  return `<section class="hub-card"><h3>공유 표 그림</h3>${inner}</section>`;
}

// ── 헬프콜·헬프재콜 코드(12-22) ──
const lowSet = l => new Set((l || []).map(x => String(x).toLowerCase()));
const sameSet = (a, b) => { const A = lowSet(a), B = lowSet(b); return A.size === B.size && [...A].every(x => B.has(x)); };
/** 프로그램이 아직 이 코드를 읽지 않았는지(recall_plan.json weekly.codes와 다름). 계획이 없으면 false */
function planBehind(S, rows) {
  const c = S.plan && S.plan.weekly && S.plan.weekly.codes;
  if (!c) return false;
  return rows.some(r => c[r.key] && (!sameSet(c[r.key].in, r.codeIn) || !sameSet(c[r.key].ex, r.codeEx)));
}
const canEditCodes = S => !!S.canEdit && S.folder === 'ok' && (S.setKind === 'file' || S.setKind === 'missing');

const msgsFor = (S, at) => ((S.msgAt || 'codes') === at
  ? { errs: (S.saveErrs || []).map(e => `<p class="gj-band bad">${esc(e)}</p>`).join(''), msg: S.saveMsg ? `<p class="gj-band ok">${esc(S.saveMsg)}</p>` : '' }
  : { errs: '', msg: '' });

/** 헬프재콜 회수 기준(12-28 사용자). ⑦ n회만 고칠 수 있고 나머지는 보여 주기만 한다 */
export function criteriaHtml(S) {
  const settings = S.setKind === 'file' && S.setFile ? S.setFile.settings : null;
  const { weekly } = weeklyFrom(settings);
  const common = (settings && settings.common) || rclDefaults().common;
  const ed = S.hrEdit, hr = weekly.helpRecall || {};
  const cur = hr.times == null ? '' : String(hr.times);
  const rows = hrCriteriaRows(weekly, common).map(r => {
    const v = r.key === 'times' && ed
      ? `<input id="gj-hr-times" class="gj-hr-in" inputmode="numeric" placeholder="빈칸" value="${esc(ed.text != null ? ed.text : cur)}" aria-label="헬프재콜 ⑦ 재콜 n회"> 회 <span class="hub-muted">비우면 횟수 조건 없이 걷습니다</span>`
      : esc(r.value);
    return `<tr><th class="gj-nowrap">${esc(r.name)}</th><td>${v}</td></tr>`;
  }).join('');
  const btn = ed
    ? `<button type="button" class="hub-btn" data-gj="hr-save"${S.sending ? ' disabled' : ''}>저장</button> <button type="button" class="hub-btn hub-btn-soft" data-gj="hr-cancel">취소</button>`
    : canEditCodes(S) ? '<button type="button" class="hub-btn hub-btn-soft" data-gj="hr-edit">⑦ n회 고치기</button>' : '';
  const { errs, msg } = msgsFor(S, 'hr');
  return `<section class="hub-card"><h3>헬프재콜 회수 기준</h3>
<p class="hub-muted">헬프재콜이 CMS 15-2-2에 넣는 조건입니다. 계열·매체그룹 해제는 「재콜 분배 관리」 공통 설정을 따르고, 코드는 아래 표에서 고칩니다.</p>
<table class="gj-t gj-crit"><tbody>${rows}</tbody></table>
${errs}${msg}${btn ? `<p>${btn}</p>` : ''}</section>`;
}

export function codesHtml(S) {
  const { weekly, saved } = weeklyFrom(S.setKind === 'file' && S.setFile ? S.setFile.settings : null);
  const rows = codeRows(weekly), ed = S.edit;
  const src = S.setKind === 'bad' ? `<p class="gj-band bad">재콜 설정 파일을 읽을 수 없어 고칠 수 없습니다: ${esc(S.setWhy)}</p>`
    : saved ? `<p class="hub-muted">허브에서 저장한 값입니다(설정 rev ${esc(S.setFile.rev)}).</p>`
      : '<p class="hub-muted">아직 허브에서 저장하지 않아 프로그램 고정값을 씁니다. 고쳐서 저장하면 그 값을 씁니다.</p>';
  const chips = (l, none) => (l.length ? l.map(c => `<span class="gj-code">${esc(c)}</span>`).join(' ') : `<span class="hub-muted">${none}</span>`);
  const cell = (r, f) => (ed
    ? `<textarea class="gj-codes-in" rows="2" data-gj-code="${r.key}.${f}" aria-label="${esc(r.name)} ${f === 'codeIn' ? '포함' : '제외'} 코드">${esc(ed.text && ed.text[`${r.key}.${f}`] != null ? ed.text[`${r.key}.${f}`] : r[f].join(', '))}</textarea>`
    : chips(r[f], f === 'codeIn' ? '없음(코드 제한 없음)' : '없음'));
  const body = rows.map(r => `<tr><td class="gj-nowrap">${esc(r.name)}</td><td>${cell(r, 'codeIn')}</td><td>${cell(r, 'codeEx')}</td></tr>`).join('');
  const behind = !ed && saved && planBehind(S, rows) ? '<p class="gj-band">저장한 코드를 프로그램이 아직 읽지 않았습니다. 몇 분 안에 위 계획에 반영됩니다.</p>' : '';
  const btn = ed
    ? `<button type="button" class="hub-btn" data-gj="code-save"${S.sending ? ' disabled' : ''}>저장</button> <button type="button" class="hub-btn hub-btn-soft" data-gj="code-cancel">취소</button>`
    : canEditCodes(S) ? '<button type="button" class="hub-btn hub-btn-soft" data-gj="code-edit">고치기</button>' : '';
  const { errs, msg } = msgsFor(S, 'codes');
  const help = ed ? '<p class="hub-muted">코드는 쉼표나 띄어쓰기로 나눠 넣어 주세요. 포함 코드가 비어 있으면 코드 제한 없이 걷습니다. 프로그램 고정값에 코드가 있던 칸은 비워 둘 수 없습니다(비우면 분배가 멈추므로 저장도 막습니다). 저장하면 다음 헬프콜 분배(표기일 전날 밤)부터 씁니다.</p>' : '';
  return `<section class="hub-card"><h3>헬프콜·헬프재콜 코드</h3>${src}${behind}
<table class="gj-t gj-codes"><thead><tr><th>구분</th><th>포함 코드</th><th>제외 코드</th></tr></thead><tbody>${body}</tbody></table>
${help}${errs}${msg}${btn ? `<p>${btn}</p>` : ''}</section>`;
}

const readTexts = S => Object.fromEntries([...S.box.querySelectorAll('[data-gj-code]')].map(t => [t.dataset.gjCode, t.value]));

/** 설정을 저장한다(코드·회수 기준 공용). 저장 바로 앞에 파일을 다시 읽고(planSave가 rev·모양을 봄), 쓴 뒤 다시 읽어 내 저장인지 확인한다.
 *  at = 'codes' | 'hr'(글을 띄울 칸). 저장했으면 true */
async function commitSettings(S, { at, next, baseRev, lines, title, logWhat }) {
  S.msgAt = at;
  const errs = editErrors(next);
  if (errs.length) { S.saveErrs = errs; return false; }
  if (!lines.length) { S.saveErrs = ['바뀐 것이 없습니다']; return false; }
  if (!confirm(`${title}\n${lines.map(l => '- ' + l).join('\n')}\n다음 헬프콜 분배(표기일 전날 밤)부터 씁니다. 진행하시겠습니까?`)) return false;
  if (!S.root || !(await fs.askWrite(S.root.handle))) { S.saveErrs = ['공용폴더 쓰기 허용이 필요합니다. [공용폴더 허용]을 눌러 주세요']; return false; }
  let cur;
  try { cur = await fs.readText(S.root.handle, RCL_SETTINGS_PATH); }
  catch (e) { S.saveErrs = ['설정 파일을 다시 읽지 못했습니다: ' + errText(e) + '. 덮어쓰지 않았습니다']; return false; }
  const acc = auth.current(), by = acc ? acc.id : '';
  const res = planSave(cur, { baseRev, settings: next }, by, Date.now());
  if (!res.ok) { S.saveErrs = [res.error]; return false; }
  try { await fs.writeText(S.root.handle, RCL_SETTINGS_PATH, JSON.stringify(res.body, null, 1)); }
  catch (e) { S.saveErrs = ['설정 파일을 쓰지 못했습니다: ' + errText(e)]; return false; }
  let back = null;
  try { back = await fs.readText(S.root.handle, RCL_SETTINGS_PATH); } catch (e) { back = null; }
  if (!verifySaved(back, res.body)) { S.saveErrs = [SAVE_RACE]; await reload(S); return false; }
  log(MENU, logWhat, `rev ${res.body.rev} · ${lines.slice(0, 3).join(' / ')}${lines.length > 3 ? ` 외 ${lines.length - 3}줄` : ''}`);
  S.setFile = res.body; S.setKind = 'file'; S.setWhy = '';
  S.saveMsg = `저장했습니다(설정 rev ${res.body.rev}). 다음 헬프콜 분배부터 씁니다.`;
  return true;
}
const baseSettings = S => (S.setKind === 'file' && S.setFile ? S.setFile.settings : rclDefaults());

/** 고친 코드를 저장한다 */
async function saveCodes(S) {
  if (S.sending || !S.edit || !canEditCodes(S)) return;
  S.edit.text = { ...S.edit.text, ...readTexts(S) };
  S.sending = true; S.saveErrs = []; S.saveMsg = '';
  try {
    const base = baseSettings(S);
    const edits = {};
    for (const { key } of GJ_ROWS) edits[key] = { codeIn: parseCodes(S.edit.text[`${key}.codeIn`]), codeEx: parseCodes(S.edit.text[`${key}.codeEx`]) };
    const next = withCodes(base, edits);
    const lines = codeChangeLines(weeklyFrom(base).weekly, next.weekly);
    if (await commitSettings(S, { at: 'codes', next, baseRev: S.edit.baseRev, lines, title: '헬프콜·헬프재콜 코드를 저장합니다.', logWhat: '코드 저장' })) S.edit = null;
  } finally {
    S.sending = false;
    draw(S);
  }
}

/** 고친 헬프재콜 ⑦ n회를 저장한다(12-28) */
async function saveHr(S) {
  if (S.sending || !S.hrEdit || !canEditCodes(S)) return;
  const inp = S.box.querySelector('#gj-hr-times');
  if (inp) S.hrEdit.text = inp.value;
  S.sending = true; S.saveErrs = []; S.saveMsg = ''; S.msgAt = 'hr';
  try {
    const p = parseTimes(S.hrEdit.text);
    if (!p.ok) { S.saveErrs = [p.error]; return; }
    const base = baseSettings(S), before = weeklyFrom(base).weekly.helpRecall || {};
    const next = withHrTimes(base, p.value);
    const same = (before.times == null ? null : before.times) === p.value;
    const lines = same ? [] : [`헬프재콜 ⑦ n회: ${timesText(before.times)} → ${timesText(p.value)}`];
    if (await commitSettings(S, { at: 'hr', next, baseRev: S.hrEdit.baseRev, lines, title: '헬프재콜 회수 기준을 저장합니다.', logWhat: '헬프재콜 회수 기준 저장' })) S.hrEdit = null;
  } finally {
    S.sending = false;
    draw(S);
  }
}

function draw(S) {
  const sel = S.box.querySelector('#gj-day');
  if (sel && document.activeElement === sel) return;   // 날짜를 고르는 중이면 다시 그리지 않음
  S.box.innerHTML = `<div class="gj">${planHtml(S)}${criteriaHtml(S)}${codesHtml(S)}${resultHtml(S)}${pngHtml(S)}</div>`;
}

function wire(S) {
  S.box.addEventListener('change', async e => {
    const t = e.target;
    if (!t || t.dataset.gj !== 'day') return;
    S.day = t.value;
    const ym = S.day.slice(0, 4) + S.day.slice(5, 7);
    if (!dayOf(S.result, S.archives, S.day) && S.root && !S.archives[ym]) {
      try { const j = await readJson(S.root.handle, historyFileOf(S.day)); if (j) S.archives[ym] = j; } catch (er) { /* 없음 */ }
    }
    const day = S.day;
    await loadPng(S, day);
    if (S.day === day) draw(S);
  });
  S.box.addEventListener('click', async e => {
    const h = e.target.closest && e.target.closest('[data-gj^="hr-"]');
    if (h) {
      const act = h.dataset.gj;
      if (act === 'hr-edit' && canEditCodes(S)) { S.hrEdit = { baseRev: S.setKind === 'file' && S.setFile && Number.isFinite(S.setFile.rev) ? S.setFile.rev : 0, text: null }; S.saveErrs = []; S.saveMsg = ''; S.msgAt = 'hr'; draw(S); }
      else if (act === 'hr-cancel') { S.hrEdit = null; S.saveErrs = []; draw(S); }
      else if (act === 'hr-save') await saveHr(S);
      return;
    }
    const c = e.target.closest && e.target.closest('[data-gj^="code-"]');
    if (c) {
      const act = c.dataset.gj;
      if (act === 'code-edit' && canEditCodes(S)) { S.edit = { baseRev: S.setKind === 'file' && S.setFile && Number.isFinite(S.setFile.rev) ? S.setFile.rev : 0, text: {} }; S.saveErrs = []; S.saveMsg = ''; S.msgAt = 'codes'; draw(S); }
      else if (act === 'code-cancel') { S.edit = null; S.saveErrs = []; draw(S); }
      else if (act === 'code-save') await saveCodes(S);
      return;
    }
    const b = e.target.closest && e.target.closest('[data-gj="allow"]');
    if (!b) return;
    try {
      const r = await fs.getRoot();
      const ok = r ? await fs.askWrite(r.handle) : !!(await fs.connectRoot());
      if (!ok) S.readErr = '공용폴더를 허용하지 않았습니다';
    } catch (er) { S.readErr = errText(er); }
    await reload(S); draw(S);
  });
}

/** 셸이 메뉴를 열 때 부른다. box = 새 상자, m = 열기 시간 재기 */
export async function render(box, { m } = {}) {
  await ensureCss();
  const S = { box, root: null, folder: 'ok', plan: null, result: null, readErr: '', day: null, archives: {}, png: null, pngSeq: 0, timer: 0,
    setKind: '', setFile: null, setWhy: '', canEdit: can(auth.current(), 'recall-edit'), edit: null, hrEdit: null, msgAt: 'codes', saveErrs: [], saveMsg: '', sending: false };
  box.innerHTML = '<div class="gj"><section class="hub-card"><h2>재콜 › 군자 분배 관리</h2><p class="hub-muted">불러오는 중입니다.</p></section></div>';
  wire(S);
  await reload(S);
  draw(S);
  if (m && m.done) m.done();
  S.timer = setInterval(async () => {
    if (!box.isConnected) { clearInterval(S.timer); if (S.png && S.png.url) URL.revokeObjectURL(S.png.url); return; }
    await reload(S);
    if (!S.edit && !S.hrEdit) draw(S);   // 코드·회수 기준을 고치는 중에는 입력이 지워지지 않게 다시 그리지 않음
  }, REFRESH_MS);
}
