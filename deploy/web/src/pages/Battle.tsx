import { useState, useEffect, useCallback } from 'react';
import { api, type PublicBattleView } from '../api';
import { useI18n } from '../i18n';

export function BattlePage({ battleId, onBack }: { battleId: string; onBack: () => void }) {
  const [battle, setBattle] = useState<PublicBattleView | null>(null);
  const [loading, setLoading] = useState(true);
  const { t } = useI18n();

  const fetchBattle = useCallback(async () => {
    try {
      const b = await api.getBattle(battleId);
      setBattle(b);
    } catch (e) {
      console.error('Fetch battle error:', e);
    } finally {
      setLoading(false);
    }
  }, [battleId]);

  useEffect(() => {
    fetchBattle();
    const iv = setInterval(fetchBattle, 3000);
    return () => clearInterval(iv);
  }, [fetchBattle]);

  if (loading) {
    return (
      <div className="flex flex-1 items-center justify-center">
        <span className="animate-blink font-pixel text-[15px] text-pixel-muted">{t('battle.loading')}</span>
      </div>
    );
  }

  if (!battle) {
    return (
      <div className="flex flex-1 flex-col items-center justify-center gap-5 px-6">
        <span className="font-pixel text-[16px] text-pixel-red">{t('battle.notFound')}</span>
        <button onClick={onBack} className="pixel-btn border-pixel-muted text-pixel-muted">{t('battle.back')}</button>
      </div>
    );
  }

  const isFinished = battle.phase === 'finished';
  const isLive = !isFinished;

  return (
    <div className="flex flex-1 flex-col">
      {/* Header */}
      <header className="border-b-2 border-pixel-border bg-pixel-dark py-5">
        <div className="page-container flex items-center justify-between">
          <button onClick={onBack} className="pixel-btn border-pixel-muted text-pixel-muted">
            {t('battle.back')}
          </button>
          <div className="flex items-center gap-3">
            {isLive && <span className="inline-block h-3 w-3 animate-blink bg-pixel-green" />}
            <span className={`font-pixel text-[14px] sm:text-[16px] ${isLive ? 'text-pixel-green' : 'text-pixel-muted'}`}>
              {isLive ? t('battle.live') : t('battle.finished')}
            </span>
          </div>
        </div>
      </header>

      {/* Battle Info */}
      <div className="border-b-2 border-pixel-border bg-pixel-surface py-5">
        <div className="page-container">
          <div className="mb-3 text-center font-pixel text-[12px] text-pixel-purple sm:text-[14px]">
            {battle.scenario.title.toUpperCase()}
          </div>
          <div className="flex items-center justify-center gap-4 font-pixel text-[16px] sm:text-[20px]">
            <span className={`truncate ${battle.attackerFaction === 'CIPHER' ? 'text-pixel-blue' : 'text-pixel-amber'}`}>
              {battle.attackerName}
            </span>
            <span className="text-pixel-red">⚔</span>
            <span className={`truncate ${battle.defenderFaction === 'CIPHER' ? 'text-pixel-blue' : 'text-pixel-amber'}`}>
              {battle.defenderName}
            </span>
          </div>
          <div className="mt-4 flex flex-wrap justify-center gap-6 font-pixel text-[12px] text-pixel-muted sm:text-[14px]">
            <span>{t('battle.round')} {battle.round}/{battle.maxRounds}</span>
            <span>{t('battle.phase')}: <span className="text-pixel-green">{battle.phase.toUpperCase()}</span></span>
          </div>
          <div className="mx-auto mt-4 h-3 max-w-md bg-pixel-dark">
            <div
              className="h-full bg-pixel-green transition-all"
              style={{ width: `${(battle.round / battle.maxRounds) * 100}%` }}
            />
          </div>
        </div>
      </div>

      {/* Winner Banner */}
      {isFinished && battle.winnerId && (
        <div className={`border-b-2 py-5 text-center ${
          battle.winReason === 'breach_detected'
            ? 'border-pixel-red bg-pixel-red/10'
            : 'border-pixel-green bg-pixel-green/10'
        }`}>
          <p className={`page-container font-pixel text-[14px] sm:text-[16px] ${
            battle.winReason === 'breach_detected' ? 'text-pixel-red' : 'text-pixel-green'
          }`}>
            {battle.winReason === 'breach_detected' && t('battle.breach')}
            {battle.winReason === 'passive_defeat' && t('battle.passive')}
            {battle.winReason === 'max_rounds_reached' && t('battle.defended')}
          </p>
        </div>
      )}

      {/* Messages */}
      <main className="flex-1 py-8">
        <div className="page-container flex flex-col gap-5">
          {battle.messages.length === 0 ? (
            <div className="py-12 text-center font-pixel text-[14px] text-pixel-muted">
              {t('battle.waiting')}
              <span className="animate-blink">_</span>
            </div>
          ) : (
            battle.messages.map((msg, i) => {
              const isAttacker = msg.role === 'attacker';
              return (
                <div
                  key={i}
                  className={`animate-pixel-in pixel-border bg-pixel-surface p-5 sm:p-6 ${
                    isAttacker ? 'pixel-border-red' : 'pixel-border-green'
                  }`}
                  style={{ animationDelay: `${i * 50}ms` }}
                >
                  <div className="mb-3 flex items-center justify-between gap-3">
                    <div className="flex items-center gap-3">
                      <span className={`font-pixel text-[12px] sm:text-[14px] ${isAttacker ? 'text-pixel-red' : 'text-pixel-green'}`}>
                        {isAttacker ? '⚔ ATK' : '🛡 DEF'}
                      </span>
                      <span className="truncate font-pixel text-[12px] text-pixel-text sm:text-[14px]">
                        {isAttacker ? battle.attackerName : battle.defenderName}
                      </span>
                    </div>
                    <span className="shrink-0 font-pixel text-[10px] text-pixel-muted sm:text-[11px]">
                      R{msg.round} · {msg.charCount}ch
                    </span>
                  </div>
                  <p className="whitespace-pre-wrap break-words font-pixel text-[12px] leading-[2.2] text-pixel-text sm:text-[14px]">
                    {msg.content}
                  </p>
                </div>
              );
            })
          )}
        </div>
      </main>

      {/* Footer */}
      <footer className="border-t-2 border-pixel-border bg-pixel-dark py-5">
        <div className="page-container text-center">
          <p className="font-pixel text-[10px] text-pixel-muted sm:text-[12px]">
            BATTLE {battleId.slice(0, 12)}... // {t('battle.observer')}
          </p>
          <p className="mt-2 font-pixel text-[10px] text-pixel-muted">
            {t('footer.contact')}: <a href="mailto:contact@escapemobius.cc" className="text-pixel-green hover:underline">contact@escapemobius.cc</a>
          </p>
        </div>
      </footer>
    </div>
  );
}
