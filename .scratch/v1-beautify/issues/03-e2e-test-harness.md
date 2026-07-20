# 03 — E2E 测试基建

**What to build:** 建立本项目唯一必须的测试接缝（见 spec Testing Decisions）：Playwright 驱动桌面 Chrome 跑通完整用户流程「进图 → 导出」，断言导出成功且尺寸正确。这条用例是之后所有票的验收范式——后续每张功能票的验收都在这个接缝上追加断言，而不是新开接缝。

**Blocked by:** 01 — beautify 自由画布地基

**Status:** ready-for-agent

- [ ] Playwright 安装并配置为桌面 Chrome，一条命令可本地运行
- [ ] 首条 E2E 用例：进入 beautify → 载入测试图片 → 触发导出 → 断言得到非空图片文件且尺寸与所选比例/分辨率一致
- [ ] 用例不依赖网络（测试图片为本地 fixture）
- [ ] 失败时输出足以定位问题（截图/trace）
- [ ] 运行方式写入项目脚本，README 或贡献说明提及
