# 月度排期台（dsh-gongzuotai）

> **说明**：排期规则、品牌物料节奏、工作区映射等为作者个人定制，供参考。

DSH 左侧栏常驻面板「工作台」：日历月视图 + 分类型排期 + 自动排期引擎。界面按原《月度排期台》单文件页面复刻，配色跟随宿主深浅主题。

## 目录

```
bundle/                 可安装的插件包（node_modules 软链到这里）
  lib/client.js         浏览器端产物（构建生成，别手改）
  lib/index.mjs         宿主端：本机数据读写路由 /dsh-gongzuotai/data
  build/                源码：algo.js 算法、client.template.js 界面、build.mjs 构建
  locale/ docs/ icon.svg cordis.patch.yml
docs/                   设计说明
```

## 构建

```bash
cd bundle
node build/build.mjs          # 改完 build/ 里的源码后重建 lib/client.js
node build/verify-rest.js 2026 2027   # 只读自检：休息日排布 + 排期落点
```

## 排期口径

- 一周六天制，没有法定节假日概念；每月 6 天休息，按周六日连休排布，具体日子按月调整。
- 元旦、清明、端午、中秋各 +1 天；五一 +2 天；十一 +3 天；春节跟国家法定假期（默认 8 天，见 `SPRING_FESTIVAL_DAYS`）。
- 1/4/7/10 月有世家商务会，月初 1–7 号全上班，法定假也不休（十一长假照放）。
- 世家商务会前一个月（12/3/6/9）末周上班，6 天休息往前排成整对连休。
- 世家商务会：月初第一个周的第一周周三（或周四）；十一所在月放到第二周。
- 住德店东会：6 月与次年 1 月中旬周三（待业务确认）。

## 数据

排期数据只存本机 `data.json`（工作台目录下），**不进仓库**；界面读不到本机文件时退回浏览器 localStorage。

## 版本

按 tag 走，每个版本对应一次功能变更，不再只看提交哈希。

- **v0.5.0**（当前）
  - 新增「导入排期」：选择另一台机器导出的 JSON 导入，按 id 或「日期+名称」去重合并；导入前弹窗确认新增/覆盖数量。
  - 导出 JSON 备份带上格式标识（format/version/exportedAt/count），跨机器可识别。
- **v0.4.4**
  - 路径可移植化：数据目录不再写死 H:/DSH/space/工作台，改用 ~/.dsh/gongzuotai（本机老数据仍沿用原目录）；插件自身路径从文件位置推导，任意目录安装都能用。
  - 安装版（无 git 仓库）点同步时给出明确提示，不再报 spawnSync ENOENT。
- **v0.4.3**
  - 发布到 npm 与 DSH 社区索引：去掉 private、补 repository/homepage/bugs/keywords/license、新增 180×180 位图图标。
  - 插件介绍改为中性描述，保留「排期规则为作者个人定制，供参考」说明。
- **v0.4.2**
  - 插件介绍文案（package description、中英文 locale、DETAIL.md）改为说明实际功能，并注明排期规则为作者个人定制、供参考。
- **v0.4.1**
  - `engines.dsh` 只保留最低版本 `>=0.1.5-rc.1`，去掉上限 `<0.4.0-0`，今后宿主升级不会因上限被挡。
- **v0.4.0**
  - 新增「同步上游」：面板底栏按钮从 GitHub 拉取最新代码，自动用宿主 node 重建 `lib/client.js`，并提示重启 DSH 生效。
  - 只快进不合并（`git pull --ff-only`），有未提交改动时拒绝同步；本机数据文件在 .gitignore 内，拉取不会覆盖。
  - 底栏实时显示上游状态：已是最新 / 落后几个提交 / 有未提交改动 / 上游不可用。
- **v0.3.3**
  - 构建脚本不再依赖已删除的排期台 HTML 母版（`H:\wb` 已不存在），缺失时沿用 `css.generated.css`，模板与算法改动照常可构建。
  - 推送总开关同时认 `enable` 与 `enabled`，此前写 `enable: false` 关不掉定时推送。
  - 已交付行只留高亮的「已完成」按钮，点击仍可撤回为待策划，隐去编辑与删除。
- **v0.3.2** 及更早：见 git 历史（`git log --oneline`）。
