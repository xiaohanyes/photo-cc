import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { test, expect, type Download } from '@playwright/test';

const FIXTURE = fileURLToPath(new URL('./fixtures/sample-320x240.png', import.meta.url));

/** 从 PNG 二进制解析 IHDR 中的宽高（字节 16-23，大端）。 */
function pngSize(buf: Buffer): { width: number; height: number } {
  const signature = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
  expect(buf.subarray(0, 8).equals(signature), 'downloaded file should be a PNG').toBe(true);
  return { width: buf.readUInt32BE(16), height: buf.readUInt32BE(20) };
}

async function downloadToBuffer(download: Download): Promise<Buffer> {
  const path = await download.path();
  return readFileSync(path);
}

// 核心用户流程：进入 beautify → 载入本地 fixture 图片 → 导出 →
// 断言拿到非空 PNG 且尺寸与所选比例/分辨率一致。
// 这是本仓库唯一必须的测试接缝，后续功能票在此基础上追加断言。
test('beautify: load image and export PNG with correct dimensions', async ({ page }) => {
  await page.goto('/');

  // 首页（locale 固定 en-US，i18n 跟随浏览器语言 → 英文文案）
  await expect(page.getByRole('heading', { name: 'Photo CC' })).toBeVisible();

  // 进入单图美化
  await page.locator('.home-card', { hasText: 'Beautify' }).click();

  // 编辑器就绪：照片面板出现
  const photoPanel = page.locator('.photo-panel');
  await expect(photoPanel).toBeVisible();

  // 通过隐藏的文件 input 载入本地 fixture（不依赖网络）
  await photoPanel.locator('input[type="file"]').setInputFiles(FIXTURE);

  // 图片已进入素材列表并渲染到画布
  await expect(photoPanel.locator('.photo-thumb img')).toHaveCount(1);
  await expect(page.locator('.canvas-area img').first()).toBeVisible();

  // 打开导出对话框
  await page.locator('.toolbar').getByRole('button', { name: 'Export Image' }).click();
  const modal = page.locator('.modal');
  await expect(modal).toBeVisible();

  // 默认比例「自动」（ticket 04）：跟随首图 320×240 → 4:3；
  // 选 1080（短边）分辨率 → 预期输出 1440 × 1080
  await expect(modal.locator('.export-current-ratio')).toHaveText(/Auto/i);
  await modal
    .locator('.panel-field', { hasText: 'Resolution' })
    .locator('select')
    .selectOption('1080');
  await expect(modal.locator('.export-size-preview')).toContainText('1440 × 1080');

  // 触发导出并捕获下载
  const downloadPromise = page.waitForEvent('download');
  await modal.locator('.export-actions .btn-primary').click();
  const download = await downloadPromise;

  // 文件名与内容断言：非空 PNG，尺寸与所选比例/分辨率一致
  expect(download.suggestedFilename()).toMatch(/^photo-cc-.+\.png$/);
  const buf = await downloadToBuffer(download);
  expect(buf.length).toBeGreaterThan(0);
  expect(pngSize(buf)).toEqual({ width: 1440, height: 1080 });

  // 导出成功后对话框关闭
  await expect(modal).toBeHidden();
});
