// 이 파일이 하는 일: 작업 기록 남기기·올리기·읽기. log는 동기로 브라우저 대기열에 넣고(화면을 멈추지 않음),
//   flush는 공용폴더 쓰기 허용이 이미 있을 때만(묻지 않음) 계정·날짜별 jsonl 파일 끝에 붙인다.
// 읽고 쓰는 저장소 키: localStorage hub.logQueue / 공용폴더 00 DB_분배/_자동백업/작업기록/YYYY-MM-DD_<아이디>.jsonl
// 부르는 감시 프로그램 파일: 없음
import { LOG_DIR, entry, fileName, filterLogs, parseJsonl, daysBetween } from '../lib/worklog.mjs';

export const QUEUE_MAX = 2000;
const K = 'hub.logQueue';

export function makeWorklog({ ls, fs, auth, now = () => Date.now() }) {
  const readQ = () => { try { const t = ls.getItem(K); const q = t ? JSON.parse(t) : []; return Array.isArray(q) ? q : []; } catch (e) { return []; } };
  const writeQ = q => { try { if (q.length) ls.setItem(K, JSON.stringify(q)); else ls.removeItem(K); } catch (e) { /* 저장 못 하면 이번 줄은 잃는다 */ } };

  function log(menu, action, summary) {
    const acc = auth.current();
    if (!acc) return null;
    const e = entry({ at: now(), user: acc.id, menu, action, summary });
    const q = readQ(); q.push(e);
    writeQ(q.length > QUEUE_MAX ? q.slice(q.length - QUEUE_MAX) : q);
    return e;
  }

  let flushing = null;
  function flush() {
    if (!flushing) flushing = doFlush().finally(() => { flushing = null; });
    return flushing;
  }
  async function doFlush() {
    const q = readQ();
    if (!q.length) return { sent: 0, left: 0 };
    const r = fs && await fs.getRoot();
    if (!r || r.permission !== 'granted') return { sent: 0, left: q.length };
    const groups = new Map();
    for (const e of q) { const f = fileName(e.at, e.user); if (!groups.has(f)) groups.set(f, []); groups.get(f).push(e); }
    const sent = new Set();
    for (const [f, list] of groups) {
      try { await fs.appendText(r.handle, LOG_DIR + '/' + f, list.map(e => JSON.stringify(e)).join('\n') + '\n'); for (const e of list) sent.add(e); }
      catch (e) { console.warn('작업 기록을 올리지 못했습니다', f, e); }
    }
    // 올리는 사이 새로 들어온 줄은 그대로 둔다
    const now2 = readQ();
    const key = e => e.at + '|' + e.user + '|' + e.action + '|' + e.summary;
    const sentKeys = new Map();
    for (const e of sent) sentKeys.set(key(e), (sentKeys.get(key(e)) || 0) + 1);
    const left = now2.filter(e => { const k = key(e); const n = sentKeys.get(k) || 0; if (n) { sentKeys.set(k, n - 1); return false; } return true; });
    writeQ(left);
    return { sent: sent.size, left: left.length };
  }

  // from~to 날짜 파일 + 아직 안 올린 줄(pending 표시)
  async function read({ from, to }) {
    const out = [];
    const r = fs && await fs.getRoot();
    if (r && r.permission === 'granted') {
      const days = new Set(daysBetween(from, to));
      const names = await fs.listNames(r.handle, LOG_DIR);
      for (const n of names) {
        if (!days.has(n.slice(0, 10)) || !n.endsWith('.jsonl')) continue;
        const t = await fs.readText(r.handle, LOG_DIR + '/' + n);
        out.push(...parseJsonl(t));
      }
    }
    for (const e of readQ()) out.push({ ...e, pending: true });
    return filterLogs(out, { from, to });
  }

  return { log, flush, read, queued: () => readQ().length };
}
