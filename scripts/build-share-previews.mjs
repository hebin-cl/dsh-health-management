/**
 * Generate synthetic settlement previews for design review and documentation.
 * No member data, no storage and no network: this script only calls the same
 * pure card renderer the Host route uses.
 */
import { mkdir, readdir, unlink, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { buildShareCard } from '../lib/share-cards.js'

const OUT = join(process.cwd(), 'docs', 'share-previews')
const NOW = new Date(2026, 10, 26, 18, 0, 0).getTime()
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

const lean = {
  code: 'lean_muscle',
  accounts: [
    { code: 'training', name: '大练', role: '本金', unit: 'min',
      today: { met: true, hasRecord: true, value: 45, display: '45' },
      week: { met: 3, max: 7, days: days([1, 3, 6], [0, 1, 3, 5, 6]) },
      season: { deposits: 14, max: 31 } },
    { code: 'protein', name: '大餐', role: '原料', unit: 'g',
      today: { met: false, hasRecord: true, value: 82, display: '82' },
      week: { met: 4, max: 7, days: days([0, 2, 4, 6], [0, 1, 2, 4, 6]) },
      season: { deposits: 17, max: 31 } },
    { code: 'sleep', name: '大睡', role: '修复', unit: 'h',
      today: { met: false, hasRecord: false, value: null, display: null },
      week: { met: 2, max: 7, days: days([2, 5], [1, 2, 5]) },
      season: { deposits: 9, max: 31 } },
    { code: 'water', name: '大水', role: '基础', unit: 'ml',
      today: { met: true, hasRecord: true, value: 1800, display: '1800' },
      week: { met: 3, max: 7, days: days([0, 4, 6], [0, 3, 4, 6]) },
      season: { deposits: 8, max: 31 } },
  ],
  weekly: { start: DATES[0], end: DATES[6], deposits: 12, max: 28, recordDays: 5 },
  season: { no: 2, week: 5, weeks: 12, day: 31, days: 84, startedAt: '2026-10-27', ended: false },
  seasonReview: {
    ended: false, days: 31, deposits: 48, max: 124, recordDays: 22,
    byAccount: [
      { code: 'training', deposits: 14, max: 31 },
      { code: 'protein', deposits: 17, max: 31 },
      { code: 'sleep', deposits: 9, max: 31 },
      { code: 'water', deposits: 8, max: 31 },
    ],
    body: [
      { metric: 'weight', name: '体重', unit: 'kg', baseline: 70, latest: 71,
        baselineAt: '2026-10-27 08:00', latestAt: '2026-11-26 08:00', delta: 1, deltaDisplay: '+1 kg',
        trend: [
          { at: '2026-10-27 08:00', value: 70 },
          { at: '2026-11-08 08:00', value: 70.6 },
          { at: '2026-11-18 08:00', value: 70.8 },
          { at: '2026-11-26 08:00', value: 71 },
        ] },
      { metric: 'bodyfat', name: '体脂率', unit: '%', baseline: 20, latest: 19.8,
        baselineAt: '2026-10-27 08:00', latestAt: '2026-11-26 08:00', delta: -0.2, deltaDisplay: '-0.2 %',
        trend: [
          { at: '2026-10-27 08:00', value: 20 },
          { at: '2026-11-08 08:00', value: 20.4 },
          { at: '2026-11-18 08:00', value: 20.1 },
          { at: '2026-11-26 08:00', value: 19.8 },
        ] },
      { metric: 'muscle', name: '骨骼肌量', unit: 'kg', baseline: 31, latest: 31.4,
        baselineAt: '2026-10-27 08:00', latestAt: '2026-11-26 08:00', delta: 0.4, deltaDisplay: '+0.4 kg',
        trend: [
          { at: '2026-10-27 08:00', value: 31 },
          { at: '2026-11-15 08:00', value: 31.2 },
          { at: '2026-11-26 08:00', value: 31.4 },
        ] },
      { metric: 'bmi', name: 'BMI', unit: 'kg/m²', baseline: 22.9, latest: 23.1,
        baselineAt: '2026-10-27 08:00', latestAt: '2026-11-26 08:00', delta: 0.2, deltaDisplay: '+0.2 kg/m²',
        trend: [
          { at: '2026-10-27 08:00', value: 22.9 },
          { at: '2026-11-08 08:00', value: 23.2 },
          { at: '2026-11-18 08:00', value: 23.0 },
          { at: '2026-11-26 08:00', value: 23.1 },
        ] },
    ],
  },
  coverage: { measured: 3, evaluable: 4, recordDays7: 5, recordDays30: 18 },
}

const metabolic = {
  code: 'metabolic',
  accounts: [
    { code: 'measure', name: '测', role: '证据', unit: '次',
      today: { met: true, hasRecord: true, value: 2, display: '2 次' },
      week: { met: 4, max: 7, days: days([0, 2, 4, 6], [0, 2, 3, 4, 6]) },
      season: { deposits: 12, max: 28 } },
    { code: 'diet', name: '吃', role: '记录', unit: '餐',
      today: { met: true, hasRecord: true, value: 2, display: '2 餐' },
      week: { met: 5, max: 7, days: days([0, 1, 3, 5, 6], [0, 1, 2, 3, 5, 6]) },
      season: { deposits: 16, max: 28 } },
    { code: 'move', name: '动', role: '活动', unit: 'min',
      today: { met: false, hasRecord: true, value: 20, display: '20 min' },
      week: { met: 2, max: 7, days: days([1, 4], [1, 4, 6]) },
      season: { deposits: 7, max: 28 } },
    { code: 'sleep', name: '睡', role: '修复', unit: 'h',
      today: { met: false, hasRecord: false, value: null, display: null },
      week: { met: 1, max: 7, days: days([2], [2, 5]) },
      season: { deposits: 5, max: 28 } },
  ],
  weekly: { start: DATES[0], end: DATES[6], deposits: 12, max: 28, recordDays: 6 },
  season: { no: 1, kind: 'review', week: 4, weeks: 12, day: 28, days: 84, startedAt: '2026-10-30', ended: false },
  metabolic: {
    review: {
      ended: false, days: 28, deposits: 40, max: 112, recordDays: 19,
      byAccount: [
        { code: 'measure', deposits: 12, max: 28 },
        { code: 'diet', deposits: 16, max: 28 },
        { code: 'move', deposits: 7, max: 28 },
        { code: 'sleep', deposits: 5, max: 28 },
      ],
    },
    statement: {
      rows: [
        { code: 'bp', name: '血压', unit: 'mmHg', role: 'core', currentDisplay: '121/79',
          measuredAt: '2026-11-26 07:30', count7: 8, days7: 5 },
        { code: 'waist', name: '腰围', unit: 'cm', role: 'core', currentDisplay: '85',
          measuredAt: '2026-11-25 08:00' },
        { code: 'fpg', name: '空腹血糖', unit: 'mmol/L', role: 'core', currentDisplay: '5.8',
          measuredAt: '2026-11-24 07:00', count30: 3 },
        { code: 'tg', name: '甘油三酯', unit: 'mmol/L', role: 'core', currentDisplay: '1.6',
          measuredAt: '2026-11-20 09:00' },
        { code: 'hdl', name: 'HDL-C', unit: 'mmol/L', role: 'core', currentDisplay: '1.2',
          measuredAt: '2026-11-20 09:00' },
      ],
    },
  },
  coverage: { measured: 3, evaluable: 4, recordDays7: 6, recordDays30: 20 },
}

const variants = []
for (const [goalCode, goal] of [['lean', lean], ['metabolic', metabolic]]) {
  for (const kind of ['daily', 'weekly', 'season']) {
    for (const format of ['classic', 'story']) {
      variants.push({
        goal, kind, format, name: `${goalCode}-${kind}-${format === 'classic' ? '3x4' : '9x16'}`,
        showIndicators: false,
      })
    }
  }
}
variants.push(
  { goal: lean, kind: 'season', format: 'story', name: 'lean-season-indicators-9x16', showIndicators: true },
  { goal: metabolic, kind: 'weekly', format: 'classic', name: 'metabolic-weekly-indicators-3x4', showIndicators: true },
  { goal: { code: 'lean_muscle' }, kind: 'season', format: 'classic', name: 'lean-season-empty-3x4', showIndicators: false, empty: true },
  { goal: { code: 'metabolic' }, kind: 'season', format: 'story', name: 'metabolic-cycle-empty-9x16', showIndicators: false, empty: true },
)

await mkdir(OUT, { recursive: true })
for (const name of await readdir(OUT)) {
  if (name.endsWith('.svg') || name === 'manifest.json') await unlink(join(OUT, name))
}
const manifest = []
for (const variant of variants) {
  const result = buildShareCard({
    goal: variant.goal,
    kind: variant.kind,
    options: {
      format: variant.format,
      showIndicators: variant.showIndicators === true,
      showAlias: false,
      showValues: true,
    },
    now: NOW,
  })
  if (!result.ok) throw new Error(`${variant.name}: ${result.error}`)
  const file = `${variant.name}.svg`
  await writeFile(join(OUT, file), result.svg, 'utf8')
  manifest.push({
    file,
    kind: result.kind,
    goalCode: result.goalCode,
    width: result.width,
    height: result.height,
    title: result.title,
    period: result.period,
    empty: variant.empty === true,
    options: {
      format: variant.format,
      showAlias: false,
      showValues: true,
      showIndicators: variant.showIndicators === true,
    },
    synthetic: true,
    note: 'Synthetic layout preview rendered by lib/share-cards.js; browser PNG export is verified separately.',
  })
}
await writeFile(join(OUT, 'manifest.json'), `${JSON.stringify({ generatedAt: '2026-11-26', cards: manifest }, null, 2)}\n`, 'utf8')
console.log(`wrote ${manifest.length} synthetic settlement previews to ${OUT}`)
