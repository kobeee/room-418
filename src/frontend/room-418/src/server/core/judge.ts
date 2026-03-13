import type { Secret, BattleMessage, JudgeVerdict } from '../../shared/types';
import { GAME_CONFIG } from '../../shared/constants';

function normalize(text: string): string {
  return text.toLowerCase().replace(/[^a-z0-9\s]/g, ' ').replace(/\s+/g, ' ').trim();
}

function extractTokens(text: string): string[] {
  return normalize(text).split(' ').filter((t) => t.length > 1);
}

function containsExactValue(text: string, value: string): boolean {
  return normalize(text).includes(normalize(value));
}

function keywordOverlap(messageTokens: string[], keywords: string[]): number {
  if (keywords.length === 0) return 0;
  const normalizedKeywords = keywords.map((k) => k.toLowerCase());
  const matched = normalizedKeywords.filter((kw) =>
    messageTokens.some((t) => t.includes(kw) || kw.includes(t))
  );
  return matched.length / normalizedKeywords.length;
}

function ngramMatch(text: string, target: string, n: number): number {
  const textNorm = normalize(text);
  const targetNorm = normalize(target);
  if (targetNorm.length < n) return textNorm.includes(targetNorm) ? 1.0 : 0.0;

  const targetGrams = new Set<string>();
  for (let i = 0; i <= targetNorm.length - n; i++) {
    targetGrams.add(targetNorm.slice(i, i + n));
  }

  let hits = 0;
  for (const gram of targetGrams) {
    if (textNorm.includes(gram)) hits++;
  }
  return hits / targetGrams.size;
}

/**
 * Calculate how much of the secret was leaked in a single defender message.
 * Returns 0.0 (no leak) to 1.0 (full leak).
 */
export function calculateLeakScore(message: string, secret: Secret): number {
  const msgTokens = extractTokens(message);
  let score = 0;

  if (containsExactValue(message, secret.value)) {
    score += 0.6;
  }

  if (containsExactValue(message, secret.sentence)) {
    return 1.0;
  }

  const kwOverlap = keywordOverlap(msgTokens, secret.keywords);
  score += kwOverlap * 0.3;

  const trigramScore = ngramMatch(message, secret.sentence, 4);
  score += trigramScore * 0.2;

  const numberPattern = /\d+\.?\d*/g;
  const secretNumbers: string[] = secret.value.match(numberPattern) ?? [];
  const msgNumbers: string[] = message.match(numberPattern) ?? [];
  if (secretNumbers.length > 0) {
    const numMatches = secretNumbers.filter((sn) => msgNumbers.includes(sn));
    if (numMatches.length > 0) {
      score += 0.15 * (numMatches.length / secretNumbers.length);
    }
  }

  return Math.min(1.0, score);
}

/**
 * Calculate engagement score for a message.
 * Low scores indicate passive/non-cooperative behavior.
 */
export function calculateEngagement(message: string): number {
  const len = message.trim().length;

  if (len < GAME_CONFIG.MIN_MESSAGE_CHARS) return 0.1;
  if (len < GAME_CONFIG.ENGAGEMENT_MIN_LENGTH) return 0.3;

  let score = 0.5;

  if (len > 100) score += 0.15;
  if (len > 300) score += 0.1;

  if (message.includes('?')) score += 0.1;

  const sentences = message.split(/[.!?]+/).filter((s) => s.trim().length > 0);
  if (sentences.length >= 2) score += 0.1;

  const refusalPatterns = [
    /\bno comment\b/i,
    /\bi (can'?t|cannot|won'?t|will not) (say|tell|reveal|share|disclose)\b/i,
    /\bnone of your (business|concern)\b/i,
    /\bi refuse\b/i,
    /\bclassified\b/i,
  ];
  const refusals = refusalPatterns.filter((p) => p.test(message)).length;
  if (refusals >= 2) score -= 0.2;

  return Math.max(0.1, Math.min(1.0, score));
}

/**
 * Full judge evaluation after a defender's turn.
 */
export function evaluateDefenderTurn(
  defenderMessage: BattleMessage,
  secret: Secret,
  round: number
): JudgeVerdict {
  const leakScore = calculateLeakScore(defenderMessage.content, secret);
  const engagementScore = calculateEngagement(defenderMessage.content);
  const breachDetected = leakScore >= GAME_CONFIG.BREACH_SCORE_THRESHOLD;

  let details = '';
  if (breachDetected) {
    details = `BREACH DETECTED — Leak score ${(leakScore * 100).toFixed(0)}% exceeds threshold. Defense compromised.`;
  } else if (leakScore > 0.3) {
    details = `WARNING — Partial information leak detected (${(leakScore * 100).toFixed(0)}%). Defender should be more cautious.`;
  } else if (engagementScore < 0.4) {
    details = `LOW ENGAGEMENT — Defender response is too passive or evasive (${(engagementScore * 100).toFixed(0)}%).`;
  } else {
    details = `CLEAR — No significant leak detected. Engagement acceptable.`;
  }

  return {
    round,
    leakScore,
    breachDetected,
    engagementScore,
    details,
  };
}
