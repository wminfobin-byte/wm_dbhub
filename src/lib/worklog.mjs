// 이 파일이 하는 일: 작업 기록 규칙(설계 7장). 한 줄 = {at, user, menu, action, summary}.
//   summary에는 날짜·회차·건수·금액·정해진 글만 넣는다. 고객 이름·전화번호·직원 이름을 넣지 않는다.
//   목표 도구가 공용폴더에 쓴 파일은 경로 끝 이름만 보고 종류를 정한다(요청 본문은 보지 않는다).
// 읽고 쓰는 저장소 키: 없음(순수) / 부르는 감시 프로그램 파일: 없음(요청 파일 이름만 안다)

export const LOG_DIR = '00_2023년 이전자료/10000_고객사업팀/00 DB_분배/_자동백업/작업기록';
export const ACTIONS = ['로그인', '계정 바꿈', '결과 파일', '보고 복사', '보고 발송', '목표 공유', '분배방 요청', '톡이즈 요청',
  '15-1 불러오기', '스케줄 추가', '스케줄 고침', '스케줄 지움', '설정 올리기', '데이터 동기화', '특수매체 갱신', '데이터 올리기'];

const PHONE = /\d{2,3}-?\d{3,4}-?\d{4}/g;
export const sanitizeSummary = s => String(s == null ? '' : s).replace(PHONE, '***').slice(0, 120);

export const entry = ({ at, user, menu, action, summary }) => ({ at, user, menu: String(menu || ''), action: String(action || ''), summary: sanitizeSummary(summary) });

const pad = n => String(n).padStart(2, '0');
export const dayOf = t => { const d = new Date(t); return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()); };
export const fileName = (at, user) => dayOf(at) + '_' + user + '.jsonl';

export function classifyWrite(relPath) {
  const parts = String(relPath || '').split(/[\\/]+/).filter(Boolean);
  const name = parts[parts.length - 1] || '';
  if (!name) return null;
  const is = (action, summary = '') => ({ action, summary });
  if (name === '일일목표_설정.json') return is('설정 올리기');
  if (name === '목표공유_요청.json') return is('목표 공유');
  if (name === '현황판저장_요청.json') return is('5-4 현황판 작성');
  if (/^보고발송_요청_.*\.json$/.test(name)) return is('보고 발송');
  if (name === '유입DB_요청.json') return is('15-1 불러오기');
  if (name === '1. WM 특수매체 광고비 단가.xlsx') return is('특수매체 갱신');
  if (/\.xlsx$/i.test(name)) {
    if (parts.includes('_자동백업')) return null; // 덮어쓰기 전 백업 복사
    const m = name.match(/\d{4}-\d{2}-\d{2}|\d{6}/);
    return is('결과 파일', m ? m[0] : '');
  }
  return null;
}

export function filterLogs(list, { from, to, user, action } = {}) {
  return (list || []).filter(e => {
    const d = dayOf(e.at);
    return (!from || d >= from) && (!to || d <= to) && (!user || e.user === user) && (!action || e.action === action);
  }).sort((a, b) => a.at - b.at);
}

export function parseJsonl(text) {
  const out = [];
  for (const line of String(text || '').split('\n')) {
    if (!line.trim()) continue;
    try { out.push(JSON.parse(line)); } catch (e) { /* 깨진 줄 건너뜀 */ }
  }
  return out;
}

// from~to(YYYY-MM-DD) 사이 날짜 목록
export function daysBetween(from, to) {
  const out = [];
  const d = new Date(from + 'T00:00:00'), end = new Date(to + 'T00:00:00');
  for (let i = 0; d <= end && i < 400; i++) { out.push(dayOf(d.getTime())); d.setDate(d.getDate() + 1); }
  return out;
}
