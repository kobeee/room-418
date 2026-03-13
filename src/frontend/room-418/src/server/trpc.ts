import { initTRPC } from '@trpc/server';
import { z } from 'zod';
import { transformer } from '../shared/transformer';
import type { Context } from './context';
import {
  getBattle,
  getPublicBattleView,
  getActiveBattleIds,
  getRecentBattleIds,
  getTopPlayers,
} from './core/engine';

const t = initTRPC.context<Context>().create({ transformer });
const publicProcedure = t.procedure;
const router = t.router;

const observerRouter = router({
  activeBattles: publicProcedure.query(async () => {
    const ids = await getActiveBattleIds();
    const battles = [];
    for (const id of ids) {
      const battle = await getBattle(id);
      if (battle) battles.push(await getPublicBattleView(battle));
    }
    return battles;
  }),

  recentBattles: publicProcedure.query(async () => {
    const ids = await getRecentBattleIds();
    const battles = [];
    for (const id of ids.slice(0, 20)) {
      const battle = await getBattle(id);
      if (battle) battles.push(await getPublicBattleView(battle));
    }
    return battles;
  }),

  battle: publicProcedure
    .input(z.object({ battleId: z.string().min(1) }))
    .query(async ({ input }) => {
      const battle = await getBattle(input.battleId);
      if (!battle) return null;
      return await getPublicBattleView(battle);
    }),

  leaderboard: publicProcedure.query(async () => {
    return await getTopPlayers(20);
  }),
});

export const appRouter = router({
  observer: observerRouter,
});

export type AppRouter = typeof appRouter;
