# 04 — 交互打磨包移植

**What to build:** 把远程的四个交互改进移植到新架构：① 一键散落逻辑升级——画布无图时把素材库图片随机摆放上画布，画布有图时只随机化已有图的位置与旋转角度；② 素材面板支持删除未被任何槽位/画布引用的照片素材；③ 顶栏自动保存状态标识（保存中/已保存）；④ 滑动条拖拽的保存时机为松开左键——核对本地 transaction 机制（beginTransaction/endTransaction）是否已覆盖此语义，已覆盖则票内注明验证结论即可。

远程参考实现：`git diff ab7998a..origin/main -- src/components/PhotoPanel.tsx src/components/Toolbar.tsx src/store/project.ts`（提交 3f6d985、b1e5cf4）。UI 字符串 i18n、样式走 token；散落属 collage 场景功能（beautify 隐藏散落按钮的现状保留）。

**Blocked by:** None — can start immediately.

**Status:** resolved

- [x] 散落：空画布随机摆放素材；有图时仅随机化位置与旋转，不重建列表
- [x] 未引用素材可删除（被引用的给出禁删或提示），操作可撤销
- [x] 顶栏自动保存标识随保存周期变化，双语
- [x] 滑条保存时机语义与远程一致（或注明本地 transaction 已等效）
- [x] `npm run build` 与 `npm run test:e2e` 通过

## 移植记录（port 04）

- 散落：`scatterAllPhotos` 分支化——`freePlacementItems` 非空时仅对每个已有 item 重掷 x/y/rotation（保留 id/尺寸/效果/zIndex，撤销与选中态连贯）；为空时按素材库重建（含白边/阴影/圆角默认效果）。beautify 隐藏散落按钮的现状未动（PhotoPanel 仍以 `scene === 'collage'` 判定）。
- 未引用素材删除：「已引用」同时检查 `slots` 与 `freePlacementItems`；未引用的缩略图 hover 出删除按钮，已引用的隐藏按钮并以 tooltip 提示；store 端 `deletePhotoAsset` 二次校验引用后 `pushUndo`，可撤销。
- 自动保存标识：store 新增 `saveStatus`（unsaved → 500ms debounce → saving → saved，失败回 unsaved），由底部 IndexedDB 订阅驱动；Toolbar 标题旁挂徽标，i18n 双语（键注释 // port 04），样式全 token。
- 滑条保存时机核对结论：本地 transaction 机制已存在但未覆盖所有滑条——Canvas 拖拽与 CanvasSizeDialog 内边距滑条已包 begin/endTransaction，SlotInspectorPanel 共用 Slider 与 ExportDialog 质量滑条原先缺失，本票补齐（onPointerDown/Up/Cancel）。等效性：撤销粒度=一次拖拽一步；IndexedDB 写入本就走 500ms debounce，松开后才落盘，与远程「松开左键保存」语义一致。
