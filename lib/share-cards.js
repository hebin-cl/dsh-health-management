/**
 * Privacy-first, pure SVG share cards for management-goal progress payloads.
 *
 * The Host supplies an already-built goal progress object. This module neither
 * imports storage nor reads records/member identity fields. It only selects the
 * public behaviour-account and descriptive-statistic fields listed below.
 */

export const SHARE_FORMATS = Object.freeze({
  classic: Object.freeze({ width: 1080, height: 1440, ratio: '3:4' }),
  story: Object.freeze({ width: 1080, height: 1920, ratio: '9:16' }),
})

const GOAL_META = {
  lean_muscle: {
    ledger: '薄肌账户',
    seasonTitle: '赛季结算预览',
    accounts: [
      { code: 'training', name: '大练', role: '本金', unit: 'min', metricLabel: '力量训练时长' },
      { code: 'protein', name: '大餐', role: '原料', unit: 'g', metricLabel: '蛋白质摄入量' },
      { code: 'sleep', name: '大睡', role: '修复', unit: 'h', metricLabel: '睡眠时长' },
      { code: 'water', name: '大水', role: '基础', unit: 'ml', metricLabel: '饮水量' },
    ],
  },
  metabolic: {
    ledger: '代谢对账簿',
    seasonTitle: '复查周期记录',
    accounts: [
      { code: 'measure', name: '测', role: '证据', unit: '次', metricLabel: '家庭监测' },
      { code: 'diet', name: '吃', role: '记录', unit: '餐', metricLabel: '餐次记录' },
      { code: 'move', name: '动', role: '活动', unit: 'min', metricLabel: '中等强度活动' },
      { code: 'sleep', name: '睡', role: '修复', unit: 'h', metricLabel: '睡眠时长' },
    ],
  },
}

const COLORS = Object.freeze({
  background: '#0B0D12',
  panel: '#151A22',
  green: '#D7FF3F',
  orange: '#FF5A2A',
  text: '#F2F4F8',
  muted: '#9AA4B2',
  line: '#2A323E',
})

const DISCLAIMER = '仅为自行记录与描述性统计，不构成诊断、治疗或用药建议'
const COMPANY_MARK = '杭州自衍智能科技有限公司'
const FONT_STACK = "'PingFang SC','Microsoft YaHei','Noto Sans CJK SC','Source Han Sans SC',system-ui,-apple-system,sans-serif"
const DAY_MS = 24 * 60 * 60 * 1000

const isObject = (value) => Boolean(value) && typeof value === 'object' && !Array.isArray(value)
const finite = (value) => (typeof value === 'number' && Number.isFinite(value) ? value : null)
const nonNegative = (value) => {
  const number = finite(value)
  return number === null ? null : Math.max(0, number)
}

function wellFormed(value) {
  let text = String(value ?? '')
  if (typeof text.toWellFormed === 'function') return text.toWellFormed()
  return text
    .replace(/([\uD800-\uDBFF])(?![\uDC00-\uDFFF])/g, '\uFFFD')
    .replace(/(?<![\uD800-\uDBFF])([\uDC00-\uDFFF])/g, '\uFFFD')
}

/** Strip controls, collapse whitespace and truncate by Unicode code point. */
function cleanText(value, max = 80) {
  const normalized = wellFormed(value)
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, ' ')
    .replace(/\s+/gu, ' ')
    .trim()
  return Array.from(normalized).slice(0, max).join('')
}

function escapeXml(value) {
  return String(value).replace(/[&<>"']/g, (character) => ({
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&apos;',
  })[character])
}

function numberText(value) {
  const number = finite(value)
  if (number === null) return '—'
  if (Number.isInteger(number)) return String(number)
  return number.toFixed(2).replace(/0+$/, '').replace(/\.$/, '')
}

function countText(value) {
  return cleanText(numberText(nonNegative(value) ?? 0), 12)
}

function withUnit(value, unit) {
  if (value === null || value === undefined || value === '') return '—'
  const display = cleanText(value, 40)
  const suffix = cleanText(unit, 12)
  if (!suffix || display.endsWith(suffix)) return display
  return suffix === '%' ? `${display}%` : `${display} ${suffix}`
}

function pad2(value) {
  return String(value).padStart(2, '0')
}

function localDayKey(value) {
  const date = value instanceof Date ? value : new Date(value)
  return `${date.getFullYear()}-${pad2(date.getMonth() + 1)}-${pad2(date.getDate())}`
}

function validDay(value) {
  const text = typeof value === 'string' ? value.slice(0, 10) : ''
  return /^\d{4}-\d{2}-\d{2}$/.test(text) ? text : null
}

function dateOnly(value) {
  const direct = validDay(value)
  if (direct) return direct
  if (typeof value === 'number' && Number.isFinite(value)) return localDayKey(value)
  return '—'
}

function shiftDay(day, offset) {
  const date = new Date(`${day}T12:00:00`)
  date.setDate(date.getDate() + offset)
  return localDayKey(date)
}

function weekdayOf(day) {
  return '日一二三四五六'[new Date(`${day}T12:00:00`).getDay()] ?? '—'
}

function valuePresent(day) {
  return Boolean(day)
    && (day.hasRecord === true || day.display !== null && day.display !== undefined || finite(day.value) !== null)
}

function dailyValue(today, unit) {
  if (!valuePresent(today)) return '—'
  if (today.display !== null && today.display !== undefined && today.display !== '') {
    return withUnit(today.display, unit)
  }
  return withUnit(numberText(today.value), unit)
}

/** Keep the four canonical accounts even when a sparse/empty fixture is used. */
function accountBases(goal) {
  const defaults = GOAL_META[goal.code].accounts
  const supplied = Array.isArray(goal.accounts) ? goal.accounts.filter(isObject).slice(0, 4) : []
  const result = supplied.map((raw, index) => {
    const fallback = defaults.find((item) => item.code === raw.code) ?? defaults[index]
    return {
      raw,
      code: cleanText(raw.code ?? fallback.code, 24) || fallback.code,
      name: cleanText(raw.name ?? fallback.name, 12) || fallback.name,
      role: cleanText(raw.role ?? fallback.role, 12),
      unit: cleanText(raw.unit ?? fallback.unit, 12),
      metricLabel: cleanText(raw.metricLabel ?? raw.valueLabel ?? fallback.metricLabel, 18)
        || fallback.metricLabel,
    }
  })
  for (const fallback of defaults) {
    if (result.length >= 4) break
    if (result.some((item) => item.code === fallback.code)) continue
    result.push({ raw: {}, ...fallback })
  }
  return result
}

function reviewOf(goal) {
  const review = goal.code === 'metabolic' ? goal.metabolic?.review : goal.seasonReview
  return isObject(review) ? review : null
}

function periodFor(goal, kind, now, weekly) {
  if (kind === 'daily') {
    const firstToday = Array.isArray(goal.accounts)
      ? goal.accounts.find((account) => validDay(account?.today?.date))
      : null
    return `${validDay(firstToday?.today?.date) ?? localDayKey(now)} · 今日`
  }
  if (kind === 'weekly') {
    const end = validDay(weekly?.end) ?? localDayKey(now)
    const start = validDay(weekly?.start) ?? shiftDay(end, -6)
    return `${start} — ${end}`
  }
  const season = isObject(goal.season) ? goal.season : {}
  if (!isObject(goal.season) && !reviewOf(goal)) {
    return goal.code === 'metabolic' ? '尚无复查周期' : '尚无赛季'
  }
  const no = nonNegative(season.no) ?? 1
  const week = nonNegative(season.week) ?? 1
  const weeks = nonNegative(season.weeks) ?? 12
  const cycle = goal.code === 'metabolic' ? `第 ${countText(no)} 个复查周期` : `第 ${countText(no)} 赛季`
  const started = validDay(season.startedAt)
  return `${cycle} · 第 ${countText(week)} 周 / ${countText(weeks)} 周${started ? ` · ${started} 起` : ''}`
}

function titleFor(goal, kind) {
  const meta = GOAL_META[goal.code]
  if (kind === 'daily') return `${meta.ledger} · 健康日报`
  if (kind === 'weekly') return `${meta.ledger} · 健康周报`
  return `${meta.ledger} · ${meta.seasonTitle}`
}

function buildDailyModel(goal, showValues) {
  const accounts = accountBases(goal).map((account) => {
    const today = isObject(account.raw.today) ? account.raw.today : {}
    const status = today.met === true ? '已存入' : valuePresent(today) ? '有记录' : '未记录'
    return {
      ...account,
      status,
      met: today.met === true,
      value: showValues ? dailyValue(today, account.unit) : null,
    }
  })
  const review = reviewOf(goal)
  const deposits = accounts.filter((account) => account.met).length
  const max = accounts.length
  const coverage = isObject(goal.coverage) ? goal.coverage : {}
  const recordDays7 = nonNegative(coverage.recordDays7) ?? 0
  const recordDays30 = nonNegative(coverage.recordDays30) ?? 0
  const measured = nonNegative(coverage.measured) ?? 0
  const evaluable = nonNegative(coverage.evaluable) ?? 0
  return {
    accounts,
    deposits,
    max,
    heroLabel: '今日存入 / 今日账户',
    coverage: `近 7 天 ${countText(recordDays7)} 天 · 近 30 天 ${countText(recordDays30)} 天有记录`,
    coverageDetail: `四账户记录覆盖 ${countText(measured)} / ${countText(evaluable)}`,
    status: review ? (goal.code === 'metabolic' ? '复查周期记录中' : '赛季记录中') : null,
  }
}

function buildWeeklyModel(goal, now) {
  const weekly = isObject(goal.weekly) ? goal.weekly : {}
  const end = validDay(weekly.end) ?? localDayKey(now)
  const start = validDay(weekly.start) ?? shiftDay(end, -6)
  const accounts = accountBases(goal).map((account) => {
    const sourceDays = Array.isArray(account.raw.week?.days) ? account.raw.week.days : []
    const days = Array.from({ length: 7 }, (_, index) => {
      const raw = isObject(sourceDays[index]) ? sourceDays[index] : {}
      const date = validDay(raw.date) ?? shiftDay(start, index)
      return {
        date,
        weekday: cleanText(raw.weekday ?? weekdayOf(date), 1) || weekdayOf(date),
        met: raw.met === true,
        hasRecord: valuePresent(raw),
      }
    })
    const met = nonNegative(account.raw.week?.met) ?? days.filter((day) => day.met).length
    const max = nonNegative(account.raw.week?.max) ?? 7
    return { ...account, days, met, max }
  })
  const deposits = nonNegative(weekly.deposits) ?? accounts.reduce((sum, account) => sum + account.met, 0)
  const max = nonNegative(weekly.max) ?? accounts.reduce((sum, account) => sum + account.max, 0)
  const coverage = isObject(goal.coverage) ? goal.coverage : {}
  const recordDays = nonNegative(weekly.recordDays) ?? nonNegative(coverage.recordDays7) ?? 0
  return {
    accounts,
    deposits,
    max,
    heroLabel: '近 7 天累计存入 / 当前上限',
    coverage: `记录覆盖 ${countText(recordDays)} / 7 天`,
    coverageDetail: '七天格子：存入 / 有记录 / 未记录',
    status: null,
  }
}

function buildSeasonModel(goal) {
  const review = reviewOf(goal)
  const byAccount = Array.isArray(review?.byAccount) ? review.byAccount.filter(isObject) : []
  const accounts = accountBases(goal).map((account) => {
    const entry = byAccount.find((item) => item.code === account.code)
      ?? (isObject(account.raw.season) ? account.raw.season : {})
    return {
      ...account,
      deposits: nonNegative(entry.deposits) ?? 0,
      max: nonNegative(entry.max) ?? 0,
    }
  })
  const deposits = nonNegative(review?.deposits) ?? accounts.reduce((sum, account) => sum + account.deposits, 0)
  const max = nonNegative(review?.max) ?? accounts.reduce((sum, account) => sum + account.max, 0)
  const season = isObject(goal.season) ? goal.season : {}
  const elapsed = nonNegative(review?.days) ?? nonNegative(season.day) ?? 0
  const recordDays = nonNegative(review?.recordDays) ?? 0
  const ended = review?.ended === true || season.ended === true
  const hasCycle = isObject(goal.season) || isObject(review)
  const status = !hasCycle
    ? '尚无周期记录 · 开始赛季或复查周期后再生成'
    : goal.code === 'metabolic'
      ? ended ? '复查周期时间已结束 · 仅为记录汇总' : '复查周期进行中 · 仅为记录汇总'
      : ended ? '赛季时间已结束 · 结算预览' : '赛季进行中 · 结算预览'
  return {
    accounts,
    deposits,
    max,
    empty: !hasCycle,
    heroLabel: goal.code === 'metabolic' ? '本复查周期累计存入 / 当前上限' : '本赛季累计存入 / 当前上限',
    coverage: hasCycle
      ? `记录覆盖 ${countText(recordDays)} / ${countText(elapsed)} 天`
      : '记录覆盖：尚无周期可汇总',
    coverageDetail: status,
    status,
    weeks: nonNegative(season.weeks) ?? 12,
    currentWeek: nonNegative(season.week) ?? 0,
    ended,
  }
}

function bodyIndicators(goal) {
  const source = Array.isArray(goal.seasonReview?.body) ? goal.seasonReview.body : []
  const priority = { bodyfat: 0, bmi: 1, weight: 2, muscle: 3, waist: 4 }
  const ordered = source
    .filter(isObject)
    .slice()
    .sort((left, right) => (priority[left.metric] ?? 9) - (priority[right.metric] ?? 9))
  const rows = ordered.slice(0, 5).flatMap((row) => {
    const baseline = finite(row.baseline)
    const latest = finite(row.latest)
    if (baseline === null && latest === null) return []
    const unit = cleanText(row.unit, 12)
    const name = cleanText(row.name ?? row.metric ?? '体成分', 16)
    const value = `${numberText(baseline)} → ${numberText(latest)}${unit ? ` ${unit}` : ''}`
    const single = row.single === true || row.singleMeasurement === true
    let deltaText
    if (single) {
      deltaText = '— · 仅有 1 次可比基线不足'
    } else if (row.deltaDisplay !== null && row.deltaDisplay !== undefined && row.deltaDisplay !== '') {
      deltaText = cleanText(row.deltaDisplay, 40)
    } else if (finite(row.delta) !== null) {
      const delta = row.delta
      const sign = delta > 0 ? '+' : delta < 0 ? '-' : ''
      deltaText = withUnit(`${sign}${numberText(Math.abs(delta))}`, unit)
    } else {
      deltaText = '— · 可比记录不足'
    }
    const trend = (Array.isArray(row.trend) ? row.trend : [])
      .filter((point) => isObject(point) && finite(point.value) !== null)
      .map((point) => ({ at: dateOnly(point.at), value: point.value }))
      .slice(-16)
    const baselineDate = dateOnly(row.baselineAt)
    const latestDate = dateOnly(row.latestAt)
    return [{
      name,
      value,
      trend,
      detail: `delta：${deltaText} · 基线 ${baselineDate} → 最新 ${latestDate}`,
      text: `${name}：${value}；delta：${deltaText}；基线 ${baselineDate}；最新 ${latestDate}`,
    }]
  })
  return {
    title: '核心体成分趋势 · 基线 → 最新',
    rows,
    empty: '暂无可展示的体成分记录',
    trendRows: true,
  }
}

function metabolicIndicators(goal, kind) {
  const statementRows = Array.isArray(goal.metabolic?.statement?.rows)
    ? goal.metabolic.statement.rows
    : Array.isArray(goal.metabolic?.review?.statement) ? goal.metabolic.review.statement : []
  const objects = statementRows.filter(isObject)
  const core = objects.some((row) => row.role === 'core')
    ? objects.filter((row) => row.role === 'core')
    : objects
  const review = goal.metabolic?.review
  const rows = core.slice(0, 5).flatMap((row) => {
    const rawValue = row.currentDisplay ?? row.latestDisplay ?? row.current ?? row.latest
    if (rawValue === null || rawValue === undefined || rawValue === '') return []
    const name = cleanText(row.name ?? row.code ?? '指标', 16)
    const value = withUnit(rawValue, row.unit)
    const measuredAt = row.measuredAt ?? row.latestAt
    const date = dateOnly(measuredAt)
    let coverage = `记录日期 ${date}`
    if (row.code === 'bp' && nonNegative(row.count7) !== null && row.count7 > 0) {
      coverage = `近 7 天 ${countText(nonNegative(row.days7) ?? 0)} 天 / ${countText(row.count7)} 次 · 截至 ${date}`
    } else if (row.code === 'fpg' && nonNegative(row.count30) !== null) {
      coverage = `近 30 天 ${countText(row.count30)} 次 · 记录日期 ${date}`
    }
    if (kind === 'season' && nonNegative(review?.recordDays) !== null) {
      coverage += ` · 周期记录 ${countText(review.recordDays)} 天`
    }
    return [{ name, value, detail: coverage, text: `${name}：${value}；${coverage}` }]
  })
  return { title: '代谢指标记录 · 仅数值、日期与样本覆盖', rows, empty: '暂无可展示的代谢指标记录' }
}

function indicatorsFor(goal, kind, showIndicators) {
  if (!showIndicators || kind === 'daily') return null
  if (goal.code === 'lean_muscle') return kind === 'season' ? bodyIndicators(goal) : null
  return metabolicIndicators(goal, kind)
}

function normalizeOptions(options) {
  if (!isObject(options)) throw new Error('options 必须是对象')
  const format = options.format ?? 'classic'
  if (!Object.hasOwn(SHARE_FORMATS, format)) throw new Error("format 必须为 'classic' 或 'story'")
  for (const key of ['showAlias', 'showValues', 'showIndicators']) {
    if (options[key] !== undefined && typeof options[key] !== 'boolean') {
      throw new Error(`${key} 必须是布尔值`)
    }
  }
  if (options.alias !== undefined && typeof options.alias !== 'string') {
    throw new Error('alias 必须是字符串')
  }
  return {
    format,
    showAlias: options.showAlias ?? false,
    alias: cleanText(options.alias ?? '我', 16) || '我',
    showValues: options.showValues ?? true,
    showIndicators: options.showIndicators ?? false,
  }
}

function buildPlainText({ title, period, kind, model, indicators, options }) {
  const lines = [title, `周期：${period}`]
  if (options.showAlias) lines.push(`记录昵称：${options.alias}`)
  lines.push(`${model.heroLabel}：${
    model.empty ? '— / —' : `${countText(model.deposits)} / ${countText(model.max)}`
  } 笔`)
  if (model.status) lines.push(`状态：${model.status}`)
  lines.push(`记录覆盖：${model.coverage.replace(/^记录覆盖[:：]?\s*/, '')}`)
  lines.push('四账户：')
  for (const account of model.accounts) {
    if (kind === 'daily') {
      const value = options.showValues ? ` · ${account.value}` : ' · 行为数值已隐藏'
      lines.push(`- ${account.name}（${account.metricLabel}）：${account.status}${value}`)
    } else if (kind === 'weekly') {
      const grid = account.days.map((day) => day.met ? '存' : day.hasRecord ? '记' : '—').join(' ')
      lines.push(`- ${account.name} · ${account.metricLabel}：${countText(account.met)} / ${countText(account.max)} 天 · ${grid}`)
    } else if (model.empty) {
      lines.push(`- ${account.name} · ${account.metricLabel}：—`)
    } else {
      lines.push(`- ${account.name} · ${account.metricLabel}：${countText(account.deposits)} / ${countText(account.max)} 笔`)
    }
  }
  if (indicators) {
    lines.push(`【${indicators.title}】`)
    if (indicators.rows.length === 0) lines.push(indicators.empty)
    else for (const row of indicators.rows) lines.push(`- ${row.text}`)
  }
  lines.push(DISCLAIMER)
  return lines.join('\n')
}

/** Build the original, self-contained SVG. All dynamic text is XML-escaped. */
function renderSvg({ title, period, kind, goalCode, model, indicators, options, format }) {
  const dimensions = SHARE_FORMATS[format]
  const { width, height } = dimensions
  const story = format === 'story'
  // Story weekly/season cards reserve 210 px at both ends for platform UI.
  const top = story ? 210 : 64
  const footerY = story ? 1660 : 1324
  const heroY = top + 140
  const heroH = kind === 'daily' ? 190 : 180
  const contentY = heroY + heroH + 44
  const accountStart = contentY + 30
  const parts = []
  const push = (value) => parts.push(value)
  const text = (x, y, value, settings = {}) => {
    const {
      size = 24,
      fill = COLORS.text,
      weight = 400,
      anchor = 'start',
      max = 40,
      opacity = 1,
      spacing = 0,
    } = settings
    push(`<text x="${x}" y="${y}" fill="${fill}" font-size="${size}" font-weight="${weight}" text-anchor="${anchor}" opacity="${opacity}" letter-spacing="${spacing}">${escapeXml(cleanText(value, max))}</text>`)
  }

  push(`<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}" role="img" aria-labelledby="share-title share-desc">`)
  push(`<title id="share-title">${escapeXml(title)}</title>`)
  push(`<desc id="share-desc">${escapeXml(`${period}。${DISCLAIMER}`)}</desc>`)
  push('<defs>')
  push(`<linearGradient id="bg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${COLORS.background}"/><stop offset="1" stop-color="${COLORS.panel}"/></linearGradient>`)
  push(`<linearGradient id="hero" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="${COLORS.panel}"/><stop offset="1" stop-color="#1B222C"/></linearGradient>`)
  push(`<linearGradient id="deposit" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="${COLORS.green}"/><stop offset="1" stop-color="#B9EA38"/></linearGradient>`)
  push('</defs>')
  push(`<g font-family="${FONT_STACK}">`)
  push('<rect width="1080" height="100%" fill="url(#bg)"/>')
  push(`<circle cx="1010" cy="${story ? 250 : 80}" r="240" fill="${COLORS.green}" opacity="0.035"/>`)
  push(`<circle cx="30" cy="${height - 80}" r="210" fill="${COLORS.orange}" opacity="0.035"/>`)
  push(`<rect x="64" y="${top - 28}" width="72" height="5" rx="2.5" fill="${COLORS.green}"/>`)
  push(`<rect x="144" y="${top - 28}" width="22" height="5" rx="2.5" fill="${COLORS.orange}"/>`)

  const eyebrow = kind === 'daily' ? 'HEALTH LEDGER / DAILY' : kind === 'weekly' ? 'HEALTH LEDGER / WEEKLY' : goalCode === 'metabolic' ? 'HEALTH LEDGER / REVIEW CYCLE' : 'HEALTH LEDGER / SEASON'
  text(64, top, eyebrow, { size: 19, fill: COLORS.green, weight: 650, max: 34, spacing: 1.4 })
  if (options.showAlias) {
    text(1016, top, `@ ${options.alias}`, {
      size: 18,
      fill: COLORS.muted,
      anchor: 'end',
      max: 19,
    })
  }
  text(64, top + 66, title, { size: 46, weight: 750, max: 24 })
  text(64, top + 112, period, { size: 24, fill: COLORS.muted, max: 40 })

  const heroValue = model.empty
    ? '— / —'
    : `${countText(model.deposits)} / ${countText(model.max)}`
  const dailyCardH = story ? 260 : 210
  const weeklyRowH = story ? (indicators ? 126 : 176) : (indicators ? 108 : 124)
  const seasonRowH = story ? (indicators ? 96 : 136) : (indicators ? 76 : 100)

  push(`<rect x="64" y="${heroY}" width="952" height="${heroH}" rx="30" fill="url(#hero)" stroke="${COLORS.line}"/>`)
  push(`<rect x="64" y="${heroY}" width="7" height="${heroH}" rx="3.5" fill="${COLORS.green}"/>`)
  text(94, heroY + 43, model.heroLabel, { size: 22, fill: COLORS.muted, max: 30 })
  text(94, heroY + 137, heroValue, { size: 70, fill: COLORS.green, weight: 780, max: 16 })
  text(1016 - 28, heroY + 72, model.coverage, { size: 24, weight: 600, anchor: 'end', max: 30 })
  text(1016 - 28, heroY + 115, model.coverageDetail, { size: 19, fill: COLORS.muted, anchor: 'end', max: 36 })
  text(1016 - 28, heroY + 151, '存入笔数 · 描述性统计', { size: 17, fill: COLORS.orange, anchor: 'end', max: 24 })

  const sectionTitle = kind === 'daily' ? '四账户 · 今日状态' : kind === 'weekly' ? '四账户 · 七天格子' : '四账户 · 周期对账'
  text(64, contentY, sectionTitle, { size: 25, weight: 650, max: 28 })

  if (kind === 'daily') {
    const cardW = 466
    const cardH = dailyCardH
    for (let index = 0; index < model.accounts.length; index += 1) {
      const account = model.accounts[index]
      const x = 64 + (index % 2) * (cardW + 20)
      const y = accountStart + Math.floor(index / 2) * (cardH + 20)
      const statusColor = account.status === '已存入' ? COLORS.green : account.status === '有记录' ? COLORS.orange : COLORS.muted
      push(`<rect x="${x}" y="${y}" width="${cardW}" height="${cardH}" rx="24" fill="${COLORS.panel}" stroke="${COLORS.line}"/>`)
      text(x + 28, y + 49, account.name, { size: 31, weight: 700, max: 7 })
      push(`<circle cx="${x + cardW - 151}" cy="${y + 40}" r="5" fill="${statusColor}"/>`)
      text(x + cardW - 28, y + 48, account.status, { size: 21, fill: statusColor, weight: 600, anchor: 'end', max: 6 })
      text(x + 28, y + 84, `${account.role} · ${account.metricLabel}`, { size: 18, fill: COLORS.muted, max: 22 })
      text(x + 28, y + 132, options.showValues ? '今日行为值' : '今日行为值已隐藏', { size: 18, fill: COLORS.muted, max: 18 })
      text(x + 28, y + cardH - 38, options.showValues ? account.value : '—', { size: 35, weight: 650, max: 25 })
    }
    const coverageY = accountStart + 2 * cardH + 48
    push(`<rect x="64" y="${coverageY}" width="952" height="130" rx="24" fill="${COLORS.panel}" stroke="${COLORS.line}"/>`)
    text(94, coverageY + 52, model.coverage, { size: 25, weight: 600, max: 38 })
    text(94, coverageY + 92, model.coverageDetail, { size: 20, fill: COLORS.muted, max: 42 })
  } else if (kind === 'weekly') {
    text(1016, contentY, '绿：已存入  橙：有记录  灰：未记录', { size: 18, fill: COLORS.muted, anchor: 'end', max: 30 })
    const rowH = weeklyRowH
    const cellH = rowH - 32
    for (let index = 0; index < model.accounts.length; index += 1) {
      const account = model.accounts[index]
      const y = accountStart + index * (rowH + 14)
      push(`<rect x="64" y="${y}" width="952" height="${rowH}" rx="22" fill="${COLORS.panel}" stroke="${COLORS.line}"/>`)
      text(92, y + 43, account.name, { size: 29, weight: 700, max: 8 })
      text(92, y + 79, `${account.metricLabel} · ${countText(account.met)} / ${countText(account.max)} 天`, { size: 18, fill: COLORS.green, max: 18 })
      for (let dayIndex = 0; dayIndex < 7; dayIndex += 1) {
        const day = account.days[dayIndex]
        const x = 304 + dayIndex * 94
        const fill = day.met ? COLORS.green : day.hasRecord ? COLORS.orange : COLORS.background
        const foreground = day.met ? COLORS.background : day.hasRecord ? COLORS.text : COLORS.muted
        push(`<rect x="${x}" y="${y + 16}" width="82" height="${cellH}" rx="15" fill="${fill}" stroke="${day.met || day.hasRecord ? fill : COLORS.line}"/>`)
        text(x + 41, y + rowH * 0.32, day.weekday, { size: 18, fill: foreground, weight: 650, anchor: 'middle', max: 1 })
        text(x + 41, y + rowH * 0.58, `${Number(day.date.slice(-2))}日`, { size: 17, fill: foreground, anchor: 'middle', max: 4 })
        text(x + 41, y + rowH * 0.82, day.met ? '存' : day.hasRecord ? '记' : '—', { size: 14, fill: foreground, weight: 700, anchor: 'middle', max: 1 })
      }
    }
  } else {
    const rowH = seasonRowH
    for (let index = 0; index < model.accounts.length; index += 1) {
      const account = model.accounts[index]
      const y = accountStart + index * (rowH + 14)
      const ratio = account.max > 0 ? Math.min(1, account.deposits / account.max) : 0
      push(`<rect x="64" y="${y}" width="952" height="${rowH}" rx="22" fill="${COLORS.panel}" stroke="${COLORS.line}"/>`)
      text(92, y + (story ? 55 : 46), account.name, { size: 28, weight: 700, max: 10 })
      text(92, y + (story ? 82 : 69), account.metricLabel, { size: 16, fill: COLORS.muted, max: 14 })
      push(`<rect x="304" y="${y + (story ? 39 : 30)}" width="500" height="16" rx="8" fill="${COLORS.background}"/>`)
      if (ratio > 0) push(`<rect x="304" y="${y + (story ? 39 : 30)}" width="${Math.max(16, 500 * ratio)}" height="16" rx="8" fill="url(#deposit)"/>`)
      text(984, y + (story ? 56 : 46), model.empty ? '—' : `${countText(account.deposits)} / ${countText(account.max)} 笔`, { size: 24, fill: COLORS.green, weight: 650, anchor: 'end', max: 20 })
    }
  }

  const accountRowsHeight = kind === 'daily'
    ? 2 * dailyCardH + 20 + 178
    : kind === 'weekly'
      ? 4 * weeklyRowH + 3 * 14
      : 4 * seasonRowH + 3 * 14
  const indicatorY = accountStart + accountRowsHeight + 36
  if (kind === 'season' && !indicators && !model.empty) {
    const railY = indicatorY
    text(64, railY, '12 周节奏 · 记录到的周次', { size: 23, weight: 650, max: 30 })
    const totalWeeks = Math.max(1, Math.min(12, Number(model.weeks) || 12))
    const gap = (952 - totalWeeks * 54) / Math.max(1, totalWeeks - 1)
    for (let index = 0; index < totalWeeks; index += 1) {
      const x = 64 + index * (54 + gap)
      const reached = index < model.currentWeek
      const current = !model.ended && index === model.currentWeek - 1
      push(`<rect x="${x}" y="${railY + 32}" width="54" height="34" rx="9" fill="${reached ? COLORS.green : COLORS.panel}" stroke="${current ? COLORS.orange : COLORS.line}" stroke-width="${current ? 3 : 1}"/>`)
      text(x + 27, railY + 55, `W${index + 1}`, {
        size: 13, weight: 700, anchor: 'middle', max: 3,
        fill: reached ? COLORS.background : COLORS.muted,
      })
    }
    text(64, railY + 96, model.ended
      ? '周期时间已结束 · 仅汇总记录，不评价效果'
      : `已进入第 ${countText(model.currentWeek)} / ${countText(totalWeeks)} 周 · 后续周次为待记录`,
    { size: 18, fill: COLORS.muted, max: 42 })
  }
  if (indicators) {
    text(64, indicatorY, indicators.title, { size: 23, weight: 650, max: 32 })
    if (indicators.trendRows) {
      text(1016, indicatorY, '橙 · 基线    绿 · 最新', {
        size: 16, fill: COLORS.muted, anchor: 'end', max: 24,
      })
    }
    const rowH = indicators.trendRows ? (story ? 86 : 78) : (story ? 62 : 56)
    if (indicators.rows.length === 0) {
      text(88, indicatorY + 48, indicators.empty, { size: 21, fill: COLORS.muted, max: 32 })
    }
    for (let index = 0; index < indicators.rows.length; index += 1) {
      const row = indicators.rows[index]
      const y = indicatorY + 24 + index * rowH
      push(`<rect x="64" y="${y}" width="952" height="${rowH - 6}" rx="15" fill="${COLORS.panel}" opacity="0.88"/>`)
      text(88, y + 24, row.name, { size: 20, weight: 650, max: 12 })
      text(330, y + 24, row.value, { size: 21, fill: COLORS.text, weight: 600, max: 30 })
      text(88, y + 50, row.detail, { size: 15, fill: COLORS.muted, max: 42 })
      if (indicators.trendRows) {
        const chartX = 740
        const chartW = 260
        const chartY = y + 10
        const chartH = 42
        push(`<rect x="${chartX}" y="${chartY}" width="${chartW}" height="${chartH}" rx="10" fill="${COLORS.background}" opacity="0.78"/>`)
        const trend = (row.trend ?? []).filter((point) => finite(point?.value) !== null)
        if (trend.length >= 2) {
          const values = trend.map((point) => point.value)
          const low = Math.min(...values)
          const high = Math.max(...values)
          const span = high - low || 1
          const pad = 6
          const plotted = trend.map((point, trendIndex) => ({
            x: chartX + 10 + (chartW - 20) * (trendIndex / (trend.length - 1)),
            y: chartY + chartH - pad - ((point.value - low) / span) * (chartH - pad * 2),
          }))
          const d = plotted
            .map((point, pointIndex) => `${pointIndex === 0 ? 'M' : 'L'} ${point.x.toFixed(1)} ${point.y.toFixed(1)}`)
            .join(' ')
          push(`<path d="${d}" fill="none" stroke="${COLORS.green}" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" opacity="0.86"/>`)
          for (let pointIndex = 1; pointIndex < plotted.length - 1; pointIndex += 1) {
            push(`<circle cx="${plotted[pointIndex].x.toFixed(1)}" cy="${plotted[pointIndex].y.toFixed(1)}" r="2.7" fill="${COLORS.green}" opacity="0.66"/>`)
          }
          const first = plotted[0]
          const last = plotted[plotted.length - 1]
          push(`<circle cx="${first.x.toFixed(1)}" cy="${first.y.toFixed(1)}" r="5" fill="${COLORS.panel}" stroke="${COLORS.orange}" stroke-width="3"/>`)
          push(`<circle cx="${last.x.toFixed(1)}" cy="${last.y.toFixed(1)}" r="5.5" fill="${COLORS.green}" stroke="${COLORS.background}" stroke-width="2"/>`)
        } else if (trend.length === 1) {
          push(`<circle cx="${chartX + chartW / 2}" cy="${chartY + chartH / 2}" r="5" fill="${COLORS.panel}" stroke="${COLORS.orange}" stroke-width="3"/>`)
        } else {
          text(chartX + 12, chartY + 26, '趋势需至少 2 次记录', {
            size: 13, fill: COLORS.muted, max: 18,
          })
        }
      }
    }
  }

  push(`<rect x="64" y="${footerY - 27}" width="952" height="1" fill="${COLORS.line}"/>`)
  text(64, footerY, DISCLAIMER, { size: 20, fill: COLORS.muted, max: 40 })
  text(64, footerY + 30, '健康结算分享 · 只陈列记录，不做结论', { size: 17, fill: COLORS.orange, max: 32 })
  text(1016, footerY + 30, `${dimensions.ratio} · ${goalCode === 'metabolic' ? 'METABOLIC' : 'LEAN MUSCLE'}`, { size: 16, fill: COLORS.muted, anchor: 'end', max: 28, spacing: 0.8 })
  text(1016, footerY + 58, COMPANY_MARK, {
    size: 15, fill: COLORS.muted, weight: 600, anchor: 'end', max: 24, opacity: 0.78,
  })
  push('</g></svg>')
  return parts.join('')
}

/**
 * Build a share-card model and SVG without touching health storage.
 *
 * @param {{ goal: object, kind?: 'daily'|'weekly'|'season', options?: object, now?: number }} input
 * @returns {{ ok: true, kind: string, goalCode: string, title: string, period: string, width: number, height: number, fileName: string, text: string, svg: string } | { ok: false, error: string }}
 */
export function buildShareCard(input = {}) {
  try {
    if (!isObject(input)) return { ok: false, error: '参数必须是对象' }
    const { goal, kind = 'daily', options = {}, now = Date.now() } = input
    if (!isObject(goal) || !Object.hasOwn(GOAL_META, goal.code)) {
      return { ok: false, error: 'goal 必填，且 code 必须为 lean_muscle 或 metabolic' }
    }
    if (!['daily', 'weekly', 'season'].includes(kind)) {
      return { ok: false, error: "kind 必须为 'daily'、'weekly' 或 'season'" }
    }
    if (!Number.isFinite(now) || now <= 0) return { ok: false, error: 'now 必须是有效时间戳' }
    const normalized = normalizeOptions(options)
    const model = kind === 'daily'
      ? buildDailyModel(goal, normalized.showValues)
      : kind === 'weekly'
        ? buildWeeklyModel(goal, now)
        : buildSeasonModel(goal)
    const title = titleFor(goal, kind)
    const period = periodFor(goal, kind, now, goal.weekly)
    const indicators = indicatorsFor(goal, kind, normalized.showIndicators)
    const shared = { title, period, kind, goalCode: goal.code, model, indicators, options: normalized }
    const text = buildPlainText(shared)
    const svg = renderSvg({ ...shared, format: normalized.format })
    const dimensions = SHARE_FORMATS[normalized.format]
    return {
      ok: true,
      kind,
      goalCode: goal.code,
      title,
      period,
      width: dimensions.width,
      height: dimensions.height,
      fileName: `health-${kind}-${goal.code}-${localDayKey(now)}-${normalized.format}.png`,
      text,
      svg,
    }
  } catch {
    return { ok: false, error: '分享卡参数或汇总数据无效' }
  }
}
