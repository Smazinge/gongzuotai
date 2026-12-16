/**
 * 工作台 · 月度排期（React 重写）
 *
 * 界面按「月度排期台」原页面复刻：同一套 class 名、同一份 CSS（构建时抽取并加
 * `.gzt-root` 作用域前缀），只把 DOM 操作换成 React 状态，把 localStorage 换成
 * 宿主侧本机 JSON 文件。
 *
 * 算法（农历/节气/节日/工作日/自动排期）原样搬自原源码，未改逻辑。
 * 数据只存本机，不跨设备。
 */

window.__ModuleLoader__.load({
  id: 'dsh-gongzuotai',
  factory(require) {
    const React = require('react')
    const h = React.createElement
    const { useState, useEffect, useCallback, useMemo, useRef } = React

    const NS = 'dsh-gongzuotai'
    const PANEL_ID = 'gongzuotai'
    const LS_KEY = 'dsh_gongzuotai_items_v1'

    /** 原页面样式，构建时注入（已加作用域前缀）。 */
    const GZT_CSS = __GZT_CSS__

    /* ======================= 算法（原样搬用） ======================= */
__GZT_ALGO__

    /* ======================= 常量 ======================= */
    // PushPlus 官方渠道列表（与宿主 CHANNEL_META 对应）；paid 的是收费渠道。
    const PUSH_CHANNELS = [
      { id: 'wechat', label: '微信服务号', paid: false },
      { id: 'mail', label: '邮箱', paid: false },
      { id: 'app', label: 'App', paid: false },
      { id: 'extension', label: '插件', paid: false },
      { id: 'webhook', label: 'Webhook', paid: false },
      { id: 'clawbot', label: '微信ClawBot', paid: false },
      { id: 'cmcc', label: '新消息ClawBot', paid: false },
      { id: 'qq', label: 'QQ机器人', paid: false },
      { id: 'cp', label: '企业微信应用', paid: false },
      { id: 'sms', label: '短信', paid: true },
      { id: 'voice', label: '语音', paid: true },
    ]
    const PUSH_CHANNEL_LABEL = {}
    const PUSH_CHANNEL_PAID = {}
    PUSH_CHANNELS.forEach(function (c) { PUSH_CHANNEL_LABEL[c.id] = c.label; PUSH_CHANNEL_PAID[c.id] = c.paid })


    const TYPES = [
      { name: '招聘海报', tab: 'zp', color: '#3b6ef6' },
      { name: '加盟海报', tab: 'jm', color: '#7a5af8' },
      { name: '节日节气', tab: 'jr', color: '#f79009' },
      { name: '活动', tab: 'hd', color: '#d92d20' },
      { name: '活动海报', tab: 'hbp', color: '#e85a71' },
      { name: '爱屿获客海报', tab: 'ayh', color: '#e86aa8' },
      { name: '视频', tab: 'sp', color: '#06aed4' },
      { name: '会议', tab: 'hy', color: '#12b76a' },
      { name: '世家商务会', tab: 'sj', color: '#0e7490' },
      { name: '住德店东会', tab: 'zd', color: '#9a3412' },
      { name: '过年物料', tab: 'gn', color: '#be123c' }
    ]
    const TYPE_COLOR = { 其他: '#98a2b3' }
    TYPES.forEach(function (t) { TYPE_COLOR[t.name] = t.color })

    const STATUSES = ['待策划', '制作中', '已交付']
    const WEEK = ['一', '二', '三', '四', '五', '六', '日']
    const LAUNCH_TYPES = ['加盟海报', '招聘海报', '节日节气', '活动', '活动海报', '爱屿获客海报']

    /* ======================= 图标（内联 SVG） ======================= */
    function Icon(props) {
      const name = props.name
      const kids = []
      if (name === 'cal') {
        kids.push(h('rect', { key: 'r', x: 3, y: 4.5, width: 18, height: 16.5, rx: 3, fill: 'none', stroke: 'currentColor', strokeWidth: 1.8 }))
        kids.push(h('path', { key: 'p', d: 'M8 3v3.5M16 3v3.5M3 9.5h18', stroke: 'currentColor', strokeWidth: 1.8, strokeLinecap: 'round' }))
        ;[[8.5, 13.5], [12, 13.5], [15.5, 13.5], [8.5, 17], [12, 17]].forEach(function (c, i) {
          kids.push(h('circle', { key: 'c' + i, cx: c[0], cy: c[1], r: 1.1, fill: 'currentColor' }))
        })
      } else if (name === 'clock') {
        kids.push(h('circle', { key: 'c', cx: 12, cy: 12, r: 9, fill: 'none', stroke: 'currentColor', strokeWidth: 1.8 }))
        kids.push(h('path', { key: 'p', d: 'M12 7.5V12l3 1.8', stroke: 'currentColor', strokeWidth: 1.8, strokeLinecap: 'round' }))
      } else if (name === 'chart') {
        kids.push(h('path', { key: 'a', d: 'M4 19V5M4 19h16', stroke: 'currentColor', strokeWidth: 1.8, strokeLinecap: 'round' }))
        kids.push(h('rect', { key: 'b1', x: 7.5, y: 12, width: 3, height: 7, rx: 1, fill: 'none', stroke: 'currentColor', strokeWidth: 1.6 }))
        kids.push(h('rect', { key: 'b2', x: 13, y: 8, width: 3, height: 11, rx: 1, fill: 'none', stroke: 'currentColor', strokeWidth: 1.6 }))
        kids.push(h('rect', { key: 'b3', x: 18.5, y: 14, width: 2.5, height: 5, rx: 1, fill: 'none', stroke: 'currentColor', strokeWidth: 1.6 }))
      } else if (name === 'spark') {
        kids.push(h('path', { key: 'a', d: 'M12 2.8l1.6 3.2 3.5.5-2.5 2.5.6 3.5L12 10.9l-3.2 1.6.6-3.5L6.9 6.5l3.5-.5z', fill: 'none', stroke: 'currentColor', strokeWidth: 1.5, strokeLinejoin: 'round' }))
        kids.push(h('path', { key: 'b', d: 'M5 17.5h5M5 21h9', stroke: 'currentColor', strokeWidth: 1.7, strokeLinecap: 'round' }))
        kids.push(h('circle', { key: 'c', cx: 18, cy: 19, r: 2.4, fill: 'none', stroke: 'currentColor', strokeWidth: 1.6 }))
      } else {
        kids.push(h('path', { key: 'a', d: 'M8 6h13M8 12h13M8 18h13M3.5 6h.01M3.5 12h.01M3.5 18h.01', fill: 'none', stroke: 'currentColor', strokeWidth: 1.8, strokeLinecap: 'round' }))
      }
      return h('svg', { className: props.className || 'icon', viewBox: '0 0 24 24', fill: 'none' }, kids)
    }

    function ArrowBtn(props) {
      return h('button', { className: 'navbtn', 'aria-label': props.label, onClick: props.onClick },
        h('svg', { viewBox: '0 0 24 24', fill: 'none' },
          h('path', {
            d: props.dir === 'l' ? 'M14.5 6l-6 6 6 6' : 'M9.5 6l6 6-6 6',
            stroke: 'currentColor', strokeWidth: 2, strokeLinecap: 'round', strokeLinejoin: 'round'
          })))
    }

    function TodayBtn(props) {
      return h('button', { className: 'navbtn', 'aria-label': '回到本月', onClick: props.onClick },
        h('svg', { viewBox: '0 0 24 24', fill: 'none' },
          h('circle', { cx: 12, cy: 12, r: 3.2, stroke: 'currentColor', strokeWidth: 1.8 }),
          h('circle', { cx: 12, cy: 12, r: 8.5, stroke: 'currentColor', strokeWidth: 1.5, strokeDasharray: '2 3' })))
    }

    function CardHead(props) {
      return h('div', { className: 'card-h' },
        props.icon || null,
        h('h2', null, props.title),
        props.sub ? h('span', { className: 'sub' }, props.sub) : null,
        props.action || null)
    }

    /* ======================= 本机存储 ======================= */
    function loadLocal() {
      try { return JSON.parse(localStorage.getItem(LS_KEY) || '[]') } catch (_e) { return [] }
    }
    function saveLocal(items) {
      try { localStorage.setItem(LS_KEY, JSON.stringify(items)) } catch (_e) { /* ignore */ }
    }
    async function loadItems() {
      try {
        const res = await fetch('/dsh-gongzuotai/data', { cache: 'no-store' })
        if (res.ok) {
          const body = await res.json()
          if (body && Array.isArray(body.items)) return { items: body.items, where: 'file' }
        }
      } catch (_e) { /* 退回本机 */ }
      return { items: loadLocal(), where: 'local' }
    }
    async function saveItems(items) {
      saveLocal(items)
      try {
        const res = await fetch('/dsh-gongzuotai/data', {
          method: 'POST',
          headers: { 'content-type': 'application/json' },
          body: JSON.stringify({ items })
        })
        return res.ok ? 'file' : 'local'
      } catch (_e) {
        return 'local'
      }
    }

    function todayStr() { return fmtDate(new Date()) }
    function uid() { return 'it_' + Date.now() + '_' + Math.random().toString(36).slice(2, 7) }
    function typeOf(it) { return it.type || '其他' }
    function isDone(it) { return it.status === '已交付' }

    /* ======================= 页面 ======================= */
    function Workbench() {
      const now = new Date()
      const [items, setItems] = useState([])
      const [where, setWhere] = useState('')
      const [sync, setSync] = useState(null)
      const [syncing, setSyncing] = useState(false)
      const [pushCfg, setPushCfg] = useState(null)
      const [pushDraft, setPushDraft] = useState(null)
      const [pushSaving, setPushSaving] = useState(false)
      const [loading, setLoading] = useState(true)
      const [viewY, setViewY] = useState(now.getFullYear())
      const [viewM, setViewM] = useState(now.getMonth() + 1)
      const [selDate, setSelDate] = useState('')
      const [scope, setScope] = useState('day')
      const [typeFilter, setTypeFilter] = useState('')
      const [tab, setTab] = useState('overview')
      const [autoY, setAutoY] = useState(now.getFullYear())
      const [autoM, setAutoM] = useState(now.getMonth() + 1)
      const [cfg, setCfg] = useState({ 招聘海报: 2, 加盟海报: 1, 节日节气: 2, 活动: 1, 活动海报: 1, 爱屿获客海报: 1, 视频: 1, 会议: 1, 世家商务会: 1, 住德店东会: 1 })
      const [meta, setMeta] = useState({})
      const [collapsed, setCollapsed] = useState(function () {
        try {
          const saved = JSON.parse(localStorage.getItem('dsh_gongzuotai_collapsed_v1') || '{}') || {}
          // 从旧版自动排期折叠键迁移一次
          if (!('auto' in saved) && localStorage.getItem('dsh_gongzuotai_auto_collapsed_v1') === '1') saved.auto = true
          return saved
        } catch (_e) { return {} }
      })
      const toggleCard = useCallback(function (key) {
        setCollapsed(function (prev) {
          const next = Object.assign({}, prev)
          next[key] = !prev[key]
          try { localStorage.setItem('dsh_gongzuotai_collapsed_v1', JSON.stringify(next)) } catch (_e) {}
          return next
        })
      }, [])
      const collapseBtn = function (key) {
        return h('button', {
          className: 'btn mini card-collapse-btn',
          'aria-expanded': !collapsed[key],
          onClick: function () { toggleCard(key) }
        }, collapsed[key] ? '展开' : '收起')
      }
      const [preview, setPreview] = useState([])
      const [toast, setToast] = useState('')
      const [form, setForm] = useState({ name: '', type: '', date: '', status: '待策划', mat: '', note: '', owner: '' })
      const [editing, setEditing] = useState('')
      const timer = useRef(null)
      const importRef = useRef(null)

      const showToast = useCallback(function (msg) {
        setToast(msg)
        if (timer.current) clearTimeout(timer.current)
        timer.current = setTimeout(function () { setToast('') }, 2200)
      }, [])

      const refresh = useCallback(async function () {
        const r = await loadItems()
        setItems(r.items)
        setWhere(r.where)
        setLoading(false)
      }, [])

      useEffect(function () { refresh() }, [refresh])
      useEffect(function () { refreshSync() }, [])
      useEffect(function () { refreshPush() }, [])
      useEffect(function () { return function () { if (timer.current) clearTimeout(timer.current) } }, [])

      const commit = useCallback(async function (next) {
        setItems(next)
        const w = await saveItems(next)
        setWhere(w)
      }, [])

      const monthKey = ymKey(viewY, viewM)
      const monthItems = useMemo(function () {
        return items.filter(function (i) { return String(i.date || '').indexOf(monthKey) === 0 })
          .sort(function (a, b) { return a.date < b.date ? -1 : a.date > b.date ? 1 : 0 })
      }, [items, monthKey])

      const todayList = useMemo(function () {
        const today = todayStr()
        return items.filter(function (i) { return !isDone(i) && String(i.date || '') <= today })
          .sort(function (a, b) { return a.date < b.date ? -1 : 1 })
      }, [items])

      const fests = useMemo(function () { return festOfMonth(viewY, viewM) }, [viewY, viewM])

      const scoped = useMemo(function () {
        let list = monthItems
        if (scope === 'day' && selDate) list = list.filter(function (i) { return i.date === selDate })
        if (scope === 'undone') list = list.filter(function (i) { return !isDone(i) })
        if (typeFilter) list = list.filter(function (i) { return typeOf(i) === typeFilter })
        return list
      }, [monthItems, scope, selDate, typeFilter])

      const counts = {}
      monthItems.forEach(function (i) { const t = typeOf(i); counts[t] = (counts[t] || 0) + 1 })

      function shiftMonth(d) {
        let m = viewM + d, y = viewY
        if (m < 1) { m = 12; y -= 1 }
        if (m > 12) { m = 1; y += 1 }
        setViewY(y); setViewM(m); setSelDate('')
      }
      function toggleDone(it) {
        commit(items.map(function (i) {
          return i.id === it.id ? Object.assign({}, i, { status: isDone(i) ? '待策划' : '已交付' }) : i
        }))
      }
      function removeItem(it) {
        commit(items.filter(function (i) { return i.id !== it.id }))
        showToast('已删除：' + it.name)
      }
      function addItem() {
        if (!form.name.trim()) { showToast('先填事项名称'); return }
        if (!form.type) { showToast('先选类型'); return }
        if (!form.date) { showToast('先选计划日期'); return }
        const rec = Object.assign({}, form, { id: uid(), name: form.name.trim() })
        commit(items.concat([rec]))
        showToast('已加入排期：' + rec.name)
        setForm({ name: '', type: form.type, date: form.date, status: '待策划', mat: '', note: '', owner: '' })
      }
      function launchItem(it) {
        fetch('/dsh-gongzuotai/launch', {
          method: 'POST',
          headers: { 'content-type': 'application/json' },
          body: JSON.stringify({ type: typeOf(it), name: it.name, date: it.date })
        }).then(function (r) { return r.json() }).then(function (res) {
          if (res && res.ok) showToast('已在「' + res.workspace + '」新开会话，技能消息已就位（未出图）')
          else showToast('联动失败：' + ((res && res.error) || '未知错误'))
        }).catch(function (e) { showToast('联动失败：' + (e && e.message ? e.message : '网络错误')) })
      }

      function startEdit(it) {
        setEditing(it.id)
        setForm({
          name: it.name || '',
          type: it.type || '',
          date: it.date || '',
          status: it.status || '待策划',
          mat: it.mat || '',
          note: it.note || '',
          owner: it.owner || ''
        })
        const t = TYPES.filter(function (x) { return x.name === typeOf(it) })[0]
        if (t) setTab(t.tab)
        showToast('编辑：' + it.name)
      }
      function saveEdit() {
        if (!form.name.trim()) { showToast('事项名称不能为空'); return }
        if (!form.date) { showToast('计划日期不能为空'); return }
        commit(items.map(function (i) {
          return i.id === editing ? Object.assign({}, i, form, { name: form.name.trim() }) : i
        }))
        showToast('已保存：' + form.name.trim())
        setEditing('')
        setForm({ name: '', type: '', date: '', status: '待策划', mat: '', note: '', owner: '' })
      }
      function cancelEdit() {
        setEditing('')
        setForm({ name: '', type: '', date: '', status: '待策划', mat: '', note: '', owner: '' })
        showToast('已取消编辑')
      }
      function pushToday(manual) {
        const soon = items.filter(function (i) {
          return !isDone(i) && i.date <= addDaysStr(todayStr(), 3)
        }).sort(function (a, b) { return a.date < b.date ? -1 : a.date > b.date ? 1 : 0 })
        if (!soon.length) {
          if (manual) showToast('未来 3 天没有待办事项')
          return
        }
        const content = soon.map(function (i) {
          return i.date + ' · ' + i.name + '（' + typeOf(i) + '）'
        }).join('\n')
        fetch('/dsh-gongzuotai/push', {
          method: 'POST',
          headers: { 'content-type': 'application/json' },
          body: JSON.stringify({ title: '工作台提醒 ' + todayStr(), content: content })
        }).then(function (r) { return r.json() }).then(function (res) {
          if (res && res.ok) {
            const results = res.results || []
            const bad = results.filter(function (x) { return !x.ok })
            if (bad.length) {
              showToast('已推送 ' + soon.length + ' 项；' + bad.map(function (x) { return x.channel + ' 失败：' + x.msg }).join('，'))
            } else {
              showToast('已推送 ' + soon.length + ' 项（' + results.map(function (x) { return x.channel }).join('+') + '）')
            }
          } else showToast('推送失败：' + ((res && (res.error || res.msg)) || '未知错误'))
        }).catch(function (e) { showToast('推送失败：' + (e && e.message ? e.message : '网络错误')) })
      }

      function applyPreview() {
        const exist = {}
        items.forEach(function (i) { exist[i.date + '|' + i.name] = 1 })
        const added = []
        preview.forEach(function (p) {
          const k = p.date + '|' + p.name
          if (exist[k]) return
          exist[k] = 1
          added.push({ id: uid(), name: p.name, type: p.type, date: p.date, status: '待策划', mat: p.mat || '', note: p.note || '' })
        })
        commit(items.concat(added))
        setPreview([])
        showToast('已加入 ' + added.length + ' 条排期')
      }
      /** 读推送配置与上次推送状态。 */
      function refreshPush() {
        fetch('/dsh-gongzuotai/pushcfg', { cache: 'no-store' })
          .then(function (r) { return r.json() })
          .then(function (res) {
            setPushCfg(res)
            setPushDraft(function (prev) {
              if (prev) return prev
              return {
                token: '',
                channels: (res && res.channels) || ['wechat'],
                enabled: res && res.configured ? res.enabled !== false : false,
                scheduleOn: res && res.scheduleOn !== false,
                times: (res && res.times) || ['11:30', '16:30'],
              }
            })
          })
          .catch(function () { setPushCfg({ ok: false, error: '读不到推送配置' }) })
      }

      /** 打开/关闭总开关：立即生效并保存。 */
      function togglePushEnabled() {
        if (!pushCfg || !pushCfg.configured) {
          showToast('还没填 token，填好保存后再开')
          return
        }
        const next = !(pushCfg.enabled !== false)
        setPushSaving(true)
        fetch('/dsh-gongzuotai/pushcfg', {
          method: 'POST', headers: { 'content-type': 'application/json' },
          body: JSON.stringify({ enabled: next })
        }).then(function (r) { return r.json() }).then(function (res) {
          setPushSaving(false)
          if (res && res.ok !== false) {
            setPushCfg(res)
            setPushDraft(function (d) { return Object.assign({}, d, { enabled: res.enabled }) })
            showToast(next ? '推送已开启' : '推送已关闭')
          } else showToast('保存失败：' + ((res && res.error) || '未知错误'))
        }).catch(function (e) { setPushSaving(false); showToast('保存失败：' + (e && e.message ? e.message : '网络错误')) })
      }

      /** 保存 token / 渠道 / 定时设置。 */
      function savePushSettings() {
        if (!pushDraft) return
        setPushSaving(true)
        const payload = {
          channels: pushDraft.channels,
          enabled: pushDraft.enabled,
          schedule: { enabled: pushDraft.scheduleOn, times: pushDraft.times },
        }
        if (pushDraft.token && pushDraft.token.trim()) payload.token = pushDraft.token.trim()
        fetch('/dsh-gongzuotai/pushcfg', {
          method: 'POST', headers: { 'content-type': 'application/json' },
          body: JSON.stringify(payload)
        }).then(function (r) { return r.json() }).then(function (res) {
          setPushSaving(false)
          if (res && res.ok !== false) {
            setPushCfg(res)
            setPushDraft(function (d) { return Object.assign({}, d, { token: '' }) })
            const paidOn = (res.channels || []).filter(function (c) { return PUSH_CHANNEL_PAID[c] })
            if (paidOn.length) {
              showToast('推送设置已保存；含收费渠道：' + paidOn.map(function (c) { return PUSH_CHANNEL_LABEL[c] }).join('、') + '，每次推送会扣 PushPlus 积分')
            } else {
              showToast('推送设置已保存')
            }
          } else showToast('保存失败：' + ((res && res.error) || '未知错误'))
        }).catch(function (e) { setPushSaving(false); showToast('保存失败：' + (e && e.message ? e.message : '网络错误')) })
      }

      /** 查询上游状态（只 fetch，不动工作区）。 */
      function refreshSync() {
        fetch('/dsh-gongzuotai/sync', { cache: 'no-store' })
          .then(function (r) { return r.json() })
          .then(function (res) { setSync(res) })
          .catch(function (e) { setSync({ ok: false, error: '查不到上游：' + (e && e.message) }) })
      }

      /** 执行同步：拉取 → 重建产物。成功后提示重启宿主。 */
      function doSync() {
        if (syncing) return
        setSyncing(true)
        showToast('正在从上游拉取…')
        fetch('/dsh-gongzuotai/sync', {
          method: 'POST',
          headers: { 'content-type': 'application/json' },
          body: JSON.stringify({ action: 'pull' })
        })
          .then(function (r) { return r.json() })
          .then(function (res) {
            setSyncing(false)
            if (!res || !res.ok) {
              const why = (res && (res.error || res.code)) || '未知错误'
              setSync(res)
              showToast('同步失败：' + why)
              return
            }
            if (!res.changed) {
              showToast(res.message || '已经是最新的')
            } else if (res.built) {
              showToast('已同步 ' + res.before + ' → ' + res.after + '（v' + res.versionAfter + '），请重启 DSH 生效')
            } else {
              showToast('已同步到 ' + res.after + '，但重建失败：' + (res.buildError || ''))
            }
            refreshSync()
          })
          .catch(function (e) {
            setSyncing(false)
            showToast('同步失败：' + (e && e.message ? e.message : '网络错误'))
          })
      }

      /** 导出全部排期：带上格式版本与导出时间，别的机器可直接导入。 */
      function exportJson() {
        try {
          const payload = {
            app: 'dsh-gongzuotai',
            format: 'gongzuotai-schedule',
            version: 1,
            exportedAt: new Date().toISOString(),
            count: items.length,
            items: items
          }
          const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' })
          const a = document.createElement('a')
          a.href = URL.createObjectURL(blob)
          a.download = '月度排期导出-' + todayStr() + '.json'
          a.click()
          URL.revokeObjectURL(a.href)
          showToast('已导出 ' + items.length + ' 条排期')
        } catch (_e) { showToast('导出失败') }
      }

      /** 点「导入」→ 打开文件选择器。 */
      function pickImport() {
        if (importRef.current) {
          importRef.current.value = ''
          importRef.current.click()
        }
      }

      /** 把一个导出的 JSON 文件读进来，按 id 去重合并（更新同名同日的），写回本机数据。 */
      function importFile(file) {
        if (!file) return
        const reader = new FileReader()
        reader.onload = function () {
          let parsed
          try {
            parsed = JSON.parse(String(reader.result || ''))
          } catch (_e) {
            showToast('导入失败：文件不是有效的 JSON')
            return
          }
          const incoming = Array.isArray(parsed) ? parsed : (parsed && Array.isArray(parsed.items) ? parsed.items : null)
          if (!incoming) {
            showToast('导入失败：文件里没有 items 列表')
            return
          }
          const valid = incoming.filter(function (it) {
            return it && typeof it === 'object' && it.name && it.date
          })
          if (valid.length === 0) {
            showToast('导入失败：没有可用的排期条目（至少要有 name 和 date）')
            return
          }

          // 合并：同 id 或 同日期+同名称 视为同一条 → 用导入的覆盖；其余追加
          const merged = items.slice()
          let added = 0
          let updated = 0
          valid.forEach(function (it) {
            let idx = merged.findIndex(function (x) { return it.id && x.id === it.id })
            if (idx === -1) {
              idx = merged.findIndex(function (x) { return x.date === it.date && x.name === it.name })
            }
            if (idx >= 0) {
              merged[idx] = Object.assign({}, merged[idx], it)
              updated++
            } else {
              merged.push(Object.assign({ id: 'it_' + Date.now() + '_' + Math.random().toString(36).slice(2, 7) }, it))
              added++
            }
          })
          merged.sort(function (a, b) { return a.date < b.date ? -1 : a.date > b.date ? 1 : 0 })

          const mode = window.confirm(
            '将导入 ' + valid.length + ' 条：新增 ' + added + ' 条、覆盖 ' + updated + ' 条。\n' +
            '导入后本机共 ' + merged.length + ' 条。继续？'
          )
          if (!mode) { showToast('已取消导入'); return }
          commit(merged)
          showToast('导入完成：新增 ' + added + ' 条，覆盖 ' + updated + ' 条，共 ' + merged.length + ' 条')
        }
        reader.onerror = function () { showToast('导入失败：读不了这个文件') }
        reader.readAsText(file, 'utf-8')
      }
      function clearAll() {
        if (!window.confirm('清空全部排期？不可撤销。')) return
        commit([])
        showToast('已清空')
      }

      const cells = useMemo(function () {
        const first = new Date(viewY, viewM - 1, 1)
        const lead = (first.getDay() + 6) % 7
        const days = new Date(viewY, viewM, 0).getDate()
        const out = []
        for (let i = 0; i < lead; i++) out.push(null)
        for (let d = 1; d <= days; d++) {
          const ds = viewY + '-' + pad2(viewM) + '-' + pad2(d)
          out.push({ d: d, ds: ds, list: items.filter(function (i) { return i.date === ds }) })
        }
        return out
      }, [viewY, viewM, items])

      /* ---------- 顶栏 ---------- */
      const syncText = loading ? '读取中…' : where === 'file' ? '已连本机数据' : '本机浏览器存储'
      const syncCls = loading ? 'dot wait' : where === 'file' ? 'dot' : 'dot off'

      // 标签栏横向滚动：滚轮上下滚也能当左右滑；选中后自动把该标签滚进可视区。
      function scrollTabIntoView(e) {
        try {
          const el = e && e.currentTarget
          if (el && typeof el.scrollIntoView === 'function') {
            el.scrollIntoView({ inline: 'center', block: 'nearest', behavior: 'smooth' })
          }
        } catch (_e) { /* 老环境不支持平滑滚动就算了 */ }
      }
      const tabbar = h('div', {
        className: 'tabbar',
        onWheel: function (e) {
          const el = e.currentTarget
          if (!el) return
          if (Math.abs(e.deltaY) > Math.abs(e.deltaX)) {
            el.scrollLeft += e.deltaY
            if (e.cancelable) e.preventDefault()
          }
        }
      },
        h('button', {
          key: 'ov',
          className: tab === 'overview' ? 'tab on' : 'tab',
          onClick: function (e) { setTab('overview'); scrollTabIntoView(e) }
        }, '总览'),
        TYPES.map(function (t) {
          return h('button', {
            key: t.tab,
            className: tab === t.tab ? 'tab on' : 'tab',
            onClick: function (e) { setTab(t.tab); setTypeFilter(t.name); scrollTabIntoView(e) }
          },
            h('i', { className: 'tb-dot', style: { background: t.color } }),
            t.name,
            h('span', { className: 'tb-n' }, counts[t.name] ? String(counts[t.name]) : ''))
        }))

      const topbar = h('div', { className: 'topbar' },
        h('div', { className: 'topbar-in' },
          h('div', { className: 'brand' }, h(Icon, { name: 'cal' }), '月度排期台'),
          h('div', { className: 'sync' }, h('i', { className: syncCls }), h('span', null, syncText))),
        tabbar)

      /* ---------- 今日要做什么 ---------- */
      const todayCard = h('div', { className: 'card today' },
        h(CardHead, {
          icon: h(Icon, { name: 'clock' }),
          title: '今日要做什么',
          sub: todayList.length ? '共 ' + todayList.length + ' 项' : ''
        }),
        todayList.length === 0
          ? h('div', { className: 'empty' }, '今天没有要交付的东西')
          : todayList.map(function (it) {
            const late = it.date < todayStr()
            return h('div', { key: it.id, className: 'tg-item' },
              h('div', { className: 'tg-main' },
                h('div', { className: 'tg-name' }, it.name),
                h('div', { className: 'tg-meta' },
                  h('span', null, it.date),
                  h('span', { style: { color: TYPE_COLOR[typeOf(it)] } }, typeOf(it)),
                  late ? h('span', { className: 'tag-od' }, '逾期') : null,
                  it.status ? h('span', { className: 'tag-soon' }, it.status) : null)),
              h('div', { style: { display: 'flex', gap: 6, flex: 'none' } },
                LAUNCH_TYPES.indexOf(typeOf(it)) > -1
                  ? h('button', { className: 'btn pri mini', onClick: function () { launchItem(it) } }, '一键制作') : null,
                h('button', { className: 'btn ok mini', onClick: function () { toggleDone(it) } }, '标记交付')))
          }))

      /* ---------- 自动排期 ---------- */
      const autoOpts = Object.keys(cfg).map(function (tp) {
        const color = TYPE_COLOR[tp] || '#98a2b3'
        const metaVal = meta[tp] || {}
        return h('div', { key: tp, className: cfg[tp] > 0 ? 'ao on' : 'ao' },
          h('div', { className: 'ao-name' }, h('i', { style: { background: color } }), tp),
          h('input', {
            className: 'ao-in',
            value: metaVal.name || '',
            placeholder: '名称（选填）',
            maxLength: 40,
            style: { flex: '1 1 0', minWidth: '0', height: '26px', border: '1px solid var(--gzt-border)', borderRadius: '7px', background: 'var(--gzt-surface)', color: 'var(--gzt-text)', fontSize: '12px', padding: '0 6px' },
            onChange: function (e) {
              setMeta(Object.assign({}, meta, { [tp]: Object.assign({}, metaVal, { name: e.target.value }) }))
            }
          }),
          h('input', {
            className: 'ao-in date',
            type: 'date',
            value: metaVal.date || '',
            style: { height: '26px', border: '1px solid var(--gzt-border)', borderRadius: '7px', background: 'var(--gzt-surface)', color: 'var(--gzt-text)', fontSize: '12px', padding: '0 6px' },
            onChange: function (e) {
              setMeta(Object.assign({}, meta, { [tp]: Object.assign({}, metaVal, { date: e.target.value }) }))
            }
          }),
          h('div', { className: 'ao-ctl' },
            tp === '世家商务会' ? h('select', {
              className: 'ao-in',
              title: '结尾视频方向（二选一）',
              value: metaVal.ending || 'ai',
              style: { height: '26px', border: '1px solid var(--gzt-border)', borderRadius: '7px', background: 'var(--gzt-surface)', color: 'var(--gzt-text)', fontSize: '12px', padding: '0 4px' },
              onChange: function (e) {
                setMeta(Object.assign({}, meta, { [tp]: Object.assign({}, metaVal, { ending: e.target.value }) }))
              }
            },
              h('option', { value: 'ai' }, '结尾AI'),
              h('option', { value: 'photo' }, '结尾照片'),
              h('option', { value: 'both' }, '两个都排')) : null,
            h('button', {
              className: 'ao-btn',
              onClick: function () { setCfg(Object.assign({}, cfg, { [tp]: Math.max(0, cfg[tp] - 1) })) }
            }, '−'),
            h('span', { className: cfg[tp] === 0 ? 'ao-num zero' : 'ao-num' }, String(cfg[tp])),
            h('button', {
              className: 'ao-btn',
              onClick: function () { setCfg(Object.assign({}, cfg, { [tp]: cfg[tp] + 1 })) }
            }, '+')))
      })

      const previewBlock = preview.length === 0
        ? h('div', { className: 'auto-empty' }, '选好数量，点「生成排期预览」看系统算出来的日子')
        : h('div', null,
          h('div', { className: 'pv-head' },
            h('h3', null, '预览 ' + preview.length + ' 条'),
            h('button', { className: 'btn pri mini', onClick: applyPreview }, '全部加入')),
          h('div', { className: 'pv-list' },
            preview.map(function (p, i) {
              return h('div', { key: i, className: 'pv-row' },
                h('div', { className: 'pv-d' }, p.date.slice(5)),
                h('div', { className: 'pv-b' },
                  h('div', { className: 'pv-n' }, p.name),
                  h('div', { className: 'pv-m' },
                    h('span', { style: { color: TYPE_COLOR[p.type] || '#98a2b3' } }, p.type),
                    p.note ? ' · ' + p.note : '')))
            })))

      const autoRest = restInfoOfMonth(autoY, autoM)
      const autoWorkdays = workdayCountOfMonth(autoY, autoM)
      const autoCard = h('div', { className: 'card' },
        h('div', { className: 'card-h auto-card-h' },
          h(Icon, { name: 'spark' }),
          h('h2', null, '自动排期'),
          h('span', { className: 'sub auto-card-sub' },
            autoY + ' 年 ' + autoM + ' 月应休 ' + autoRest.quota + ' 天：' + autoRest.label +
            (autoRest.head ? '（月初上班）' : '') + (autoRest.sprint ? '（末周上班）' : '')),
          collapseBtn('auto')),
        collapsed.auto ? null : h('div', { className: 'auto-content' },
          h('div', { className: 'auto-month' },
            h(ArrowBtn, { dir: 'l', label: '上个月', onClick: function () { let m = autoM - 1, y = autoY; if (m < 1) { m = 12; y -= 1 } setAutoY(y); setAutoM(m) } }),
            h('span', { className: 'auto-mlabel' }, autoY + ' 年 ' + autoM + ' 月'),
            h(ArrowBtn, { dir: 'r', label: '下个月', onClick: function () { let m = autoM + 1, y = autoY; if (m > 12) { m = 1; y += 1 } setAutoY(y); setAutoM(m) } }),
            h('span', { className: 'auto-hint' }, '工作日 ' + autoWorkdays + ' 天 · 周一 ' + (workdaysByDow(autoY, autoM)[1] || []).length + ' 个')),
          h('div', { className: 'auto-opts' }, autoOpts),
          h('div', { className: 'form-actions' },
            h('button', {
              className: 'btn pri',
              onClick: function () { setPreview(buildAutoPlan(autoY, autoM, cfg, meta, { notBefore: todayStr() })) }
            }, '生成排期预览'),
            h('button', {
              className: 'btn ghost',
              onClick: function () {
                setPreview([])
                setCfg({ 招聘海报: 2, 加盟海报: 1, 节日节气: 2, 活动: 1, 活动海报: 1, 爱屿获客海报: 1, 视频: 1, 会议: 1, 世家商务会: 1, 住德店东会: 1 })
                setMeta({})
              }
            }, '重选')),
          previewBlock))

      /* ---------- 日历 ---------- */
      const legend = TYPES.filter(function (t) { return counts[t.name] }).map(function (t) {
        return h('span', { key: t.tab, className: 'chip' },
          h('i', { className: 'tb-dot', style: { background: t.color } }),
          t.name + ' ' + counts[t.name])
      })

      const calCard = h('div', { className: 'card' },
        h(CardHead, {
          icon: h(Icon, { name: 'cal' }),
          title: '日历',
          sub: viewY + ' 年 ' + viewM + ' 月',
          action: collapseBtn('calendar')
        }),
        collapsed.calendar ? null : h('div', null,
          h('div', { className: 'mnav' },
            h('div', { className: 'mtitle' },
              viewY + ' 年 ' + viewM + ' 月',
              h('small', null, fests.length ? fests.slice(0, 3).map(function (f) { return f.name }).join(' · ') : '')),
            h(ArrowBtn, { dir: 'l', label: '上个月', onClick: function () { shiftMonth(-1) } }),
            h(TodayBtn, {
              onClick: function () { const d = new Date(); setViewY(d.getFullYear()); setViewM(d.getMonth() + 1); setSelDate(''); setScope('day') }
            }),
            h(ArrowBtn, { dir: 'r', label: '下个月', onClick: function () { shiftMonth(1) } })),
          h('div', { className: 'cal-head' }, WEEK.map(function (w) { return h('div', { key: w }, w) })),
          h('div', { className: 'cal-grid' },
            cells.map(function (c, idx) {
              if (!c) return h('div', { key: 'e' + idx, className: 'cell out' })
              const isToday = c.ds === todayStr()
              const isSel = c.ds === selDate
              let cls = 'cell'
              if (isToday) cls += ' today'
              if (isSel) cls += ' sel'
              const kinds = []
              c.list.forEach(function (i) { const t = typeOf(i); if (kinds.indexOf(t) === -1) kinds.push(t) })
              return h('div', {
                key: c.ds,
                className: cls,
                onClick: function () { setSelDate(c.ds); setScope('day'); setTab('overview') }
              },
                h('span', { className: 'cell-n' }, String(c.d)),
                h('div', { className: 'dots' }, kinds.slice(0, 4).map(function (t) {
                  return h('i', { key: t, className: 'cd', style: { background: TYPE_COLOR[t] || '#98a2b3' } })
                })))
            })),
          legend.length ? h('div', { className: 'mixrow' }, legend) : null))

      /* ---------- 当月汇总 ---------- */
      const stats = [
        { label: '全部', value: monthItems.length },
        { label: '已交付', value: monthItems.filter(isDone).length },
        { label: '制作中', value: monthItems.filter(function (i) { return i.status === '制作中' }).length },
        { label: '待策划', value: monthItems.filter(function (i) { return !i.status || i.status === '待策划' }).length }
      ]
      const sumCard = h('div', { className: 'card' },
        h(CardHead, {
          icon: h(Icon, { name: 'chart' }),
          title: '当月汇总',
          sub: viewM + ' 月共 ' + monthItems.length + ' 项',
          action: collapseBtn('summary')
        }),
        collapsed.summary ? null : h('div', { className: 'stats' }, stats.map(function (s) {
          return h('div', { key: s.label, className: 'st-box' },
            h('b', null, String(s.value)),
            h('span', null, s.label))
        })))

      /* ---------- 节日节气 ---------- */
      const STATUTORY = ['元旦', '春节', '除夕', '清明', '端午节', '中秋节', '劳动节', '国庆节']
      const festRows = fests.map(function (f) {
        const isSta = STATUTORY.indexOf(f.name) > -1
        const kindCls = isSta ? 'fk fk-fd' : f.kind === 'jq' ? 'fk fk-jq' : f.kind === 'ct' ? 'fk fk-ct' : f.kind === 'gd' ? 'fk fk-gd' : 'fk fk-net'
        const kindTxt = isSta ? '法定' : f.kind === 'jq' ? '节气' : f.kind === 'ct' ? '传统' : f.kind === 'gd' ? '公历' : '网络'
        return h('div', { key: f.date + f.name, className: 'fest' },
          h('div', { className: 'fest-d' },
            h('b', null, f.date.slice(8)),
            h('span', null, f.date.slice(5, 7) + '月')),
          h('div', { className: 'fest-m' },
            h('div', { className: 'fest-n' }, f.name),
            h('div', { className: 'fest-r' },
              h('span', { className: kindCls }, kindTxt),
              h('span', { className: 'fest-t' + (f.date === todayStr() ? ' now' : '') }, f.date))))
      })
      const festCard = h('div', { className: 'card' },
        h(CardHead, {
          icon: h(Icon, { name: 'spark' }),
          title: '节日节气',
          sub: fests.length ? '本月 ' + fests.length + ' 个节点' : '',
          action: collapseBtn('festivals')
        }),
        collapsed.festivals ? null : (fests.length === 0
          ? h('div', { className: 'empty' }, '本月没有节气或大节日')
          : festRows))

      /* ---------- 事项清单 ---------- */
      const chips = h('div', { className: 'chips' },
        h('button', {
          className: scope === 'day' && selDate ? 'chip on' : 'chip',
          onClick: function () { setScope('day') }
        }, selDate ? '选中 ' + selDate.slice(5) : '选中日期'),
        h('button', {
          className: scope === 'month' ? 'chip on' : 'chip',
          onClick: function () { setScope('month') }
        }, '整月'),
        h('button', {
          className: scope === 'undone' ? 'chip on' : 'chip',
          onClick: function () { setScope('undone') }
        }, '本月未交付'))

      const typeChips = h('div', { className: 'chips', style: { marginTop: 8 } },
        h('button', {
          className: typeFilter === '' ? 'chip on' : 'chip',
          onClick: function () { setTypeFilter('') }
        }, '全部类型'),
        TYPES.map(function (t) {
          return h('button', {
            key: t.tab,
            className: typeFilter === t.name ? 'chip on' : 'chip',
            onClick: function () { setTypeFilter(t.name) }
          }, h('i', { className: 'tb-dot', style: { background: t.color } }), t.name)
        }))

      const listBody = scoped.length === 0
        ? h('div', { className: 'empty' }, scope === 'day' && selDate ? '这天没有安排' : '本月还没有排期')
        : scoped.map(function (it) {
          return h('div', { key: it.id, className: 'tg-item' },
            h('div', { className: 'tg-main' },
              h('div', { className: 'tg-name', style: isDone(it) ? { color: '#98a2b3', textDecoration: 'line-through' } : null }, it.name),
              h('div', { className: 'tg-meta' },
                h('span', null, it.date),
                h('span', { style: { color: TYPE_COLOR[typeOf(it)] } }, typeOf(it)),
                it.status ? h('span', null, it.status) : null,
                it.mat ? h('span', null, it.mat) : null)),
            isDone(it)
              // 已交付：只留一个高亮的「已完成」，点它可以撤回；编辑与删除不再露出。
              ? h('div', { style: { display: 'flex', gap: 6, flex: 'none' } },
                h('button', { className: 'btn mini ok', title: '点击撤回为待策划', onClick: function () { toggleDone(it) } }, '已完成'))
              : h('div', { style: { display: 'flex', gap: 6, flex: 'none' } },
                LAUNCH_TYPES.indexOf(typeOf(it)) > -1
                  ? h('button', { className: 'btn mini pri', onClick: function () { launchItem(it) } }, '开始制作') : null,
                h('button', { className: 'btn mini', onClick: function () { startEdit(it) } }, '编辑'),
                h('button', { className: 'btn mini', onClick: function () { toggleDone(it) } }, '交付'),
                h('button', { className: 'btn mini danger', onClick: function () { removeItem(it) } }, '删除')))
        })

      const listCard = h('div', { className: 'card' },
        h(CardHead, {
          icon: h(Icon, { name: 'list' }),
          title: '事项清单',
          sub: scoped.length + ' 项',
          action: collapseBtn('list')
        }),
        collapsed.list ? null : h('div', null,
          chips,
          typeChips,
          h('div', { style: { marginTop: 8 } }, listBody)))

      /* ---------- 新增事项 ---------- */
      const formCard = h('div', { className: 'card' },
        h(CardHead, {
          icon: h(Icon, { name: 'list' }),
          title: editing ? '编辑排期事项' : '新增排期事项',
          sub: editing ? '改完点保存修改' : (selDate ? '日期预填 ' + selDate : '')
        }),
        h('div', { className: 'form-grid' },
          h('div', { className: 'f full' },
            h('label', null, '事项名称'),
            h('input', {
              value: form.name, maxLength: 80, placeholder: '例：12月招聘海报-房产经纪人专场',
              onChange: function (e) { setForm(Object.assign({}, form, { name: e.target.value })) }
            })),
          h('div', { className: 'f' },
            h('label', null, '类型'),
            h('select', {
              value: form.type,
              onChange: function (e) { setForm(Object.assign({}, form, { type: e.target.value })) }
            }, h('option', { value: '' }, '请选择'), TYPES.map(function (t) {
              return h('option', { key: t.tab, value: t.name }, t.name)
            }))),
          h('div', { className: 'f' },
            h('label', null, '计划日期'),
            h('input', {
              type: 'date', value: form.date,
              onChange: function (e) { setForm(Object.assign({}, form, { date: e.target.value })) }
            })),
          h('div', { className: 'f' },
            h('label', null, '状态'),
            h('select', {
              value: form.status,
              onChange: function (e) { setForm(Object.assign({}, form, { status: e.target.value })) }
            }, STATUSES.map(function (s) { return h('option', { key: s, value: s }, s) }))),
          h('div', { className: 'f' },
            h('label', null, '负责人'),
            h('input', {
              value: form.owner, maxLength: 30, placeholder: '选填',
              onChange: function (e) { setForm(Object.assign({}, form, { owner: e.target.value })) }
            })),
          h('div', { className: 'f full' },
            h('label', null, '物料清单'),
            h('input', {
              value: form.mat, maxLength: 160, placeholder: '例：主视觉、朋友圈九宫格、易拉宝',
              onChange: function (e) { setForm(Object.assign({}, form, { mat: e.target.value })) }
            })),
          h('div', { className: 'f full' },
            h('label', null, '备注'),
            h('textarea', {
              value: form.note, maxLength: 300, placeholder: '拍摄地点、会议议题、对接人…',
              onChange: function (e) { setForm(Object.assign({}, form, { note: e.target.value })) }
            }))),
        h('div', { className: 'form-actions' },
          editing
            ? h('div', { style: { display: 'flex', gap: 8 } },
                h('button', { className: 'btn pri', onClick: saveEdit }, '保存修改'),
                h('button', { className: 'btn ghost', onClick: cancelEdit }, '取消编辑'))
            : h('div', { style: { display: 'flex', gap: 8 } },
                h('button', { className: 'btn pri', onClick: addItem }, '加入排期'),
                h('button', {
                  className: 'btn ghost',
                  onClick: function () {
                    setForm({ name: '', type: form.type, date: form.date, status: '待策划', mat: '', note: '', owner: '' })
                  }
                }, '清空'))))

      // 同步状态文案：直观告诉用户落后几个提交、当前什么版本
      let upText = ''
      let upDotCls = 'sync-dot'
      if (!sync) {
        upText = '未检查上游'
      } else if (!sync.ok) {
        upText = sync.error || '上游不可用'
        upDotCls = 'sync-dot bad'
      } else if (sync.dirty && sync.dirty.length) {
        upText = '本机有 ' + sync.dirty.length + ' 处未提交改动'
        upDotCls = 'sync-dot warn'
      } else if (sync.behind > 0) {
        upText = '上游有 ' + sync.behind + ' 个新提交（v' + (sync.version || '?') + ' → 最新）'
        upDotCls = 'sync-dot warn'
      } else {
        upText = '已是最新（v' + (sync.version || '?') + ' · ' + (sync.local || '') + '）'
        upDotCls = 'sync-dot ok'
      }

      const foot = h('div', { className: 'foot', style: { display: 'flex', gap: 10, marginTop: 12, flexWrap: 'wrap', alignItems: 'center' } },
        h('button', { className: 'btn ghost', onClick: function () { setTab('pushcfg') } }, '推送设置'),
        h('button', { className: 'btn ghost', onClick: exportJson }, '导出 JSON 备份'),
        h('button', { className: 'btn ghost', onClick: pickImport, title: '从另一台机器导出的排期 JSON 导入，按 id 去重合并' }, '导入排期'),
        h('input', {
          ref: importRef,
          type: 'file',
          accept: '.json,application/json',
          style: { display: 'none' },
          onChange: function (e) { importFile(e.target.files && e.target.files[0]) }
        }),
        h('button', { className: 'btn ghost', onClick: clearAll }, '清空全部数据'),
        h('button', {
          className: 'btn pri',
          disabled: syncing,
          onClick: doSync,
          title: '从 GitHub 拉取最新代码并重建产物；不会覆盖本机排期数据'
        }, syncing ? '同步中…' : '同步上游'),
        h('span', { className: 'sync-line', title: sync && sync.error ? sync.error : '' },
          h('i', { className: upDotCls }),
          h('span', null, upText)))

      /* ---------- 推送设置页 ---------- */
      const pushCard = (function () {
        const cfg = pushCfg || {}
        const d = pushDraft || { token: '', channels: ['wechat'], enabled: false, scheduleOn: true, times: ['11:30', '16:30'] }
        const configured = cfg.configured === true
        const enabled = cfg.enabled !== false
        const last = cfg.last

        const toggleChip = function (label, on, onClick, disabled) {
          return h('button', {
            className: on ? 'chip on' : 'chip',
            disabled: !!disabled,
            onClick: onClick
          }, label)
        }
        const channelToggle = function (ch) {
          const on = d.channels.indexOf(ch) > -1
          const info = PUSH_CHANNELS.filter(function (c) { return c.id === ch })[0] || { label: ch, paid: false }
          return toggleChip(info.label + (info.paid ? '（收费）' : ''), on, function () {
            if (!on && info.paid) {
              const price = ch === 'sms' ? '约 0.1 元/条' : '约 0.3 元/条'
              const ok = window.confirm('「' + info.label + '」是 PushPlus 收费渠道（' + price + '），\\n每次推送都会从你的 PushPlus 积分里扣费，确定启用？')
              if (!ok) return
            }
            const next = on ? d.channels.filter(function (c) { return c !== ch })
              : d.channels.concat([ch])
            if (!next.length) { showToast('至少保留一个渠道'); return }
            setPushDraft(Object.assign({}, d, { channels: next }))
          }, false)
        }
        const timeEdit = function (idx, val) {
          const next = d.times.slice()
          next[idx] = val
          setPushDraft(Object.assign({}, d, { times: next }))
        }
        const timeRemove = function (idx) {
          setPushDraft(Object.assign({}, d, { times: d.times.filter(function (_, i) { return i !== idx }) }))
        }
        const timeAdd = function () {
          setPushDraft(Object.assign({}, d, { times: d.times.concat(['12:00']) }))
        }

        const lastText = !last
          ? '还没有自动推送记录'
          : (last.ok ? '成功' : '失败') + ' · ' + String(last.at || '').replace('T', ' ').slice(0, 16) +
            (last.results && last.results.length
              ? ' · ' + last.results.map(function (r) { return r.channel + (r.ok ? '✓' : '✗') }).join(' ')
              : '')

        return h('div', { className: 'card' },
          h(CardHead, {
            icon: h(Icon, { name: 'clock' }),
            title: '推送设置',
            sub: configured ? (enabled ? '已开启' : '已关闭') : '未配置',
            action: h('button', {
              className: enabled ? 'btn mini' : 'btn mini pri',
              disabled: pushSaving || (!configured && !enabled),
              onClick: togglePushEnabled
            }, pushSaving ? '保存中…' : (enabled ? '关闭推送' : '开启推送'))
          }),
          h('div', { style: { padding: '4px 0' } },
            // 状态概览
            h('div', { style: { display: 'flex', flexWrap: 'wrap', gap: 10, marginBottom: 12, fontSize: 12.5 } },
              h('span', null, h('i', { className: 'sync-dot ' + (configured && enabled ? 'ok' : configured ? 'warn' : 'bad') }), ' ', configured ? (enabled ? '推送已开启' : '推送已关闭') : '未配置 token'),
              h('span', null, '渠道：' + ((cfg.channels || []).map(function (c) { return PUSH_CHANNEL_LABEL[c] || c }).join('、') || '未设置')),
              h('span', null, '定时：' + ((cfg.scheduleOn !== false) ? ((cfg.times || []).join(' / ')) : '已关闭')),
              h('span', null, '上次：' + lastText)),

            // token 输入
            h('div', { className: 'f', style: { marginBottom: 10 } },
              h('label', { style: { display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' } },
                h('span', null, 'PushPlus Token' + (configured ? '（已配置 · 尾号 ' + cfg.tokenTail + '）' : '（未配置）')),
                h('a', { href: 'https://www.pushplus.plus/uc-profile.html', target: '_blank', rel: 'noreferrer', style: { fontSize: 12 } }, '获取 Token（打开 PushPlus 个人中心）'),
                h('a', { href: 'https://www.pushplus.plus/uc-channel.html', target: '_blank', rel: 'noreferrer', style: { fontSize: 12 } }, '渠道配置（开通短信/邮箱等）')),
              h('input', {
                type: 'text', value: d.token, maxLength: 64,
                placeholder: configured ? '留空保持不变，填入新 token 覆盖' : '粘贴 PushPlus 的 32 位 token',
                onChange: function (e) { setPushDraft(Object.assign({}, d, { token: e.target.value })) }
              }),
              h('div', { style: { fontSize: 12, color: 'var(--gzt-caption)', marginTop: 6, lineHeight: 1.7 } },
                '怎么配：① 打开 ',
                h('a', { href: 'https://www.pushplus.plus/', target: '_blank', rel: 'noreferrer' }, 'pushplus.plus'),
                ' 注册并登录（微信扫码）→ ② 点「个人中心」→ 页面里的「用户token」复制那串 32 位字符 → ③ 粘到上面保存。',
                h('br'),
                '渠道（短信/语音等）要先在 PushPlus 的「个人中心 → 渠道配置」里开通；收费渠道每次推送会扣 PushPlus 积分（短信约 0.1 元/条，语音约 0.3 元/条）。')),

            // 渠道
            h('div', { className: 'f', style: { marginBottom: 10 } },
              h('label', null, '推送渠道'),
              h('div', { className: 'chips', style: { marginTop: 6, flexWrap: 'wrap' } },
                PUSH_CHANNELS.map(function (c) { return channelToggle(c.id) }))),

            // 定时
            h('div', { className: 'f', style: { marginBottom: 10 } },
              h('label', null, '定时推送（每天到点自动汇总未交付事项）'),
              h('div', { className: 'chips', style: { marginTop: 6 } },
                toggleChip(d.scheduleOn ? '定时开' : '定时关', d.scheduleOn, function () {
                  setPushDraft(Object.assign({}, d, { scheduleOn: !d.scheduleOn }))
                }))),
            d.scheduleOn ? h('div', { style: { display: 'flex', flexWrap: 'wrap', gap: 6, alignItems: 'center' } },
              d.times.map(function (t, i) {
                return h('span', { key: i, style: { display: 'inline-flex', alignItems: 'center', gap: 4 } },
                  h('input', {
                    type: 'time', value: t, style: { width: 96 },
                    onChange: function (e) { timeEdit(i, e.target.value) }
                  }),
                  h('button', { className: 'btn mini', onClick: function () { timeRemove(i) } }, '×'))
              }),
              h('button', { className: 'btn mini', onClick: timeAdd }, '+ 加时间')) : null,

            // 保存按钮 + 立即推送
            h('div', { style: { display: 'flex', gap: 8, marginTop: 14, alignItems: 'center', flexWrap: 'wrap' } },
              h('button', { className: 'btn pri', disabled: pushSaving, onClick: savePushSettings }, pushSaving ? '保存中…' : '保存推送设置'),
              h('button', {
                className: 'btn',
                disabled: !configured || !enabled,
                title: enabled ? '立刻推送一次未来 3 天的未交付事项' : '推送已关闭，先开启再推送',
                onClick: function () { pushToday(true) }
              }, '立即推送'),
              h('button', { className: 'btn ghost', onClick: function () { setTab('overview') } }, '返回总览'),
              h('span', { style: { fontSize: 12, color: 'var(--gzt-caption)' } },
                '配置存在本机 ' + (cfg.dataDir || 'data 目录') + '，不会进仓库')),
            ))
      })()

      const body = tab === 'overview'
        ? h('div', null, todayCard, autoCard, calCard, sumCard, festCard, listCard, foot)
        : tab === 'pushcfg'
          ? h('div', null, pushCard)
          : h('div', null, formCard, listCard)

      return h('div', { className: 'gzt-root' },
        topbar,
        h('div', { className: 'wrap' }, body),
        toast ? h('div', { className: 'toast on' }, toast) : null)
    }

    /* ======================= 注册 ======================= */
    function WorkbenchIcon() {
      return h('svg', { viewBox: '0 0 16 16', width: 16, height: 16, fill: 'none', 'aria-hidden': true, style: { display: 'block' } },
        h('rect', { x: 1.75, y: 2.75, width: 12.5, height: 10.5, rx: 2.5, stroke: 'currentColor', strokeWidth: 1.4 }),
        h('rect', { x: 4.25, y: 5.25, width: 5, height: 1.5, rx: 0.75, fill: 'currentColor' }),
        h('rect', { x: 4.25, y: 7.75, width: 7.5, height: 1.5, rx: 0.75, fill: 'currentColor', opacity: 0.7 }),
        h('rect', { x: 4.25, y: 10.25, width: 3.5, height: 1.5, rx: 0.75, fill: 'currentColor', opacity: 0.45 }))
    }

    const zh = { 'panel.title': '工作台' }
    const en = { 'panel.title': 'Workbench' }

    /**
     * 判断当前宿主是深色还是浅色。
     * 以面板容器的文字颜色为准：深色主题下正文颜色是浅的。
     */
    function hostIsDark() {
      try {
        const panel = document.querySelector('.gzt-root')
        const probe = (panel && panel.parentElement) || document.body || document.documentElement
        const cs = getComputedStyle(probe)
        const read = function (value) {
          const m = String(value || '').match(/rgba?\((\d+),\s*(\d+),\s*(\d+)/)
          if (!m) return undefined
          return (0.2126 * Number(m[1]) + 0.7152 * Number(m[2]) + 0.0722 * Number(m[3])) / 255
        }
        const textLum = read(cs.color)
        if (textLum !== undefined) return textLum > 0.6
        const bgLum = read(cs.backgroundColor)
        if (bgLum !== undefined) return bgLum < 0.5
      } catch (_e) { /* 判断不了就当浅色 */ }
      return false
    }

    return {
      inject: ['slots', 'locale'],
      apply(ctx) {
        // 跟随宿主主题：把判定结果写到 <html data-gzt-theme>，CSS 里的变量随之切换。
        ctx.effect(() => {
          const sync = function () {
            const dark = hostIsDark()
            document.documentElement.dataset.gztTheme = dark ? 'dark' : 'light'
          }
          sync()
          const observer = new MutationObserver(sync)
          try {
            observer.observe(document.documentElement, { attributes: true, attributeFilter: ['class', 'style', 'data-theme', 'data-dsw-theme', 'data-color-scheme'] })
            observer.observe(document.body, { attributes: true, attributeFilter: ['class', 'style'] })
          } catch (_e) { /* 观察不了也没关系，下面定时兜底 */ }
          const timer = setInterval(sync, 2000)
          return () => {
            observer.disconnect()
            clearInterval(timer)
            delete document.documentElement.dataset.gztTheme
          }
        }, 'dsh-gongzuotai: follow host theme')

        ctx.effect(() => {
          const tag = document.createElement('style')
          tag.dataset.plugin = 'dsh-gongzuotai'
          tag.textContent = GZT_CSS
          document.head.appendChild(tag)
          return () => tag.remove()
        }, 'dsh-gongzuotai: styles')

        ctx.effect(() => ctx.locale.register(NS, { zh, en }), 'dsh-gongzuotai: dictionaries')
        const t = ctx.locale.bind(NS)
        const slots = ctx.get('slots')
        if (!slots) return

        ctx.slots.inject('sidebar.panellist', () =>
          ctx.slots.register({ name: 'sidebar.panellist', id: PANEL_ID, order: 40, label: () => t('panel.title'), locale: NS }, WorkbenchIcon))

        ctx.slots.inject('main', function* () {
          yield ctx.slots.register({ name: 'main', key: PANEL_ID, locale: NS, inject: () => ({ t, ctx }) }, Workbench)
        })
      },
    }
  },
})