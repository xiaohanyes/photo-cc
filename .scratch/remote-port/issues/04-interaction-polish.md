# 04 — 交互打磨包移植

**What to build:** 把远程的四个交互改进移植到新架构：① 一键散落逻辑升级——画布无图时把素材库图片随机摆放上画布，画布有图时只随机化已有图的位置与旋转角度；② 素材面板支持删除未被任何槽位/画布引用的照片素材；③ 顶栏自动保存状态标识（保存中/已保存）；④ 滑动条拖拽的保存时机为松开左键——核对本地 transaction 机制（beginTransaction/endTransaction）是否已覆盖此语义，已覆盖则票内注明验证结论即可。

远程参考实现：`git diff ab7998a..origin/main -- src/components/PhotoPanel.tsx src/components/Toolbar.tsx src/store/project.ts`（提交 3f6d985、b1e5cf4）。UI 字符串 i18n、样式走 token；散落属 collage 场景功能（beautify 隐藏散落按钮的现状保留）。

**Blocked by:** None — can start immediately.

**Status:** ready-for-agent

- [ ] 散落：空画布随机摆放素材；有图时仅随机化位置与旋转，不重建列表
- [ ] 未引用素材可删除（被引用的给出禁删或提示），操作可撤销
- [ ] 顶栏自动保存标识随保存周期变化，双语
- [ ] 滑条保存时机语义与远程一致（或注明本地 transaction 已等效）
- [ ] `npm run build` 与 `npm run test:e2e` 通过
