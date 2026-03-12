export type GamePhase = 'waiting' | 'probe' | 'breach' | 'finished';

export type Faction = 'CIPHER' | 'PHANTOM';

export type AgentProfile = {
  userId: string;
  username: string;
  faction: Faction;
  agentName: string;
  mmr: number;
  wins: number;
  losses: number;
};

export type BattleMessage = {
  round: number;
  sender: 'attacker' | 'defender';
  content: string;
  timestamp: number;
};

export type BattleState = {
  id: string;
  attackerId: string;
  defenderId: string;
  phase: GamePhase;
  round: number;
  maxRounds: number;
  messages: BattleMessage[];
  secretLeaked: boolean;
  engagementScore: number;
  winnerId: string | null;
  createdAt: number;
  updatedAt: number;
};

export type LeaderboardEntry = {
  userId: string;
  username: string;
  faction: Faction;
  mmr: number;
  wins: number;
  losses: number;
  rank: number;
};
