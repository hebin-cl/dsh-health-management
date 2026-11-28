import assert from 'node:assert/strict'
import { mkdtemp, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { HealthService } from '../lib/service.js'

const baseDir = await mkdtemp(join(tmpdir(), 'dsh-health-settlement-service-'))
try {
  const service = new HealthService(baseDir)
  await service.init()
  const realName = '真实姓名_绝不应出现'
  const created = await service.createMember({ name: realName, sex: 'male', relation: 'self', height: 175 })
  assert.equal(created.ok, true)

  // With more than one member, a share render must never guess ownership.
  const ambiguous = await service.settlementCard()
  assert.equal(ambiguous.ok, false)
  assert.equal(ambiguous.needsMember, true)

  const member = created.member.id
  assert.equal((await service.setGoal(member, { code: 'lean_muscle' })).ok, true)
  await service.record({ member, values: { weight: 70, bodyfat: 20, training: 35, sleep: 7.5, water: 1600 } })
  await service.record({ member, values: { weight: 69.5, bodyfat: 19.5, protein: 100 } })

  const daily = await service.settlementCard(member, { kind: 'daily', code: 'lean_muscle' })
  assert.equal(daily.ok, true)
  assert.equal(daily.width, 1080)
  assert.equal(daily.height, 1440)
  assert.match(daily.fileName, /^health-daily-lean_muscle-.*-classic\.png$/)
  assert.equal(daily.svg.includes(realName), false)
  assert.equal(daily.text.includes(realName), false)
  assert.equal(daily.svg.includes('bodyfat'), false)
  assert.ok(daily.text.includes('大餐（蛋白质摄入量）'))
  assert.ok(daily.svg.includes('杭州自衍智能科技有限公司'))

  const seasonPrivate = await service.settlementCard(member, { kind: 'season', code: 'lean_muscle' })
  const seasonIndicators = await service.settlementCard(member, {
    kind: 'season', code: 'lean_muscle', format: 'story', showIndicators: true,
  })
  assert.equal(seasonPrivate.ok, true)
  assert.equal(seasonIndicators.ok, true)
  assert.equal(seasonIndicators.height, 1920)
  assert.notEqual(seasonPrivate.svg, seasonIndicators.svg)
  assert.equal(seasonPrivate.svg.includes(realName), false)
  assert.equal(seasonPrivate.text.includes('BMI'), false)
  assert.ok(seasonIndicators.text.includes('BMI'))
  assert.ok(seasonIndicators.text.includes('体脂率'))
  assert.match(seasonIndicators.text, /BMI：\d+(?:\.\d+)? → \d+(?:\.\d+)? kg\/m²/)
  assert.ok(seasonIndicators.svg.includes('橙 · 基线'))
  assert.ok((seasonIndicators.svg.match(/<path d="M /g) ?? []).length >= 2)

  const alias = await service.settlementCard(member, {
    kind: 'weekly', code: 'lean_muscle', showAlias: true, alias: '我<&>“记录”',
  })
  assert.equal(alias.ok, true)
  assert.equal(alias.svg.includes('我<&>'), false)
  assert.ok(alias.svg.includes('&lt;') && alias.svg.includes('&amp;'))

  assert.equal((await service.setGoal(member, { code: 'metabolic' })).ok, true)
  await service.record({ member, values: { sbp: 126, dbp: 78, fpg: 5.2, activity: 35 } })
  const metabolicPrivate = await service.settlementCard(member, { kind: 'weekly', code: 'metabolic' })
  const metabolicIndicators = await service.settlementCard(member, {
    kind: 'weekly', code: 'metabolic', showIndicators: true,
  })
  assert.equal(metabolicPrivate.ok, true)
  assert.equal(metabolicIndicators.ok, true)
  assert.notEqual(metabolicPrivate.svg, metabolicIndicators.svg)
  assert.equal(metabolicPrivate.svg.includes(realName), false)

  const invalid = await service.settlementCard(member, { kind: 'yearly', code: 'metabolic' })
  assert.equal(invalid.ok, false)

  // Rendering is read-only: the most recent record count remains unchanged.
  const before = (await service.overview(member)).recent.length
  await service.settlementCard(member, { kind: 'daily', code: 'metabolic' })
  const after = (await service.overview(member)).recent.length
  assert.equal(after, before)

  console.log('ok - settlement service renders both goals without guessing members or persisting records')
} finally {
  await rm(baseDir, { recursive: true, force: true })
}
