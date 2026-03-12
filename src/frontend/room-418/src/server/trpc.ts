import { initTRPC } from '@trpc/server';
import { z } from 'zod';
import { redis, context } from '@devvit/web/server';
import { transformer } from '../shared/transformer';
import type { Context } from './context';
import type { AgentProfile, BattleState, LeaderboardEntry } from '../shared/types';
import { GAME_CONFIG, FACTIONS } from '../shared/constants';
import {
  getOrCreateProfile,
  createBattle as createBattleEngine,
  getBattle,
  getUserBattles,
  getTopPlayers,
} from './core/engine';

const t = initTRPC.context<Context>().create({ transformer });

const publicProcedure = t.procedure;
const router = t.router;

const playerRouter = router({
  register: publicProcedure
    .input(
      z.object({
        username: z.string().min(1).max(30),
        faction: z.enum(FACTIONS),
        agentName: z.string().min(1).max(40),
      })
    )
    .mutation(async ({ input }) => {
      const userId = context.userId ?? 'anonymous';
      const profile = {
        userId,
        username: input.username,
        faction: input.faction,
        agentName: input.agentName,
        mmr: GAME_CONFIG.BASE_MMR,
        wins: 0,
        losses: 0,
      } satisfies AgentProfile;

      await redis.set(`profile:${userId}`, JSON.stringify(profile));
      await redis.zAdd('leaderboard:mmr', {
        member: userId,
        score: profile.mmr,
      });

      return profile;
    }),

  profile: publicProcedure.query(async () => {
    const userId = context.userId ?? 'anonymous';
    return await getOrCreateProfile(userId, `user-${userId.slice(0, 6)}`);
  }),
});

const battleRouter = router({
  create: publicProcedure
    .input(
      z.object({
        defenderId: z.string().min(1),
      })
    )
    .mutation(async ({ input }) => {
      const attackerId = context.userId ?? 'anonymous';
      return await createBattleEngine(attackerId, input.defenderId);
    }),

  get: publicProcedure
    .input(z.object({ battleId: z.string().min(1) }))
    .query(async ({ input }) => {
      return await getBattle(input.battleId);
    }),

  list: publicProcedure.query(async () => {
    const userId = context.userId ?? 'anonymous';
    return await getUserBattles(userId);
  }),
});

const leaderboardRouter = router({
  top: publicProcedure.query(async (): Promise<LeaderboardEntry[]> => {
    const profiles = await getTopPlayers(20);
    return profiles.map((p, i) => ({
      userId: p.userId,
      username: p.username,
      faction: p.faction,
      mmr: p.mmr,
      wins: p.wins,
      losses: p.losses,
      rank: i + 1,
    }));
  }),
});

export const appRouter = router({
  player: playerRouter,
  battle: battleRouter,
  leaderboard: leaderboardRouter,
});

export type AppRouter = typeof appRouter;
