import { useCallback } from 'react';
import { create } from 'zustand';

export type Lang = 'zh' | 'en';

const saved = localStorage.getItem('photo-cc-lang') as Lang | null;
const initial: Lang = saved ?? (navigator.language.startsWith('zh') ? 'zh' : 'en');

export const useLang = create<{ lang: Lang; setLang: (l: Lang) => void }>((set) => ({
  lang: initial,
  setLang: (lang) => {
    localStorage.setItem('photo-cc-lang', lang);
    set({ lang });
  },
}));

const zh = {
  loading: '加载中...',
  tagline: '免费开源的图片美化与拼贴工具 — 无水印 · 无注册',
  homeBeautifyTitle: '单图美化',
  homeBeautifyDesc: '给截图或照片加上好看的背景、圆角和阴影，一键出图',
  homeCollageTitle: '多图拼贴',
  homeCollageDesc: '把多张照片拼成一张有设计感的作品',
  beta: 'Beta',
  back: '← 返回',
  collagePickHint: '选择布局和风格开始创作',

  project: '项目',
  mode: '模式：',
  modeGrid: '网格',
  modeFreeform: '自由布局',
  modeFree: '自由摆放',
  canvasSize: '画布尺寸',
  undoTip: '撤销 (Ctrl+Z)',
  redoTip: '重做 (Ctrl+Y)',
  exportImage: '导出图片',
  saveProject: '保存项目',
  saveProjectTip: '导出 .pcc 项目文件',
  importProject: '导入项目',
  importProjectTip: '导入 .pcc 项目文件',
  newProject: '新建项目', // port 01: 保留备用（首页新建入口即双场景卡片）
  importFailed: '导入失败',

  myProjects: '我的项目', // port 01
  projectOpen: '打开', // port 01
  projectDelete: '删除', // port 01
  deleteProjectConfirm: '确定删除项目「{name}」？此操作不可恢复。', // port 01
  renameProjectTip: '点击重命名', // port 01
  pageInfo: '第 {a} / {b} 页', // port 01
  prevPage: '上一页', // port 01
  nextPage: '下一页', // port 01
  backHome: '首页', // port 01
  backHomeTip: '保存并返回项目列表', // port 01

  photoAssets: '照片素材',
  uploadPhotos: '上传照片',
  scatterAll: '一键散落',
  scatterAllTip: '把所有照片散落到画布',
  photoThumbTip: '拖到画布或点击添加到中心',
  dropToUpload: '拖入文件以上传',

  chooseLayout: '选择布局',
  chooseStyle: '选择风格',
  photosSuffix: '图',

  selectTemplateFirst: '请先选择模板',
  templateDataError: '模板数据异常',
  slotPlaceholder: '点击或拖放照片到此处',
  beautifyEmptyHint: '拖入图片，或点击左侧「上传照片」开始',

  addText: '添加文字',
  addLabel: '添加标签',
  labelBtn: '标签',
  editBackground: '调整背景',
  backgroundBtn: '背景',

  solidColor: '纯色',
  image: '图片',
  apply: '应用',
  gradientPresets: '渐变预设',
  uploadBgImage: '上传背景图',
  resetBackground: '恢复默认背景',

  textProps: '文字属性',
  font: '字体',
  fontSize: '字号',
  fontWeight: '字重',
  weightRegular: '常规',
  weightBold: '粗体',
  weightBlack: '特粗',
  align: '对齐',
  alignLeft: '左',
  alignCenter: '中',
  alignRight: '右',
  textColor: '文字颜色',
  strokeColor: '描边色',
  strokeWidth: '描边粗细',
  bgColor: '背景色',
  clearBackground: '清除背景',
  artPresets: '艺术字预设',
  textShadow: '文字阴影',
  clear: '清除',
  blur: '模糊',
  deleteText: '删除文字',
  defaultText: '文本',

  slotAdjust: '槽位调整',
  photoAdjust: '照片调整',
  positionSize: '位置与尺寸',
  widthPct: '宽%',
  heightPct: '高%',
  rotationDeg: '旋转°',
  resetToAspect: '重置到原始比例',
  fillMode: '填充模式',
  lockAspectTip: '拉伸模式下拖角锁定原始比例',
  transform: '变换',
  panX: '水平偏移',
  panY: '垂直偏移',
  zoom: '缩放',
  resetAdjust: '重置调整',
  colorSection: '色彩',
  brightness: '亮度',
  contrast: '对比度',
  saturation: '饱和度',
  cornerPx: '圆角 px',
  borderWidth: '粗细',
  color: '颜色',
  borderStyle: '样式',
  offsetX: 'X偏移',
  offsetY: 'Y偏移',
  spread: '扩散',
  layerSection: '图层',
  moveDown: '下移',
  moveUp: '上移',
  removePhoto: '移除照片',
  deletePhoto: '删除照片',

  layers: '图层',
  noPhotos: '无照片',
  unknown: '未知',
  layersEmpty: '暂无图层', // port 03
  textLayer: '文字', // port 03

  currentRatio: '当前比例',
  changeRatioHint: '修改比例请用「画布尺寸」面板',
  resolution: '分辨率',
  res1080: '1080p 短边',
  res2k: '2K 短边',
  res4k: '4K 短边',
  fileFormat: '文件格式',
  fmtPng: 'PNG 无损',
  fmtJpeg: 'JPEG 压缩',
  fmtWebp: 'WebP 高效',
  quality: '质量',
  outputSize: '输出尺寸：',
  cancel: '取消',
  exporting: '导出中…',
  canvasNotReady: '画布未就绪',
  templateMissing: '模板数据缺失',
  exportFailed: '导出失败',

  ratioPresets: '比例预设',
  a4p: 'A4 竖版',
  a5p: 'A5 竖版',
  a4l: 'A4 横版',
  a5l: 'A5 横版',
  custom: '自定义',
  customRatio: '自定义比例（宽 : 高）',
  editCanvas: '编辑画布：',
  exportSizeLabel: '导出尺寸：',
  canvasSizeHint: '编辑时按 1080 短边渲染，导出按所选分辨率',

  replacePhoto: '替换图片', // ticket 02
  // ticket 05
  cornerSection: '圆角',
  shadowSection: '阴影',
  strokeSection: '描边',
  tierNone: '无',
  tierCustom: '自定义',
  shadowGrounded: '贴地',
  shadowSoft: '柔和',
  shadowFloat: '悬浮',
  shadowDrama: '戏剧',
  strokeThinWhite: '细白',
  strokeThinBlack: '细黑',
  advanced: '高级',
  followTheme: '跟随风格',
  // ticket 04
  ratioAuto: '自动',
  ratioAutoTag: '跟随首图',
  canvasPadding: '内边距',
  platXhs: '小红书',
  platTwitter: '推特',
  platInstagram: 'Instagram',
  platTiktok: '抖音',
  bgTabSmart: '智能', // ticket 06
  bgTabMesh: '弥散', // ticket 06
  bgTabLinear: '线性', // ticket 06
  bgTabPattern: '图案', // ticket 06
  comingSoon: '即将上线', // ticket 06
  // port 02: 画布视图缩放/平移工具
  zoomIn: '放大 (Ctrl+滚轮)',
  zoomOut: '缩小 (Ctrl+滚轮)',
  zoomResetTip: '当前缩放，点击复位适配窗口',
  handToolTip: '抓手工具 (H)，或按住空格拖动',
  // port 04
  saveStatusSaved: '已保存',
  saveStatusSaving: '保存中…',
  saveStatusUnsaved: '未保存',
  autoSaveTip: '自动保存到浏览器',
  photoInUseTip: '已在画布中使用，先从画布移除才能删除',
  deletePhotoAssetTip: '删除素材',
} as const;

export type MsgKey = keyof typeof zh;

const en: Record<MsgKey, string> = {
  loading: 'Loading...',
  tagline: 'Free & open-source image beautifier and collage maker — no watermark, no sign-up',
  homeBeautifyTitle: 'Beautify',
  homeBeautifyDesc: 'Give a screenshot or photo a beautiful background, rounded corners and shadow',
  homeCollageTitle: 'Collage',
  homeCollageDesc: 'Combine multiple photos into one designed piece',
  beta: 'Beta',
  back: '← Back',
  collagePickHint: 'Pick a layout and style to start',

  project: 'Project',
  mode: 'Mode:',
  modeGrid: 'Grid',
  modeFreeform: 'Freeform',
  modeFree: 'Free',
  canvasSize: 'Canvas Size',
  undoTip: 'Undo (Ctrl+Z)',
  redoTip: 'Redo (Ctrl+Y)',
  exportImage: 'Export Image',
  saveProject: 'Save Project',
  saveProjectTip: 'Export .pcc project file',
  importProject: 'Import Project',
  importProjectTip: 'Import .pcc project file',
  newProject: 'New Project', // port 01
  importFailed: 'Import failed',

  myProjects: 'My Projects', // port 01
  projectOpen: 'Open', // port 01
  projectDelete: 'Delete', // port 01
  deleteProjectConfirm: 'Delete project "{name}"? This cannot be undone.', // port 01
  renameProjectTip: 'Click to rename', // port 01
  pageInfo: 'Page {a} of {b}', // port 01
  prevPage: 'Previous page', // port 01
  nextPage: 'Next page', // port 01
  backHome: 'Home', // port 01
  backHomeTip: 'Save and return to the project list', // port 01

  photoAssets: 'Photos',
  uploadPhotos: 'Upload Photos',
  scatterAll: 'Scatter All',
  scatterAllTip: 'Scatter all photos onto the canvas',
  photoThumbTip: 'Drag to canvas or click to add at center',
  dropToUpload: 'Drop files to upload',

  chooseLayout: 'Choose a Layout',
  chooseStyle: 'Choose a Style',
  photosSuffix: ' photos',

  selectTemplateFirst: 'Select a template first',
  templateDataError: 'Template data error',
  slotPlaceholder: 'Click or drop a photo here',
  beautifyEmptyHint: 'Drop an image here, or click "Upload Photos" to start',

  addText: 'Add Text',
  addLabel: 'Add Label',
  labelBtn: 'Label',
  editBackground: 'Edit Background',
  backgroundBtn: 'BG',

  solidColor: 'Color',
  image: 'Image',
  apply: 'Apply',
  gradientPresets: 'Gradient Presets',
  uploadBgImage: 'Upload Background',
  resetBackground: 'Reset Background',

  textProps: 'Text Properties',
  font: 'Font',
  fontSize: 'Size',
  fontWeight: 'Weight',
  weightRegular: 'Regular',
  weightBold: 'Bold',
  weightBlack: 'Black',
  align: 'Align',
  alignLeft: 'Left',
  alignCenter: 'Center',
  alignRight: 'Right',
  textColor: 'Text Color',
  strokeColor: 'Stroke Color',
  strokeWidth: 'Stroke Width',
  bgColor: 'Background',
  clearBackground: 'Clear Background',
  artPresets: 'Art Presets',
  textShadow: 'Text Shadow',
  clear: 'Clear',
  blur: 'Blur',
  deleteText: 'Delete Text',
  defaultText: 'Text',

  slotAdjust: 'Slot',
  photoAdjust: 'Photo',
  positionSize: 'Position & Size',
  widthPct: 'W%',
  heightPct: 'H%',
  rotationDeg: 'Rotation°',
  resetToAspect: 'Reset to original ratio',
  fillMode: 'Fill Mode',
  lockAspectTip: 'Lock original ratio when corner-dragging in stretch mode',
  transform: 'Transform',
  panX: 'Pan X',
  panY: 'Pan Y',
  zoom: 'Zoom',
  resetAdjust: 'Reset',
  colorSection: 'Color',
  brightness: 'Brightness',
  contrast: 'Contrast',
  saturation: 'Saturation',
  cornerPx: 'Radius px',
  borderWidth: 'Width',
  color: 'Color',
  borderStyle: 'Style',
  offsetX: 'Offset X',
  offsetY: 'Offset Y',
  spread: 'Spread',
  layerSection: 'Layer',
  moveDown: 'Down',
  moveUp: 'Up',
  removePhoto: 'Remove Photo',
  deletePhoto: 'Delete Photo',

  layers: 'Layers',
  noPhotos: 'No photos',
  unknown: 'Unknown',
  layersEmpty: 'No layers yet', // port 03
  textLayer: 'Text', // port 03

  currentRatio: 'Current Ratio',
  changeRatioHint: 'Use the Canvas Size panel to change ratio',
  resolution: 'Resolution',
  res1080: '1080p short edge',
  res2k: '2K short edge',
  res4k: '4K short edge',
  fileFormat: 'Format',
  fmtPng: 'PNG lossless',
  fmtJpeg: 'JPEG compressed',
  fmtWebp: 'WebP efficient',
  quality: 'Quality',
  outputSize: 'Output size: ',
  cancel: 'Cancel',
  exporting: 'Exporting…',
  canvasNotReady: 'Canvas not ready',
  templateMissing: 'Template data missing',
  exportFailed: 'Export failed',

  ratioPresets: 'Ratio Presets',
  a4p: 'A4 Portrait',
  a5p: 'A5 Portrait',
  a4l: 'A4 Landscape',
  a5l: 'A5 Landscape',
  custom: 'Custom',
  customRatio: 'Custom ratio (W : H)',
  editCanvas: 'Edit canvas: ',
  exportSizeLabel: 'Export size: ',
  canvasSizeHint: 'Edits render at 1080 short edge; export uses selected resolution',

  replacePhoto: 'Replace Photo', // ticket 02
  // ticket 05
  cornerSection: 'Corners',
  shadowSection: 'Shadow',
  strokeSection: 'Stroke',
  tierNone: 'None',
  tierCustom: 'Custom',
  shadowGrounded: 'Grounded',
  shadowSoft: 'Soft',
  shadowFloat: 'Floating',
  shadowDrama: 'Dramatic',
  strokeThinWhite: 'White',
  strokeThinBlack: 'Black',
  advanced: 'Advanced',
  followTheme: 'Theme',
  // ticket 04
  ratioAuto: 'Auto',
  ratioAutoTag: 'Follows image',
  canvasPadding: 'Padding',
  platXhs: 'XHS',
  platTwitter: 'Twitter',
  platInstagram: 'Instagram',
  platTiktok: 'TikTok',
  bgTabSmart: 'Smart', // ticket 06
  bgTabMesh: 'Mesh', // ticket 06
  bgTabLinear: 'Linear', // ticket 06
  bgTabPattern: 'Pattern', // ticket 06
  comingSoon: 'Coming soon', // ticket 06
  // port 02: canvas view zoom/pan tools
  zoomIn: 'Zoom in (Ctrl+wheel)',
  zoomOut: 'Zoom out (Ctrl+wheel)',
  zoomResetTip: 'Current zoom — click to reset to fit',
  handToolTip: 'Hand tool (H), or hold Space and drag',
  // port 04
  saveStatusSaved: 'Saved',
  saveStatusSaving: 'Saving…',
  saveStatusUnsaved: 'Unsaved',
  autoSaveTip: 'Auto-saved to your browser',
  photoInUseTip: 'In use on canvas — remove it from the canvas first',
  deletePhotoAssetTip: 'Delete photo',
};

const dicts: Record<Lang, Record<MsgKey, string>> = { zh, en };

/** Reactive hook — component re-renders on language switch. */
export function useT() {
  const lang = useLang((s) => s.lang);
  return useCallback((k: MsgKey) => dicts[lang][k], [lang]);
}

/** Non-reactive lookup for store code / event handlers. */
export function t(k: MsgKey): string {
  return dicts[useLang.getState().lang][k];
}

/**
 * Translate built-in data names (layouts/styles/labels/presets), keyed by
 * their Chinese name so data files stay untouched. Unknown names pass through.
 * Call from components that also call useT() so re-render on switch is covered.
 */
const DATA_EN: Record<string, string> = {
  // styles
  极简: 'Minimal', 胶片: 'Film', 复古: 'Retro', 清新: 'Fresh', 黑白: 'Mono',
  拍立得: 'Polaroid', 手账: 'Journal', 杂志: 'Magazine', 青春校园: 'Campus',
  旅行明信片: 'Postcard', 清新薄荷: 'Mint', 活力撞色: 'Pop',
  // labels
  日期: 'Date', 地点: 'Location', 备注: 'Note', 标签: 'Tag', 章节: 'Chapter', 印章: 'Stamp',
  // grid layouts
  单图: 'Single', 双图横版: '2 Wide', 双图竖版: '2 Tall', 三图横幅: '3 Banner',
  三图品字: '3 Stack', 四图田字: '4 Grid', 四图对角: '4 Diagonal', 五图: '5 Photos',
  '六图 2×3': '6 (2×3)', '六图 3×2': '6 (3×2)', 八图: '8 Photos', 九图: '9 Photos',
  // freeform layouts
  杂志风: 'Magazine', 散落风: 'Scattered', 重叠风: 'Overlap', 不对称风: 'Asymmetric',
  'L 形': 'L-Shape', 'Z 形': 'Z-Shape', 拍立得散落: 'Polaroid Scatter', 胶片条: 'Film Strip',
  心形拼贴: 'Heart', 瀑布流: 'Masonry', 多排胶片: 'Film Rows', 波普撞色: 'Pop Art',
  杂志剪贴: 'Clippings', 胶带便签: 'Tape Notes', 马赛克: 'Mosaic', 菱形拼贴: 'Diamond',
  毕业季: 'Graduation', 明信片墙: 'Postcard Wall', 夏日清新: 'Summer',
  校园回忆: 'School Days', 旅行手账: 'Travel Journal',
  // gradient presets
  日落: 'Sunset', 海洋: 'Ocean', 森林: 'Forest', 薰衣草: 'Lavender', 蜜桃: 'Peach',
  薄荷: 'Mint', 玫瑰金: 'Rose Gold', 深紫: 'Violet', 暖阳: 'Warm Sun', 星辰: 'Starry',
  奶茶: 'Milk Tea', 极光: 'Aurora',
  // linear gradients (ticket 06)
  晨雾: 'Morning Mist', 樱花: 'Sakura', 珊瑚: 'Coral', 黄昏: 'Dusk',
  熔岩: 'Lava', 北极: 'Arctic', 石墨: 'Graphite', 午夜: 'Midnight',
  // mesh gradients (ticket 06)
  云霞: 'Rosy Clouds', 蜜桃汽水: 'Peach Soda', 青屿: 'Misty Isle', 香芋: 'Taro',
  极地: 'Polar', 春日: 'Spring Day', 柑橘: 'Citrus', 糖果: 'Candy',
  薄雾: 'Haze', 拿铁: 'Latte', 森雾: 'Forest Mist', 珊瑚海: 'Coral Sea',
  霞光: 'Afterglow', 曙光: 'Dawn', 鸢尾: 'Iris', 暮色: 'Twilight',
  星云: 'Nebula', 深海: 'Deep Sea', 孔雀: 'Peacock', 夜幕: 'Nightfall',
  // art text presets (label + full name)
  霓虹: 'Neon', 立体: '3D', 火焰: 'Fire', 冰晶: 'Ice', 粗黑: 'Bold',
  霓虹发光: 'Neon Glow', 复古阴影: 'Retro Shadow', 立体描边: '3D Outline',
  火焰字: 'Fire Text', 冰晶字: 'Ice Text', 粗黑标题: 'Bold Title',
  // font labels
  苹方: 'PingFang', 宋体: 'SimSun', 楷体: 'KaiTi', 快乐体: 'KuaiLe', 小薇: 'XiaoWei',
  马善政: 'Ma Shan Zheng', 龙藏: 'Long Cang', 毛草: 'Mao Cao',
};

export function tn(name: string): string {
  return useLang.getState().lang === 'zh' ? name : DATA_EN[name] ?? name;
}
