/* 只读自检：公司休息日排布 + 自动排期落点。
   用法：node build/verify-rest.js [年份...] */
import { readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import vm from 'node:vm'

const here = dirname(fileURLToPath(import.meta.url))
const src = readFileSync(join(here, 'algo.js'), 'utf8')
const ctx = vm.createContext({ console })
vm.runInContext(src, ctx)

const years = process.argv.slice(2).map(Number)
const list = years.length ? years : [2026, 2027]
const CFG = { 招聘海报: 2, 加盟海报: 1, 节日节气: 2, 活动: 1, 活动海报: 1, 爱屿获客海报: 1, 视频: 1, 会议: 1 }
const SPRINT = [3, 6, 9, 12]

let failures = 0
function fail(msg) { failures++; console.log('  ✗ ' + msg) }
function prevMonth(y, m) { const py = m === 1 ? y - 1 : y; const pm = m === 1 ? 12 : m - 1; return `${py}-${String(pm).padStart(2, '0')}` }
function weekIndex(y, m, ds) {
  const first = new Date(y, m - 1, 1)
  const d1 = first.getDay() === 0 ? 7 : first.getDay()
  const mon = new Date(y, m - 1, 2 - d1)
  return Math.floor(Math.round((new Date(ds + 'T00:00:00') - mon) / 86400000) / 7) + 1
}

for (const y of list) {
  console.log(`\n===== ${y} =====`)
  for (let m = 1; m <= 12; m++) {
    const info = ctx.restInfoOfMonth(y, m)
    const wd = ctx.workdayCountOfMonth(y, m)
    console.log(
      `${String(m).padStart(2, '0')} 月  工作日 ${String(wd).padStart(2)}  应休 ${info.quota}  ` +
      `休 ${info.label || '—'}${info.sprint ? '  [末周上班]' : ''}`
    )
    if (info.adjustable !== Math.max(0, info.quota - info.fixed)) fail(`${y}-${m} 可调休天数对不上`)
    if (info.fixed > info.quota) fail(`${y}-${m} 休息日比应休还多：${info.fixed} > ${info.quota}`)

    const days = new Date(y, m, 0).getDate()
    for (let d = 1; d <= days; d++) {
      const ds = `${y}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`
      const isSun = new Date(ds + 'T00:00:00').getDay() === 0
      // 普通月：每个周日都休；冲刺月：允许最后一周的周日上班
      if (isSun && !SPRINT.includes(m) && ![1, 4, 7, 10].includes(m) && ctx.isWorkday(ds)) fail(`${ds} 普通月的周日没休`)
      // 冲刺月：最后一周（含月末那天所在周）整周上班
      if (SPRINT.includes(m)) {
        const lastPair = ctx.weekendPairsOf(y, m).slice(-1)[0]
        if (lastPair && (ds === lastPair.sat || ds === lastPair.sun) && !ctx.isWorkday(ds)) {
          fail(`${ds} 冲刺月末周仍在休息`)
        }
      }
    }

    // 开商务会的月份：月初 1–7 号全上班，法定假也不休（10 月十一长假照放）
    if ([1, 4, 7, 10].includes(m)) {
      for (let d = 1; d <= 7; d++) {
        const ds = `${y}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`
        if (m === 10 && d <= 3) {
          if (ctx.isWorkday(ds)) fail(`${ds} 十一假应休`)
        } else if (!ctx.isWorkday(ds)) {
          fail(`${ds} 商务会月份月初应上班`)
        }
      }
    }

    const plan = ctx.buildAutoPlan(y, m, CFG)
    for (const p of plan) {
      // 所有候选（含会议节点）都必须落在工作日
      if (!ctx.isWorkday(p.date)) fail(`${y}-${m} ${p.name} 落在休息日 ${p.date}`)
      const mm = p.date.slice(0, 7)
      const target = `${y}-${String(m).padStart(2, '0')}`
      const allowPrev = (p.type === '节日节气' || p.prep) && mm === prevMonth(y, m)
      if (mm !== target && !allowPrev) fail(`${y}-${m} ${p.name} 排到了别的月 ${p.date}`)
      if (p.type === '节日节气' && p.date >= p.publishDate) fail(`${y}-${m} ${p.name} 出图日不在发布日之前`)
    }
    if (!plan.length) fail(`${y}-${m} 没算出任何排期`)
  }
}

// 不排过去日期：给 notBefore 后不得出现更早的候选
for (const y of [2026, 2027]) {
  for (const [m, nb] of [[12, `${y}-12-09`], [3, `${y}-03-15`]]) {
    const plan = ctx.buildAutoPlan(y, m, CFG, {}, { notBefore: nb })
    const bad = plan.filter((p) => p.date < nb)
    console.log(`  notBefore ${nb} → ${plan.length} 条，早于该日 ${bad.length} 条`)
    if (bad.length) fail(`${y}-${m} 仍有过去日期：${bad.map((p) => p.date + ' ' + p.name).join('；')}`)
  }
}

// 用户给的 2026 年 12 月样例：休 5/6、12/13、19/20，26/27 上班
console.log('\n2026-12 样例核对：')
const dec = ctx.restInfoOfMonth(2026, 12)
const want = ['2026-12-05', '2026-12-06', '2026-12-12', '2026-12-13', '2026-12-19', '2026-12-20']
console.log('  休息：' + dec.restDates.map((d) => d.slice(5)).join(' '))
if (JSON.stringify(dec.restDates) !== JSON.stringify(want)) fail('12 月休息日和样例不一致')
for (const ds of ['2026-12-26', '2026-12-27']) {
  if (!ctx.isWorkday(ds)) fail(`${ds} 应该上班`)
}
console.log('  26/27：' + ['2026-12-26', '2026-12-27'].map((d) => (ctx.isWorkday(d) ? '上班' : '休息')).join(' / '))

// 世家商务会落点
console.log('\n世家商务会（1/4/7/10 月）：')
for (const y of [2026, 2027, 2028]) {
  for (const m of [1, 4, 7, 10]) {
    const ds = ctx.shijiaMeetingDate(y, m)
    const w = ['日', '一', '二', '三', '四', '五', '六'][new Date(ds + 'T00:00:00').getDay()]
    const week = weekIndex(y, m, ds)
    console.log(`  ${ds} 周${w}  第${week}周`)
    if (!ctx.isWorkday(ds)) fail(`${ds} 世家商务会落在休息日`)
    if (ds.slice(0, 7) !== `${y}-${String(m).padStart(2, '0')}`) fail(`${ds} 不在 ${y}-${m} 月内`)
    if (w !== '三') fail(`${ds} 不是周三`)
    if (m === 10 && week !== 2) fail(`${ds} 十一的会不在第二周（第${week}周）`)
  }
}

// 住德店东会（现行口径，待确认）
console.log('\n住德店东会（现行口径：6 月与次年 1 月中旬周三，待确认）：')
for (const y of [2026, 2027]) {
  for (const m of [1, 6]) {
    const ds = ctx.midMonthWed(y, m)
    const w = ['日', '一', '二', '三', '四', '五', '六'][new Date(ds + 'T00:00:00').getDay()]
    console.log(`  ${ds} 周${w}`)
    if (!ctx.isWorkday(ds)) fail(`${ds} 住德店东会落在休息日`)
  }
}

console.log('\n2026 春节假期：' + ctx.springFestivalOf(2026).slice(0, 1) + ' → ' +
  ctx.springFestivalOf(2026).slice(-1) + `（${ctx.springFestivalOf(2026).length} 天）`)
console.log(failures ? `\n失败 ${failures} 项` : '\n全部通过')
process.exit(failures ? 1 : 0)