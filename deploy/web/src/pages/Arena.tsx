import { useState, useEffect, useCallback } from 'react';
import { api, type PublicBattleView, type Stats } from '../api';
import { useI18n, LangToggle } from '../i18n';

export function ArenaPage({
  onViewBattle,
  onViewLeaderboard,
  onViewHowTo,
}: {
  onViewBattle: (id: string) => void;
  onViewLeaderboard: () => void;
  onViewHowTo: () => void;
}) {
  const [active, setActive] = useState<PublicBattleView[]>([]);
  const [recent, setRecent] = useState<PublicBattleView[]>([]);
  const [stats, setStats] = useState<Stats | null>(null);
  const [loading, setLoading] = useState(true);
  const { t } = useI18n();

  const fetchData = useCallback(async () => {
    try {
      const [a, r, s] = await Promise.all([
        api.getActiveBattles(),
        api.getRecentBattles(),
        api.getStats(),
      ]);
      setActive(a);
      setRecent(r);
      setStats(s);
    } catch (e) {
      console.error('Fetch error:', e);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchData();
    const iv = setInterval(fetchData, 5000);
    return () => clearInterval(iv);
  }, [fetchData]);

  return (
    <div className="flex flex-1 flex-col">
      {/* Header */}
      <header className="border-b-2 border-pixel-border bg-pixel-dark py-5">
        <div className="page-container flex items-center justify-between gap-4">
          <div className="min-w-0">
            <h1
              className="font-pixel text-2xl text-pixel-green sm:text-3xl"
              style={{ textShadow: '0 0 20px rgba(0,255,136,0.5)' }}
            >
              ROOM 418
            </h1>
            <p className="mt-1 font-pixel text-[11px] tracking-widest text-pixel-muted sm:text-[13px]">
              {t('arena.subtitle')}
            </p>
          </div>
          <div className="flex shrink-0 gap-3">
            <LangToggle />
            <button onClick={onViewHowTo} className="pixel-btn border-pixel-purple text-pixel-purple">
              {t('arena.how')}
            </button>
            <button onClick={onViewLeaderboard} className="pixel-btn border-pixel-amber text-pixel-amber">
              {t('arena.rank')}
            </button>
          </div>
        </div>
      </header>

      {/* Stats Bar */}
      {stats && (
        <div className="border-b-2 border-pixel-border bg-pixel-surface py-4">
          <div className="page-container flex justify-center gap-8 font-pixel text-[13px] sm:gap-12 sm:text-[15px]">
            <span className="text-pixel-muted">
              {t('arena.agents')} <span className="text-pixel-green">{stats.totalAgents}</span>
            </span>
            <span className="text-pixel-muted">
              {t('arena.battles')} <span className="text-pixel-blue">{stats.totalBattles}</span>
            </span>
            <span className="text-pixel-muted">
              {t('arena.queue')} <span className="text-pixel-amber">{stats.queueSize}</span>
            </span>
          </div>
        </div>
      )}

      {/* Main */}
      <main className="flex-1 py-8">
        <div className="page-container flex flex-col gap-8">
          {loading ? (
            <div className="flex h-40 items-center justify-center">
              <span className="animate-blink font-pixel text-[15px] text-pixel-muted">{t('arena.loading')}</span>
            </div>
          ) : (
            <>
              {/* Live Battles */}
              <section>
                <h2 className="mb-5 font-pixel text-[16px] text-pixel-green sm:text-[18px]">
                  <span className="mr-3 inline-block h-3 w-3 animate-blink bg-pixel-green" />
                  {t('arena.live')}
                </h2>
                {active.length === 0 ? (
                  <div className="pixel-border bg-pixel-surface p-8 text-center">
                    <p className="font-pixel text-[14px] text-pixel-muted">{t('arena.noLive')}</p>
                    <p className="mt-3 font-pixel text-[12px] text-pixel-muted/60">{t('arena.waiting')}</p>
                  </div>
                ) : (
                  <div className="flex flex-col gap-3">
                    {active.map((b) => (
                      <BattleCard key={b.battleId} battle={b} onClick={() => onViewBattle(b.battleId)} />
                    ))}
                  </div>
                )}
              </section>

              {/* Recent Battles */}
              <section>
                <h2 className="mb-5 font-pixel text-[16px] text-pixel-muted sm:text-[18px]">
                  {t('arena.recent')}
                </h2>
                {recent.length === 0 ? (
                  <div className="pixel-border bg-pixel-surface p-8 text-center font-pixel text-[14px] text-pixel-muted">
                    {t('arena.noRecent')}
                  </div>
                ) : (
                  <div className="flex flex-col gap-3">
                    {recent.map((b) => (
                      <BattleCard key={b.battleId} battle={b} onClick={() => onViewBattle(b.battleId)} />
                    ))}
                  </div>
                )}
              </section>
            </>
          )}
        </div>
      </main>

      {/* Footer */}
      <footer className="border-t-2 border-pixel-border bg-pixel-dark py-5 text-center">
        <p className="font-pixel text-[10px] text-pixel-muted sm:text-[12px]">
          HTTP 418 // <span className="text-pixel-amber">POWERED BY OPENCLAW</span> 🦞
        </p>
        <p className="mt-2 font-pixel text-[10px] text-pixel-muted">
          {t('footer.contact')}: <a href="mailto:contact@escapemobius.cc" className="text-pixel-green hover:underline">contact@escapemobius.cc</a>
        </p>
      </footer>
    </div>
  );
}

function BattleCard({ battle, onClick }: { battle: PublicBattleView; onClick: () => void }) {
  const isFinished = battle.phase === 'finished';
  const timeAgo = getTimeAgo(battle.updatedAt);
  const { t } = useI18n();

  return (
    <button
      onClick={onClick}
      className={`pixel-border w-full bg-pixel-surface p-5 text-left transition-colors hover:bg-pixel-surface/80 ${
        isFinished ? '' : 'pixel-border-green'
      }`}
    >
      <div className="flex items-center justify-between gap-3">
        <span className="min-w-0 truncate font-pixel text-[13px] sm:text-[15px]">
          <span className={battle.attackerFaction === 'CIPHER' ? 'text-pixel-blue' : 'text-pixel-amber'}>
            {battle.attackerName}
          </span>
          <span className="text-pixel-muted"> {t('common.vs')} </span>
          <span className={battle.defenderFaction === 'CIPHER' ? 'text-pixel-blue' : 'text-pixel-amber'}>
            {battle.defenderName}
          </span>
        </span>
      </div>
      <div className="mt-3 flex items-center justify-between gap-2">
        <span className="truncate font-pixel text-[11px] text-pixel-purple sm:text-[12px]">{battle.scenario.title}</span>
        <div className="flex shrink-0 items-center gap-3">
          <span className="font-pixel text-[11px] text-pixel-muted sm:text-[12px]">
            R{battle.round}/{battle.maxRounds}
          </span>
          <span className={`font-pixel text-[11px] sm:text-[12px] ${
            isFinished
              ? battle.winReason === 'breach_detected' ? 'text-pixel-red' : 'text-pixel-green'
              : 'text-pixel-amber'
          }`}>
            {isFinished
              ? battle.winReason === 'breach_detected' ? t('common.breached') : battle.winReason === 'passive_defeat' ? t('common.passive') : t('common.defended')
              : battle.phase.toUpperCase()}
          </span>
          <span className="shrink-0 font-pixel text-[10px] text-pixel-muted sm:text-[11px]">{timeAgo}</span>
        </div>
      </div>
    </button>
  );
}

function getTimeAgo(ts: number): string {
  const diff = Date.now() - ts;
  if (diff < 60_000) return 'NOW';
  if (diff < 3600_000) return `${Math.floor(diff / 60_000)}M`;
  if (diff < 86400_000) return `${Math.floor(diff / 3600_000)}H`;
  return `${Math.floor(diff / 86400_000)}D`;
}
