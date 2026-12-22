// 내려받기 — 항목을 누르면 비밀번호를 묻고, 서버가 확인한 뒤 내려받기 주소를 준다.
import { unlock, bindForm } from './gate.js'
const box = document.querySelector('dialog.gate'), form = box.querySelector('form')
let target = null
const say = bindForm(form, async (password, say) => {
  const { url } = await unlock(box.dataset.api, { password, product: box.dataset.gate, platform: target.dataset.key })
  form.reset(); say('다운로드를 시작합니다.')
  location.href = url
  setTimeout(() => box.close(), 1500)
})
document.querySelectorAll('.dl-menu a[data-key]').forEach((a) => a.addEventListener('click', (e) => {
  e.preventDefault()
  target = a
  box.querySelector('.gate-what').textContent = a.querySelector('.os').textContent + ' · ' + a.dataset.meta
  form.reset(); say(''); box.showModal(); form.elements.pw.focus()
}))
box.querySelector('.gate-close').addEventListener('click', () => box.close())
box.addEventListener('click', (e) => { if (e.target === box) box.close() })
