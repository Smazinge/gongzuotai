/* 算法段：农历/节气/节日/工作日/自动排期，原样搬自月度排期台源码 */
var LUNAR_INFO = [
      0x04bd8,0x04ae0,0x0a570,0x054d5,0x0d260,0x0d950,0x16554,0x056a0,0x09ad0,0x055d2,
      0x04ae0,0x0a5b6,0x0a4d0,0x0d250,0x1d255,0x0b540,0x0d6a0,0x0ada2,0x095b0,0x14977,
      0x04970,0x0a4b0,0x0b4b5,0x06a50,0x06d40,0x1ab54,0x02b60,0x09570,0x052f2,0x04970,
      0x06566,0x0d4a0,0x0ea50,0x06e95,0x05ad0,0x02b60,0x186e3,0x092e0,0x1c8d7,0x0c950,
      0x0d4a0,0x1d8a6,0x0b550,0x056a0,0x1a5b4,0x025d0,0x092d0,0x0d2b2,0x0a950,0x0b557,
      0x06ca0,0x0b550,0x15355,0x04da0,0x0a5b0,0x14573,0x052b0,0x0a9a8,0x0e950,0x06aa0,
      0x0aea6,0x0ab50,0x04b60,0x0aae4,0x0a570,0x05260,0x0f263,0x0d950,0x05b57,0x056a0,
      0x096d0,0x04dd5,0x04ad0,0x0a4d0,0x0d4d4,0x0d250,0x0d558,0x0b540,0x0b6a0,0x195a6,
      0x095b0,0x049b0,0x0a974,0x0a4b0,0x0b27a,0x06a50,0x06d40,0x0af46,0x0ab60,0x09570,
      0x04af5,0x04970,0x064b0,0x074a3,0x0ea50,0x06b58,0x055c0,0x0ab60,0x096d5,0x092e0,
      0x0c960,0x0d954,0x0d4a0,0x0da50,0x07552,0x056a0,0x0abb7,0x025d0,0x092d0,0x0cab5,
      0x0a950,0x0b4a0,0x0baa4,0x0ad50,0x055d9,0x04ba0,0x0a5b0,0x15176,0x052b0,0x0a930,
      0x07954,0x06aa0,0x0ad50,0x05b52,0x04b60,0x0a6e6,0x0a4e0,0x0d260,0x0ea65,0x0d530,
      0x05aa0,0x076a3,0x096d0,0x04afb,0x04ad0,0x0a4d0,0x1d0b6,0x0d250,0x0d520,0x0dd45,
      0x0b5a0,0x056d0,0x055b2,0x049b0,0x0a577,0x0a4b0,0x0aa50,0x1b255,0x06d20,0x0ada0,
      0x14b63,0x09370,0x049f8,0x04970,0x064b0,0x168a6,0x0ea50,0x06b20,0x1a6c4,0x0aae0,
      0x0a2e0,0x0d2e3,0x0c960,0x0d557,0x0d4a0,0x0da50,0x05d55,0x056a0,0x0a6d0,0x055d4,
      0x052d0,0x0a9b8,0x0a950,0x0b4a0,0x0b6a6,0x0ad50,0x055a0,0x0aba4,0x0a5b0,0x052b0,
      0x0b273,0x06930,0x07337,0x06aa0,0x0ad50,0x14b55,0x04b60,0x0a570,0x054e4,0x0d160,
      0x0e968,0x0d520,0x0daa0,0x16aa6,0x056d0,0x04ae0,0x0a9d4,0x0a2d0,0x0d150,0x0f252,
      0x0d520
    ]
    var LUNAR_BASE = Date.UTC(1900, 0, 31)

    function lLeapMonth(y) { return LUNAR_INFO[y - 1900] & 0xf }
    function lLeapDays(y) {
      if (lLeapMonth(y) === 0) return 0
      return LUNAR_INFO[y - 1900] & 0x10000 ? 30 : 29
    }
    function lMonthDays(y, m) { return LUNAR_INFO[y - 1900] & (0x10000 >> m) ? 30 : 29 }
    function lYearDays(y) {
      var s = 0
      for (var m = 1; m <= 12; m++) s += lMonthDays(y, m)
      return s + lLeapDays(y)
    }
    function lunarToSolar(year, month, day) {
      var off = 0
      for (var y = 1900; y < year; y++) off += lYearDays(y)
      var lm = lLeapMonth(year)
      for (var m = 1; m < month; m++) {
        off += lMonthDays(year, m)
        if (lm === m) off += lLeapDays(year)
      }
      off += day - 1
      return new Date(LUNAR_BASE + off * 86400000)
    }

    var JQ_LIST = [
      { n: '小寒', c: 5.4055, m: 1 }, { n: '大寒', c: 20.12, m: 1 },
      { n: '立春', c: 3.87, m: 2 }, { n: '雨水', c: 18.73, m: 2 },
      { n: '惊蛰', c: 5.63, m: 3 }, { n: '春分', c: 20.646, m: 3 },
      { n: '清明', c: 4.81, m: 4 }, { n: '谷雨', c: 20.1, m: 4 },
      { n: '立夏', c: 5.52, m: 5 }, { n: '小满', c: 21.04, m: 5 },
      { n: '芒种', c: 5.678, m: 6 }, { n: '夏至', c: 21.37, m: 6 },
      { n: '小暑', c: 7.108, m: 7 }, { n: '大暑', c: 22.83, m: 7 },
      { n: '立秋', c: 7.5, m: 8 }, { n: '处暑', c: 23.13, m: 8 },
      { n: '白露', c: 7.646, m: 9 }, { n: '秋分', c: 23.042, m: 9 },
      { n: '寒露', c: 8.318, m: 10 }, { n: '霜降', c: 23.438, m: 10 },
      { n: '立冬', c: 7.438, m: 11 }, { n: '小雪', c: 22.36, m: 11 },
      { n: '大雪', c: 7.18, m: 12 }, { n: '冬至', c: 21.94, m: 12 }
    ]
    var JQ_FIX = {
      2026: [5,20,4,18,5,20,5,20,5,21,5,21,7,23,7,23,7,23,8,23,7,22,7,22],
      2027: [5,20,4,19,6,21,5,20,6,21,6,21,7,23,8,23,8,23,8,23,7,22,7,22],
      2028: [6,20,3,18,5,20,4,19,5,20,5,21,6,22,7,22,7,22,8,23,6,21],
      2029: [5,20,3,18,5,20,4,20,5,21,5,21,7,22,7,23,7,23,8,23,7,21],
      2030: [5,20,4,18,5,20,5,20,5,21,5,21,7,23,7,23,7,23,8,23,7,22]
    }
    var FEST_SOLAR = [
      // 会做海报的节日：中国公历节日 + 国际通行的平安夜/圣诞。
      // 双十一、双十二这类电商造节不做，愚人节、万圣夜也不做。
      // 这些都不进休息日表。
      { m: 1, d: 1, n: '元旦' }, { m: 2, d: 14, n: '情人节' },
      { m: 3, d: 8, n: '妇女节' }, { m: 3, d: 12, n: '植树节' },
      { m: 5, d: 1, n: '劳动节' }, { m: 5, d: 4, n: '青年节' },
      { m: 6, d: 1, n: '儿童节' }, { m: 7, d: 1, n: '建党节' },
      { m: 8, d: 1, n: '建军节' }, { m: 9, d: 10, n: '教师节' }, { m: 10, d: 1, n: '国庆节' },
      { m: 12, d: 24, n: '平安夜' }, { m: 12, d: 25, n: '圣诞节' }
    ]
    var FEST_LUNAR = [
      { m: 12, d: 8, n: '腊八节' }, { m: 12, d: 23, n: '小年' }, { m: 1, d: 1, n: '春节' },
      { m: 1, d: 15, n: '元宵节' }, { m: 2, d: 2, n: '龙抬头' }, { m: 5, d: 5, n: '端午节' },
      { m: 7, d: 7, n: '七夕' }, { m: 7, d: 15, n: '中元节' }, { m: 8, d: 15, n: '中秋节' },
      { m: 9, d: 9, n: '重阳节' }, { m: 10, d: 1, n: '寒衣节' }, { m: 10, d: 15, n: '下元节' }
    ]

    function pad2(n) { return n < 10 ? '0' + n : '' + n }
    function fmtDate(d) { return d.getFullYear() + '-' + pad2(d.getMonth() + 1) + '-' + pad2(d.getDate()) }
    function ymKey(y, m) { return y + '-' + pad2(m) }

    function solarTermsOfYear(year) {
      var Y = year % 100
      var fix = JQ_FIX[year]
      var out = []
      for (var i = 0; i < JQ_LIST.length; i++) {
        var it = JQ_LIST[i]
        var L = i < 2 ? Math.floor((Y - 1) / 4) : Math.floor(Y / 4)
        var d = fix ? fix[i] : Math.floor(Y * 0.2422 + it.c) - L
        out.push({ name: it.n, date: fmtDate(new Date(year, it.m - 1, d)) })
      }
      return out
    }

    function buildFestivals(year) {
      var list = []
      solarTermsOfYear(year).forEach(function (t) { list.push({ name: t.name, date: t.date, kind: 'jq' }) })
      FEST_SOLAR.forEach(function (f) {
        list.push({ name: f.n, date: fmtDate(new Date(year, f.m - 1, f.d)), kind: 'gd' })
      })
      ;[-1, 0, 1].forEach(function (delta) {
        var ly = year + delta
        if (ly < 1900 || ly > 2100) return
        var lm = lLeapMonth(ly)
        FEST_LUNAR.forEach(function (f) {
          var dt = lunarToSolar(ly, f.m, f.d)
          if (dt.getFullYear() === year) list.push({ name: f.n, date: fmtDate(dt), kind: 'ct' })
        })
        var lastDay = lMonthDays(ly, 12)
        if (lm === 12) lastDay = lLeapDays(ly)
        var chu = lunarToSolar(ly, 12, lastDay)
        if (chu.getFullYear() === year) list.push({ name: '除夕', date: fmtDate(chu), kind: 'ct' })
      })
      var seen = {}, uniq = []
      list.forEach(function (f) {
        var key = f.date + '|' + f.name
        if (seen[key]) return
        seen[key] = 1
        uniq.push(f)
      })
      uniq.sort(function (a, b) { return a.date < b.date ? -1 : 1 })
      return uniq
    }

    function festOfMonth(y, m) {
      var all = []
      ;[y - 1, y, y + 1].forEach(function (yy) { buildFestivals(yy).forEach(function (f) { all.push(f) }) })
      var prefix = ymKey(y, m)
      var seen = {}, out = []
      all.forEach(function (f) {
        if (f.date.indexOf(prefix) !== 0) return
        var k = f.date + '|' + f.name
        if (seen[k]) return
        seen[k] = 1
        out.push(f)
      })
      return out.sort(function (a, b) { return a.date < b.date ? -1 : 1 })
    }

    /* ===================== 工作日与排期 ===================== */
    var AUTO_RULES = {
      招聘海报: { free: true, lead: 0, mat: '主视觉 1 张、朋友圈九宫格 9 张、招聘长图' },
      加盟海报: { dow: 3, lead: 0, mat: '签约海报、门店形象照、恭喜图' },
      节日节气: { festival: true, lead: 1, mat: '主视觉海报 1 张' },
      活动: { dow: 5, lead: 3, mat: '签到板、易拉宝 2 个、H5 报名页、伴手礼' },
      活动海报: { free: true, lead: 2, mat: '活动主题主视觉海报' },
      爱屿获客海报: { free: true, lead: 0, mat: '一周获客海报 7 张' },
      视频: { dow: 2, lead: 7, mat: '脚本、分镜、拍摄设备' },
      会议: { dow: 3, lead: 7, mat: '会议议程、数据看板、纪要模板' }
    }

    /* ---------- 休息日口径：一周六天制（没有法定节假日这一说） ----------
     * 周日固定休息；每月休 6 天，周日不足 6 天的差额算可调休。
     * 五一当月多 2 天、十一当月多 3 天；清明/端午/中秋/元旦各多 1 天；
     * 春节跟国家法定假期走，从除夕起算 SPRING_FESTIVAL_DAYS 天，
     * 春节月不再叠加 6 天制，直接按法定假期天数算。
     * 调休日不固定到具体哪一天，排期时按可上班处理。
     */
    var MONTHLY_REST = 6
    var SPRING_FESTIVAL_DAYS = 8
    var EXTRA_REST = {
      5: { start: 1, days: 2, name: '五一' },
      10: { start: 1, days: 3, name: '十一' }
    }
    var ONE_DAY_FEST = ['元旦', '清明', '端午节', '中秋节']

    function addDaysStr(ds, n) { var d = new Date(ds + 'T00:00:00'); d.setDate(d.getDate() + n); return fmtDate(d) }
    function weekdayOf(ds) { return new Date(ds + 'T00:00:00').getDay() }

    var _restCache = {}
    var _pairCache = {}
    /** 无节假日月份的周内休息天数。 */
    var BASE_REST_DAYS = 6
    /** 世家商务会在 1/4/7/10 月开，前一个月（12/3/6/9）最后一整周不休息。 */
    var SPRINT_PREV = { 12: true, 3: true, 6: true, 9: true }
    /** 有商务会的月份：月初前 7 天全部上班，法定假也不休（十一长休除外）。 */
    var MEETING_MONTHS = { 1: true, 4: true, 7: true, 10: true }
    var MONTH_EDGE_DAYS = 7
    function inMonthHead(ds, y, m) {
      var d = parseInt(ds.slice(8, 10), 10)
      return ds.slice(0, 7) === y + '-' + pad2(m) && d <= MONTH_EDGE_DAYS
    }
    function sprintWindowOf(y, m) {
      if (!SPRINT_PREV[m]) return null
      var days = new Date(y, m, 0).getDate()
      return {
        start: y + '-' + pad2(m) + '-' + pad2(days - 6),
        end: y + '-' + pad2(m) + '-' + pad2(days)
      }
    }
    /** 春节假期区间：除夕起 SPRING_FESTIVAL_DAYS 天。 */
    function springFestivalOf(y) {
      var chu = ''
      ;[y - 1, y].forEach(function (yy) {
        buildFestivals(yy).forEach(function (f) {
          if (f.name === '除夕' && f.date.slice(0, 4) === String(y)) chu = f.date
        })
      })
      if (!chu) return []
      var days = []
      for (var i = 0; i < SPRING_FESTIVAL_DAYS; i++) days.push(addDaysStr(chu, i))
      return days
    }

    /** 当月周末对 [{sat, sun}]，只含落在本月的日子，按日期升序。 */
    function weekendPairsOf(y, m) {
      var key = 'p' + y + '-' + m
      if (_pairCache[key]) return _pairCache[key]
      var first = new Date(y, m - 1, 1)
      var dow1 = first.getDay() === 0 ? 7 : first.getDay()
      var mon = new Date(y, m - 1, 2 - dow1)     // 含 1 号那周的周一
      var last = new Date(y, m, 0).getTime()
      var out = []
      for (var w = 0; w < 6; w++) {
        var base = mon.getTime() + w * 7 * 86400000
        var sat = new Date(base + 5 * 86400000)
        var sun = new Date(base + 6 * 86400000)
        var pair = { sat: '', sun: '' }
        if (sat.getMonth() + 1 === m && sat.getFullYear() === y) pair.sat = fmtDate(sat)
        if (sun.getMonth() + 1 === m && sun.getFullYear() === y) pair.sun = fmtDate(sun)
        if (pair.sat || pair.sun) out.push(pair)
        if (base > last) break
      }
      _pairCache[key] = out
      return out
    }

    /** 月度 6 天休息怎么落：
     *  普通月——每周日都休，差额用最早的周六补成连休；
     *  冲刺月（世家商务会前一个月）——整对周六日连休成双排下来，最后一周整天上班。 */
    function weekendRestOfMonth(y, m) {
      var pairs = weekendPairsOf(y, m).filter(function (p) {
        // 开商务会的月份：月初前 7 天全上班，这期间的周末不排休息
        if (!MEETING_MONTHS[m]) return true
        return !(p.sat && inMonthHead(p.sat, y, m)) && !(p.sun && inMonthHead(p.sun, y, m))
      })
      var rest = []
      var size = function (p) { return (p.sat ? 1 : 0) + (p.sun ? 1 : 0) }
      var push = function (p) {
        if (p.sat && rest.indexOf(p.sat) === -1) rest.push(p.sat)
        if (p.sun && rest.indexOf(p.sun) === -1) rest.push(p.sun)
      }
      if (SPRINT_PREV[m]) {
        var usable = pairs.slice(0, Math.max(0, pairs.length - 1))   // 最后一周不休息
        // 先整对排满，零头再用单日补，避免出现孤立周六休、周日上班
        for (var i = 0; i < usable.length; i++) {
          if (size(usable[i]) === 2 && rest.length + 2 <= BASE_REST_DAYS) push(usable[i])
        }
        for (var j = 0; j < usable.length && rest.length < BASE_REST_DAYS; j++) {
          var p = usable[j]
          if (p.sun && rest.indexOf(p.sun) === -1 && rest.length < BASE_REST_DAYS) rest.push(p.sun)
          if (p.sat && rest.indexOf(p.sat) === -1 && rest.length < BASE_REST_DAYS) rest.push(p.sat)
        }
      } else {
        pairs.forEach(function (p) { if (p.sun) rest.push(p.sun) })
        for (var k = 0; k < pairs.length && rest.length < BASE_REST_DAYS; k++) {
          if (pairs[k].sat && rest.indexOf(pairs[k].sat) === -1) rest.push(pairs[k].sat)
        }
      }
      return rest.sort()
    }

    /** 当月休息日 { 日期: 名目 }：6 天周内休息 + 节日假。 */
    function restDaysOfMonth(y, m) {
      var key = y + '-' + m
      if (_restCache[key]) return _restCache[key]
      var map = {}
      weekendRestOfMonth(y, m).forEach(function (ds) {
        map[ds] = weekdayOf(ds) === 6 ? '周六连休' : '周日'
      })
      var ex = EXTRA_REST[m]
      if (ex) {
        for (var k = 0; k < ex.days; k++) map[y + '-' + pad2(m) + '-' + pad2(ex.start + k)] = ex.name
      }
      festOfMonth(y, m).forEach(function (f) {
        if (ONE_DAY_FEST.indexOf(f.name) === -1) return
        // 开商务会的月份月初全上班，单日法定假也不休（十一长假按长假处理）
        if (MEETING_MONTHS[m] && m !== 10 && inMonthHead(f.date, y, m)) return
        map[f.date] = f.name
      })
      springFestivalOf(y).forEach(function (ds, idx) {
        if (ds.indexOf(y + '-' + pad2(m)) === 0) map[ds] = idx === 0 ? '除夕' : '春节'
      })
      _restCache[key] = map
      return map
    }

    function isRestDay(ds) {
      var y = parseInt(ds.slice(0, 4), 10)
      var m = parseInt(ds.slice(5, 7), 10)
      return !!restDaysOfMonth(y, m)[ds]
    }
    /** 一周六天制：周日固定休 + 当月固定假日；冲刺周的周日算上班，调休日按可上班算。 */
    function isWorkday(ds) {
      var y = parseInt(ds.slice(0, 4), 10)
      var m = parseInt(ds.slice(5, 7), 10)
      return !restDaysOfMonth(y, m)[ds]
    }
    /** 出图/备料日落在休息日时，往前挪到最近的工作日。 */
    function prevWorkday(ds) {
      var d = ds
      for (var i = 0; i < 10 && !isWorkday(d); i++) d = addDaysStr(d, -1)
      return d
    }
    /** 往后找最近的工作日（会议日期用）。 */
    function nextWorkday(ds) {
      var d = ds
      for (var i = 0; i < 10 && !isWorkday(d); i++) d = addDaysStr(d, 1)
      return d
    }
    /** 备料日：优先往后找工作日；若会顶到截止日，就往前找。 */
    function snapBefore(ds, limit) {
      var w = nextWorkday(ds)
      if (limit && w >= limit) w = prevWorkday(ds)
      return w
    }
    function workdayCountOfMonth(y, m) {
      var days = new Date(y, m, 0).getDate()
      var n = 0
      for (var i = 1; i <= days; i++) if (isWorkday(y + '-' + pad2(m) + '-' + pad2(i))) n++
      return n
    }
    /** 当月休息口径：固定休息天数、应休天数、差额即可调休天。 */
    function restInfoOfMonth(y, m) {
      var map = restDaysOfMonth(y, m)
      var fixed = Object.keys(map).length
      var prefix = y + '-' + pad2(m)
      var spring = springFestivalOf(y).filter(function (ds) { return ds.indexOf(prefix) === 0 })
      var oneDay = 0
      Object.keys(map).forEach(function (ds) { if (ONE_DAY_FEST.indexOf(map[ds]) > -1) oneDay += 1 })
      var quota
      if (spring.length) {
        // 春节跟法定假期走：春节假期 + 该月春节区间以外的周日，不另给调休额度
        quota = fixed
      } else {
        quota = MONTHLY_REST + oneDay + (EXTRA_REST[m] ? EXTRA_REST[m].days : 0)
      }
      // 冲刺周把休息整体前移，6 天额度不变，所以可调休天数只是补充说明
      var sorted = Object.keys(map).sort()
      return {
        fixed: fixed,
        quota: quota,
        adjustable: Math.max(0, quota - fixed),
        restDates: sorted,
        label: restLabelOf(sorted),
        head: !!MEETING_MONTHS[m],
        sprint: sprintWindowOf(y, m),
        names: sorted.map(function (ds) { return map[ds] })
      }
    }
    /** 把休息日串成「05/06、12/13、19/20」这种可读分组。 */
    function restLabelOf(dates) {
      var out = []
      var i = 0
      while (i < dates.length) {
        var j = i
        while (j + 1 < dates.length && dates[j + 1] === addDaysStr(dates[j], 1) && j - i < 1) j++
        out.push(dates.slice(i, j + 1).map(function (d) { return d.slice(8) }).join('/'))
        i = j + 1
      }
      return out.join('、')
    }

    /** 世家商务会：月初第一个周的周三（周四也行），十一所在月因假期长放第二周。
     * 取不到本月日期时顺延一周；落在休息日再往后挪到工作日。 */
    function shijiaMeetingDate(y, m) {
      var first = new Date(y, m - 1, 1)
      var dow1 = first.getDay() === 0 ? 7 : first.getDay()
      var mon = new Date(y, m - 1, 2 - dow1)          // 含 1 号那周的周一
      if (m === 10) mon = new Date(mon.getTime() + 7 * 86400000)  // 十一：直接放第二周
      var wed = new Date(mon.getTime() + 2 * 86400000)            // 该周周三
      for (var i = 0; i < 4 && wed.getMonth() + 1 !== m; i++) wed = new Date(wed.getTime() + 7 * 86400000)
      return nextWorkday(fmtDate(wed))
    }
    function midMonthWed(y, m) {
      var d = new Date(y, m - 1, 15)
      var delta = (3 - d.getDay() + 7) % 7
      var wed = new Date(y, m - 1, 15 + delta)
      if (wed.getMonth() + 1 !== m) wed = new Date(y, m - 1, 15 + delta - 7)
      return fmtDate(wed)
    }
    function isShijiaMonth(m) { return m === 1 || m === 4 || m === 7 || m === 10 }
    function isZhudeMonth(m) { return m === 6 || m === 1 }

    /* 世家商务会工作节点：T 为会议当天，off 是相对天数（负数为提前）。
       A 开场视频；B 结尾视频分 AI / 照片素材两个方向；C 平面；D 临时新增。 */
    var SHIJIA_NODES = [
      { code: 'A1', group: '开场视频', name: '创意提案', off: -32, out: '素材参考 + 3 套方向参考' },
      { code: 'A2', group: '开场视频', name: '形式与故事线定稿', off: -27, out: '形式、故事线、时长、风格' },
      { code: 'A3', group: '开场视频', name: '脚本初稿', off: -24, out: '分镜脚本 v1' },
      { code: 'A4', group: '开场视频', name: '脚本定稿', off: -22, out: '脚本终版（最晚 T-20）' },
      { code: 'A5', group: '开场视频', name: '开工', off: -19, out: '准备提示词' },
      { code: 'A6', group: '开场视频', name: '关键帧图生成', off: -18, out: '关键帧图片备齐（T-18 开拍 → T-15 定稿）' },
      { code: 'A7', group: '开场视频', name: '图生视频', off: -14, out: '视频片段生成（T-14 → T-11）' },
      { code: 'A8', group: '开场视频', name: '合成出片', off: -8, out: '片段合成、添加音轨与特效' },
      { code: 'A9', group: '开场视频', name: '初稿交付、审场', off: -5, out: '可播版' },
      { code: 'A10', group: '开场视频', name: '审核修改', off: -4, out: '修改稿（T-4 → T-3）' },
      { code: 'A11', group: '开场视频', name: '定稿', off: -2, out: '终版 + 字幕 / 音轨' },
      { code: 'A12', group: '开场视频', name: '彩排与备份', off: -1, out: '现场播放' },
      { code: 'A13', group: '', name: '商务会', off: 0, out: '会议当天' },
      { code: 'B1', group: '结尾·AI', name: '形式和方向', off: -32, out: '与开场视频同步讨论' },
      { code: 'B2', group: '结尾·AI', name: '脚本框架', off: -14, out: '确定脚本' },
      { code: 'B3', group: '结尾·AI', name: '关键帧图生成', off: -13, out: '制作关键帧图片（AI 制作，最晚 T-11）' },
      { code: 'B4', group: '结尾·AI', name: '视频生成', off: -9, out: 'AI 制作视频开始' },
      { code: 'B5', group: '结尾·AI', name: '视频制作', off: -5, out: '合成视频素材、歌曲等（T-5 → T-3）' },
      { code: 'B6', group: '结尾·AI', name: '初稿提交', off: -2, out: '结尾视频提交' },
      { code: 'B1', group: '结尾·照片', name: '素材收集', off: -13, out: '搜索素材（歌曲前奏部分，最晚 T-11）' },
      { code: 'B2', group: '结尾·照片', name: '照片收集', off: -3, out: '助理交付全部照片' },
      { code: 'B3', group: '结尾·照片', name: '获奖名单到手', off: -2, out: '制作助理提交的照片素材' },
      { code: 'B4', group: '结尾·照片', name: '结尾片制作完成', off: -1, out: '提交结尾视频稿件' },
      { code: 'C1', group: '平面', name: '主题与色调', off: -5, out: '主题、主色' },
      { code: 'C2', group: '平面', name: '主画面 / 主屏画面', off: -4, out: '设计稿' },
      { code: 'C3', group: '平面', name: '展架 / 条幅文件', off: -3, out: '展架常规版 11 张 + 长条 9 张；条幅前后各一条 11×0.7m（黄河饭店），条幅不放 LOGO 但要加公司名' },
      { code: 'C4', group: '平面', name: '获奖人员确定', off: -2, out: '画面加入人物，校稿发制作' },
      { code: 'C5', group: '平面', name: '物料到货核对', off: -1, out: '到货清单逐项打勾，错误或缺件立即更换' },
      { code: 'D1', group: '临时', name: '新增专题片头', off: -18, out: '是否新增视频的结论' },
      { code: 'D2', group: '临时', name: '新增脚本', off: -11, out: '确定脚本' },
      { code: 'D3', group: '临时', name: '实拍', off: -5, out: '拍摄完成' },
      { code: 'D4', group: '临时', name: '后期制作与串场', off: -3, out: '初稿完成' }
    ]

    /** 按会议日 T 展开节点，只留落在指定月份里的。
     *  forcedT 有值时按指定会议日展开（对应今年这个月的会），否则按规则推前三场会。 */
    function shijiaNodesInMonth(y, m, forcedT) {
      var out = []
      var meetings = []
      if (forcedT) {
        // 手动指定会议日时，月份按该日期所在月算（不能用当前浏览的月份）
        meetings.push({ T: forcedT, m: parseInt(forcedT.slice(5, 7), 10) })
      } else {
        for (var k = 0; k <= 2; k++) {
          var mm = m + k, yy = y
          while (mm > 12) { mm -= 12; yy += 1 }
          if (!isShijiaMonth(mm)) continue
          meetings.push({ T: shijiaMeetingDate(yy, mm), m: mm })
        }
      }
      meetings.forEach(function (mt) {
        SHIJIA_NODES.forEach(function (nd) {
          var raw = addDaysStr(mt.T, nd.off)
          // 会议当天已由 shijiaMeetingDate 避开休息日；其余节点遇休息日一律往前挪到最近工作日
          var ds = nd.off === 0 ? raw : prevWorkday(raw)
          if (ds.slice(0, 7) !== y + '-' + pad2(m)) return
          out.push({ date: ds, raw: raw, nd: nd, meetingMonth: mt.m, meetingDate: mt.T })
        })
      })
      return out
    }

    function workdaysByDow(y, m) {
      var map = {}
      var days = new Date(y, m, 0).getDate()
      for (var i = 1; i <= days; i++) {
        var ds = y + '-' + pad2(m) + '-' + pad2(i)
        if (!isWorkday(ds)) continue
        var w = new Date(ds + 'T00:00:00').getDay()
        var key = w === 0 ? 7 : w
        if (!map[key]) map[key] = []
        map[key].push(ds)
      }
      return map
    }
    function spreadDates(y, m, count, rule) {
      if (count <= 0) return []
      if (typeof rule === 'number') rule = { dow: rule }   // 兼容只传周几
      var allWorkdays = function () {
        var all = []
        var days = new Date(y, m, 0).getDate()
        for (var i = 1; i <= days; i++) {
          var ds = y + '-' + pad2(m) + '-' + pad2(i)
          if (isWorkday(ds)) all.push(ds)
        }
        return all
      }
      // free 类型（招聘海报）不固定星期几，直接在当月工作日里按灵活间隔铺开
      var pool = (rule && rule.free) ? [] : (workdaysByDow(y, m)[rule.dow] || [])
      // 该星期几的工作日不够时，改用当月全部工作日铺开，避免同一天出现多条
      if (!pool.length || count > pool.length) pool = allWorkdays()
      if (!pool.length) return []
      var out = []
      if (count <= pool.length) {
        var step = pool.length / count
        for (var k = 0; k < count; k++) out.push(pool[Math.floor(k * step)])
      } else {
        // 连全部工作日都不够（数量过大），只排得下的那些，不再重复同一天
        for (var j = 0; j < pool.length; j++) out.push(pool[j])
      }
      return out
    }

    /** 生成某月排期候选（不含固定会议类型以外的节假日过滤）。 */
    function buildAutoPlan(y, m, cfg, meta, opts) {
      meta = meta || {}
      opts = opts || {}
      var plan = []
      if (cfg['世家商务会'] !== 0) {
        var sjMeta = meta['世家商务会'] || {}
        // 世家商务会：按会议日 T 展开全部工作节点，落到本月的才排进来
        var ending = sjMeta.ending || 'ai'   // 结尾视频方向二选一：ai | photo | both
        shijiaNodesInMonth(y, m, sjMeta.date || '').forEach(function (n) {
          var nd = n.nd
          // 两个结尾方向互斥：选了 AI 就跳过照片组，反之亦然
          if (ending !== 'both') {
            if (nd.group === '结尾·AI' && ending !== 'ai') return
            if (nd.group === '结尾·照片' && ending !== 'photo') return
          }
          var isMeeting = nd.off === 0
          var moved = !isMeeting && n.raw !== n.date
          plan.push({
            name: isMeeting
              ? (sjMeta.name || '世家商务会（' + n.meetingMonth + '月）')
              : '商务会（' + n.meetingMonth + '月）' + (nd.group ? nd.group + ' ' : '') + nd.code + ' ' + nd.name,
            type: '世家商务会',
            date: n.date,
            node: true,
            mat: isMeeting ? '会议议程、上月经营数据看板、季度目标拆解、纪要模板' : '',
            note: (isMeeting ? (sjMeta.date ? '手动指定会议日 ' : '会议当天') : 'T' + nd.off) + ' · ' + nd.out +
              (moved ? '（原 ' + n.raw + ' 落在休息日，已提前）' : '') +
              (isMeeting && ending !== 'both' ? '｜结尾视频方向：' + (ending === 'photo' ? '照片素材' : 'AI') : '')
          })
        })
      }
      if (isZhudeMonth(m) && cfg['住德店东会'] !== 0) {
        var zdMeta = meta['住德店东会'] || {}
        plan.push({
          name: zdMeta.name || ('住德店东会（' + m + '月）'),
          type: '住德店东会',
          date: zdMeta.date || midMonthWed(y, m),
          mat: '会议议程、门店经营数据、表彰名单、纪要模板',
          note: zdMeta.date ? '手动指定会议日' : '固定规则：6 月与次年 1 月中旬的周三'
        })
      }
      if (cfg['节日节气'] > 0) {
        var keep = ['春节', '元宵节', '端午节', '七夕', '中秋节', '重阳节', '腊八节', '小年', '除夕',
          '元旦', '情人节', '妇女节', '劳动节', '教师节', '国庆节', '平安夜', '圣诞节',
          '立春', '清明', '立夏', '立秋', '立冬', '冬至', '大雪', '夏至', '春分', '秋分']
        var fests = festOfMonth(y, m)
        var picked = fests.filter(function (f) { return keep.indexOf(f.name) > -1 })
        if (!picked.length) picked = fests.slice(0, 3)
        picked.slice(0, cfg['节日节气']).forEach(function (f) {
          // 提前 2 天提醒、提前 1 天做，当天发布
          var fjMeta = meta['节日节气'] || {}
          var base = fjMeta.name ? fjMeta.name + '（' + f.name + '）' : f.name + '海报'
          var make = prevWorkday(addDaysStr(f.date, -1))
          var remind = prevWorkday(addDaysStr(f.date, -2))
          if (remind >= make) remind = prevWorkday(addDaysStr(make, -1))
          plan.push({
            name: base + ' 提醒（' + f.date.slice(5) + ' 发）',
            type: '节日节气',
            date: remind,
            prep: true,
            publishDate: f.date,
            mat: '',
            note: '提前 2 天提醒，提前 1 天做'
          })
          plan.push({
            name: base + ' 制作（' + f.date.slice(5) + ' 发）',
            type: '节日节气',
            date: make,
            prep: true,
            publishDate: f.date,
            mat: '主视觉海报 1 张（竖版 1080×1920）',
            note: '提前 1 天做，当天发布'
          })
        })
      }

      // 招聘海报 / 加盟海报：当天出图
      ;['招聘海报', '加盟海报'].forEach(function (tp) {
        var n = cfg[tp] || 0
        var mMeta = meta[tp] || {}
        if (n <= 0 && !mMeta.date) return
        var rule = AUTO_RULES[tp]
        var dates = mMeta.date ? [mMeta.date] : spreadDates(y, m, n, rule)
        dates.forEach(function (ds, idx) {
          plan.push({
            name: (mMeta.name || tp + ' ' + ds.slice(5)) + (dates.length > 1 || !mMeta.name ? ' #' + (idx + 1) : ''),
            type: tp,
            date: ds,
            mat: rule.mat,
            note: mMeta.date ? '手动指定日期，当天出图' : '当天出图、当天发布'
          })
        })
      })

      // 活动：提前 3 天开始准备
      if ((cfg['活动'] || 0) > 0 || (meta['活动'] || {}).date) {
        var hdMeta = meta['活动'] || {}
        var hdDates = hdMeta.date ? [hdMeta.date] : spreadDates(y, m, cfg["活动"], AUTO_RULES["活动"])
        hdDates.forEach(function (ds, idx) {
          var start = snapBefore(addDaysStr(ds, -3), ds)
          var label = hdMeta.name || '活动 ' + ds.slice(5)
          plan.push({
            name: label + ' 准备（' + ds.slice(5) + '）',
            type: '活动',
            date: start,
            prep: true,
            mat: AUTO_RULES['活动'].mat,
            note: '提前 3 天开始准备，活动当天 ' + ds
          })
          plan.push({
            name: label + (hdMeta.name ? '' : ' #' + (idx + 1)),
            type: '活动',
            date: ds,
            mat: '',
            note: '活动当天'
          })
        })
      }

      // 活动海报：输入日期是发布日，T-2 制作；名称与日期均可覆盖
      if ((cfg['活动海报'] || 0) > 0 || (meta['活动海报'] || {}).date) {
        var ahMeta = meta['活动海报'] || {}
        var ahDates = ahMeta.date ? [ahMeta.date] : spreadDates(y, m, cfg['活动海报'], AUTO_RULES['活动海报'])
        ahDates.forEach(function (publishDate, idx) {
          var makeDate = snapBefore(addDaysStr(publishDate, -2), publishDate)
          var label = ahMeta.name || '活动海报 ' + publishDate.slice(5)
          plan.push({
            name: label + ' 制作（' + publishDate.slice(5) + ' 发布）',
            type: '活动海报',
            date: makeDate,
            prep: true,
            publishDate: publishDate,
            mat: AUTO_RULES['活动海报'].mat,
            note: '活动日前 2 天制作，计划发布日 ' + publishDate
          })
          plan.push({
            name: label + (ahMeta.name ? '' : ' #' + (idx + 1)),
            type: '活动海报',
            date: publishDate,
            publish: true,
            mat: '',
            note: '活动海报发布'
          })
        })
      }

      // 爱屿获客海报：每周一提醒、周二制作 7 张、周三发布；日期锚点为周三。
      if ((cfg['爱屿获客海报'] || 0) > 0 || (meta['爱屿获客海报'] || {}).date) {
        var ayMeta = meta['爱屿获客海报'] || {}
        var releaseDays = ayMeta.date ? [ayMeta.date] : spreadDates(y, m, cfg['爱屿获客海报'], { dow: 3 })
        releaseDays.forEach(function (releaseDate, idx) {
          var publishDate = snapBefore(releaseDate, '')
          // 若输入日不是周三，锚到该周最近的周三（默认候选本来就是周三）。
          var weekday = weekdayOf(publishDate)
          if (!ayMeta.date && weekday !== 3) publishDate = snapBefore(addDaysStr(publishDate, (3 - weekday + 7) % 7), '')
          var makeDate = prevWorkday(addDaysStr(publishDate, -1))
          var remindDate = prevWorkday(addDaysStr(publishDate, -2))
          if (remindDate >= makeDate) remindDate = prevWorkday(addDaysStr(makeDate, -1))
          var label = ayMeta.name || '爱屿获客海报（第' + (idx + 1) + '批）'
          plan.push({ name: label + ' 提醒', type: '爱屿获客海报', date: remindDate, prep: true, publishDate: publishDate, note: '周一提醒，本批周三发布' })
          plan.push({ name: label + ' 制作（7张）', type: '爱屿获客海报', date: makeDate, prep: true, publishDate: publishDate, mat: '一周获客海报 7 张', note: '周二一次制作一周 7 张，周三发布' })
          plan.push({ name: label + ' 发布', type: '爱屿获客海报', date: publishDate, publish: true, mat: '', note: '周三发布本周 7 张' })
        })
      }

      // 视频：脚本 2 天 + 拍摄 1 天 + 剪辑 1 天，环节之间空 1~2 天
      if ((cfg['视频'] || 0) > 0 || (meta['视频'] || {}).date) {
        var spMeta = meta['视频'] || {}
        var spDates = spMeta.date ? [spMeta.date] : spreadDates(y, m, cfg["视频"], AUTO_RULES["视频"])
        spDates.forEach(function (ds, idx) {
          var tag = spMeta.name || '视频 #' + (idx + 1)
          var clip = snapBefore(addDaysStr(ds, -1), ds)
          var shoot = snapBefore(addDaysStr(ds, -4), clip)
          var s2 = snapBefore(addDaysStr(ds, -6), shoot)
          var s1 = snapBefore(addDaysStr(ds, -7), s2)
          plan.push({ name: tag + ' 脚本 1/2', type: '视频', date: s1, prep: true, mat: AUTO_RULES['视频'].mat, note: '脚本第 1 天（2 天）' })
          plan.push({ name: tag + ' 脚本 2/2', type: '视频', date: s2, prep: true, mat: '', note: '脚本第 2 天，之后空 1 天' })
          plan.push({ name: tag + ' 拍摄', type: '视频', date: shoot, prep: true, mat: '', note: '拍摄 1 天，之后空 2 天' })
          plan.push({ name: tag + ' 剪辑', type: '视频', date: clip, prep: true, mat: '', note: '剪辑 1 天' })
          plan.push({ name: tag + ' 交付', type: '视频', date: ds, mat: '', note: '视频交付' })
        })
      }

      // 会议：当天开，提前 7 天备料（提前量写在备注里）
      if ((cfg['会议'] || 0) > 0 || (meta['会议'] || {}).date) {
        var hyMeta = meta['会议'] || {}
        var hyDates = hyMeta.date ? [hyMeta.date] : spreadDates(y, m, cfg["会议"], AUTO_RULES["会议"])
        hyDates.forEach(function (ds, idx) {
          plan.push({
            name: hyMeta.name || '会议 ' + ds.slice(5) + ' #' + (idx + 1),
            type: '会议',
            date: ds,
            mat: AUTO_RULES['会议'].mat,
            note: '会议当天，提前 7 天准备议程与看板'
          })
        })
      }
      plan.sort(function (a, b) { return a.date < b.date ? -1 : a.date > b.date ? 1 : 0 })
      // 不排过去的日期：早于 notBefore（通常为今天）的候选不进入预览
      if (opts && opts.notBefore) {
        plan = plan.filter(function (p) { return p.date >= opts.notBefore })
      }
      return plan
    }
