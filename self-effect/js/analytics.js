// Google Analytics(Firebase Analytics) — 방문·화면 조회 같은 기본 통계를 Google 쪽에서 본다.
// - **동의한 사용자만 수집한다(opt-in, 2026-12-14 사용자 지시).** 동의 전에는 gstatic 스크립트를 불러오지 않으므로
//   Google 로 가는 요청도, `_ga` 쿠키도 없다. 선택은 localStorage(CHOICE_KEY)에 'granted' / 'denied' 로 기억한다.
// - 화면 아래 배너(#ga-consent, index.html)에서 고르고, 푸터의 「통계 설정」이나 처리방침 제10조의 버튼으로 언제든 바꾼다.
//   철회하면 이후 수집을 멈추고(ga-disable 플래그 + setAnalyticsCollectionEnabled(false)) `_ga*` 쿠키를 지운다.
// - 브라우저의 「추적 금지」(Do Not Track) 또는 Global Privacy Control 이 켜져 있으면 불러오지 않고 배너도 띄우지 않는다
//   (이미 브라우저로 거부 의사를 밝혔으므로 다시 묻지 않는다 — 처리방침 제10조).
// - 기존 익명 이벤트(track.js → POST /api/events → MongoDB)와는 별개다. 처리방침 페이지에서도 쓰므로 track.js 를 import 하지 않는다.
// - 번들러가 없으므로 npm 이 아니라 gstatic CDN 의 ES 모듈을 동적 import 한다.
//   정적 import 로 쓰면 CDN 이 막히거나 실패할 때 app.js 전체가 안 뜨므로, 실패해도 화면은 그대로 동작하게 한다.
// - 아래 설정은 Firebase 웹 앱의 공개용 설정값이다(비밀 아님). 프로젝트: self-effect-dev.
// - 위 동작은 release 모드다. env.js 의 ANALYTICS_MODE 가 'develop' 이면(지금 develop 빌드) 동의·DNT/GPC 와 관계없이
//   열자마자 수집하고(COLLECT_BEFORE_CONSENT), 첫 방문 때 필수 동의 창을 띄운다(CONSENT_REQUIRED, bindRequiredConsent).

import { CONSENT_REQUIRED, COLLECT_BEFORE_CONSENT } from './env.js';

const SDK = 'https://www.gstatic.com/firebasejs/13.5.0/';
const CHOICE_KEY = 'self-effect:analytics';
const REQUIRED_KEY = 'self-effect:analytics-required'; // develop 모드 필수 동의('granted'). release 선택 동의 키와 따로 둔다.

const firebaseConfig = {
  apiKey: 'AIzaSyBilcpCBqppaQxxIJRJ2XQX3KHbEyyGzj4',
  authDomain: 'self-effect-dev.firebaseapp.com',
  projectId: 'self-effect-dev',
  storageBucket: 'self-effect-dev.firebasestorage.app',
  messagingSenderId: '1070001465698',
  appId: '1:1070001465698:web:7f1c54783ef6ed3fe6243b',
  measurementId: 'G-4BZDLEE92M',
};

/** 브라우저가 추적 거부(DNT/GPC)를 보내는지 */
export const browserOptedOut = typeof navigator !== 'undefined' && (navigator.doNotTrack === '1' || navigator.globalPrivacyControl === true);

let analytics = null;
let disable = null; // setAnalyticsCollectionEnabled — 불러온 뒤에만 있다
const listeners = new Set();

/** 저장된 선택: 'granted' | 'denied' | '' (아직 안 고름) */
export function analyticsChoice() {
  try {
    const v = localStorage.getItem(CHOICE_KEY);
    return v === 'granted' || v === 'denied' ? v : '';
  } catch { return ''; }
}

/** 선택이 바뀌면 불린다(화면의 상태 표시용) */
export function onAnalyticsChoice(fn) { listeners.add(fn); }

/** 동의(true) 또는 거부·철회(false)를 저장하고 바로 반영한다 */
export function setAnalyticsConsent(granted) {
  try { localStorage.setItem(CHOICE_KEY, granted ? 'granted' : 'denied'); } catch { /* 저장 못 해도 이번 탭에는 반영 */ }
  if (granted) {
    window[`ga-disable-${firebaseConfig.measurementId}`] = false;
    if (analytics && disable) disable(analytics, true);
    else load();
  } else {
    stop();
  }
  listeners.forEach((fn) => fn(granted ? 'granted' : 'denied'));
}

/** 페이지를 열 때 부른다: 동의해 둔 경우에만 불러온다 */
export function initAnalytics() {
  if (COLLECT_BEFORE_CONSENT) { load(); return; }
  if (browserOptedOut) { removeCookies(); return; }
  if (analyticsChoice() === 'granted') load();
  else removeCookies();
}

/** Firebase 를 초기화하고 Analytics 를 켠다. 실패해도 조용히 넘어간다(통계 때문에 화면이 멈추면 안 된다). */
async function load() {
  if ((browserOptedOut && !COLLECT_BEFORE_CONSENT) || analytics) return;
  try {
    const [{ initializeApp, getApps }, { getAnalytics, isSupported, setAnalyticsCollectionEnabled }] = await Promise.all([
      import(`${SDK}firebase-app.js`),
      import(`${SDK}firebase-analytics.js`),
    ]);
    if ((analyticsChoice() !== 'granted' && !COLLECT_BEFORE_CONSENT) || analytics) return; // 불러오는 사이 철회했으면 시작하지 않는다
    if (!(await isSupported())) return;
    const app = getApps()[0] || initializeApp(firebaseConfig);
    analytics = getAnalytics(app);
    disable = setAnalyticsCollectionEnabled;
  } catch (e) {
    console.warn('[analytics] Firebase 초기화 실패', e);
  }
}

/** 수집을 멈추고 브라우저에 남은 Google Analytics 쿠키를 지운다 */
function stop() {
  window[`ga-disable-${firebaseConfig.measurementId}`] = true; // gtag 가 이후 요청·쿠키 쓰기를 하지 않는다
  if (analytics && disable) { try { disable(analytics, false); } catch { /* ignore */ } }
  removeCookies();
}

function removeCookies() {
  if (typeof document === 'undefined') return;
  const names = document.cookie.split(';').map((c) => c.split('=')[0].trim()).filter((n) => /^(_ga|_gid|_gat)/.test(n));
  if (!names.length) return;
  // GA 는 가능한 가장 넓은 도메인에 쿠키를 쓴다 → 호스트와 그 상위 도메인마다 지운다
  const parts = location.hostname.split('.');
  const domains = [''];
  for (let i = 0; i < parts.length - 1; i += 1) domains.push(`; domain=.${parts.slice(i).join('.')}`);
  for (const n of names) for (const d of domains) document.cookie = `${n}=; expires=Thu, 01 Jan 1970 00:00:00 GMT; path=/${d}`;
}

/**
 * 동의 배너와 설정 버튼을 연결한다.
 * - banner: 아직 고르지 않았으면 보여 주는 요소(그 안의 [data-ga="accept"|"decline"] 버튼)
 * - openers: 누르면 배너를 다시 여는 요소들(푸터의 「통계 설정」)
 */
export function bindAnalyticsBanner(banner, openers = []) {
  if (!banner) return;
  if (CONSENT_REQUIRED) { banner.hidden = true; openers.forEach((el) => { el.hidden = true; }); return; } // develop: 필수 동의 창만 쓴다
  const show = (v) => { banner.hidden = !v; };
  banner.querySelector('[data-ga="accept"]')?.addEventListener('click', () => { setAnalyticsConsent(true); show(false); });
  banner.querySelector('[data-ga="decline"]')?.addEventListener('click', () => { setAnalyticsConsent(false); show(false); });
  openers.forEach((el) => {
    if (browserOptedOut) { el.hidden = true; return; }
    el.addEventListener('click', (e) => { e.preventDefault(); show(true); });
  });
  show(!browserOptedOut && !analyticsChoice());
}

/** develop 모드 필수 동의를 했는지 */
export function requiredConsentGiven() {
  try { return localStorage.getItem(REQUIRED_KEY) === 'granted'; } catch { return false; }
}

/** develop 모드 필수 동의를 저장(true)하거나 지운다(false — 다음에 열면 다시 묻고, 동의 전에는 이용할 수 없다) */
export function setRequiredConsent(granted) {
  try { if (granted) localStorage.setItem(REQUIRED_KEY, 'granted'); else localStorage.removeItem(REQUIRED_KEY); } catch { /* 저장 못 하면 다음에 다시 묻는다 */ }
}

/**
 * develop 모드 필수 동의 창(#ga-required)을 연결한다. CONSENT_REQUIRED 가 아니면 아무것도 하지 않는다.
 * 동의 전에는 창 밖의 화면 전체를 inert 로 막고(클릭·포커스·스크롤 불가), 「동의하지 않음」을 눌러도 창을 닫지 않는다.
 */
export function bindRequiredConsent(modal) {
  if (!modal || !CONSENT_REQUIRED) return;
  if (requiredConsentGiven()) { modal.hidden = true; return; }
  const others = [...document.body.children].filter((el) => el !== modal && el.tagName !== 'SCRIPT');
  const lock = (on) => {
    others.forEach((el) => { el.inert = on; });
    document.documentElement.style.overflow = on ? 'hidden' : '';
    document.body.style.overflow = on ? 'hidden' : '';
  };
  const notice = modal.querySelector('[data-ga-required="notice"]');
  modal.querySelector('[data-ga-required="accept"]')?.addEventListener('click', () => {
    setRequiredConsent(true);
    modal.hidden = true;
    lock(false);
  });
  modal.querySelector('[data-ga-required="decline"]')?.addEventListener('click', () => {
    if (notice) notice.hidden = false; // 창은 그대로 — 동의해야 이용할 수 있다
  });
  modal.addEventListener('keydown', (e) => { if (e.key === 'Escape') e.preventDefault(); });
  lock(true);
  modal.hidden = false;
  modal.querySelector('[data-ga-required="accept"]')?.focus();
}
