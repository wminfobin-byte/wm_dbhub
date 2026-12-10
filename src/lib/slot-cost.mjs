// 이 파일이 하는 일: 부킹 슬롯 광고비 계산 하나(차주 예상 입력 칸·부킹 파일 반영·목표 도구 슬롯이 모두 씀).
//   무상 = 그날 정가 × 50%(토·일·공휴일이면 주말 정가, 2026-12-10 사용자 결정), 정가 × 70%, 미판 = 칸 금액(없으면 정가 × (1 − N%)), 특수 = 직접 넣은 원금.
//   대행비를 빼면 광고비(만원) = round(원금 × 대행비 ÷ 10,000). 옛 예상 엔진 bkAdCost와 같은 값.
// 읽고 쓰는 저장소 키: 없음 / 부르는 감시 프로그램 파일: 없음

export const RATES = { list: 0.7, free: 0.5, agency: { tb: 0.8, sp: 0.85 } };

// 이 PC에 부킹 파일 정가표가 없을 때 쓰는 기본 정가표(원). 2026 네이버 부킹 현황 파일(월별 부킹현황·스페셜DA, 2026-11-27 추출)과 같다.
//   0은 앞 슬롯에 묶인 시간(타임보드 0시 = 00~03:59·4시 = 04~07:59, 스페셜 0·2·4시 = 두 시간). 정가가 바뀌면 부킹 파일 정가표가 먼저 쓰인다.
export const DEFAULT_CARD_YEAR = '2026';
export const DEFAULT_CARDS = {
  tb: { weekday: [9000000,0,0,0,7000000,0,0,0,12000000,23000000,26000000,24000000,19000000,24000000,25000000,25000000,25000000,22000000,12000000,9000000,9000000,9000000,8000000,7000000], weekend: [7000000,0,0,0,4000000,0,0,0,3000000,5000000,6000000,6000000,6000000,7000000,7000000,7000000,7000000,7000000,6000000,6000000,6000000,6000000,6000000,5000000] },
  sp: { weekday: [24000000,0,11000000,0,13000000,0,15000000,21000000,24000000,26000000,18000000,19000000,29000000,28000000,28000000,29000000,29000000,30000000,19000000,19000000,29000000,30000000,26000000,21000000], weekend: [24000000,0,11000000,0,13000000,0,15000000,21000000,24000000,26000000,18000000,19000000,29000000,28000000,28000000,29000000,29000000,30000000,19000000,19000000,29000000,30000000,26000000,21000000] },
};

/** card = {weekday:[24], weekend:[24]} (주말 칸이 없던 시간은 읽을 때 평일 값으로 채움). 없으면 0 */
export function dayListPrice(card, hour, isHol) {
  if (!card) return 0;
  const wk = card.weekday?.[hour], we = card.weekend?.[hour];
  const v = isHol && typeof we === 'number' && we > 0 ? we : wk; // 주말 칸이 비거나 0이면 그 시간 평일 정가
  return typeof v === 'number' && v > 0 ? v : 0;
}

/** 그 날짜 달의 정가표, 없으면 가장 가까운 앞 달(실제 스페셜DA 시트는 몇 달 전에 끝남, QA T2 I-2). rates = {ym: card} */
export function cardFor(rates, date) {
  const ym = String(date || '').slice(0, 7);
  if (!rates || !ym) return { card: null, ym: null };
  if (rates[ym]) return { card: rates[ym], ym };
  const prev = Object.keys(rates).filter(k => k < ym).sort().pop();
  return prev ? { card: rates[prev], ym: prev } : { card: null, ym: null };
}

const n = v => (v === '' || v == null ? NaN : Number(v));
const pos = v => Number.isFinite(n(v)) && n(v) > 0;
const pctOk = v => Number.isFinite(n(v)) && n(v) > 0 && n(v) < 100;

// 반올림 전 원금(원). 엔진 bkAdCost처럼 반올림은 광고비에서 한 번만
function rawCost(bk) {
  if (!bk) return null;
  switch (bk.cls) {
    case '정가': return pos(bk.listPrice) ? n(bk.listPrice) * RATES.list : null;
    case '미판':
      if (pos(bk.cellAmount)) return n(bk.cellAmount);
      return pos(bk.listPrice) && pctOk(bk.discountPct) ? n(bk.listPrice) * (1 - n(bk.discountPct) / 100) : null;
    case '무상': return pos(bk.listPrice) ? n(bk.listPrice) * RATES.free : null;
    case '특수': return pos(bk.manualMan) ? n(bk.manualMan) * 10000 : null;
    default: return null;
  }
}

/** 대행비 전 원금(원) 또는 null */
export function baseCost(bk) { const c = rawCost(bk); return c == null ? null : Math.round(c); }

/** 대행비를 뺀 광고비(만원) 또는 null. kind = 'tb' | 'sp' */
export function adCostMan(bk, kind, agency = RATES.agency) {
  const c = rawCost(bk);
  return c == null ? null : Math.round(c * agency[kind] / 10000);
}

const man = won => (Math.round(won / 1000) / 10).toLocaleString('ko-KR') + '만';
const pct = r => Math.round(r * 100) + '%';

/** 입력 칸 아래 계산 미리보기 글 */
export function costPreview(bk, kind, agency = RATES.agency) {
  const c = rawCost(bk);
  if (c == null) {
    if (bk && bk.cls === '특수') return '특수는 원금(만원)을 넣어 주세요.';
    if (bk && bk.cls === '미판' && (pos(bk.listPrice) || !pctOk(bk.discountPct))) return '미판 % 또는 칸 금액을 넣어 주세요.';
    return '정가표에 이 시간 정가가 없습니다. 정가 칸에 넣어 주세요.';
  }
  let head;
  if (bk.cls === '정가') head = '정가 ' + man(n(bk.listPrice)) + ' × ' + pct(RATES.list) + ' = ' + man(c);
  else if (bk.cls === '무상') head = '그날 정가 ' + man(n(bk.listPrice)) + ' × ' + pct(RATES.free) + ' = ' + man(c);
  else if (bk.cls === '미판') head = pos(bk.cellAmount) ? '미판 칸 ' + man(c) : '정가 ' + man(n(bk.listPrice)) + ' × ' + (100 - n(bk.discountPct)) + '% = ' + man(c);
  else head = '직접 넣은 원금 ' + man(c);
  return head + ' → 대행비 빼고(× ' + agency[kind] + ') ' + adCostMan(bk, kind, agency).toLocaleString('ko-KR') + '만';
}
