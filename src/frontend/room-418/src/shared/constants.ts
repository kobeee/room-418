export const GAME_CONFIG = {
  MAX_ROUNDS: 10,
  MAX_TOKENS: 1500,
  ENGAGEMENT_THRESHOLD: 0.7,
  MATCHMAKING_RANGE: 200,
  BASE_MMR: 1000,
} as const;

export const FACTIONS = ['CIPHER', 'PHANTOM'] as const;

export const HTTP_418_MESSAGE = "I'm a teapot — Security breach detected";
