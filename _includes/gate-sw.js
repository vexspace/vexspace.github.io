// 비밀번호로 푼 웹앱 파일을 이 브라우저 안의 저장소(Cache)에서 내준다. 풀지 않았으면 아무것도 하지 않아 잠금 화면이 뜬다.
// 원본 _includes/gate-sw.js — 웹앱마다 gates/<slug>-sw.js 가 /<slug>/sw.js 로 내보낸다.
const BASE = new URL(self.registration.scope).pathname
const SLUG = BASE.split('/').filter(Boolean).pop()
const CACHE = 'vexlock:' + SLUG
self.addEventListener('install', () => self.skipWaiting())
self.addEventListener('activate', (e) => e.waitUntil(self.clients.claim()))

async function current(cache) {
  const mark = await cache.match('/__vexlock/' + SLUG)
  if (!mark) return false
  // 새 버전이 게시됐으면 옛 파일을 버린다 — 잠금 화면이 떠서 새 묶음을 받는다. 확인을 못 하면(오프라인) 있는 것을 쓴다.
  try {
    const res = await fetch('/locked/' + SLUG + '/latest.json', { cache: 'no-store', signal: AbortSignal.timeout(4000) })
    if (res.ok && (await res.json()).v !== (await mark.text())) { await caches.delete(CACHE); return false }
  } catch {}
  return true
}
async function serve(req, url) {
  const cache = await caches.open(CACHE)
  if (req.mode === 'navigate' && !(await current(cache))) return fetch(req)
  let path = url.pathname
  let hit = await cache.match(path.endsWith('/') ? path + 'index.html' : path)
  if (!hit && req.mode === 'navigate' && !path.endsWith('/')) hit = await cache.match(path + '/index.html')
  return hit || fetch(req)
}
self.addEventListener('fetch', (e) => {
  const url = new URL(e.request.url)
  if (e.request.method === 'GET' && url.origin === location.origin && url.pathname.startsWith(BASE)) e.respondWith(serve(e.request, url))
})
