# 02 — 画布缩放与移动工具移植

**What to build:** 把远程的画布视图工具移植到新架构：用户可缩放画布视图（工具按钮 + 快捷操作，如 Ctrl+滚轮）、平移画布（抓手工具或空格拖拽）、一键回到适配窗口；远程还修复了图片尺寸手柄逻辑，核对本地现状后按需吸收。视图缩放/平移是**编辑视口状态**，不属于项目数据（不入 undo、不入持久化、不影响导出）。

远程参考实现：`git diff ab7998a..origin/main -- src/components/Canvas.tsx src/components/FloatingActions.tsx`（提交 f1833bc）。注意本地 Canvas 已有 scale 自适应逻辑（ResizeObserver fit），移植时视图缩放要与它协调（fit 作为 100%/复位基准）。UI 字符串 i18n、样式走 token。

**Blocked by:** None — can start immediately.

**Status:** resolved

- [x] 画布可缩放（按钮 ± 与 Ctrl+滚轮），有当前百分比显示，可一键复位适配
- [x] 画布可平移（空格+拖拽或抓手），复位同时归位
- [x] 缩放/平移不进 undo 栈、不持久化、不影响导出结果
- [x] 图片尺寸手柄与远程修复对齐（若本地已无此 bug，票内注明验证结论）
- [x] `npm run build` 与 `npm run test:e2e` 通过

## 实现记录

- 视图状态（userZoom/panOffset/handTool）全部为 Canvas 组件本地 React state，不接触 Zustand store，天然不进 undo/持久化；导出走 `.canvas-viewport` 逻辑尺寸且 exporter 已有 `transform: 'none'` override，平移 translate 加在其父级 `.canvas-scaled-box` 上，导出路径未受影响（E2E 导出断言 1440×1080 通过验证）。
- 缩放以现有 ResizeObserver fit 为 100% 基准（effScale = fitScale × userZoom），画布比例变化时视图自动复位到适配；Ctrl/Cmd+滚轮以光标为中心缩放（native wheel 监听 passive:false）。
- 平移：抓手工具（H 或工具条按钮切换）或按住空格拖拽，wrapper 捕获阶段拦截避免触发元素拖拽；百分比按钮点击复位缩放+平移。
- 图片尺寸手柄：本地确认仍存在远程修复前的 bug（四角均按 SE 角逻辑增长、上/左边缘方向反）——已按远程 f1833bc 移植 per-handle 锚定逻辑（scale-nw/ne/sw/se/top/bottom/left/right）。
- 远程的「缩放工具 Z（按住左键左右滑动缩放）」未移植：验收项未要求，Ctrl+滚轮 + ± 按钮已覆盖该交互。
