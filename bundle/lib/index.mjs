/**
 * 工作台宿主侧。
 *
 * 只做一件事：给面板提供本机数据文件读写。
 *   GET  /dsh-gongzuotai/data  → { items: [...] }
 *   POST /dsh-gongzuotai/data  → 写入 { items: [...] }
 *
 * 用 `handler` 而不是 `resource`：resource 形式按设计只接受 GET/HEAD，
 * 写操作会被 405 挡掉且不读 body。
 *
 * 数据只存本机 `H:\DSH\space\工作台\data.json`，不跨设备同步。
 * 读不到文件时返回空数组，由面板退回浏览器 localStorage。
 */
import { existsSync, mkdirSync, readFileSync, renameSync, writeFileSync } from 'node:fs'

/** Profile row identity. */
export const name = 'dsh-gongzuotai'

const ROOT = 'H:/DSH/space/工作台'
const DATA_FILE = `${ROOT}/data.json`
const NOTIFY_FILE = `${ROOT}/notify.json`

/** 推送配置：{ token, enable }；没有文件就当未配置。
 *  总开关历史上两种写法都出现过（enable / enabled），读的时候一并认，
 *  否则写 enable:false 会被当成没关。 */
function readNotify() {
  try {
    if (!existsSync(NOTIFY_FILE)) return {}
    return JSON.parse(readFileSync(NOTIFY_FILE, 'utf8')) || {}
  } catch (_error) {
    return {}
  }
}

const STATE_FILE = `${ROOT}/notify-state.json`

function pad2(n) { return n < 10 ? '0' + n : '' + n }
function todayStr() {
  const d = new Date()
  return d.getFullYear() + '-' + pad2(d.getMonth() + 1) + '-' + pad2(d.getDate())
}
function readState() {
  try {
    if (!existsSync(STATE_FILE)) return {}
    return JSON.parse(readFileSync(STATE_FILE, 'utf8')) || {}
  } catch (_error) {
    return {}
  }
}
function writeState(next) {
  try {
    writeFileSync(STATE_FILE, JSON.stringify(next, null, 2), 'utf8')
  } catch (_error) { /* 状态写不进去不影响推送 */ }
}

/** 当天未完成：今日与逾期，都排除已交付。 */
function dueList() {
  const today = todayStr()
  const items = readItems()
  const undone = items.filter((i) => i && i.status !== '已交付' && String(i.date || '') <= today)
  return {
    todayList: undone.filter((i) => i.date === today),
    over: undone.filter((i) => String(i.date || '') < today).sort((a, b) => (a.date < b.date ? -1 : 1)),
  }
}

/** 定时推送：到点（默认 11:30 / 16:30）汇总当天未完成事项，每天每个时段只推一次。 */
export async function autoPushTick() {
  const cfg = readNotify()
  if (!cfg.token || cfg.enable === false || cfg.enabled === false) return { skipped: 'no-config' }
  const sched = cfg.schedule || {}
  if (sched.enabled === false) return { skipped: 'schedule-off' }
  const times = Array.isArray(sched.times) && sched.times.length ? sched.times : ['11:30', '16:30']
  const now = new Date()
  const hhmm = pad2(now.getHours()) + ':' + pad2(now.getMinutes())
  if (times.indexOf(hhmm) === -1) return { skipped: 'not-due' }
  const slot = todayStr() + ' ' + hhmm
  const st = readState()
  if (st.lastSlot === slot) return { skipped: 'already' }

  const { todayList, over } = dueList()
  const lines = []
  if (todayList.length) {
    lines.push('今日未交付 ' + todayList.length + ' 项')
    todayList.forEach((i) => lines.push('· ' + i.date + ' ' + i.name + '（' + (i.type || '其他') + '）'))
  }
  if (over.length) {
    if (lines.length) lines.push('')
    lines.push('逾期未交付 ' + over.length + ' 项')
    over.forEach((i) => lines.push('· ' + i.date + ' ' + i.name))
  }
  if (!lines.length) {
    writeState({ lastSlot: slot, at: new Date().toISOString(), sent: 0 })
    return { skipped: 'nothing', slot }
  }

  const result = await pushNotify({ title: '工作台提醒 ' + hhmm, content: lines.join('\n') })
  writeState({ lastSlot: slot, at: new Date().toISOString(), ok: result.ok, results: result.results })
  return result
}

/** 走 PushPlus 发提醒：按配置的渠道逐个发（微信服务号 / 邮箱等）。 */
async function pushNotify(payload) {
  const cfg = readNotify()
  const token = (cfg && cfg.token) || ''
  if (!token) {
    return { ok: false, code: 'NO_TOKEN', error: '本机还没有 notify.json 或未填 token' }
  }
  const channels = Array.isArray(cfg.channels) && cfg.channels.length ? cfg.channels : ['wechat']
  const title = String(payload.title || '工作台提醒')
  const content = String(payload.content || '')
  const results = []
  for (const channel of channels) {
    const body = new URLSearchParams({ token, title, content, channel, template: 'txt' })
    try {
      const res = await fetch('https://www.pushplus.plus/send', {
        method: 'POST',
        headers: { 'content-type': 'application/x-www-form-urlencoded' },
        body,
      })
      const json = await res.json().catch(() => null)
      results.push({
        channel,
        ok: !!(json && json.code === 200),
        code: json && json.code,
        msg: (json && json.msg) || '',
      })
    } catch (error) {
      results.push({ channel, ok: false, code: 'NETWORK', msg: String((error && error.message) || error) })
    }
  }
  const ok = results.some((r) => r.ok)
  const failed = results.filter((r) => !r.ok)
  return {
    ok,
    results,
    error: failed.length ? failed.map((r) => r.channel + ': ' + r.msg).join('；') : '',
  }
}

function readItems() {
  try {
    if (!existsSync(DATA_FILE)) return []
    const body = JSON.parse(readFileSync(DATA_FILE, 'utf8'))
    return Array.isArray(body && body.items) ? body.items : []
  } catch (_error) {
    return []
  }
}

function writeItems(items) {
  mkdirSync(ROOT, { recursive: true })
  const tmp = `${DATA_FILE}.tmp`
  writeFileSync(tmp, JSON.stringify({ items, updatedAt: new Date().toISOString() }, null, 2), 'utf8')
  renameSync(tmp, DATA_FILE)
}

function send(res, status, payload) {
  const body = Buffer.from(JSON.stringify(payload), 'utf8')
  res.writeHead(status, {
    'content-type': 'application/json; charset=utf-8',
    'content-length': String(body.length),
    'cache-control': 'no-store',
  })
  res.end(body)
}

function readBody(req, limit = 4 * 1024 * 1024) {
  return new Promise((resolve, reject) => {
    let size = 0
    const chunks = []
    req.on('data', (chunk) => {
      size += chunk.length
      if (size > limit) {
        reject(new Error('payload too large'))
        req.destroy()
        return
      }
      chunks.push(chunk)
    })
    req.on('end', () => resolve(Buffer.concat(chunks).toString('utf8')))
    req.on('error', reject)
  })
}

/**
 * Node-face apply.
 *
 * @param ctx - the host context the loader hands this profile row.
 */
/** 只读能力探针：确认工作台宿主上下文能拿到哪些 DSH 会话/工作区能力。 */
function probeContext(ctx) {
  const out = {}
  for (const key of ['workspaceRegistry', 'typertGateway', 'connection', 'apiProxy', 'sessions']) {
    try {
      const value = ctx.get && ctx.get(key)
      out[key] = value
        ? 'ok'
        : 'null'
    } catch (error) {
      out[key] = 'throw: ' + String((error && error.message) || error)
    }
  }
  // 若 workspaceRegistry 可用，顺手列一次工作区（只读，只回数量与前 20 个标题）
  if (out.workspaceRegistry === 'ok') {
    try {
      const registry = ctx.get('workspaceRegistry')
      const list = typeof registry.list === 'function' ? registry.list() : []
      out.workspaces = {
        count: Array.isArray(list) ? list.length : 'not-array',
        sample: Array.isArray(list) ? list.slice(0, 20).map((w) => ({
          title: w.title || '', path: w.path || '', id: w.id || w.workspaceId || ''
        })) : [],
      }
    } catch (error) {
      out.workspaces = { error: String((error && error.message) || error) }
    }
  }
  return out
}

/* ---------- 技能联动：按类型在工作区新开会话并发技能消息 ---------- */
const LAUNCH_FILE = `${ROOT}/launch-map.json`
// 内置默认；本机 launch-map.json 可覆盖（不入库）
const DEFAULT_LAUNCH = {
  加盟海报: { workspaceId: '1d8a5e75-ab6d-494f-8366-96ca06ce79e7', workspace: '住德加盟海报', skill: 'jiameng-haibao' },
  招聘海报: { workspaceId: 'f6990e85-4e25-4a71-8b96-102ec30f38c0', workspace: '经纪人招聘', skill: 'zhaopin-haibao' },
  节日节气: { workspaceId: '351612b2-d08d-4426-8838-2cffc7220a38', workspace: '节日节气', skill: 'jieri-jieqi' },
  活动: { workspaceId: '10dab9b0-ccd3-4284-ae8d-7e6d2025c82b', workspace: '活动海报', skill: 'huodong-haibao' },
}
function launchMap() {
  try {
    if (existsSync(LAUNCH_FILE)) return Object.assign({}, DEFAULT_LAUNCH, JSON.parse(readFileSync(LAUNCH_FILE, 'utf8')) || {})
  } catch (_error) {}
  return DEFAULT_LAUNCH
}

/** 新开会话 + 发一条"只做准备、不出图"的技能消息。 */
async function launchSkill(ctx, payload) {
  const type = String((payload && payload.type) || '')
  const map = launchMap()[type]
  if (!map || !map.workspaceId || !map.skill) {
    return { ok: false, error: '类型「' + type + '」还没配置联动工作区，可在 launch-map.json 里加' }
  }
  let gateway
  try { gateway = ctx.get && ctx.get('typertGateway') } catch (_error) { gateway = null }
  if (!gateway || typeof gateway.invoke !== 'function') {
    return { ok: false, error: '宿主网关 typertGateway 不可用' }
  }
  let peer
  try { const c = ctx.get && ctx.get('connection'); peer = c && c.browserPeer } catch (_error) { peer = null }
  const base = { namespace: 'session' }
  if (peer && typeof peer === 'object') base.peer = peer
  let created
  try {
    created = await gateway.invoke({ ...base, method: 'create', args: { request: { workspaceId: map.workspaceId } } })
  } catch (error) {
    return { ok: false, error: '新建会话失败：' + String((error && error.message) || error) }
  }
  const sessionId = created && (created.sessionId || (created.value && created.value.sessionId))
  if (!sessionId) return { ok: false, error: '新建会话没返回会话 ID', raw: created }

  const name = String((payload && payload.name) || type)
  const date = String((payload && payload.date) || '')
  const text = '/' + map.skill + ' 本次任务：' + name + (date ? '（计划日期 ' + date + '）' : '') +
    '。请先读取本技能并整理文案与出图参数，只做 dry-run 校验；不要调用付费出图接口，等我确认后再正式出图。'
  const content = [{ type: 'text', text }]
  const requestId = 'gzt-' + Date.now() + '-' + Math.random().toString(36).slice(2, 8)
  try {
    await gateway.invoke({ ...base, method: 'prompt', args: { request: { sessionId, content, mode: 'queue', requestId } } })
  } catch (error) {
    return { ok: false, error: '会话已建但发送技能消息失败：' + String((error && error.message) || error), sessionId }
  }
  return { ok: true, sessionId, workspace: map.workspace, skill: map.skill, message: text }
}

export function apply(ctx) {
  // 只读能力探针结果落盘，供面板/外部读取
  try { writeFileSync(`${ROOT}/capability-probe.json`, JSON.stringify(probeContext(ctx), null, 2), 'utf8') } catch (_error) {}

  // 定时推送：每 30 秒对一次表，到 11:30 / 16:30 推当天未完成事项
  ctx.effect(() => {
    const tick = () => { autoPushTick().catch(() => {}) }
    tick()
    const timer = setInterval(tick, 30000)
    return () => clearInterval(timer)
  }, 'dsh-gongzuotai: 定时推送')

  ctx.inject(['webServer'], (scope) => {
    scope.effect(
      () =>
        scope.webServer.register({
          kind: 'prefix',
          path: '/dsh-gongzuotai',
          handler: async (req, res) => {
            let pathname = ''
            try {
              pathname = new URL(req.url ?? '/', 'http://x').pathname
            } catch (_error) {
              send(res, 400, { error: 'bad url' })
              return
            }
            if (pathname !== '/dsh-gongzuotai/data' && pathname !== '/dsh-gongzuotai/push' && pathname !== '/dsh-gongzuotai/probe' && pathname !== '/dsh-gongzuotai/launch') {
              send(res, 404, { error: 'not found' })
              return
            }

            if (pathname === '/dsh-gongzuotai/launch') {
              if (req.method !== 'POST') { res.writeHead(405, { allow: 'POST' }); res.end(); return }
              try {
                const raw = await readBody(req)
                const body = raw === '' ? {} : JSON.parse(raw)
                const result = await launchSkill(ctx, body)
                send(res, 200, result)
              } catch (error) {
                send(res, 400, { error: String(error && error.message ? error.message : error) })
              }
              return
            }

            if (pathname === '/dsh-gongzuotai/probe') {
              send(res, 200, probeContext(ctx))
              return
            }

            if (pathname === '/dsh-gongzuotai/push') {
              if (req.method !== 'POST') {
                res.writeHead(405, { allow: 'POST' })
                res.end()
                return
              }
              try {
                const raw = await readBody(req)
                const body = raw === '' ? {} : JSON.parse(raw)
                const result = await pushNotify(body)
                send(res, 200, result)
              } catch (error) {
                send(res, 400, {
                  error: String(error && error.message ? error.message : error),
                })
              }
              return
            }

            if (req.method === 'GET' || req.method === 'HEAD') {
              send(res, 200, { items: readItems() })
              return
            }
            if (req.method !== 'POST') {
              res.writeHead(405, { allow: 'GET, HEAD, POST' })
              res.end()
              return
            }

            try {
              const raw = await readBody(req)
              const body = raw === '' ? {} : JSON.parse(raw)
              const items = Array.isArray(body && body.items) ? body.items : []
              writeItems(items)
              send(res, 200, { ok: true, count: items.length })
            } catch (error) {
              send(res, 400, {
                error: String(error && error.message ? error.message : error),
              })
            }
          },
        }),
      'dsh-gongzuotai: data route',
    )
  })
}