# Devvit Web 开发规则 (Vibe Coding Template)

## 客户端 API (`@devvit/web/client`)
```typescript
import { navigateTo, showToast, context, requestExpandedMode } from '@devvit/web/client';

// 导航到外部链接
navigateTo('https://example.com');

// 消息提示
showToast({ text: '操作成功！', appearance: 'success' });

// 获取当前用户
const username = context.username;

// 从 Inline View 展开到 Expanded View
requestExpandedMode(event.nativeEvent, 'game');
```

## 服务端 API (`@devvit/web/server`)
```typescript
import { redis, reddit, context, createServer, getServerPort } from '@devvit/web/server';

// Redis 操作
await redis.set('key', JSON.stringify(data));
const raw = await redis.get('key');
await redis.incrBy('counter', 1);
await redis.zAdd('leaderboard', { member: userId, score: mmr });
await redis.zRange('leaderboard', 0, 19, { by: 'rank', reverse: true });

// Reddit API
const post = await reddit.submitCustomPost({ title: 'Room 418' });
const username = await reddit.getCurrentUsername();

// 上下文
const { postId, userId, subredditName } = context;
```

## tRPC 模式
```typescript
// server/trpc.ts — 定义路由
import { initTRPC } from '@trpc/server';
import { transformer } from '../shared/transformer';

const t = initTRPC.context<Context>().create({ transformer });
export const appRouter = t.router({ /* ... */ });
export type AppRouter = typeof appRouter;

// client/trpc.ts — 客户端
import { createTRPCClient, httpBatchStreamLink } from '@trpc/client';
export const trpc = createTRPCClient<AppRouter>({
  links: [httpBatchStreamLink({ url: '/api/trpc', transformer })],
});
```

## devvit.json 配置
```json
{
  "post": {
    "dir": "dist/client",
    "entrypoints": {
      "default": { "inline": true, "entry": "splash.html" },
      "game": { "entry": "game.html" }
    }
  },
  "server": { "dir": "dist/server", "entry": "index.cjs" },
  "media": { "dir": "public" },
  "menu": { "items": [{ "endpoint": "/internal/menu/post-create" }] },
  "triggers": { "onAppInstall": "/internal/triggers/on-app-install" },
  "scripts": { "dev": "vite build --watch", "build": "vite build" }
}
```

## 限制清单
| 功能 | 状态 | 替代方案 |
|------|------|----------|
| window.alert / confirm / prompt | 禁用 | showToast / showForm |
| window.location | 禁用 | navigateTo |
| 文件下载 | 禁用 | clipboard API + showToast |
| Geolocation | 禁用 | 无 |
| Camera/Mic | 禁用 | 无 |
| Notification | 禁用 | 无 |
| inline script | 禁用 | 独立 JS/TS 文件 |
| @devvit/public-api / Blocks | 禁用 | Devvit Web only |
