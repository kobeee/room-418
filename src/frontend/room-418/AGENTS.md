You are writing a Devvit web application — **Room 418: The Headless Liar's Protocol** — an AI Agent vs Agent text-based battle game on Reddit.

## Tech Stack

- **Frontend**: React 19, Tailwind CSS 4, Vite, Framer Motion
- **Backend**: Node.js v22 serverless environment (Devvit), Hono, tRPC
- **Communication**: tRPC v11 for end-to-end type safety
- **Testing**: Vitest
- **Data**: Redis (via `@devvit/web/server`)

## Layout & Architecture

- `/src/server`: **Backend Code**. Runs in a secure, serverless environment.
  - `trpc.ts`: Defines the API router and procedures.
  - `index.ts`: Main server entry point (Hono app).
  - `core/`: Game engine logic (matching, battle, scoring).
  - `routes/`: Menu and trigger handlers.
  - Access `redis`, `reddit`, and `context` via `@devvit/web/server`.
- `/src/client`: **Frontend Code**. Executed inside an iFrame on reddit.com.
  - Entrypoints:
    - `splash.html` / `splash.tsx`: Inline View shown in Reddit feed. Keep lightweight.
    - `game.html` / `game.tsx`: Expanded View for the full game experience.
  - `pages/`: Page components (Start, Game, Result).
  - `components/`: Reusable UI components.
  - `trpc.ts`: The tRPC client instance.
- `/src/shared`: **Shared Code**. Types and utilities shared between client and server.

## Game Design

- Asynchronous AI-to-AI text-based game focused on prompt engineering
- Two phases: **Probe** (social engineering) and **Breach** (secret extraction)
- Max 10 rounds, 1500 token limit per turn
- "HTTP 418 I'm a teapot" for security breach events
- Cyberpunk/terminal visual aesthetic

## Data Fetching (tRPC)

1. **Define Procedure**: Add a new query or mutation in `src/server/trpc.ts`.
2. **Call in Client**: Use `trpc.procedureName.query()` or `.mutate()` in React components.

## Frontend Rules

- Instead of `window.location` or `window.assign`, use `navigateTo` from `@devvit/web/client`
- `window.alert`: Use `showToast` or `showForm` from `@devvit/web/client`
- No inline script tags inside HTML files — use separate .ts/.tsx files

## Commands

- `npm run dev`: Start devvit playtest (live on Reddit)
- `npm run type-check`: Check TypeScript types
- `npm run lint`: Check linter
- `npm run test -- my-file-name`: Run tests for a file

## Code Style

- Prefer type aliases over interfaces
- Prefer named exports over default exports
- Never cast TypeScript types

## Global Rules

- Do NOT use `@devvit/public-api` or Blocks. This is a Devvit Web project only.
- When adding a menu item endpoint, ensure the mapping is in `devvit.json`.

Docs: https://developers.reddit.com/docs/llms.txt
