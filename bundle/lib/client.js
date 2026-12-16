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
    const GZT_CSS = "\n.gzt-root{\n  --gzt-bg:#f5f6f8; --gzt-surface:#fff; --gzt-surface2:#fafbfc; --gzt-hover:#f2f4f7;\n  --gzt-topbar:rgba(255,255,255,.93);\n  --gzt-text:#1f2328; --gzt-sub:#475467; --gzt-caption:#98a2b3;\n  --gzt-border:#e4e7ec; --gzt-pri:#3b6ef6;\n  --gzt-warn:#f79009; --gzt-warnText:#b54708; --gzt-warnBg:#fffaf6; --gzt-warnBorder:#ffe4d4;\n  --gzt-ok:#12b76a; --gzt-danger:#d92d20;\n  --gzt-t2:#7a5af8; --gzt-t5:#06aed4; --gzt-t7:#0e7490; --gzt-t8:#9a3412; --gzt-t9:#be123c;\n}\nhtml[data-gzt-theme=\"dark\"] .gzt-root{\n  --gzt-bg:#17181b; --gzt-surface:#1f2126; --gzt-surface2:#232529; --gzt-hover:#282b31;\n  --gzt-topbar:rgba(31,33,38,.93);\n  --gzt-text:#e8eaed; --gzt-sub:#b6bac2; --gzt-caption:#8a8f98;\n  --gzt-border:#2f333a; --gzt-pri:#4c7ef7;\n  --gzt-warn:#f0a53a; --gzt-warnText:#f0a53a; --gzt-warnBg:#241f1a; --gzt-warnBorder:#3b3128;\n  --gzt-ok:#3fae6a; --gzt-danger:#e5484d;\n  --gzt-t2:#9b82fb; --gzt-t5:#3ec3e0; --gzt-t7:#2aa2bd; --gzt-t8:#c2693a; --gzt-t9:#e0426b;\n}\n.gzt-root *{box-sizing:border-box;-webkit-tap-highlight-color:transparent}.gzt-root,.gzt-root{margin:0;padding:0}.gzt-root{\r\n    font-family:-apple-system,BlinkMacSystemFont,\"Segoe UI\",Roboto,\"PingFang SC\",\"Hiragino Sans GB\",\"Microsoft YaHei\",sans-serif;\r\n    background:var(--gzt-bg);color:var(--gzt-text);font-size:15px;line-height:1.55;\r\n    padding-bottom:calc(28px + env(safe-area-inset-bottom));\r\n  }.gzt-root .wrap{max-width:1020px;margin:0 auto;padding:0 14px}.gzt-root /* 顶栏 */\r\n  .topbar{position:sticky;top:0;z-index:30;background:var(--gzt-topbar);\r\n    backdrop-filter:saturate(180%) blur(12px);-webkit-backdrop-filter:saturate(180%) blur(12px);\r\n    border-bottom:1px solid var(--gzt-border)}.gzt-root .topbar-in{max-width:1020px;margin:0 auto;padding:10px 14px;display:flex;align-items:center;gap:9px}.gzt-root .brand{font-size:16px;font-weight:700;display:flex;align-items:center;gap:7px;white-space:nowrap}.gzt-root .brand svg{width:19px;height:19px;flex:0 0 auto}.gzt-root .sync{margin-left:auto;display:flex;align-items:center;gap:5px;font-size:12px;color:#6b7280;\r\n    background:var(--gzt-hover);border-radius:20px;padding:5px 10px;white-space:nowrap}.gzt-root .dot{width:6px;height:6px;border-radius:50%;background:var(--gzt-ok);flex:0 0 auto}.gzt-root .dot.wait{background:var(--gzt-warn)}.gzt-root .dot.off{background:#98a2b3}.gzt-root /* 卡片 */\r\n  .card{background:var(--gzt-surface);border-radius:14px;padding:16px;margin-top:12px;\r\n    box-shadow:0 1px 2px rgba(16,24,40,.05),0 1px 3px rgba(16,24,40,.03)}.gzt-root .card-h{display:flex;align-items:center;gap:8px;margin:0 0 12px}.gzt-root .card-h h2{font-size:15px;font-weight:700;margin:0;flex:1}.gzt-root .card-h .sub{font-size:12px;color:var(--gzt-caption);font-weight:400}.gzt-root .icon{width:17px;height:17px;flex:0 0 auto;color:var(--gzt-pri)}.gzt-root /* 今日 */\r\n  .today{border:1px solid var(--gzt-warnBorder);background:linear-gradient(180deg,var(--gzt-warnBg),var(--gzt-surface))}.gzt-root .today .card-h h2{color:var(--gzt-warnText)}.gzt-root .today .icon{color:var(--gzt-warn)}.gzt-root .tg-item{display:flex;align-items:center;gap:9px;padding:11px 0;border-top:1px dashed var(--gzt-warnBorder)}.gzt-root .tg-item:first-of-type{border-top:0;padding-top:0}.gzt-root .tg-main{flex:1;min-width:0}.gzt-root .tg-name{font-size:14px;font-weight:600;word-break:break-all;line-height:1.4}.gzt-root .tg-meta{font-size:12px;color:var(--gzt-caption);margin-top:4px;display:flex;gap:6px;flex-wrap:wrap;align-items:center}.gzt-root .tag-od{color:var(--gzt-danger);font-weight:700}.gzt-root .tag-td{color:var(--gzt-warnText);font-weight:700}.gzt-root .tag-soon{color:var(--gzt-sub)}.gzt-root /* 按钮 */\r\n  .btn{border:0;border-radius:9px;font-size:13px;font-weight:600;font-family:inherit;cursor:pointer;\r\n    min-height:36px;padding:8px 13px;background:#eef1f6;color:var(--gzt-sub);transition:.15s;white-space:nowrap}.gzt-root .btn:active{transform:scale(.97)}.gzt-root .btn.ok{background:#e8f7ef;color:#067647}.gzt-root .btn.pri{background:var(--gzt-pri);color:#fff}.gzt-root .btn.ghost{background:var(--gzt-surface);border:1px solid var(--gzt-border);color:var(--gzt-sub)}.gzt-root .btn.mini{min-height:32px;padding:6px 11px;font-size:12px;border-radius:8px}.gzt-root .btn.danger{background:var(--gzt-danger);color:#fff}.gzt-root .empty{color:var(--gzt-caption);font-size:13px;padding:10px 0;text-align:center}.gzt-root /* 月份导航 */\r\n  .mnav{display:flex;align-items:center;gap:9px;margin-bottom:12px}.gzt-root .mnav .mtitle{font-size:17px;font-weight:800;letter-spacing:-.3px;flex:1}.gzt-root .mnav .mtitle small{font-size:12px;font-weight:600;color:var(--gzt-caption);margin-left:6px;letter-spacing:0}.gzt-root .navbtn{width:34px;height:34px;border-radius:9px;border:1px solid var(--gzt-border);background:var(--gzt-surface);\r\n    color:var(--gzt-sub);cursor:pointer;display:flex;align-items:center;justify-content:center;padding:0}.gzt-root .navbtn:active{background:var(--gzt-hover)}.gzt-root .navbtn svg{width:15px;height:15px}.gzt-root /* 日历 */\r\n  .cal-head{display:grid;grid-template-columns:repeat(7,1fr);gap:4px;margin-bottom:4px}.gzt-root .cal-head div{text-align:center;font-size:11.5px;font-weight:700;color:var(--gzt-caption);padding:4px 0}.gzt-root .cal-grid{display:grid;grid-template-columns:repeat(7,1fr);gap:4px}.gzt-root .cell{position:relative;min-height:62px;border-radius:9px;background:var(--gzt-surface2);border:1px solid transparent;\r\n    padding:5px 4px 4px;cursor:pointer;display:flex;flex-direction:column;align-items:center;transition:.12s;\r\n    overflow:hidden}.gzt-root .cell:active{background:var(--gzt-hover)}.gzt-root .cell.out{opacity:.36}.gzt-root .cell.today{background:#eff4ff;border-color:#c7d7fe}.gzt-root .cell.sel{border-color:var(--gzt-pri);background:#e8f0fe;box-shadow:0 0 0 1px var(--gzt-pri) inset}.gzt-root .cell-n{font-size:13px;font-weight:700;color:var(--gzt-sub);line-height:1.2}.gzt-root .cell.today .cell-n{color:#1d4ed8}.gzt-root .cell.sel .cell-n{color:#1d4ed8}.gzt-root .dots{display:flex;gap:2px;flex-wrap:wrap;justify-content:center;margin-top:3px;max-width:100%}.gzt-root .cd{width:5px;height:5px;border-radius:50%;flex:0 0 auto}.gzt-root .cell-cnt{font-size:10px;font-weight:700;color:var(--gzt-sub);margin-top:2px;line-height:1}.gzt-root /* 类型标签 */\r\n  .tp{font-size:11px;font-weight:700;padding:2px 7px;border-radius:5px;white-space:nowrap}.gzt-root .tp-zp{background:#e8f0fe;color:#1d4ed8}.gzt-root .tp-jm{background:#f0edff;color:#5b3fd6}.gzt-root .tp-jr{background:#fef0c7;color:var(--gzt-warnText)}.gzt-root .tp-hd{background:#fee4e2;color:#b42318}.gzt-root .tp-sp{background:#e0f5f7;color:#0b7285}.gzt-root .tp-hy{background:#e8f7ef;color:#067647}.gzt-root .tp-qt{background:var(--gzt-hover);color:var(--gzt-sub)}.gzt-root .tp-sj{background:#e0f2f7;color:var(--gzt-t7)}.gzt-root .tp-zd{background:#fdeee7;color:var(--gzt-t8)}.gzt-root .tp-gn{background:#fde8ee;color:var(--gzt-t9)}.gzt-root /* ===== 自动排期 ===== */\r\n  .auto-month{display:flex;align-items:center;gap:9px;margin-bottom:12px}.gzt-root .auto-mlabel{font-size:15px;font-weight:800;letter-spacing:-.2px}.gzt-root .auto-hint{font-size:11.5px;color:var(--gzt-caption);font-weight:600;margin-left:auto}.gzt-root .auto-opts{display:grid;grid-template-columns:repeat(2,1fr);gap:8px}.gzt-root .ao{display:flex;align-items:center;gap:9px;background:var(--gzt-surface2);border:1px solid var(--gzt-border);\r\n    border-radius:10px;padding:9px 10px;transition:.14s}.gzt-root .ao.on{background:#f0f5ff;border-color:#c7d7fe}.gzt-root .ao-name{flex:1;min-width:0;font-size:13px;font-weight:600;display:flex;align-items:center;gap:6px;\r\n    white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.gzt-root .ao-name i{width:6px;height:6px;border-radius:50%;flex:0 0 auto}.gzt-root .ao-ctl{display:flex;align-items:center;gap:3px;flex:0 0 auto}.gzt-root .ao-btn{width:26px;height:26px;border:1px solid var(--gzt-border);background:var(--gzt-surface);border-radius:7px;\r\n    cursor:pointer;color:var(--gzt-sub);font-size:15px;font-weight:700;line-height:1;padding:0;\r\n    display:flex;align-items:center;justify-content:center}.gzt-root .ao-btn:active{background:var(--gzt-hover)}.gzt-root .ao-num{width:26px;text-align:center;font-size:13px;font-weight:800;color:var(--gzt-sub)}.gzt-root .ao-num.zero{color:#c8cdd5}.gzt-root /* 预览 */\r\n  .pv-head{display:flex;align-items:center;gap:8px;margin:14px 0 8px;padding-top:12px;border-top:1px solid var(--gzt-border)}.gzt-root .pv-head h3{font-size:13.5px;font-weight:700;margin:0;flex:1}.gzt-root .pv-list{max-height:320px;overflow:auto;margin:0 -4px}.gzt-root .pv-row{display:flex;gap:9px;align-items:flex-start;padding:8px 4px;border-top:1px dashed var(--gzt-border);font-size:13px}.gzt-root .pv-row:first-child{border-top:0}.gzt-root .pv-d{flex:0 0 auto;width:42px;font-size:11.5px;font-weight:800;color:var(--gzt-sub);padding-top:1px}.gzt-root .pv-d.cross{color:#c8ccd4}.gzt-root .pv-b{flex:1;min-width:0}.gzt-root .pv-n{font-weight:600;line-height:1.45;word-break:break-all}.gzt-root .pv-m{font-size:11px;color:var(--gzt-caption);margin-top:2px}.gzt-root .pv-tip{font-size:11px;color:var(--gzt-warnText);font-weight:600}.gzt-root .auto-empty{font-size:12.5px;color:var(--gzt-caption);text-align:center;padding:14px 0;line-height:1.7}.gzt-root .fest-note{font-size:11.5px;color:var(--gzt-caption);line-height:1.7;margin-top:8px}.gzt-root /* ===== 标签导航 ===== */\r\n  .tabbar{display:flex;gap:6px;overflow-x:auto;padding:0 14px 9px;max-width:1020px;margin:0 auto;\r\n    -webkit-overflow-scrolling:touch;scrollbar-width:none}.gzt-root .tabbar::-webkit-scrollbar{display:none}.gzt-root .tab{position:relative;border:1px solid var(--gzt-border);background:var(--gzt-surface);color:var(--gzt-sub);border-radius:9px;\r\n    padding:7px 12px;font-size:13px;font-weight:600;font-family:inherit;cursor:pointer;\r\n    white-space:nowrap;min-height:34px;display:flex;align-items:center;gap:5px;flex:0 0 auto;transition:.14s}.gzt-root .tab:active{transform:scale(.97)}.gzt-root .tab.on{background:#1f2328;border-color:var(--gzt-text);color:#fff}.gzt-root .tab .tb-dot{width:6px;height:6px;border-radius:50%;flex:0 0 auto}.gzt-root .tab .tb-n{font-size:10.5px;font-weight:800;opacity:.68;letter-spacing:0}.gzt-root .tab.on .tb-n{opacity:.9}.gzt-root .panel-hidden{display:none !important}.gzt-root .tab-tip{font-size:12px;color:var(--gzt-caption);text-align:center;padding:0 0 2px}.gzt-root /* ===== 离线提示 ===== */\r\n  .offline-box{background:#fffbf2;border:1px solid #fde3b2;border-radius:11px;padding:12px 13px;\r\n    font-size:12.5px;color:#8a5a00;line-height:1.7;margin-top:10px}.gzt-root .offline-box b{color:var(--gzt-warnText)}.gzt-root .offline-box .retry{margin-top:8px;min-height:34px;font-size:12.5px;padding:6px 12px;\r\n    background:var(--gzt-surface);border:1px solid #fde3b2;color:#8a5a00;font-weight:700}.gzt-root /* 节日节气 */\r\n  .fest{border-top:1px solid var(--gzt-border);padding:10px 0;display:flex;gap:10px;align-items:flex-start}.gzt-root .fest:first-child{border-top:0;padding-top:0}.gzt-root .fest-d{flex:0 0 auto;width:44px;text-align:center;background:var(--gzt-surface2);border-radius:9px;padding:5px 0}.gzt-root .fest-d b{display:block;font-size:15px;font-weight:800;line-height:1.1;color:var(--gzt-sub)}.gzt-root .fest-d span{font-size:10px;color:var(--gzt-caption);font-weight:600}.gzt-root .fest-d.hot{background:#fff4ed}.gzt-root .fest-d.hot b{color:var(--gzt-warnText)}.gzt-root .fest-m{flex:1;min-width:0}.gzt-root .fest-n{font-size:14px;font-weight:700;line-height:1.4;word-break:break-all}.gzt-root .fest-r{display:flex;gap:6px;align-items:center;flex-wrap:wrap;margin-top:3px}.gzt-root .fk{font-size:10.5px;font-weight:700;padding:1.5px 6px;border-radius:4px;white-space:nowrap}.gzt-root .fk-jq{background:#e0f5f7;color:#0b7285}.gzt-root .fk-ct{background:#fee4e2;color:#b42318}.gzt-root .fk-gd{background:#e8f0fe;color:#1d4ed8}.gzt-root .fk-net{background:#f0edff;color:#5b3fd6}.gzt-root .fest-t{font-size:11px;color:var(--gzt-caption);font-weight:600}.gzt-root .fest-t.now{color:var(--gzt-danger);font-weight:700}.gzt-root .fest-add{min-height:30px;padding:5px 10px;font-size:12px;border-radius:7px;flex:0 0 auto}.gzt-root .fest-added{font-size:11.5px;color:var(--gzt-ok);font-weight:700;white-space:nowrap;padding:6px 0}.gzt-root .cell-f{font-size:9px;line-height:1.15;color:var(--gzt-warnText);font-weight:700;max-width:100%;\r\n    overflow:hidden;text-overflow:ellipsis;white-space:nowrap;margin-top:1px;text-align:center}.gzt-root /* 统计 */\r\n  .stats{display:grid;grid-template-columns:repeat(4,1fr);gap:9px}.gzt-root .st-box{background:var(--gzt-surface2);border-radius:11px;padding:11px 8px;text-align:center}.gzt-root .st-box b{display:block;font-size:20px;font-weight:800;letter-spacing:-.4px;line-height:1.2}.gzt-root .st-box span{font-size:11px;color:var(--gzt-caption);font-weight:600;display:block;margin-top:1px}.gzt-root .st-box .tl{display:inline-block;width:6px;height:6px;border-radius:50%;margin-right:3px;vertical-align:1px}.gzt-root .mixrow{display:flex;gap:8px;flex-wrap:wrap;margin-top:12px;padding-top:12px;border-top:1px solid var(--gzt-border)}.gzt-root .pillmore{font-size:11.5px;color:var(--gzt-sub);background:var(--gzt-hover);border-radius:6px;padding:4px 9px;font-weight:600}.gzt-root .pillmore b{color:var(--gzt-text)}.gzt-root /* 表单 */\r\n  .form-grid{display:grid;grid-template-columns:1fr 1fr;gap:10px}.gzt-root .f{display:flex;flex-direction:column;gap:5px}.gzt-root .f.full{grid-column:1/-1}.gzt-root .f label{font-size:12px;color:var(--gzt-sub);font-weight:600}.gzt-root input[type=text],.gzt-root input[type=date],.gzt-root input[type=number],.gzt-root select,.gzt-root textarea{\r\n    width:100%;font-family:inherit;font-size:16px;color:var(--gzt-text);background:var(--gzt-surface2);\r\n    border:1px solid var(--gzt-border);border-radius:10px;padding:10px 11px;min-height:44px;outline:none}.gzt-root textarea{min-height:62px;resize:vertical;font-size:15px}.gzt-root input:focus,.gzt-root select:focus,.gzt-root textarea:focus{border-color:var(--gzt-pri);background:var(--gzt-surface);box-shadow:0 0 0 3px rgba(59,110,246,.1)}.gzt-root select{appearance:none;-webkit-appearance:none;\r\n    background-image:url(\"data:image/svg+xml;charset=utf8,%3Csvg xmlns='http://www.w3.org/2000/svg' width='12' height='12' viewBox='0 0 12 12'%3E%3Cpath d='M2.5 4.5L6 8l3.5-3.5' fill='none' stroke='%23667085' stroke-width='1.6' stroke-linecap='round'/%3E%3C/svg%3E\");\r\n    background-repeat:no-repeat;background-position:right 11px center;padding-right:30px}.gzt-root .swrow{display:flex;align-items:center;gap:9px;min-height:44px}.gzt-root .sw{position:relative;width:46px;height:26px;flex:0 0 auto}.gzt-root .sw input{position:absolute;opacity:0;width:100%;height:100%;margin:0;cursor:pointer;z-index:2}.gzt-root .sw span{position:absolute;inset:0;background:#e4e7ec;border-radius:14px;transition:.2s}.gzt-root .sw span::after{content:\"\";position:absolute;left:3px;top:3px;width:20px;height:20px;border-radius:50%;\r\n    background:var(--gzt-surface);transition:.2s;box-shadow:0 1px 2px rgba(0,0,0,.15)}.gzt-root .sw input:checked + span{background:var(--gzt-pri)}.gzt-root .sw input:checked + span::after{transform:translateX(20px)}.gzt-root .sw-txt{font-size:13px;color:var(--gzt-sub);font-weight:600}.gzt-root .form-actions{display:flex;gap:9px;margin-top:12px}.gzt-root .form-actions .btn{flex:1;min-height:44px}.gzt-root /* 筛选 */\r\n  .chips{display:flex;gap:7px;overflow-x:auto;padding-bottom:2px;-webkit-overflow-scrolling:touch}.gzt-root .chips::-webkit-scrollbar{display:none}.gzt-root .chip{border:1px solid var(--gzt-border);background:var(--gzt-surface);color:var(--gzt-sub);border-radius:20px;padding:7px 13px;\r\n    font-size:13px;font-family:inherit;font-weight:600;cursor:pointer;white-space:nowrap;min-height:36px}.gzt-root .chip.on{background:#1f2328;border-color:var(--gzt-text);color:#fff}.gzt-root /* 事项行 */\r\n  .item{display:flex;gap:10px;padding:12px 0;border-top:1px solid var(--gzt-border);align-items:flex-start}.gzt-root .item:first-child{border-top:0}.gzt-root .s-flag{width:3px;border-radius:2px;flex:0 0 auto;align-self:stretch;min-height:34px}.gzt-root .it-main{flex:1;min-width:0}.gzt-root .s-name{font-size:14px;font-weight:600;word-break:break-all;line-height:1.45}.gzt-root .item.done .s-name{color:var(--gzt-caption);text-decoration:line-through}.gzt-root .it-row{display:flex;gap:6px;align-items:center;flex-wrap:wrap;margin-top:5px}.gzt-root .meta{font-size:11.5px;color:var(--gzt-caption);font-weight:600}.gzt-root .meta b{color:var(--gzt-sub);font-weight:700}.gzt-root .it-note{font-size:12px;color:var(--gzt-caption);margin-top:4px;word-break:break-all;line-height:1.5}.gzt-root .it-act{display:flex;gap:5px;flex-direction:column;flex:0 0 auto}.gzt-root .icon-btn{width:34px;height:34px;border:0;background:transparent;border-radius:8px;cursor:pointer;\r\n    color:var(--gzt-caption);display:flex;align-items:center;justify-content:center;padding:0}.gzt-root .icon-btn:active{background:var(--gzt-hover)}.gzt-root .icon-btn svg{width:16px;height:16px}.gzt-root /* 其他 */\r\n  .foot{display:flex;gap:9px;margin-top:14px;flex-wrap:wrap}.gzt-root .foot .btn{flex:1;min-height:42px;font-size:13px}.gzt-root .hint{font-size:11.5px;color:#b0b7c3;text-align:center;margin-top:16px;line-height:1.7}.gzt-root .toast{position:fixed;left:50%;bottom:32px;transform:translate(-50%,20px);opacity:0;pointer-events:none;\r\n    background:rgba(31,35,40,.94);color:#fff;font-size:13px;padding:10px 18px;border-radius:11px;\r\n    z-index:99;transition:.22s;max-width:82vw;text-align:center}.gzt-root .toast.on{opacity:1;transform:translate(-50%,0)}.gzt-root .mask{position:fixed;inset:0;background:rgba(16,24,40,.45);z-index:60;display:none;\r\n    align-items:center;justify-content:center;padding:22px}.gzt-root .mask.on{display:flex}.gzt-root .modal{background:var(--gzt-surface);border-radius:16px;padding:20px;max-width:340px;width:100%}.gzt-root .modal h3{margin:0 0 8px;font-size:16px}.gzt-root .modal p{margin:0 0 16px;font-size:13.5px;color:var(--gzt-sub);line-height:1.6}.gzt-root .modal .row{display:flex;gap:10px}.gzt-root .modal .row .btn{flex:1;min-height:44px}@media(max-width:767px){.gzt-root .form-grid{grid-template-columns:1fr}.gzt-root .stats{grid-template-columns:repeat(2,1fr)}.gzt-root .cell{min-height:52px}.gzt-root .cell-n{font-size:12px}.gzt-root .brand{font-size:15px}.gzt-root .sync{font-size:11px;padding:4px 8px}.gzt-root .mnav .mtitle{font-size:15.5px}\r\n  }\r\n\nhtml[data-gzt-theme=\"dark\"] .gzt-root .tab.on{background:#e8eaed;border-color:#e8eaed;color:#17181b}\nhtml[data-gzt-theme=\"dark\"] .gzt-root .chip.on{background:#e8eaed;border-color:#e8eaed;color:#17181b}\nhtml[data-gzt-theme=\"dark\"] .gzt-root .cell{background:#20232a}\nhtml[data-gzt-theme=\"dark\"] .gzt-root .cell.out{opacity:.3}\nhtml[data-gzt-theme=\"dark\"] .gzt-root .cell.today{background:#233043;border-color:#33507a}\nhtml[data-gzt-theme=\"dark\"] .gzt-root .cell.sel{background:#26364f;border-color:var(--gzt-pri)}\nhtml[data-gzt-theme=\"dark\"] .gzt-root .ao.on{background:#20293c;border-color:#2f4570}\nhtml[data-gzt-theme=\"dark\"] .gzt-root .btn.ok{background:#1d3327;color:#7fd7a3}\nhtml[data-gzt-theme=\"dark\"] .gzt-root .btn.pri{background:var(--gzt-pri);color:#fff}\nhtml[data-gzt-theme=\"dark\"] .gzt-root .btn.ghost{background:#24272d;border-color:var(--gzt-border);color:var(--gzt-sub)}\nhtml[data-gzt-theme=\"dark\"] .gzt-root .btn{background:#24272d;color:var(--gzt-sub)}\nhtml[data-gzt-theme=\"dark\"] .gzt-root .sync{background:#24272d;color:var(--gzt-caption)}\nhtml[data-gzt-theme=\"dark\"] .gzt-root .st-box{background:#232529}\nhtml[data-gzt-theme=\"dark\"] .gzt-root .fest-d{background:#232529}\nhtml[data-gzt-theme=\"dark\"] .gzt-root .fest-d.hot{background:#2e2620}\nhtml[data-gzt-theme=\"dark\"] .gzt-root .card{box-shadow:0 1px 2px rgba(0,0,0,.35)}\nhtml[data-gzt-theme=\"dark\"] .gzt-root .input,html[data-gzt-theme=\"dark\"] .gzt-root input,html[data-gzt-theme=\"dark\"] .gzt-root select,html[data-gzt-theme=\"dark\"] .gzt-root textarea{background:#24272d;color:var(--gzt-text);border-color:var(--gzt-border)}\n\n.gzt-root .auto-opts{grid-template-columns:repeat(2,minmax(0,1fr))}\n.gzt-root .auto-opts .ao{min-width:0;flex-wrap:wrap;row-gap:6px}\n.gzt-root .auto-opts .ao-name{flex:0 1 auto;min-width:0}\n.gzt-root .auto-opts .ao-in{flex:1 1 56px;min-width:0;width:auto}\n.gzt-root .auto-opts .ao-in.date{flex:0 1 104px;min-width:92px;width:104px}\n.gzt-root .auto-opts .ao-ctl{flex:0 0 auto;margin-left:auto}\n.gzt-root .auto-opts select.ao-in{flex:0 0 auto;width:82px}\n@media (max-width: 880px){.gzt-root .auto-opts{grid-template-columns:minmax(0,1fr)}}\n\n.gzt-root .auto-card-h{display:flex;align-items:center;gap:8px}\n.gzt-root .auto-card-h h2{flex:0 0 auto}\n.gzt-root .auto-card-sub{margin-left:auto;min-width:0;text-align:right}\n.gzt-root .auto-collapse-btn{flex:0 0 auto;white-space:nowrap}\n.gzt-root .card-collapse-btn{flex:0 0 auto;white-space:nowrap;margin-left:auto}\n.gzt-root .auto-content{margin-top:12px}\n@media (max-width: 680px){.gzt-root .auto-card-sub{display:none}}\n\n.gzt-root .tabbar{scrollbar-width:thin;scrollbar-color:var(--gzt-border) transparent;padding-bottom:10px}\n.gzt-root .tabbar::-webkit-scrollbar{display:block;height:6px}\n.gzt-root .tabbar::-webkit-scrollbar-track{background:transparent}\n.gzt-root .tabbar::-webkit-scrollbar-thumb{background:var(--gzt-border);border-radius:3px}\n.gzt-root .tabbar::-webkit-scrollbar-thumb:hover{background:var(--gzt-caption)}\n.gzt-root .tabbar > *{flex:0 0 auto}\n\n.gzt-root{min-height:100%;overflow-y:auto}\n.gzt-root .wrap{padding-bottom:28px}\n.gzt-root .sync-line{display:inline-flex;align-items:center;gap:6px;font-size:12px;color:var(--gzt-caption);min-width:0}\n.gzt-root .sync-line > span{white-space:nowrap;overflow:hidden;text-overflow:ellipsis;max-width:280px}\n.gzt-root .sync-dot{width:7px;height:7px;border-radius:50%;background:var(--gzt-caption);flex:0 0 auto}\n.gzt-root .sync-dot.ok{background:var(--gzt-ok)}\n.gzt-root .sync-dot.warn{background:var(--gzt-warn)}\n.gzt-root .sync-dot.bad{background:var(--gzt-danger)}\n@keyframes gzt-pulse{0%,100%{opacity:1}50%{opacity:.35}}\n.gzt-root .sync-dot.warn{animation:gzt-pulse 1.8s ease-in-out infinite}\n@media (max-width: 680px){.gzt-root .sync-line > span{max-width:150px}}\n"

    /* ======================= 算法（原样搬用） ======================= */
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