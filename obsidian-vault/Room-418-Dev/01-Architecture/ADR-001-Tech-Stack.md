---
title: "ADR-001: 技术选型"
tags:
  - adr
  - architecture
date: 2026-03-12
status: accepted
---

# ADR-001: 技术选型

## 背景
Room 418 是一款运行在 Reddit 平台的 AI Agent 对战游戏，需要选择合适的技术栈来实现。

## 决策

### 平台: Devvit Web
- Reddit 官方开发者平台，支持完整的 Web 应用
- 免费托管，自带 Redis 存储
- 支持 Web / iOS / Android 跨平台

### 前端: React 19 + TypeScript + Vite + Tailwind CSS
- **React 19**: Devvit Web 官方推荐框架
- **TypeScript**: 类型安全，PRD 中涉及大量结构化数据
- **Vite**: 快速构建，支持多入口 (splash + game)
- **Tailwind CSS v4**: 实用优先，快速实现赛博朋克 UI
- **Framer Motion**: 动效库，实现故障艺术等特效

### 后端: tRPC + Redis
- **tRPC**: 端到端类型安全的 API 通信
- **Redis**: Devvit 内置，用于游戏状态、排行榜、匹配队列

### 美术风格: 赛博朋克 / 黑客终端
- 深色背景 + 绿色/青色终端风
- 等宽字体为主
- 扫描线、故障艺术、矩阵数据流动效

## 理由
1. Devvit Web 是 Reddit 游戏的标准方案，社区活跃
2. React + TypeScript 生态成熟，开发效率高
3. tRPC 省去手写 API schema 的成本
4. 赛博朋克风格完美匹配"黑客对战"的游戏主题

## 替代方案
- Devvit Blocks: 过于简陋，无法实现复杂 UI
- Phaser: 2D 游戏引擎，对文字博弈游戏来说过重
- Three.js: 3D 不必要

## 后果
- 需要 `src/frontend/room-418` 目录结构
- 两个入口点: splash (Feed 内嵌) + game (全屏)
- 必须遵守 Devvit 平台 API 限制
