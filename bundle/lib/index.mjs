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
import { copyFileSync, existsSync, mkdirSync, readFileSync, renameSync, writeFileSync } from 'node:fs'
import { execFileSync } from 'node:child_process'
import { homedir } from 'node:os'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

/** Profile row identity. */
export const name = 'dsh-gongzuotai'

/*
 * 路径全部可移植，不再写死某台机器的目录。
 *
 *   数据目录 DATA_DIR（data.json / notify.json / launch-state 等）：
 *     1) 环境变量 DSH_GONGZUOTAI_HOME 显式指定
 *     2) 作者本机老目录 H:/DSH/space/工作台（存在老数据时继续沿用，一条不丢）
 *     3) 否则 ~/.dsh/gongzuotai（别的电脑上装的插件走这里）
 *   插件目录 PLUGIN_DIR：本文件真实位置所在的 bundle 目录（symlink 会解析到真实目录）
 *   git 仓库根 GIT_ROOT：插件目录或它的上一级存在 .git 时才有；市场/npm 装的通常没有
 */
const LEGACY_ROOT = 'H:/DSH/space/工作台'
function copyLegacyData(next) {
  for (const f of ['data.json', 'notify.json', 'notify-state.json', 'launch-map.json', 'capability-probe.json']) {
    const s = `${LEGACY_ROOT}/${f}`, d = `${next}/${f}`
    if (existsSync(s) && !existsSync(d)) { try { copyFileSync(s, d) } catch {} }
  }
}
function pickDataDir() {
  const env = process.env.DSH_GONGZUOTAI_HOME
  if (env && String(env).trim()) return String(env).trim().replace(/\\/g, '/')
  const next = join(homedir(), '.dsh', 'gongzuotai').replace(/\\/g, '/')
  if (!existsSync(`${next}/data.json`) && (existsSync(`${LEGACY_ROOT}/data.json`) || existsSync(`${LEGACY_ROOT}/notify.json`))) {
    mkdirSync(next, { recursive: true })
    copyLegacyData(next)
  }
  return next
}
const DATA_DIR = pickDataDir()
const PLUGIN_DIR = dirname(dirname(fileURLToPath(import.meta.url))).replace(/\\/g, '/')
function findGitRoot() {
  if (existsSync(join(PLUGIN_DIR, '.git'))) return PLUGIN_DIR
  const parent = dirname(PLUGIN_DIR)
  if (existsSync(join(parent, '.git'))) return parent
  if (existsSync(LEGACY_ROOT + '/.git')) return LEGACY_ROOT
  return null
}
const GIT_ROOT = findGitRoot()
const DATA_FILE = `${DATA_DIR}/data.json`
const NOTIFY_FILE = `${DATA_DIR}/notify.json`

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

const STATE_FILE = `${DATA_DIR}/notify-state.json`

/** 写推送配置：token / channels / enable / schedule 一并落盘。 */
function writeNotify(next) {
  mkdirSync(DATA_DIR, { recursive: true })
  const tmp = `${NOTIFY_FILE}.tmp`
  writeFileSync(tmp, JSON.stringify(next, null, 2), 'utf8')
  renameSync(tmp, NOTIFY_FILE)
}

/**
 * 推送配置状态：给面板展示用。
 *   configured  是否已填 token
 *   enabled     总开关（enable / enabled 两种历史写法都认）
 *   scheduleOn  定时开关
 *   times       定时时刻
 *   channels    渠道列表
 *   last        上次推送记录（时间/成败/各渠道结果）
 *   tokenTail   token 末 4 位（只回显尾巴，不把整串 token 发到前端）
 */
const CHANNEL_META = {
  wechat: { paid: false, label: '微信服务号' },
  mail: { paid: false, label: '邮箱' },
  app: { paid: false, label: 'App' },
  extension: { paid: false, label: '插件' },
  webhook: { paid: false, label: 'Webhook' },
  clawbot: { paid: false, label: '微信ClawBot' },
  cmcc: { paid: false, label: '新消息ClawBot' },
  qq: { paid: false, label: 'QQ机器人' },
  cp: { paid: false, label: '企业微信应用' },
  sms: { paid: true, label: '短信' },
  voice: { paid: true, label: '语音' },
}

export function pushConfigStatus() {
  const cfg = readNotify()
  const sched = (cfg && cfg.schedule) || {}
  const st = readState()
  const token = String((cfg && cfg.token) || '')
  const times = Array.isArray(sched.times) && sched.times.length ? sched.times : ['11:30', '16:30']
  const channels = Array.isArray(cfg.channels) && cfg.channels.length ? cfg.channels : ['wechat']
  const enabled = !(cfg.enable === false || cfg.enabled === false)
  return {
    ok: true,
    configured: !!token,
    tokenTail: token ? token.slice(-4) : '',
    enabled,
    scheduleOn: sched.enabled !== false,
    times,
    channels,
    channelMeta: CHANNEL_META,
    last: st && st.at ? {
      at: st.at, slot: st.lastSlot || '', ok: st.ok === true,
      sent: st.sent, results: st.results || [],
    } : null,
    dataDir: DATA_DIR,
  }
}

export function savePushConfig(payload) {
  const body = payload && typeof payload === 'object' ? payload : {}
  const cur = readNotify()
  const next = Object.assign({}, cur)

  // token：只有显式给了新的才改；空串表示清掉
  if (typeof body.token === 'string') {
    const t = body.token.trim()
    if (t) next.token = t
    else delete next.token
  }
  // 渠道：数组，保底至少一个或空
  if (Array.isArray(body.channels)) {
    // PushPlus 官方渠道枚举（见官方消息接口文档）：
    //   wechat/app/extension/webhook/clawbot/cmcc/qq/cp/mail 免费；sms/voice 收费
    const allowed = ['wechat', 'app', 'extension', 'webhook', 'clawbot', 'cmcc', 'qq', 'cp', 'mail', 'sms', 'voice']
    next.channels = body.channels.filter((c) => allowed.indexOf(c) > -1)
  }
  // 总开关
  if (typeof body.enabled === 'boolean') {
    next.enable = body.enabled
    delete next.enabled // 旧写法清掉，避免两个字段打架
  }
  // 定时配置
  if (body.schedule && typeof body.schedule === 'object') {
    const sched = Object.assign({}, cur.schedule || {})
    if (typeof body.schedule.enabled === 'boolean') sched.enabled = body.schedule.enabled
    if (Array.isArray(body.schedule.times)) {
      const times = body.schedule.times
        .map((t) => String(t).trim())
        .map((t) => {
          const m = /^(\d{1,2}):(\d{1,2})$/.exec(t)
          if (!m) return null
          const h = Number(m[1]), mi = Number(m[2])
          if (h > 23 || mi > 59) return null
          return pad2(h) + ':' + pad2(mi)
        })
        .filter(Boolean)
      if (times.length) sched.times = times
    }
    next.schedule = sched
  }

  writeNotify(next)
  return Object.assign({ saved: true }, pushConfigStatus())
}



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
    mkdirSync(DATA_DIR, { recursive: true })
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
  // 总开关在这里统一判：定时推送和手动「推送今日待办」都走这个函数，
  // 关闭后两条路都不再发送（手动按钮也一样）。
  if (cfg.enable === false || cfg.enabled === false) {
    return { ok: false, code: 'DISABLED', error: '推送已关闭，请在「推送设置」里开启' }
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
  mkdirSync(DATA_DIR, { recursive: true })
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
const LAUNCH_FILE = `${DATA_DIR}/launch-map.json`
// 内置默认：只记「工作区名称 + 技能」，不再写死 UUID——
// UUID 是每台机器各自生成的，换电脑就变，写死的 ID 必然找不到。
const DEFAULT_LAUNCH = {
  加盟海报: { workspace: '住德加盟海报', skill: 'jiameng-haibao' },
  招聘海报: { workspace: '经纪人招聘', skill: 'zhaopin-haibao' },
  节日节气: { workspace: '节日节气', skill: 'jieri-jieqi' },
  活动: { workspace: '活动海报', skill: 'huodong-haibao' },
  活动海报: { workspace: '活动海报', skill: 'huodong-haibao' },
  爱屿获客海报: { workspace: '爱屿获客海报', skill: 'aiyu-huoke-haibao' },
}
function launchMap() {
  let out = {}
  for (const k of Object.keys(DEFAULT_LAUNCH)) out[k] = Object.assign({}, DEFAULT_LAUNCH[k])
  try {
    if (existsSync(LAUNCH_FILE)) {
      const local = JSON.parse(readFileSync(LAUNCH_FILE, 'utf8')) || {}
      for (const k of Object.keys(local)) {
        const v = local[k]
        // 本机 launch-map.json 里显式写 null 表示「停用这个类型」，覆盖掉默认
        if (v === null) { out[k] = null; continue }
        out[k] = Object.assign({}, out[k] || {}, v)
      }
    }
  } catch (_error) {}
  return out
}

/** 按工作区名称（或路径）在当前机器的注册表里找 ID；找不到返回 null。 */
function resolveWorkspaceId(ctx, map) {
  let registry
  try { registry = ctx.get && ctx.get('workspaceRegistry') } catch (_error) { registry = null }
  if (!registry || typeof registry.list !== 'function') return { ok: false, code: 'NO_REGISTRY' }
  let list = []
  try { list = registry.list() || [] } catch (_error) { list = [] }
  if (!Array.isArray(list)) list = []
  const wantName = String((map && map.workspace) || '').trim()
  const wantPath = String((map && map.path) || '').trim().replace(/\\/g, '/').toLowerCase()
  for (const w of list) {
    const title = String(w.title || w.name || '').trim()
    const wpath = String(w.path || '').replace(/\\/g, '/').toLowerCase()
    if (wantPath && wpath === wantPath) {
      return { ok: true, id: w.id || w.workspaceId || '', title }
    }
    if (wantName && title === wantName) {
      return { ok: true, id: w.id || w.workspaceId || '', title }
    }
  }
  return { ok: false, code: 'NOT_FOUND', titles: list.map((w) => String(w.title || w.name || '')).filter(Boolean) }
}

/** 新开会话 + 发一条"只做准备、不出图"的技能消息。 */
async function launchSkill(ctx, payload, requestPeer) {
  const type = String((payload && payload.type) || '')
  const map = launchMap()[type]
  if (!map || !map.skill || (!map.workspace && !map.path && !map.workspaceId)) {
    return { ok: false, error: '类型「' + type + '」还没配置联动工作区，可在 launch-map.json 里加' }
  }
  // 按名称在当前机器的注册表里找 ID（换电脑后 UUID 不同，不能写死）
  let workspaceId = map.workspaceId || ''
  if (map.workspace || map.path) {
    const hit = resolveWorkspaceId(ctx, map)
    if (hit.ok) {
      workspaceId = hit.id
    } else if (!workspaceId) {
      if (hit.code === 'NO_REGISTRY') {
        return { ok: false, error: '拿不到工作区列表（workspaceRegistry 不可用），无法按名称找到「' + (map.workspace || map.path) + '」' }
      }
      return {
        ok: false,
        error: '当前机器上没找到工作区「' + (map.workspace || map.path) + '」，请先在 DSH 里建好这个工作区；现有：' + (hit.titles || []).join('、'),
      }
    }
  }
  if (!workspaceId) {
    return { ok: false, error: '类型「' + type + '」的工作区 ID 没解析出来' }
  }
  let gateway
  try { gateway = ctx.get && ctx.get('typertGateway') } catch (_error) { gateway = null }
  if (!gateway || typeof gateway.invoke !== 'function') {
    return { ok: false, error: '宿主网关 typertGateway 不可用' }
  }
  // Remote 调用要求 peer 必填，且 create 端点需要 owner 权限。
  // HTTP 路由 handler 会收到发起请求的 peer（第三个参数），优先用它；
  // 否则退回 connection.browserPeer。没有 peer 时明确报错，不再让 gateway 抛底层异常。
  let peer = requestPeer || null
  if (!peer) {
    try { const c = ctx.get && ctx.get('connection'); peer = c && c.browserPeer } catch (_error) { peer = null }
  }
  if (!peer || typeof peer !== 'object' || !peer.principal) {
    return { ok: false, error: '拿不到请求方 peer（会话创建需要它鉴权），请刷新页面后重试' }
  }
  const base = { namespace: 'session', peer }
  let created
  try {
    created = await gateway.invoke({ ...base, method: 'create', args: { request: { workspaceId } } })
  } catch (error) {
    return { ok: false, error: '新建会话失败：' + String((error && (error.message || error.code) || error)) }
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

/* ---------- 上游同步：从 GitHub 拉最新代码，重建产物 ---------- */

/**
 * git 不依赖 PATH：宿主进程可能没有 git 的环境变量，
 * 所以按候选绝对路径依次探测，找不到再退回裸名试一次。
 */
const GIT_CANDIDATES = [
  'C:/Program Files/Git/cmd/git.exe',
  'C:/Program Files (x86)/Git/cmd/git.exe',
  'C:/Program Files/Git/bin/git.exe',
  'git',
]
function findGit() {
  for (const c of GIT_CANDIDATES) {
    try {
      const out = execFileSync(c, ['--version'], { encoding: 'utf8', timeout: 8000, windowsHide: true })
      if (/git version/i.test(out)) return c
    } catch (_e) { /* 换下一个 */ }
  }
  return null
}

/** 跑一条 git 命令，返回 { ok, out, err }，永不抛。 */
function gitRun(git, args, timeout = 60000) {
  try {
    const out = execFileSync(git, args, { cwd: GIT_ROOT || DATA_DIR, encoding: 'utf8', timeout, windowsHide: true })
    return { ok: true, out: String(out || '').trim(), err: '' }
  } catch (error) {
    const stderr = String((error && error.stderr) || '').trim()
    const stdout = String((error && error.stdout) || '').trim()
    return { ok: false, out: stdout, err: stderr || String((error && error.message) || error) }
  }
}

/** 用宿主自带的 node 重新构建产物（构建脚本输出 lib/client.js 与 css.generated.css）。 */
function rebuildClient() {
  try {
    execFileSync(process.execPath, [PLUGIN_DIR + '/build/build.mjs'], {
      cwd: PLUGIN_DIR,
      encoding: 'utf8',
      timeout: 60000,
      windowsHide: true,
      env: Object.assign({}, process.env, { ELECTRON_RUN_AS_NODE: '1' }),
    })
    return { ok: true, out: '构建完成' }
  } catch (error) {
    return { ok: false, error: String((error && (error.stderr || error.message)) || error) }
  }
}

/** 只读状态：当前版本、本地/远端提交、差多少、有无本地改动。 */
export function syncStatus() {
  if (!GIT_ROOT) {
    return {
      ok: false, code: 'NO_REPO',
      error: '当前是安装版（不含 git 仓库），无法同步上游；如需同步请用 git clone 后 link 方式安装',
      dataDir: DATA_DIR,
    }
  }
  const git = findGit()
  if (!git) {
    return { ok: false, code: 'NO_GIT', error: '本机找不到 git，无法检查上游' }
  }
  const branch = gitRun(git, ['rev-parse', '--abbrev-ref', 'HEAD'])
  const local = gitRun(git, ['rev-parse', '--short', 'HEAD'])
  const dirty = gitRun(git, ['status', '--porcelain'])
  const remoteUrl = gitRun(git, ['config', '--get', 'remote.origin.url'])

  // 只刷新远端引用，不合并、不碰工作区
  const fetched = gitRun(git, ['fetch', '--quiet', 'origin'], 90000)
  if (!fetched.ok) {
    return {
      ok: false, code: 'FETCH_FAIL', git,
      error: '拉取远端信息失败（多为网络问题）：' + fetched.err,
      branch: branch.out, local: local.out, remoteUrl: remoteUrl.out,
    }
  }

  const upstream = gitRun(git, ['rev-parse', '--short', 'origin/' + (branch.out || 'main')])
  const behind = gitRun(git, ['rev-list', '--count', 'HEAD..origin/' + (branch.out || 'main')])
  const ahead = gitRun(git, ['rev-list', '--count', 'origin/' + (branch.out || 'main') + '..HEAD'])
  const pkg = readFileSync(PLUGIN_DIR + '/package.json', 'utf8')
  let version = ''
  try { version = JSON.parse(pkg).version || '' } catch (_e) { /* 保持空 */ }

  return {
    ok: true,
    git,
    branch: branch.out,
    local: local.out,
    upstream: upstream.out,
    behind: Number(behind.out || 0),
    ahead: Number(ahead.out || 0),
    dirty: dirty.ok ? dirty.out.split('\n').filter(Boolean) : [],
    version,
    remoteUrl: remoteUrl.out,
  }
}

/**
 * 执行同步：git pull --ff-only（只快进，不做合并提交），
 * 拉到新内容就用宿主 node 重建 client.js。
 *
 * 安全边界：
 *   - 本机数据文件（data.json / notify.json / launch-map.json 等）都在 .gitignore 里，
 *     git pull 不会碰它们；
 *   - --ff-only 保证远端历史分叉时直接失败，绝不自动合并或覆盖本地提交；
 *   - 有未提交改动时先拒绝，避免把工作区搞乱。
 */
export function syncPull() {
  const st = syncStatus()
  if (!st.ok) return st
  const git = st.git

  if (st.dirty.length) {
    return {
      ok: false, code: 'LOCAL_DIRTY',
      error: '本机有未提交的改动，先提交或还原再同步',
      dirty: st.dirty.slice(0, 20),
    }
  }
  if (st.behind === 0) {
    return {
      ok: true, changed: false,
      message: '已经是最新的（' + st.local + '）',
      version: st.version, before: st.local, after: st.local,
    }
  }

  const pulled = gitRun(git, ['pull', '--ff-only', 'origin', st.branch || 'main'], 120000)
  if (!pulled.ok) {
    return {
      ok: false, code: 'PULL_FAIL',
      error: '同步失败：' + pulled.err,
      hint: '若提示 not possible to fast-forward，说明本地与远端历史已分叉，需要人工处理',
    }
  }

  const after = gitRun(git, ['rev-parse', '--short', 'HEAD'])
  const built = rebuildClient()

  let newVersion = st.version
  try { newVersion = JSON.parse(readFileSync(PLUGIN_DIR + '/package.json', 'utf8')).version || st.version } catch (_e) {}

  return {
    ok: true,
    changed: true,
    before: st.local,
    after: after.out || st.local,
    versionBefore: st.version,
    versionAfter: newVersion,
    built: built.ok,
    buildError: built.ok ? '' : built.error,
    message: built.ok
      ? '已同步到 ' + (after.out || '') + '，产物已重建'
      : '已同步到 ' + (after.out || '') + '，但重建产物失败',
    restartRequired: true,
  }
}

export function apply(ctx) {
  // 只读能力探针结果落盘，供面板/外部读取
  try { mkdirSync(DATA_DIR, { recursive: true }); writeFileSync(`${DATA_DIR}/capability-probe.json`, JSON.stringify(probeContext(ctx), null, 2), 'utf8') } catch (_error) {}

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
          handler: async (req, res, peer) => {
            let pathname = ''
            try {
              pathname = new URL(req.url ?? '/', 'http://x').pathname
            } catch (_error) {
              send(res, 400, { error: 'bad url' })
              return
            }
            if (pathname !== '/dsh-gongzuotai/data' && pathname !== '/dsh-gongzuotai/push' && pathname !== '/dsh-gongzuotai/probe' && pathname !== '/dsh-gongzuotai/launch' && pathname !== '/dsh-gongzuotai/sync' && pathname !== '/dsh-gongzuotai/pushcfg') {
              send(res, 404, { error: 'not found' })
              return
            }

            if (pathname === '/dsh-gongzuotai/sync') {
              // GET 查状态（只 fetch，不动工作区）；POST 真同步
              try {
                if (req.method === 'GET' || req.method === 'HEAD') {
                  send(res, 200, syncStatus())
                  return
                }
                if (req.method !== 'POST') {
                  res.writeHead(405, { allow: 'GET, HEAD, POST' })
                  res.end()
                  return
                }
                const raw = await readBody(req)
                const body = raw === '' ? {} : JSON.parse(raw)
                const result = body && body.action === 'status' ? syncStatus() : syncPull()
                send(res, 200, result)
              } catch (error) {
                send(res, 400, { ok: false, error: String((error && error.message) || error) })
              }
              return
            }

            if (pathname === '/dsh-gongzuotai/launch') {
              if (req.method !== 'POST') { res.writeHead(405, { allow: 'POST' }); res.end(); return }
              try {
                const raw = await readBody(req)
                const body = raw === '' ? {} : JSON.parse(raw)
                const result = await launchSkill(ctx, body, peer)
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

            if (pathname === '/dsh-gongzuotai/pushcfg') {
              // GET 读配置与状态；POST 保存配置（token/渠道/开关/定时）
              try {
                if (req.method === 'GET' || req.method === 'HEAD') {
                  send(res, 200, pushConfigStatus())
                  return
                }
                if (req.method !== 'POST') {
                  res.writeHead(405, { allow: 'GET, HEAD, POST' })
                  res.end()
                  return
                }
                const raw = await readBody(req)
                const body = raw === '' ? {} : JSON.parse(raw)
                send(res, 200, savePushConfig(body))
              } catch (error) {
                send(res, 400, { ok: false, error: String((error && error.message) || error) })
              }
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
