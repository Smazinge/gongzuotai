/**
 * 把「月度排期台」原页面的 CSS 抽取出来，加上作用域前缀，生成到客户端里。
 *
 * 用法：node build/build.mjs
 * 输出：../lib/client.js
 */
import { existsSync, readFileSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const here = dirname(fileURLToPath(import.meta.url))
// 原始「月度排期台」HTML 母版。这份文件已不在本机（H:\wb 整盘已删），
// 因此下面留了降级路径：读不到它时直接沿用已生成的 css.generated.css，
// 不再重跑 CSS 抽取，模板与算法改动照样能构建。
const SOURCE = 'H:/wb/space/日常会话/月度排期台-源码/交付/月度排期台-可移植版.html'
const CSS_CACHE = join(here, 'css.generated.css')
const SCOPE = '.gzt-root'

/** 从源 HTML 里取出 <style> 内容。 */
function extractCss(html) {
  const open = html.indexOf('<style>')
  const close = html.indexOf('</style>')
  if (open === -1 || close === -1) throw new Error('style block not found')
  return html.slice(open + '<style>'.length, close)
}

/** 给每个选择器加作用域前缀；@media 递归进去，@keyframes 原样保留。 */
function prefixCss(css, scope) {
  let out = ''
  let i = 0
  while (i < css.length) {
    const open = css.indexOf('{', i)
    if (open === -1) {
      out += css.slice(i)
      break
    }
    const prelude = css.slice(i, open).trim()
    let depth = 0
    let j = open
    for (; j < css.length; j++) {
      if (css[j] === '{') depth++
      else if (css[j] === '}') {
        depth--
        if (depth === 0) break
      }
    }
    const body = css.slice(open + 1, j)
    const isAt = prelude.startsWith('@')
    const isNested = /^@(media|supports|layer|container)/.test(prelude)
    const isKeyframes = /^@(-[a-z]+-)?keyframes/.test(prelude)

    if (isNested) {
      out += prelude + '{' + prefixCss(body, scope) + '}'
    } else if (isKeyframes) {
      out += prelude + '{' + body + '}'
    } else if (isAt) {
      out += prelude + '{' + body + '}'
    } else {
      const selectors = prelude
        .split(',')
        .map((raw) => {
          const sel = raw.trim()
          if (sel === '') return ''
          if (/^(html|body|:root)$/.test(sel)) return scope
          return scope + ' ' + sel
        })
        .filter(Boolean)
        .join(',')
      out += selectors + '{' + body + '}'
    }
    i = j + 1
  }
  return out
}

const html = existsSync(SOURCE) ? readFileSync(SOURCE, 'utf8') : null
let css = html ? prefixCss(extractCss(html), SCOPE) : ''

/* ---------- 把写死的浅色改成跟随宿主主题的变量 ---------- */
const REPLACEMENTS = [
  [/background:rgba\(255,255,255,\.93\)/g, 'background:var(--gzt-topbar)'],
  [/background:linear-gradient\(180deg,#fffaf6,#fff\)/g, 'background:linear-gradient(180deg,var(--gzt-warnBg),var(--gzt-surface))'],
  [/background:#f5f6f8/g, 'background:var(--gzt-bg)'],
  [/background:#fafbfc/g, 'background:var(--gzt-surface2)'],
  [/background:#f9fafb/g, 'background:var(--gzt-surface2)'],
  [/background:#f2f4f7/g, 'background:var(--gzt-hover)'],
  [/background:#fff(?![0-9a-fA-F])/g, 'background:var(--gzt-surface)'],
  [/color:#1f2328/g, 'color:var(--gzt-text)'],
  [/color:#344054/g, 'color:var(--gzt-sub)'],
  [/color:#374151/g, 'color:var(--gzt-sub)'],
  [/color:#475467/g, 'color:var(--gzt-sub)'],
  [/color:#667085/g, 'color:var(--gzt-sub)'],
  [/color:#98a2b3/g, 'color:var(--gzt-caption)'],
  [/color:#3b6ef6/g, 'color:var(--gzt-pri)'],
  [/color:#f79009/g, 'color:var(--gzt-warn)'],
  [/color:#b54708/g, 'color:var(--gzt-warnText)'],
  [/color:#12b76a/g, 'color:var(--gzt-ok)'],
  [/color:#d92d20/g, 'color:var(--gzt-danger)'],
  [/border-bottom:1px solid #ebedf0/g, 'border-bottom:1px solid var(--gzt-border)'],
  [/border:1px solid #e4e7ec/g, 'border:1px solid var(--gzt-border)'],
  [/border:1px solid #eef1f6/g, 'border:1px solid var(--gzt-border)'],
  [/border:1px solid #ffe4d4/g, 'border:1px solid var(--gzt-warnBorder)'],
  [/border-top:1px solid #f2f4f7/g, 'border-top:1px solid var(--gzt-border)'],
  [/border-top:1px dashed #f2f4f7/g, 'border-top:1px dashed var(--gzt-border)'],
  [/border-top:1px dashed #f5e3d3/g, 'border-top:1px dashed var(--gzt-warnBorder)'],
  [/#3b6ef6/g, 'var(--gzt-pri)'],
  [/#7a5af8/g, 'var(--gzt-t2)'],
  [/#f79009/g, 'var(--gzt-warn)'],
  [/#d92d20/g, 'var(--gzt-danger)'],
  [/#06aed4/g, 'var(--gzt-t5)'],
  [/#12b76a/g, 'var(--gzt-ok)'],
  [/#0e7490/g, 'var(--gzt-t7)'],
  [/#9a3412/g, 'var(--gzt-t8)'],
  [/#be123c/g, 'var(--gzt-t9)']
]
REPLACEMENTS.forEach(([re, to]) => { css = css.replace(re, to) })

const THEME_VARS = `
${SCOPE}{
  --gzt-bg:#f5f6f8; --gzt-surface:#fff; --gzt-surface2:#fafbfc; --gzt-hover:#f2f4f7;
  --gzt-topbar:rgba(255,255,255,.93);
  --gzt-text:#1f2328; --gzt-sub:#475467; --gzt-caption:#98a2b3;
  --gzt-border:#e4e7ec; --gzt-pri:#3b6ef6;
  --gzt-warn:#f79009; --gzt-warnText:#b54708; --gzt-warnBg:#fffaf6; --gzt-warnBorder:#ffe4d4;
  --gzt-ok:#12b76a; --gzt-danger:#d92d20;
  --gzt-t2:#7a5af8; --gzt-t5:#06aed4; --gzt-t7:#0e7490; --gzt-t8:#9a3412; --gzt-t9:#be123c;
}
html[data-gzt-theme="dark"] ${SCOPE}{
  --gzt-bg:#17181b; --gzt-surface:#1f2126; --gzt-surface2:#232529; --gzt-hover:#282b31;
  --gzt-topbar:rgba(31,33,38,.93);
  --gzt-text:#e8eaed; --gzt-sub:#b6bac2; --gzt-caption:#8a8f98;
  --gzt-border:#2f333a; --gzt-pri:#4c7ef7;
  --gzt-warn:#f0a53a; --gzt-warnText:#f0a53a; --gzt-warnBg:#241f1a; --gzt-warnBorder:#3b3128;
  --gzt-ok:#3fae6a; --gzt-danger:#e5484d;
  --gzt-t2:#9b82fb; --gzt-t5:#3ec3e0; --gzt-t7:#2aa2bd; --gzt-t8:#c2693a; --gzt-t9:#e0426b;
}
`

// 深色主题下需要单独处理的几处（浅底/浅色强调块）
const DARK_LAYER = `
html[data-gzt-theme="dark"] ${SCOPE} .tab.on{background:#e8eaed;border-color:#e8eaed;color:#17181b}
html[data-gzt-theme="dark"] ${SCOPE} .chip.on{background:#e8eaed;border-color:#e8eaed;color:#17181b}
html[data-gzt-theme="dark"] ${SCOPE} .cell{background:#20232a}
html[data-gzt-theme="dark"] ${SCOPE} .cell.out{opacity:.3}
html[data-gzt-theme="dark"] ${SCOPE} .cell.today{background:#233043;border-color:#33507a}
html[data-gzt-theme="dark"] ${SCOPE} .cell.sel{background:#26364f;border-color:var(--gzt-pri)}
html[data-gzt-theme="dark"] ${SCOPE} .ao.on{background:#20293c;border-color:#2f4570}
html[data-gzt-theme="dark"] ${SCOPE} .btn.ok{background:#1d3327;color:#7fd7a3}
html[data-gzt-theme="dark"] ${SCOPE} .btn.pri{background:var(--gzt-pri);color:#fff}
html[data-gzt-theme="dark"] ${SCOPE} .btn.ghost{background:#24272d;border-color:var(--gzt-border);color:var(--gzt-sub)}
html[data-gzt-theme="dark"] ${SCOPE} .btn{background:#24272d;color:var(--gzt-sub)}
html[data-gzt-theme="dark"] ${SCOPE} .sync{background:#24272d;color:var(--gzt-caption)}
html[data-gzt-theme="dark"] ${SCOPE} .st-box{background:#232529}
html[data-gzt-theme="dark"] ${SCOPE} .fest-d{background:#232529}
html[data-gzt-theme="dark"] ${SCOPE} .fest-d.hot{background:#2e2620}
html[data-gzt-theme="dark"] ${SCOPE} .card{box-shadow:0 1px 2px rgba(0,0,0,.35)}
html[data-gzt-theme="dark"] ${SCOPE} .input,html[data-gzt-theme="dark"] ${SCOPE} input,html[data-gzt-theme="dark"] ${SCOPE} select,html[data-gzt-theme="dark"] ${SCOPE} textarea{background:#24272d;color:var(--gzt-text);border-color:var(--gzt-border)}
`

// 面板里没有页面级滚动，交给根容器铺满并自己滚。
// 自动排期每行加了名称与日期输入框后，右列会被顶出卡片；这里约束收缩与换行。
// 网格列用 minmax(0,1fr) 允许收缩，输入框可缩，控件组靠右，过窄时整行换行。
const AUTO_LAYOUT = `
${SCOPE} .auto-opts{grid-template-columns:repeat(2,minmax(0,1fr))}
${SCOPE} .auto-opts .ao{min-width:0;flex-wrap:wrap;row-gap:6px}
${SCOPE} .auto-opts .ao-name{flex:0 1 auto;min-width:0}
${SCOPE} .auto-opts .ao-in{flex:1 1 56px;min-width:0;width:auto}
${SCOPE} .auto-opts .ao-in.date{flex:0 1 104px;min-width:92px;width:104px}
${SCOPE} .auto-opts .ao-ctl{flex:0 0 auto;margin-left:auto}
${SCOPE} .auto-opts select.ao-in{flex:0 0 auto;width:82px}
@media (max-width: 880px){${SCOPE} .auto-opts{grid-template-columns:minmax(0,1fr)}}
`

// 类型标签栏：原样式能横向滚动但把滚动条藏了，右侧标签看起来像被裁掉。
// 这里显式给出细滚动条，并补左右边距渐隐提示还能往右滑。
const TABBAR_SCROLL = `
${SCOPE} .tabbar{scrollbar-width:thin;scrollbar-color:var(--gzt-border) transparent;padding-bottom:10px}
${SCOPE} .tabbar::-webkit-scrollbar{display:block;height:6px}
${SCOPE} .tabbar::-webkit-scrollbar-track{background:transparent}
${SCOPE} .tabbar::-webkit-scrollbar-thumb{background:var(--gzt-border);border-radius:3px}
${SCOPE} .tabbar::-webkit-scrollbar-thumb:hover{background:var(--gzt-caption)}
${SCOPE} .tabbar > *{flex:0 0 auto}
`

const COLLAPSIBLE = `
${SCOPE} .auto-card-h{display:flex;align-items:center;gap:8px}
${SCOPE} .auto-card-h h2{flex:0 0 auto}
${SCOPE} .auto-card-sub{margin-left:auto;min-width:0;text-align:right}
${SCOPE} .auto-collapse-btn{flex:0 0 auto;white-space:nowrap}
${SCOPE} .card-collapse-btn{flex:0 0 auto;white-space:nowrap;margin-left:auto}
${SCOPE} .auto-content{margin-top:12px}
@media (max-width: 680px){${SCOPE} .auto-card-sub{display:none}}
`

/** 缓存 CSS 已含同步样式就原样返回，没有就补上，避免重复叠加。 */
function extendCachedCss(cached) {
  return cached.includes(SCOPE + ' .sync-line{') ? cached : cached + SYNC_UI
}

// 上游同步：底栏「同步上游」按钮右侧的状态行（圆点 + 文案），浅深色都要看清。
const SYNC_UI = `
${SCOPE} .sync-line{display:inline-flex;align-items:center;gap:6px;font-size:12px;color:var(--gzt-caption);min-width:0}
${SCOPE} .sync-line > span{white-space:nowrap;overflow:hidden;text-overflow:ellipsis;max-width:280px}
${SCOPE} .sync-dot{width:7px;height:7px;border-radius:50%;background:var(--gzt-caption);flex:0 0 auto}
${SCOPE} .sync-dot.ok{background:var(--gzt-ok)}
${SCOPE} .sync-dot.warn{background:var(--gzt-warn)}
${SCOPE} .sync-dot.bad{background:var(--gzt-danger)}
@keyframes gzt-pulse{0%,100%{opacity:1}50%{opacity:.35}}
${SCOPE} .sync-dot.warn{animation:gzt-pulse 1.8s ease-in-out infinite}
@media (max-width: 680px){${SCOPE} .sync-line > span{max-width:150px}}
`

const patched = html
  ? THEME_VARS + css + DARK_LAYER + AUTO_LAYOUT + COLLAPSIBLE + TABBAR_SCROLL + SYNC_UI + `\n${SCOPE}{min-height:100%;overflow-y:auto}\n${SCOPE} .wrap{padding-bottom:28px}`
  // 母版缺失时沿用缓存 CSS；缓存里若已含同步样式则不再重复追加
  : extendCachedCss(readFileSync(CSS_CACHE, 'utf8'))

const template = readFileSync(join(here, 'client.template.js'), 'utf8')
const algo = readFileSync(join(here, 'algo.js'), 'utf8')
if (!template.includes('__GZT_CSS__')) throw new Error('template css placeholder missing')
if (!template.includes('__GZT_ALGO__')) throw new Error('template algo placeholder missing')
const out = template.replace('__GZT_CSS__', JSON.stringify(patched)).replace('__GZT_ALGO__', algo)

const target = join(here, '..', 'lib', 'client.js')
writeFileSync(target, out, 'utf8')
writeFileSync(join(here, 'css.generated.css'), patched, 'utf8')
console.log('wrote', target, out.length, 'bytes; css', patched.length, 'bytes',
  html ? '(重新抽取)' : '(沿用 css.generated.css：原始 HTML 母版缺失)')