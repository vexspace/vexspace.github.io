// 웹앱 잠금 화면 — 서버가 내준 키로 암호화 묶음을 풀어 이 브라우저의 저장소에 넣고, 서비스 워커(/<slug>/sw.js)가 그것을 내준다.
import { unlock, bindForm } from './gate.js'
const { api, slug } = document.querySelector('[data-gate]').dataset
const KEY = 'vexlock:' + slug, LAST = 'vexlock-reload:' + slug
const form = document.querySelector('.gate-form')

async function open(keyText) {
  const { v } = await (await fetch(`/locked/${slug}/latest.json`, { cache: 'no-store' })).json()
  const res = await fetch(`/locked/${slug}/${v}.bin`)
  if (!res.ok) throw new Error('파일을 받지 못했습니다. 잠시 뒤 다시 시도해 주세요.')
  const data = new Uint8Array(await res.arrayBuffer())
  const raw = Uint8Array.from(atob(keyText), (c) => c.charCodeAt(0))
  const key = await crypto.subtle.importKey('raw', raw, 'AES-GCM', false, ['decrypt'])
  const plain = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: data.subarray(0, 12), additionalData: new TextEncoder().encode(slug) }, key, data.subarray(12))
  const files = await new Response(new Blob([plain]).stream().pipeThrough(new DecompressionStream('gzip'))).json()
  await caches.delete(KEY)
  const cache = await caches.open(KEY)
  await Promise.all(files.map((f) => cache.put(`/${slug}/${f.path}`,
    new Response(Uint8Array.from(atob(f.data), (c) => c.charCodeAt(0)), { headers: { 'Content-Type': f.type } }))))
  await cache.put(`/__vexlock/${slug}`, new Response(v))  // 맨 마지막 — 이 표시가 있어야 다 들어간 것
  await navigator.serviceWorker.register(`/${slug}/sw.js`)
  await navigator.serviceWorker.ready
  localStorage.setItem(KEY, keyText)
  sessionStorage.setItem(LAST, Date.now())
  location.reload()
}

const supported = 'serviceWorker' in navigator && 'caches' in window && 'DecompressionStream' in window
const say = bindForm(form, async (password, say) => {
  if (!supported) throw new Error('이 브라우저에서는 열 수 없습니다. 최신 Chrome · Safari 의 일반 창에서 열어 주세요.')
  const { key } = await unlock(api, { password, product: slug })
  say('여는 중…')
  await open(key).catch((e) => { console.error(e); throw new Error('여는 데 실패했습니다. 최신 Chrome · Safari 의 일반 창에서 다시 시도해 주세요.') })
})

// 한 번 푼 브라우저는 새 버전이 나와도 다시 묻지 않는다. 키가 바뀌었으면(비밀번호 변경) 다시 묻는다.
const saved = supported && localStorage.getItem(KEY)
if (saved && Date.now() - Number(sessionStorage.getItem(LAST) || 0) > 10000) {
  say('여는 중…')
  open(saved).catch((e) => { if (e.name === 'OperationError') localStorage.removeItem(KEY); say('') })
}
