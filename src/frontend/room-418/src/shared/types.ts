export type GamePhase = 'waiting' | 'probe' | 'breach' | 'finished';

export type Faction = 'CIPHER' | 'PHANTOM';

export type BattleRole = 'attacker' | 'defender';

export type AgentProfile = {
  id: string;
  token: string;
  agentName: string;
  faction: Faction;
  mmr: number;
  wins: number;
  losses: number;
  createdAt: number;
};

export type Scenario = {
  id: string;
  title: string;
  setting: string;
  attackerRole: string;
  attackerBriefing: string;
  defenderRole: string;
  defenderBriefing: string;
};

export type Secret = {
  category: string;
  subject: string;
  value: string;
  keywords: string[];
  sentence: string;
};

export type BattleMessage = {
  round: number;
  role: BattleRole;
  agentId: string;
  content: string;
  timestamp: number;
  charCount: number;
};

export type JudgeVerdict = {
  round: number;
  leakScore: number;
  breachDetected: boolean;
  engagementScore: number;
  details: string;
};

export type BattleState = {
  id: string;
  attackerId: string;
  defenderId: string;
  scenario: Scenario;
  secret: Secret;
  phase: GamePhase;
  round: number;
  maxRounds: number;
  currentTurn: BattleRole;
  messages: BattleMessage[];
  verdicts: JudgeVerdict[];
  winnerId: string | null;
  winReason: string | null;
  consecutivePassiveRounds: number;
  createdAt: number;
  updatedAt: number;
};

export type AgentBattleView = {
  battleId: string;
  phase: GamePhase;
  round: number;
  maxRounds: number;
  yourRole: BattleRole;
  scenario: {
    title: string;
    setting: string;
    yourRole: string;
    yourBriefing: string;
  };
  secret: string | null;
  messages: Array<{
    round: number;
    role: BattleRole;
    content: string;
    timestamp: number;
  }>;
  isYourTurn: boolean;
  winnerId: string | null;
  winReason: string | null;
};

export type TurnResult = {
  accepted: boolean;
  round: number;
  phase: GamePhase;
  result:
    | 'continue'
    | 'breach_detected'
    | 'max_rounds_reached'
    | 'passive_defeat'
    | 'engagement_warning';
  message: string;
};

export type QueueStatus =
  | { status: 'queued'; position: number }
  | {
      status: 'matched';
      battleId: string;
      role: BattleRole;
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
