// 背景库数据（ticket 06）：纯色色板 / 线性渐变 / 弥散渐变（mesh）。
// 全部为纯 CSS 值，经 setCustomBackground 落到画布 `background`，
// modern-screenshot DOM 截图可完整捕获，导出与预览天然一致。
// 名称为中文，英文名走 i18n 的 DATA_EN 映射表。

export interface BackgroundPreset {
  name: string;
  value: string;
}

// ── 纯色精选 24 色：中性 / 暖粉 / 冷调 / 浓彩，各 6 色 ──
export const SOLID_COLORS: string[] = [
  '#ffffff', '#f4f4f5', '#d4d4d8', '#71717a', '#27272a', '#09090b',
  '#fff7ed', '#fef3c7', '#fee2e2', '#ffe4e6', '#fce7f3', '#f5d0fe',
  '#ede9fe', '#e0e7ff', '#dbeafe', '#cffafe', '#d1fae5', '#ecfccb',
  '#f43f5e', '#f97316', '#10b981', '#0284c7', '#6366f1', '#1e1b4b',
];

// ── 线性渐变 20 个（前 12 个为既有预设） ──
export const LINEAR_GRADIENTS: BackgroundPreset[] = [
  { name: '日落', value: 'linear-gradient(135deg, #ff9a9e 0%, #fad0c4 50%, #ffecd2 100%)' },
  { name: '海洋', value: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)' },
  { name: '森林', value: 'linear-gradient(135deg, #d4fc79 0%, #96e6a1 100%)' },
  { name: '薰衣草', value: 'linear-gradient(135deg, #c2e9fb 0%, #a1c4fd 100%)' },
  { name: '蜜桃', value: 'linear-gradient(135deg, #ffecd2 0%, #fcb69f 100%)' },
  { name: '薄荷', value: 'linear-gradient(135deg, #84fab0 0%, #8fd3f4 100%)' },
  { name: '玫瑰金', value: 'linear-gradient(135deg, #ee9ca7 0%, #ffdde1 100%)' },
  { name: '深紫', value: 'linear-gradient(135deg, #2af598 0%, #009efd 100%)' },
  { name: '暖阳', value: 'linear-gradient(135deg, #f6d365 0%, #fda085 100%)' },
  { name: '星辰', value: 'linear-gradient(135deg, #1e3c72 0%, #2a5298 50%, #7367f0 100%)' },
  { name: '奶茶', value: 'linear-gradient(135deg, #e6d7c7 0%, #d4b5a0 50%, #b8956a 100%)' },
  { name: '极光', value: 'linear-gradient(135deg, #00c6ff 0%, #0072ff 50%, #ad00ff 100%)' },
  { name: '晨雾', value: 'linear-gradient(135deg, #e6e9f0 0%, #eef1f5 100%)' },
  { name: '樱花', value: 'linear-gradient(135deg, #fbc2eb 0%, #a6c1ee 100%)' },
  { name: '珊瑚', value: 'linear-gradient(135deg, #ff9966 0%, #ff5e62 100%)' },
  { name: '黄昏', value: 'linear-gradient(135deg, #355c7d 0%, #6c5b7b 50%, #c06c84 100%)' },
  { name: '熔岩', value: 'linear-gradient(135deg, #f83600 0%, #f9d423 100%)' },
  { name: '北极', value: 'linear-gradient(135deg, #74ebd5 0%, #9face6 100%)' },
  { name: '石墨', value: 'linear-gradient(135deg, #232526 0%, #414345 100%)' },
  { name: '午夜', value: 'linear-gradient(135deg, #0f2027 0%, #203a43 50%, #2c5364 100%)' },
];

// ── 弥散渐变 20 个：多层 radial-gradient 叠加出 mesh 效果，
//    最后一层为不透明 linear-gradient 打底（background 简写要求色底在末层） ──
export const MESH_GRADIENTS: BackgroundPreset[] = [
  {
    name: '云霞',
    value:
      'radial-gradient(at 15% 25%, rgba(255, 179, 193, 0.8) 0%, transparent 55%), radial-gradient(at 82% 12%, rgba(255, 214, 165, 0.72) 0%, transparent 55%), radial-gradient(at 78% 82%, rgba(214, 188, 250, 0.68) 0%, transparent 60%), radial-gradient(at 12% 85%, rgba(255, 201, 222, 0.66) 0%, transparent 55%), linear-gradient(120deg, #fff5f6 0%, #fde8ef 100%)',
  },
  {
    name: '蜜桃汽水',
    value:
      'radial-gradient(at 20% 20%, rgba(255, 181, 167, 0.85) 0%, transparent 55%), radial-gradient(at 80% 25%, rgba(252, 213, 206, 0.72) 0%, transparent 55%), radial-gradient(at 70% 80%, rgba(248, 173, 157, 0.75) 0%, transparent 60%), radial-gradient(at 15% 75%, rgba(255, 229, 217, 0.8) 0%, transparent 55%), linear-gradient(135deg, #fff0eb 0%, #ffe8e0 100%)',
  },
  {
    name: '青屿',
    value:
      'radial-gradient(at 20% 25%, rgba(153, 226, 208, 0.77) 0%, transparent 55%), radial-gradient(at 80% 20%, rgba(168, 218, 220, 0.72) 0%, transparent 55%), radial-gradient(at 75% 80%, rgba(131, 197, 190, 0.7) 0%, transparent 60%), radial-gradient(at 20% 80%, rgba(216, 243, 220, 0.72) 0%, transparent 55%), linear-gradient(135deg, #f0fbf7 0%, #e4f6f0 100%)',
  },
  {
    name: '香芋',
    value:
      'radial-gradient(at 20% 20%, rgba(196, 181, 253, 0.7) 0%, transparent 55%), radial-gradient(at 80% 25%, rgba(221, 214, 254, 0.8) 0%, transparent 55%), radial-gradient(at 70% 80%, rgba(165, 180, 252, 0.55) 0%, transparent 60%), radial-gradient(at 20% 80%, rgba(233, 213, 255, 0.8) 0%, transparent 55%), linear-gradient(135deg, #f5f3ff 0%, #ede9fe 100%)',
  },
  {
    name: '极地',
    value:
      'radial-gradient(at 20% 20%, rgba(186, 230, 253, 0.9) 0%, transparent 55%), radial-gradient(at 80% 25%, rgba(224, 242, 254, 0.85) 0%, transparent 55%), radial-gradient(at 70% 80%, rgba(147, 197, 253, 0.6) 0%, transparent 60%), radial-gradient(at 25% 80%, rgba(207, 250, 254, 0.85) 0%, transparent 55%), linear-gradient(135deg, #f0f9ff 0%, #e0f2fe 100%)',
  },
  {
    name: '春日',
    value:
      'radial-gradient(at 18% 25%, rgba(217, 249, 157, 0.8) 0%, transparent 55%), radial-gradient(at 80% 20%, rgba(187, 247, 208, 0.85) 0%, transparent 55%), radial-gradient(at 75% 80%, rgba(254, 240, 138, 0.6) 0%, transparent 60%), radial-gradient(at 20% 80%, rgba(167, 243, 208, 0.7) 0%, transparent 55%), linear-gradient(135deg, #f7fee7 0%, #ecfdf5 100%)',
  },
  {
    name: '柑橘',
    value:
      'radial-gradient(at 20% 25%, rgba(253, 186, 116, 0.75) 0%, transparent 55%), radial-gradient(at 80% 20%, rgba(254, 215, 170, 0.8) 0%, transparent 55%), radial-gradient(at 75% 80%, rgba(252, 211, 77, 0.55) 0%, transparent 60%), radial-gradient(at 20% 80%, rgba(254, 240, 138, 0.7) 0%, transparent 55%), linear-gradient(135deg, #fff7ed 0%, #fefce8 100%)',
  },
  {
    name: '糖果',
    value:
      'radial-gradient(at 15% 20%, rgba(249, 168, 212, 0.7) 0%, transparent 55%), radial-gradient(at 82% 18%, rgba(147, 197, 253, 0.65) 0%, transparent 55%), radial-gradient(at 75% 82%, rgba(253, 224, 71, 0.45) 0%, transparent 60%), radial-gradient(at 18% 80%, rgba(196, 181, 253, 0.6) 0%, transparent 55%), linear-gradient(135deg, #fdf4ff 0%, #eff6ff 100%)',
  },
  {
    name: '薄雾',
    value:
      'radial-gradient(at 20% 25%, rgba(203, 213, 225, 0.8) 0%, transparent 55%), radial-gradient(at 80% 20%, rgba(226, 232, 240, 0.9) 0%, transparent 55%), radial-gradient(at 75% 80%, rgba(186, 197, 214, 0.6) 0%, transparent 60%), linear-gradient(135deg, #f8fafc 0%, #eef2f7 100%)',
  },
  {
    name: '拿铁',
    value:
      'radial-gradient(at 20% 25%, rgba(231, 201, 169, 0.75) 0%, transparent 55%), radial-gradient(at 80% 20%, rgba(245, 231, 215, 0.9) 0%, transparent 55%), radial-gradient(at 75% 80%, rgba(205, 166, 122, 0.5) 0%, transparent 60%), radial-gradient(at 20% 80%, rgba(240, 220, 198, 0.8) 0%, transparent 55%), linear-gradient(135deg, #faf5ef 0%, #f1e6d8 100%)',
  },
  {
    name: '森雾',
    value:
      'radial-gradient(at 20% 20%, rgba(163, 196, 168, 0.7) 0%, transparent 55%), radial-gradient(at 80% 25%, rgba(202, 222, 199, 0.8) 0%, transparent 55%), radial-gradient(at 70% 80%, rgba(132, 169, 140, 0.5) 0%, transparent 60%), radial-gradient(at 20% 80%, rgba(224, 235, 221, 0.85) 0%, transparent 55%), linear-gradient(135deg, #f2f7f0 0%, #e8f1e4 100%)',
  },
  {
    name: '珊瑚海',
    value:
      'radial-gradient(at 20% 25%, rgba(255, 148, 128, 0.55) 0%, transparent 55%), radial-gradient(at 80% 20%, rgba(94, 234, 212, 0.45) 0%, transparent 55%), radial-gradient(at 75% 80%, rgba(253, 186, 116, 0.5) 0%, transparent 60%), radial-gradient(at 20% 80%, rgba(45, 212, 191, 0.32) 0%, transparent 55%), linear-gradient(135deg, #fff7f3 0%, #effdfa 100%)',
  },
  {
    name: '霞光',
    value:
      'radial-gradient(at 20% 20%, rgba(244, 63, 94, 0.32) 0%, transparent 55%), radial-gradient(at 80% 30%, rgba(251, 146, 60, 0.42) 0%, transparent 55%), radial-gradient(at 70% 85%, rgba(250, 204, 21, 0.3) 0%, transparent 60%), radial-gradient(at 15% 80%, rgba(253, 164, 175, 0.5) 0%, transparent 55%), linear-gradient(135deg, #ffe4e6 0%, #fed7aa 100%)',
  },
  {
    name: '曙光',
    value:
      'radial-gradient(at 30% 25%, rgba(147, 197, 253, 0.6) 0%, transparent 55%), radial-gradient(at 85% 40%, rgba(254, 215, 170, 0.5) 0%, transparent 55%), radial-gradient(at 70% 78%, rgba(253, 186, 116, 0.55) 0%, transparent 60%), linear-gradient(180deg, #dbeafe 0%, #fde8d7 100%)',
  },
  {
    name: '鸢尾',
    value:
      'radial-gradient(at 20% 20%, rgba(129, 140, 248, 0.55) 0%, transparent 55%), radial-gradient(at 80% 25%, rgba(196, 181, 253, 0.65) 0%, transparent 55%), radial-gradient(at 70% 80%, rgba(99, 102, 241, 0.42) 0%, transparent 60%), radial-gradient(at 20% 80%, rgba(224, 231, 255, 0.7) 0%, transparent 55%), linear-gradient(135deg, #eef2ff 0%, #e0e7ff 100%)',
  },
  {
    name: '暮色',
    value:
      'radial-gradient(at 50% 92%, rgba(255, 170, 120, 0.5) 0%, transparent 60%), radial-gradient(at 18% 20%, rgba(90, 110, 180, 0.5) 0%, transparent 55%), radial-gradient(at 82% 30%, rgba(200, 120, 170, 0.4) 0%, transparent 55%), linear-gradient(180deg, #2b3a67 0%, #5b4a8a 55%, #a2678a 100%)',
  },
  {
    name: '星云',
    value:
      'radial-gradient(at 25% 20%, rgba(147, 51, 234, 0.55) 0%, transparent 55%), radial-gradient(at 80% 30%, rgba(59, 130, 246, 0.5) 0%, transparent 55%), radial-gradient(at 70% 85%, rgba(236, 72, 153, 0.38) 0%, transparent 60%), radial-gradient(at 15% 80%, rgba(30, 64, 175, 0.6) 0%, transparent 55%), linear-gradient(135deg, #0f0c29 0%, #1a1a3e 100%)',
  },
  {
    name: '深海',
    value:
      'radial-gradient(at 25% 20%, rgba(14, 116, 144, 0.6) 0%, transparent 55%), radial-gradient(at 80% 30%, rgba(30, 64, 175, 0.55) 0%, transparent 55%), radial-gradient(at 70% 85%, rgba(6, 182, 212, 0.32) 0%, transparent 60%), linear-gradient(135deg, #082f49 0%, #0c1e3e 100%)',
  },
  {
    name: '孔雀',
    value:
      'radial-gradient(at 25% 20%, rgba(13, 148, 136, 0.55) 0%, transparent 55%), radial-gradient(at 80% 25%, rgba(37, 99, 235, 0.45) 0%, transparent 55%), radial-gradient(at 70% 80%, rgba(16, 185, 129, 0.4) 0%, transparent 60%), radial-gradient(at 15% 80%, rgba(8, 51, 68, 0.5) 0%, transparent 55%), linear-gradient(135deg, #134e4a 0%, #164e63 100%)',
  },
  {
    name: '夜幕',
    value:
      'radial-gradient(at 25% 20%, rgba(56, 89, 146, 0.5) 0%, transparent 55%), radial-gradient(at 80% 30%, rgba(76, 29, 149, 0.4) 0%, transparent 55%), radial-gradient(at 70% 85%, rgba(8, 145, 178, 0.25) 0%, transparent 60%), linear-gradient(135deg, #111827 0%, #1f2937 100%)',
  },
];
