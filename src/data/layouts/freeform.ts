import type { FreeformLayout } from '@/types/layout';

export const freeformLayouts: FreeformLayout[] = [
  {
    id: 'magazine',
    name: '杂志风',
    type: 'freeform',
    slotCount: 3,
    aspectRatio: [3, 2],
    slots: [
      {
        id: 's1', x: 0, y: 0, width: 60, height: 100,
        borderOverride: null, shadowOverride: null, cornerRadiusOverride: 0,
      },
      {
        id: 's2', x: 60, y: 0, width: 40, height: 48,
        borderOverride: null, shadowOverride: null, cornerRadiusOverride: 0,
      },
      {
        id: 's3', x: 60, y: 52, width: 40, height: 48,
        borderOverride: null, shadowOverride: null, cornerRadiusOverride: 0,
      },
    ],
  },
  {
    id: 'scattered',
    name: '散落风',
    type: 'freeform',
    slotCount: 4,
    aspectRatio: [1, 1],
    slots: [
      {
        id: 's1', x: 5, y: 5, width: 42, height: 42,
        borderOverride: { width: 8, color: '#ffffff', style: 'solid' },
        shadowOverride: { offsetX: 2, offsetY: 6, blur: 14, spread: 0, color: 'rgba(0,0,0,0.25)' },
        cornerRadiusOverride: 2,
        randomRotation: [-12, 12],
      },
      {
        id: 's2', x: 52, y: 3, width: 43, height: 38,
        borderOverride: { width: 8, color: '#ffffff', style: 'solid' },
        shadowOverride: { offsetX: 2, offsetY: 6, blur: 14, spread: 0, color: 'rgba(0,0,0,0.25)' },
        cornerRadiusOverride: 2,
        randomRotation: [-12, 12],
      },
      {
        id: 's3', x: 15, y: 52, width: 35, height: 43,
        borderOverride: { width: 8, color: '#ffffff', style: 'solid' },
        shadowOverride: { offsetX: 2, offsetY: 6, blur: 14, spread: 0, color: 'rgba(0,0,0,0.25)' },
        cornerRadiusOverride: 2,
        randomRotation: [-12, 12],
      },
      {
        id: 's4', x: 55, y: 46, width: 40, height: 49,
        borderOverride: { width: 8, color: '#ffffff', style: 'solid' },
        shadowOverride: { offsetX: 2, offsetY: 6, blur: 14, spread: 0, color: 'rgba(0,0,0,0.25)' },
        cornerRadiusOverride: 2,
        randomRotation: [-12, 12],
      },
    ],
  },
  {
    id: 'overlapping',
    name: '重叠风',
    type: 'freeform',
    slotCount: 4,
    aspectRatio: [1, 1],
    slots: [
      {
        id: 's1', x: 0, y: 0, width: 62, height: 62,
        borderOverride: { width: 4, color: '#ffffff', style: 'solid' },
        shadowOverride: { offsetX: 0, offsetY: 4, blur: 16, spread: -2, color: 'rgba(0,0,0,0.3)' },
        cornerRadiusOverride: 4,
      },
      {
        id: 's2', x: 38, y: 8, width: 55, height: 55,
        borderOverride: { width: 4, color: '#ffffff', style: 'solid' },
        shadowOverride: { offsetX: 0, offsetY: 4, blur: 16, spread: -2, color: 'rgba(0,0,0,0.3)' },
        cornerRadiusOverride: 4,
      },
      {
        id: 's3', x: 5, y: 45, width: 52, height: 50,
        borderOverride: { width: 4, color: '#ffffff', style: 'solid' },
        shadowOverride: { offsetX: 0, offsetY: 4, blur: 16, spread: -2, color: 'rgba(0,0,0,0.3)' },
        cornerRadiusOverride: 4,
      },
      {
        id: 's4', x: 45, y: 52, width: 50, height: 43,
        borderOverride: { width: 4, color: '#ffffff', style: 'solid' },
        shadowOverride: { offsetX: 0, offsetY: 4, blur: 16, spread: -2, color: 'rgba(0,0,0,0.3)' },
        cornerRadiusOverride: 4,
      },
    ],
  },
  {
    id: 'asymmetric',
    name: '不对称风',
    type: 'freeform',
    slotCount: 4,
    aspectRatio: [4, 3],
    slots: [
      {
        id: 's1', x: 0, y: 0, width: 55, height: 70,
        borderOverride: null, shadowOverride: { offsetX: 0, offsetY: 6, blur: 20, spread: -4, color: 'rgba(0,0,0,0.18)' }, cornerRadiusOverride: 0,
      },
      {
        id: 's2', x: 60, y: 0, width: 40, height: 35,
        borderOverride: null, shadowOverride: { offsetX: 0, offsetY: 4, blur: 12, spread: -2, color: 'rgba(0,0,0,0.15)' }, cornerRadiusOverride: 0,
      },
      {
        id: 's3', x: 55, y: 40, width: 45, height: 55,
        borderOverride: null, shadowOverride: { offsetX: 0, offsetY: 6, blur: 18, spread: -3, color: 'rgba(0,0,0,0.18)' }, cornerRadiusOverride: 0,
      },
      {
        id: 's4', x: 0, y: 75, width: 50, height: 25,
        borderOverride: null, shadowOverride: { offsetX: 0, offsetY: 3, blur: 10, spread: 0, color: 'rgba(0,0,0,0.12)' }, cornerRadiusOverride: 0,
      },
    ],
  },
  {
    id: 'l-shape',
    name: 'L 形',
    type: 'freeform',
    slotCount: 4,
    aspectRatio: [1, 1],
    slots: [
      { id: 's1', x: 0, y: 0, width: 45, height: 45, cornerRadiusOverride: 0 },
      { id: 's2', x: 0, y: 55, width: 45, height: 45, cornerRadiusOverride: 0 },
      { id: 's3', x: 55, y: 0, width: 45, height: 25, cornerRadiusOverride: 0 },
      { id: 's4', x: 55, y: 32, width: 25, height: 68, cornerRadiusOverride: 0 },
    ],
  },
  {
    id: 'z-shape',
    name: 'Z 形',
    type: 'freeform',
    slotCount: 4,
    aspectRatio: [16, 9],
    slots: [
      { id: 's1', x: 0, y: 0, width: 38, height: 42, cornerRadiusOverride: 0 },
      { id: 's2', x: 42, y: 0, width: 58, height: 45, cornerRadiusOverride: 0 },
      { id: 's3', x: 0, y: 48, width: 52, height: 52, cornerRadiusOverride: 0 },
      { id: 's4', x: 56, y: 50, width: 44, height: 50, cornerRadiusOverride: 0 },
    ],
  },
  {
    id: 'polaroid-scatter',
    name: '拍立得散落',
    type: 'freeform',
    slotCount: 5,
    aspectRatio: [1, 1],
    slots: [
      {
        id: 's1', x: 8, y: 5, width: 36, height: 42,
        borderOverride: { width: 14, color: '#ffffff', style: 'solid' },
        shadowOverride: { offsetX: 3, offsetY: 6, blur: 16, spread: 0, color: 'rgba(0,0,0,0.25)' },
        cornerRadiusOverride: 2,
        randomRotation: [-15, 15],
      },
      {
        id: 's2', x: 55, y: 0, width: 36, height: 42,
        borderOverride: { width: 14, color: '#ffffff', style: 'solid' },
        shadowOverride: { offsetX: 3, offsetY: 6, blur: 16, spread: 0, color: 'rgba(0,0,0,0.25)' },
        cornerRadiusOverride: 2,
        randomRotation: [-15, 15],
      },
      {
        id: 's3', x: 30, y: 38, width: 36, height: 42,
        borderOverride: { width: 14, color: '#ffffff', style: 'solid' },
        shadowOverride: { offsetX: 3, offsetY: 6, blur: 16, spread: 0, color: 'rgba(0,0,0,0.25)' },
        cornerRadiusOverride: 2,
        randomRotation: [-15, 15],
      },
      {
        id: 's4', x: 2, y: 55, width: 36, height: 42,
        borderOverride: { width: 14, color: '#ffffff', style: 'solid' },
        shadowOverride: { offsetX: 3, offsetY: 6, blur: 16, spread: 0, color: 'rgba(0,0,0,0.25)' },
        cornerRadiusOverride: 2,
        randomRotation: [-15, 15],
      },
      {
        id: 's5', x: 60, y: 50, width: 36, height: 42,
        borderOverride: { width: 14, color: '#ffffff', style: 'solid' },
        shadowOverride: { offsetX: 3, offsetY: 6, blur: 16, spread: 0, color: 'rgba(0,0,0,0.25)' },
        cornerRadiusOverride: 2,
        randomRotation: [-15, 15],
      },
    ],
  },
  {
    id: 'film-strip',
    name: '胶片条',
    type: 'freeform',
    slotCount: 4,
    aspectRatio: [16, 9],
    slots: [
      {
        id: 's1', x: 0, y: 5, width: 23, height: 90,
        borderOverride: { width: 4, color: '#1a1a1a', style: 'solid' },
        shadowOverride: null, cornerRadiusOverride: 0,
      },
      {
        id: 's2', x: 25, y: 5, width: 23, height: 90,
        borderOverride: { width: 4, color: '#1a1a1a', style: 'solid' },
        shadowOverride: null, cornerRadiusOverride: 0,
      },
      {
        id: 's3', x: 50, y: 5, width: 23, height: 90,
        borderOverride: { width: 4, color: '#1a1a1a', style: 'solid' },
        shadowOverride: null, cornerRadiusOverride: 0,
      },
      {
        id: 's4', x: 75, y: 5, width: 23, height: 90,
        borderOverride: { width: 4, color: '#1a1a1a', style: 'solid' },
        shadowOverride: null, cornerRadiusOverride: 0,
      },
    ],
  },

  // ── 心形拼贴：9 张照片摆成心形轮廓 ──
  {
    id: 'heart',
    name: '心形拼贴',
    type: 'freeform',
    slotCount: 9,
    aspectRatio: [1, 1],
    slots: [
      // 顶部两个凸起
      { id: 's1', x: 18, y: 8, width: 22, height: 22, borderOverride: { width: 6, color: '#ffffff', style: 'solid' }, shadowOverride: { offsetX: 0, offsetY: 4, blur: 12, spread: 0, color: 'rgba(0,0,0,0.2)' }, cornerRadiusOverride: 4, randomRotation: [-8, 8] },
      { id: 's2', x: 60, y: 8, width: 22, height: 22, borderOverride: { width: 6, color: '#ffffff', style: 'solid' }, shadowOverride: { offsetX: 0, offsetY: 4, blur: 12, spread: 0, color: 'rgba(0,0,0,0.2)' }, cornerRadiusOverride: 4, randomRotation: [-8, 8] },
      // 第二排
      { id: 's3', x: 8, y: 28, width: 20, height: 20, borderOverride: { width: 6, color: '#ffffff', style: 'solid' }, shadowOverride: { offsetX: 0, offsetY: 4, blur: 12, spread: 0, color: 'rgba(0,0,0,0.2)' }, cornerRadiusOverride: 4, randomRotation: [-8, 8] },
      { id: 's4', x: 40, y: 30, width: 20, height: 20, borderOverride: { width: 6, color: '#ffffff', style: 'solid' }, shadowOverride: { offsetX: 0, offsetY: 4, blur: 12, spread: 0, color: 'rgba(0,0,0,0.2)' }, cornerRadiusOverride: 4, randomRotation: [-8, 8] },
      { id: 's5', x: 72, y: 28, width: 20, height: 20, borderOverride: { width: 6, color: '#ffffff', style: 'solid' }, shadowOverride: { offsetX: 0, offsetY: 4, blur: 12, spread: 0, color: 'rgba(0,0,0,0.2)' }, cornerRadiusOverride: 4, randomRotation: [-8, 8] },
      // 第三排（收窄）
      { id: 's6', x: 20, y: 52, width: 20, height: 20, borderOverride: { width: 6, color: '#ffffff', style: 'solid' }, shadowOverride: { offsetX: 0, offsetY: 4, blur: 12, spread: 0, color: 'rgba(0,0,0,0.2)' }, cornerRadiusOverride: 4, randomRotation: [-8, 8] },
      { id: 's7', x: 60, y: 52, width: 20, height: 20, borderOverride: { width: 6, color: '#ffffff', style: 'solid' }, shadowOverride: { offsetX: 0, offsetY: 4, blur: 12, spread: 0, color: 'rgba(0,0,0,0.2)' }, cornerRadiusOverride: 4, randomRotation: [-8, 8] },
      // 底部尖角
      { id: 's8', x: 32, y: 72, width: 18, height: 18, borderOverride: { width: 6, color: '#ffffff', style: 'solid' }, shadowOverride: { offsetX: 0, offsetY: 4, blur: 12, spread: 0, color: 'rgba(0,0,0,0.2)' }, cornerRadiusOverride: 4, randomRotation: [-8, 8] },
      { id: 's9', x: 50, y: 72, width: 18, height: 18, borderOverride: { width: 6, color: '#ffffff', style: 'solid' }, shadowOverride: { offsetX: 0, offsetY: 4, blur: 12, spread: 0, color: 'rgba(0,0,0,0.2)' }, cornerRadiusOverride: 4, randomRotation: [-8, 8] },
    ],
  },

  // ── Masonry 瀑布流：5 列不等高，Pinterest 风 ──
  {
    id: 'masonry',
    name: '瀑布流',
    type: 'freeform',
    slotCount: 6,
    aspectRatio: [4, 5],
    slots: [
      { id: 's1', x: 2, y: 0, width: 18, height: 28, borderOverride: null, shadowOverride: { offsetX: 0, offsetY: 2, blur: 8, spread: 0, color: 'rgba(0,0,0,0.1)' }, cornerRadiusOverride: 4 },
      { id: 's2', x: 22, y: 0, width: 18, height: 35, borderOverride: null, shadowOverride: { offsetX: 0, offsetY: 2, blur: 8, spread: 0, color: 'rgba(0,0,0,0.1)' }, cornerRadiusOverride: 4 },
      { id: 's3', x: 42, y: 0, width: 18, height: 22, borderOverride: null, shadowOverride: { offsetX: 0, offsetY: 2, blur: 8, spread: 0, color: 'rgba(0,0,0,0.1)' }, cornerRadiusOverride: 4 },
      { id: 's4', x: 62, y: 0, width: 18, height: 30, borderOverride: null, shadowOverride: { offsetX: 0, offsetY: 2, blur: 8, spread: 0, color: 'rgba(0,0,0,0.1)' }, cornerRadiusOverride: 4 },
      { id: 's5', x: 82, y: 0, width: 16, height: 25, borderOverride: null, shadowOverride: { offsetX: 0, offsetY: 2, blur: 8, spread: 0, color: 'rgba(0,0,0,0.1)' }, cornerRadiusOverride: 4 },
      { id: 's6', x: 25, y: 50, width: 45, height: 40, borderOverride: null, shadowOverride: { offsetX: 0, offsetY: 2, blur: 8, spread: 0, color: 'rgba(0,0,0,0.1)' }, cornerRadiusOverride: 4 },
    ],
  },

  // ── 多排胶片条：3 条横向胶片错位堆叠 ──
  {
    id: 'film-stack',
    name: '多排胶片',
    type: 'freeform',
    slotCount: 6,
    aspectRatio: [16, 9],
    slots: [
      { id: 's1', x: 2, y: 5, width: 22, height: 24, borderOverride: { width: 4, color: '#1a1a1a', style: 'solid' }, shadowOverride: null, cornerRadiusOverride: 0 },
      { id: 's2', x: 26, y: 5, width: 22, height: 24, borderOverride: { width: 4, color: '#1a1a1a', style: 'solid' }, shadowOverride: null, cornerRadiusOverride: 0 },
      { id: 's3', x: 50, y: 8, width: 22, height: 24, borderOverride: { width: 4, color: '#1a1a1a', style: 'solid' }, shadowOverride: null, cornerRadiusOverride: 0 },
      { id: 's4', x: 5, y: 38, width: 22, height: 24, borderOverride: { width: 4, color: '#1a1a1a', style: 'solid' }, shadowOverride: null, cornerRadiusOverride: 0 },
      { id: 's5', x: 30, y: 40, width: 22, height: 24, borderOverride: { width: 4, color: '#1a1a1a', style: 'solid' }, shadowOverride: null, cornerRadiusOverride: 0 },
      { id: 's6', x: 55, y: 42, width: 22, height: 24, borderOverride: { width: 4, color: '#1a1a1a', style: 'solid' }, shadowOverride: null, cornerRadiusOverride: 0 },
    ],
  },

  // ── 波普撞色：高饱和色块 + 粗描边 ──
  {
    id: 'pop-art',
    name: '波普撞色',
    type: 'freeform',
    slotCount: 4,
    aspectRatio: [1, 1],
    slots: [
      { id: 's1', x: 5, y: 5, width: 42, height: 42, borderOverride: { width: 8, color: '#ff006e', style: 'solid' }, shadowOverride: { offsetX: 6, offsetY: 6, blur: 0, spread: 0, color: '#ffbe0b' }, cornerRadiusOverride: 0, randomRotation: [-5, 5] },
      { id: 's2', x: 53, y: 5, width: 42, height: 42, borderOverride: { width: 8, color: '#3a86ff', style: 'solid' }, shadowOverride: { offsetX: 6, offsetY: 6, blur: 0, spread: 0, color: '#ff006e' }, cornerRadiusOverride: 0, randomRotation: [-5, 5] },
      { id: 's3', x: 5, y: 53, width: 42, height: 42, borderOverride: { width: 8, color: '#ffbe0b', style: 'solid' }, shadowOverride: { offsetX: 6, offsetY: 6, blur: 0, spread: 0, color: '#3a86ff' }, cornerRadiusOverride: 0, randomRotation: [-5, 5] },
      { id: 's4', x: 53, y: 53, width: 42, height: 42, borderOverride: { width: 8, color: '#8338ec', style: 'solid' }, shadowOverride: { offsetX: 6, offsetY: 6, blur: 0, spread: 0, color: '#ffbe0b' }, cornerRadiusOverride: 0, randomRotation: [-5, 5] },
    ],
  },

  // ── 杂志剪贴：撕边白边 + 重叠错落 ──
  {
    id: 'magazine-cutout',
    name: '杂志剪贴',
    type: 'freeform',
    slotCount: 5,
    aspectRatio: [4, 5],
    slots: [
      { id: 's1', x: 8, y: 5, width: 45, height: 35, borderOverride: { width: 12, color: '#ffffff', style: 'solid' }, shadowOverride: { offsetX: 4, offsetY: 8, blur: 16, spread: 0, color: 'rgba(0,0,0,0.25)' }, cornerRadiusOverride: 0, randomRotation: [-6, 6] },
      { id: 's2', x: 55, y: 0, width: 38, height: 42, borderOverride: { width: 12, color: '#ffffff', style: 'solid' }, shadowOverride: { offsetX: 4, offsetY: 8, blur: 16, spread: 0, color: 'rgba(0,0,0,0.25)' }, cornerRadiusOverride: 0, randomRotation: [-6, 6] },
      { id: 's3', x: 0, y: 42, width: 38, height: 30, borderOverride: { width: 12, color: '#ffffff', style: 'solid' }, shadowOverride: { offsetX: 4, offsetY: 8, blur: 16, spread: 0, color: 'rgba(0,0,0,0.25)' }, cornerRadiusOverride: 0, randomRotation: [-6, 6] },
      { id: 's4', x: 40, y: 45, width: 35, height: 28, borderOverride: { width: 12, color: '#ffffff', style: 'solid' }, shadowOverride: { offsetX: 4, offsetY: 8, blur: 16, spread: 0, color: 'rgba(0,0,0,0.25)' }, cornerRadiusOverride: 0, randomRotation: [-6, 6] },
      { id: 's5', x: 70, y: 50, width: 28, height: 40, borderOverride: { width: 12, color: '#ffffff', style: 'solid' }, shadowOverride: { offsetX: 4, offsetY: 8, blur: 16, spread: 0, color: 'rgba(0,0,0,0.25)' }, cornerRadiusOverride: 0, randomRotation: [-6, 6] },
    ],
  },

  // ── 胶带便签：照片带胶带固定效果 ──
  {
    id: 'tape-notes',
    name: '胶带便签',
    type: 'freeform',
    slotCount: 4,
    aspectRatio: [1, 1],
    slots: [
      { id: 's1', x: 8, y: 8, width: 40, height: 38, borderOverride: { width: 14, color: '#fff8e7', style: 'solid' }, shadowOverride: { offsetX: 2, offsetY: 6, blur: 14, spread: 0, color: 'rgba(0,0,0,0.2)' }, cornerRadiusOverride: 2, randomRotation: [-10, 10] },
      { id: 's2', x: 55, y: 5, width: 38, height: 40, borderOverride: { width: 14, color: '#fff8e7', style: 'solid' }, shadowOverride: { offsetX: 2, offsetY: 6, blur: 14, spread: 0, color: 'rgba(0,0,0,0.2)' }, cornerRadiusOverride: 2, randomRotation: [-10, 10] },
      { id: 's3', x: 5, y: 55, width: 38, height: 38, borderOverride: { width: 14, color: '#fff8e7', style: 'solid' }, shadowOverride: { offsetX: 2, offsetY: 6, blur: 14, spread: 0, color: 'rgba(0,0,0,0.2)' }, cornerRadiusOverride: 2, randomRotation: [-10, 10] },
      { id: 's4', x: 52, y: 55, width: 42, height: 38, borderOverride: { width: 14, color: '#fff8e7', style: 'solid' }, shadowOverride: { offsetX: 2, offsetY: 6, blur: 14, spread: 0, color: 'rgba(0,0,0,0.2)' }, cornerRadiusOverride: 2, randomRotation: [-10, 10] },
    ],
  },

  // ── Mosaic 马赛克：不等大小网格 ──
  {
    id: 'mosaic',
    name: '马赛克',
    type: 'freeform',
    slotCount: 7,
    aspectRatio: [4, 3],
    slots: [
      { id: 's1', x: 0, y: 0, width: 35, height: 50, borderOverride: null, shadowOverride: null, cornerRadiusOverride: 0 },
      { id: 's2', x: 36, y: 0, width: 22, height: 24, borderOverride: null, shadowOverride: null, cornerRadiusOverride: 0 },
      { id: 's3', x: 59, y: 0, width: 41, height: 24, borderOverride: null, shadowOverride: null, cornerRadiusOverride: 0 },
      { id: 's4', x: 36, y: 25, width: 64, height: 25, borderOverride: null, shadowOverride: null, cornerRadiusOverride: 0 },
      { id: 's5', x: 0, y: 51, width: 50, height: 49, borderOverride: null, shadowOverride: null, cornerRadiusOverride: 0 },
      { id: 's6', x: 51, y: 51, width: 25, height: 49, borderOverride: null, shadowOverride: null, cornerRadiusOverride: 0 },
      { id: 's7', x: 77, y: 51, width: 23, height: 49, borderOverride: null, shadowOverride: null, cornerRadiusOverride: 0 },
    ],
  },

  // ── 菱形拼贴：照片旋转 45° 拼接 ──
  {
    id: 'diamond',
    name: '菱形拼贴',
    type: 'freeform',
    slotCount: 4,
    aspectRatio: [1, 1],
    slots: [
      { id: 's1', x: 25, y: 0, width: 50, height: 50, borderOverride: { width: 6, color: '#ffffff', style: 'solid' }, shadowOverride: { offsetX: 0, offsetY: 6, blur: 18, spread: -2, color: 'rgba(0,0,0,0.25)' }, cornerRadiusOverride: 0 },
      { id: 's2', x: 0, y: 25, width: 50, height: 50, borderOverride: { width: 6, color: '#ffffff', style: 'solid' }, shadowOverride: { offsetX: 0, offsetY: 6, blur: 18, spread: -2, color: 'rgba(0,0,0,0.25)' }, cornerRadiusOverride: 0 },
      { id: 's3', x: 50, y: 25, width: 50, height: 50, borderOverride: { width: 6, color: '#ffffff', style: 'solid' }, shadowOverride: { offsetX: 0, offsetY: 6, blur: 18, spread: -2, color: 'rgba(0,0,0,0.25)' }, cornerRadiusOverride: 0 },
      { id: 's4', x: 25, y: 50, width: 50, height: 50, borderOverride: { width: 6, color: '#ffffff', style: 'solid' }, shadowOverride: { offsetX: 0, offsetY: 6, blur: 18, spread: -2, color: 'rgba(0,0,0,0.25)' }, cornerRadiusOverride: 0 },
    ],
  },

  // ── 毕业季：6 图爱心排列，青春校园风 ──
  {
    id: 'graduation',
    name: '毕业季',
    type: 'freeform',
    slotCount: 6,
    aspectRatio: [1, 1],
    slots: [
      { id: 's1', x: 20, y: 8, width: 25, height: 25, borderOverride: { width: 8, color: '#ffffff', style: 'solid' }, shadowOverride: { offsetX: 0, offsetY: 4, blur: 12, spread: 0, color: 'rgba(0,0,0,0.2)' }, cornerRadiusOverride: 4, randomRotation: [-6, 6] },
      { id: 's2', x: 55, y: 8, width: 25, height: 25, borderOverride: { width: 8, color: '#ffffff', style: 'solid' }, shadowOverride: { offsetX: 0, offsetY: 4, blur: 12, spread: 0, color: 'rgba(0,0,0,0.2)' }, cornerRadiusOverride: 4, randomRotation: [-6, 6] },
      { id: 's3', x: 5, y: 35, width: 25, height: 25, borderOverride: { width: 8, color: '#ffffff', style: 'solid' }, shadowOverride: { offsetX: 0, offsetY: 4, blur: 12, spread: 0, color: 'rgba(0,0,0,0.2)' }, cornerRadiusOverride: 4, randomRotation: [-6, 6] },
      { id: 's4', x: 70, y: 35, width: 25, height: 25, borderOverride: { width: 8, color: '#ffffff', style: 'solid' }, shadowOverride: { offsetX: 0, offsetY: 4, blur: 12, spread: 0, color: 'rgba(0,0,0,0.2)' }, cornerRadiusOverride: 4, randomRotation: [-6, 6] },
      { id: 's5', x: 25, y: 62, width: 22, height: 22, borderOverride: { width: 8, color: '#ffffff', style: 'solid' }, shadowOverride: { offsetX: 0, offsetY: 4, blur: 12, spread: 0, color: 'rgba(0,0,0,0.2)' }, cornerRadiusOverride: 4, randomRotation: [-6, 6] },
      { id: 's6', x: 53, y: 62, width: 22, height: 22, borderOverride: { width: 8, color: '#ffffff', style: 'solid' }, shadowOverride: { offsetX: 0, offsetY: 4, blur: 12, spread: 0, color: 'rgba(0,0,0,0.2)' }, cornerRadiusOverride: 4, randomRotation: [-6, 6] },
    ],
  },

  // ── 旅行明信片墙：5 张拍立得错落，旅游风 ──
  {
    id: 'postcard-wall',
    name: '明信片墙',
    type: 'freeform',
    slotCount: 5,
    aspectRatio: [4, 3],
    slots: [
      { id: 's1', x: 3, y: 8, width: 28, height: 35, borderOverride: { width: 10, color: '#fff8f0', style: 'solid' }, shadowOverride: { offsetX: 3, offsetY: 6, blur: 14, spread: 0, color: 'rgba(0,0,0,0.22)' }, cornerRadiusOverride: 2, randomRotation: [-10, 10] },
      { id: 's2', x: 32, y: 3, width: 28, height: 35, borderOverride: { width: 10, color: '#fff8f0', style: 'solid' }, shadowOverride: { offsetX: 3, offsetY: 6, blur: 14, spread: 0, color: 'rgba(0,0,0,0.22)' }, cornerRadiusOverride: 2, randomRotation: [-10, 10] },
      { id: 's3', x: 62, y: 6, width: 28, height: 35, borderOverride: { width: 10, color: '#fff8f0', style: 'solid' }, shadowOverride: { offsetX: 3, offsetY: 6, blur: 14, spread: 0, color: 'rgba(0,0,0,0.22)' }, cornerRadiusOverride: 2, randomRotation: [-10, 10] },
      { id: 's4', x: 18, y: 48, width: 30, height: 38, borderOverride: { width: 10, color: '#fff8f0', style: 'solid' }, shadowOverride: { offsetX: 3, offsetY: 6, blur: 14, spread: 0, color: 'rgba(0,0,0,0.22)' }, cornerRadiusOverride: 2, randomRotation: [-10, 10] },
      { id: 's5', x: 55, y: 50, width: 30, height: 38, borderOverride: { width: 10, color: '#fff8f0', style: 'solid' }, shadowOverride: { offsetX: 3, offsetY: 6, blur: 14, spread: 0, color: 'rgba(0,0,0,0.22)' }, cornerRadiusOverride: 2, randomRotation: [-10, 10] },
    ],
  },

  // ── 夏日清新：4 图大留白 + 薄荷白边 ──
  {
    id: 'summer-fresh',
    name: '夏日清新',
    type: 'freeform',
    slotCount: 4,
    aspectRatio: [4, 5],
    slots: [
      { id: 's1', x: 8, y: 5, width: 38, height: 30, borderOverride: { width: 12, color: '#ffffff', style: 'solid' }, shadowOverride: { offsetX: 0, offsetY: 3, blur: 10, spread: 0, color: 'rgba(76,175,80,0.2)' }, cornerRadiusOverride: 8, randomRotation: [-3, 3] },
      { id: 's2', x: 55, y: 8, width: 35, height: 28, borderOverride: { width: 12, color: '#ffffff', style: 'solid' }, shadowOverride: { offsetX: 0, offsetY: 3, blur: 10, spread: 0, color: 'rgba(76,175,80,0.2)' }, cornerRadiusOverride: 8, randomRotation: [-3, 3] },
      { id: 's3', x: 5, y: 55, width: 35, height: 30, borderOverride: { width: 12, color: '#ffffff', style: 'solid' }, shadowOverride: { offsetX: 0, offsetY: 3, blur: 10, spread: 0, color: 'rgba(76,175,80,0.2)' }, cornerRadiusOverride: 8, randomRotation: [-3, 3] },
      { id: 's4', x: 55, y: 58, width: 38, height: 30, borderOverride: { width: 12, color: '#ffffff', style: 'solid' }, shadowOverride: { offsetX: 0, offsetY: 3, blur: 10, spread: 0, color: 'rgba(76,175,80,0.2)' }, cornerRadiusOverride: 8, randomRotation: [-3, 3] },
    ],
  },

  // ── 活力撞色：3 图高饱和撞色框 ──
  {
    id: 'vibrant',
    name: '活力撞色',
    type: 'freeform',
    slotCount: 3,
    aspectRatio: [1, 1],
    slots: [
      { id: 's1', x: 8, y: 10, width: 45, height: 45, borderOverride: { width: 6, color: '#ff6b6b', style: 'solid' }, shadowOverride: { offsetX: 5, offsetY: 5, blur: 0, spread: 0, color: '#4ecdc4' }, cornerRadiusOverride: 0, randomRotation: [-4, 4] },
      { id: 's2', x: 52, y: 5, width: 40, height: 40, borderOverride: { width: 6, color: '#ffe66d', style: 'solid' }, shadowOverride: { offsetX: 5, offsetY: 5, blur: 0, spread: 0, color: '#ff6b6b' }, cornerRadiusOverride: 0, randomRotation: [-4, 4] },
      { id: 's3', x: 25, y: 55, width: 50, height: 38, borderOverride: { width: 6, color: '#4ecdc4', style: 'solid' }, shadowOverride: { offsetX: 5, offsetY: 5, blur: 0, spread: 0, color: '#ffe66d' }, cornerRadiusOverride: 0, randomRotation: [-4, 4] },
    ],
  },

  // ── 校园回忆：4 图课本风边框 ──
  {
    id: 'campus-memory',
    name: '校园回忆',
    type: 'freeform',
    slotCount: 4,
    aspectRatio: [3, 2],
    slots: [
      { id: 's1', x: 5, y: 5, width: 42, height: 42, borderOverride: { width: 5, color: '#2c5f8d', style: 'solid' }, shadowOverride: { offsetX: 2, offsetY: 3, blur: 8, spread: 0, color: 'rgba(44,95,141,0.3)' }, cornerRadiusOverride: 2 },
      { id: 's2', x: 53, y: 5, width: 42, height: 42, borderOverride: { width: 5, color: '#2c5f8d', style: 'solid' }, shadowOverride: { offsetX: 2, offsetY: 3, blur: 8, spread: 0, color: 'rgba(44,95,141,0.3)' }, cornerRadiusOverride: 2 },
      { id: 's3', x: 5, y: 53, width: 42, height: 42, borderOverride: { width: 5, color: '#2c5f8d', style: 'solid' }, shadowOverride: { offsetX: 2, offsetY: 3, blur: 8, spread: 0, color: 'rgba(44,95,141,0.3)' }, cornerRadiusOverride: 2 },
      { id: 's4', x: 53, y: 53, width: 42, height: 42, borderOverride: { width: 5, color: '#2c5f8d', style: 'solid' }, shadowOverride: { offsetX: 2, offsetY: 3, blur: 8, spread: 0, color: 'rgba(44,95,141,0.3)' }, cornerRadiusOverride: 2 },
    ],
  },

  // ── 旅行手账：3 图撕边胶带感 ──
  {
    id: 'travel-journal',
    name: '旅行手账',
    type: 'freeform',
    slotCount: 3,
    aspectRatio: [1, 1],
    slots: [
      { id: 's1', x: 10, y: 8, width: 50, height: 35, borderOverride: { width: 14, color: '#fdf6e3', style: 'solid' }, shadowOverride: { offsetX: 2, offsetY: 5, blur: 12, spread: 0, color: 'rgba(139,109,82,0.25)' }, cornerRadiusOverride: 2, randomRotation: [-4, 4] },
      { id: 's2', x: 55, y: 35, width: 40, height: 30, borderOverride: { width: 14, color: '#fdf6e3', style: 'solid' }, shadowOverride: { offsetX: 2, offsetY: 5, blur: 12, spread: 0, color: 'rgba(139,109,82,0.25)' }, cornerRadiusOverride: 2, randomRotation: [-4, 4] },
      { id: 's3', x: 15, y: 55, width: 55, height: 38, borderOverride: { width: 14, color: '#fdf6e3', style: 'solid' }, shadowOverride: { offsetX: 2, offsetY: 5, blur: 12, spread: 0, color: 'rgba(139,109,82,0.25)' }, cornerRadiusOverride: 2, randomRotation: [-4, 4] },
    ],
  },
];
