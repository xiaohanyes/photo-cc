# 08 — 多图画布

**What to build:** beautify 画布支持 1..N 张图：已有一张图后继续拖入/粘贴/点击添加，新图以自由摆放方式落到画布（不覆盖首图的居中布局），每张图可独立拖动、缩放、旋转、调整层级与效果。画布上有两张以上图片时图层面板出现，可点选与拖拽排序。

**Blocked by:** 01 — beautify 自由画布地基

**Status:** resolved

- [x] 追加进图落到画布合理位置（不与已有图完全重叠），可自由拖动/缩放/旋转 —— 新增 `findLandingSpot`（store）：以画布中心为基准按 6% 步长对角阶梯落点、越界回折，中心距容差 4% 判定占位（比原点判定更能挡住"小图正压大图"）；`addPhotoAsset`（拖入/粘贴）与 `addFreeItem`（面板点击添加，无显式落点时）共用。拖动/缩放/旋转沿用 Ticket 01 引擎，验证通过
- [x] 每张图独立选中，效果与变换互不影响 —— 验证通过：选中走 `onSelectFreeItem` → SlotInspectorPanel(mode="free")，效果/变换均为 FreePlacementItem 逐项字段（adjustment/borderOverride/shadowOverride/cornerRadiusOverride），`updateFreeItem` 按 id 更新
- [x] ≥2 张图时图层面板出现，单图时隐藏；面板可选中与调整层级 —— 验证通过：App.tsx `showLayerPanel` 按 beautify <2 图隐藏（Ticket 01）；LayerPanel 支持点选与拖拽排序（zIndex 重排）
- [x] Delete 键删除选中图；删至一张时回到单图形态，图层面板隐藏 —— 验证通过：App.tsx 键盘分支对 `selection.kind === 'free'` 调 `removeFreeItem`，删至 1 张后 `showLayerPanel` 随 items 数自动隐藏
- [x] 撤销/重做覆盖增删图与摆放操作；导出与预览一致 —— 验证通过：add/remove/updateFreeItem 均 `pushUndo`，拖拽经 begin/endTransaction 合并为单步；导出走同一 DOM 渲染路径（modern-screenshot），free items 与预览同源
