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
      招聘海报: { dow: 1, lead: 3, mat: '主视觉 1 张、朋友圈九宫格 9 张、招聘长图' },
      加盟海报: { dow: 3, lead: 3, mat: '签约海报、门店形象照、恭喜图' },
      节日节气: { festival: true, lead: 5, mat: '主视觉海报 1 张' },
      活动: { dow: 5, lead: 10, mat: '签到板、易拉宝 2 个、H5 报名页、伴手礼' },
      视频: { dow: 2, lead: 15, mat: '脚本、分镜、拍摄设备' },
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
    function spreadDates(y, m, count, dow) {
      if (count <= 0) return []
      var pool = workdaysByDow(y, m)[dow] || []
      if (!pool.length) {
        var all = []
        var days = new Date(y, m, 0).getDate()
        for (var i = 1; i <= days; i++) {
          var ds = y + '-' + pad2(m) + '-' + pad2(i)
          if (isWorkday(ds)) all.push(ds)
        }
        pool = all
      }
      if (!pool.length) return []
      var out = []
      if (count <= pool.length) {
        var step = pool.length / count
        for (var k = 0; k < count; k++) out.push(pool[Math.floor(k * step)])
      } else {
        for (var j = 0; j < count; j++) out.push(pool[j % pool.length])
      }
      return out
    }

    /** 生成某月排期候选（不含固定会议类型以外的节假日过滤）。 */
    function buildAutoPlan(y, m, cfg) {
      var plan = []
      if (isShijiaMonth(m) && cfg['世家商务会'] !== 0) {
        plan.push({
          name: '世家商务会（' + m + '月）',
          type: '世家商务会',
          date: shijiaMeetingDate(y, m),
          mat: '会议议程、上月经营数据看板、季度目标拆解、纪要模板',
          note: '固定规则：' + m + ' 月第一个周的周三（或周四）' + (m === 10 ? '；十一假期长，放第二周周二或周三' : '')
        })
      }
      if (isZhudeMonth(m) && cfg['住德店东会'] !== 0) {
        plan.push({
          name: '住德店东会（' + m + '月）',
          type: '住德店东会',
          date: midMonthWed(y, m),
          mat: '会议议程、门店经营数据、表彰名单、纪要模板',
          note: '固定规则：6 月与次年 1 月中旬的周三'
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
          plan.push({
            name: f.name + '海报（' + f.date.slice(5) + '）',
            type: '节日节气',
            date: prevWorkday(addDaysStr(f.date, -5)),
            publishDate: f.date,
            mat: '主视觉海报 1 张（竖版 1080×1920）',
            note: f.name + '（' + f.date + '）当天发布，提前 5 天出图'
          })
        })
      }
      ;['招聘海报', '加盟海报', '活动', '视频', '会议'].forEach(function (tp) {
        var n = cfg[tp] || 0
        if (n <= 0) return
        var rule = AUTO_RULES[tp]
        spreadDates(y, m, n, rule.dow).forEach(function (ds, idx) {
          plan.push({
            name: tp + ' ' + ds.slice(5) + ' #' + (idx + 1),
            type: tp,
            date: ds,
            mat: rule.mat,
            note: '提前 ' + rule.lead + ' 天准备'
          })
        })
      })
      plan.sort(function (a, b) { return a.date < b.date ? -1 : a.date > b.date ? 1 : 0 })
      return plan
    }
