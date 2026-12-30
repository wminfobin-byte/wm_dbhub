// 이 파일이 하는 일: 「톡이즈 오전 분배」 메뉴 화면(설계 docs/superpowers/specs/2026-12-15-talkis-morning-dist-design.md 5장).
//   위에서부터 근태 확정 팀별 O/X·Y/N → ① 오늘 현황 → ② CMS 비중(지금 → 바뀔 값) → ③ 사람별 수량(고치기) → CMS에 넣기 버튼과 진행 상태
//   → ④ 분배 결과(1-2 기준, 계획 대비) → ⑤ 보충 실행(덜 받은 사람 보기·보충·되돌리기) → ⚙ 기준값·분배조정(접힌 칸, 설정 파일만 씀).
//   계산과 버튼을 켤지는 화면 모델(src/lib/tzm-view.mjs)이 정하고, 여기서는 공용폴더 파일을 읽고 그리고 요청 파일을 쓴다.
//   CMS에는 이 화면이 직접 가지 않는다. 요청 파일을 두면 이 PC 감시 프로그램(cms-rooms)이 받아 처리하고 상태 파일을 쓴다.
//   화면을 열면 파일을 읽고 15초마다 다시 읽는다(근태 확정 표 갱신). 요청 뒤에는 상태 파일을 4초마다 최대 10분 읽는다.
// 읽고 쓰는 저장소 키: localStorage tzm_manual·tzm_last_save(tzm-view.mjs)
// 부르는 감시 프로그램 파일: 공용폴더 RAW\데일리 성과 메일 발송 자료\ tz_morning_data.json·tz_morning_confirm.json·cms_tzam_status.json(읽기),
//   tz_morning_result.json·tz_morning_topup.json·tz_afternoon_saved.json(읽기), cms_tzam_request.json(쓰기) — cms_auto/rooms.mjs → tz_morning.mjs handleMorning.
//   00 DB_분배\_자동백업\톡이즈_오전분배_설정.json(읽기, ⚙ 저장 때만 쓰기. 다른 동기화는 쓰지 않음)
import { fs, auth, log } from '../app/session.mjs';
import {
  tzmView, tzmStatusView, tzmRequest, tzmManual, tzmSetSend, tzmClearSend, tzmSetSlack, tzmRememberSave, tzmLastSave,
  tzmResultView, tzmSettingsSave, tzmSettingsOf, tzmSortRows,
  TZM_BRIDGE, TZM_DIR12, TZM_FILES, TZM_SETTINGS_PATH, MODE_TEXT, localDay, hhmmOf, clockOf,
  tzmAdjustView, tzmRatioText, tzmNameMatches, tzmTopupView, TZM_STAGED_PENDING,
} from '../lib/tzm-view.mjs';
import { tzgParse, tzgRows, tzgRequest, tzgCurrent, TZG_FILES } from '../lib/tzm-groups.mjs';

const MENU = '톡이즈 오전 분배';
const POLL_MS = 4000, POLL_MAX = 150, REFRESH_MS = 15000;
const PENDING_SLOW_MS = 30000;

const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const f1 = n => (n == null || !Number.isFinite(+n) ? '-' : (Math.round(+n * 10) / 10).toFixed(1));
const heads = n => (Number.isInteger(n) ? String(n) : n.toFixed(1));

let cssReady = null;
function ensureCss(doc = document) {
  if (cssReady) return cssReady;
  const href = new URL('./tzmorning.css', import.meta.url).href;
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
const bridge = name => TZM_BRIDGE + name;

/** 파일을 모두 읽어 S.files에. 권한이 없으면 S.folder에 까닭 */
async function reload(S) {
  let r = null;
  try { r = await fs.getRoot(); } catch (e) { r = null; }
  S.root = r;
  if (!r) { S.folder = 'none'; return; }
  if (r.permission !== 'granted') { S.folder = 'perm'; return; }
  S.folder = 'ok';
  try {
    const [data, confirm, status, result, settings, grp, topup, afternoon] = await Promise.all([
      readJson(r.handle, bridge(TZM_FILES.data)), readJson(r.handle, bridge(TZM_FILES.confirm)),
      readJson(r.handle, bridge(TZM_FILES.status)), readJson(r.handle, bridge(TZM_FILES.result)),
      readJson(r.handle, TZM_SETTINGS_PATH), readJson(r.handle, bridge(TZG_FILES.status)),
      readJson(r.handle, bridge(TZM_FILES.topup)), readJson(r.handle, bridge(TZM_FILES.afternoon)),
    ]);
    // 반쯤 쓰인 파일(null)이면 앞에 읽은 것을 그대로 둔다
    S.files = { data: data || S.files.data || null, confirm: confirm || S.files.confirm || null, status: status || S.files.status || null, result: result || S.files.result || null, settings: settings || S.files.settings || null, grp: grp || S.files.grp || null, topup: topup || S.files.topup || null, afternoon: afternoon || S.files.afternoon || null };
    if (status && status.mode === 'save' && status.state !== 'running') tzmRememberSave(status);
    S.readErr = '';
  } catch (e) {
    S.readErr = '공용폴더 파일을 읽지 못했습니다: ' + (e && e.message ? e.message : e);
  }
}

// ── 그리기 ──
function folderHtml(S) {
  if (S.folder === 'none') return '<p class="tzm-band bad">공용폴더가 연결돼 있지 않습니다. [공용폴더 연결]을 누르고 Y: 드라이브의 700_영업관리실 폴더를 골라 주세요. <button type="button" class="hub-btn hub-btn-soft" data-tzm="allow">공용폴더 연결</button></p>';
  if (S.folder === 'perm') return '<p class="tzm-band">공용폴더를 읽으려면 허용이 필요합니다. <button type="button" class="hub-btn hub-btn-soft" data-tzm="allow">공용폴더 허용</button></p>';
  return S.readErr ? `<p class="tzm-band bad">${esc(S.readErr)}</p>` : '';
}

function confirmHtml(v) {
  const c = v.confirm;
  if (!c.rows.length) return '';
  const cell = (x, ok) => (x == null ? '<td class="tzm-n">없음</td>' : `<td class="${ok ? 'tzm-y' : 'tzm-n'}">${esc(x)}</td>`);
  const head = c.rows.map(r => `<th>${esc(r.team)}팀</th>`).join('');
  const temp = c.rows.map(r => cell(r.temp, r.temp === 'O')).join('');
  // 확정 칸에 CMS처럼 「Y (n)」. (2) 이상은 확정이 다시 눌린 것이라 빨갛게
  const conf = c.rows.map(r => (r.confirmed == null ? cell(null) : `<td class="${r.again ? 'tzm-n tzm-again' : r.ok ? 'tzm-y' : 'tzm-n'}">${esc(r.confirmed)}${r.n != null ? ` (${r.n})` : ''}</td>`)).join('');
  const note = c.ok ? '<span class="tzm-tag ok">모두 확정</span>'
    : c.stopped ? '<span class="tzm-tag bad">12:00까지 확정되지 않아 오늘 확인을 멈췄습니다</span>'
    : c.at == null ? '<span class="tzm-tag">확정 현황을 아직 읽지 못했습니다</span>'
    : '<span class="tzm-tag warn">확정을 기다립니다(감시 프로그램이 09:30부터 30초마다 확인)</span>';
  return `<div class="tzm-line"><strong>근태 확정</strong>${note}${c.at ? `<span class="hub-muted">${esc(hhmmOf(c.at))} 기준</span>` : ''}</div>
<table class="tzm-t tzm-cf"><thead><tr><th></th>${head}</tr></thead><tbody><tr><th>임시저장</th>${temp}</tr><tr><th>확정</th>${conf}</tr></tbody></table>${changesHtml(v)}`;
}

/** 확정이 다시 눌려 근태를 다시 불러온 기록. 바뀐 사람이 있으면 진하게 */
function changesHtml(v) {
  const list = v.attChanges || [];
  if (!list.length) return '';
  return list.map(ch => `<p class="tzm-band${ch.n ? ' bad' : ' ok'}">${esc(ch.text)}${ch.n ? '. 사람별 수량을 다시 확인해 주세요.' : ''}</p>`).join('');
}

function headHtml(S, v, busy) {
  const loaded = v.loadedAt ? hhmmOf(v.loadedAt) : '--:--';
  const day = v.date ? (v.notToday ? `<span class="tzm-tag bad">오늘 데이터가 아닙니다(${esc(v.date)})</span>` : `<span class="tzm-tag">${esc(v.date)} 데이터</span>`) : '';
  const prev = v.prevDate ? `<span class="hub-muted">전날 근태 기준일 ${esc(v.prevDate)}</span>` : '';
  const warns = v.warnings.map(w => `<p class="tzm-warn">${esc(w)}</p>`).join('');
  const blocked = v.blocked ? `<p class="tzm-band${v.notToday || !v.date ? ' bad' : ''}">${esc(v.blocked)}</p>` : '';
  return `<section class="hub-card tzm-head">
<h2>톡이즈 오전 분배</h2>
${folderHtml(S)}
<div class="tzm-line"><span class="tzm-loadk">불러온 시각</span><strong class="tzm-loadt">${esc(loaded)}</strong>${day}${prev}
<button type="button" class="hub-btn" data-tzm="load"${busy || S.folder !== 'ok' ? ' disabled' : ''}>불러오기</button></div>
<p class="hub-muted">[불러오기]는 15-1 보유 DB와 2-8 근태, 15-14 그룹·지금 값을 CMS에서 받아 옵니다. 근태가 확정되면 감시 프로그램이 한 번 저절로 불러옵니다.</p>
<p><strong>15-1에서 신규DB 가져오기를 누른 뒤 [불러오기]를 다시 눌러 주세요.</strong></p>
${confirmHtml(v)}${blocked}${warns}
</section>`;
}

function todayHtml(v) {
  const s = v.summary;
  if (!s) return '';
  const per = s.capDay ? `${s.avg.toFixed(2)} → 상한 ${s.cap}개(상한을 넘는 날)` : `${s.avg.toFixed(2)} → ${s.base}개`;
  return `<section class="hub-card"><h3>① 오늘 현황</h3>
<p>보유 <strong>${s.all}</strong>건(상위 ${s.hi}, 4계열 ${s.m4}, 5·6계열 ${s.m56}${s.tt && !s.ttAbsorb ? `, 틱톡 ${s.tt}건 빼고` : ''}) · 인원 ${heads(s.heads)} · 1인당 ${per}</p>${ttHtml(s)}${logicDiffHtml(s.logicDiff)}${preHtml(s.pre)}${soloHtml(s.solo, v.spill)}</section>`;
}

/** 틱톡(전량 로직) 줄(12-21 사용자: 기존 그룹 인원은 틱톡을 뺀 수량으로, 12-22 정책 변경: 틱톡은 대상자에게 한도 없이 전량) */
function ttHtml(s) {
  if (!s.tt) return '';
  if (s.ttAbsorb) return `<p class="hub-muted">틱톡 ${s.tt}건은 모두 틱톡 로직 대상자 몫입니다(한도 없이 똑같이). 다른 사람 수량은 틱톡을 뺀 DB로 나눴습니다.</p>`;
  return `<div class="tzm-logicdiff"><strong>틱톡 ${s.tt}건은 일반 그룹 수량에서 뺐습니다.</strong> 오늘 받을 사람(15-14 틱톡 로직 대상자 중 출근한 사람)이 없어 계획에 넣지 않았습니다. 15-14 틱톡 로직 대상자를 확인해 주세요.</div>`;
}

function logicDiffHtml(d) {
  if (!d) return '';
  const since = d.since ? `${+d.since.slice(5, 7)}/${+d.since.slice(8, 10)}` : '전 영업일';
  return `<div class="tzm-logicdiff"><strong>${esc(since)} 기록과 달라진 15-14 로직</strong> — 비중이 예전과 다르게 나갈 수 있습니다. ② 비중과 ③ 수량을 한 번 더 확인해 주세요.
<ul>${d.lines.map(l => `<li>${esc(l)}</li>`).join('')}</ul></div>`;
}

function preHtml(p) {
  if (!p) return '';
  if (!p.total) return `<p class="hub-muted">15-14에서 톡이즈 로직보다 먼저 도는 ${p.names.map(n => `「${esc(n)}」`).join(' ')}이 오늘 가져갈 DB는 없습니다.</p>`;
  const by = p.logics.filter(l => l.taken > 0).map(l => `${esc(l.name)} ${l.taken}건`).join(', ');
  return `<p>15-14에서 먼저 도는 로직이 <strong>${p.total}</strong>건을 ${p.people}명에게 먼저 줍니다(${by}). 이 몫을 빼고 ② 비중을 냈습니다. 그 사람들의 ③ 수량은 이 몫을 더한 값입니다.</p>`;
}

/** 틱톡(전량 로직) 나누기 한 줄. 대상자가 똑같이 나누고, 톡이즈4가 아닌 대상자(조수호) 몫은 평소 수량에 더함(12-22) */
function soloHtml(solo, spill) {
  if (!solo || !solo.length) return '';
  const sp = (spill || []).map(x => `${esc(x.name)} ${x.n}건(평소 수량에 더해)`).join(' · ');
  const lines = solo.map(x => `${esc(x.name)} ${x.n}건 → ${x.share.map(q => `${esc(q.name)} ${q.n}건`).join(' · ')}${x.spill > 0 && sp ? ' · ' + sp : ''}${x.left > 0 ? ` · 남김 ${x.left}건` : ''}`);
  return `<p>${lines.join('<br>')}<br><span class="hub-muted">순차 분배 전에 이 로직만 이 수량대로 먼저 돌립니다. 같은 로직이라 대상자에게 섞여서 나갑니다.</span></p>`;
}

function weightsHtml(v) {
  if (!v.weights.length) return '';
  const groups = ['톡이즈1', '톡이즈2', '톡이즈3', '톡이즈4'];
  const rows = v.weights.map(w => {
    const by = new Map(w.groups.map(g => [g.name, g]));
    const cells = groups.map(n => {
      const g = by.get(n);
      if (!g) return '<td class="n hub-muted">-</td>';
      return `<td class="n">${f1(g.now)}<span class="tzm-arrow">→</span><span class="${g.changed ? 'tzm-chg' : ''}">${f1(g.want)}</span></td>`;
    }).join('');
    return `<tr><td>${esc(w.label)}</td>${cells}</tr>`;
  }).join('');
  return `<section class="hub-card"><h3>② CMS 비중<small>15-14 로직 그룹 가중치(%) 지금 → 바뀔 값</small></h3>
<table class="tzm-t"><thead><tr><th>로직</th>${groups.map(g => `<th class="n">${g}</th>`).join('')}</tr></thead><tbody>${rows}</tbody></table>${lossHtml(v.lossSim)}</section>`;
}

/** 중복·불량 시뮬레이션 글(12-23). 순차 분배 때 중복(예전 담당자에게)·불량(버림)이 그룹 몫을 먹어 사람이 적은 그룹이 덜 받는 것을 막는다 */
function lossHtml(L) {
  if (!L) return '';
  const r = L.rates || {};
  const src = L.days ? `최근 순차 분배 ${L.days}번 기준 중복·불량으로 상위 ${f1(r[24])}% · 4계열 ${f1(r[25])}% · 5계열 ${f1(r[54])}%(약 ${L.lost}건)가 그룹 몫에서 빠진다고 보고 계산했습니다.`
    : '아직 순차 분배 기록이 없어 빠지는 DB 없이 계산했습니다(반올림만 넉넉하게).';
  const lines = (L.groups || []).filter(g => g.need > 0).map(g => {
    const short = g.short > 0 ? ` · <span class="tzm-chg">${f1(g.short)}건 모자랄 수 있음(1인 ${f1(g.perHead)}건)</span>` : '';
    return `${esc(g.group)} 계획 ${f1(g.need)}건 · 보정 전 비중이면 ${f1(g.before)}건 · 보정한 비중이면 ${f1(g.after)}건${short}`;
  });
  return `<p class="hub-muted">${src} 사람이 적은 그룹은 빠질 몫만큼 비중을 올리고, 나머지는 사람이 가장 많은 ${esc(L.absorb)} 몫으로 둡니다.</p><p class="tzm-loss">${lines.join('<br>')}</p>`;
}

function peopleHtml(v, busy) {
  if (!v.rows.length) return '';
  const one = r => {
    // 줄·꼬리표 색은 2-8 근태관리 칸 색 그대로(tones), 위아래 순서는 kind
    const kind = r.issue ? r.issue.kind : '', tones = (r.issue && r.issue.tones) || [];
    const tags = (r.issue ? r.issue.labels : []).map((t, i) => `<span class="tzm-chip tzc-${tones[i] || 'check'}">${esc(t)}</span>`).join('');
    const reset = r.edited ? `<button type="button" class="tzm-reset" data-tzm="reset" data-name="${esc(r.name)}" title="계산 값(${r.plan})으로 되돌리기">↺</button>` : '';
    return `<tr class="${kind ? `tzm-is tzc-${tones[0] || 'check'}` : ''}"><td class="tzm-nm"><span class="tzm-nmt">${esc(r.name)}</span>${tags}${r.warn ? `<span class="tzm-rowwarn">${esc(r.warn)}</span>` : ''}</td><td>${esc(r.group)}</td>`
      + `<td>${esc(r.attShow || r.attToday || '')}</td><td>${esc(r.attPrev || '')}</td><td>${esc(r.reason)}</td><td class="n">${r.plan}</td>`
      + `<td class="n"><input type="number" min="0" step="1" class="tzm-in${r.edited ? ' tzm-edited' : ''}" data-tzm-send="${esc(r.name)}" value="${r.send}"${busy ? ' disabled' : ''}>${reset}</td></tr>`;
  };
  const sorted = tzmSortRows(v.rows);
  const issues = sorted.filter(r => r.issue && r.issue.kind), plain = sorted.filter(r => !(r.issue && r.issue.kind));
  const sec = (t, n) => `<tr class="tzm-sec"><td colspan="7">${t} ${n}명</td></tr>`;
  const rows = (issues.length ? sec('근태 이슈', issues.length) + issues.map(one).join('') : '')
    + (plain.length ? sec('이슈 없음', plain.length) + plain.map(one).join('') : '');
  const edited = v.rows.filter(r => r.edited).length;
  return `<section class="hub-card"><h3>③ 사람별 수량<small>보낼 수량을 고치면 그날만 씁니다</small></h3>
<div class="tzm-legend"><span class="hub-muted">색은 2-8 근태관리와 같습니다</span><span><i class="tzm-sw tzc-sky"></i>연차·휴가</span><span><i class="tzm-sw tzc-green"></i>반차</span><span><i class="tzm-sw tzc-red"></i>결근</span><span><i class="tzm-sw tzc-orange"></i>오전·오후 결근</span><span><i class="tzm-sw tzc-yellow"></i>지각</span><span><i class="tzm-sw tzc-adj"></i>분배조정</span><span><i class="tzm-sw edit"></i>고친 칸(↺ 되돌리기)</span></div>
<p class="hub-muted">위에서부터 미출근(0개), 오늘 반차, 전날 결근·지각, 분배조정 순서로 놓입니다.</p>
${v.preview ? '<p class="tzm-warn"><strong>저장 전 미리보기</strong> — 위 분배조정에서 고친 비율로 계산한 수량입니다. [분배조정 저장]을 눌러야 CMS에 넣을 수 있습니다.</p>' : ''}
<table class="tzm-t tzm-wide"><thead><tr><th>이름</th><th>그룹</th><th>오늘 근태</th><th>전날 근태</th><th>조정 사유</th><th class="n">계산</th><th class="n">보낼 수량 ✎</th></tr></thead>
<tbody>${rows}</tbody><tfoot><tr><td colspan="5">합계 ${v.totals.people}명</td><td class="n">${v.totals.plan}</td><td class="n">${v.totals.send}</td></tr></tfoot></table>
${edited ? `<p><button type="button" class="hub-linkbtn" data-tzm="reset-all"${busy ? ' disabled' : ''}>고친 수량 ${edited}개 모두 되돌리기</button></p>` : ''}
</section>`;
}

function holdHtml(v, busy) {
  if (!v.hold) return '';
  return `<div class="tzm-hold"><strong>1인당 평균이 상한(${v.summary.cap})을 넘습니다.</strong> 저장할 때 커트라인보다 늦게 들어온 DB를 15-1에서 보류합니다.
<p>${esc(v.hold.text)}<label>보류 여유(건) <input type="number" min="0" step="1" class="tzm-in" data-tzm-slack value="${v.slack}"${busy ? ' disabled' : ''}></label></p>
<p class="hub-muted">보류 여유를 늘리면 커트라인이 그만큼 늦어져 덜 보류합니다(오늘만). 순차 분배가 성공하면 같은 조건으로 바로 풉니다.</p></div>`;
}

function statusHtml(S, v) {
  const st = S.files.status;
  const nowMs = S.now || Date.now();
  const sv = tzmStatusView(st, { today: v.today, planHoldN: v.hold ? v.hold.n : null });
  let pend = '';
  if (S.pending && !isTopup(S.pending.mode) && (!st || st.reqAt !== S.pending.at)) {   // 보충·되돌리기 대기는 ⑤ 카드에
    const slow = nowMs - S.pending.at > PENDING_SLOW_MS;
    pend = `<div class="tzm-status run"><p class="tzm-st-title">${esc(MODE_TEXT[S.pending.mode] || '')} 요청을 보냈습니다. 감시 프로그램이 받기를 기다립니다</p>`
      + (slow ? '<p class="tzm-warn">30초가 넘었습니다. 감시 프로그램이 다른 일을 하는 중이거나 꺼져 있을 수 있습니다. 이 PC의 cms-rooms를 확인해 주세요.</p>' : '') + '</div>';
    return pend;
  }
  if (!sv) return '';
  const lines = sv.lines.map(x => `<p>${esc(x)}</p>`).join('');
  const warn = sv.warn.map(x => `<p class="tzm-warn">${esc(x)}</p>`).join('');
  let weights = '';
  if (sv.weights && sv.weights.length) {
    const rows = sv.weights.flatMap(w => w.groups.map((g, i) => `<tr><td>${i ? '' : esc(w.label)}</td><td>${esc(g.name)}</td><td class="n">${f1(g.before)}</td><td class="n">${f1(g.want)}</td><td class="n">${g.after == null ? '-' : f1(g.after)}</td></tr>`)).join('');
    weights = `<table class="tzm-t"><thead><tr><th>로직</th><th>그룹</th><th class="n">지금</th><th class="n">바뀔 값</th><th class="n">저장 뒤</th></tr></thead><tbody>${rows}</tbody></table>`;
  }
  let codi = '';
  if (sv.codi) {
    const rows = sv.codi.map(c => `<tr><td>${esc(c.name)}</td><td class="n">${c.from ?? '-'}</td><td class="n">${c.to}</td><td>${c.flagFrom === 'Y' ? '' : `${esc(c.flagFrom || '-')} → Y`}</td></tr>`).join('');
    codi = `<details><summary>코디 관리에서 바뀌는 사람 ${sv.codi.length}명 보기(당일 최대 수량 지금 → 바뀔 값)</summary>
<table class="tzm-t"><thead><tr><th>이름</th><th class="n">지금</th><th class="n">바뀔 값</th><th>사용여부</th></tr></thead><tbody>${rows}</tbody></table></details>`;
  }
  const force = sv.unknown && v.canForce
    ? '<p>1-2 결과에 오늘 분배가 나가지 않았으면 다시 실행할 수 있습니다. 당일 최대 수량은 하루 누적 한도라 이미 나간 만큼은 더 나가지 않습니다.</p>'
      + '<p><button type="button" class="hub-btn tzm-btn-run" data-tzm="force">그래도 다시 실행</button></p>'
    : '';
  const at = sv.at ? `<span class="hub-muted">${esc(hhmmOf(sv.at))}</span>` : '';
  return `<div class="tzm-status ${sv.tone}"><p class="tzm-st-title">${esc(sv.title)} ${at}</p>${lines}${warn}${weights}${codi}${force}</div>`;
}

function actionsHtml(S, v, busy) {
  const dis = on => (on && !busy && S.folder === 'ok' ? '' : ' disabled');
  const release = v.canRelease ? `<button type="button" class="hub-btn hub-btn-soft" data-tzm="release"${dis(true)}>보류 해제</button>` : '';
  return `<section class="hub-card"><h3>CMS에 넣기<small>확인만 → CMS 저장 + 전체조회 → 순차 분배 실행</small></h3>
${holdHtml(v, busy)}
<div class="tzm-btns">
<button type="button" class="hub-btn hub-btn-soft" data-tzm="check"${dis(v.canCheck)}>확인만(저장 안 함)</button>
<button type="button" class="hub-btn" data-tzm="save"${dis(v.canSave)}>CMS 저장 + 전체조회</button>
<button type="button" class="hub-btn tzm-btn-run" data-tzm="run"${dis(v.canRun)}>순차 분배 실행</button>
${release}
</div>
<p class="hub-muted">[확인만]은 CMS에 쓰지 않고 지금 값과 바뀔 값을 보여 줍니다. [순차 분배 실행]은 같은 계획으로 [CMS 저장]이 끝난 뒤에만 누를 수 있습니다. 저장 뒤 수량을 고치면 다시 저장해 주세요.</p>
${statusHtml(S, v)}
</section>`;
}

/** S = {files, folder, readErr, pending} → {v(화면 모델), busy}. today·now·manual·saved는 시험·미리 보기에서 넘길 수 있다 */
export function resultHtml(S, v, busy) {
  const rv = tzmResultView(S.files.result, v.rows, { today: v.today });
  const f12 = S.files.result && S.files.result.file;
  const open = f12 ? `<button type="button" class="hub-btn hub-btn-soft" data-tzm="open12" title="${esc(f12)}"${S.folder !== 'ok' ? ' disabled' : ''}>파일 열기</button>` : '';
  const btn = `<button type="button" class="hub-btn hub-btn-soft" data-tzm="fetch12"${busy || S.folder !== 'ok' ? ' disabled' : ''}>다시 받기</button>${open}`;
  if (!rv) return `<section class="hub-card"><h3>④ 분배 결과<small>1-2 기준 오늘 분배 전체</small></h3><p class="hub-muted">순차 분배를 실행하면 1-2 고객관리를 저절로 받아 여기에 사람별 계획과 실제를 보입니다.</p><p>${btn}</p></section>`;
  const S12 = rv.bySeries;
  const series = S12 ? `<p>계열별 실제: 상위 ${S12.hi}건, 4계열 ${S12.m4}건, 5·6계열 ${S12.m56}건${S12.other ? `, 그 밖 ${S12.other}건` : ''}</p>` : `<p class="tzm-warn">${esc(rv.seriesNote)}</p>`;
  const others = Object.entries(rv.otherBy).map(([k, n]) => `${esc(k)} ${n}건`).join(', ');
  const other = rv.other ? `<p class="hub-muted">명단 밖 담당자에게 간 것 ${rv.other}건(${others})</p>` : '';
  const diff = rv.diff.length
    ? `<table class="tzm-t"><thead><tr><th>이름</th><th class="n">계획</th><th class="n">실제</th><th class="n">차이</th></tr></thead><tbody>${rv.diff.map(d => `<tr><td>${esc(d.name)}</td><td class="n">${d.plan}</td><td class="n">${d.actual}</td><td class="n ${d.gap < 0 ? 'tzm-bad' : 'tzm-warn'}">${d.gap > 0 ? '+' : ''}${d.gap}</td></tr>`).join('')}</tbody></table>`
    : '<p class="tzm-y">사람별로 계획과 실제가 모두 같습니다.</p>';
  return `<section class="hub-card"><h3>④ 분배 결과<small>${esc(rv.title)}</small></h3>
${rv.notToday ? `<p class="tzm-band bad">${esc(rv.note)}(${esc(rv.date || '날짜 없음')} 결과)</p>` : ''}
<div class="tzm-line"><span>1-2 받은 시각 <strong>${esc(hhmmOf(rv.at))}</strong></span>${rv.runAt ? `<span class="hub-muted">실행 ${esc(hhmmOf(rv.runAt))}</span>` : ''}${btn}</div>
<p>1-2 오늘 분배 <strong>${rv.total}</strong>건, 계획(지금 화면의 보낼 수량) ${rv.plan}건</p>
<p class="hub-muted">그날 실행 전에 나간 분배도 1-2에는 함께 들어 있습니다. 계열 DB가 모자라 계획보다 적게 나간 것은 실패가 아닙니다.</p>
${series}${other}<p><strong>계획과 다른 사람 ${rv.diff.length}명</strong>(차이가 큰 순)</p>${diff}</section>`;
}

// ── ⑤ 보충 실행 ──
const isTopup = m => m === 'topup' || m === 'restore';
const TOPUP_STEPS = [['read', '읽기'], ['write', '바꾸기'], ['run', '실행'], ['restore', '되돌리기'], ['result', '결과']];
const topupView = (S, today, now) => tzmTopupView({ status: S.files.status, topup: S.files.topup, afternoon: S.files.afternoon, today, now, pending: S.pending });

const topupTitle = (mode, check) => (check ? '덜 받은 사람 보기' : MODE_TEXT[mode]);

/** 보충·되돌리기가 진행 중일 때의 칸. 다른 작업이 도는 중이면 빈 글 */
function topupProgressHtml(S, now) {
  const st = S.files.status;
  if (S.pending && isTopup(S.pending.mode) && (!st || st.reqAt !== S.pending.at)) {
    const slow = now - S.pending.at > PENDING_SLOW_MS;
    return `<div class="tzm-status run"><p class="tzm-st-title">${esc(topupTitle(S.pending.mode, S.pending.check))} 요청을 보냈습니다. 감시 프로그램이 받기를 기다립니다</p>`
      + (slow ? '<p class="tzm-warn">30초가 넘었습니다. 감시 프로그램이 다른 일을 하는 중이거나 꺼져 있을 수 있습니다. 이 PC의 cms-rooms를 확인해 주세요.</p>' : '') + '</div>';
  }
  if (!st || !isTopup(st.mode) || st.state !== 'running') return '';
  // 확인만은 읽기에서 끝나므로 단계 줄을 보이지 않는다
  const check = !!(st.check || (S.pending && S.pending.at === st.reqAt && S.pending.check));
  if (check) return `<div class="tzm-status run"><p class="tzm-st-title">${topupTitle(st.mode, true)} 중입니다</p></div>`;
  const steps = TOPUP_STEPS.map(([k, t]) => (k === st.step ? `<strong>${t}</strong>` : t)).join(' → ');
  return `<div class="tzm-status run"><p class="tzm-st-title">${esc(topupTitle(st.mode))} 중입니다</p><p>${steps}</p></div>`;
}

function topupPreviewHtml(p) {
  if (!p) return '';
  const rows = p.short.map(x => `<tr><td>${esc(x.name)}</td><td class="n">${x.got}/${x.target}</td><td class="n">${x.miss}</td></tr>`).join('');
  const table = rows ? `<table class="tzm-t"><thead><tr><th>이름</th><th class="n">받은 수/목표</th><th class="n">모자람</th></tr></thead><tbody>${rows}</tbody></table>` : '';
  const none = p.none.length ? `<p class="tzm-warn">로직 그룹에 없어 보충 못 함: ${p.none.map(esc).join(', ')}</p>` : '';
  return `<p><strong>덜 받은 사람 ${p.short.length}명 · 모자란 합 ${p.totalMiss}개 · 15-1 남은 톡이즈 ${p.left ?? '-'}건</strong></p>${table}${none}`;
}

/** 실행 결과. 1-2를 다시 못 읽어 after가 비면 「모두 받음」으로 보이지 않게 따로 알린다 */
function topupDoneHtml(r) {
  if (!r) return '';
  if (!r.after.length) return r.outcome === 'ok' || r.outcome === 'unknown' ? '<p class="tzm-warn">보충 뒤 받은 수를 확인하지 못했습니다. 1-2에서 확인해 주세요.</p>' : '';
  const lines = r.after.map(a => `${esc(a.name)} ${a.add < 0 ? '' : '+'}${a.add} (${a.now}/${a.target})`).join('<br>');
  const still = r.still.length ? `<p class="tzm-warn">아직 모자란 사람: ${r.still.map(a => `${esc(a.name)} ${a.miss}개`).join(', ')}</p>`
    : '<p class="tzm-y">보충한 사람은 모두 목표만큼 받았습니다.</p>';
  return `<p><strong>보충 결과</strong></p><p>${lines}</p>${still}`;
}

function topupHtml(S, tv, busy, now) {
  const off = on => (on && !busy && S.folder === 'ok' ? '' : ' disabled');
  const failed = tv.restoreFailed
    ? `<p class="tzm-band bad">${tv.message === TZM_STAGED_PENDING ? esc(tv.message) : '15-14를 아침 값으로 되돌리지 못했습니다. [되돌리기 다시]를 눌러 주세요. 오후 분배 전에 꼭 확인해 주세요'}</p>
<div class="tzm-btns"><button type="button" class="hub-btn tzm-btn-run" data-tzm="restore"${off(tv.canRestore)}>되돌리기 다시</button></div>`
    : '';
  let body = '';
  if (tv.blocked) body = `<p class="tzm-band">${esc(tv.blocked)}</p>`;
  else {
    body = `<div class="tzm-btns"><button type="button" class="hub-btn hub-btn-soft" data-tzm="topup-check"${off(tv.canCheck)}>덜 받은 사람 보기</button>
<button type="button" class="hub-btn tzm-btn-run" data-tzm="topup"${off(tv.canRun)}>보충 실행</button></div>`;
    if (!tv.running) {
      body += (tv.error ? `<p class="tzm-band bad">${esc(tv.error)}</p>` : '')
        + (tv.warn ? `<p class="tzm-band">${esc(tv.warn)}</p>` : '')
        + (tv.message && tv.message !== TZM_STAGED_PENDING ? `<p>${esc(tv.message)}</p>` : '')
        + topupPreviewHtml(tv.preview) + topupDoneHtml(tv.result);
    }
  }
  return `<section class="hub-card tzm-topup"><h3>⑤ 보충 실행<small>1차 분배 뒤 덜 받은 사람만 모자란 만큼 다시 나눕니다. 오후 분배 전까지만 쓸 수 있습니다</small></h3>
${failed}${tv.running ? topupProgressHtml(S, now) : ''}${body}
</section>`;
}

/** ⚙ 화면에 보일 값: 고치는 중이면 그것, 아니면 설정 파일(빈 값은 기본값) */
function draftOf(S) {
  if (S.draft) return S.draft;
  const cfg = tzmSettingsOf(S.files.settings), s = cfg.settings;
  return {
    settings: { cap: s.cap, halfToday: s.halfToday, absentPrev: s.absentPrev, holdSlack: s.holdSlack, late: { ...s.late }, base: { hi: s.base.hi.slice(), lo: s.base.lo.slice() }, teams: s.teams.join(', '), staged: s.staged, afternoonFit: s.afternoonFit },
    adjust: cfg.adjust.map(a => ({ name: a.name ?? '', start: a.start ?? '', end: a.end ?? '', ratio: a.ratio ?? '', reason: a.reason ?? '' })),
  };
}

function settingsHtml(S, busy) {
  const d = draftOf(S), s = d.settings;
  const inp = (path, val, cls = 'tzm-num', type = 'text') => `<input type="${type}" class="${cls}" data-set="${path}" value="${esc(val ?? '')}">`;
  const lab = (t, path, val) => `<label>${t} ${inp(path, val)}</label>`;
  const f = S.files.settings;
  const who = f && f.updatedAt ? `<span class="hub-muted">마지막 저장 ${esc(hhmmOf(+f.updatedAt))}${f.by ? ' ' + esc(f.by) : ''}</span>` : '<span class="hub-muted">설정 파일이 아직 없어 기본값을 씁니다</span>';
  return `<section class="hub-card"><details class="tzm-fold" data-tzm-fold${S.setOpen ? ' open' : ''}><summary>⚙ 기준값</summary>
<div class="tzm-set">
<p class="hub-muted">엑셀 노란 칸과 같은 값입니다. 공용폴더 설정 파일에 저장하므로 대무자도 같은 값을 씁니다. ${who}</p>
<div>${lab('상한(1인당)', 'cap', s.cap)}${lab('보류 여유(건)', 'holdSlack', s.holdSlack)}${lab('오늘 오전·오후 비율', 'halfToday', s.halfToday)}${lab('전날 결근 비율', 'absentPrev', s.absentPrev)}</div>
<div>${lab('전날 지각 10분 차감', 'late.m10', s.late.m10)}${lab('20분', 'late.m20', s.late.m20)}${lab('20분 초과', 'late.over20', s.late.over20)}</div>
<div><label>상위 기준 비중(톡이즈1·2·3) ${[0, 1, 2].map(j => inp(`base.hi.${j}`, s.base.hi[j])).join('')}</label></div>
<div><label>하위 기준 비중(톡이즈1·2·3) ${[0, 1, 2].map(j => inp(`base.lo.${j}`, s.base.lo[j])).join('')}</label></div>
<div><label>근태 확정 팀 ${inp('teams', s.teams, 'tzm-txt')}</label><span class="hub-muted">쉼표로 나눠 주세요(예: 8, 9, 11, 18)</span></div>
<div><label><input type="checkbox" data-set="staged"${s.staged ? ' checked' : ''}> 톡이즈 단계 분배(앞 로직을 먼저 나누고 코디별 가중치를 맞춤)</label></div>
<div><label><input type="checkbox" data-set="afternoonFit"${s.afternoonFit ? ' checked' : ''}> 톡이즈 오후 그룹 비중 맞추기(오후 순차 분배 전에 그룹 비중을 오후 계획에 맞춤)</label></div>
${S.saveFrom !== 'adj' ? saveMsgHtml(S) : ''}
<div class="tzm-btns"><button type="button" class="hub-btn" data-tzm="set-save" data-from="set"${busy || S.folder !== 'ok' ? ' disabled' : ''}>기준값 저장</button>${S.draft ? '<button type="button" class="hub-btn hub-btn-soft" data-tzm="set-undo">고친 것 버리기</button>' : ''}</div>
</div></details></section>`;
}

/** 저장 결과 글(오류 목록·저장함). 누른 칸 아래에만 보인다 */
function saveMsgHtml(S) {
  const errs = S.setErrors && S.setErrors.length ? `<ul class="tzm-errs">${S.setErrors.map(e => `<li>${esc(e)}</li>`).join('')}</ul>` : '';
  return errs + (S.setMsg ? `<p class="tzm-y">${esc(S.setMsg)}</p>` : '');
}

/**
 * 분배조정 칸(엑셀 「분배조정」 시트): 신규입사자·센터 요청 등 기간 동안 분배 비율을 바꿀 사람. ③ 사람별 수량 바로 위에 늘 펼쳐 둔다(사용자 12-16).
 * 고친 값은 [분배조정 저장]을 눌러야 계산에 쓴다(설정 파일 하나에 기준값과 같이 저장 → 대무자도 같은 값).
 */
function adjustHtml(S, v, busy) {
  const d = draftOf(S);
  const date = v.date || v.today;
  const av = tzmAdjustView({ adjust: d.adjust, rows: v.rows, date });
  const inp = (path, val, cls, type = 'text', extra = '') => `<input type="${type}" class="${cls}" data-set="${path}" value="${esc(val ?? '')}"${extra}>`;
  S.adjNames = [...new Set(v.rows.map(r => r.name))].sort((a, b) => a.localeCompare(b, 'ko'));   // 이름 칸 아래 목록(pick*)이 쓴다
  const rows = d.adjust.map((a, i) => {
    const m = av.list[i];
    const who = m.inList || !String(a.name || '').trim() ? '' : '<span class="tzm-rowwarn">오늘 명단에 없습니다</span>';
    return `<tr class="tzm-adj-${m.state}"><td>${inp(`adj.${i}.name`, a.name, 'tzm-txt', 'text', ' data-pick="1" autocomplete="off" placeholder="이름 일부를 쳐서 고르기"')}${who}</td>`
      + `<td>${inp(`adj.${i}.start`, a.start, 'tzm-date', 'date')}</td><td>${inp(`adj.${i}.end`, a.end, 'tzm-date', 'date')}</td>`
      + `<td>${inp(`adj.${i}.ratio`, tzmRatioText(a.ratio), 'tzm-num', 'text', ' placeholder="50%"')}</td><td>${inp(`adj.${i}.reason`, a.reason, 'tzm-txt', 'text', ' placeholder="신규입사"')}</td>`
      + `<td><span class="tzm-adjst ${m.state}">${m.stateText}</span></td><td>${esc(m.group)}</td><td class="n">${m.send == null ? '' : m.send}</td>`
      + `<td><button type="button" class="hub-linkbtn" data-tzm="adj-del" data-i="${i}">삭제</button></td></tr>`;
  }).join('');
  const dirty = S.draft ? '<p class="tzm-warn">고친 내용은 [분배조정 저장]을 누르거나 아무 칸에서나 Enter를 눌러야 사람별 수량에 반영됩니다.</p>' : '';
  return `<section class="hub-card tzm-adjcard"><h3>분배조정<small>오늘(${esc(date)}) 적용 ${av.on}명</small></h3>
<p class="hub-muted">신규입사자나 영업센터 요청으로 일정 기간 분배 비율을 바꿀 사람을 넣습니다. 분배일이 기간 안이면 그 사람 인원 환산에 비율을 곱하고 그룹별 1인당 수량도 다시 계산합니다. 이름은 근태와 똑같이(예: (R_송내)홍길동), 하루만이면 시작일과 종료일을 같게, 지난 줄은 저절로 빠지니 지우지 않아도 됩니다.</p>
<div class="tzm-adjwrap"><table class="tzm-t"><thead><tr><th>이름</th><th>시작일</th><th>종료일</th><th>비율</th><th>사유</th><th>오늘 상태</th><th>그룹</th><th class="n">오늘 수량</th><th></th></tr></thead>
<tbody>${rows || '<tr><td colspan="9" class="hub-muted">줄이 없습니다. [줄 추가]를 눌러 넣어 주세요.</td></tr>'}</tbody></table></div>
<p><button type="button" class="hub-linkbtn" data-tzm="adj-add">줄 추가</button></p>
${dirty}${S.saveFrom === 'adj' ? saveMsgHtml(S) : ''}
<div class="tzm-btns"><button type="button" class="hub-btn" data-tzm="set-save" data-from="adj"${busy || S.folder !== 'ok' ? ' disabled' : ''}>분배조정 저장</button>${S.draft ? '<button type="button" class="hub-btn hub-btn-soft" data-tzm="set-undo">고친 것 버리기</button>' : ''}</div>
</section>`;
}

// ── 👥 그룹 바꾸기 (2026-12-18 사용자): 센터 주간 요청 글 → 톡이즈1~4 → 감시 프로그램이 CMS 15-14 코디 그룹 저장 ──
function grpState(S) { if (!S.grp) S.grp = { open: false, text: '', edits: {}, added: [], pending: null }; return S.grp; }
/** 표 모델(순수): 지금 그룹 = 오전 데이터와 감시 프로그램이 새로 읽은 것 중 새것 */
export function grpModel(S) {
  const G = grpState(S), f = S.files || {};
  const people = tzgCurrent(f.data, f.grp);
  const codi = (f.data && f.data.cms && f.data.cms.codi) || [];
  const parsed = tzgParse(G.text);
  const m = tzgRows({ people, codi, parsed, edits: G.edits, added: G.added });
  const fresh = f.grp && f.grp.current && +f.grp.at > +((f.data && f.data.at) || 0);
  return { ...m, parsed, codi, people, nowAt: fresh ? +f.grp.at : f.data && f.data.at, nowFrom: fresh ? 'CMS에서 새로 읽음' : '오전 [불러오기]' };
}
function groupsHtml(S, busy) {
  const G = grpState(S), m = grpModel(S), st = S.files.grp;
  const pend = !!G.pending && (!st || st.reqAt !== G.pending || st.state === 'running');
  const off = busy || pend || S.folder !== 'ok';
  const opt = (sel) => ['톡이즈1', '톡이즈2', '톡이즈3', '톡이즈4', ''].map(g => `<option value="${g}"${g === sel ? ' selected' : ''}>${g || '그룹 없음'}</option>`).join('');
  const read = G.text.trim()
    ? (m.parsed.found.length ? `<p class="hub-muted">읽은 구간: ${m.parsed.found.map(esc).join(', ')}${m.parsed.rest ? ` · 「나머지」 → ${m.parsed.rest}` : ' · 「나머지」 없음(글에 없는 사람은 지금 그룹 그대로)'}</p>` : '<p class="tzm-warn">상위권(…)·중위권(…)·하위권(…)·하위전담(…) 꼴을 찾지 못했습니다.</p>')
    : '';
  const warn = (m.unknown.length ? `<p class="tzm-band bad">이름을 못 찾았습니다: ${m.unknown.map(esc).join(', ')}. 글을 고치거나 아래에서 직접 추가해 주세요. 이대로는 저장할 수 없습니다.</p>` : '')
    + (m.dup.length ? `<p class="tzm-band bad">두 구간에 들어간 이름: ${m.dup.map(esc).join(', ')}(뒤 구간으로 잡았습니다). 드롭다운으로 확인해 주세요.</p>` : '')
    + (!m.counts['톡이즈4'] ? '<p class="tzm-band bad">톡이즈4(하위전담)가 0명입니다. 이대로면 틱톡처럼 톡이즈4로만 가는 로직의 DB가 아무에게도 나가지 않습니다. 하위전담 두 분을 톡이즈4로 넣어 주세요.</p>' : '');
  const rows = m.rows.map(r => {
    const ch = r.to !== r.from;
    return `<tr${ch ? ' class="tzg-chg"' : ''}><td>${esc(r.name)}</td><td>${esc(r.from || '그룹 없음')}</td><td>${r.fixed ? `${esc(r.to)} <span class="hub-muted">고정</span>` : `<select class="tzg-sel${r.edited ? ' tzm-edited' : ''}" data-tzg-to="${r.key}">${opt(r.to)}</select>`}</td><td>${ch ? '<span class="tzm-chg">바뀜</span>' : ''}</td></tr>`;
  }).join('');
  const c = m.counts;
  const sum = `<p><strong>바뀌는 사람 ${m.changed}명</strong> · 톡이즈1 ${c['톡이즈1']}명 · 톡이즈2 ${c['톡이즈2']}명 · 톡이즈3 ${c['톡이즈3']}명 · 톡이즈4 ${c['톡이즈4']}명${c[''] ? ` · 그룹 없음 ${c['']}명` : ''}</p>`;
  const inG = new Set(m.rows.map(r => +r.key));
  S.tzgNames = m.codi.filter(x => !inG.has(+x.key)).map(x => x.name).sort((a, b) => a.localeCompare(b, 'ko'));   // 추가 칸 아래 목록(pick*)
  let stat = '';
  if (pend) stat = '<p class="tzm-band">⏳ 감시 프로그램이 CMS에서 처리하는 중입니다(10초 안에 시작).</p>';
  else if (st && st.reqAt === G.last) {
    if (st.state === 'error') stat = `<p class="tzm-band bad">${esc(st.error)}</p>`;
    else if (st.saved) stat = `<p class="tzm-band ok">${esc(hhmmOf(st.at))} CMS 코디 그룹을 저장했습니다(${(st.changes || []).length}명 바뀜, 다시 읽어 확인). 오늘 오전 분배 계산에 쓰려면 [불러오기]를 다시 눌러 주세요.</p>`;
    else stat = `<p class="tzm-band ok">${esc(hhmmOf(st.at))} CMS 기준 확인: 저장하면 ${(st.changes || []).length}명이 바뀝니다${(st.changes || []).length ? ': ' + st.changes.map(x => `${esc(x.name)} ${esc(x.from || '없음')}→${esc(x.to || '없음')}`).join(', ') : ''}.</p>`;
  }
  return `<section class="hub-card"><details class="tzm-fold" data-tzg-fold${G.open ? ' open' : ''}><summary>👥 그룹 바꾸기(톡이즈1~4)</summary>
<p class="hub-muted">센터 주간 요청 글을 붙여 넣으면 상위권 → 톡이즈1, 중위권 → 톡이즈2, 하위권 → 톡이즈3, 하위전담 → 톡이즈4로 읽습니다. 「나머지」는 지금 톡이즈 그룹에 있는데 글에 이름이 없는 사람입니다(톡이즈4는 하위전담 김병준·조은혜로 고정이라, 글에 다른 구간으로 적혀 있어도 바뀌지 않습니다). 드롭다운으로 고칠 수 있습니다.</p>
<textarea class="tzg-text" data-tzg-text rows="6" placeholder="상위권(…)&#10;중위권(나머지)&#10;하위권(…)&#10;하위전담(…)">${esc(G.text)}</textarea>
${read}${warn}
<p class="hub-muted">「지금」 기준: ${esc(m.nowFrom)} ${m.nowAt ? esc(hhmmOf(m.nowAt)) : ''}. 저장할 때 감시 프로그램이 CMS 그룹을 다시 읽어 이것과 다르면 저장하지 않습니다.</p>
${sum}
<table class="tzm-t"><thead><tr><th>이름</th><th>지금</th><th>바꿀 그룹</th><th></th></tr></thead><tbody>${rows}</tbody></table>
<div class="tzm-line"><input class="tzm-txt" data-pick="1" data-tzg-add autocomplete="off" placeholder="그룹 밖 사람 추가(이름 일부를 쳐서 고르기)"><span class="hub-muted">고르면 톡이즈2로 들어갑니다(드롭다운으로 바꿀 수 있음)</span></div>
${stat}
<div class="tzm-btns"><button type="button" class="hub-btn hub-btn-soft" data-tzm="tzg-check"${off ? ' disabled' : ''}>확인만(저장 안 함)</button>
<button type="button" class="hub-btn" data-tzm="tzg-save"${off || !m.changed || m.unknown.length ? ' disabled' : ''}>CMS에 저장</button>
${G.text || Object.keys(G.edits).length || G.added.length ? '<button type="button" class="hub-btn hub-btn-soft" data-tzm="tzg-reset">글·고친 것 지우기</button>' : ''}</div>
</details></section>`;
}

async function grpSend(S, save) {
  const G = grpState(S), m = grpModel(S);
  if (save) {
    if (!m.changed || m.unknown.length) return;
    const list = m.rows.filter(r => r.to !== r.from).map(r => `  ${r.name}: ${r.from || '그룹 없음'} → ${r.to || '그룹 없음'}`).join('\n');
    if (!confirm(`CMS 15-14 톡이즈 코디 그룹을 바꿉니다. 바뀌는 사람 ${m.changed}명\n${list}\n\n톡이즈1 ${m.counts['톡이즈1']} · 톡이즈2 ${m.counts['톡이즈2']} · 톡이즈3 ${m.counts['톡이즈3']} · 톡이즈4 ${m.counts['톡이즈4']}명\n진행하시겠습니까?`)) return;
  }
  if (!S.root) { await reload(S); if (!S.root) { S.readErr = '공용폴더가 연결돼 있지 않습니다'; draw(S); return; } }
  if (!(await fs.askWrite(S.root.handle))) { S.readErr = '공용폴더 쓰기 허용이 필요합니다. [공용폴더 허용]을 눌러 주세요'; draw(S); return; }
  const acc = auth.current();
  const req = { at: Date.now(), by: acc ? acc.id : '', save: !!save, ...tzgRequest(m.rows) };
  try { await fs.writeText(S.root.handle, bridge(TZG_FILES.req), JSON.stringify(req)); }
  catch (e) { S.readErr = '요청 파일을 쓰지 못했습니다: ' + (e && e.message ? e.message : e); draw(S); return; }
  log(MENU, save ? '그룹 저장' : '그룹 확인', `${m.changed}명 바뀜`);
  G.pending = req.at; G.last = req.at;
  draw(S);
  clearInterval(G.poll);
  let n = 0;
  G.poll = setInterval(async () => {
    if (!S.box.isConnected || ++n > POLL_MAX) { clearInterval(G.poll); G.pending = null; return; }
    let st = null;
    try { st = await readJson(S.root.handle, bridge(TZG_FILES.status)); } catch (e) { st = null; }
    if (!st || st.reqAt !== req.at || st.state === 'running') return;
    clearInterval(G.poll);
    S.files.grp = st; G.pending = null;
    if (st.saved) { G.edits = {}; G.added = []; }
    if (!editing(S)) draw(S); else S.grpDirty = true;
  }, POLL_MS);
}

function compute(S, { today = localDay(), now = Date.now(), manual = tzmManual(today), saved = tzmLastSave(today) } = {}) {
  const f = S.files || {};
  const v = tzmView({ data: f.data, settings: f.settings, manual, status: f.status, saved, confirm: f.confirm, today, now, draftAdjust: S.draft ? S.draft.adjust : null });
  const pending = !!S.pending && (!f.status || f.status.reqAt !== S.pending.at || f.status.state === 'running');
  return { v, busy: v.busy || pending };
}

/** 화면 전체 HTML(순수 — DOM 없이 그림). draw와 시험·미리 보기가 같이 쓴다 */
export function pageHtml(S, opts) {
  const { v, busy } = compute(S, opts);
  const now = (opts && opts.now) || Date.now();
  return { v, html: `<div class="tzm">${headHtml(S, v, busy)}${todayHtml(v)}${weightsHtml(v)}${adjustHtml(S, v, busy)}${peopleHtml(v, busy)}${actionsHtml(S, v, busy)}${resultHtml(S, v, busy)}${topupHtml(S, topupView(S, v.today, now), busy, now)}${groupsHtml(S, busy)}${settingsHtml(S, busy)}</div>` };
}

function draw(S) {
  if (!S.box.isConnected && S.drawn) return;
  pickClose(S);   // 다시 그리면 이름 칸이 새로 생기므로 목록도 닫는다
  const { v, html } = pageHtml(S);
  S.view = v;
  S.box.innerHTML = html;
  S.drawn = true;
}

/** 다시 그린 뒤에도 커서가 있던 칸(data-set·data-tzm-send)에 그대로 둔다 */
function drawKeepFocus(S) {
  const a = document.activeElement;
  const sel = a && S.box.contains(a) && a.dataset ? (a.dataset.set ? `[data-set="${a.dataset.set}"]` : a.dataset.tzmSend ? `[data-tzm-send="${CSS.escape(a.dataset.tzmSend)}"]` : a.matches('[data-tzg-text]') ? '[data-tzg-text]' : null) : null;
  const caret = a && a.matches && a.matches('[data-tzg-text]') ? [a.selectionStart, a.selectionEnd] : null;
  draw(S);
  const n = sel && S.box.querySelector(sel);
  if (n) { n.focus(); if (caret) n.setSelectionRange(caret[0], caret[1]); }
}

const editing = S => { const a = document.activeElement; return !!a && S.box.contains(a) && (a.tagName === 'INPUT' || a.tagName === 'TEXTAREA' || a.tagName === 'SELECT'); };

// ── 요청 ──
function weightChanges(v) {
  return v.weights.map(w => {
    const ch = w.groups.filter(g => g.changed).map(g => `${g.name} ${f1(g.now)}→${f1(g.want)}`);
    return ch.length ? `  ${w.label}: ${ch.join(', ')}` : `  ${w.label}: 그대로`;
  }).join('\n');
}
function holdWhere(st) {
  if (!st) return null;
  if (st.hold && st.hold.from) return `${st.hold.from} ~ ${st.hold.to}`;
  if (st.from) return `${st.from} ~ ${st.to}`;
  return null;
}

/** 버튼 누름 → 확인 창 글(null이면 묻지 않음) */
const spillLine = v => ((v.solo || []).length
  ? v.solo.map(l => `- 순차 분배 전에 「${l.logic}」 로직만 먼저: ${l.give.map(g => `${g.name} ${g.n}건`).join(', ')}. 대상자 한도를 (받은 수 + 이 수)로 맞춰 돌린 뒤 한도를 계획대로 되돌립니다${l.give.some(g => g.extra && g.n > 0) ? '(평소 수량에 더해 틱톡을 받는 사람은 계획 + 실제로 받은 수)' : ''}.\n`).join('')
  : '');
export function confirmText(mode, v, S) {
  const n = v.totals.people, sum = v.totals.send;
  if (mode === 'save') {
    return `CMS 15-14 톡이즈에 아래 값을 저장합니다.\n`
      + `- 코디 관리 당일 최대 수량: ${n}명에게 합계 ${sum}건. 명단 밖 코디는 0, 모든 코디는 「사용」으로 바꿉니다.\n`
      + `- 로직 그룹 가중치\n${weightChanges(v)}\n`
      + (v.hold ? `- 15-1 분배 보류: 톡이즈 유입일 ${clockOf(v.hold.cutoff, v.date)} 다음 분부터 지금까지(계획 ${v.hold.n}건)\n` : '')
      + spillLine(v)
      + `저장한 뒤 분배수량 전체조회를 합니다. 순차 분배는 아직 실행하지 않습니다.\n진행하시겠습니까?`;
  }
  if (mode === 'run') {
    return `CMS 15-14 톡이즈 순차 분배를 실행합니다.\n저장한 계획대로 ${n}명에게 총 ${sum}건, 실제로 DB가 나갑니다.\n`
      + spillLine(v)
      + (v.hold ? '실행이 성공하면 15-1 보류를 같은 조건으로 바로 풉니다.\n' : '')
      + '진행하시겠습니까?';
  }
  if (mode === 'force') {
    return `앞선 순차 분배 실행은 응답을 받지 못해 실행됐는지 알 수 없습니다.\n④ 1-2 결과에서 오늘 분배가 나가지 않은 것을 확인하셨습니까?\n`
      + `이미 나갔다면 다시 실행해도 당일 최대 수량 한도까지만 더 나갑니다.\n같은 계획(${n}명, 총 ${sum}건)으로 순차 분배를 다시 실행합니다. 실제로 DB가 나갈 수 있습니다.`;
  }
  if (mode === 'topup') {
    const p = topupView(S, v.today).preview;
    if (!p) return null;
    return `남은 DB ${p.left}건으로 ${p.short.length}명에게 최대 ${p.totalMiss}개를 더 나눕니다. 오후 몫 DB를 씁니다.\n보충 중에는 CMS에서 순차분배를 누르지 마세요.\n진행하시겠습니까?`;
  }
  if (mode === 'release') {
    const where = holdWhere(S.files.status);
    return `CMS 15-1 톡이즈 분배 보류를 풉니다.\n`
      + `유입일 ${where || '저장 때 건 조건'}에 맞는 보류 DB가 모두 풀립니다. 같은 시간대에 손으로 보류해 둔 톡이즈 DB도 함께 풀립니다.\n진행하시겠습니까?`;
  }
  return null;
}

async function sendRequest(S, mode, { force = false, check = false } = {}) {
  const v = S.view;
  if (!S.root) { await reload(S); if (!S.root) { S.readErr = '공용폴더가 연결돼 있지 않습니다'; draw(S); return; } }
  // 쓰기 허용은 누름 바로 안에서 다른 기다림보다 먼저
  const okWrite = await fs.askWrite(S.root.handle);
  if (!okWrite) { S.readErr = '공용폴더 쓰기 허용이 필요합니다. [공용폴더 허용]을 눌러 주세요'; draw(S); return; }
  const acc = auth.current();
  const req = tzmRequest(mode, v, { by: acc ? acc.id : '', at: Date.now(), force, check });
  try { await fs.writeText(S.root.handle, bridge(TZM_FILES.req), JSON.stringify(req)); }
  catch (e) { S.readErr = '요청 파일을 쓰지 못했습니다: ' + (e && e.message ? e.message : e); draw(S); return; }
  const what = check ? '덜 받은 사람 보기' : MODE_TEXT[mode] + (force ? '(다시 실행)' : '');
  const sum = mode === 'save' || mode === 'check' ? `${v.totals.people}명 ${v.totals.send}건 · 계획 ${v.planKey}` : mode === 'run' ? `계획 ${v.planKey}` : req.date;
  log(MENU, what, sum);
  S.pending = { at: req.at, mode, check };
  S.readErr = '';
  draw(S);
  poll(S, req.at);
}

function poll(S, at) {
  clearInterval(S.poll);
  let n = 0;
  S.poll = setInterval(async () => {
    if (!S.box.isConnected || ++n > POLL_MAX) { clearInterval(S.poll); if (S.pending && S.pending.at === at) S.pending = null; return; }
    let st = null;
    try { st = S.root ? await readJson(S.root.handle, bridge(TZM_FILES.status)) : null; } catch (e) { st = null; }
    if (!st || st.reqAt !== at) { if (!editing(S)) draw(S); return; }
    S.files.status = st;
    if (st.state === 'running') { if (!editing(S)) draw(S); return; }
    clearInterval(S.poll);
    if (S.pending && S.pending.at === at) S.pending = null;
    tzmRememberSave(st);
    await reload(S);   // 불러오기 뒤 데이터, 실행 뒤 결과를 새로 읽음
    S.files.status = st;
    draw(S);
  }, POLL_MS);
}

/** ④ [파일 열기]: 감시 프로그램이 받아 둔 1-2를 공용폴더에서 읽어 내려받는다. 브라우저는 탐색기·엑셀을 직접 못 열어서
 *  내려받은 파일을 크롬 아래 다운로드 표시에서 누르면 엑셀로 열린다(「이 유형의 파일 항상 열기」를 켜 두면 저절로 열림) */
async function open12(S) {
  const name = S.files.result && S.files.result.file;
  if (!name || !S.root) return;
  let buf = null;
  try { buf = await fs.readBytes(S.root.handle, TZM_DIR12 + name); }
  catch (e) { alert('1-2 파일을 읽지 못했습니다: ' + (e && e.message ? e.message : e)); return; }
  if (!buf) { alert(`공용폴더에 ${name} 파일이 없습니다. [다시 받기]를 눌러 주세요.`); return; }
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([buf], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' }));
  a.download = name;
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 5000);
  log(MENU, '1-2 파일 열기', name);
}

async function onClick(S, b) {
  const act = b.dataset.tzm;
  if (act === 'allow') {
    try {
      const r = await fs.getRoot();
      const ok = r ? await fs.askWrite(r.handle) : !!(await fs.connectRoot());
      if (!ok) S.readErr = '공용폴더를 허용하지 않았습니다';
    } catch (e) { S.readErr = e && e.message ? e.message : String(e); }
    await reload(S); draw(S); return;
  }
  if (act === 'reset') { tzmSetSend(b.dataset.name, ''); draw(S); return; }
  if (act === 'adj-add') { S.draft = draftOf(S); S.draft.adjust.push({ name: '', start: '', end: '', ratio: '', reason: '' }); S.setMsg = ''; draw(S); return; }
  if (act === 'adj-del') { S.draft = draftOf(S); S.draft.adjust.splice(+b.dataset.i, 1); S.setMsg = ''; draw(S); return; }
  if (act === 'set-undo') { S.draft = null; S.setErrors = []; S.setMsg = ''; draw(S); return; }
  if (act === 'set-save') { S.saveFrom = b.dataset.from || 'set'; return saveSettings(S); }
  if (act === 'reset-all') { tzmClearSend(); draw(S); return; }
  if (act === 'open12') return open12(S);
  if (act === 'tzg-check') return grpSend(S, false);
  if (act === 'tzg-save') return grpSend(S, true);
  if (act === 'tzg-reset') { const G = grpState(S); G.text = ''; G.edits = {}; G.added = []; draw(S); return; }
  const { v, busy } = compute(S);
  S.view = v;
  if (busy) return;
  if (act === 'load') return sendRequest(S, 'load');
  if (act === 'check') { if (v.canCheck) return sendRequest(S, 'check'); return; }
  if (act === 'save') { if (!v.canSave) return; if (!confirm(confirmText('save', v, S))) return; return sendRequest(S, 'save'); }
  if (act === 'run') { if (!v.canRun) return; if (!confirm(confirmText('run', v, S))) return; return sendRequest(S, 'run'); }
  if (act === 'force') {
    if (!v.canForce) return;
    if (!confirm(confirmText('force', v, S))) return;
    if (!confirm('정말 다시 실행하시겠습니까? 실제로 DB가 나갈 수 있습니다.')) return;
    return sendRequest(S, 'run', { force: true });
  }
  if (act === 'fetch12') return sendRequest(S, 'fetch12');
  if (act === 'topup-check' || act === 'topup' || act === 'restore') {
    const tv = topupView(S, v.today);
    if (act === 'topup-check') { if (tv.canCheck) return sendRequest(S, 'topup', { check: true }); return; }
    if (act === 'restore') { if (tv.canRestore) return sendRequest(S, 'restore'); return; }
    if (!tv.canRun || !confirm(confirmText('topup', v, S))) return;
    return sendRequest(S, 'topup');
  }
  if (act === 'release') { if (!v.canRelease) return; if (!confirm(confirmText('release', v, S))) return; return sendRequest(S, 'release'); }
}

function setPath(d, path, val) {
  const p = path.split('.');
  let o = d;
  if (p[0] === 'adj') o = d.adjust;
  else o = d.settings;
  const keys = p[0] === 'adj' ? p.slice(1) : p;
  for (let i = 0; i < keys.length - 1; i++) o = o[keys[i]];
  o[keys[keys.length - 1]] = val;
}

async function saveSettings(S) {
  const d = draftOf(S);
  const acc = auth.current();
  const res = tzmSettingsSave(d.settings, d.adjust, { by: acc ? acc.id : '', now: Date.now() });
  if (!res.ok) { S.setErrors = res.errors; S.setMsg = ''; draw(S); return; }
  if (!S.root || !(await fs.askWrite(S.root.handle))) { S.setErrors = ['공용폴더 쓰기 허용이 필요합니다. [공용폴더 허용]을 눌러 주세요']; draw(S); return; }
  try { await fs.writeText(S.root.handle, TZM_SETTINGS_PATH, JSON.stringify(res.file, null, 1)); }
  catch (e) { S.setErrors = ['설정 파일을 쓰지 못했습니다: ' + (e && e.message ? e.message : e)]; draw(S); return; }
  log(MENU, '기준값 저장', `분배조정 ${res.file.adjust.length}줄`);
  S.files.settings = res.file; S.draft = null; S.setErrors = []; S.setMsg = S.saveFrom === 'adj' ? '분배조정을 저장했습니다. 사람별 수량에 바로 씁니다.' : '기준값을 저장했습니다. 계산에 바로 씁니다.';
  draw(S);
}

// ── 분배조정 이름 고르기: 이름 칸 아래 목록. 친 글자가 이름 어디에 있든 걸린다(브라우저 기본 자동완성은 앞글자만 맞춤, 2026-12-17 사용자) ──
function pickClose(S) { if (S.pick) { S.pick.el.remove(); S.pick = null; } }
function pickOpen(S, input) {
  const list = tzmNameMatches((input.matches('[data-tzg-add]') ? S.tzgNames : S.adjNames) || [], input.value);
  if (!S.pick || S.pick.input !== input) {
    pickClose(S);
    const el = document.createElement('ul');
    el.className = 'tzm-pick';
    el.setAttribute('role', 'listbox');
    // 누르는 동안 칸에서 포커스가 빠지지 않게(빠지면 목록이 닫혀 클릭이 안 먹음)
    el.addEventListener('mousedown', e => { e.preventDefault(); const li = e.target.closest('li[data-name]'); if (li) pickChoose(S, li.dataset.name); });
    S.box.appendChild(el);
    S.pick = { el, input, at: 0, list: [] };
  }
  const P = S.pick;
  P.list = list; P.at = Math.min(P.at, Math.max(0, list.length - 1));
  P.el.innerHTML = list.length
    ? list.map((n, i) => `<li data-name="${esc(n)}" role="option"${i === P.at ? ' class="on"' : ''}>${esc(n)}</li>`).join('')
    : '<li class="tzm-pick-none">맞는 이름이 없습니다</li>';
  const r = input.getBoundingClientRect();
  Object.assign(P.el.style, { left: r.left + 'px', top: (r.bottom + 2) + 'px', minWidth: Math.max(r.width, 180) + 'px' });
  const on = P.el.querySelector('li.on');
  if (on && on.scrollIntoView) on.scrollIntoView({ block: 'nearest' });
}
function pickChoose(S, name) {
  const P = S.pick;
  if (!P) return;
  if (P.input.matches('[data-tzg-add]')) {   // 👥 그룹 밖 사람 추가
    const G = grpState(S), hit = (grpModel(S).codi || []).find(c => c.name === name);
    if (hit && !G.added.includes(+hit.key)) G.added.push(+hit.key);
    pickClose(S); draw(S); return;
  }
  const path = P.input.dataset.set;
  S.draft = draftOf(S);
  setPath(S.draft, path, name);
  S.setMsg = '';
  pickClose(S);
  draw(S);   // 오늘 상태·그룹·오늘 수량을 바로 보이고, 같은 줄 시작일로 넘어간다
  const next = S.box.querySelector(`[data-set="${path.replace(/name$/, 'start')}"]`);
  if (next) next.focus();
}

function wire(S) {
  S.box.addEventListener('focusin', e => { const t = e.target; if (t.matches && t.matches('[data-pick]')) pickOpen(S, t); });
  S.box.addEventListener('focusout', e => { if (S.pick && e.target === S.pick.input) pickClose(S); });
  S.box.addEventListener('keydown', e => {
    const P = S.pick;
    if (e.isComposing) return;
    // 분배조정 칸에서 Enter = [분배조정 저장](12-18 사용자). 이름 고르기 목록이 떠 있으면 먼저 이름을 고른다
    const t = e.target;
    if (e.key === 'Enter' && t.matches && t.matches('[data-set^="adj."]') && !(P && P.input === t && P.list.length)) {
      e.preventDefault();
      const btn = S.box.querySelector('[data-tzm="set-save"][data-from="adj"]');
      if (btn && !btn.disabled) { if (S.pick) pickClose(S); btn.click(); }
      return;
    }
    if (!P || t !== P.input) return;
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault();
      if (P.list.length) { P.at = (P.at + (e.key === 'ArrowDown' ? 1 : -1) + P.list.length) % P.list.length; pickOpen(S, P.input); }
    } else if (e.key === 'Enter') {
      if (P.list.length) { e.preventDefault(); pickChoose(S, P.list[P.at]); }
    } else if (e.key === 'Escape') pickClose(S);
  });
  // 목록은 화면에 고정된 자리라 스크롤하면 닫는다
  window.addEventListener('scroll', e => { if (S.pick && !(S.pick.el.contains && S.pick.el.contains(e.target))) pickClose(S); }, true);
  S.box.addEventListener('input', e => {
    const t = e.target;
    if (t.matches && t.matches('[data-tzg-add]')) { if (S.pick) S.pick.at = 0; pickOpen(S, t); return; }
    if (t.matches && t.matches('[data-tzg-text]')) { grpState(S).text = t.value; clearTimeout(S.grpT); S.grpT = setTimeout(() => drawKeepFocus(S), 300); return; }
    if (!t.matches || !t.matches('[data-set]')) return;
    S.draft = draftOf(S);
    setPath(S.draft, t.dataset.set, t.type === 'checkbox' ? t.checked : t.value);
    S.setMsg = '';
    if (t.matches('[data-pick]')) { if (S.pick) S.pick.at = 0; pickOpen(S, t); }
  });
  // details 열림은 다시 그려도 그대로(toggle은 거품이 안 일어 잡기 단계에서)
  S.box.addEventListener('toggle', e => { if (e.target.matches && e.target.matches('[data-tzm-fold]')) S.setOpen = e.target.open; if (e.target.matches && e.target.matches('[data-tzg-fold]')) grpState(S).open = e.target.open; }, true);
  S.box.addEventListener('click', e => {
    const b = e.target.closest && e.target.closest('[data-tzm]');
    if (!b || b.disabled || !S.box.contains(b)) return;
    onClick(S, b).catch(err => { console.error(err); S.readErr = err && err.message ? err.message : String(err); draw(S); });
  });
  S.box.addEventListener('change', e => {
    const t = e.target;
    if (t.matches && t.matches('[data-set^="adj."]')) { setTimeout(() => drawKeepFocus(S), 0); return; }   // ③ 미리보기를 바로(12-17). 포커스가 옮겨 간 칸은 그대로
    if (t.matches && t.matches('[data-tzg-to]')) { grpState(S).edits[t.dataset.tzgTo] = t.value; draw(S); return; }
    if (t.matches && t.matches('[data-tzm-send]')) { tzmSetSend(t.dataset.tzmSend, t.value); draw(S); }
    else if (t.matches && t.matches('[data-tzm-slack]')) { tzmSetSlack(t.value); draw(S); }
  });
}

/** 셸이 메뉴를 열 때 부른다. view = 새 상자, m = 열기 시간 재기 */
export async function render(box, { m } = {}) {
  await ensureCss();
  const S = { box, root: null, folder: 'ok', files: {}, readErr: '', pending: null, poll: 0, timer: 0, view: null, drawn: false, draft: null, setOpen: false, setErrors: [], setMsg: '' };
  box.innerHTML = '<div class="tzm"><section class="hub-card"><h2>톡이즈 오전 분배</h2><p class="hub-muted">불러오는 중입니다.</p></section></div>';
  wire(S);
  await reload(S);
  draw(S);
  if (m && m.done) m.done();
  S.timer = setInterval(async () => {
    if (!box.isConnected) { clearInterval(S.timer); clearInterval(S.poll); return; }
    await reload(S);
    if (!editing(S)) draw(S);
  }, REFRESH_MS);
}
