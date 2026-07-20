# 03 — E2E 测试基建

**What to build:** 建立本项目唯一必须的测试接缝（见 spec Testing Decisions）：Playwright 驱动桌面 Chrome 跑通完整用户流程「进图 → 导出」，断言导出成功且尺寸正确。这条用例是之后所有票的验收范式——后续每张功能票的验收都在这个接缝上追加断言，而不是新开接缝。

**Blocked by:** 01 — beautify 自由画布地基

**Status:** resolved

- [x] Playwright 安装并配置为桌面 Chrome，一条命令可本地运行
- [x] 首条 E2E 用例：进入 beautify → 载入测试图片 → 触发导出 → 断言得到非空图片文件且尺寸与所选比例/分辨率一致
- [x] 用例不依赖网络（测试图片为本地 fixture）
- [x] 失败时输出足以定位问题（截图/trace）
- [x] 运行方式写入项目脚本，README 或贡献说明提及

> 实现备注：Playwright 1.61 + chromium，webServer 自动起 vite（本地复用已跑的 dev server）；locale 固定 en-US 使文案选择器确定；trace retain-on-failure + 失败截图；`npm run test:e2e` 一条命令运行；无 root 环境的系统库兜底见 playwright.config.ts 注释。README 尚不存在（属 M5 发布票），运行方式已写入 npm scripts，README 建立时补记。断言已随 Ticket 04 的「自动」比例更新（320×240 fixture → 4:3 → 1440×1080）。
