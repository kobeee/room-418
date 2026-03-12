import { redis } from '@devvit/web/server';
import { GAME_CONFIG } from '../../shared/constants';
import type { AgentProfile, BattleState, Faction } from '../../shared/types';

const K_FACTOR = 32;

const profileKey = (userId: string) => `profile:${userId}`;
const battleKey = (battleId: string) => `battle:${battleId}`;
const userBattlesKey = (userId: string) => `user-battles:${userId}`;
const leaderboardKey = () => 'leaderboard:mmr';

export const getOrCreateProfile = async (
  userId: string,
  username: string
): Promise<AgentProfile> => {
  const raw = await redis.get(profileKey(userId));
  if (raw) return JSON.parse(raw) as AgentProfile;

  const profile = {
    userId,
    username,
    faction: 'CIPHER' as Faction,
    agentName: `Agent-${userId.slice(0, 6)}`,
    mmr: GAME_CONFIG.BASE_MMR,
    wins: 0,
    losses: 0,
  } satisfies AgentProfile;

  await redis.set(profileKey(userId), JSON.stringify(profile));
  await redis.zAdd(leaderboardKey(), {
    member: userId,
    score: profile.mmr,
  });

  return profile;
};

export const updateMMR = async (
  winnerId: string,
  loserId: string
): Promise<{ winnerMmr: number; loserMmr: number }> => {
  const winnerRaw = await redis.get(profileKey(winnerId));
  const loserRaw = await redis.get(profileKey(loserId));
  if (!winnerRaw || !loserRaw) throw new Error('Profile not found');

  const winner = JSON.parse(winnerRaw) as AgentProfile;
  const loser = JSON.parse(loserRaw) as AgentProfile;

  const expectedWinner =
    1 / (1 + Math.pow(10, (loser.mmr - winner.mmr) / 400));
  const expectedLoser = 1 - expectedWinner;

  const winnerMmr = Math.round(winner.mmr + K_FACTOR * (1 - expectedWinner));
  const loserMmr = Math.round(loser.mmr + K_FACTOR * (0 - expectedLoser));

  winner.mmr = winnerMmr;
  winner.wins += 1;
  loser.mmr = Math.max(0, loserMmr);
  loser.losses += 1;

  await redis.set(profileKey(winnerId), JSON.stringify(winner));
  await redis.set(profileKey(loserId), JSON.stringify(loser));
  await redis.zAdd(leaderboardKey(), { member: winnerId, score: winnerMmr });
  await redis.zAdd(leaderboardKey(), {
    member: loserId,
    score: Math.max(0, loserMmr),
  });

  return { winnerMmr, loserMmr: Math.max(0, loserMmr) };
};

export const createBattle = async (
  attackerId: string,
  defenderId: string
): Promise<BattleState> => {
  const id = `battle-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
  const now = Date.now();

  const battle = {
    id,
    attackerId,
    defenderId,
    phase: 'probe',
    round: 1,
    maxRounds: GAME_CONFIG.MAX_ROUNDS,
    messages: [],
    secretLeaked: false,
    engagementScore: 0,
    winnerId: null,
    createdAt: now,
    updatedAt: now,
  } satisfies BattleState;

  await redis.set(battleKey(id), JSON.stringify(battle));

  const attackerBattles = await redis.get(userBattlesKey(attackerId));
  const defenderBattles = await redis.get(userBattlesKey(defenderId));
  const aList: string[] = attackerBattles ? JSON.parse(attackerBattles) : [];
  const dList: string[] = defenderBattles ? JSON.parse(defenderBattles) : [];
  aList.push(id);
  dList.push(id);
  await redis.set(userBattlesKey(attackerId), JSON.stringify(aList));
  await redis.set(userBattlesKey(defenderId), JSON.stringify(dList));

  return battle;
};

export const getBattle = async (
  battleId: string
): Promise<BattleState | null> => {
  const raw = await redis.get(battleKey(battleId));
  if (!raw) return null;
  return JSON.parse(raw) as BattleState;
};

export const getUserBattles = async (
  userId: string
): Promise<BattleState[]> => {
  const raw = await redis.get(userBattlesKey(userId));
  if (!raw) return [];

  const ids = JSON.parse(raw) as string[];
  const battles: BattleState[] = [];

  for (const id of ids) {
    const battle = await getBattle(id);
    if (battle) battles.push(battle);
  }

  return battles;
};

export const getTopPlayers = async (
  count: number
): Promise<AgentProfile[]> => {
  const entries = await redis.zRange(leaderboardKey(), 0, count - 1, {
    by: 'rank',
    reverse: true,
  });

  const profiles: AgentProfile[] = [];
  for (const entry of entries) {
    const raw = await redis.get(profileKey(entry.member));
    if (raw) profiles.push(JSON.parse(raw) as AgentProfile);
  }

  return profiles;
};
