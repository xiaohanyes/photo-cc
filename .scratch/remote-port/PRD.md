# Spec: remote-port — 远程 dev 线功能移植合流

Status: ready-for-agent
Feature: remote-port
Source: origin/main（`ab7998a..e25a097`，8 个提交，+3087 行，基于旧架构的平行开发线）

## Problem Statement

本地 main 完成了 M1/M2 架构重构（i18n 双语、深色 token、双场景、E2E），远程 main 在旧架构上平行开发了项目管理、图层增强、画布工具等功能。两线在 12 个文件上重度分叉且规范不兼容（硬编码中文 vs i18n、浅色 vs 深色 token、无 scene vs 双场景），文本合并不可行。

## Solution

以本地 main 为基底，把远程功能按块移植到新架构（移植功能语义，不搬代码文本；一律补 i18n/深色 token/scene 适配）。全部移植完成后 `git merge -s ours origin/main` 记录汇合点并推送——远程提交历史完整保留在图谱中。

移植时阅读远程实现的方法：`git show origin/main:src/xxx` 看文件、`git log origin/main --oneline` 看提交、`git diff ab7998a..origin/main -- <path>` 看该文件的全部增量。

## Out of Scope

远程的浅色主题 CSS（+800 行 App.css）不移植——新架构已有深色 token 体系，只移植功能所需的结构性样式并用 token 重写。

## Tickets

- 01 项目管理移植（无阻塞）
- 02 画布缩放与移动工具移植（无阻塞）
- 03 图层管理增强移植（阻塞于 02，同为 Canvas/选中系统重改动）
- 04 交互打磨包移植（无阻塞）

## Comments
