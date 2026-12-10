// 이 파일이 하는 일: 옛 DB 예상 공유·차주 예상·근무현황 HTML에 붙어 있던 인라인 style 글자를 알아보고 허브 클래스로 바꾸는 대응표.
//   여기 # 색 글자는 "옛 화면이 쓰던 글자를 알아보는 열쇠"일 뿐 화면에 내보내지 않는다(톤 검사는 이 파일의 # 규칙만 뺀다).
//   옛 코드가 새 style을 쓰면 sanitizeOld(sanitize.mjs)가 unknown으로 알려 주고 테스트가 잡는다.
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

  // ===== 차주 예상 상자(3단계) =====
  '': '',
  'font-size:0.8rem;': '',
  'padding:2px 4px;': '',
  'display:none;': 'fc-hide',
  'opacity:0.5;': 'fc-dim',
  'font-weight:600;': 'fc-b',
  'color:#999;': 'fc-muted',
  'color:#888;': 'fc-muted',
  'color:#ccc;': 'fc-faint',
  'color:#e65100;': 'fc-warnc',
  'margin-top:4px;': 'fc-mt4',
  'margin-top:6px;': 'fc-mt4',
  'text-align:center;color:#999;': 'fc-muted fc-center',
  'text-decoration:underline dotted;': 'fc-dotted',
  'font-weight:400;color:#666;': 'fc-muted',
  'font-weight:600;color:#666;': 'fc-muted fc-b',
  'font-weight:600;color:#2e7d32;': 'fc-ok fc-b',
  'font-weight:600;color:#c62828;': 'fc-bad fc-b',
  'font-size:0.8rem;color:#666;': 'fc-subtxt',
  'font-size:0.8rem;color:#666;margin-bottom:8px;': 'fc-subtxt fc-mb',
  'font-size:0.8rem;color:#555;margin-bottom:6px;': 'fc-subtxt fc-mb',
  'font-size:0.75rem;color:#888;align-self:center;': 'fc-subtxt',
  'font-size:0.78rem;color:#666;line-height:1.5;padding:6px 2px;': 'fc-subtxt',
  'font-size:0.7rem;opacity:0.85;': 'fc-seg-sub',
  'color:#d84315;font-size:0.72rem;': 'fc-warnc fc-small',
  'color:#c62828;font-size:0.62rem;font-weight:700;': 'fc-bad fc-small fc-b',
  'font-size:0.74rem;width:auto;': 'fc-tsmall',
  'font-size:0.76rem;width:auto;': 'fc-tsmall',
  // 입력칸
  'width:45px;padding:2px;border:1px solid #ddd;border-radius:3px;text-align:center;': 'fc-in fc-in-xs fc-center',
  'width:56px;padding:2px 4px;border:1px solid #ddd;border-radius:4px;text-align:right;': 'fc-in fc-in-sm',
  'width:80px;padding:5px 7px;border:1px solid #ddd;border-radius:6px;font-size:0.85rem;text-align:right;': 'fc-in fc-in-md',
  // 줄 맞춤
  'display:flex;gap:8px;margin-top:6px;flex-wrap:wrap;': 'fc-flexrow fc-mt4',
  'margin-top:6px;display:flex;flex-wrap:wrap;align-items:center;gap:8px;': 'fc-flexrow fc-mt4',
  'margin:6px 0;display:flex;gap:8px;flex-wrap:wrap;align-items:center;': 'fc-flexrow fc-mt4',
  // 주간 보정 상자(예상 기간 아래)
  'display:inline-block;background:#e8eaf6;color:#1a237e;padding:2px 8px;border-radius:10px;font-size:0.75rem;font-weight:600;': 'fc-chip',
  'margin-top:8px;border:1px solid #c5cae9;background:#f5f7ff;border-radius:8px;padding:10px 12px;font-size:0.8rem;color:#333;': 'fc-panel',
  'font-weight:700;color:#1a237e;margin-bottom:4px;': 'fc-panel-h',
  'cursor:pointer;font-weight:600;': 'fc-b',
  'font-size:0.76rem;padding:3px 10px;background:#fff;border:1px solid #9fa8da;color:#1a237e;cursor:pointer;': 'fc-file',
  'font-size:0.78rem;padding:5px 12px;cursor:pointer;border:2px dashed rgba(255,255,255,0.7);': 'fc-file',
  'font-size:0.78rem;padding:5px 12px;background:#eee;color:#333;': 'fc-btn-plain',
  // 분배일 토글 아래 공휴일 안내
  'flex-basis:100%;font-size:0.75rem;color:#6a1b9a;background:#f3e5f5;border:1px solid #e1bee7;border-radius:6px;padding:6px 10px;margin-top:6px;': 'fc-note-tz',
  // 수동 조정 줄
  'display:flex;align-items:center;gap:10px;padding:8px 10px;border:1px solid #e0e0e0;border-radius:8px;margin-bottom:8px;flex-wrap:wrap;background:#fafafa;': 'fc-adj',
  'display:flex;align-items:center;gap:10px;padding:8px 10px;border:1px solid #e0e0e0;border-radius:8px;margin-bottom:8px;flex-wrap:wrap;background:#fafafa;margin-left:18px;': 'fc-adj fc-adj-in',
  'font-size:0.78rem;color:#0d9488;font-weight:600;padding:6px 4px 2px;': 'fc-adj-group',
  'font-weight:600;min-width:72px;color:#2563eb;font-size:0.9rem;': 'fc-adj-name fc-db-en',
  'font-weight:600;min-width:72px;color:#0d9488;font-size:0.9rem;': 'fc-adj-name fc-db-ja',
  'font-weight:600;min-width:72px;color:#0891b2;font-size:0.9rem;': 'fc-adj-name fc-db-zh',
  'font-weight:600;min-width:72px;color:#06b6d4;font-size:0.9rem;': 'fc-adj-name fc-db-es',
  'font-weight:600;min-width:72px;color:#67e8f9;font-size:0.9rem;': 'fc-adj-name fc-db-fr',
  'font-weight:600;min-width:72px;color:#8b5cf6;font-size:0.9rem;': 'fc-adj-name fc-db-tz',
  'display:flex;gap:4px;flex-wrap:wrap;': 'fc-segs',
  'display:flex;align-items:center;gap:6px;margin-left:auto;': 'fc-adj-off',
  'padding:6px 10px;border:1px solid #ddd;background:#fff;color:#666;border-radius:6px;font-size:0.78rem;cursor:pointer;font-weight:400;white-space:nowrap;': 'fc-seg',
  'padding:6px 10px;border:1px solid #616161;background:#616161;color:#fff;border-radius:6px;font-size:0.78rem;cursor:pointer;font-weight:600;white-space:nowrap;': 'fc-seg on',
  'padding:6px 10px;border:1px solid #1565c0;background:#1565c0;color:#fff;border-radius:6px;font-size:0.78rem;cursor:pointer;font-weight:600;white-space:nowrap;': 'fc-seg on up',
  'padding:6px 10px;border:1px solid #c62828;background:#c62828;color:#fff;border-radius:6px;font-size:0.78rem;cursor:pointer;font-weight:600;white-space:nowrap;': 'fc-seg on down',
  'padding:6px 10px;border:1px solid #ef6c00;background:#ef6c00;color:#fff;border-radius:6px;font-size:0.78rem;cursor:pointer;font-weight:600;white-space:nowrap;': 'fc-seg on down1',
  'padding:6px 10px;border:1px solid #2e7d32;background:#2e7d32;color:#fff;border-radius:6px;font-size:0.78rem;cursor:pointer;font-weight:600;white-space:nowrap;': 'fc-seg on up2',
  // 스케줄 표
  'color:#1a237e;cursor:pointer;margin-right:8px;': 'fc-link',
  'color:#e53935;cursor:pointer;': 'fc-link bad',
  'display:inline-block;background:#e3f2fd;color:#1565c0;padding:1px 5px;border-radius:8px;font-size:0.65rem;font-weight:600;margin-left:4px;': 'fc-tag',
  'display:inline-block;background:#e3f2fd;color:#1565c0;padding:1px 6px;border-radius:8px;font-size:0.68rem;font-weight:600;margin-left:4px;': 'fc-tag',
  'display:inline-block;background:#e8f5e9;color:#2e7d32;padding:1px 6px;border-radius:8px;font-size:0.65rem;font-weight:600;margin-left:2px;': 'fc-tag ok',
  'display:inline-block;background:#eee;color:#999;padding:1px 6px;border-radius:8px;font-size:0.65rem;font-weight:600;margin-left:4px;': 'fc-tag off',
  'display:inline-block;background:#fff3e0;color:#e65100;padding:1px 6px;border-radius:8px;font-size:0.68rem;font-weight:600;margin-left:4px;': 'fc-tag warn',
  'display:inline-block;background:#ffebee;color:#c62828;padding:1px 6px;border-radius:8px;font-size:0.65rem;font-weight:600;margin-left:4px;': 'fc-tag bad', // 부킹으로 등록한 일정의 비중 확인
  'font-size:0.72rem;background:#fff3e0;color:#e65100;padding:2px 6px;border-radius:10px;font-weight:600;vertical-align:middle;': 'fc-tag warn',
  // 예상 표 줄 강조
  'background:#e3f2fd !important;': 'fc-hl',
  'background:#fff8e1;': 'fc-hl-warn',
  'background:#f0fdf4;': 'fc-hl-ok',
  'padding-left:28px;font-weight:600;': 'fc-ind1 fc-b',
  'padding-left:42px;': 'fc-ind2',
  'background:#f3e5f5;padding:6px 12px;font-weight:600;font-size:0.85rem;color:#7b1fa2;': 'fc-tz-head',
  // 네이버 부킹 미리보기
  'border:1px solid #c8e6c9;background:#f9fdf9;border-radius:8px;padding:12px;margin-bottom:14px;': 'fc-bk',
  'display:flex;flex-wrap:wrap;gap:8px;align-items:center;margin-bottom:8px;font-size:0.85rem;': 'fc-flexrow fc-mb',
  'color:#555;': 'fc-muted',
  'flex:1': 'fc-grow',
  'padding:6px 14px;background:#1a237e;color:#fff;border:none;border-radius:6px;font-size:0.8rem;cursor:pointer;': 'fc-btn small',
  'padding:6px 12px;background:#9e9e9e;color:#fff;border:none;border-radius:6px;font-size:0.8rem;cursor:pointer;': 'fc-btn ghost small',
  'font-size:0.74rem;color:#666;': 'fc-subtxt',
  'color:#c62828;font-weight:600;': 'fc-bad fc-b',
  'background:#ffebee;': 'fc-hl-bad',
  'width:80px;padding:2px 4px;border:1px solid #e57373;border-radius:4px;': 'fc-in fc-in-md fc-in-bad',
  'font-size:0.74rem;color:#c62828;margin-top:6px;': 'fc-bad fc-small fc-mt4',
  'margin-top:6px;font-size:0.74rem;color:#777;': 'fc-subtxt fc-mt4',
  'color:#777;font-size:0.82rem;padding:6px 0;': 'fc-muted',
  'color:#1565c0;': 'fc-em',
  'padding:10px;color:#555;font-size:0.85rem;': 'fc-muted',
  'padding:10px;color:#c62828;font-size:0.85rem;': 'fc-bad',
  'font-size:0.76rem;padding:3px 10px;background:#fff;border:1px solid #ccc;': 'fc-btn ghost small', // 보류 [비우기]
  // 차주 예상 모드 전환(차주 예상 / 이번 주 일일 보정)·기준일 고르기 — 옛 화면은 로그인해야 보였고 허브는 늘 보인다
  'margin-top:8px;display:flex;align-items:center;gap:0;': 'fc-segs fc-mt4',
  'padding:4px 12px;border:1px solid #1a237e;background:#fff;color:#1a237e;cursor:pointer;font-size:0.78rem;font-weight:600;border-radius:6px 0 0 6px;': 'fc-seg',
  'padding:4px 12px;border:1px solid #1a237e;background:#fff;color:#1a237e;cursor:pointer;font-size:0.78rem;font-weight:600;border-radius:0 6px 6px 0;border-left:none;': 'fc-seg',
  'padding:4px 12px;border:1px solid #1a237e;background:#1a237e;color:#fff;cursor:pointer;font-size:0.78rem;font-weight:600;border-radius:6px 0 0 6px;': 'fc-seg on up',
  'padding:4px 12px;border:1px solid #1a237e;background:#1a237e;color:#fff;cursor:pointer;font-size:0.78rem;font-weight:600;border-radius:0 6px 6px 0;border-left:none;': 'fc-seg on up',
  'margin-top:8px;display:flex;flex-wrap:wrap;align-items:center;gap:8px;font-size:0.8rem;': 'fc-flexrow fc-mt4 fc-small',
  'padding:4px 6px;border:1px solid #c5cae9;border-radius:6px;font-size:0.8rem;': '',
  'display:inline-flex;align-items:center;gap:4px;margin-left:4px;': 'fc-flexrow',

  // ===== 근무현황(4단계) — #wsRoot·붙여넣기 미리보기. 표(table.ws-x)는 셀 모델로 따로 그림(ws-model.mjs) =====
  'color:#dc2626;': 'fc-bad', // 새 파일에서 빠진 인원, 휴무 아닌 날 표시
  'color:var(--red);': 'fc-bad', // 붙여넣기 오류
  'color:#7c3aed;font-weight:600;text-decoration:underline;': 'ws-ovlink', // [수동 변경 n건 ▼]
  'background:#ede9fe;color:#5b21b6;': 'ws-btn-soft', // [휴일근무 명단 붙여넣기]
  'background:#eee;color:#333;': 'ws-btn-plain', // [수동 변경 초기화]
  'background:#eef2ff;color:#3730a3;font-size:0.76rem;padding:4px 10px;': 'ws-btn-soft ws-btn-sm', // [담당자 명부 보기·수정]
  'font-size:0.78rem;padding:4px 12px;': 'ws-btn-sm', // 명부 [저장]
  'font-size:0.76rem;padding:4px 10px;': 'ws-btn-sm', // 통계 [출근자 받기] 등
  'background:#eee;color:#333;font-size:0.72rem;padding:2px 8px;': 'ws-btn-plain ws-btn-xs', // [되돌리기]
  'font-size:0.76rem;padding:4px 10px;background:var(--navy);color:#fff;': 'ws-btn-sm ws-btn-on', // 통계 모드(고른 것)
  'font-size:0.76rem;padding:4px 10px;background:#eee;color:#333;': 'ws-btn-sm ws-btn-plain', // 통계 모드(안 고른 것)
  'font-size:0.76rem;padding:4px 10px;background:#f97316;color:#fff;cursor:pointer;border:2px dashed rgba(255,255,255,0.7);': 'ws-drop', // 휴일 파일 준비(끌어놓기)
  'color:var(--navy);': 'fc-em',
  'color:var(--slate-light);': 'fc-muted',
  'color:var(--slate-light);font-weight:400;': 'fc-muted', // (파일과 같음)
  'font-size:0.85rem;color:var(--gray-600);': 'fc-muted',
  'font-size:0.75rem;color:var(--green);': 'fc-ok ws-small', // 보고 문구 "복사했습니다"
  'font-weight:500;font-size:0.68rem;': 'ws-small', // 휴일 담당 표의 요일·센터 작은 글씨
  'color:#7c3aed;font-weight:600;': 'ws-ovtxt', // 수동 변경 목록 "출근"/"출근 해제"
  'margin:-4px 0 10px;': 'ws-tight',
  'margin-bottom:0;': 'ws-mb0',
  'margin-top:8px;': 'ws-mt8',
  'display:none;margin-top:8px;': 'fc-hide ws-mt8', // 담당자 명부 칸(허브 화면이 fc-hide로 열고 닫음)
  'margin-top:3px;': 'ws-mt3',
  'margin-top:3px;color:#1d4ed8;': 'ws-mt3 fc-em', // 미리보기: 담당자
  'margin-top:3px;color:var(--slate);': 'ws-mt3 fc-muted',
  'text-align:left;': 'ws-th-l',
  'background:#F8CBAD': 'ws-f-sat', // 휴일 담당 표 머리·범례(옛 WS_C 색)
  'background:#AFABAB': 'ws-f-gray',
  'background:#DAE3F3': 'ws-f-hol',
  'background:#C5E0B4': 'ws-f-half',
  'background:#FFC000': 'ws-f-half-abs',
  'background:#00B0F0': 'ws-f-blue',
  'background:#FFFF00': 'ws-f-yellow',
  'background:#FF0000': 'ws-f-red',
  'background:#C39BE1': 'ws-f-purple',
  'display:flex;gap:8px;align-items:center;flex-wrap:wrap;margin-bottom:6px;': 'ws-row',
  'display:flex;gap:8px;align-items:center;flex-wrap:wrap;margin-bottom:8px;': 'ws-row',
  'padding:4px 8px;border:1px solid var(--gray-300);border-radius:6px;': 'ws-in',
  'width:100%;max-width:420px;padding:8px;border:1px solid var(--gray-300);border-radius:8px;font-size:0.8rem;font-family:inherit;': 'ws-ta ws-ta-dir',
  'width:100%;max-width:520px;padding:10px;border:1px solid var(--gray-300);border-radius:8px;font-size:0.82rem;font-family:inherit;': 'ws-ta ws-ta-rep',
  'display:block;': '', // 근태 없을 때 안내(empty-state)
  'font-size:3rem;': 'ws-emoji',
};

/** 옛 함수가 틀 요소에 직접 넣은 색(el.style.color·background) → 허브 클래스. 합계 칸 초록/빨강, [추가]가 [수정]으로 바뀔 때 버튼 색 */
export const OLD_PROP_CLASS = {
  color: { '#2e7d32': 'fc-ok', '#e53935': 'fc-bad' },
  background: { '#e65100': 'fc-btn-edit', '#1a237e': '' },
};
