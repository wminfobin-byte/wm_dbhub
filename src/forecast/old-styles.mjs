// 이 파일이 하는 일: 옛 DB 예상 공유 HTML에 붙어 있던 인라인 style 글자를 알아보고 허브 클래스로 바꾸는 대응표.
//   여기 # 색 글자는 "옛 화면이 쓰던 글자를 알아보는 열쇠"일 뿐 화면에 내보내지 않는다(톤 검사는 이 파일의 # 규칙만 뺀다).
//   옛 코드가 새 style을 쓰면 sanitizeShare가 unknown으로 알려 주고 테스트가 잡는다.
// 읽고 쓰는 저장소 키: 없음 / 부르는 감시 프로그램 파일: 없음
export const OLD_STYLE_CLASS = {
  'color:#1a237e;': 'fc-em',
  'color:#666;font-size:0.82rem;': 'fc-subtxt',
  'font-size:0.72rem;color:#999;': 'fc-subtxt',
  'color:#2e7d32;': 'fc-ok',
  'color:#7b1fa2;': 'fc-tz',
  'color:#e53935;': 'fc-bad',
  'color:var(--red);font-size:0.65rem;': 'fc-cutmark',
  'margin-top:12px;': 'fc-mt',
  'overflow-x:auto;': 'fc-scroll',
  'background:#e8eaf6;font-weight:700;': 'fc-sum',
  'background:#e8f5e9;font-weight:700;': 'fc-sum-ok',
  'font-weight:700;background:#f5f6fa;': 'fc-sum-plain',
  'font-weight:600;background:#fff3e0;color:#e65100;': 'fc-cost',
  'grid-template-columns:repeat(4,1fr);': 'fc-k4',
  'grid-template-columns:repeat(3,1fr);': 'fc-k3',
  'display:flex;gap:12px;margin-bottom:12px;font-size:0.78rem;color:#666;': 'fc-ttlegend',
  // 시간표 범례의 TB·SP 표시(요소에 이미 tt-tb·tt-sp 클래스가 있어 모양은 그쪽에서)
  'display:inline-block;background:#e3f2fd;color:#1565c0;padding:2px 6px;border-radius:6px;font-size:0.7rem;font-weight:700;': '',
  'display:inline-block;background:#e8f5e9;color:#2e7d32;padding:2px 6px;border-radius:6px;font-size:0.7rem;font-weight:700;': '',
};
