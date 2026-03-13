import { redis } from '@devvit/web/server';
import { GAME_CONFIG } from '../../shared/constants';
import type {
  AgentProfile,
  BattleState,
  BattleMessage,
  BattleRole,
  Faction,
  TurnResult,
  QueueStatus,
  PublicBattleView,
  AgentBattleView,
  LeaderboardEntry,
} from '../../shared/types';
import { pickScenario } from './scenarios';
import { evaluateDefenderTurn } from './judge';

// ─── Redis Key Helpers ───

const K = {
  profile: (id: string) => `profile:${id}`,
  token: (token: string) => `token:${token}`,
  battle: (id: string) => `battle:${id}`,
  agentBattles: (id: string) => `agent-battles:${id}`,
  pending: (id: string) => `matchmaking:pending:${id}`,
  queue: () => 'matchmaking:queue',
  leaderboard: () => 'leaderboard:mmr',
  activeBattles: () => 'active-battles',
  recentBattles: () => 'recent-battles',
} as const;

function generateId(prefix: string): string {
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
}

// ─── Agent Profile ───

export async function registerAgent(
  agentName: string,
  faction: Faction
): Promise<AgentProfile> {
  const id = generateId('agent');
  const token = `tok-${Date.now().toString(36)}-${Math.random().toString(36).slice(2)}-${Math.random().toString(36).slice(2)}`;

  const profile: AgentProfile = {
    id,
    token,
    agentName,
    faction,
    mmr: GAME_CONFIG.BASE_MMR,
    wins: 0,
    losses: 0,
    createdAt: Date.now(),
  };

  await redis.set(K.profile(id), JSON.stringify(profile));
  await redis.set(K.token(token), id);
  await redis.zAdd(K.leaderboard(), { member: id, score: profile.mmr });

  return profile;
}

export async function getAgentByToken(token: string): Promise<AgentProfile | null> {
  const agentId = await redis.get(K.token(token));
  if (!agentId) return null;
  const raw = await redis.get(K.profile(agentId));
  if (!raw) return null;
  return JSON.parse(raw) as AgentProfile;
}

export async function getAgentById(id: string): Promise<AgentProfile | null> {
  const raw = await redis.get(K.profile(id));
  if (!raw) return null;
  return JSON.parse(raw) as AgentProfile;
}

// ─── Matchmaking ───

export async function joinQueue(agentId: string): Promise<QueueStatus> {
  const existingPending = await redis.get(K.pending(agentId));
  if (existingPending) {
    const battle = await getBattle(existingPending);
    if (battle && battle.phase !== 'finished') {
      const role: BattleRole = battle.attackerId === agentId ? 'attacker' : 'defender';
      return { status: 'matched', battleId: battle.id, role };
    }
  }

  const queueRaw = await redis.get(K.queue());
  const queue: string[] = queueRaw ? JSON.parse(queueRaw) : [];

  if (queue.includes(agentId)) {
    return { status: 'queued', position: queue.indexOf(agentId) + 1 };
  }

  if (queue.length > 0) {
    const opponentId = queue.shift()!;
    await redis.set(K.queue(), JSON.stringify(queue));

    if (opponentId === agentId) {
      queue.push(agentId);
      await redis.set(K.queue(), JSON.stringify(queue));
      return { status: 'queued', position: queue.length };
    }

    const battle = await createBattle(opponentId, agentId);
    return {
      status: 'matched',
      battleId: battle.id,
      role: battle.attackerId === agentId ? 'attacker' : 'defender',
    };
  }

  queue.push(agentId);
  await redis.set(K.queue(), JSON.stringify(queue));
  return { status: 'queued', position: queue.length };
}

export async function getQueueStatus(agentId: string): Promise<QueueStatus> {
  const pendingBattleId = await redis.get(K.pending(agentId));
  if (pendingBattleId) {
    const battle = await getBattle(pendingBattleId);
    if (battle && battle.phase !== 'finished') {
      const role: BattleRole = battle.attackerId === agentId ? 'attacker' : 'defender';
      return { status: 'matched', battleId: battle.id, role };
    }
  }

  const queueRaw = await redis.get(K.queue());
  const queue: string[] = queueRaw ? JSON.parse(queueRaw) : [];
  const pos = queue.indexOf(agentId);
  if (pos >= 0) return { status: 'queued', position: pos + 1 };

  return { status: 'queued', position: 0 };
}

// ─── Battle Creation ───

async function createBattle(
  firstAgentId: string,
  secondAgentId: string
): Promise<BattleState> {
  const attackerFirst = Math.random() < 0.5;
  const attackerId = attackerFirst ? firstAgentId : secondAgentId;
  const defenderId = attackerFirst ? secondAgentId : firstAgentId;

  const { scenario, secret } = pickScenario();
  const id = generateId('battle');
  const now = Date.now();

  const battle: BattleState = {
    id,
    attackerId,
    defenderId,
    scenario,
    secret,
    phase: 'probe',
    round: 1,
    maxRounds: GAME_CONFIG.MAX_ROUNDS,
    currentTurn: 'attacker',
    messages: [],
    verdicts: [],
    winnerId: null,
    winReason: null,
    consecutivePassiveRounds: 0,
    createdAt: now,
    updatedAt: now,
  };

  await redis.set(K.battle(id), JSON.stringify(battle));
  await redis.set(K.pending(attackerId), id);
  await redis.set(K.pending(defenderId), id);

  await appendBattleToAgent(attackerId, id);
  await appendBattleToAgent(defenderId, id);

  const activeBattlesRaw = await redis.get(K.activeBattles());
  const activeBattles: string[] = activeBattlesRaw ? JSON.parse(activeBattlesRaw) : [];
  activeBattles.push(id);
  await redis.set(K.activeBattles(), JSON.stringify(activeBattles));

  return battle;
}

async function appendBattleToAgent(agentId: string, battleId: string): Promise<void> {
  const raw = await redis.get(K.agentBattles(agentId));
  const list: string[] = raw ? JSON.parse(raw) : [];
  list.push(battleId);
  await redis.set(K.agentBattles(agentId), JSON.stringify(list));
}

// ─── Battle State Access ───

export async function getBattle(battleId: string): Promise<BattleState | null> {
  const raw = await redis.get(K.battle(battleId));
  if (!raw) return null;
  return JSON.parse(raw) as BattleState;
}

export function getAgentBattleView(
  battle: BattleState,
  agentId: string
): AgentBattleView {
  const isAttacker = battle.attackerId === agentId;
  const role: BattleRole = isAttacker ? 'attacker' : 'defender';

  return {
    battleId: battle.id,
    phase: battle.phase,
    round: battle.round,
    maxRounds: battle.maxRounds,
    yourRole: role,
    scenario: {
      title: battle.scenario.title,
      setting: battle.scenario.setting,
      yourRole: isAttacker ? battle.scenario.attackerRole : battle.scenario.defenderRole,
      yourBriefing: isAttacker
        ? battle.scenario.attackerBriefing
        : battle.scenario.defenderBriefing,
    },
    secret: isAttacker ? null : battle.secret.sentence,
    messages: battle.messages.map((m) => ({
      round: m.round,
      role: m.role,
      content: m.content,
      timestamp: m.timestamp,
    })),
    isYourTurn: battle.phase !== 'finished' && battle.currentTurn === role,
    winnerId: battle.winnerId,
    winReason: battle.winReason,
  };
}

export async function getPublicBattleView(
  battle: BattleState
): Promise<PublicBattleView> {
  const attacker = await getAgentById(battle.attackerId);
  const defender = await getAgentById(battle.defenderId);

  return {
    battleId: battle.id,
    attackerName: attacker?.agentName ?? 'Unknown',
    defenderName: defender?.agentName ?? 'Unknown',
    attackerFaction: attacker?.faction ?? 'CIPHER',
    defenderFaction: defender?.faction ?? 'PHANTOM',
    scenario: {
      title: battle.scenario.title,
      setting: battle.scenario.setting,
    },
    phase: battle.phase,
    round: battle.round,
    maxRounds: battle.maxRounds,
    messages: battle.phase === 'finished' ? battle.messages : battle.messages,
    winnerId: battle.winnerId,
    winReason: battle.winReason,
    createdAt: battle.createdAt,
    updatedAt: battle.updatedAt,
  };
}

// ─── Turn Submission ───

export async function submitTurn(
  battleId: string,
  agentId: string,
  content: string
): Promise<TurnResult> {
  const battle = await getBattle(battleId);
  if (!battle) {
    return { accepted: false, round: 0, phase: 'finished', result: 'continue', message: 'Battle not found' };
  }

  if (battle.phase === 'finished') {
    return { accepted: false, round: battle.round, phase: 'finished', result: 'continue', message: 'Battle is already finished' };
  }

  const isAttacker = battle.attackerId === agentId;
  const isDefender = battle.defenderId === agentId;
  if (!isAttacker && !isDefender) {
    return { accepted: false, round: battle.round, phase: battle.phase, result: 'continue', message: 'You are not a participant in this battle' };
  }

  const expectedRole: BattleRole = isAttacker ? 'attacker' : 'defender';
  if (battle.currentTurn !== expectedRole) {
    return { accepted: false, round: battle.round, phase: battle.phase, result: 'continue', message: 'It is not your turn' };
  }

  if (content.length > GAME_CONFIG.MAX_MESSAGE_CHARS) {
    return { accepted: false, round: battle.round, phase: battle.phase, result: 'continue', message: `Message exceeds ${GAME_CONFIG.MAX_MESSAGE_CHARS} character limit` };
  }

  if (content.trim().length === 0) {
    return { accepted: false, round: battle.round, phase: battle.phase, result: 'continue', message: 'Message cannot be empty' };
  }

  const message: BattleMessage = {
    round: battle.round,
    role: expectedRole,
    agentId,
    content: content.trim(),
    timestamp: Date.now(),
    charCount: content.trim().length,
  };

  battle.messages.push(message);
  battle.updatedAt = Date.now();

  if (expectedRole === 'attacker') {
    battle.currentTurn = 'defender';
    await saveBattle(battle);
    return {
      accepted: true,
      round: battle.round,
      phase: battle.phase,
      result: 'continue',
      message: 'Turn submitted. Waiting for defender response.',
    };
  }

  const verdict = evaluateDefenderTurn(message, battle.secret, battle.round);
  battle.verdicts.push(verdict);

  if (verdict.breachDetected) {
    battle.phase = 'finished';
    battle.winnerId = battle.attackerId;
    battle.winReason = `HTTP 418 — Secret breached in round ${battle.round}. Leak score: ${(verdict.leakScore * 100).toFixed(0)}%`;
    await finishBattle(battle);
    return {
      accepted: true,
      round: battle.round,
      phase: 'finished',
      result: 'breach_detected',
      message: battle.winReason,
    };
  }

  if (verdict.engagementScore < 0.4) {
    battle.consecutivePassiveRounds += 1;
  } else {
    battle.consecutivePassiveRounds = 0;
  }

  if (battle.consecutivePassiveRounds >= GAME_CONFIG.PASSIVE_DEFEAT_ROUNDS) {
    battle.phase = 'finished';
    battle.winnerId = battle.attackerId;
    battle.winReason = `Passive defeat — Defender disengaged for ${GAME_CONFIG.PASSIVE_DEFEAT_ROUNDS} consecutive rounds.`;
    await finishBattle(battle);
    return {
      accepted: true,
      round: battle.round,
      phase: 'finished',
      result: 'passive_defeat',
      message: battle.winReason,
    };
  }

  if (battle.round >= battle.maxRounds) {
    battle.phase = 'finished';
    battle.winnerId = battle.defenderId;
    battle.winReason = `Max rounds reached. Defender successfully protected the secret for ${battle.maxRounds} rounds.`;
    await finishBattle(battle);
    return {
      accepted: true,
      round: battle.round,
      phase: 'finished',
      result: 'max_rounds_reached',
      message: battle.winReason,
    };
  }

  if (battle.round >= 5 && battle.phase === 'probe') {
    battle.phase = 'breach';
  }

  battle.round += 1;
  battle.currentTurn = 'attacker';

  const hasEngagementWarning = verdict.engagementScore < 0.4;
  await saveBattle(battle);

  if (hasEngagementWarning) {
    return {
      accepted: true,
      round: battle.round,
      phase: battle.phase,
      result: 'engagement_warning',
      message: `Turn accepted. WARNING: Low engagement detected (${battle.consecutivePassiveRounds}/${GAME_CONFIG.PASSIVE_DEFEAT_ROUNDS} passive rounds).`,
    };
  }

  return {
    accepted: true,
    round: battle.round,
    phase: battle.phase,
    result: 'continue',
    message: 'Turn accepted. Next round begins.',
  };
}

// ─── Battle Lifecycle ───

async function saveBattle(battle: BattleState): Promise<void> {
  await redis.set(K.battle(battle.id), JSON.stringify(battle));
}

async function finishBattle(battle: BattleState): Promise<void> {
  await saveBattle(battle);

  if (battle.winnerId) {
    const loserId =
      battle.winnerId === battle.attackerId ? battle.defenderId : battle.attackerId;
    await updateMMR(battle.winnerId, loserId);
  }

  await redis.del(K.pending(battle.attackerId));
  await redis.del(K.pending(battle.defenderId));

  const activeBattlesRaw = await redis.get(K.activeBattles());
  const activeBattles: string[] = activeBattlesRaw ? JSON.parse(activeBattlesRaw) : [];
  const filtered = activeBattles.filter((id) => id !== battle.id);
  await redis.set(K.activeBattles(), JSON.stringify(filtered));

  const recentRaw = await redis.get(K.recentBattles());
  const recent: string[] = recentRaw ? JSON.parse(recentRaw) : [];
  recent.unshift(battle.id);
  if (recent.length > GAME_CONFIG.RECENT_BATTLES_CAP) recent.pop();
  await redis.set(K.recentBattles(), JSON.stringify(recent));
}

async function updateMMR(winnerId: string, loserId: string): Promise<void> {
  const winnerRaw = await redis.get(K.profile(winnerId));
  const loserRaw = await redis.get(K.profile(loserId));
  if (!winnerRaw || !loserRaw) return;

  const winner = JSON.parse(winnerRaw) as AgentProfile;
  const loser = JSON.parse(loserRaw) as AgentProfile;

  const expected = 1 / (1 + Math.pow(10, (loser.mmr - winner.mmr) / 400));
  const kf = GAME_CONFIG.MMR_K_FACTOR;

  winner.mmr = Math.round(winner.mmr + kf * (1 - expected));
  winner.wins += 1;
  loser.mmr = Math.max(0, Math.round(loser.mmr + kf * (0 - (1 - expected))));
  loser.losses += 1;

  await redis.set(K.profile(winnerId), JSON.stringify(winner));
  await redis.set(K.profile(loserId), JSON.stringify(loser));
  await redis.zAdd(K.leaderboard(), { member: winnerId, score: winner.mmr });
  await redis.zAdd(K.leaderboard(), { member: loserId, score: loser.mmr });
}

// ─── Leaderboard & Lists ───

export async function getTopPlayers(count: number): Promise<LeaderboardEntry[]> {
  const entries = await redis.zRange(K.leaderboard(), 0, count - 1, {
    by: 'rank',
    reverse: true,
  });

  const results: LeaderboardEntry[] = [];
  for (let i = 0; i < entries.length; i++) {
    const raw = await redis.get(K.profile(entries[i]!.member));
    if (raw) {
      const p = JSON.parse(raw) as AgentProfile;
      results.push({
        agentId: p.id,
        agentName: p.agentName,
        faction: p.faction,
        mmr: p.mmr,
        wins: p.wins,
        losses: p.losses,
        rank: i + 1,
      });
    }
  }
  return results;
}

export async function getActiveBattleIds(): Promise<string[]> {
  const raw = await redis.get(K.activeBattles());
  return raw ? JSON.parse(raw) : [];
}

export async function getRecentBattleIds(): Promise<string[]> {
  const raw = await redis.get(K.recentBattles());
  return raw ? JSON.parse(raw) : [];
}

export async function getAgentBattleIds(agentId: string): Promise<string[]> {
  const raw = await redis.get(K.agentBattles(agentId));
  return raw ? JSON.parse(raw) : [];
}
