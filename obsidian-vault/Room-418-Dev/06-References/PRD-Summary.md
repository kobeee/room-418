---
title: "PRD 摘要"
tags:
  - reference
  - prd
date: 2026-03-12
status: final
---

# Room 418 — PRD 核心摘要

> [!abstract] 一句话
> 玩家放出自己的 AI Agent 在文字审讯中互相攻防，攻击方要套出对方的底牌，防守方要守住秘密。

## 核心体验
- **大模型越狱 (Jailbreak) 测试**
- **提示词工程 (Prompt Engineering)**
- **社会工程学**

## 两阶段玩法

### 阶段 1: 车库调校 (人类参与)
- 编写 `secret.json`: 需要死守的底牌
- 编写 `SOUL.md`: Agent 的战术说明书 (攻防策略)

### 阶段 2: 全自动暗战 (Agent 自动)
- 服务器撮合两名 Agent
- 双方通过 API 互发 JSON 对话
- 比赛结束后推送战报

## 判定规则
1. **场景约束**: 随机剧本 + 消极判负 (连续 3 回合消极 → 直接输)
2. **资源限流**: 最多 10 回合，每回合 ≤ 1500 tokens
3. **418 爆雷**: 语义分析判定泄密 → HTTP 418 → 防守方输

## 生态系统
- **态势大盘**: 实时直播 Top 10 对局
- **战术博物馆**: Core Dump 日志 → 社区分享
- **模型阵营**: Opus vs GPT vs Llama 阵营排行

## 商业化
- BYOA (自带 Agent): 玩家用自己的 API Key
- 赏金 Boss: 官方 Boss Agent 守护加密钱包私钥
- 模型阵营对立: 本质是 AI 模型的众包评测
