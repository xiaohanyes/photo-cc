# 01 — 项目管理移植

**What to build:** 把远程的多项目管理移植到新架构：应用支持多个项目并存——首页出现「我的项目」列表（卡片式、分页、显示创建日期、可重命名、可删除），点击卡片进入对应项目编辑，新建走现有双场景入口；项目各自独立持久化到 IndexedDB，关浏览器后列表与内容完整恢复；编辑器顶栏可修改当前项目名称。

远程参考实现：`git show origin/main:src/components/ProjectList.tsx`、`git diff ab7998a..origin/main -- src/engine/persistence.ts src/store/project.ts src/App.tsx`（提交 53d91f1、1289f33、9490adc、63462d8 的项目管理部分）。移植语义而非代码文本：所有 UI 字符串走 i18n（zh/en 双字典）、样式用深色 design token 重写、与现有 Scene 双入口首页融合（列表与双场景入口共存的布局自行设计，简单清晰优先）。

**Blocked by:** None — can start immediately.

**Status:** ready-for-agent

- [ ] 首页展示项目列表：卡片、分页、创建日期、重命名、删除，均双语
- [ ] 点卡片恢复对应项目进编辑器；新建项目走现有双场景入口且入列表
- [ ] IndexedDB 多项目持久化（含从旧单项目存储的迁移，不丢用户现有项目）
- [ ] 编辑器内可改项目名，列表同步
- [ ] `.pcc` 导入导出仍工作；`npm run build` 与 `npm run test:e2e` 通过（E2E 若因首页结构变化受影响，同票修断言）
