// 이 파일이 하는 일: 「재콜 › 군자 분배 관리」 메뉴 화면(보기만). 이번 주 헬프콜·헬프재콜 계획 → 지난 결과(표기일 고르기) → 공유 표 그림.
//   글·표는 src/lib/gunja-view.mjs가 만들고, 여기서는 공용폴더 파일을 읽어 그린다. 쓰는 것 없음. 화면을 열면 읽고 15초마다 다시 읽는다.
// 읽고 쓰는 저장소 키: 없음
// 부르는 감시 프로그램 파일: 공용폴더 RAW\데일리 성과 메일 발송 자료\ recall_plan.json·recall_result.json(읽기),
//   재콜 분배 이력\recall_YYYYMM.json·헬프콜_YYMMDD.png(읽기, 지난 표기일·공유 표 그림) — cms_auto 주 1회 헬프콜 분배가 씀.
import { fs } from '../app/session.mjs';
import { RCL_BRIDGE, RCL_FILES, historyFileOf, dayOf } from '../lib/recall-view.mjs';
import { weeklyPlanView, weeklyResultView, weeklyDays, sharePngOf, weekDayLabel, shouldReloadPng, pngStale } from '../lib/gunja-view.mjs';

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
    const codes = [['helpRecall', '헬프재콜'], ['brain', '뇌새김'], ['talkis', '톡이즈']].filter(([k]) => v.codes[k]).map(([k, n]) => `<tr><td>${n}</td><td>${esc(v.codes[k])}</td></tr>`).join('');
    body = `<p>표기일 <b>${esc(v.label)}</b> <span class="gj-tag${v.mode === '실제' ? ' ok' : ' warn'}">${esc(v.mode)}</span>
 · 헬프재콜 기간 <b>${esc(v.helpRecall)}</b></p>
<table class="gj-t"><thead><tr><th>상품</th><th>헬프콜 날짜</th><th>신규 분배일</th><th>걷는 것</th></tr></thead><tbody>${rows}</tbody></table>
${codes ? `<h3>코드</h3><table class="gj-t"><thead><tr><th>구분</th><th>코드</th></tr></thead><tbody>${codes}</tbody></table>` : ''}`;
  }
  return `<section class="hub-card"><h2>재콜 › 군자 분배 관리</h2>${folderHtml(S)}
<h3>이번 주 계획</h3>${body}
<p class="hub-muted">프로그램이 표기일 전날 저녁에 분배하고, 표기일 오전 9시 30분에 공유 표를 카카오톡 「특가판매(군자센터)전용 요청방」에 올립니다. 이 화면은 보기만 합니다.</p>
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

function draw(S) {
  const sel = S.box.querySelector('#gj-day');
  if (sel && document.activeElement === sel) return;   // 날짜를 고르는 중이면 다시 그리지 않음
  S.box.innerHTML = `<div class="gj">${planHtml(S)}${resultHtml(S)}${pngHtml(S)}</div>`;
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
  const S = { box, root: null, folder: 'ok', plan: null, result: null, readErr: '', day: null, archives: {}, png: null, pngSeq: 0, timer: 0 };
  box.innerHTML = '<div class="gj"><section class="hub-card"><h2>재콜 › 군자 분배 관리</h2><p class="hub-muted">불러오는 중입니다.</p></section></div>';
  wire(S);
  await reload(S);
  draw(S);
  if (m && m.done) m.done();
  S.timer = setInterval(async () => {
    if (!box.isConnected) { clearInterval(S.timer); if (S.png && S.png.url) URL.revokeObjectURL(S.png.url); return; }
    await reload(S);
    draw(S);
  }, REFRESH_MS);
}
