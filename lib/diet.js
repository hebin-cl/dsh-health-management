/**
 * Diet structure reconciliation (膳食结构对账).
 *
 * Scope rules that shape this module — they are product boundaries, not
 * implementation details, so they live in one place:
 *
 *  - Only public reference numbers. The seven groups and their daily ranges are
 *    the 中国居民膳食指南（2022）balanced-diet pagoda figures; the protein band
 *    comes from the lean-muscle goal's own public-consensus note (1.2–1.6 g/kg).
 *  - No calorie target, no calorie-gap arithmetic. Calories are recorded, totalled
 *    and shown; nothing is judged against them.
 *  - No recipe, no supplement, no meal plan, no "eat X to make up for Y". Missing
 *    groups are reported with their reference range and nothing else.
 *  - No 0–100 "diet health score". Scoring the person is out of scope. What is
 *    counted is *how many groups have a record* — the same deposit-style count the
 *    behaviour accounts already use — shown next to the group references.
 *  - Logging first. When breakfast / lunch / dinner are missing, the prompt to
 *    keep recording comes before any reconciliation, so a half-logged day can
 *    never read as a bad day.
 */

/** Source label shown beside every reference number. */
export const DIET_GUIDE_SOURCE = '中国居民膳食指南（2022）· 平衡膳食宝塔（成人 1600–2400 kcal 区间）'

/** Frozen boundary sentence for the panel, tools and tests. */
export const DIET_DISCLAIMER =
  '膳食结构只按公开参考做记录对账：不是打分，不构成食谱、营养处方、热量处方或疾病判断；参考量来自公开膳食指南，个人需要请咨询医生或注册营养师。'

/**
 * The seven food groups the reconciliation counts. `ref` is the public daily
 * range; `keyword` is only used by the panel hint text, never to classify food.
 */
export const DIET_GROUPS = /** @type {const} */ ([
  {
    code: 'grain',
    name: '谷薯类',
    shortName: '谷薯',
    ref: '200–300 g/日（全谷物和杂豆 50–150 g、薯类 50–100 g）',
    hint: '米饭、面、杂粮、薯类',
  },
  {
    code: 'veg',
    name: '蔬菜',
    shortName: '蔬菜',
    ref: '300–500 g/日，深色蔬菜占一半以上',
    hint: '叶菜、瓜茄、菌藻',
  },
  {
    code: 'fruit',
    name: '水果',
    shortName: '水果',
    ref: '200–350 g/日',
    hint: '鲜果，果汁不替代',
  },
  {
    code: 'animal',
    name: '鱼禽肉蛋',
    shortName: '蛋白',
    ref: '120–200 g/日（含鸡蛋 1 个）',
    hint: '鱼、禽、瘦肉、蛋',
  },
  {
    code: 'dairy',
    name: '奶及奶制品',
    shortName: '奶',
    ref: '300–500 g/日',
    hint: '牛奶、酸奶、奶酪',
  },
  {
    code: 'soy_nut',
    name: '大豆及坚果',
    shortName: '豆坚果',
    ref: '25–35 g/日（大豆 15–25 g、坚果约 10 g）',
    hint: '豆腐、豆浆、坚果',
  },
  {
    code: 'oil_salt',
    name: '油盐',
    shortName: '油盐',
    ref: '烹调油 25–30 g、盐 <5 g/日',
    hint: '烹调油、盐、酱油等调味',
  },
])

/** Standard meals used for the "keep logging" prompt. Snacks are never required. */
export const DIET_SLOTS = /** @type {const} */ ([
  { code: 'breakfast', name: '早餐' },
  { code: 'lunch', name: '午餐' },
  { code: 'dinner', name: '晚餐' },
])

const GROUP_BY_CODE = new Map(DIET_GROUPS.map((group) => [group.code, group]))

export function dietGroupOf(code) {
  return GROUP_BY_CODE.get(code) ?? null
}

export function dietGroupCodes() {
  return DIET_GROUPS.map((group) => group.code)
}

/**
 * Validate a user's food-group ticks. Unknown codes are reported rather than
 * silently dropped, so a typo cannot produce a quietly wrong reconciliation.
 * @returns {{ok: true, groups: string[]} | {ok: false, error: string}}
 */
export function normalizeDietGroups(input) {
  if (input === undefined || input === null) return { ok: true, groups: [] }
  if (!Array.isArray(input)) return { ok: false, error: '食物组（groups）必须是数组。' }
  const groups = []
  for (const raw of input) {
    const code = String(raw ?? '').trim()
    if (code === '') continue
    if (!GROUP_BY_CODE.has(code)) {
      return { ok: false, error: `食物组「${code}」无效，可用：${dietGroupCodes().join('、')}。` }
    }
    if (!groups.includes(code)) groups.push(code)
  }
  return { ok: true, groups }
}

function round1(value) {
  return Math.round(value * 10) / 10
}

function sumOf(meals, code) {
  return meals.reduce((total, meal) => (
    total + (typeof meal?.values?.[code] === 'number' ? meal.values[code] : 0)
  ), 0)
}

/**
 * Build one day's reconciliation.
 *
 * @param {object} input
 * @param {object[]} input.meals  meal views (id/measuredAt/mealType/values/groups)
 * @param {string} [input.date]
 * @param {{low: number, high: number, unit: string, source: string} | null} [input.proteinTarget]
 * @param {boolean} [input.hasLeanGoal]  adds the 薄肌账户 wording when true
 */
export function buildDietDay({ meals = [], date = '', proteinTarget = null, hasLeanGoal = false } = {}) {
  const list = Array.isArray(meals) ? meals.filter(Boolean) : []
  const kcal = Math.round(sumOf(list, 'kcal'))
  const protein = round1(sumOf(list, 'protein'))

  const loggedSlots = new Set(list.map((meal) => meal?.mealType).filter(Boolean))
  const slots = DIET_SLOTS.map((slot) => ({ ...slot, logged: loggedSlots.has(slot.code) }))
  const missingSlots = slots.filter((slot) => !slot.logged).map((slot) => ({ ...slot }))
  const mealsComplete = missingSlots.length === 0 && list.length > 0

  const coveredCodes = []
  for (const meal of list) {
    for (const code of Array.isArray(meal?.groups) ? meal.groups : []) {
      if (GROUP_BY_CODE.has(code) && !coveredCodes.includes(code)) coveredCodes.push(code)
    }
  }
  const groups = DIET_GROUPS.map((group) => ({ ...group, covered: coveredCodes.includes(group.code) }))
  const covered = groups.filter((group) => group.covered).length
  const missingGroups = groups.filter((group) => !group.covered)
  const total = groups.length

  /** Protein statement, always against the public band and never a prescription. */
  let proteinStatus = 'unknown'
  let proteinLine = ''
  if (typeof protein === 'number' && list.length > 0) {
    if (proteinTarget && typeof proteinTarget.low === 'number' && typeof proteinTarget.high === 'number') {
      proteinStatus = protein < proteinTarget.low
        ? 'below'
        : protein > proteinTarget.high ? 'above' : 'in'
      proteinLine = proteinStatus === 'in'
        ? `蛋白质记录 ${protein} g，落在公开参考 ${proteinTarget.low}–${proteinTarget.high} g/日 区间内。`
        : `蛋白质记录 ${protein} g，公开参考 ${proteinTarget.low}–${proteinTarget.high} g/日；差额只用于对账，不是处方。`
    } else {
      proteinLine = `蛋白质记录 ${protein} g；补齐体重后可换算公开参考区间（按 kg 体重计算）。`
    }
  }

  // The keep-logging prompt must come first: an incomplete log is not a verdict.
  const tips = []
  if (missingSlots.length > 0) {
    tips.push({
      code: 'logging',
      title: '先补齐记录',
      text: `今天还有${missingSlots.map((slot) => slot.name).join('、')}没记；补齐三餐后对账才准确，`
        + '未记录的餐不会被当成「没吃」。',
    })
  }
  if (missingSlots.length === 0) {
    for (const group of missingGroups) {
      tips.push({
        code: `group:${group.code}`,
        title: `未记录${group.name}`,
        text: `膳食指南参考 ${group.ref}。只提示参考量，不指定吃什么。`,
      })
    }
    if (missingGroups.length === 0) {
      tips.push({
        code: 'groups:complete',
        title: '七组都有记录',
        text: '七组均已有记录；这表示记录覆盖，不代表摄入量达标。',
      })
    }
  }
  if (proteinLine) {
    tips.push({ code: 'protein', title: '蛋白质对账', text: proteinLine })
  }
  tips.push({
    code: 'kcal',
    title: '热量只记录',
    text: `今天记录 ${kcal} kcal；本工具不设热量目标，也不做差值评价。`,
  })
  if (hasLeanGoal) {
    tips.push({
      code: 'lean',
      title: '与薄肌账户的关系',
      text: '薄肌账户把蛋白质记作「大餐·原料」，与膳食指南的鱼禽肉蛋 / 奶 / 豆类口径不同；两边都只做记录对账，不互相替代。',
    })
  }

  /**
   * One sentence for the panel. Deliberately short: the card shows the numbers
   * the user logged and a single hint, never a scoreboard.
   */
  const hint = (() => {
    if (list.length === 0) {
      return { code: 'empty', text: '今天还没记餐；拍一张照片记一餐，我会按膳食指南给一句提示。' }
    }
    if (missingSlots.length > 0) {
      return {
        code: 'logging',
        text: `今天还有${missingSlots.map((slot) => slot.name).join('、')}没记；先补上，这句提示会更准。`,
      }
    }
    if (covered === 0) {
      return {
        code: 'undetected',
        text: '这次没识别到具体食物组；膳食指南参考每天蔬菜 300–500 g、奶 300–500 g，下一餐可以留意。',
      }
    }
    if (missingGroups.length > 0) {
      const names = missingGroups.slice(0, 2)
        .map((group) => group.shortName ?? group.name)
        .join('、')
      return {
        code: 'gap',
        text: `还没识别到${names}${missingGroups.length > 2 ? '等' : ''}；膳食指南参考 ${missingGroups[0].ref}。`,
      }
    }
    return { code: 'complete', text: '七组都有记录；这只是记录覆盖，不代表摄入量达标。' }
  })()

  return {
    date,
    meals: list.length,
    kcal,
    protein,
    hint,
    logging: { slots, missing: missingSlots, complete: mealsComplete },
    coverage: {
      covered,
      total,
      ratio: total > 0 ? Number((covered / total).toFixed(2)) : 0,
      label: `${covered}/${total} 组`,
      coveredGroups: groups.filter((group) => group.covered).map((group) => group.code),
      missingGroups: missingGroups.map((group) => group.code),
    },
    groups,
    proteinTarget: proteinTarget ?? null,
    proteinStatus,
    tips,
    catalog: DIET_GROUPS.map((group) => ({ ...group })),
    slots: DIET_SLOTS.map((slot) => ({ ...slot })),
    source: DIET_GUIDE_SOURCE,
    note: DIET_DISCLAIMER,
  }
}

/** Empty-day payload so the panel shape stays stable before any meal exists. */
export function emptyDietDay(date = '') {
  return buildDietDay({ meals: [], date })
}
