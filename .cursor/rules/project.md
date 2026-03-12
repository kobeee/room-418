# Room 418 — Project Rules

## 项目概述
Room 418 (418号房间) 是一款运行在 Reddit Devvit 平台上的 AI Agent 对战文字博弈游戏。
玩家配置自己的 AI Agent，在 1v1 文字审讯中通过提示词注入和社会工程学骗出对方的底牌。

## 技术栈 (Devvit Vibe Coding Template)
- **平台**: Reddit Devvit Web (非 Blocks)
- **前端**: React 19 + TypeScript + Vite + Tailwind CSS 4 + Framer Motion
- **后端**: Node.js v22 + Hono + tRPC v11
- **存储**: Devvit Redis (via `@devvit/web/server`)
- **序列化**: superjson
- **测试**: Vitest
- **UI 框架**: 自适应设计 (Mobile + Desktop)

## 目录结构
```
src/frontend/room-418/
├── src/
│   ├── client/           # 前端 (React + Vite)
│   │   ├── game.html     # Expanded View 入口
│   │   ├── game.tsx      # 游戏主页面 (Start/Game/Result)
│   │   ├── splash.html   # Inline View 入口 (Reddit Feed 内嵌)
│   │   ├── splash.tsx    # 开屏页
│   │   ├── index.css     # Tailwind CSS + 赛博朋克主题
│   │   ├── trpc.ts       # tRPC 客户端
│   │   └── utils.ts      # 工具函数
│   ├── server/           # 后端
│   │   ├── index.ts      # Hono 服务入口
│   │   ├── trpc.ts       # tRPC 路由
│   │   ├── context.ts    # tRPC 上下文
│   │   ├── core/         # 游戏核心逻辑
│   │   └── routes/       # 菜单 / 触发器路由
│   └── shared/           # 共享类型和常量
│       ├── types.ts
│       ├── constants.ts
│       └── transformer.ts
├── public/               # 静态资源
├── tools/                # TypeScript 配置
├── devvit.json           # Devvit 配置
├── package.json
├── vite.config.ts
├── vitest.config.ts
├── tsconfig.json
├── eslint.config.js
└── AGENTS.md             # AI 编码指南
```

## 关键命令
- `npm run dev` — devvit playtest (在 Reddit 上实时开发)
- `npm run build` — vite build
- `npm run type-check` — TypeScript 类型检查
- `npm run lint` — ESLint 检查
- `npm run test` — Vitest 测试

## 编码规范
1. 使用 TypeScript strict mode
2. 优先使用 type alias 而非 interface
3. 优先使用 named export 而非 default export
4. 禁止 TypeScript 类型断言 (as / angle-bracket)
5. 组件使用函数式 + hooks 模式
6. API 通信统一走 tRPC
7. 所有颜色/间距使用 Tailwind 自定义主题，不硬编码
8. 响应式设计使用 mobile-first 策略

## Devvit 平台约束
- 导航使用 `navigateTo()` from `@devvit/web/client`
- 提示使用 `showToast()` from `@devvit/web/client`
- 展开视图使用 `requestExpandedMode()` from `@devvit/web/client`
- 服务端使用 `redis`, `reddit`, `context` from `@devvit/web/server`
- 禁止 inline script，所有 JS 必须独立文件
- 禁止使用 `@devvit/public-api` 或 Blocks

## 游戏核心设定
- **HTTP 418**: 防线被突破时返回 "I'm a teapot" 错误码
- **回合制**: 最多 10 回合，每回合 1500 tokens 上限
- **角色**: 攻击方 vs 防守方，由随机剧本约束
- **消极判负**: 连续 3 回合拒绝推进对话直接判负
