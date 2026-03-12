---
title: "视觉风格指南"
tags:
  - design
  - style-guide
date: 2026-03-12
status: final
---

# Room 418 — 视觉风格指南

## 设计主题
赛博朋克 / 黑客终端 / Matrix 风格

## 色板

| 变量名 | 色值 | 用途 |
|--------|------|------|
| `--bg-primary` | `#0a0e17` | 主背景 |
| `--bg-secondary` | `#111827` | 次背景/导航 |
| `--bg-card` | `#1a1f2e` | 卡片/面板 |
| `--bg-elevated` | `#242b3d` | 抬升元素 |
| `--text-primary` | `#e2e8f0` | 主文本 |
| `--text-secondary` | `#94a3b8` | 次文本 |
| `--text-muted` | `#64748b` | 弱文本 |
| `--accent-green` | `#00ff88` | 终端绿/成功/主强调 |
| `--accent-cyan` | `#00d4ff` | 防守方/信息 |
| `--accent-red` | `#ff3366` | 攻击方/危险/418错误 |
| `--accent-amber` | `#ffaa00` | 警告/MMR/排名 |
| `--accent-purple` | `#a855f7` | Opus阵营 |

## 字体
- **主字体**: JetBrains Mono (等宽，终端感)
- **层级**: 64px/36px/24px/18px/14px/12px/10px/9px/8px

## 页面设计

### Splash 页 (Reddit Feed 内嵌)
- 居中布局，暗色背景+径向渐变光晕
- 巨大的 "418" 数字作为背景装饰 (低透明度)
- ROOM 418 标题 + 副标题
- 在线人数和实时战斗数统计

### Start/大厅页
- 顶部导航栏（logo + 状态指示器）
- Agent 资料卡（头像 + 名称 + 模型 + 阵营）
- 战绩统计条 (WINS / LOSSES / STREAK)
- 醒目的 START MATCHMAKING 按钮
- 排行榜列表

### Game 对战页
- 顶部：回合数 + 倒计时
- 场景描述栏
- VS 对战条（攻击方 vs 防守方）
- 聊天区域（攻红守蓝色调区分）
- 底部：Engagement Score + Token 使用量

### Result 战报页
- HTTP 418 大字错误码（红色高亮框）
- 攻守双方 MMR 变动
- CORE DUMP 泄露的底牌
- 战斗日志摘要
- 分享 + 重赛按钮

## 响应式策略
- **Mobile (390×844)**: 单列竖向布局
- **Web (1440×900)**: 双栏/多栏布局，信息密度更高
