import assert from 'node:assert/strict'
import { SHARE_FORMATS, buildShareCard } from '../lib/share-cards.js'

const NOW = new Date(2026, 10, 26, 12, 0, 0).getTime()
const PRIVATE_NAME = '真实姓名_陈隐私'
const PRIVATE_ID = 'member-secret-id-001'
const DATES = ['2026-11-20', '2026-11-21', '2026-11-22', '2026-11-23', '2026-11-24', '2026-11-25', '2026-11-26']
const WEEKDAYS = ['五', '六', '日', '一', '二', '三', '四']

function days(met, recorded) {
  return DATES.map((date, index) => ({
    date,
    weekday: WEEKDAYS[index],
    met: met.includes(index),
    hasRecord: recorded.includes(index),
    value: recorded.includes(index) ? index + 1 : null,
    display: recorded.includes(index) ? String(index + 1) : null,
  }))
}

function leanGoal() {
  return {
    code: 'lean_muscle',
    name: '薄肌管理',
    member: { name: PRIVATE_NAME, id: PRIVATE_ID },
    conditions: [{ code: 'hypertension', label: '高血压' }],
    documents: [{ title: '私密病历', path: 'private-record.pdf' }],
    note: `${PRIVATE_NAME} 的私人备注`,
    accounts: [
      {
        code: 'training', name: '大练', role: '本金', unit: 'min',
        today: { met: true, hasRecord: true, value: 45, display: '45' },
        week: { met: 3, max: 7, days: days([1, 3, 6], [0, 1, 3, 5, 6]) },
        season: { deposits: 14, max: 31 },
      },
      {
        code: 'protein', name: '大餐', role: '原料', unit: 'g',
        today: { met: false, hasRecord: true, value: 82, display: '82' },
        week: { met: 4, max: 7, days: days([0, 2, 4, 6], [0, 1, 2, 4, 6]) },
        season: { deposits: 17, max: 31 },
      },
      {
        code: 'sleep', name: '大睡', role: '修复', unit: 'h',
        today: { met: false, hasRecord: false, value: null, display: null },
        week: { met: 2, max: 7, days: days([2, 5], [1, 2, 5]) },
        season: { deposits: 9, max: 31 },
      },
      {
        code: 'water', name: '大水', role: '基础', unit: 'ml',
        today: { met: true, hasRecord: true, value: 1800, display: '1800' },
        week: { met: 3, max: 7, days: days([0, 4, 6], [0, 3, 4, 6]) },
        season: { deposits: 8, max: 31 },
      },
    ],
    weekly: { start: '2026-11-20', end: '2026-11-26', deposits: 12, max: 28, recordDays: 5 },
    season: {
      no: 2, week: 5, weeks: 12, day: 31, days: 84, daysLeft: 53,
      startedAt: '2026-10-27', endsAt: '2027-01-18', ended: false,
    },
    seasonReview: {
      ended: false, days: 31, deposits: 48, max: 124, recordDays: 22,
      byAccount: [
        { code: 'training', name: '大练', deposits: 14, max: 31 },
        { code: 'protein', name: '大餐', deposits: 17, max: 31 },
        { code: 'sleep', name: '大睡', deposits: 9, max: 31 },
        { code: 'water', name: '大水', deposits: 8, max: 31 },
      ],
      body: [
        {
          metric: 'weight', name: '体重', unit: 'kg', baseline: 70, latest: 71,
          baselineAt: '2026-10-27 08:00', latestAt: '2026-11-26 08:00',
          single: false, delta: 1, deltaDisplay: '+1 kg',
          trend: [
            { at: '2026-10-27 08:00', value: 70 },
            { at: '2026-11-08 08:00', value: 70.6 },
            { at: '2026-11-18 08:00', value: 70.8 },
            { at: '2026-11-26 08:00', value: 71 },
          ],
        },
        {
          metric: 'bodyfat', name: '体脂率', unit: '%', baseline: 20, latest: 20,
          baselineAt: '2026-11-26 08:00', latestAt: '2026-11-26 08:00',
          single: true, delta: 0, deltaDisplay: '0%',
          trend: [{ at: '2026-11-26 08:00', value: 20 }],
        },
        {
          metric: 'muscle', name: '骨骼肌量', unit: 'kg', baseline: 31, latest: 31.4,
          baselineAt: '2026-10-27 08:00', latestAt: '2026-11-26 08:00',
          single: false, delta: 0.4, deltaDisplay: '+0.4 kg',
          trend: [
            { at: '2026-10-27 08:00', value: 31 },
            { at: '2026-11-15 08:00', value: 31.2 },
            { at: '2026-11-26 08:00', value: 31.4 },
          ],
        },
        {
          metric: 'bmi', name: 'BMI', unit: 'kg/m²', baseline: 22.9, latest: 23.1,
          baselineAt: '2026-10-27 08:00', latestAt: '2026-11-26 08:00',
          single: false, delta: 0.2, deltaDisplay: '+0.2 kg/m²',
          trend: [
            { at: '2026-10-27 08:00', value: 22.9 },
            { at: '2026-11-08 08:00', value: 23.2 },
            { at: '2026-11-18 08:00', value: 23.0 },
            { at: '2026-11-26 08:00', value: 23.1 },
          ],
        },
      ],
    },
    coverage: { measured: 3, evaluable: 4, recordDays7: 5, recordDays30: 18 },
  }
}

function metabolicGoal() {
  return {
    code: 'metabolic',
    name: '代谢综合征管理',
    member: { name: PRIVATE_NAME, id: PRIVATE_ID, identityNumber: '110101-secret' },
    conditions: [{ code: 'diabetes', label: '糖尿病' }],
    documents: [{ title: '私密检验单', path: 'private-lab.pdf' }],
    accounts: [
      {
        code: 'measure', name: '测', role: '证据', unit: '次',
        today: { met: true, hasRecord: true, value: 2, display: '2 次' },
        week: { met: 4, max: 7, days: days([0, 2, 4, 6], [0, 2, 3, 4, 6]) },
        season: { deposits: 12, max: 28 },
      },
      {
        code: 'diet', name: '吃', role: '记录', unit: '餐',
        today: { met: true, hasRecord: true, value: 2, display: '2 餐' },
        week: { met: 5, max: 7, days: days([0, 1, 3, 5, 6], [0, 1, 2, 3, 5, 6]) },
        season: { deposits: 16, max: 28 },
      },
      {
        code: 'move', name: '动', role: '活动', unit: 'min',
        today: { met: false, hasRecord: true, value: 20, display: '20 min' },
        week: { met: 2, max: 7, days: days([1, 4], [1, 4, 6]) },
        season: { deposits: 7, max: 28 },
      },
      {
        code: 'sleep', name: '睡', role: '修复', unit: 'h',
        today: { met: false, hasRecord: false, value: null, display: null },
        week: { met: 1, max: 7, days: days([2], [2, 5]) },
        season: { deposits: 5, max: 28 },
      },
    ],
    weekly: {
      start: '2026-11-20', end: '2026-11-26', deposits: 12, max: 28,
      recordDays: 6, bpDays: 4, mealDays: 5,
    },
    season: {
      no: 1, kind: 'review', week: 4, weeks: 12, day: 28, days: 84,
      startedAt: '2026-10-30', endsAt: '2027-01-21', ended: false,
    },
    metabolic: {
      review: {
        ended: false, days: 28, deposits: 40, max: 112, recordDays: 19,
        byAccount: [
          { code: 'measure', name: '测', deposits: 12, max: 28 },
          { code: 'diet', name: '吃', deposits: 16, max: 28 },
          { code: 'move', name: '动', deposits: 7, max: 28 },
          { code: 'sleep', name: '睡', deposits: 5, max: 28 },
        ],
      },
      statement: {
        rows: [
          {
            code: 'bp', name: '血压', unit: 'mmHg', role: 'core', currentDisplay: '121/79',
            measuredAt: '2026-11-26 07:30', count7: 8, days7: 5,
            statusText: '高于参考', band: { label: '私密参考带' },
          },
          {
            code: 'waist', name: '腰围', unit: 'cm', role: 'core', currentDisplay: '85',
            measuredAt: '2026-11-25 08:00', statusText: '高于参考',
          },
          {
            code: 'fpg', name: '空腹血糖', unit: 'mmol/L', role: 'core', currentDisplay: '5.8',
            measuredAt: '2026-11-24 07:00', count30: 3,
          },
          {
            code: 'tg', name: '甘油三酯', unit: 'mmol/L', role: 'core', currentDisplay: '1.6',
            measuredAt: '2026-11-20 09:00',
          },
          {
            code: 'hdl', name: 'HDL-C', unit: 'mmol/L', role: 'core', currentDisplay: '1.2',
            measuredAt: '2026-11-20 09:00',
          },
          {
            code: 'weight', name: '体重 / BMI', unit: 'kg', role: 'extra', currentDisplay: '70 kg',
            measuredAt: '2026-11-26 08:00',
          },
        ],
      },
      visitSummary: { text: `${PRIVATE_NAME} ${PRIVATE_ID} 高血压 糖尿病 私密检验单` },
    },
    coverage: { measured: 3, evaluable: 4, recordDays7: 6, recordDays30: 20 },
  }
}

const fixtures = { lean_muscle: leanGoal, metabolic: metabolicGoal }
const tests = []
function test(name, run) {
  tests.push({ name, run })
}

function card(goalCode, kind, options = {}) {
  const result = buildShareCard({ goal: fixtures[goalCode](), kind, options, now: NOW })
  assert.equal(result.ok, true, result.error)
  return result
}

function assertSafeSvg(svg) {
  assert.match(svg, /^<svg xmlns="http:\/\/www\.w3\.org\/2000\/svg"/)
  assert.doesNotMatch(svg, /<(?:script|image|foreignObject|a)\b/i)
  assert.doesNotMatch(svg, /\b(?:href|src)\s*=/i)
  assert.deepEqual(svg.match(/https?:\/\//g) ?? [], ['http://'])
  assert.ok(svg.endsWith('</svg>'))
  assert.ok(svg.includes('杭州自衍智能科技有限公司'))
}

function assertNoIdentity(result) {
  const output = `${result.title}\n${result.period}\n${result.fileName}\n${result.text}\n${result.svg}`
  for (const token of [PRIVATE_NAME, PRIVATE_ID, '110101-secret', '私密病历', '私密检验单', 'private-record.pdf', 'private-lab.pdf', '高血压', '糖尿病']) {
    assert.equal(output.includes(token), false, `泄露了 ${token}`)
  }
}

test('SHARE_FORMATS  declares 3:4 and 9:16 dimensions', () => {
  assert.deepEqual(SHARE_FORMATS.classic, { width: 1080, height: 1440, ratio: '3:4' })
  assert.deepEqual(SHARE_FORMATS.story, { width: 1080, height: 1920, ratio: '9:16' })
  assert.ok(Object.isFrozen(SHARE_FORMATS))
})

test('daily/weekly/season build for both goal codes with safe SVG and summary', () => {
  for (const goalCode of Object.keys(fixtures)) {
    for (const kind of ['daily', 'weekly', 'season']) {
      const result = card(goalCode, kind)
      assert.equal(result.kind, kind)
      assert.equal(result.goalCode, goalCode)
      assert.equal(result.width, 1080)
      assert.equal(result.height, 1440)
      assert.equal(result.fileName, `health-${kind}-${goalCode}-2026-11-26-classic.png`)
      assert.ok(result.text.includes(result.title))
      assert.ok(result.text.includes(result.period))
      assert.ok(result.text.includes('仅为自行记录与描述性统计，不构成诊断、治疗或用药建议'))
      assertNoIdentity(result)
      assertSafeSvg(result.svg)
    }
  }
})

test('daily uses today states and behaviour values', () => {
  const lean = card('lean_muscle', 'daily')
  assert.ok(lean.text.includes('大练（力量训练时长）：已存入 · 45 min'))
  assert.ok(lean.text.includes('大餐（蛋白质摄入量）：有记录 · 82 g'))
  assert.ok(lean.text.includes('大睡（睡眠时长）：未记录 · —'))
  assert.ok(lean.svg.includes('蛋白质摄入量'))
  assert.ok(lean.svg.includes('今日存入 / 今日账户'))
  assert.ok(lean.text.includes('2 / 4 笔'))

  const metabolic = card('metabolic', 'daily')
  assert.ok(metabolic.text.includes('测（家庭监测）：已存入 · 2 次'))
  assert.ok(metabolic.text.includes('动（中等强度活动）：有记录 · 20 min'))
  assert.ok(metabolic.text.includes('睡（睡眠时长）：未记录 · —'))
  assert.ok(metabolic.text.includes('2 / 4 笔'))
})

test('numeric zero is a recorded value, not an unrecorded day', () => {
  const goal = leanGoal()
  goal.accounts[0].today = { met: false, hasRecord: true, value: 0, display: '0' }
  goal.accounts[1].today = { met: false, value: 0, display: null }
  const result = buildShareCard({ goal, kind: 'daily', now: NOW })
  assert.equal(result.ok, true)
  assert.ok(result.text.includes('大练（力量训练时长）：有记录 · 0 min'))
  assert.ok(result.text.includes('大餐（蛋白质摄入量）：有记录 · 0 g'))
  assert.ok(result.text.includes('大睡（睡眠时长）：未记录 · —'))

  const weekly = buildShareCard({ goal, kind: 'weekly', now: NOW })
  assert.equal(weekly.ok, true)
  assert.ok(weekly.text.includes('大练 · 力量训练时长：3 / 7 天'))
})

test('weekly distinguishes a recorded numeric zero from an unrecorded day', () => {
  const goal = leanGoal()
  goal.accounts[0].week.met = 0
  goal.accounts[0].week.days = days([], []).map((day, index) =>
    index === 0 ? { ...day, hasRecord: true, value: 0, display: '0' } : day)
  const result = buildShareCard({ goal, kind: 'weekly', now: NOW })
  assert.equal(result.ok, true)
  const line = result.text.split('\n').find((entry) => entry.startsWith('- 大练 · 力量训练时长：'))
  assert.match(line, /^- 大练 · 力量训练时长：0 \/ 7 天 · 记(?: —){6}$/)
  assert.equal(line.includes('存'), false)
})

test('showValues=false hides only today behaviour values', () => {
  for (const goalCode of Object.keys(fixtures)) {
    const result = card(goalCode, 'daily', { showValues: false })
    assert.ok(result.text.includes('行为数值已隐藏'))
    assert.equal(result.text.includes('45 min'), false)
    assert.equal(result.text.includes('82 g'), false)
    assert.equal(result.text.includes('20 min'), false)
    assert.equal(result.text.includes('2 次'), false)
    assert.ok(result.text.includes('已存入'))
  }
})

test('weekly renders seven-day account grids and recordDays coverage', () => {
  const lean = card('lean_muscle', 'weekly')
  assert.ok(lean.text.includes('记录覆盖：5 / 7 天'))
  assert.ok(lean.text.includes('大练 · 力量训练时长：3 / 7 天'))
  assert.ok(lean.svg.includes('蛋白质摄入量'))
  assert.ok(lean.text.includes('2026-11-20 — 2026-11-26'))
  assert.equal((lean.svg.match(/>存</g) ?? []).length >= 12, true)
  const metabolic = card('metabolic', 'weekly')
  assert.ok(metabolic.text.includes('记录覆盖：6 / 7 天'))
  assert.ok(metabolic.text.includes('吃 · 餐次记录：5 / 7 天'))
})

test('season uses review totals and never claims an unfinished cycle completed', () => {
  const lean = card('lean_muscle', 'season')
  assert.ok(lean.title.includes('赛季结算预览'))
  assert.ok(lean.text.includes('48 / 124 笔'))
  assert.ok(lean.text.includes('记录覆盖：22 / 31 天'))
  assert.ok(lean.text.includes('赛季进行中 · 结算预览'))
  assert.equal(lean.text.includes('完结'), false)
  assert.equal(lean.svg.includes('完结'), false)

  const metabolic = card('metabolic', 'season')
  assert.ok(metabolic.title.includes('复查周期记录'))
  assert.ok(metabolic.text.includes('40 / 112 笔'))
  assert.ok(metabolic.text.includes('记录覆盖：19 / 28 天'))
  assert.ok(metabolic.text.includes('复查周期进行中'))
  assert.equal(metabolic.text.includes('完结'), false)
})

test('story weekly/season reserve top and bottom platform-safe space', () => {
  for (const goalCode of Object.keys(fixtures)) {
    for (const kind of ['weekly', 'season']) {
      const result = card(goalCode, kind, { format: 'story', showIndicators: true })
      assert.equal(result.width, 1080)
      assert.equal(result.height, 1920)
      assert.match(result.svg, /viewBox="0 0 1080 1920"/)
      assert.ok(result.fileName.endsWith('-story.png'))
      const ys = [...result.svg.matchAll(/<text\b[^>]*\by="([\d.]+)"[^>]*>([^<]*)<\/text>/g)]
        .filter((match) => !match[2].includes('杭州自衍智能科技有限公司'))
        .map((match) => Number(match[1]))
      assert.ok(ys.length > 20)
      assert.ok(Math.min(...ys) >= 210, `top overflow: ${Math.min(...ys)}`)
      assert.ok(Math.max(...ys) <= 1690, `bottom overflow: ${Math.max(...ys)}`)
      assertSafeSvg(result.svg)
    }
  }
})

test('empty accounts and empty goal data remain valid in every card kind', () => {
  for (const goalCode of Object.keys(fixtures)) {
    for (const kind of ['daily', 'weekly', 'season']) {
      const result = buildShareCard({ goal: { code: goalCode }, kind, now: NOW })
      assert.equal(result.ok, true, result.error)
      assert.equal((result.text.match(/^- /gm) ?? []).length, 4)
      if (kind === 'season') {
        assert.ok(result.text.includes('— / —'))
        assert.ok(result.text.includes('尚无周期记录'))
        assert.equal(result.text.includes('进行中'), false)
      } else {
        assert.ok(result.text.includes('0 /'))
      }
      assertNoIdentity(result)
      assertSafeSvg(result.svg)
    }
  }
})

test('all goal/kind/format combinations keep text inside the export safe area', () => {
  for (const goalCode of Object.keys(fixtures)) {
    for (const kind of ['daily', 'weekly', 'season']) {
      for (const format of ['classic', 'story']) {
        for (const showIndicators of [false, true]) {
          const result = card(goalCode, kind, { format, showIndicators })
          const ys = [...result.svg.matchAll(/<text\b[^>]*\by="([\d.]+)"/g)]
            .map((match) => Number(match[1]))
          assert.ok(ys.length > 8)
          assert.ok(Math.min(...ys) >= 64, `${goalCode}/${kind}/${format}: top overflow`)
          assert.ok(Math.max(...ys) <= result.height - 40, `${goalCode}/${kind}/${format}: bottom overflow`)
        }
      }
    }
  }
})

test('company corner mark sits in the lower-right logo corner on every card type', () => {
  const company = '杭州自衍智能科技有限公司'
  for (const goalCode of Object.keys(fixtures)) {
    for (const kind of ['daily', 'weekly', 'season']) {
      for (const format of ['classic', 'story']) {
        const result = card(goalCode, kind, { format })
        const matches = [...result.svg.matchAll(/<text x="(\d+)" y="(\d+)"[^>]*>([^<]*)<\/text>/g)]
        const mark = matches.find((match) => match[3].includes(company))
        assert.ok(mark, `${goalCode}/${kind}/${format}: missing company mark`)
        assert.equal(Number(mark[1]), 1016)
        assert.ok(Number(mark[2]) > result.height * 0.85)
        assert.equal(matches[0][3].includes(company), false)
      }
    }
  }
})

test('season joins accounts by code and never mislabels another account by position', () => {
  const goal = leanGoal()
  goal.accounts.forEach((account) => { delete account.season })
  goal.seasonReview.byAccount = [
    { code: 'water', deposits: 5, max: 31 },
    { code: 'training', deposits: 9, max: 31 },
    { code: 'unknown', deposits: 99, max: 99 },
    { code: 'protein', deposits: 7, max: 31 },
  ]
  const result = buildShareCard({ goal, kind: 'season', now: NOW })
  assert.equal(result.ok, true, result.error)
  assert.ok(result.text.includes('大练 · 力量训练时长：9 / 31 笔'), result.text)
  assert.ok(result.text.includes('大餐 · 蛋白质摄入量：7 / 31 笔'))
  assert.ok(result.text.includes('大睡 · 睡眠时长：0 / 0 笔'))
  assert.ok(result.text.includes('大水 · 饮水量：5 / 31 笔'))
  assert.equal(result.text.includes('99'), false)
})

test('daily date follows the recorded host day, not the browser clock', () => {
  const goal = leanGoal()
  goal.accounts.forEach((account) => {
    account.today.date = '2026-11-25'
  })
  const result = buildShareCard({ goal, kind: 'daily', now: Date.parse('2026-11-26T23:30:00Z') })
  assert.equal(result.ok, true)
  assert.ok(result.period.startsWith('2026-11-25'))
})

test('sensitive body/metabolic indicators never appear by default', () => {
  for (const kind of ['daily', 'weekly', 'season']) {
    const lean = card('lean_muscle', kind)
    for (const token of ['体重', '体脂率', '骨骼肌量', 'BMI', '70 kg', '71 kg', '+0.4 kg', '22.9']) {
      assert.equal(lean.text.includes(token), false)
      assert.equal(lean.svg.includes(token), false)
    }
    const metabolic = card('metabolic', kind)
    for (const token of ['血压', '腰围', '空腹血糖', '甘油三酯', 'HDL-C', '121/79', '85 cm', '5.8 mmol/L', '高于参考', '私密参考带']) {
      assert.equal(metabolic.text.includes(token), false)
      assert.equal(metabolic.svg.includes(token), false)
    }
  }
})

test('explicit lean season indicators show baseline/latest/delta, not weekly/daily', () => {
  const result = card('lean_muscle', 'season', { showIndicators: true })
  for (const token of ['核心体成分', '体重', '70 → 71 kg', 'delta：+1 kg', '体脂率', '骨骼肌量', '31 → 31.4 kg', 'BMI', '22.9 → 23.1 kg/m²', 'delta：+0.2 kg/m²']) {
    assert.ok(result.text.includes(token), token)
    assert.ok(result.svg.includes(token), token)
  }
  assert.ok(result.svg.includes('核心体成分趋势 · 基线 → 最新'))
  assert.ok(result.svg.includes('橙 · 基线'))
  assert.ok(result.svg.includes('绿 · 最新'))
  assert.ok((result.svg.match(/<path d="M /g) ?? []).length >= 3)
  assert.ok((result.svg.match(/stroke="#FF5A2A"/g) ?? []).length >= 3)
  for (const kind of ['daily', 'weekly']) {
    const other = card('lean_muscle', kind, { showIndicators: true })
    assert.equal(other.text.includes('体脂率'), false)
    assert.equal(other.svg.includes('体脂率'), false)
  }
})

test('single body measurement never fabricates a zero delta', () => {
  const result = card('lean_muscle', 'season', { showIndicators: true })
  assert.ok(result.text.includes('delta：— · 仅有 1 次可比基线不足'))
  assert.ok(result.svg.includes('delta：— · 仅有 1 次可比基线不足'))
  assert.doesNotMatch(result.text, /delta：\+?0(?:\s|%)/)
  assert.doesNotMatch(result.svg, /delta：\+?0(?:\s|%)/)
})

test('explicit metabolic indicators contain only values, dates and sample coverage', () => {
  for (const kind of ['weekly', 'season']) {
    const result = card('metabolic', kind, { showIndicators: true })
    for (const token of ['血压', '121/79 mmHg', '近 7 天 5 天 / 8 次', '2026-11-26', '腰围', '85 cm', '空腹血糖', '近 30 天 3 次', 'HDL-C']) {
      assert.ok(result.text.includes(token), token)
      assert.ok(result.svg.includes(token), token)
    }
    for (const token of ['高于参考', '私密参考带', '符合几项', '风险分层', 'delta：']) {
      assert.equal(result.text.includes(token), false)
      assert.equal(result.svg.includes(token), false)
    }
    if (kind === 'season') assert.ok(result.text.includes('周期记录 19 天'))
  }
  const daily = card('metabolic', 'daily', { showIndicators: true })
  assert.equal(daily.text.includes('血压'), false)
})

test('empty indicators are explicit only when their display is enabled', () => {
  const lean = buildShareCard({ goal: { code: 'lean_muscle' }, kind: 'season', options: { showIndicators: true }, now: NOW })
  assert.equal(lean.ok, true)
  assert.ok(lean.text.includes('暂无可展示的体成分记录'))
  const metabolic = buildShareCard({ goal: { code: 'metabolic' }, kind: 'weekly', options: { showIndicators: true }, now: NOW })
  assert.equal(metabolic.ok, true)
  assert.ok(metabolic.text.includes('暂无可展示的代谢指标记录'))
})

test('alias is opt-in, XML-safe and limited to 16 Unicode code points', () => {
  const alias = '<script>&"😀' + '超长昵称'.repeat(12)
  const expected = Array.from(alias).slice(0, 16).join('')
  const result = card('lean_muscle', 'daily', { showAlias: true, alias })
  const aliasLine = result.text.split('\n').find((line) => line.startsWith('记录昵称：'))
  assert.equal(aliasLine, `记录昵称：${expected}`)
  assert.equal(Array.from(aliasLine.slice(5)).length, 16)
  assert.equal(result.svg.includes(alias), false)
  assert.ok(result.svg.includes('&lt;script&gt;&amp;&quot;😀'))
  assert.doesNotMatch(result.svg, /<script\b/i)
  assert.equal(result.fileName.includes(expected), false)
  assertSafeSvg(result.svg)

  const hidden = buildShareCard({ goal: leanGoal(), options: { alias: PRIVATE_NAME }, now: NOW })
  assert.equal(hidden.ok, true)
  assertNoIdentity(hidden)
})

test('XML special characters in account labels are escaped in SVG only', () => {
  const goal = leanGoal()
  goal.accounts[0].name = '大练<&"\''
  const result = buildShareCard({ goal, kind: 'daily', now: NOW })
  assert.equal(result.ok, true)
  assert.ok(result.text.includes('大练<&"\''))
  assert.ok(result.svg.includes('大练&lt;&amp;&quot;&apos;'))
  assert.equal(result.svg.includes('大练<&"\''), false)
  assertSafeSvg(result.svg)
})

test('copyable summary and SVG follow the same privacy rules with indicators on', () => {
  for (const goalCode of Object.keys(fixtures)) {
    const kind = goalCode === 'lean_muscle' ? 'season' : 'weekly'
    const result = card(goalCode, kind, { showIndicators: true, alias: PRIVATE_NAME })
    assertNoIdentity(result)
    const sensitive = goalCode === 'lean_muscle' ? ['体重', '体脂率'] : ['血压', '空腹血糖']
    for (const token of sensitive) {
      assert.ok(result.text.includes(token))
      assert.ok(result.svg.includes(token))
    }
  }
})

test('invalid inputs return ok=false instead of throwing', () => {
  const invalid = [
    null,
    {},
    { goal: null },
    { goal: { code: 'unknown' } },
    { goal: leanGoal(), kind: 'monthly' },
    { goal: leanGoal(), options: { format: 'square' } },
    { goal: leanGoal(), options: null },
    { goal: leanGoal(), options: { showAlias: 'yes' } },
    { goal: leanGoal(), options: { alias: 42 } },
    { goal: leanGoal(), now: Number.NaN },
  ]
  for (const input of invalid) {
    const result = buildShareCard(input)
    assert.equal(result.ok, false)
    assert.equal(typeof result.error, 'string')
    assert.ok(result.error.length > 0)
  }
})

test('building cards does not mutate the supplied goal fixture', () => {
  const goal = metabolicGoal()
  const before = structuredClone(goal)
  for (const kind of ['daily', 'weekly', 'season']) {
    const result = buildShareCard({ goal, kind, options: { format: 'story', showIndicators: true }, now: NOW })
    assert.equal(result.ok, true)
  }
  assert.deepEqual(goal, before)
})

let passed = 0
for (const { name, run } of tests) {
  try {
    run()
    passed += 1
    console.log(`ok ${passed} - ${name}`)
  } catch (error) {
    console.error(`not ok ${passed + 1} - ${name}`)
    throw error
  }
}
console.log(`settlement-share: ${passed}/${tests.length} tests passed`)
