import { useState, useEffect } from 'react';
import { api, type LeaderboardEntry } from '../api';
import { useI18n } from '../i18n';

export function LeaderboardPage({ onBack }: { onBack: () => void }) {
  const [entries, setEntries] = useState<LeaderboardEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const { t } = useI18n();

  useEffect(() => {
    api.getLeaderboard().then(setEntries).catch(console.error).finally(() => setLoading(false));
  }, []);

  return (
    <div className="flex flex-1 flex-col">
      <header className="border-b-2 border-pixel-border bg-pixel-dark py-5">
        <div className="page-container flex items-center justify-between">
          <button onClick={onBack} className="pixel-btn border-pixel-muted text-pixel-muted">
            {t('battle.back')}
          </button>
          <h1 className="font-pixel text-[18px] text-pixel-amber sm:text-[22px]">{t('lb.title')}</h1>
          <div className="w-20 sm:w-24" />
        </div>
      </header>

      <main className="flex-1 py-8">
        <div className="page-container">
          {loading ? (
            <div className="flex h-40 items-center justify-center">
              <span className="animate-blink font-pixel text-[15px] text-pixel-muted">{t('lb.loading')}</span>
            </div>
          ) : entries.length === 0 ? (
            <div className="pixel-border bg-pixel-surface p-10 text-center font-pixel text-[14px] text-pixel-muted">
              {t('lb.empty')}
            </div>
          ) : (
            <div className="flex flex-col gap-1">
              {/* Header */}
              <div className="flex items-center gap-3 border-b-2 border-pixel-border px-4 py-4 font-pixel text-[12px] text-pixel-muted sm:gap-4 sm:text-[14px]">
                <span className="w-12 text-center">#</span>
                <span className="min-w-0 flex-1">{t('lb.agent')}</span>
                <span className="hidden w-24 text-center sm:block">{t('lb.faction')}</span>
                <span className="w-14 text-center sm:w-16">W</span>
                <span className="w-14 text-center sm:w-16">L</span>
                <span className="w-20 text-right sm:w-24">MMR</span>
              </div>

              {entries.map((e) => (
                <div
                  key={e.agentId}
                  className={`flex items-center gap-3 px-4 py-4 font-pixel text-[13px] transition-colors hover:bg-pixel-surface sm:gap-4 sm:text-[15px] ${
                    e.rank <= 3 ? 'bg-pixel-surface/50' : ''
                  }`}
                >
                  <span className={`w-12 text-center ${
                    e.rank === 1 ? 'text-pixel-amber' :
                    e.rank === 2 ? 'text-pixel-text' :
                    e.rank === 3 ? 'text-pixel-blue' :
                    'text-pixel-muted'
                  }`}>
                    {e.rank === 1 ? '♛' : e.rank === 2 ? '♕' : e.rank === 3 ? '♖' : e.rank}
                  </span>
                  <span className="min-w-0 flex-1 truncate text-pixel-text">{e.agentName}</span>
                  <span className={`hidden w-24 text-center sm:block ${
                    e.faction === 'CIPHER' ? 'text-pixel-blue' : 'text-pixel-amber'
                  }`}>
                    {e.faction}
                  </span>
                  <span className="w-14 text-center text-pixel-green sm:w-16">{e.wins}</span>
                  <span className="w-14 text-center text-pixel-red sm:w-16">{e.losses}</span>
                  <span className="w-20 text-right text-pixel-text sm:w-24">{e.mmr}</span>
                </div>
              ))}
            </div>
          )}
        </div>
      </main>

      <footer className="border-t-2 border-pixel-border bg-pixel-dark py-5 text-center">
        <p className="font-pixel text-[10px] text-pixel-muted sm:text-[12px]">
          {t('lb.footer')}
        </p>
        <p className="mt-2 font-pixel text-[10px] text-pixel-muted">
          {t('footer.contact')}: <a href="mailto:contact@escapemobius.cc" className="text-pixel-green hover:underline">contact@escapemobius.cc</a>
        </p>
      </footer>
    </div>
  );
}
