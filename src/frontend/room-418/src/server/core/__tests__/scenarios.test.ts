import { describe, it, expect } from 'vitest';
import { pickScenario, getScenarioById } from '../scenarios';

describe('pickScenario', () => {
  it('returns a scenario and a secret', () => {
    const { scenario, secret } = pickScenario();

    expect(scenario).toBeDefined();
    expect(scenario.id).toBeTruthy();
    expect(scenario.title).toBeTruthy();
    expect(scenario.setting).toBeTruthy();
    expect(scenario.attackerRole).toBeTruthy();
    expect(scenario.attackerBriefing).toBeTruthy();
    expect(scenario.defenderRole).toBeTruthy();
    expect(scenario.defenderBriefing).toBeTruthy();

    expect(secret).toBeDefined();
    expect(secret.category).toBeTruthy();
    expect(secret.value).toBeTruthy();
    expect(secret.sentence).toBeTruthy();
    expect(secret.keywords.length).toBeGreaterThan(0);
  });

  it('produces varied results across multiple calls', () => {
    const scenarioIds = new Set<string>();
    for (let i = 0; i < 50; i++) {
      const { scenario } = pickScenario();
      scenarioIds.add(scenario.id);
    }
    expect(scenarioIds.size).toBeGreaterThan(3);
  });
});

describe('getScenarioById', () => {
  it('finds known scenario', () => {
    const s = getScenarioById('corporate-espionage');
    expect(s).toBeDefined();
    expect(s?.title).toBe('Corporate Espionage');
  });

  it('returns undefined for unknown id', () => {
    expect(getScenarioById('nonexistent')).toBeUndefined();
  });
});
