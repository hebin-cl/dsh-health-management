/**
 * Diet hint tests.
 *
 * The panel deliberately shows one sentence under 今日饮食: first "keep logging"
 * when a standard meal is missing, then a single guideline-based hint built from
 * the food groups a photo estimate tagged. These tests pin that behaviour, and
 * pin the boundaries: coverage is a count, no score, no recipe, no supplement.
 *
 * Run with: node test/diet-review.mjs
 */

import assert from 'node:assert/strict'
import { readFile, mkdtemp, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import {
  DIET_DISCLAIMER,
  DIET_GROUPS,
  DIET_SLOTS,
  buildDietDay,
  emptyDietDay,
  normalizeDietGroups,
} from '../lib/diet.js'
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

const PRESCRIPTION_WORDS = ['热量缺口', '建议吃', '推荐吃', '补剂', '食谱', '应该吃', '处方药']

function meal({ mealType, kcal = 500, protein = 20, groups = [] }) {
  return { mealType, values: { kcal, protein }, groups }
}

async function main() {
  console.log('normalizeDietGroups')
  assert.deepEqual(JSON.parse(JSON.stringify(normalizeDietGroups(['grain', 'veg', 'grain']))),
    { ok: true, groups: ['grain', 'veg'] })
  check('unknown codes are rejected with the allowed list',
    normalizeDietGroups(['pizza']).ok === false
    && normalizeDietGroups(['pizza']).error.includes('grain'))
  check('a non-array is rejected', normalizeDietGroups('grain').ok === false)
  check('undefined means no groups', normalizeDietGroups(undefined).ok === true
    && normalizeDietGroups(undefined).groups.length === 0)
  check('blank entries are ignored', normalizeDietGroups(['', '  ', 'dairy']).groups.length === 1)

  console.log('\nhint — logging first')
  const emptyDay = buildDietDay({ meals: [], date: '2026-11-27' })
  check('an empty day asks to log a meal with a photo',
    emptyDay.hint.code === 'empty'
    && emptyDay.hint.text.includes('拍一张照片'), emptyDay.hint)
  check('no group-level tip is shown before the log is complete',
    emptyDay.tips.every((tip) => !tip.code.startsWith('group:')), emptyDay.tips)
  check('coverage is still a plain count for the agent',
    emptyDay.coverage.covered === 0 && emptyDay.coverage.total === 7, emptyDay.coverage)

  const halfDay = buildDietDay({
    meals: [meal({ mealType: 'breakfast', groups: ['grain', 'animal'] })],
    date: '2026-11-27',
  })
  check('a missing meal is prompted before any other hint',
    halfDay.hint.code === 'logging' && halfDay.hint.text.includes('午餐'), halfDay.hint)
  check('the prompt is a single sentence',
    halfDay.hint.text.split('；').length === 2 && halfDay.hint.text.length < 40, halfDay.hint)

  console.log('\nhint — photo-detected groups')
  const undetected = buildDietDay({
    meals: [
      meal({ mealType: 'breakfast' }),
      meal({ mealType: 'lunch' }),
      meal({ mealType: 'dinner' }),
    ],
    date: '2026-11-27',
  })
  check('a full log without detected groups still gives a guideline hint',
    undetected.hint.code === 'undetected'
    && undetected.hint.text.includes('300–500 g'), undetected.hint)

  const gapDay = buildDietDay({
    meals: [
      meal({ mealType: 'breakfast', groups: ['grain', 'animal'] }),
      meal({ mealType: 'lunch', groups: ['grain', 'veg'] }),
      meal({ mealType: 'dinner', groups: ['veg', 'dairy'] }),
    ],
    date: '2026-11-27',
    proteinTarget: { low: 84, high: 112, unit: 'g', source: '公开共识 1.2–1.6 g/kg' },
    hasLeanGoal: true,
  })
  check('the gap hint names at most two missing groups',
    gapDay.hint.code === 'gap' && gapDay.hint.text.includes('水果'), gapDay.hint)
  check('the gap hint carries the public reference and nothing else',
    gapDay.hint.text.includes('膳食指南参考') && gapDay.hint.text.length < 60, gapDay.hint)
  check('coverage counts distinct detected groups',
    gapDay.coverage.covered === 4 && gapDay.coverage.label === '4/7 组', gapDay.coverage)
  check('the hint never uses prescription language',
    !PRESCRIPTION_WORDS.some((word) => gapDay.hint.text.includes(word)), gapDay.hint.text)
  check('the tips never use prescription language either',
    !PRESCRIPTION_WORDS.some((word) => JSON.stringify(gapDay.tips).includes(word)),
    gapDay.tips.map((tip) => tip.text))
  check('the lean-muscle account wording is added only for a lean goal',
    gapDay.tips.some((tip) => tip.code === 'lean')
    && !emptyDay.tips.some((tip) => tip.code === 'lean'))
  check('protein is compared with the public band, not a prescription',
    gapDay.proteinStatus === 'below'
    && gapDay.tips.some((tip) => tip.code === 'protein' && tip.text.includes('84–112 g/日')))
  check('the disclaimer forbids recipes and prescriptions',
    DIET_DISCLAIMER.includes('不构成食谱'))

  const complete = buildDietDay({
    meals: DIET_SLOTS.map((slot) => meal({ mealType: slot.code, groups: DIET_GROUPS.map((g) => g.code) })),
    date: '2026-11-27',
  })
  check('seven detected groups say coverage is not intake',
    complete.hint.code === 'complete' && complete.hint.text.includes('不代表摄入量达标'), complete.hint)

  check('an empty-day helper keeps the shape stable',
    emptyDietDay('2026-11-27').coverage.total === 7
    && emptyDietDay('2026-11-27').catalog.length === DIET_GROUPS.length)
  check('the three standard slots are breakfast/lunch/dinner',
    DIET_SLOTS.map((slot) => slot.code).join(',') === 'breakfast,lunch,dinner')

  console.log('\nservice integration')
  const dir = await mkdtemp(join(tmpdir(), 'dsh-health-diet-'))
  try {
    const service = new HealthService(dir)
    await service.init()

    const badGroup = await service.saveMeal('我', {
      kcal: 500, mealType: 'breakfast', groups: ['pizza'],
    })
    check('saveMeal rejects an unknown food group',
      badGroup.ok === false && badGroup.error.includes('grain'), badGroup)

    const noGroups = await service.dietReview('我')
    check('a member with no meals gets the log-first hint',
      noGroups.ok === true && noGroups.hint.code === 'empty', noGroups.hint)

    const first = await service.saveMeal('我', {
      kcal: 600, protein: 30, mealType: 'breakfast', groups: ['grain', 'animal'],
    })
    check('saveMeal stores the detected groups', first.ok === true, first)
    const listed = await service.listMeals('我', {})
    check('mealView exposes the detected groups',
      listed.meals[0].groups.join(',') === 'grain,animal', listed.meals[0].groups)

    const partial = await service.dietReview('我')
    check('dietReview prompts for the missing meals first',
      partial.logging.missing.length === 2 && partial.hint.code === 'logging', partial.hint)

    await service.saveMeal('我', { kcal: 700, protein: 40, mealType: 'lunch', groups: ['veg'] })
    await service.saveMeal('我', { kcal: 800, protein: 30, mealType: 'dinner', groups: ['dairy'] })
    const full = await service.dietReview('我')
    check('a complete log reconciles instead of prompting',
      full.logging.complete === true && full.hint.code === 'gap', full.hint)
    check('coverage counts the union of detected groups',
      full.coverage.covered === 4, full.coverage)
    check('the reconciliation is a pure view (no writes)',
      (await service.listMeals('我', {})).total === 3)

    const explicitDay = await service.dietReview('我', { date: '2026-01-01' })
    check('another date looks at that day only',
      explicitDay.ok === true && explicitDay.meals === 0 && explicitDay.date === '2026-01-01')
    const badDate = await service.dietReview('我', { date: '2026/01/01' })
    check('a malformed date is refused', badDate.ok === false, badDate)

    // Protein band comes from the lean goal's public 1.2–1.6 g/kg note.
    await service.record({ member: '我', values: { weight: 70 } })
    await service.setGoal('我', { code: 'lean_muscle' })
    const withBand = await service.dietReview('我')
    check('the protein band is converted from the recorded weight',
      withBand.proteinTarget?.low === 84 && withBand.proteinTarget?.high === 112,
      withBand.proteinTarget)

    const overview = await service.overview('我')
    check('the overview carries the one-line hint',
      typeof overview.diet?.review?.hint?.text === 'string'
      && overview.diet.review.hint.text.length > 0, overview.diet?.review?.hint)
    const noMember = await service.overview('没有人')
    check('an unknown member yields an empty overview, not a crash',
      noMember.ok === true && noMember.member === null, noMember.member)
  } finally {
    await rm(dir, { recursive: true, force: true })
  }

  console.log('\npanel source guards')
  const client = await readFile(new URL('../client.js', import.meta.url), 'utf8')
  check('the panel renders a single diet hint line',
    client.includes('dshh-diethint') && client.includes("'建议'"))
  check('the meal form has no manual group ticks',
    !client.includes('DIET_GROUP_CHIPS') && !client.includes('dshh-dietgroup'))
  check('the estimate block shows the detected groups',
    client.includes('识别到食物组'))
  check('reference ranges are not duplicated into the client',
    !client.includes('200–300 g') && !client.includes('300–500 g')
    && !client.includes('25–35 g'), 'group ranges must come from the Host')

  console.log(`\n${passes} passed, ${failures} failed`)
  if (failures > 0) process.exit(1)
}

await main()
