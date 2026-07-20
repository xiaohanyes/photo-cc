# 02 — 画布缩放与移动工具移植

**What to build:** 把远程的画布视图工具移植到新架构：用户可缩放画布视图（工具按钮 + 快捷操作，如 Ctrl+滚轮）、平移画布（抓手工具或空格拖拽）、一键回到适配窗口；远程还修复了图片尺寸手柄逻辑，核对本地现状后按需吸收。视图缩放/平移是**编辑视口状态**，不属于项目数据（不入 undo、不入持久化、不影响导出）。

远程参考实现：`git diff ab7998a..origin/main -- src/components/Canvas.tsx src/components/FloatingActions.tsx`（提交 f1833bc）。注意本地 Canvas 已有 scale 自适应逻辑（ResizeObserver fit），移植时视图缩放要与它协调（fit 作为 100%/复位基准）。UI 字符串 i18n、样式走 token。

**Blocked by:** None — can start immediately.

**Status:** ready-for-agent

- [ ] 画布可缩放（按钮 ± 与 Ctrl+滚轮），有当前百分比显示，可一键复位适配
- [ ] 画布可平移（空格+拖拽或抓手），复位同时归位
- [ ] 缩放/平移不进 undo 栈、不持久化、不影响导出结果
- [ ] 图片尺寸手柄与远程修复对齐（若本地已无此 bug，票内注明验证结论）
- [ ] `npm run build` 与 `npm run test:e2e` 通过
