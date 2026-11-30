// 사용 이벤트 수집 — 어디서 이탈하는지, 어떤 스타일이 쓰이는지 보기 위한 익명 통계.
// - 탭을 열 때마다 새로 만드는 임의 번호(sid)로만 묶는다. 브라우저에 저장하지 않아 탭을 닫으면 사라진다.
// - 사진·고친 글자·파일 이름처럼 내용에 해당하는 값은 보내지 않는다. 스타일 id, 설정 이름 같은 짧은 값만 보낸다.
// - 이벤트 이름은 서버(backend/src/domain/event)의 EVENT_NAMES 에 있어야 저장된다. 새 이벤트는 양쪽에 함께 넣는다.
// - 전송 실패는 무시한다. 통계 때문에 화면이 멈추면 안 된다.
import { api } from './config.js';

const sid = (globalThis.crypto && crypto.randomUUID) ? crypto.randomUUID() : `s-${Math.random().toString(36).slice(2)}${Date.now().toString(36)}`;
// 브라우저의 「추적 금지」(Do Not Track) 또는 Global Privacy Control 이 켜져 있으면 아무것도 보내지 않는다(개인정보 처리방침 제10조).
const optedOut = typeof navigator !== 'undefined' && (navigator.doNotTrack === '1' || navigator.globalPrivacyControl === true);
let queue = [];
let timer = 0;
const once = new Set();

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
  queue.push({ name, props });
  if (queue.length >= 20) flush();
  else if (!timer) timer = setTimeout(flush, 3000);
}

/** 같은 key로는 탭당 한 번만 보낸다(슬라이더처럼 연속으로 바뀌는 값, 글자 입력) */
export function trackOnce(key, name, props = {}) {
  if (once.has(key)) return;
  once.add(key);
  track(name, props);
}

addEventListener('pagehide', flush);
document.addEventListener('visibilitychange', () => { if (document.hidden) flush(); });
