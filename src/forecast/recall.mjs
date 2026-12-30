// 이 파일이 하는 일: 「재콜 분배 관리」 메뉴 화면(설계 docs/superpowers/specs/2026-12-17-recall-unified-design.md 5-3, 12-17 사용자 요청으로 설정을 쉬운 말로).
//   위에서부터 다음 실행 계획 → 분배 결과(날짜 고르기, 「영어 | 제2외국어 | 톡이즈」 세 칸, 사람별 표, [그림 보기]) → 멈춘 것([분배됐음]·[안 됐음(다시 하게 표시)]·다시 하기)
//   → 설정(무엇을 하시겠습니까? 할 일 네 가지 + 지금 설정 카드, src/forecast/recall-settings.mjs) → 변경 기록.
//   글·표·검사는 화면 모델(src/lib/recall-view.mjs·recall-edit.mjs)이 만들고, 여기서는 공용폴더 파일을 읽어 그리고 요청 파일·설정 파일을 쓴다.
//   CMS에는 이 화면이 직접 가지 않는다. 요청 파일을 두면 감시 프로그램(cms-recall)이 받아 처리하고 상태 파일 request에 결과를 적는다.
//   화면을 열면 파일을 읽고 15초마다 다시 읽는다(칸을 고치는 중이면 다시 그리지 않음). 요청 뒤에는 상태 파일을 4초마다 최대 10분 읽는다.
//   설정 저장은 commit 한 함수로만(저장 바로 앞에 다시 읽기 → planSave(rev 확인) → 쓰기 → 다시 읽어 내 저장인지 확인).
//   저장·요청은 누르는 동안 한 번만(S.sending). 설정 바꾸기, 멈춤 해결·다시 하기는 「재콜 설정 바꾸기」(recall-edit) 권한이 있는 계정만. 없으면 읽기만.
// 읽고 쓰는 저장소 키: 없음
// 부르는 감시 프로그램 파일: 공용폴더 RAW\데일리 성과 메일 발송 자료\ recall_plan.json·recall_result.json·cms_recall_status.json(읽기),
//   재콜 분배 이력\recall_YYYYMM.json·YYMMDD.png(읽기, 지난 날짜·그림), cms_recall_request.json(쓰기) — cms_auto/recall.mjs requestTick → handleRequest.
//   00 DB_분배\_자동백업\재콜분배_설정.json(읽기, 저장 때만 다시 읽고 쓰기) — cms_auto/recall_bridge.mjs readSettings가 읽음.
import { fs, auth, log } from '../app/session.mjs';
import { can } from '../lib/accounts.mjs';
import {
  RCL_BRIDGE, RCL_FILES, RCL_SETTINGS_PATH, RERUN_RULE, dayLabel, planView, resultView, stoppedView,
  editErrors, rclDefaults, settingsFileOf, parseCell, withCell, addCodeError, changeLine, changeLogView,
  rclRequest, requestDone, unitLabel, historyTables, dayOf, resultDays, lastDistDay, historyFileOf, historyPngOf,
} from '../lib/recall-view.mjs';
import { addCode, removeCode, setStageCode, describeChanges, planSave, verifySaved, SAVE_RACE, taskPlan } from '../lib/recall-edit.mjs';
import { settingsSectionHtml, taskPreviewHtml, newbieSectionHtml } from './recall-settings.mjs';
import { nbAdd, nbDel, nbSet, nbErrors } from '../lib/recall-newbie.mjs';

const MENU = '재콜 분배 관리';
const POLL_MS = 4000, POLL_MAX = 150, REFRESH_MS = 15000;
const PENDING_SLOW_MS = 30000, PENDING_LONG_MS = POLL_MS * POLL_MAX;

const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const shortDay = D => { const m = /^\d{4}-(\d{2})-(\d{2})$/.exec(String(D || '')); return m ? `${+m[1]}/${+m[2]}` : String(D || ''); };
const kstDay = t => new Date(t + 9 * 3600e3).toISOString().slice(0, 10);   // 한국 날짜 'YYYY-MM-DD'
const errText = e => (e && e.message ? e.message : String(e));

let cssReady = null;
function ensureCss(doc = document) {
  if (cssReady) return cssReady;
  const href = new URL('./recall.css', import.meta.url).href;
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

// ── 공용폴더 읽기 ──
async function readJson(root, rel) {
  const t = await fs.readText(root, rel);
  if (!t) return null;
  try { return JSON.parse(t); } catch (e) { return null; }   // 감시 프로그램이 쓰는 중이면 다음 차례에
}
const bridge = name => RCL_BRIDGE + name;

/** 파일을 모두 읽어 S.files에. 설정 파일은 S.setKind('unknown'|'file'|'missing'|'bad')·S.setWhy도 정한다 */
async function reload(S) {
  let r = null;
  try { r = await fs.getRoot(); } catch (e) { r = null; }
  S.root = r;
  if (!r) { S.folder = 'none'; if (S.setKind !== 'file') S.setKind = 'unknown'; return; }
  if (r.permission !== 'granted') { S.folder = 'perm'; if (S.setKind !== 'file') S.setKind = 'unknown'; return; }
  S.folder = 'ok';
  try {
    const [plan, status, result, setText, newbie] = await Promise.all([
      readJson(r.handle, bridge(RCL_FILES.plan)), readJson(r.handle, bridge(RCL_FILES.status)), readJson(r.handle, bridge(RCL_FILES.result)),
      fs.readText(r.handle, RCL_SETTINGS_PATH).then(t => ({ t }), e => ({ e })),
      readJson(r.handle, bridge(RCL_FILES.newbie)).catch(() => null),
    ]);
    // 반쯤 쓰인 파일(null)이면 앞에 읽은 것을 그대로 둔다
    S.files = { ...S.files, plan: plan || S.files.plan || null, status: status || S.files.status || null, result: result || S.files.result || null, newbie: newbie || S.files.newbie || null };
    const sf = setText.e ? { kind: 'bad', why: '설정 파일을 읽지 못했습니다: ' + errText(setText.e) } : settingsFileOf(setText.t);
    if (sf.kind === 'file') { S.files.settings = sf.file; S.setKind = 'file'; S.setWhy = ''; }
    else if (sf.kind === 'missing') { S.files.settings = null; S.setKind = 'missing'; S.setWhy = ''; }
    else if (S.setKind !== 'file') { S.setKind = 'bad'; S.setWhy = sf.why; }   // 좋은 파일을 읽은 적이 있으면 쓰는 중으로 보고 앞의 것을 둔다
    S.readErr = '';
  } catch (e) {
    S.readErr = '공용폴더 파일을 읽지 못했습니다: ' + errText(e);
  }
  checkPending(S);
}

/** 보낸 요청의 결과가 상태 파일에 왔으면 S.lastReq로 옮긴다 */
function checkPending(S) {
  if (!S.pending) return false;
  const d = requestDone(S.files.status, S.pending);
  if (!d) return false;
  S.lastReq = { ...d, action: S.pending.action, how: S.pending.how, product: S.pending.product, D: S.pending.D };
  S.pending = null;
  return true;
}

// ── 그리기 ──
/** 화면에 보일 설정: 고치는 중이면 그것, 아니면 파일, 파일이 없으면 기본값. 파일이 깨졌거나 아직 못 읽었으면 null */
function shownSettings(S) {
  if (S.draft) return S.draft.settings;
  if (S.setKind === 'file' && S.files.settings) return S.files.settings.settings;
  if (S.setKind === 'missing') return rclDefaults();
  return null;
}
/** 바뀐 것을 가릴 바탕: 파일 설정(없으면 기본값) */
function baseSettings(S) { return S.setKind === 'file' && S.files.settings ? S.files.settings.settings : rclDefaults(); }
const fileRev = S => (S.setKind === 'file' && S.files.settings && Number.isFinite(S.files.settings.rev) ? S.files.settings.rev : 0);
const canEditNow = S => !!S.canEdit && (S.setKind === 'file' || S.setKind === 'missing') && S.folder === 'ok';
/** 상품 id → '제2외국어'(설정 이름에서 「뇌새김」을 뺌) */
function prodLabel(S, id) {
  const s = shownSettings(S), p = s && s.products && s.products[id];
  return String((p && p.label) || ({ english: '영어', seongnam: '영어 성남', second: '제2외국어', talkis: '톡이즈' })[id] || id || '').replace(/^뇌새김\s*/, '');
}

function folderHtml(S) {
  if (S.folder === 'none') return '<p class="rcl-band bad">공용폴더가 연결돼 있지 않습니다. [공용폴더 연결]을 누르고 Y: 드라이브의 700_영업관리실 폴더를 골라 주세요. <button type="button" class="hub-btn hub-btn-soft" data-rcl="allow">공용폴더 연결</button></p>';
  if (S.folder === 'perm') return '<p class="rcl-band">공용폴더를 읽으려면 허용이 필요합니다. <button type="button" class="hub-btn hub-btn-soft" data-rcl="allow">공용폴더 허용</button></p>';
  return S.readErr ? `<p class="rcl-band bad">${esc(S.readErr)}</p>` : '';
}

function planHtml(S, now) {
  const set = shownSettings(S) || undefined;
  const v = planView(S.files.plan, S.files.status, now, set);
  const rows = v.rows.map(r => `<tr><td>${esc(r.product)}</td><td>${esc(r.text)}</td><td><span class="rcl-tag${r.mode === '시험' ? ' warn' : ' ok'}">${esc(r.mode)}</span></td></tr>`).join('');
  return `<section class="hub-card rcl-head"><h2>재콜 분배 관리</h2>
${folderHtml(S)}
<h3>${esc(v.title)}</h3>
${rows ? `<table class="rcl-t"><thead><tr><th>상품</th><th>분배(원래 분배일·재콜 분배 횟수)</th><th>방식</th></tr></thead><tbody>${rows}</tbody></table>` : ''}
${v.note ? `<p class="${/실행하지 않습니다/.test(v.note) ? 'rcl-warn-t' : 'hub-muted'}">${esc(v.note)}</p>` : ''}
<p class="hub-muted">시험은 조회만 하고 분배하지 않습니다. 톡이즈 재콜이 끝난 뒤 영어, 제2외국어 순서로 돕니다.</p>
</section>`;
}

// 분배 결과 한 칸(영어 | 제2외국어 | 톡이즈) → { top: 이름·단계 표, ppl: 상담원별 표 }
//  위·아래를 따로 돌려 세 칸의 상담원별 표가 같은 줄에서 시작하게 한다(제2외국어만 회수콜 줄이 하나 더 있어 밀렸음, 12-17 사용자)
function resultColHtml(t, people) {
  const n = v => (v == null ? '' : esc(typeof v === 'number' ? v.toLocaleString('en-US') : v));
  const head = `<h4>${esc(t.label)}${t.status ? ` <span class="rcl-tag${t.status === '멈춤' ? ' bad' : t.status === '시험' ? ' warn' : ''}">${esc(t.status)}</span>` : ''}</h4>`;
  if (!t.rows.length) return { top: `${head}<p class="hub-muted">기록 없음</p>`, ppl: '' };
  const why = t.why ? `<p class="rcl-warn-t">${esc(t.why)}</p>` : t.dryWhy ? `<p class="hub-muted">${esc(t.dryWhy)}</p>` : '';
  // 칸 너비 고정(내용 길이와 상관없이 같은 너비), 상담원 이름만 왼쪽·나머지 가운데(12-21 사용자)
  const ut = '<table class="rcl-t rcl-res"><colgroup><col style="width:13%"><col style="width:24%"><col style="width:14%"><col style="width:14%"><col style="width:15%"><col style="width:20%"></colgroup><thead><tr><th>단계</th><th>회수 대상 DB<br>분배일</th><th class="n">회수<br>DB수</th><th class="n">받는 사람</th><th>신입<br>DB수</th><th>상태</th></tr></thead><tbody>'
    + t.rows.map(r => `<tr><td>${esc(r.stage)}</td><td>${esc(r.from)}</td><td class="n">${n(r.count)}</td><td class="n">${n(r.people)}</td><td>${esc(r.newbie)}</td><td>${esc(r.status)}</td></tr>`).join('') + '</tbody></table>';
  const pt = people && t.people.length
    ? `<table class="rcl-t rcl-ppl rcl-res"><colgroup><col style="width:${t.hasAtt ? 32 : 40}%">${t.hasAtt ? '<col style="width:18%">' : ''}</colgroup><thead><tr><th class="nm">상담원</th>${t.hasAtt ? '<th>근태</th>' : ''}<th class="n">합계</th>${t.stages.map(s => `<th class="n">${esc(s)}</th>`).join('')}</tr></thead><tbody>`   // 근태 = 상담원 옆, 합계 = 단계 칸 앞(12-17 사용자)
      + t.people.map(p => `<tr${p.counts.some(c => c > 0) ? '' : ' class="rcl-off"'}><td class="nm">${esc(p.name)}</td>${t.hasAtt ? `<td>${esc(p.att || '-')}</td>` : ''}<td class="n"><b>${(p.counts.reduce((a, c) => a + (Number(c) || 0), 0) || '').toLocaleString('en-US')}</b></td>${p.counts.map(c => `<td class="n">${c ? esc(typeof c === 'number' ? c.toLocaleString('en-US') : c) : ''}</td>`).join('')}</tr>`).join('') + '</tbody></table>'
    : '';
  return { top: `${head}${why}${ut}`, ppl: pt };
}

function resultHtml(S) {
  const set = shownSettings(S) || undefined;
  const days = resultDays(S.files.result);
  const D = S.day || lastDistDay(S.files.result);   // 기본 = 마지막으로 분배한 날(12-18 사용자)
  if (!D) return '<section class="hub-card"><h3>분배 결과</h3><p class="hub-muted">결과 파일이 아직 없습니다. 감시 프로그램이 분배를 돌리면 여기에 나옵니다.</p></section>';
  const opts = days.map(d => `<option value="${esc(d)}"${d === D ? ' selected' : ''}>${esc(dayLabel(d))}</option>`).join('')
    + (days.includes(D) ? '' : `<option value="${esc(D)}" selected>${esc(dayLabel(D))} (보관)</option>`);
  const pick = `<div class="rcl-daypick"><label class="rcl-lab">날짜 <select class="rcl-sel" data-rcl-day>${opts}</select></label>`
    + `<label class="rcl-lab">더 지난 날짜 <input type="date" class="rcl-in rcl-in-d" data-rcl-oldday></label></div>`;
  const day = dayOf(S.files.result, S.archives, D);
  let body;
  if (!day) body = S.archLoading ? '<p class="hub-muted">보관 파일을 읽는 중입니다.</p>' : `<p class="hub-muted">${esc(dayLabel(D))} 결과가 없습니다.${S.archErr ? ' ' + esc(S.archErr) : ''}</p>`;
  else {
    const v = resultView({ days: { [D]: day } }, D, set);
    const tables = historyTables(day, set);
    const hasPeople = tables.some(t => t.people.length);
    const png = S.png && S.png.D === D
      ? (S.png.url ? `<p><img class="rcl-png" src="${esc(S.png.url)}" alt="${esc(dayLabel(D))} 재콜 분배 이력 그림"></p>` : `<p class="hub-muted">${esc(S.png.err || '그림을 읽는 중입니다.')}</p>`)
      : '';
    // 버튼은 표 위(사람별 표가 길어져도 그 자리에서 닫게, 12-18 사용자), 그림은 버튼 바로 아래
    const btns = '<div class="rcl-btns">'
      + (hasPeople ? `<button type="button" class="hub-btn hub-btn-soft" data-rcl="detail">${S.detail ? '사람별 닫기' : '사람별 보기'}</button>` : '')
      + `<button type="button" class="hub-btn hub-btn-soft" data-rcl="png" data-d="${esc(D)}">${S.png && S.png.D === D ? '그림 닫기' : '그림 보기'}</button></div>`;
    body = v.lines.map(l => `<p>${esc(l)}</p>`).join('') + btns + png
      + (cols => `<div class="rcl-cols${cols.length > 3 ? ' rcl-n4' : ''}">${cols.map((c, i) => `<div class="rcl-col rcl-o${i * 2}">${c.top}</div>`).join('')}`
        + (cols.some(c => c.ppl) ? cols.map((c, i) => `<div class="rcl-col rcl-o${i * 2 + 1}">${c.ppl}</div>`).join('') : '') + '</div>')(tables.map(t => resultColHtml(t, S.detail)));
  }
  return `<section class="hub-card"><h3>분배 결과<small>${esc(dayLabel(D))} · 상담원 이름과 건수만 보입니다</small></h3>${pick}${body}</section>`;
}

const REQ_WORD = { done: '[분배됐음]', retry: '[안 됐음(다시 하게 표시)]' };
function stoppedHtml(S, now) {
  const set = shownSettings(S) || undefined;
  const st = S.files.status;
  const sv = stoppedView(st, set);
  const edit = !!S.canEdit && S.folder === 'ok';
  const body = sv.text ? `<div class="rcl-stop">${sv.text.split('\n').map(l => `<p>${esc(l)}</p>`).join('')}</div>` : '<p>없음</p>';
  const dis = S.sending ? ' disabled' : '';
  let btns = '';
  if (S.pending) {
    const slow = now - S.pending.sentAt > PENDING_SLOW_MS, long = now - S.pending.sentAt > PENDING_LONG_MS;
    const what = S.pending.action === 'rerun' ? `${prodLabel(S, S.pending.product)} 다시 하기` : `${REQ_WORD[S.pending.how] || ''} 표시`;
    btns = `<div class="rcl-status run"><p class="rcl-st-title">${esc(what)} 요청을 보냈습니다. 감시 프로그램이 받기를 기다립니다</p>`
      + (S.pending.action === 'rerun' ? '<p class="hub-muted">다시 하기는 분배가 끝난 뒤에 결과가 옵니다. 몇 분 걸릴 수 있습니다.</p>' : '')
      + (long ? '<p class="rcl-warn-t">10분이 지나도 결과가 없습니다. 감시 프로그램(cms-recall)이 도는 PC를 확인해 주세요. 화면은 15초마다 계속 확인합니다.</p>'
        : slow ? '<p class="rcl-warn-t">30초가 넘었습니다. 감시 프로그램이 다른 실행을 하는 중이거나 꺼져 있을 수 있습니다.</p>' : '')
      + '</div>';
  } else if (edit && (sv.canResolve || sv.canRerun)) {
    const n = st && st.needsResolve;
    if (sv.canResolve) {
      btns = '<p class="rcl-ask">CMS 15-2-2에서 확인 후</p><div class="rcl-btns">'
        + `<button type="button" class="hub-btn" data-rcl="resolve-done" data-d="${esc(n.D)}" data-key="${esc(n.key)}"${dis}>분배됐음</button>`
        + `<button type="button" class="hub-btn hub-btn-soft" data-rcl="resolve-retry" data-d="${esc(n.D)}" data-key="${esc(n.key)}"${dis}>안 됐음(다시 하게 표시)</button></div>`
        + '<p class="hub-muted">[분배됐음]은 그 분배를 끝난 것으로 표시하고, [안 됐음(다시 하게 표시)]은 아직 안 된 것으로 표시해 다시 할 수 있게 합니다.</p>';
    } else {
      btns = '<p class="rcl-ask">CMS 15-2-2에서 확인 후</p><div class="rcl-btns">'
        + (st.stopped || []).map(x => `<button type="button" class="hub-btn hub-btn-soft" data-rcl="rerun" data-product="${esc(x.product)}" data-d="${esc(st.D)}"${dis}>${esc(String(x.label || x.product).replace(/^뇌새김\s*/, ''))} 다시 하기</button>`).join('')
        + `</div><p class="hub-muted">${esc(RERUN_RULE)} 그 밖의 시각에 누르면 감시 프로그램이 받지 않고 이유를 적습니다.</p>`;
    }
  } else if (!S.canEdit && (sv.canResolve || sv.canRerun)) {
    btns = '<p class="hub-muted">해결·다시 하기는 「재콜 설정 바꾸기」 권한이 있는 계정만 누를 수 있습니다.</p>';
  }
  let last = '';
  if (S.lastReq) {
    const L = S.lastReq;
    const what = L.action === 'rerun' ? `${prodLabel(S, L.product)} 다시 하기` : `${REQ_WORD[L.how] || ''} 표시`;
    last = L.ok
      ? `<p class="rcl-band ok">${esc(what)} 요청을 처리했습니다${L.why ? `: ${esc(L.why)}` : ''}.${L.action === 'resolve' ? ' 남은 분배는 분배 시간 안이면(매일 분배는 분배일 18:00 전, 헬프콜은 표기일 07:00 전) 감시 프로그램이 다시 돕니다.' : ''}</p>`
      : `<p class="rcl-band bad">감시 프로그램이 ${esc(what)} 요청을 받지 않았습니다: ${esc(L.why || '이유 없음')}</p>`;
  }
  const running = st && st.state === 'running' ? `<p class="rcl-tag">지금 실행 중${st.product ? `(${esc(prodLabel(S, st.product))})` : ''}</p>` : '';
  return `<section class="hub-card"><h3>멈춘 것${st && st.D ? `<small>${esc(dayLabel(st.D))} 분 기준</small>` : ''}</h3>${running}${body}${last}${btns}</section>`;
}

/** 설정 부분의 바탕 값(recall-settings.mjs에 넘김) */
function settingsEnv(S, now) {
  return {
    base: baseSettings(S), shown: shownSettings(S), rev: fileRev(S), file: S.setKind === 'file' ? S.files.settings : null,
    editable: canEditNow(S), plan: S.files.plan, now,
  };
}

function settingsHtml(S, now) {
  if (S.setKind === 'unknown') return '<section class="hub-card"><h3>설정</h3><p class="hub-muted">공용폴더를 연결하면 설정을 읽습니다.</p></section>';
  if (S.setKind === 'bad') {
    return `<section class="hub-card"><h3>설정</h3><p class="rcl-band bad">${esc(S.setWhy)}. 이 상태에서는 저장하지 않습니다(감시 프로그램도 이 파일로는 분배하지 않습니다). 공용폴더 00 DB_분배\\_자동백업\\재콜분배_설정.json을 확인해 주세요.</p></section>`;
  }
  if (!shownSettings(S)) return '';
  const moved = S.draft && S.setKind === 'file' && S.draft.baseRev !== fileRev(S)
    ? `<p class="rcl-band bad">고치기 시작한 뒤 다른 사람이 설정을 저장했습니다(rev ${esc(S.draft.baseRev)} → ${esc(fileRev(S))}). [취소]를 누르고 다시 고쳐 주세요.</p>` : '';
  const env = settingsEnv(S, now);
  return moved + settingsSectionHtml(S, env) + newbieSectionHtml(S, { ...env, nbState: S.files.newbie, today: kstDay(now) });
}

function logHtml(S) {
  const set = shownSettings(S) || undefined;
  const list = changeLogView(S.setKind === 'file' ? S.files.settings : null, set, 20);
  const rows = list.map(e => `<tr><td class="rcl-nowrap">${esc(e.at)}</td><td>${esc(e.by)}</td><td class="n">${esc(e.rev ?? '')}</td><td>${e.lines.map(esc).join('<br>')}</td></tr>`).join('');
  return `<section class="hub-card"><h3>변경 기록<small>최근 20개</small></h3>
${rows ? `<table class="rcl-t"><thead><tr><th>시각</th><th>계정</th><th class="n">rev</th><th>바뀐 칸(전 → 후)</th></tr></thead><tbody>${rows}</tbody></table>` : '<p class="hub-muted">기록이 없습니다.</p>'}
</section>`;
}

/** 화면 전체 HTML(순수 — DOM 없이 그림). draw와 시험이 같이 쓴다. S.canEdit = 「재콜 설정 바꾸기」 권한 */
export function pageHtml(S, { now = Date.now() } = {}) {
  return `<div class="rcl">${planHtml(S, now)}${resultHtml(S)}${stoppedHtml(S, now)}${settingsHtml(S, now)}${logHtml(S)}</div>`;
}

function draw(S) {
  if (!S.box.isConnected && S.drawn) return;
  S.canEdit = can(auth.current(), 'recall-edit');
  S.box.innerHTML = pageHtml(S);
  S.drawn = true;
}

/** 다시 그린 뒤에도 커서가 있던 칸에 그대로 둔다. 칸을 고치다 바로 버튼을 눌렀으면(포커스가 버튼) 그리지 않는다 — 그리면 버튼이 바뀌어 누름이 사라지고, 버튼 처리가 다시 그린다 */
function drawKeepFocus(S) {
  const a = document.activeElement;
  if (a && a.tagName === 'BUTTON' && S.box.contains(a)) return;
  let sel = null;
  if (a && S.box.contains(a) && a.dataset) {
    if (a.dataset.rclCell) sel = `[data-rcl-cell="${CSS.escape(a.dataset.rclCell)}"]`;
    else if (a.dataset.rclStagecode) sel = `[data-rcl-stagecode="${CSS.escape(a.dataset.rclStagecode)}"][data-code="${CSS.escape(a.dataset.code)}"]`;
    else if (a.dataset.rclChipin) sel = `[data-rcl-chipin="${CSS.escape(a.dataset.rclChipin)}"]`;
  }
  draw(S);
  const n = sel && S.box.querySelector(sel);
  if (n) n.focus();
}

const editing = S => { const a = document.activeElement; return !!a && S.box.contains(a) && (a.tagName === 'INPUT' || a.tagName === 'SELECT'); };

/** 카드 고치기 시작: 그때 파일 rev를 baseRev로 잡는다 */
function draftOf(S) {
  if (!S.draft) S.draft = { baseRev: fileRev(S), settings: JSON.parse(JSON.stringify(shownSettings(S))) };
  return S.draft;
}

/** 할 일 패널의 미리 보기와 [저장]만 다시 그린다(입력 칸은 그대로 — 한글 입력이 끊기지 않게) */
function refreshPreview(S) {
  const box = S.box.querySelector('[data-rcl-preview]');
  if (box) box.innerHTML = taskPreviewHtml(S, settingsEnv(S, Date.now()));
}

// ── 확인 창 글 ──
/** kind: resolve-done | resolve-retry | rerun. o = {D, key, product, settings} */
export function confirmText(kind, o) {
  const day = shortDay(o.D);
  if (kind === 'resolve-done') {
    return `CMS 15-2-2에서 ${day} ${unitLabel(o.key, o.settings)} 분배가 실제로 된 것을 확인하셨습니까?\n`
      + '[분배됐음]으로 표시하면 그 분배는 끝난 것으로 보고 다시 하지 않습니다.\n진행하시겠습니까?';
  }
  if (kind === 'resolve-retry') {
    return `CMS 15-2-2에서 ${day} ${unitLabel(o.key, o.settings)} 분배가 되지 않은 것을 확인하셨습니까?\n`
      + '[안 됐음(다시 하게 표시)]으로 표시하면 그 분배를 아직 안 한 것으로 보고 다시 할 수 있게 합니다. 이미 분배됐는데 다시 하면 같은 DB가 두 번 나갈 수 있습니다.\n진행하시겠습니까?';
  }
  if (kind === 'rerun') {
    const prod = o.settings && o.settings.products && o.settings.products[o.product];
    const name = String((prod && prod.label) || o.product).replace(/^뇌새김\s*/, '');
    const mode = prod && prod.dry !== false ? '이 상품은 시험이라 조회만 하고 분배하지 않습니다.' : '시험이 아니면 실제로 DB가 나갑니다.';
    return `${name} ${dayLabel(o.D)} 분을 다시 돌립니다. ${mode}\n이미 분배된 단계는 건너뜁니다.\n${RERUN_RULE}\n진행하시겠습니까?`;
  }
  return '';
}

// ── 요청 ──
/** 확인 창을 띄우고 요청 파일을 쓴다. 누르는 동안 한 번만(S.sending은 확인 창 앞에서 켜고 끝에서 끈다) */
async function sendRequest(S, ask, body, what) {
  if (S.sending) return;
  S.sending = true;
  try {
    if (!confirm(ask)) return;
    if (!S.root) { await reload(S); if (!S.root) { S.readErr = '공용폴더가 연결돼 있지 않습니다'; return; } }
    // 쓰기 허용은 누름 바로 안에서 다른 기다림보다 먼저
    const okWrite = await fs.askWrite(S.root.handle);
    if (!okWrite) { S.readErr = '공용폴더 쓰기 허용이 필요합니다. [공용폴더 허용]을 눌러 주세요'; return; }
    let st = null, waiting = null;
    try {
      waiting = await fs.readText(S.root.handle, bridge(RCL_FILES.req));
      st = await readJson(S.root.handle, bridge(RCL_FILES.status));
    } catch (e) { S.readErr = '공용폴더 파일을 읽지 못했습니다: ' + errText(e); return; }
    if (waiting) { S.readErr = '앞서 보낸 요청을 감시 프로그램이 아직 받지 않았습니다. 잠시 뒤 다시 눌러 주세요'; return; }
    if (st) S.files.status = st;
    const prevAt = st && st.request ? st.request.at : null;
    const acc = auth.current();
    const req = rclRequest(body.action, { ...body, by: acc ? acc.id : '', at: Date.now() });
    try { await fs.writeText(S.root.handle, bridge(RCL_FILES.req), JSON.stringify(req)); }
    catch (e) { S.readErr = '요청 파일을 쓰지 못했습니다: ' + errText(e); return; }
    log(MENU, what, `${req.D}${req.product ? ' ' + req.product : ''}${req.how ? ' ' + req.how : ''}`);
    S.pending = { ...req, prevAt, sentAt: Date.now() };
    S.lastReq = null; S.readErr = '';
    poll(S);
  } finally {
    S.sending = false;
    draw(S);
  }
}

function poll(S) {
  clearInterval(S.poll);
  let n = 0;
  S.poll = setInterval(async () => {
    if (!S.box.isConnected || !S.pending || ++n > POLL_MAX) { clearInterval(S.poll); if (!editing(S)) draw(S); return; }
    let st = null;
    try { st = S.root ? await readJson(S.root.handle, bridge(RCL_FILES.status)) : null; } catch (e) { st = null; }
    if (st) S.files.status = st;
    if (checkPending(S)) { clearInterval(S.poll); await reload(S); }   // 결과·계획을 새로 읽음
    if (!editing(S)) draw(S);
  }, POLL_MS);
}

// ── 설정 저장(모든 저장은 여기 한 곳) ──
/** next 설정을 저장한다. baseRev = 고치기 시작할 때 파일 rev. 저장 바로 앞에 파일을 다시 읽고(planSave가 rev·모양을 봄), 쓴 뒤 다시 읽어 내 저장인지 확인한다 */
async function commit(S, next, baseRev) {
  if (S.sending || !canEditNow(S)) return false;
  S.sending = true; S.saveErrs = []; S.saveMsg = ''; S.cardErr = '';
  try {
    const errs = editErrors(next);
    if (errs.length) { S.saveErrs = errs; return false; }
    const lines = describeChanges(baseSettings(S), next, { plan: S.files.plan, now: Date.now() });
    if (!lines.length && S.setKind === 'file') { S.saveErrs = ['바뀐 것이 없습니다']; return false; }
    const text = (S.setKind === 'missing' ? '설정 파일을 새로 만듭니다' + (lines.length ? '.\n' : '(기본값 그대로).\n') : '설정을 저장합니다.\n')
      + (lines.length ? lines.slice(0, 20).map(l => '- ' + l).join('\n') + (lines.length > 20 ? `\n외 ${lines.length - 20}개` : '') + '\n' : '')
      + '진행하시겠습니까?';
    if (!confirm(text)) return false;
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
    const logLines = res.body.log[0].changes.map(c => changeLine(c, res.body.settings));
    log(MENU, '설정 저장', `rev ${res.body.rev} · ${logLines.slice(0, 3).join(' / ')}${logLines.length > 3 ? ` 외 ${logLines.length - 3}칸` : ''}`);
    S.files.settings = res.body; S.setKind = 'file'; S.setWhy = '';
    S.draft = null; S.task = null; S.editCard = null; S.chipIn = {}; S.nbIn = {}; S.nbEdit = {}; S.nbErr = '';
    S.saveMsg = `설정을 저장했습니다(rev ${res.body.rev}). 다음 실행부터 씁니다.`;
    return true;
  } finally {
    S.sending = false;
    draw(S);
  }
}

// ── 누름 ──
async function onClick(S, b) {
  const act = b.dataset.rcl;
  if (act === 'allow') {
    try {
      const r = await fs.getRoot();
      const ok = r ? await fs.askWrite(r.handle) : !!(await fs.connectRoot());
      if (!ok) S.readErr = '공용폴더를 허용하지 않았습니다';
    } catch (e) { S.readErr = errText(e); }
    await reload(S); draw(S); return;
  }
  if (act === 'detail') { S.detail = !S.detail; draw(S); return; }
  if (act === 'expand') { const k = b.dataset.key; if (S.expand.has(k)) S.expand.delete(k); else S.expand.add(k); draw(S); return; }
  if (act === 'png') {   // 열려 있으면 닫기(12-18 사용자)
    if (S.png && S.png.D === b.dataset.d) { if (S.png.url) URL.revokeObjectURL(S.png.url); S.png = null; draw(S); return; }
    return showPng(S, b.dataset.d);
  }
  if (!S.canEdit || S.folder !== 'ok') return;
  const saved = S.setKind === 'file' && S.files.settings ? S.files.settings.settings : undefined;   // 확인 창은 고치는 중인 값이 아니라 저장된 설정으로
  if (act === 'resolve-done' || act === 'resolve-retry') {
    if (S.pending) return;
    const how = act === 'resolve-done' ? 'done' : 'retry';
    return sendRequest(S, confirmText(act, { D: b.dataset.d, key: b.dataset.key, settings: saved || shownSettings(S) || undefined }),
      { action: 'resolve', D: b.dataset.d, how }, how === 'done' ? '멈춤 해결(분배됐음)' : '멈춤 해결(안 됐음)');
  }
  if (act === 'rerun') {
    if (S.pending) return;
    return sendRequest(S, confirmText('rerun', { D: b.dataset.d, product: b.dataset.product, settings: saved }),
      { action: 'rerun', D: b.dataset.d, product: b.dataset.product }, '다시 하기');
  }
  if (!canEditNow(S)) return;
  if (act === 'task') {
    const kind = b.dataset.task;
    S.task = S.task && S.task.kind === kind ? null : { kind, baseRev: fileRev(S) };
    S.draft = null; S.editCard = null; S.saveErrs = []; S.saveMsg = '';
    draw(S);
    const first = S.box.querySelector('[data-rcl-task]');
    if (first) first.focus();
    return;
  }
  if (act === 'task-opt' && S.task) {
    const f = b.dataset.field, v = b.dataset.value;
    S.task[f] = f === 'stage' ? +v : v;
    if (S.task.kind === 'date' && f === 'product') { delete S.task.stage; S.task.back = ''; S.task.times = ''; }
    if (S.task.kind === 'date' && f === 'stage') {
      const st = baseSettings(S).products[S.task.product].stages[+v];
      S.task.back = st ? String(st.back) : '';
      S.task.times = st ? String(st.times) : '';
    }
    draw(S); return;
  }
  if (act === 'task-cancel') { S.task = null; S.saveErrs = []; draw(S); return; }
  if (act === 'task-save' && S.task) {
    const p = taskPlan(baseSettings(S), S.task, { plan: S.files.plan, now: Date.now() });
    if (!p.ready) return;
    return commit(S, p.settings, S.task.baseRev);
  }
  if (act === 'create-file') return commit(S, rclDefaults(), 0);
  // 신입 재콜 예약(12-23): 누르면 바로 저장(commit이 확인 창·rev 확인)
  if ((act === 'nb-add' || act === 'nb-upd' || act === 'nb-del') && !S.draft) {
    const base = baseSettings(S), key = b.dataset.key;
    let next;
    if (act === 'nb-add') next = nbAdd(base, { prod: 'english', ...(S.nbIn || {}) });
    else if (act === 'nb-upd') next = nbSet(base, key, (S.nbEdit || {})[key] || {});
    else next = nbDel(base, key);
    const errs = nbErrors(next.newbies);
    if (errs.length) { S.nbErr = errs[0]; draw(S); return; }
    S.nbErr = '';
    return commit(S, next, fileRev(S));
  }
  if (act === 'card-edit') { S.task = null; S.editCard = b.dataset.card; S.draft = null; draftOf(S); S.saveMsg = ''; S.saveErrs = []; draw(S); return; }
  if (act === 'card-cancel') { S.draft = null; S.editCard = null; S.cardErr = ''; S.chipIn = {}; S.saveErrs = []; draw(S); return; }
  if (act === 'card-save' && S.draft) return commit(S, S.draft.settings, S.draft.baseRev);
  if (act === 'chip-del' && S.draft) {
    S.draft.settings = removeCode(S.draft.settings, b.dataset.p, b.dataset.code);
    S.cardErr = ''; draw(S); return;
  }
  if (act === 'chip-add' && S.draft) {
    const key = b.dataset.p + '.' + b.dataset.list;
    let code = String((S.chipIn || {})[key] || '').trim();
    const err = addCodeError(S.draft.settings, code);
    if (err && !err.startsWith('이미 있는 코드')) { S.cardErr = err; draw(S); return; }
    // 다른 상품에 이미 있는 코드면 그 이름 그대로(대소문자 맞춤)
    const have = Object.keys(S.draft.settings.codes || {}).find(k => k.toLowerCase() === code.toLowerCase());
    if (have) code = have;
    S.draft.settings = addCode(S.draft.settings, b.dataset.p, code, b.dataset.list);
    S.chipIn[key] = ''; S.cardErr = '';
    draw(S);
    const n = S.box.querySelector(`[data-rcl-chipin="${CSS.escape(key)}"]`);
    if (n) n.focus();
  }
}

/** 그날 이력 표 그림(감시 프로그램이 만든 PNG)을 읽어 보여 준다 */
async function showPng(S, D) {
  if (S.png && S.png.url) URL.revokeObjectURL(S.png.url);
  S.png = { D, url: '', err: '' };
  draw(S);
  try {
    const buf = S.root ? await fs.readBytes(S.root.handle, historyPngOf(D)) : null;
    if (!buf) S.png.err = `${dayLabel(D)} 그림이 아직 없습니다. 감시 프로그램이 분배를 돌린 뒤에 생깁니다.`;
    else S.png.url = URL.createObjectURL(new Blob([buf], { type: 'image/png' }));
  } catch (e) { S.png.err = '그림을 읽지 못했습니다: ' + errText(e); }
  draw(S);
}

/** 결과 파일에 없는 지난 날짜는 달별 보관 파일에서 읽는다 */
async function loadDay(S, D) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(String(D || ''))) return;
  S.day = D; S.archErr = ''; S.png = null;
  const ym = D.slice(0, 4) + D.slice(5, 7);
  if (!dayOf(S.files.result, S.archives, D) && S.root && !S.archives[ym]) {
    S.archLoading = true; draw(S);
    try {
      const j = await readJson(S.root.handle, historyFileOf(D));
      if (j) S.archives[ym] = j; else S.archErr = '그 달 보관 파일이 없습니다.';
    } catch (e) { S.archErr = '보관 파일을 읽지 못했습니다: ' + errText(e); }
    S.archLoading = false;
  }
  draw(S);
}

function wire(S) {
  S.box.addEventListener('click', e => {
    const b = e.target.closest && e.target.closest('[data-rcl]');
    if (!b || b.disabled || !S.box.contains(b)) return;
    onClick(S, b).catch(err => { console.error(err); S.readErr = errText(err); draw(S); });
  });
  S.box.addEventListener('input', e => {
    const t = e.target;
    if (!t.matches) return;
    if (t.matches('[data-rcl-task]') && S.task) { S.task[t.dataset.rclTask] = t.value; refreshPreview(S); }
    else if (t.matches('[data-rcl-chipin]')) { S.chipIn[t.dataset.rclChipin] = t.value; S.cardErr = ''; }
    else if (t.matches('[data-rcl-nbin]')) { S.nbIn = { ...(S.nbIn || {}), [t.dataset.rclNbin]: t.value }; S.nbErr = ''; }
    else if (t.matches('[data-rcl-nbdate]')) { const k = t.dataset.rclNbdate; S.nbEdit = { ...(S.nbEdit || {}), [k]: { ...((S.nbEdit || {})[k] || {}), [t.dataset.f]: t.value } }; S.nbErr = ''; }
  });
  S.box.addEventListener('change', e => {
    const t = e.target;
    if (!t.matches) return;
    if (t.matches('[data-rcl-day]')) { loadDay(S, t.value).catch(err => console.error(err)); return; }
    if (t.matches('[data-rcl-oldday]')) { loadDay(S, t.value).catch(err => console.error(err)); return; }
    if (t.matches('[data-rcl-nbin]')) { S.nbIn = { ...(S.nbIn || {}), [t.dataset.rclNbin]: t.value }; return; }
    if (!canEditNow(S) || !S.draft) return;
    if (t.matches('[data-rcl-cell]')) {
      const r = parseCell(t.dataset.rclCell, t.value);
      if (!r.ok) { S.cardErr = r.error; setTimeout(() => drawKeepFocus(S), 0); return; }
      S.draft.settings = withCell(S.draft.settings, t.dataset.rclCell, r.value);
      S.cardErr = ''; S.saveMsg = ''; S.saveErrs = [];
      setTimeout(() => drawKeepFocus(S), 0);   // 포커스가 옮겨 간 칸은 그대로
    } else if (t.matches('[data-rcl-stagecode]')) {
      S.draft.settings = setStageCode(S.draft.settings, t.dataset.rclStagecode, t.dataset.code, t.value);
      setTimeout(() => drawKeepFocus(S), 0);
    }
  });
  // 「단계마다 다르게」 열림 상태를 다시 그려도 유지(toggle은 위로 안 올라와 capture로 받음)
  S.box.addEventListener('toggle', e => {
    const d = e.target;
    if (!d || !d.dataset || !d.dataset.rclDetails) return;
    if (d.open) S.stageOpen.add(d.dataset.rclDetails); else S.stageOpen.delete(d.dataset.rclDetails);
  }, true);
  S.box.addEventListener('keydown', e => {
    if (e.key !== 'Enter' || e.isComposing || !e.target.matches) return;
    if (e.target.matches('[data-rcl-chipin]')) {
      e.preventDefault();
      const [p, list] = [e.target.dataset.rclChipin.slice(0, e.target.dataset.rclChipin.lastIndexOf('.')), e.target.dataset.rclChipin.split('.').pop()];
      const b = S.box.querySelector(`[data-rcl="chip-add"][data-p="${CSS.escape(p)}"][data-list="${CSS.escape(list)}"]`);
      if (b) b.click();
    } else if (e.target.matches('[data-rcl-task]')) {
      e.preventDefault();
      const b = S.box.querySelector('[data-rcl="task-save"]');
      if (b && !b.disabled) b.click();
    }
  });
}

/** 셸이 메뉴를 열 때 부른다. box = 새 상자, m = 열기 시간 재기 */
export async function render(box, { m } = {}) {
  await ensureCss();
  const S = {
    box, root: null, folder: 'ok', files: { plan: null, status: null, result: null, settings: null }, setKind: 'unknown', setWhy: '', readErr: '',
    draft: null, canEdit: false, pending: null, lastReq: null, detail: false, poll: 0, timer: 0, drawn: false, sending: false,
    saveErrs: [], saveMsg: '', cardErr: '', task: null, editCard: null, expand: new Set(), stageOpen: new Set(), chipIn: {}, nbIn: {}, nbEdit: {}, nbErr: '',
    day: null, archives: {}, archErr: '', archLoading: false, png: null,
  };
  box.innerHTML = '<div class="rcl"><section class="hub-card"><h2>재콜 분배 관리</h2><p class="hub-muted">불러오는 중입니다.</p></section></div>';
  wire(S);
  await reload(S);
  draw(S);
  if (m && m.done) m.done();
  S.timer = setInterval(async () => {
    if (!box.isConnected) { clearInterval(S.timer); clearInterval(S.poll); if (S.png && S.png.url) URL.revokeObjectURL(S.png.url); return; }
    await reload(S);
    if (!editing(S)) draw(S);
  }, REFRESH_MS);
}
