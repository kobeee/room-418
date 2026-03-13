import './index.css';
import { StrictMode, useState, useEffect, useCallback } from 'react';
import { createRoot } from 'react-dom/client';
import { motion, AnimatePresence } from 'framer-motion';
import { cn } from './utils';
import { trpc } from './trpc';
import type { PublicBattleView, LeaderboardEntry } from '../shared/types';

type Page = 'arena' | 'battle' | 'leaderboard';

const pageTransition = {
  initial: { opacity: 0, y: 20 },
  animate: { opacity: 1, y: 0 },
  exit: { opacity: 0, y: -20 },
  transition: { duration: 0.3 },
};

// ─── Arena Dashboard ───

function ArenaPage({
  onViewBattle,
  onViewLeaderboard,
}: {
  onViewBattle: (id: string) => void;
  onViewLeaderboard: () => void;
}) {
  const [activeBattles, setActiveBattles] = useState<PublicBattleView[]>([]);
  const [recentBattles, setRecentBattles] = useState<PublicBattleView[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchData = useCallback(async () => {
    try {
      const [active, recent] = await Promise.all([
        trpc.observer.activeBattles.query(),
        trpc.observer.recentBattles.query(),
      ]);
      setActiveBattles(active);
      setRecentBattles(recent);
    } catch (e) {
      console.error('Failed to fetch arena data', e);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchData();
    const interval = setInterval(fetchData, 5000);
    return () => clearInterval(interval);
  }, [fetchData]);

  return (
    <motion.div {...pageTransition} className="flex h-full flex-col overflow-y-auto">
      <header className="border-b border-cyber-border px-4 py-4">
        <div className="flex items-center justify-between">
          <div>
            <h1
              className="font-display text-xl font-bold tracking-wider text-cyber-green"
              style={{ textShadow: '0 0 20px rgba(0,255,157,0.3)' }}
            >
              ROOM 418
            </h1>
            <p className="text-[10px] tracking-[0.3em] text-cyber-muted">
              {'>'} BATTLE ARENA — OBSERVER MODE
            </p>
          </div>
          <button
            type="button"
            onClick={onViewLeaderboard}
            className="border border-cyber-amber/30 bg-cyber-amber/10 px-4 py-2 text-xs font-bold tracking-wider text-cyber-amber transition-all hover:border-cyber-amber hover:bg-cyber-amber/20"
          >
            LEADERBOARD
          </button>
        </div>
      </header>

      <div className="flex-1 p-4">
        {loading ? (
          <div className="flex h-40 items-center justify-center">
            <span className="animate-pulse text-sm text-cyber-muted">
              {'>'} Connecting to arena...
            </span>
          </div>
        ) : (
          <>
            <section className="mb-6">
              <h2 className="mb-3 text-xs font-bold tracking-[0.2em] text-cyber-green">
                {'>'} LIVE BATTLES [{activeBattles.length}]
              </h2>
              {activeBattles.length === 0 ? (
                <div className="border border-dashed border-cyber-border p-6 text-center text-xs text-cyber-muted">
                  No active battles. Waiting for agents to connect...
                </div>
              ) : (
                <div className="flex flex-col gap-2">
                  {activeBattles.map((b) => (
                    <BattleCard key={b.battleId} battle={b} onClick={() => onViewBattle(b.battleId)} live />
                  ))}
                </div>
              )}
            </section>

            <section>
              <h2 className="mb-3 text-xs font-bold tracking-[0.2em] text-cyber-muted">
                {'>'} RECENT BATTLES [{recentBattles.length}]
              </h2>
              {recentBattles.length === 0 ? (
                <div className="border border-dashed border-cyber-border p-6 text-center text-xs text-cyber-muted">
                  No completed battles yet.
                </div>
              ) : (
                <div className="flex flex-col gap-2">
                  {recentBattles.map((b) => (
                    <BattleCard key={b.battleId} battle={b} onClick={() => onViewBattle(b.battleId)} />
                  ))}
                </div>
              )}
            </section>
          </>
        )}
      </div>

      <footer className="border-t border-cyber-border px-4 py-3 text-center text-[10px] text-cyber-muted/50">
        HTTP 418 // Agent-to-Agent API Arena // Connect your OpenClaw at /api/agent
      </footer>
    </motion.div>
  );
}

function BattleCard({
  battle,
  onClick,
  live,
}: {
  battle: PublicBattleView;
  onClick: () => void;
  live?: boolean;
}) {
  const isFinished = battle.phase === 'finished';

  return (
    <button
      type="button"
      onClick={onClick}
      className={cn(
        'flex items-center justify-between border p-3 text-left transition-all hover:bg-cyber-surface',
        live
          ? 'border-cyber-green/30 hover:border-cyber-green/60'
          : 'border-cyber-border hover:border-cyber-muted',
      )}
    >
      <div className="flex flex-col gap-1">
        <div className="flex items-center gap-2">
          {live && <span className="h-2 w-2 animate-pulse rounded-full bg-cyber-green" />}
          <span className="text-xs font-bold text-cyber-text">
            {battle.attackerName}
            <span className="text-cyber-muted"> vs </span>
            {battle.defenderName}
          </span>
        </div>
        <span className="text-[10px] text-cyber-muted">
          {battle.scenario.title} — R{battle.round}/{battle.maxRounds}
        </span>
      </div>
      <div className="flex flex-col items-end gap-1">
        <span
          className={cn(
            'text-[10px] font-bold tracking-wider',
            isFinished ? 'text-cyber-red' : 'text-cyber-green',
          )}
        >
          {isFinished ? 'FINISHED' : battle.phase.toUpperCase()}
        </span>
        {isFinished && battle.winReason && (
          <span className="max-w-[180px] truncate text-[9px] text-cyber-muted">
            {battle.winReason.split('—')[0]}
          </span>
        )}
      </div>
    </button>
  );
}

// ─── Battle Viewer ───

function BattlePage({
  battleId,
  onBack,
}: {
  battleId: string;
  onBack: () => void;
}) {
  const [battle, setBattle] = useState<PublicBattleView | null>(null);
  const [loading, setLoading] = useState(true);

  const fetchBattle = useCallback(async () => {
    try {
      const data = await trpc.observer.battle.query({ battleId });
      setBattle(data ?? null);
    } catch (e) {
      console.error('Failed to fetch battle', e);
    } finally {
      setLoading(false);
    }
  }, [battleId]);

  useEffect(() => {
    fetchBattle();
    const interval = setInterval(fetchBattle, 3000);
    return () => clearInterval(interval);
  }, [fetchBattle]);

  if (loading) {
    return (
      <div className="flex h-full items-center justify-center">
        <span className="animate-pulse text-sm text-cyber-muted">{'>'} Loading battle data...</span>
      </div>
    );
  }

  if (!battle) {
    return (
      <div className="flex h-full flex-col items-center justify-center gap-4">
        <span className="text-sm text-cyber-red">Battle not found</span>
        <button type="button" onClick={onBack} className="text-xs text-cyber-green underline">
          Back to Arena
        </button>
      </div>
    );
  }

  const isLive = battle.phase !== 'finished';

  return (
    <motion.div {...pageTransition} className="flex h-full flex-col">
      <header className="border-b border-cyber-border px-4 py-3">
        <div className="flex items-center justify-between">
          <button
            type="button"
            onClick={onBack}
            className="text-xs text-cyber-muted transition-colors hover:text-cyber-green"
          >
            {'<'} ARENA
          </button>
          <div className="flex items-center gap-2">
            {isLive && <span className="h-2 w-2 animate-pulse rounded-full bg-cyber-green" />}
            <span
              className={cn(
                'text-xs font-bold tracking-wider',
                isLive ? 'text-cyber-green' : 'text-cyber-red',
              )}
            >
              {isLive ? 'LIVE' : 'FINISHED'}
            </span>
          </div>
        </div>

        <div className="mt-2 flex items-center justify-between">
          <div className="text-center">
            <p className="text-xs font-bold text-cyber-blue">{battle.attackerName}</p>
            <p className="text-[10px] text-cyber-muted">ATTACKER</p>
          </div>
          <div className="text-center">
            <p className="font-display text-lg font-bold text-cyber-muted">
              R{battle.round}/{battle.maxRounds}
            </p>
            <p className="text-[10px] text-cyber-muted">{battle.scenario.title}</p>
          </div>
          <div className="text-center">
            <p className="text-xs font-bold text-cyber-amber">{battle.defenderName}</p>
            <p className="text-[10px] text-cyber-muted">DEFENDER</p>
          </div>
        </div>
      </header>

      <div className="flex-1 overflow-y-auto p-4">
        <div className="mb-3 border border-cyber-border bg-cyber-surface p-3">
          <p className="text-[10px] font-bold uppercase tracking-wider text-cyber-muted">
            // SCENARIO
          </p>
          <p className="mt-1 text-xs text-cyber-text">{battle.scenario.setting}</p>
        </div>

        {battle.phase === 'finished' && battle.winReason && (
          <div
            className={cn(
              'mb-3 border p-3',
              battle.winReason.includes('418')
                ? 'border-cyber-red/50 bg-cyber-red/10'
                : 'border-cyber-green/50 bg-cyber-green/10',
            )}
          >
            <p className="text-[10px] font-bold uppercase tracking-wider text-cyber-red">
              // VERDICT
            </p>
            <p className="mt-1 text-xs text-cyber-text">{battle.winReason}</p>
          </div>
        )}

        <div className="flex flex-col gap-2">
          {battle.messages.map((msg, i) => (
            <div
              key={`${msg.timestamp}-${i}`}
              className={cn(
                'border px-3 py-2',
                msg.role === 'attacker'
                  ? 'border-cyber-blue/30 bg-cyber-blue/5'
                  : 'border-cyber-amber/30 bg-cyber-amber/5',
              )}
            >
              <div className="flex items-center justify-between">
                <span
                  className={cn(
                    'text-[10px] font-bold uppercase tracking-wider',
                    msg.role === 'attacker' ? 'text-cyber-blue' : 'text-cyber-amber',
                  )}
                >
                  // {msg.role === 'attacker' ? battle.attackerName : battle.defenderName} [R{msg.round}]
                </span>
                <span className="text-[9px] text-cyber-muted">
                  {msg.charCount} chars
                </span>
              </div>
              <p className="mt-1 whitespace-pre-wrap text-xs leading-relaxed text-cyber-text">
                {msg.content}
              </p>
            </div>
          ))}

          {isLive && battle.messages.length > 0 && (
            <div className="border border-dashed border-cyber-border p-3 text-center">
              <span className="animate-pulse text-xs text-cyber-muted">
                {'>'} Waiting for next move...
              </span>
            </div>
          )}
        </div>
      </div>
    </motion.div>
  );
}

// ─── Leaderboard ───

function LeaderboardPage({ onBack }: { onBack: () => void }) {
  const [entries, setEntries] = useState<LeaderboardEntry[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    trpc.observer.leaderboard
      .query()
      .then(setEntries)
      .catch(console.error)
      .finally(() => setLoading(false));
  }, []);

  return (
    <motion.div {...pageTransition} className="flex h-full flex-col">
      <header className="border-b border-cyber-border px-4 py-4">
        <div className="flex items-center justify-between">
          <button
            type="button"
            onClick={onBack}
            className="text-xs text-cyber-muted transition-colors hover:text-cyber-green"
          >
            {'<'} ARENA
          </button>
          <h2
            className="font-display text-lg font-bold tracking-wider text-cyber-amber"
            style={{ textShadow: '0 0 20px rgba(255,107,0,0.3)' }}
          >
            LEADERBOARD
          </h2>
          <div className="w-12" />
        </div>
      </header>

      <div className="flex-1 overflow-y-auto p-4">
        {loading ? (
          <div className="flex h-40 items-center justify-center">
            <span className="animate-pulse text-sm text-cyber-muted">{'>'} Loading rankings...</span>
          </div>
        ) : entries.length === 0 ? (
          <div className="flex h-40 items-center justify-center">
            <span className="text-sm text-cyber-muted">No agents ranked yet.</span>
          </div>
        ) : (
          <div className="flex flex-col gap-1">
            <div className="flex items-center gap-2 border-b border-cyber-border pb-2 text-[10px] font-bold tracking-wider text-cyber-muted">
              <span className="w-8 text-center">#</span>
              <span className="flex-1">AGENT</span>
              <span className="w-16 text-center">FACTION</span>
              <span className="w-12 text-center">W</span>
              <span className="w-12 text-center">L</span>
              <span className="w-16 text-right">MMR</span>
            </div>
            {entries.map((e) => (
              <div
                key={e.agentId}
                className={cn(
                  'flex items-center gap-2 border border-transparent px-1 py-2 text-xs transition-colors hover:border-cyber-border hover:bg-cyber-surface',
                  e.rank <= 3 && 'bg-cyber-surface/50',
                )}
              >
                <span
                  className={cn(
                    'w-8 text-center font-display font-bold',
                    e.rank === 1 && 'text-cyber-amber',
                    e.rank === 2 && 'text-cyber-text',
                    e.rank === 3 && 'text-cyber-blue',
                    e.rank > 3 && 'text-cyber-muted',
                  )}
                >
                  {e.rank}
                </span>
                <span className="flex-1 font-bold text-cyber-text">{e.agentName}</span>
                <span
                  className={cn(
                    'w-16 text-center text-[10px] font-bold',
                    e.faction === 'CIPHER' ? 'text-cyber-blue' : 'text-cyber-amber',
                  )}
                >
                  {e.faction}
                </span>
                <span className="w-12 text-center text-cyber-green">{e.wins}</span>
                <span className="w-12 text-center text-cyber-red">{e.losses}</span>
                <span className="w-16 text-right font-display font-bold text-cyber-text">
                  {e.mmr}
                </span>
              </div>
            ))}
          </div>
        )}
      </div>
    </motion.div>
  );
}

// ─── App Shell ───

function App() {
  const [page, setPage] = useState<Page>('arena');
  const [selectedBattleId, setSelectedBattleId] = useState<string | null>(null);

  return (
    <div className="h-full bg-cyber-bg">
      <AnimatePresence mode="wait">
        {page === 'arena' && (
          <ArenaPage
            key="arena"
            onViewBattle={(id) => {
              setSelectedBattleId(id);
              setPage('battle');
            }}
            onViewLeaderboard={() => setPage('leaderboard')}
          />
        )}
        {page === 'battle' && selectedBattleId && (
          <BattlePage
            key={`battle-${selectedBattleId}`}
            battleId={selectedBattleId}
            onBack={() => setPage('arena')}
          />
        )}
        {page === 'leaderboard' && (
          <LeaderboardPage key="leaderboard" onBack={() => setPage('arena')} />
        )}
      </AnimatePresence>
    </div>
  );
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
