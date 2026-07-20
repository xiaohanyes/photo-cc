# 03 — 图层管理增强移植

**What to build:** 把远程的图层系统增强移植到新架构：文字覆盖层进入图层面板（与图片统一排序管理）、图层面板与画布的选中状态双向同步（点画布选图层、点图层选画布元素）、完善拖拽排序逻辑。远程为此建了 `src/types/layer.ts`（149 行统一图层抽象），评估后决定吸收该抽象还是用更薄的方式实现同等行为——以最小改动满足验收为准。

远程参考实现：`git show origin/main:src/types/layer.ts`、`git diff ab7998a..origin/main -- src/components/LayerPanel.tsx src/App.tsx`（提交 63462d8、f1833bc）。注意与本地现状融合：beautify 场景 <2 元素隐藏面板的规则保留（文字层计入元素数规则自定并在票内注明）；UI 字符串 i18n、样式走 token。

**Blocked by:** 02 — 画布缩放与移动工具移植（同为 Canvas/选中系统重改动）

**Status:** ready-for-agent

- [ ] 文字覆盖层出现在图层面板，与图片统一排序、可拖拽调层级
- [ ] 画布选中 ↔ 图层面板选中双向同步
- [ ] beautify 面板显隐规则与现有行为兼容
- [ ] collage 场景（含 free 模式）不回退
- [ ] `npm run build` 与 `npm run test:e2e` 通过
