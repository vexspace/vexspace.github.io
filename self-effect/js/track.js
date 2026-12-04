// 사용 이벤트 수집 — 어디서 이탈하는지, 어떤 스타일이 쓰이는지, 어디서 오류가 나는지 보기 위한 익명 통계.
// - 탭을 열 때마다 새로 만드는 임의 번호(sid)로만 묶는다. 브라우저에 저장하지 않아 탭을 닫으면 사라진다.
// - 내용에 해당하는 값은 보내지 않는다: 사진, 파일 이름, **사용자가 입력한 글자**. 스타일 id·설정 값·글자 수 같은 값만 보낸다.
// - 이벤트마다 순번(seq_id)과 탭을 연 뒤 지난 시간(elapsed_ms)을 붙인다. 여러 건을 모아 보내도 순서와 간격을 알 수 있다.
// - 이벤트 이름은 서버(backend/src/domain/event)의 EVENT_NAMES 에 있어야 저장된다. 새 이벤트는 양쪽에 함께 넣는다.
// - 전송 실패는 무시한다. 통계 때문에 화면이 멈추면 안 된다.
import { api } from './config.js';

const sid = (globalThis.crypto && crypto.randomUUID) ? crypto.randomUUID() : `s-${Math.random().toString(36).slice(2)}${Date.now().toString(36)}`;
// 브라우저의 「추적 금지」(Do Not Track) 또는 Global Privacy Control 이 켜져 있으면 아무것도 보내지 않는다(개인정보 처리방침 제10조).
const optedOut = typeof navigator !== 'undefined' && (navigator.doNotTrack === '1' || navigator.globalPrivacyControl === true);
const t0 = performance.now();
let queue = [];
let timer = 0;
let seqId = 0;
let last = '';        // 직전 이벤트 이름 — 오류가 어느 단계 뒤에 났는지 남기는 데 쓴다
const once = new Set();
const pending = new Map();

function flush() {
  clearTimeout(timer);
  timer = 0;
  if (!queue.length) return;
  const body = JSON.stringify({ sid, events: queue });
  queue = [];
  try {
    fetch(api('events'), { method: 'POST', headers: { 'Content-Type': 'application/json' }, body, keepalive: true }).catch(() => {});
  } catch { /* ignore */ }
}

/** 이벤트 하나를 모아 두었다가 3초 뒤(또는 20개가 차면, 탭을 떠날 때) 한꺼번에 보낸다 */
export function track(name, props = {}) {
  if (optedOut) return;
  seqId += 1;
  queue.push({ name, props, seq_id: seqId, elapsed_ms: Math.round(performance.now() - t0) });
  if (name !== 'error') last = name;
  if (queue.length >= 20) flush();
  else if (!timer) timer = setTimeout(flush, 3000);
}

/** 같은 key로는 탭당 한 번만 보낸다 */
export function trackOnce(key, name, props = {}) {
  if (once.has(key)) return;
  once.add(key);
  track(name, props);
}

/** 슬라이더처럼 연속으로 바뀌는 값: 멈춘 뒤 마지막 값 하나만 보낸다 */
export function trackSettled(key, name, props = {}, ms = 800) {
  clearTimeout(pending.get(key));
  pending.set(key, setTimeout(() => { pending.delete(key); track(name, props); }, ms));
}

/** 새 묶음 번호(예: 영상 만들기 한 번). 같은 번호를 뒤따르는 이벤트에 붙여 한 흐름으로 묶는다 */
export const newId = () => ((globalThis.crypto && crypto.randomUUID) ? crypto.randomUUID().slice(0, 8) : Math.random().toString(36).slice(2, 10));

const text = (v, n = 120) => String(v ?? '').replace(/\s+/g, ' ').slice(0, n);
/** 오류를 남긴다. where: 어느 동작 중이었는지(짧은 이름). 직전 이벤트(after)도 함께 남는다 */
export function trackError(where, err, extra = {}) {
  track('error', { where, kind: text(err?.name || 'Error', 40), msg: text(err?.message ?? err), after: last, ...extra });
}

// 잡히지 않은 스크립트 오류 — 탭당 5건까지만(같은 오류가 프레임마다 반복되는 경우를 막는다)
let uncaught = 0;
const onUncaught = (kind, msg, src) => {
  if (uncaught >= 5) return;
  uncaught += 1;
  track('error', { where: 'uncaught', kind, msg: text(msg), src: text(src, 60), after: last });
};
addEventListener('error', (e) => onUncaught('script', e.message, `${String(e.filename || '').split('/').pop()}:${e.lineno || 0}`));
addEventListener('unhandledrejection', (e) => onUncaught('promise', e.reason?.message ?? e.reason, ''));

addEventListener('pagehide', flush);
document.addEventListener('visibilitychange', () => { if (document.hidden) flush(); });
