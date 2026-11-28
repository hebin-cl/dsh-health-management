/**
 * WeChat share tests: the jsapi signature string, ticket caching, the link
 * payload built from a settlement card, and the panel-facing handshake
 * (sharePrepare / shareSignature / shareStatus / setShareConfig).
 *
 * No network is touched: the WeChat endpoints are replaced by a fake fetch and
 * the clock is injected. Every check that matters is about *honesty* — a
 * sandbox answer must never look like a live integration, and no credential may
 * leak back to the panel.
 *
 * Run with: node test/wechat-share.mjs
 */

import { mkdtemp, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import {
  WECHAT_SHARE_KINDS,
  WechatShareTickets,
  buildWechatSharePayload,
  jsapiCanonical,
  sha1Hex,
  shareAliasOf,
} from '../lib/wechat-share.js'
import { HealthService } from '../lib/service.js'

let passes = 0
let failures = 0
function check(label, condition, detail) {
  if (condition) {
    passes += 1
    console.log(`  ok   ${label}`)
  } else {
    failures += 1
    console.log(`  FAIL ${label}${detail === undefined ? '' : ` -> ${JSON.stringify(detail)}`}`)
  }
}

// Keep an operator's real WeChat credentials out of this run.
const ENV_KEYS = ['DSH_HEALTH_WECHAT_APPID', 'DSH_HEALTH_WECHAT_SECRET', 'DSH_HEALTH_PUBLIC_BASE_URL']
const savedEnv = ENV_KEYS.map((key) => [key, process.env[key]])
for (const key of ENV_KEYS) process.env[key] = ''

const FIXED_NOW = Date.parse('2026-11-27T12:00:00+08:00')

/** A card fixture shaped like buildShareCard()'s result. */
function cardFixture() {
  return {
    ok: true,
    kind: 'daily',
    goalCode: 'lean_muscle',
    title: '薄肌账户 · 今日日报',
    period: '2026-11-27 · 第 2 赛季 · 第 5 周 / 12 周',
    width: 1080,
    height: 1440,
    fileName: 'health-daily-lean_muscle-2026-11-27-classic.png',
    text: '薄肌账户 · 今日日报\n周期：2026-11-27\n已存入：2 / 4 笔\n仅为自行记录与描述性统计，不构成诊断、治疗或用药建议。',
    svg: '<svg/>',
  }
}

async function main() {
  console.log('buildWechatSharePayload')
  const payload = buildWechatSharePayload({
    card: cardFixture(), kind: 'daily', now: FIXED_NOW, pageUrl: 'https://app.example.com/panel',
  })
  check('payload reuses the card title', payload.title === '薄肌账户 · 今日日报', payload.title)
  check('payload reuses the card caption verbatim', payload.text === cardFixture().text)
  check('description comes from the card period, not extra data',
    payload.description.startsWith('2026-11-27'), payload.description)
  check('payload links back to the panel',
    payload.link === 'https://app.example.com/panel?dshh_share=daily', payload.link)
  check('payload offers a thumbnail', payload.imgUrl === 'https://app.example.com/api/dsh-health/hero-art?v=4')
  check('payload carries the fixed disclaimer', payload.disclaimer.includes('不构成诊断'))

  const noPage = buildWechatSharePayload({ card: cardFixture(), kind: 'weekly', pageUrl: 'javascript:alert(1)' })
  check('a non-http page URL yields no link', noPage.link === null && noPage.imgUrl === null)
  const empty = buildWechatSharePayload({ card: {}, kind: 'season', pageUrl: '' })
  check('a card without a period still produces a description',
    empty.description.length > 0 && empty.title === '健康分享', empty)

  console.log('\njsapi signature')
  check('canonical string keeps the wechat field order',
    jsapiCanonical({ ticket: 'T', nonceStr: 'N', timestamp: 1, url: 'https://u.test/' })
      === 'jsapi_ticket=T&noncestr=N&timestamp=1&url=https://u.test/')
  check('sha1 matches a known vector', sha1Hex('a') === '86f7e437faa5a7fce15d1ddcb9eaeaea377667b8')
  check('a self member aliases as 我', shareAliasOf({ relation: 'self' }) === '我')
  check('another member aliases as 家人', shareAliasOf({ relation: 'father' }) === '家人')

  console.log('\nWechatShareTickets')
  const sandbox = new WechatShareTickets({})
  const sandboxSigned = await sandbox.signature('https://app.example.com/panel')
  check('without credentials the mode is sandbox', sandboxSigned.mode === 'sandbox')
  check('sandbox never returns a signature', sandboxSigned.signature === null)
  check('sandbox says so instead of claiming an integration',
    sandboxSigned.ok === true && String(sandboxSigned.note).includes('未配置'))

  const calls = []
  const fakeFetch = async (url) => {
    calls.push(url)
    if (url.includes('/cgi-bin/token')) {
      return { json: async () => ({ access_token: 'TOKEN-A', expires_in: 7200 }) }
    }
    if (url.includes('/cgi-bin/ticket/getticket')) {
      return { json: async () => ({ errcode: 0, errmsg: 'ok', ticket: 'TICKET-A', expires_in: 7200 }) }
    }
    throw new Error(`unexpected url: ${url}`)
  }
  let clock = FIXED_NOW
  const tickets = new WechatShareTickets({
    appId: 'wx-app', appSecret: 'wx-secret', fetchImpl: fakeFetch, now: () => clock,
  })
  const signed = await tickets.signature('https://app.example.com/panel#section')
  check('live mode signs the page', signed.ok === true && signed.mode === 'live', signed)
  check('the signature is a 40-char sha1',
    typeof signed.signature === 'string' && signed.signature.length === 40)
  const expectedCanonical = jsapiCanonical({
    ticket: 'TICKET-A',
    nonceStr: signed.nonceStr,
    timestamp: signed.timestamp,
    url: 'https://app.example.com/panel',
  })
  check('the signature is sha1 of the canonical string, hash stripped',
    signed.signature === sha1Hex(expectedCanonical), { signed, expectedCanonical })
  check('one token and one ticket fetch', calls.length === 2, calls)

  await tickets.signature('https://app.example.com/other')
  check('a second page reuses the cached token and ticket', calls.length === 2, calls)

  clock += 7200 * 1000
  await tickets.signature('https://app.example.com/panel')
  check('an expired cache is refreshed', calls.length === 4, calls)

  const badUrl = await tickets.signature('file:///etc/passwd')
  check('a non-http page URL is refused', badUrl.ok === false && badUrl.mode === 'live', badUrl)

  const failingFetch = async (url) => {
    if (url.includes('/cgi-bin/token')) {
      return { json: async () => ({ errcode: 40001, errmsg: 'invalid credential' }) }
    }
    return { json: async () => ({ errcode: 0 }) }
  }
  const failing = new WechatShareTickets({
    appId: 'wx-app', appSecret: 'bad', fetchImpl: failingFetch, now: () => FIXED_NOW,
  })
  const failed = await failing.signature('https://app.example.com/panel')
  check('a rejected token surfaces the WeChat error',
    failed.ok === false && failed.mode === 'live' && failed.error.includes('40001'), failed)

  console.log('\nHealthService sharing handshake')
  const dir = await mkdtemp(join(tmpdir(), 'dsh-health-wechat-'))
  try {
    const service = new HealthService(dir, { now: () => FIXED_NOW })
    await service.init()
    const created = await service.createMember({ name: '爸爸', sex: 'male', relation: 'father' })
    const memberId = created.member.id

    const noGoals = await service.sharePrepare(memberId, { kind: 'daily' })
    check('a member without goals gets the settlement empty-state',
      noGoals.ok === false && /管理目标/.test(noGoals.error), noGoals)

    await service.setGoal(memberId, { code: 'lean_muscle' })
    await service.record({ member: memberId, values: { training: 30 } })
    await service.record({ member: memberId, values: { water: 1600 } })

    const daily = await service.sharePrepare(memberId, {
      kind: 'daily', code: 'lean_muscle', showValues: false, pageUrl: 'https://app.example.com/panel',
    })
    check('sharePrepare returns a payload', daily.ok === true && typeof daily.payload?.text === 'string', daily)
    check('sharePrepare reports the wechat mode', daily.wechat?.mode === 'sandbox', daily.wechat)
    check('the payload uses the family alias, never the real name',
      daily.alias === '家人' && !daily.payload.text.includes('爸爸'), daily.payload.text)
    check('privacy options reach the payload', daily.payload.text.includes('行为数值已隐藏'), daily.payload.text)
    check('the payload carries the disclaimer and a link',
      daily.payload.disclaimer.includes('不构成诊断')
      && daily.payload.link === 'https://app.example.com/panel?dshh_share=daily', daily.payload)
    check('the payload caption is the same caption the user approved',
      daily.payload.text.includes('薄肌账户'), daily.payload.text)

    const withAlias = await service.sharePrepare(memberId, {
      kind: 'daily', code: 'lean_muscle', showAlias: true, alias: '家人',
    })
    check('an explicit alias is used only when the user enables it',
      withAlias.payload.text.includes('记录昵称：家人'), withAlias.payload.text)

    for (const kind of ['weekly', 'season']) {
      const prepared = await service.sharePrepare(memberId, { kind, code: 'lean_muscle' })
      check(`a ${kind} payload can be prepared`, prepared.ok === true && prepared.payload.kind === kind, prepared)
    }

    const unknownCode = await service.sharePrepare(memberId, { kind: 'daily', code: 'metabolic' })
    check('an inactive goal code is refused',
      unknownCode.ok === false, unknownCode)

    const status = await service.shareStatus()
    check('shareStatus reports sandbox with no credentials',
      status.ok === true && status.mode === 'sandbox' && status.appId === null, status)
    check('shareStatus lists the three kinds',
      status.kinds.length === 3 && WECHAT_SHARE_KINDS.length === 3)

    const saved = await service.setShareConfig({ appId: 'wx-app-id', appSecret: 'super-secret-123' })
    check('saving credentials flips the mode to live',
      saved.ok === true && saved.mode === 'live' && saved.appId === 'wx-app-id', saved)
    check('the saved result never echoes the secret',
      !JSON.stringify(saved).includes('super-secret-123'), saved)
    const afterSave = await service.shareStatus()
    check('shareStatus still hides the secret',
      afterSave.mode === 'live' && !JSON.stringify(afterSave).includes('super-secret-123'), afterSave)
    check('the secret is only in the local document',
      (await service.shareConfig.read()).appSecret === 'super-secret-123')

    const badConfig = await service.setShareConfig({ publicBaseUrl: 'not-a-url' })
    check('an invalid publicBaseUrl is refused', badConfig.ok === false, badConfig)

    const wiredCalls = []
    const wiredFetch = async (url) => {
      wiredCalls.push(url)
      if (url.includes('/cgi-bin/token')) {
        return { json: async () => ({ access_token: 'TOKEN-B', expires_in: 7200 }) }
      }
      return { json: async () => ({ errcode: 0, errmsg: 'ok', ticket: 'TICKET-B', expires_in: 7200 }) }
    }
    const wired = new HealthService(dir, { fetchImpl: wiredFetch, now: () => FIXED_NOW })
    await wired.init()
    const liveSigned = await wired.shareSignature('https://app.example.com/panel')
    check('shareSignature signs once credentials exist',
      liveSigned.ok === true && liveSigned.mode === 'live' && liveSigned.appId === 'wx-app-id', liveSigned)
    check('shareSignature used the injected fetch', wiredCalls.length === 2, wiredCalls)

    const cleared = await service.setShareConfig({ appId: '', appSecret: '' })
    check('credentials can be cleared back to sandbox',
      cleared.ok === true && cleared.mode === 'sandbox', cleared)
  } finally {
    await rm(dir, { recursive: true, force: true })
  }

  for (const [key, value] of savedEnv) {
    if (value === undefined) delete process.env[key]
    else process.env[key] = value
  }

  console.log(`\n${passes} passed, ${failures} failed`)
  if (failures > 0) process.exit(1)
}

await main()
