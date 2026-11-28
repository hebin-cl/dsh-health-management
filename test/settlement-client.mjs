import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'

const source = await readFile(new URL('../client.js', import.meta.url), 'utf8')

assert.match(source, /function SettlementShareModal\(/)
assert.match(source, /rasteriseSettlement/)
assert.match(source, /navigator\.canShare\(\{ files: \[file\] \}\)/)
assert.match(source, /navigator\.share\(\{ files: \[file\], title: card\.title, text: card\.text \}\)/)
assert.match(source, /cause\?\.name === 'AbortError'/)
assert.match(source, /已取消系统分享/)
assert.match(source, /if \(showAlias\) query\.set\('alias', alias\)/)
assert.doesNotMatch(source, /function weeklyReviewText\(\{ memberName/)
assert.doesNotMatch(source, /function seasonReviewText\(\{ memberName/)
assert.doesNotMatch(source, /function metabolicWeeklyText\(\{ memberName/)
assert.match(source, /PNG 导出不可用，已改为保存 SVG/)
assert.match(source, /kind: 'settlementShare', shareKind: 'daily'/)
assert.match(source, /onOpenSettlement\?\.\('weekly'/)
assert.match(source, /onOpenSettlement\?\.\('season'/)
assert.match(source, /当前数据来自已选成员/)
assert.match(source, /插件不会自动访问微信、写入手机相册或公开发布/)
assert.match(source, /showIndicators: String\(showIndicators\)/)
assert.match(source, /initialKind === 'season' && firstGoal\?\.code === 'lean_muscle'/)
assert.match(source, /function chooseKind\(next\)[\s\S]{0,180}setShowIndicators\(true\)/)
assert.match(source, /title: goalCode === 'lean_muscle' && kind === 'season' \? '显示核心数据对比'/)
assert.match(source, /赛季结算默认展示体脂率、BMI 等基线与最新值/)

// The header version badge must come from the Host, never a typed-in number:
// a hardcoded badge is how 1.5 ended up advertising "1.3 预览".
assert.doesNotMatch(source, /\d+\.\d+ 预览/, 'the header must not hardcode a version')
assert.match(source, /version: data\?\.version/)
assert.match(source, /const versionLabel = typeof props\.version === 'string'/)

// The basic flow never calls a third-party rendering endpoint, and the WeChat
// card path may only run once the Host has signed the page: the SDK call is
// gated on `mode === 'live'`, so a sandbox answer can never reach wx.config and
// no credential secret is ever needed in the browser.
const modalStart = source.indexOf('function SettlementShareModal(')
const modalEnd = source.indexOf('function WeeklyReviewModal(', modalStart)
const modal = source.slice(modalStart, modalEnd)
assert.ok(modalStart >= 0 && modalEnd > modalStart)
assert.doesNotMatch(modal, /open-douyin|api\.weixin\.qq\.com|XMLHttpRequest/)
assert.doesNotMatch(modal, /已发朋友圈|已发布到抖音|自动发布成功|已发送给好友/)
assert.match(modal, /直接分享/)
assert.match(modal, /postAction\('sharePrepare'/)
assert.match(modal, /postAction\('shareSignature'/)
assert.match(modal, /signed\.mode === 'live' && signed\.signature && wx\?\.config/)

console.log('ok - settlement client exposes preview, local export, privacy controls and honest share fallbacks')
