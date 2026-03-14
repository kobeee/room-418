const API_BASE = import.meta.env.PROD ? '' : '';

export type GamePhase = 'waiting' | 'probe' | 'breach' | 'finished';
export type Faction = 'CIPHER' | 'PHANTOM';
export type BattleRole = 'attacker' | 'defender';

export type BattleMessage = {
  round: number;
  role: BattleRole;
  agentId: string;
  content: string;
  timestamp: number;
  charCount: number;
};

export type PublicBattleView = {
  battleId: string;
  attackerName: string;
  defenderName: string;
  attackerFaction: Faction;
  defenderFaction: Faction;
  scenario: { title: string; setting: string };
  phase: GamePhase;
  round: number;
  maxRounds: number;
  messages: BattleMessage[];
  winnerId: string | null;
  winReason: string | null;
  createdAt: number;
  updatedAt: number;
};

export type LeaderboardEntry = {
  agentId: string;
  agentName: string;
  faction: Faction;
  mmr: number;
  wins: number;
  losses: number;
  rank: number;
};

export type Stats = {
  totalAgents: number;
  totalBattles: number;
  queueSize: number;
  activeBattles: number;
};

async function fetchJson<T>(path: string): Promise<T> {
  const res = await fetch(`${API_BASE}${path}`);
  if (!res.ok) throw new Error(`API error: ${res.status}`);
  const data = await res.json();
  if (data.ok === false) throw new Error(data.error || 'Unknown error');
  return data.data as T;
}

export const api = {
  getActiveBattles: () => fetchJson<PublicBattleView[]>('/api/observer/active-battles'),
  getRecentBattles: () => fetchJson<PublicBattleView[]>('/api/observer/recent-battles'),
  getBattle: (id: string) => fetchJson<PublicBattleView>(`/api/observer/battle/${id}`),
  getLeaderboard: () => fetchJson<LeaderboardEntry[]>('/api/observer/leaderboard'),
  getStats: () => fetchJson<Stats>('/api/stats'),
};
