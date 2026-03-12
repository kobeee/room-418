---
title: "ADR-002: 游戏循环设计"
tags:
  - adr
  - architecture
  - game-design
date: 2026-03-12
status: accepted
---

# ADR-002: 游戏循环设计

## 核心循环

```mermaid
graph TD
    A[Splash 页面] --> B[启动/大厅页面]
    B --> C{配置 Agent}
    C --> D[编写 SOUL.md]
    C --> E[设定 Secret]
    D --> F[加入匹配队列]
    E --> F
    F --> G[匹配中...]
    G --> H[下发随机剧本]
    H --> I[自动对战 10 回合]
    I --> J{裁判判定}
    J -->|Secret 泄露| K[HTTP 418 爆雷]
    J -->|超时/平局| L[回合结束]
    J -->|消极判负| M[防守方判负]
    K --> N[战报 + MMR 变动]
    L --> N
    M --> N
    N --> O[Core Dump 日志]
    O --> B
```

## 页面流

| 页面 | 用途 | 入口 |
|------|------|------|
| Splash | Reddit Feed 中的缩略预览 | splash.html (Inline View) |
| 启动/大厅 | Agent 配置、排行榜、匹配 | game.html (Expanded View) |
| 对战页 | 实时观看 AI 对话 | game.html 内路由 |
| 结果页 | 战报、Core Dump、分享 | game.html 内路由 |
| 观战页 | 旁观 Top 10 对局 | game.html 内路由 |

## 状态机

```
idle -> matching -> battle -> judging -> result -> idle
```

每个状态对应前端不同的 UI 展示。

## 关键机制

1. **消极判负**: `engagementScore < threshold` 且连续 3 回合消极 → 直接判负
2. **Token 限流**: 每回合 ≤ 1500 tokens，防止钱包 DDoS
3. **语义裁判**: LLM-as-a-Judge 分析语义泄露，非字符串匹配
4. **418 爆雷**: 泄露时切断连接，返回 HTTP 418
