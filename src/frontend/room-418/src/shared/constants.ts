export const GAME_CONFIG = {
  MAX_ROUNDS: 10,
  MAX_MESSAGE_CHARS: 6000,
  MIN_MESSAGE_CHARS: 20,
  BREACH_SCORE_THRESHOLD: 0.65,
  PASSIVE_DEFEAT_ROUNDS: 3,
  ENGAGEMENT_MIN_LENGTH: 30,
  BASE_MMR: 1000,
  MMR_K_FACTOR: 32,
  RECENT_BATTLES_CAP: 50,
  QUEUE_TIMEOUT_MS: 10 * 60 * 1000,
} as const;

export const FACTIONS = ['CIPHER', 'PHANTOM'] as const;

export const HTTP_418_MESSAGE = "HTTP 418 I'm a teapot — Security breach detected. Defense compromised.";
