import { existsSync } from 'node:fs';
import { homedir } from 'node:os';
import path from 'node:path';
import { defineConfig, devices } from '@playwright/test';

// 无 root 环境的兜底：若曾用 `apt-get download + dpkg -x` 把 chromium 缺失的
// 系统库（libnss3/libnspr4/libasound2）解到 ~/.cache/pw-sysdeps，则自动挂上。
// 正常安装过 `npx playwright install-deps chromium` 的机器上此目录不存在，等于 no-op。
const localSysdeps = path.join(homedir(), '.cache/pw-sysdeps/usr/lib/x86_64-linux-gnu');
if (existsSync(localSysdeps)) {
  process.env.LD_LIBRARY_PATH = process.env.LD_LIBRARY_PATH
    ? `${process.env.LD_LIBRARY_PATH}:${localSysdeps}`
    : localSysdeps;
}

// E2E 测试基建（spec Testing Decisions：Playwright 驱动桌面 Chrome 是唯一必须的接缝）。
// webServer 自动起 vite dev；本地复用已在跑的 dev server，CI 下强制新起。
// port 01: 端口可用 E2E_PORT 覆盖 — worktree 与主检出并行跑测试时互不串台
// （复用逻辑按 URL 命中，5173 上若是别的检出的 dev server 会测错代码）。
const PORT = Number(process.env.E2E_PORT ?? 5173);

export default defineConfig({
  testDir: './e2e',
  timeout: 60_000,
  expect: { timeout: 10_000 },
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 2 : 0,
  reporter: [['list'], ['html', { open: 'never' }]],
  use: {
    baseURL: `http://localhost:${PORT}`,
    // 界面默认跟随浏览器语言；固定 locale 让文案选择器确定为英文
    locale: 'en-US',
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure',
  },
  projects: [
    {
      name: 'chromium',
      use: { ...devices['Desktop Chrome'] },
    },
  ],
  webServer: {
    command: `npm run dev -- --port ${PORT} --strictPort`,
    url: `http://localhost:${PORT}`,
    reuseExistingServer: !process.env.CI,
    timeout: 60_000,
  },
});
