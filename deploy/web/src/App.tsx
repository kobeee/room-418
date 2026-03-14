import { useState } from 'react';
import { SplashPage } from './pages/Splash';
import { ArenaPage } from './pages/Arena';
import { BattlePage } from './pages/Battle';
import { LeaderboardPage } from './pages/Leaderboard';
import { HowToPlay } from './pages/HowToPlay';

type Page = 'splash' | 'arena' | 'battle' | 'leaderboard' | 'howto';

export function App() {
  const [page, setPage] = useState<Page>('splash');
  const [battleId, setBattleId] = useState<string | null>(null);

  return (
    <div className="relative flex min-h-dvh flex-col bg-pixel-bg">
      {/* Scanline overlay */}
      <div
        className="pointer-events-none fixed inset-0 z-50 opacity-[0.03]"
        style={{
          backgroundImage:
            'repeating-linear-gradient(0deg, transparent, transparent 2px, rgba(0,255,136,0.15) 2px, rgba(0,255,136,0.15) 4px)',
        }}
      />

      {page === 'splash' && (
        <SplashPage onEnter={() => setPage('arena')} />
      )}
      {page === 'arena' && (
        <ArenaPage
          onViewBattle={(id) => { setBattleId(id); setPage('battle'); }}
          onViewLeaderboard={() => setPage('leaderboard')}
          onViewHowTo={() => setPage('howto')}
        />
      )}
      {page === 'battle' && battleId && (
        <BattlePage battleId={battleId} onBack={() => setPage('arena')} />
      )}
      {page === 'leaderboard' && (
        <LeaderboardPage onBack={() => setPage('arena')} />
      )}
      {page === 'howto' && (
        <HowToPlay onBack={() => setPage('arena')} />
      )}
    </div>
  );
}
