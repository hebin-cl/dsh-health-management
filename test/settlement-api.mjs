import assert from 'node:assert/strict'
import { mkdtemp, readFile, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { apply } from '../index.js'
import { HealthService } from '../lib/service.js'

const dir = await mkdtemp(join(tmpdir(), 'dsh-health-settlement-api-'))
const routes = new Map()
const ctx = {
  get: () => undefined,
  effect: (fn) => {
    const dispose = fn()
    return () => { if (typeof dispose === 'function') dispose() }
  },
  logger: { info() {}, error() {} },
  workingDirectory: { defaultDirectory: process.cwd() },
  systemPrompt: { section: () => () => {} },
  tools: { register: () => () => {} },
  webServer: {
    register(route) {
      routes.set(route.path, route)
      return () => routes.delete(route.path)
    },
  },
}

try {
  const service = new HealthService(dir)
  await service.init()
  assert.equal((await service.setGoal('我', { code: 'lean_muscle' })).ok, true)
  assert.equal((await service.record({
    member: '我', values: { training: 30, sleep: 7.5, water: 1700, protein: 90 },
  })).ok, true)

  apply(ctx, { dataDir: dir })
  const route = routes.get('/api/dsh-health/settlement')
  assert.equal(typeof route?.resource, 'function')

  const response = await route.resource(new Request(
    'http://localhost/api/dsh-health/settlement?member=%E6%88%91&kind=daily&code=lean_muscle&format=story&showAlias=false',
  ))
  assert.equal(response.status, 200)
  const body = await response.json()
  assert.equal(body.ok, true)
  assert.equal(body.kind, 'daily')
  assert.equal(body.goalCode, 'lean_muscle')
  assert.equal(body.width, 1080)
  assert.equal(body.height, 1920)
  assert.match(body.svg, /^<svg xmlns=/)
  assert.doesNotMatch(body.svg, /<script|href=|src=/i)
  assert.equal(body.svg.includes('我'), false)
  assert.match(body.fileName, /^health-daily-lean_muscle-.+-story\.png$/)

  const bad = await route.resource(new Request(
    'http://localhost/api/dsh-health/settlement?member=%E6%88%91&kind=yearly',
  ))
  assert.equal(bad.status, 400)
  assert.equal((await bad.json()).ok, false)

  const unknownMember = await route.resource(new Request(
    'http://localhost/api/dsh-health/settlement?member=missing',
  ))
  assert.equal(unknownMember.status, 400)
  assert.equal((await unknownMember.json()).ok, false)

  // ---- the panel header version comes from the manifest, not client.js ----
  const packageVersion = JSON.parse(
    await readFile(new URL('../package.json', import.meta.url), 'utf8'),
  ).version
  const overviewRoute = routes.get('/api/dsh-health/overview')
  assert.equal(typeof overviewRoute?.resource, 'function')
  const overview = await (await overviewRoute.resource(new Request(
    'http://localhost/api/dsh-health/overview',
  ))).json()
  assert.equal(overview.version, packageVersion)

  // ---- the WeChat share handshake travels the same panel action route ----
  // Keep an operator's real credentials out of this run.
  const envKeys = ['DSH_HEALTH_WECHAT_APPID', 'DSH_HEALTH_WECHAT_SECRET']
  const savedEnv = envKeys.map((key) => [key, process.env[key]])
  for (const key of envKeys) process.env[key] = ''
  try {
    const actionRoute = routes.get('/api/dsh-health/action')
    assert.equal(typeof actionRoute?.handler, 'function')

    /** Invoke POST /api/dsh-health/action exactly as the panel does. */
    function callAction(action, args = {}) {
      return new Promise((resolve, reject) => {
        const body = Buffer.from(JSON.stringify({ action, args }), 'utf8')
        const req = {
          method: 'POST',
          headers: { 'content-length': String(body.length) },
          async *[Symbol.asyncIterator]() {
            yield body
          },
        }
        const res = {
          writeHead(status) { res.status = status },
          end(text) {
            try {
              resolve({ status: res.status, body: JSON.parse(text) })
            } catch (error) {
              reject(error)
            }
          },
        }
        Promise.resolve(actionRoute.handler(req, res)).catch(reject)
      })
    }

    const status = await callAction('shareStatus')
    assert.equal(status.status, 200)
    assert.equal(status.body.ok, true)
    assert.equal(status.body.mode, 'sandbox')
    assert.equal(status.body.appId, null)

    const prepared = await callAction('sharePrepare', {
      member: '我', kind: 'daily', code: 'lean_muscle', pageUrl: 'https://app.example.com/panel',
    })
    assert.equal(prepared.body.ok, true)
    assert.equal(prepared.body.payload.kind, 'daily')
    assert.match(prepared.body.payload.link, /\?dshh_share=daily$/)
    assert.match(prepared.body.payload.text, /不构成诊断/)

    const signed = await callAction('shareSignature', { url: 'https://app.example.com/panel' })
    assert.equal(signed.body.mode, 'sandbox')
    assert.equal(signed.body.signature, null)

    const unknownKind = await callAction('sharePrepare', { member: '我', kind: 'yearly' })
    assert.equal(unknownKind.body.ok, false)

    const configured = await callAction('setShareConfig', { appId: 'wx-api-test', appSecret: 'api-secret' })
    assert.equal(configured.body.ok, true)
    assert.equal(configured.body.mode, 'live')
    assert.equal(JSON.stringify(configured.body).includes('api-secret'), false)
    // Leave the temporary profile back in sandbox.
    await callAction('setShareConfig', { appId: '', appSecret: '' })
  } finally {
    for (const [key, value] of savedEnv) {
      if (value === undefined) delete process.env[key]
      else process.env[key] = value
    }
  }

  console.log('ok - settlement API registers, renders locally and rejects invalid requests')
} finally {
  await rm(dir, { recursive: true, force: true })
}
