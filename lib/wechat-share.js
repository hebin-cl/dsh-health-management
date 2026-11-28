/**
 * WeChat (公众号 JS-SDK) share signing for the settlement cards.
 *
 * Why this module exists: the panel can already render a card locally, download
 * the PNG and hand a *file* to the system share sheet. None of that turns the
 * card into a WeChat link preview. The only official way to customise what a
 * WeChat user sees when sharing a page is the 公众号 JS-SDK:
 *
 *   server: GET cgi-bin/token -> GET cgi-bin/ticket/getticket -> sha1(canonical)
 *   page:   wx.config(signature) -> wx.ready -> updateAppMessageShareData
 *
 * WeChat exposes **no** server API that posts a message to a friend on the
 * user's behalf, so nothing here claims to have sent anything: the user still
 * taps the share entry. When no 公众号 credentials exist the mode is `sandbox`
 * and `signature` is null, which is a complete, usable state (the panel then
 * falls back to Web Share or the clipboard) rather than a fake success.
 */

import { createHash, randomBytes } from 'node:crypto'

/** JS interfaces a 公众号 page must enable to customise its share card. */
export const WECHAT_JSAPI_LIST = Object.freeze([
  'updateAppMessageShareData',
  'updateTimelineShareData',
])

/** Every shared caption carries this sentence. */
export const SHARE_DISCLAIMER = '仅为自行记录与描述性统计，不构成诊断、治疗或用药建议。'

export const WECHAT_API_BASE = 'https://api.weixin.qq.com'

/** Environment variables an operator can use instead of the local settings file. */
export const WECHAT_ENV_KEYS = Object.freeze({
  appId: 'DSH_HEALTH_WECHAT_APPID',
  appSecret: 'DSH_HEALTH_WECHAT_SECRET',
  publicBaseUrl: 'DSH_HEALTH_PUBLIC_BASE_URL',
})

/** The three report kinds the settlement flow can share. */
export const WECHAT_SHARE_KINDS = Object.freeze([
  { code: 'daily', name: '日报' },
  { code: 'weekly', name: '周报' },
  { code: 'season', name: '赛季结算' },
])

/** A real name never reaches a card; the panel's own alias does. */
export function shareAliasOf(member) {
  return member?.relation === 'self' ? '我' : '家人'
}

/** sha1, lowercase hex — WeChat's jsapi signature is sha1 over the canonical string. */
export function sha1Hex(text) {
  return createHash('sha1').update(String(text), 'utf8').digest('hex')
}

/**
 * The exact string WeChat hashes for `wx.config`. Kept separate so a test can
 * pin the field order: a wrong order yields "invalid signature" with no other
 * symptom, which is the classic way this integration silently breaks.
 */
export function jsapiCanonical({ ticket, nonceStr, timestamp, url }) {
  return `jsapi_ticket=${ticket}&noncestr=${nonceStr}&timestamp=${timestamp}&url=${url}`
}

/** Parse a page URL, accepting only http(s). Everything else becomes null. */
export function parsePageUrl(input) {
  const text = String(input ?? '').trim()
  if (text === '' || text.length > 512) return null
  try {
    const url = new URL(text)
    if (url.protocol !== 'http:' && url.protocol !== 'https:') return null
    if (!url.host) return null
    return url
  } catch {
    return null
  }
}

/** Public-safe summary of the 公众号 configuration. Never includes the secret. */
export function describeWechatMode({ appId, appSecret }) {
  const live = Boolean(appId && appSecret)
  return {
    mode: live ? 'live' : 'sandbox',
    appId: live ? appId : null,
    hasSecret: Boolean(appSecret),
    jsApiList: [...WECHAT_JSAPI_LIST],
    note: live
      ? '已配置公众号凭据：签名可以交给 wx.config 使用。'
      : '未配置公众号 AppID/AppSecret：只生成分享链接与文案，不走微信签名，wx.config 不会成功。',
  }
}

/**
 * Build the link-preview payload for a settlement card.
 *
 * The card itself already passed the panel's privacy filters (`showAlias`,
 * `showValues`, `showIndicators`), so the caption is reused verbatim; only the
 * link and the thumbnail are added here. No measurement is re-read.
 *
 * @param {object} input
 * @param {object} input.card     result of buildShareCard()
 * @param {string} input.kind     daily | weekly | season
 * @param {string} [input.pageUrl]
 * @param {number} [input.now]
 */
export function buildWechatSharePayload({ card, kind, pageUrl, now = Date.now() }) {
  const page = parsePageUrl(pageUrl)
  const link = page
    ? `${page.origin}${page.pathname}?dshh_share=${encodeURIComponent(kind)}`
    : null
  const imgUrl = page ? `${page.origin}/api/dsh-health/hero-art?v=4` : null
  const period = String(card?.period ?? '').split('\n')[0].trim()
  const description = (period || String(card?.text ?? '').split('\n')[1] || '记录与统计').slice(0, 60)
  return {
    ok: true,
    kind,
    title: card?.title ?? '健康分享',
    description,
    text: card?.text ?? '',
    link,
    imgUrl,
    disclaimer: SHARE_DISCLAIMER,
    generatedAt: new Date(now).toISOString(),
  }
}

function nonce(size = 8) {
  return randomBytes(size).toString('hex')
}

function count(value, fallback = 0) {
  return typeof value === 'number' && Number.isFinite(value) ? value : fallback
}

/**
 * access_token / jsapi_ticket cache with one in-flight fetch per credential.
 *
 * WeChat expires both after 7200 s and allows only 2000 token fetches a day, so
 * the cache is not an optimisation: without it the integration rate-limits
 * itself. A rejected fetch clears the slot so the next call retries.
 */
export class WechatShareTickets {
  /**
   * @param {object} [options]
   * @param {string} [options.appId]
   * @param {string} [options.appSecret]
   * @param {string} [options.apiBase]
   * @param {typeof fetch} [options.fetchImpl]
   * @param {() => number} [options.now]
   */
  constructor({
    appId = '',
    appSecret = '',
    apiBase = WECHAT_API_BASE,
    fetchImpl,
    now = () => Date.now(),
  } = {}) {
    this.appId = String(appId ?? '')
    this.appSecret = String(appSecret ?? '')
    this.apiBase = apiBase.replace(/\/+$/, '')
    this.fetchImpl = fetchImpl ?? globalThis.fetch
    this.now = now
    /** @type {{value: string, expiresAt: number} | undefined} */
    this.token = undefined
    /** @type {{value: string, expiresAt: number} | undefined} */
    this.ticket = undefined
    this.tokenFlight = undefined
    this.ticketFlight = undefined
  }

  get configured() {
    return this.appId !== '' && this.appSecret !== ''
  }

  status() {
    return describeWechatMode({ appId: this.appId, appSecret: this.appSecret })
  }

  /** Drop cached credentials (after WeChat reports an expired token, for example). */
  invalidate() {
    this.token = undefined
    this.ticket = undefined
  }

  async _json(url) {
    if (typeof this.fetchImpl !== 'function') {
      throw new Error('当前运行环境没有可用的 fetch，无法请求微信接口。')
    }
    const response = await this.fetchImpl(url, { method: 'GET' })
    if (!response || typeof response.json !== 'function') {
      throw new Error('微信接口返回了无法解析的响应。')
    }
    const body = await response.json()
    if (body && typeof body === 'object' && body.errcode && body.errcode !== 0) {
      const error = new Error(`微信接口错误 ${body.errcode}：${body.errmsg ?? '未知错误'}`)
      error.errcode = Number(body.errcode)
      throw error
    }
    return body ?? {}
  }

  /** Cached access_token. */
  async accessToken() {
    const cached = this.token
    if (cached && cached.expiresAt > this.now()) return cached.value
    if (this.tokenFlight) return this.tokenFlight
    this.tokenFlight = (async () => {
      const url = `${this.apiBase}/cgi-bin/token?grant_type=client_credential`
        + `&appid=${encodeURIComponent(this.appId)}&secret=${encodeURIComponent(this.appSecret)}`
      const body = await this._json(url)
      if (typeof body.access_token !== 'string' || body.access_token === '') {
        throw new Error(`获取 access_token 失败：${body.errmsg ?? '响应中没有 access_token'}`)
      }
      const ttl = Math.max(60, count(body.expires_in, 7200) - 300)
      this.token = { value: body.access_token, expiresAt: this.now() + ttl * 1000 }
      return this.token.value
    })()
    try {
      return await this.tokenFlight
    } finally {
      this.tokenFlight = undefined
    }
  }

  /** Cached jsapi_ticket. */
  async jsapiTicket() {
    const cached = this.ticket
    if (cached && cached.expiresAt > this.now()) return cached.value
    if (this.ticketFlight) return this.ticketFlight
    this.ticketFlight = (async () => {
      const token = await this.accessToken()
      const url = `${this.apiBase}/cgi-bin/ticket/getticket?access_token=${encodeURIComponent(token)}&type=jsapi`
      const body = await this._json(url)
      if (typeof body.ticket !== 'string' || body.ticket === '') {
        throw new Error(`获取 jsapi_ticket 失败：${body.errmsg ?? '响应中没有 ticket'}`)
      }
      const ttl = Math.max(60, count(body.expires_in, 7200) - 300)
      this.ticket = { value: body.ticket, expiresAt: this.now() + ttl * 1000 }
      return this.ticket.value
    })()
    try {
      return await this.ticketFlight
    } finally {
      this.ticketFlight = undefined
    }
  }

  /**
   * Sign one page URL for `wx.config`.
   * @param {string} url  absolute http(s) page URL; the hash is stripped
   */
  async signature(url) {
    if (!this.configured) {
      return { ok: true, ...this.status(), signature: null, canonical: null }
    }
    const page = parsePageUrl(url)
    if (!page) {
      return { ok: false, mode: 'live', error: '分享页面地址无效：需要浏览器里的 http(s) 绝对地址。' }
    }
    let ticket
    try {
      ticket = await this.jsapiTicket()
    } catch (error) {
      return { ok: false, mode: 'live', error: String(error?.message ?? error) }
    }
    const timestamp = Math.floor(this.now() / 1000)
    const nonceStr = nonce()
    const target = page.href.split('#')[0]
    const canonical = jsapiCanonical({ ticket, nonceStr, timestamp, url: target })
    return {
      ok: true,
      mode: 'live',
      appId: this.appId,
      timestamp,
      nonceStr,
      signature: sha1Hex(canonical),
      canonical,
      jsApiList: [...WECHAT_JSAPI_LIST],
    }
  }
}
