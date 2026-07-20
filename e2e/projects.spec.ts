import { fileURLToPath } from 'node:url';
import { test, expect, type Page } from '@playwright/test';

const FIXTURE = fileURLToPath(new URL('./fixtures/sample-320x240.png', import.meta.url));

// port 01: 多项目管理 — 首页列表、进出项目、重命名同步、IndexedDB 持久化（含旧 key 迁移）。

/** 从首页进入 beautify 并载入 fixture 图片（画布出现图片即编辑器就绪）。 */
async function createBeautifyProject(page: Page) {
  await page.locator('.home-card', { hasText: 'Beautify' }).click();
  const photoPanel = page.locator('.photo-panel');
  await expect(photoPanel).toBeVisible();
  await photoPanel.locator('input[type="file"]').setInputFiles(FIXTURE);
  await expect(page.locator('.canvas-area img').first()).toBeVisible();
}

test('project list: create, go home, reopen, rename syncs, survives reload', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByRole('heading', { name: 'Photo CC' })).toBeVisible();

  // 首访无项目：列表区块不渲染
  await expect(page.locator('.project-list')).toHaveCount(0);

  // 新建项目走双场景入口
  await createBeautifyProject(page);

  // 编辑器顶栏重命名当前项目
  await page.locator('button.toolbar-title').click();
  await page.locator('.toolbar-title-input').fill('My Screenshot');
  await page.locator('.toolbar-title-input').press('Enter');
  await expect(page.locator('button.toolbar-title')).toHaveText('My Screenshot');

  // 返回首页：项目入列表，名称同步，含创建日期与打开/删除按钮
  await page.locator('button.toolbar-back').click();
  const card = page.locator('.project-card', { hasText: 'My Screenshot' });
  await expect(card).toBeVisible();
  await expect(card.locator('.project-card-date')).not.toBeEmpty();

  // 刷新后列表与内容完整恢复（IndexedDB）
  await page.reload();
  await expect(page.locator('.project-card', { hasText: 'My Screenshot' })).toBeVisible();

  // 点卡片恢复项目进编辑器：图片与名称都在
  await page.locator('.project-card', { hasText: 'My Screenshot' }).click();
  await expect(page.locator('.canvas-area img').first()).toBeVisible();
  await expect(page.locator('button.toolbar-title')).toHaveText('My Screenshot');

  // 列表内重命名 + 删除
  await page.locator('button.toolbar-back').click();
  await page.locator('.project-card-name', { hasText: 'My Screenshot' }).click();
  await page.locator('.project-card-name-input').fill('Renamed');
  await page.locator('.project-card-name-input').press('Enter');
  await expect(page.locator('.project-card', { hasText: 'Renamed' })).toBeVisible();

  page.on('dialog', (d) => d.accept());
  await page.locator('.project-card', { hasText: 'Renamed' }).locator('.btn-danger').click();
  await expect(page.locator('.project-list')).toHaveCount(0);
});

test('migration: legacy single-project key becomes a list entry, nothing lost', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByRole('heading', { name: 'Photo CC' })).toBeVisible();

  // 直接向 IndexedDB 写入旧版单项目存储（key 'current'，无 name 字段）
  await page.evaluate(async () => {
    const openDB = () =>
      new Promise<IDBDatabase>((resolve, reject) => {
        const req = indexedDB.open('photo-cc', 1);
        req.onupgradeneeded = () => {
          if (!req.result.objectStoreNames.contains('projects')) {
            req.result.createObjectStore('projects');
          }
        };
        req.onsuccess = () => resolve(req.result);
        req.onerror = () => reject(req.error);
      });
    const db = await openDB();
    const legacy = {
      id: 'legacy00-0000-0000-0000-000000000000',
      scene: 'collage',
      mode: 'grid',
      layoutId: 'single',
      styleId: 'minimal',
      customBackground: null,
      slots: [],
      freePlacementItems: [],
      textOverlays: [],
      photoAssets: [],
      canvasSize: { width: 1280, height: 720 },
      exportConfig: { aspectRatio: '16:9', resolution: '2048', format: 'png', quality: 1 },
      createdAt: Date.now(),
      updatedAt: Date.now(),
    };
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction('projects', 'readwrite');
      tx.objectStore('projects').put(legacy, 'current');
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  });

  // 重新加载：启动迁移把旧项目搬进列表（默认名 "Project <id前8位>"）
  await page.reload();
  const card = page.locator('.project-card', { hasText: 'legacy00' });
  await expect(card).toBeVisible();

  // 打开迁移后的项目正常进编辑器
  await card.click();
  await expect(page.locator('.toolbar')).toBeVisible();
  await expect(page.locator('button.toolbar-title')).toContainText('legacy00');
});
