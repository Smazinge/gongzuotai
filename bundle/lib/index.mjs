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
export function apply(ctx) {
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
            if (pathname !== '/dsh-gongzuotai/data') {
              send(res, 404, { error: 'not found' })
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