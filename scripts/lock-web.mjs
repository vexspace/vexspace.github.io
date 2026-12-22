#!/usr/bin/env node
// 웹앱 폴더를 비밀번호 뒤로 넣는다 (2026-12-22). 각 웹앱 저장소의 게시 워크플로가 이 저장소를 클론한 뒤 부른다.
//
//   GATE_KEYS='{"<slug>":"<32바이트 b64>"}' node scripts/lock-web.mjs <slug> <빌드 폴더> [공개할 파일 glob …]
//
// - 공개 glob 에 맞는 파일(약관·처리방침과 그 화면이 쓰는 파일)만 <slug>/ 에 그대로 둔다. 그 폴더는 통째로 바뀐다.
// - 나머지는 전부 AES-256-GCM 으로 암호화해 locked/<slug>/<해시>.bin 한 파일로 넣고 latest.json 이 그 이름을 가리킨다.
// - 키는 무작위 값이고 비밀번호에서 만들지 않는다 — 비밀번호 확인 서버(self-effect 백엔드 /api/gate/unlock)만 내준다.
//   그래서 이 저장소를 다 가져가도 비밀번호를 대입해 볼 수 없다. 키 · 비밀번호는 여기 적지 않는다.
import { createCipheriv, createHash, createHmac } from 'node:crypto'
import { existsSync, mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs'
import { dirname, join, matchesGlob, relative, resolve, sep } from 'node:path'
import { fileURLToPath } from 'node:url'
import { gzipSync } from 'node:zlib'

const TYPES = { html: 'text/html; charset=utf-8', js: 'text/javascript; charset=utf-8', mjs: 'text/javascript; charset=utf-8', css: 'text/css; charset=utf-8',
  json: 'application/json', txt: 'text/plain; charset=utf-8', svg: 'image/svg+xml', png: 'image/png', jpg: 'image/jpeg', webp: 'image/webp', ico: 'image/x-icon',
  woff2: 'font/woff2', wasm: 'application/wasm', mp3: 'audio/mpeg', mp4: 'video/mp4' }

const [slug, srcArg, ...open] = process.argv.slice(2)
if (!/^[a-z0-9][a-z0-9-]*$/.test(slug ?? '') || !srcArg) throw new Error('사용법: lock-web.mjs <slug> <빌드 폴더> [공개 glob …]')
const src = resolve(srcArg)
const root = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const key = Buffer.from(JSON.parse(process.env.GATE_KEYS || '{}')[slug] ?? '', 'base64')
if (key.length !== 32) throw new Error(`GATE_KEYS 에 ${slug} 의 32바이트 키가 없다 — 게시하지 않는다`)
if (!existsSync(join(src, 'index.html'))) throw new Error(`${src}/index.html 이 없다`)

const files = readdirSync(src, { recursive: true, withFileTypes: true }).filter((d) => d.isFile())
  .map((d) => relative(src, join(d.parentPath, d.name)).split(sep).join('/')).filter((f) => !f.endsWith('.DS_Store')).sort()
const isOpen = (f) => open.some((g) => matchesGlob(f, g))
if (isOpen('index.html')) throw new Error('index.html 은 공개할 수 없다')
for (const g of open) if (!files.some((f) => matchesGlob(f, g))) throw new Error(`공개 glob 에 맞는 파일이 없다: ${g}`)

const openData = files.filter(isOpen).map((f) => [f, readFileSync(join(src, f))])
const bundle = files.filter((f) => !isOpen(f)).map((f) => ({ path: f, type: TYPES[f.split('.').pop()] ?? 'application/octet-stream', data: readFileSync(join(src, f)).toString('base64') }))

const plain = gzipSync(JSON.stringify(bundle), { level: 9 })
// iv 를 내용에서 만든다 — 내용이 같으면 결과도 같아 바뀐 게 없을 때 커밋이 생기지 않는다. 내용이 다르면 iv 도 다르다.
const iv = createHmac('sha256', key).update(plain).digest().subarray(0, 12)
const c = createCipheriv('aes-256-gcm', key, iv)
c.setAAD(Buffer.from(slug))
const out = Buffer.concat([iv, c.update(plain), c.final(), c.getAuthTag()])
const v = createHash('sha256').update(out).digest('hex').slice(0, 16)

rmSync(join(root, slug), { recursive: true, force: true })
for (const [f, data] of openData) { mkdirSync(dirname(join(root, slug, f)), { recursive: true }); writeFileSync(join(root, slug, f), data) }
const dir = join(root, 'locked', slug)
rmSync(dir, { recursive: true, force: true })
mkdirSync(dir, { recursive: true })
writeFileSync(join(dir, `${v}.bin`), out)
writeFileSync(join(dir, 'latest.json'), JSON.stringify({ v }) + '\n')
console.log(`${slug}: 잠금 ${bundle.length}개(${out.length} B) · 공개 ${openData.length}개 → locked/${slug}/${v}.bin`)
