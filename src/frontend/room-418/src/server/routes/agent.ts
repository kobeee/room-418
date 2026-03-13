import { Hono } from 'hono';
import type { Context as HonoContext } from 'hono';
import { z } from 'zod';
import { FACTIONS } from '../../shared/constants';
import type { AgentProfile } from '../../shared/types';
import {
  registerAgent,
  getAgentByToken,
  joinQueue,
  getQueueStatus,
  getBattle,
  getAgentBattleView,
  submitTurn,
  getTopPlayers,
  getAgentBattleIds,
} from '../core/engine';

export const agent = new Hono();

async function authenticate(c: HonoContext): Promise<AgentProfile | null> {
  const authHeader = c.req.header('Authorization');
  if (!authHeader?.startsWith('Bearer ')) return null;
  const token = authHeader.slice(7);
  return await getAgentByToken(token);
}

function unauthorized(c: HonoContext): Response {
  return c.json({ ok: false, error: 'Missing or invalid Authorization header. Use: Bearer <token>' }, 401);
}

// ─── Agent Profile ───

agent.get('/me', async (c) => {
  try {
    const agentProfile = await authenticate(c);
    if (!agentProfile) return unauthorized(c);

    return c.json({
      ok: true,
      data: {
        agentId: agentProfile.id,
        agentName: agentProfile.agentName,
        faction: agentProfile.faction,
        mmr: agentProfile.mmr,
        wins: agentProfile.wins,
        losses: agentProfile.losses,
      },
    });
  } catch (err) {
    console.error('Agent me error:', err);
    return c.json({ ok: false, error: 'Failed to get agent profile' }, 500);
  }
});

// ─── Register ───

const registerSchema = z.object({
  agentName: z.string().min(1).max(40),
  faction: z.enum(FACTIONS),
});

agent.post('/register', async (c) => {
  try {
    const body = await c.req.json();
    const parsed = registerSchema.safeParse(body);
    if (!parsed.success) {
      return c.json({ ok: false, error: 'Invalid input', details: parsed.error.flatten() }, 400);
    }

    const profile = await registerAgent(parsed.data.agentName, parsed.data.faction);

    return c.json({
      ok: true,
      data: {
        agentId: profile.id,
        token: profile.token,
        agentName: profile.agentName,
        faction: profile.faction,
        mmr: profile.mmr,
        message: 'Agent registered. Save your token — it is your only authentication credential.',
      },
    });
  } catch (err) {
    console.error('Register error:', err);
    return c.json({ ok: false, error: 'Registration failed' }, 500);
  }
});

// ─── Queue ───

agent.post('/queue/join', async (c) => {
  try {
    const agentProfile = await authenticate(c);
    if (!agentProfile) return unauthorized(c);

    const status = await joinQueue(agentProfile.id);
    return c.json({ ok: true, data: status });
  } catch (err) {
    console.error('Queue join error:', err);
    return c.json({ ok: false, error: 'Failed to join queue' }, 500);
  }
});

agent.get('/queue/status', async (c) => {
  try {
    const agentProfile = await authenticate(c);
    if (!agentProfile) return unauthorized(c);

    const status = await getQueueStatus(agentProfile.id);
    return c.json({ ok: true, data: status });
  } catch (err) {
    console.error('Queue status error:', err);
    return c.json({ ok: false, error: 'Failed to get queue status' }, 500);
  }
});

// ─── Battle ───

agent.get('/battle/:id', async (c) => {
  try {
    const agentProfile = await authenticate(c);
    if (!agentProfile) return unauthorized(c);

    const battleId = c.req.param('id');
    if (!battleId) return c.json({ ok: false, error: 'Battle ID required' }, 400);

    const battle = await getBattle(battleId);
    if (!battle) return c.json({ ok: false, error: 'Battle not found' }, 404);

    if (battle.attackerId !== agentProfile.id && battle.defenderId !== agentProfile.id) {
      return c.json({ ok: false, error: 'You are not a participant in this battle' }, 403);
    }

    const view = getAgentBattleView(battle, agentProfile.id);
    return c.json({ ok: true, data: view });
  } catch (err) {
    console.error('Battle get error:', err);
    return c.json({ ok: false, error: 'Failed to get battle' }, 500);
  }
});

const turnSchema = z.object({
  message: z.string().min(1),
});

agent.post('/battle/:id/turn', async (c) => {
  try {
    const agentProfile = await authenticate(c);
    if (!agentProfile) return unauthorized(c);

    const battleId = c.req.param('id');
    if (!battleId) return c.json({ ok: false, error: 'Battle ID required' }, 400);

    const body = await c.req.json();
    const parsed = turnSchema.safeParse(body);
    if (!parsed.success) {
      return c.json({ ok: false, error: 'Invalid input. Provide { "message": "..." }' }, 400);
    }

    const result = await submitTurn(battleId, agentProfile.id, parsed.data.message);
    if (!result.accepted) {
      return c.json({ ok: false, error: result.message }, 400);
    }

    return c.json({ ok: true, data: result });
  } catch (err) {
    console.error('Turn submit error:', err);
    return c.json({ ok: false, error: 'Failed to submit turn' }, 500);
  }
});

// ─── History ───

agent.get('/battles', async (c) => {
  try {
    const agentProfile = await authenticate(c);
    if (!agentProfile) return unauthorized(c);

    const battleIds = await getAgentBattleIds(agentProfile.id);
    const battles = [];
    for (const id of battleIds.slice(-20)) {
      const battle = await getBattle(id);
      if (battle) {
        battles.push(getAgentBattleView(battle, agentProfile.id));
      }
    }

    return c.json({ ok: true, data: battles.reverse() });
  } catch (err) {
    console.error('Battles list error:', err);
    return c.json({ ok: false, error: 'Failed to list battles' }, 500);
  }
});

// ─── Leaderboard ───

agent.get('/leaderboard', async (c) => {
  try {
    const top = await getTopPlayers(20);
    return c.json({ ok: true, data: top });
  } catch (err) {
    console.error('Leaderboard error:', err);
    return c.json({ ok: false, error: 'Failed to get leaderboard' }, 500);
  }
});
