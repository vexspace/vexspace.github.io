// 비밀번호를 서버에 보내 확인한다. 이 파일에는 비밀번호도 그 해시도 없다 — 맞는지는 서버만 안다.
// 사내망(Tailscale)을 켠 기기에서는 서버가 내부 주소로 잡혀 Chrome 이 '로컬 네트워크' 권한을 묻는다. 밖에서는 묻지 않는다.
async function localNetworkBlocked() {
  for (const name of ['local-network-access', 'local-network']) {
    try { if ((await navigator.permissions.query({ name })).state === 'denied') return true } catch {}
  }
  return false
}

export async function unlock(api, body) {
  let res
  try {
    res = await fetch(api, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body), signal: AbortSignal.timeout(20000) })
  } catch { throw new Error(await localNetworkBlocked()
    ? '브라우저가 확인 서버 연결을 막았습니다. 주소창 왼쪽 사이트 설정에서 로컬 네트워크 접근을 허용해 주세요.'
    : '확인 서버에 연결하지 못했습니다. 잠시 뒤 다시 시도해 주세요.') }
  if (res.ok) return res.json()
  throw new Error(res.status === 401 ? '비밀번호가 맞지 않습니다.'
    : res.status === 429 ? '시도가 너무 많습니다. 잠시 뒤 다시 시도해 주세요.'
    : '지금은 확인할 수 없습니다. 잠시 뒤 다시 시도해 주세요.')
}

/** 폼 하나를 잇는다. run(비밀번호) 이 끝까지 가면 true 를 돌려주는 동안 단추를 막는다. */
export function bindForm(form, run) {
  const input = form.elements.pw, button = form.querySelector('button'), msg = form.querySelector('.gate-msg')
  const say = (text, bad) => { msg.textContent = text; msg.classList.toggle('bad', !!bad) }
  form.addEventListener('submit', async (e) => {
    e.preventDefault()
    if (button.disabled) return
    button.disabled = true; say('확인하는 중…')
    try { await run(input.value.trim(), say) } catch (err) { say(err.message, true); input.select() } finally { button.disabled = false }
  })
  return say
}
