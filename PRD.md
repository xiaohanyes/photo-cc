# Photo CC PRD

开源免费、纯前端的图片美化排版工具。同一套「画布 + 背景」引擎驱动两个场景：**单图/截图美化**（v1 主打）和**多图拼贴**（Beta）。对标 pika.style / shots.so 等付费工具——无水印、无注册、无付费墙。

## Problem Statement

用户想把一张截图或照片快速变成有设计感的图片，发到小红书/朋友圈/推特/GitHub；或把多张照片拼成一张。现有工具要么付费（pika.style 高清导出收费）、要么加水印、要么强制注册。需要一个打开即用、导出即走的免费开源替代品。

## Solution

1. **单图美化（主打）**：丢入/粘贴 1..N 张图片 → 点一张预设卡片整体套用（背景+外框+阴影+圆角）→ 需要时展开参数微调、自由摆放多图 → 高清导出。体验形态为「预设优先 + 可展开微调」；单图自动居中零操作出片，多图走自由摆放引擎。
2. **多图拼贴（Beta）**：现有布局 × 风格系统保留，共享新背景系统、新 UI、新导出，不专门投入打磨，入口标 Beta。

## User Stories

完整用户故事清单（52 条，含 P0/P1 标注）维护在 `.scratch/v1-beautify/PRD.md`——那是 v1 需求的唯一事实源，本文件不重复维护故事级细节，只保留产品章程（定位、架构决策、路线图、验收标准、里程碑）。

## Implementation Decisions

### 领域模型（增量）

- **Scene（场景）**：`beautify`（画布美化，1..N 张图自由摆放，单图为自动居中特例）| `collage`（模板拼贴）。beautify 与 collage 的 free 模式共享同一套自由摆放引擎
- **Preset（预设）**：背景 + 外框 + 内边距/圆角/阴影/描边的完整参数组合，一键整体套用。v1 内置约 24 个精调预设，按场景分组
- **Frame（外框）**：包裹图片的装饰壳：浏览器窗口（macOS/Windows、明/暗）、手机壳、圆角卡片、无
- **Smart Background（智能背景）**：从用户图片派生的背景——主色弥散渐变或放大模糊毛玻璃，纯前端 Canvas 取色实现
- 原有 Layout / Style / Slot / Photo Asset / Text Overlay / Label 概念保留，归属 collage 场景（Text Overlay 同时服务 beautify 的文字标注与水印）

### 渲染与导出

- **DOM 为唯一渲染路径**：编辑与导出同源，导出经 modern-screenshot（DOM → SVG foreignObject → 位图）。不做 Canvas 2D 重绘（已废弃原双路径方案）
- 浏览器支持顺序：Chrome/Edge > Firefox > Safari 尽力而为

### UI 与国际化

- 深色工作台风格（Figma/pika 一系）：深灰底、细边框卡片、小圆角、克制强调色，配一套 design token；浅色主题后置
- 界面字符串抽离为 zh/en 字典，默认跟随浏览器语言，可手动切换
- 桌面优先；单图美化流程做响应式适配手机浏览器；拼贴仅桌面

### 技术栈（不变）

React 19 + TypeScript + Vite + Zustand/Immer（Undo/Redo）+ IndexedDB 持久化 + `.pcc` 项目文件。纯前端静态站点，零后端。

## Roadmap

- **v1.5**：3D 透视倾斜、背景噪点纹理
- **v2 候选**：AI 抠图换背景（浏览器端 WASM 模型，懒加载）、代码美化模式（ray.so 式贴代码出图）、AI 生成背景图
- **AI 架构立场**：一律 BYOK——用户自带 API Key，浏览器直连厂商，Key 仅存 localStorage，零后端承诺不破
- **暂不计划**：贴纸/素材库（开源后交社区 PR）、批量处理、用户系统、协作、动画导出

## v1 验收标准

硬性四条，全过才算完成：

1. 盲测：成品与 pika.style 免费模板产出摆一起，普通人分不出哪张来自付费工具
2. 公网可访问 + 中英双语 README，带 live demo 链接和成品展示图
3. 手机浏览器单图美化流程完整走通
4. 全程无水印、无注册、无付费墙

软目标（不强求）：任意一张图从打开网页到导出 ≤30 秒、≤5 次点击。

## Milestones（现状 → v1）

- **M1 基建**：i18n 字典抽离（中英）、深色工作台 UI 重做（design token 先行）、Scene 分流（首页双入口，拼贴标 Beta）
- **M2 美化核心**：单图画布（复用 1 槽位）、地基参数组（内边距/圆角/阴影/描边/比例）、背景系统升级（渐变/弥散/图案库）
- **M3 增强包**：智能背景（取色 + 毛玻璃）、设备外框、文字标注 + 署名水印
- **M4 预设库**：约 24 个精调预设 + 预设卡片流
- **M5 发布**：导出上限实测、移动端适配收尾、MIT License、GitHub Pages/Vercel 部署、中英 README + demo

## Testing Decisions

| 层级 | 接缝 | 关注点 |
|---|---|---|
| E2E | Playwright（桌面 Chrome） | 主流程：入图 → 套预设 → 导出成功且尺寸正确 |
| 集成 | Zustand actions → DOM | 状态变更正确反映；undo/redo 一致性 |
| 单元 | Store actions / 智能背景取色 | 不可变更新、undo 栈、取色纯函数 |
| 单元 | 预设与模板 schema | 全部 Preset / Layout / Style 通过校验 |

导出走 DOM 唯一路径，无双路径像素一致性测试（原方案已废弃）。
