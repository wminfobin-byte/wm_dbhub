// 이 파일이 하는 일: 예상 화면 세션의 날짜 확인(차주 예상·근무현황 공용). 엔진을 끌어오지 않는 작은 파일 — 근무현황이 예상 엔진(218KB)을 받지 않게.
// 읽고 쓰는 저장소 키: 없음 / 부르는 감시 프로그램 파일: 없음

/** 세션이 없거나 날이 바뀌었으면 새 세션 */
export function needsNewSession(session, today) { return !session || session.today !== today; }
/**
 * 버튼을 부르기 전: 'keep' 지금 세션 그대로 / 'new' 새로 만들고 부름 / 'stop' 새로 만들어 다시 그리기만.
 * 고치던 중에 날짜가 바뀌면 새 세션에는 고치던 일정이 없어 [수정]이 [추가]로 돌아 일정이 둘이 된다 → 부르지 않는다.
 */
export function beforeAct(session, today) {
  if (!needsNewSession(session, today)) return 'keep';
  const v = session && session.vars ? session.vars() : {};
  return v.editingScheduleId != null ? 'stop' : 'new';
}
