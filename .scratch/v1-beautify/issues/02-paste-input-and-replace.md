# 02 — 粘贴进图与换图保效果

**What to build:** 用户截图后（系统/微信/QQ 截图工具），在 beautify 编辑器里按 Ctrl+V，截图直接落入画布（行为与拖放进图一致：首图居中，后续图自由摆放）。替换画布上某张图片时，该图已设置的效果参数（圆角/阴影/描边等逐图属性）保留不重置，方便批量出同风格的图。

**Blocked by:** 01 — beautify 自由画布地基

**Status:** resolved

- [x] 编辑器内 Ctrl+V 粘贴剪贴板图片，落入画布
- [x] 首页（未进图状态）粘贴同样有效：直接进入 beautify 并落图
- [x] 在文本输入框聚焦时粘贴不劫持（正常粘贴文字）
- [x] 替换某张图片后，该图的逐图效果参数保持不变
- [x] 粘贴非图片内容时无报错、无副作用

**实现备注（2026-07-20）：**

- 粘贴监听挂在 App.tsx（document `paste` 事件），home 与 editor 两个 phase 生效；INPUT/TEXTAREA/SELECT/contentEditable 聚焦时直接放行浏览器默认行为，剪贴板无图片文件时不 preventDefault、零副作用。落图复用 `addPhotoAsset`（Ticket 01 的 beautify 自动落图：首图居中 hero，后续 30% 宽自由摆放）。
- 替换入口：图片选中后 SlotInspectorPanel（free 模式）新增「替换图片」按钮，走新 store action `replaceFreeItemWithAsset`（注册素材 + 换图合并为一次 undo）。逐图效果覆写 borderOverride / shadowOverride / cornerRadiusOverride 原样保留。
- **有意行为**：替换时 adjustment（panX/panY/zoom 及亮度对比度等色彩微调）重置为默认——这些参数绑定旧图像素，套到新图上通常是错的；与既有 `replaceFreeItemPhoto` 语义一致。
