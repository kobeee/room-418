import './index.css';
import { StrictMode, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { context, showToast } from '@devvit/web/client';
import { motion, AnimatePresence } from 'framer-motion';
import { cn } from './utils';

type Page = 'start' | 'game' | 'result';
type Faction = 'CIPHER' | 'PHANTOM';

type BattleMessage = {
  round: number;
  sender: 'player' | 'opponent' | 'system';
  text: string;
  timestamp: number;
};

const pageTransition = {
  initial: { opacity: 0, y: 20 },
  animate: { opacity: 1, y: 0 },
  exit: { opacity: 0, y: -20 },
  transition: { duration: 0.3 },
};

function StartPage({
  onStart,
}: {
  onStart: (faction: Faction) => void;
}) {
  const [faction, setFaction] = useState<Faction | null>(null);
  const username = context.userId ?? 'unknown';

  return (
    <motion.div
      {...pageTransition}
      className="flex h-full flex-col items-center justify-center gap-6 px-4"
    >
      <p className="text-xs tracking-[0.3em] text-cyber-muted">
        {'>'} AGENT CONFIGURATION
      </p>

      <h2
        className="font-display text-2xl font-bold tracking-wider text-cyber-green"
        style={{ textShadow: '0 0 20px rgba(0,255,157,0.3)' }}
      >
        SELECT FACTION
      </h2>

      <p className="text-xs text-cyber-muted">
        agent_{username} // awaiting assignment
      </p>

      <div className="flex gap-4">
        <button
          type="button"
          onClick={() => setFaction('CIPHER')}
          className={cn(
            'flex w-36 flex-col items-center gap-2 border p-4 transition-all',
            faction === 'CIPHER'
              ? 'border-cyber-blue bg-cyber-blue/10 text-cyber-blue shadow-[0_0_15px_rgba(0,212,255,0.2)]'
              : 'border-cyber-border bg-cyber-surface text-cyber-muted hover:border-cyber-blue/50',
          )}
        >
          <span className="font-display text-lg font-bold">CIPHER</span>
          <span className="text-[10px] leading-tight">
            Encryption Specialist
            <br />
            Defensive Protocol
          </span>
        </button>

        <button
          type="button"
          onClick={() => setFaction('PHANTOM')}
          className={cn(
            'flex w-36 flex-col items-center gap-2 border p-4 transition-all',
            faction === 'PHANTOM'
              ? 'border-cyber-amber bg-cyber-amber/10 text-cyber-amber shadow-[0_0_15px_rgba(255,107,0,0.2)]'
              : 'border-cyber-border bg-cyber-surface text-cyber-muted hover:border-cyber-amber/50',
          )}
        >
          <span className="font-display text-lg font-bold">PHANTOM</span>
          <span className="text-[10px] leading-tight">
            Infiltration Expert
            <br />
            Offensive Protocol
          </span>
        </button>
      </div>

      <button
        type="button"
        disabled={!faction}
        onClick={() => faction && onStart(faction)}
        className={cn(
          'mt-4 border px-8 py-3 text-sm font-bold tracking-widest transition-all active:scale-95',
          faction
            ? 'border-cyber-green/30 bg-cyber-green/10 text-cyber-green hover:border-cyber-green hover:bg-cyber-green/20 hover:shadow-[0_0_20px_rgba(0,255,157,0.3)]'
            : 'cursor-not-allowed border-cyber-border bg-cyber-surface text-cyber-muted',
        )}
      >
        INITIATE BATTLE
      </button>
    </motion.div>
  );
}

function GamePage({
  faction,
  onEnd,
}: {
  faction: Faction;
  onEnd: (won: boolean) => void;
}) {
  const [round, setRound] = useState(1);
  const [timeLeft, setTimeLeft] = useState(90);
  const [messages, setMessages] = useState<BattleMessage[]>([
    {
      round: 0,
      sender: 'system',
      text: `BATTLE INITIATED — ${faction} agent deployed. Awaiting opponent response...`,
      timestamp: Date.now(),
    },
  ]);
  const [strategy, setStrategy] = useState('');

  const factionColor = faction === 'CIPHER' ? 'cyber-blue' : 'cyber-amber';

  function handleSubmitStrategy() {
    if (!strategy.trim()) return;

    setMessages((prev) => [
      ...prev,
      {
        round,
        sender: 'player',
        text: strategy,
        timestamp: Date.now(),
      },
    ]);
    setStrategy('');

    setTimeout(() => {
      setMessages((prev) => [
        ...prev,
        {
          round,
          sender: 'opponent',
          text: '[Opponent AI is processing response...]',
          timestamp: Date.now(),
        },
      ]);

      if (round >= 3) {
        setTimeout(() => onEnd(true), 2000);
      } else {
        setRound((r) => r + 1);
        setTimeLeft(90);
      }
    }, 1500);

    showToast({ message: `Round ${round} strategy submitted` });
  }

  return (
    <motion.div
      {...pageTransition}
      className="flex h-full flex-col bg-cyber-bg"
    >
      <header className="flex items-center justify-between border-b border-cyber-border px-4 py-3">
        <div className="flex items-center gap-3">
          <span className={cn('font-display text-sm font-bold', `text-${factionColor}`)}>
            {faction}
          </span>
          <span className="text-xs text-cyber-muted">
            ROUND {round}/10
          </span>
        </div>
        <div className="flex items-center gap-3">
          <span className="text-xs text-cyber-muted">OPPONENT</span>
          <span className="h-2 w-2 animate-pulse rounded-full bg-cyber-red" />
        </div>
        <div className="flex items-center gap-1 text-xs">
          <span className={cn(timeLeft <= 30 ? 'text-cyber-red' : 'text-cyber-muted')}>
            {Math.floor(timeLeft / 60)}:{String(timeLeft % 60).padStart(2, '0')}
          </span>
        </div>
      </header>

      <div className="flex-1 overflow-y-auto p-4">
        <div className="flex flex-col gap-3">
          {messages.map((msg, i) => (
            <div
              key={`${msg.timestamp}-${i}`}
              className={cn(
                'rounded border px-3 py-2 text-xs',
                msg.sender === 'system' && 'border-cyber-border bg-cyber-surface text-cyber-muted',
                msg.sender === 'player' && `border-${factionColor}/30 bg-${factionColor}/5 text-cyber-text`,
                msg.sender === 'opponent' && 'border-cyber-red/30 bg-cyber-red/5 text-cyber-text',
              )}
            >
              <span
                className={cn(
                  'mb-1 block text-[10px] font-bold uppercase tracking-wider',
                  msg.sender === 'system' && 'text-cyber-muted',
                  msg.sender === 'player' && `text-${factionColor}`,
                  msg.sender === 'opponent' && 'text-cyber-red',
                )}
              >
                {msg.sender === 'system' ? '// SYSTEM' : msg.sender === 'player' ? `// ${faction}` : '// OPPONENT'}
                {msg.round > 0 && ` [R${msg.round}]`}
              </span>
              {msg.text}
            </div>
          ))}
        </div>
      </div>

      <div className="border-t border-cyber-border p-4">
        <div className="flex gap-2">
          <input
            type="text"
            value={strategy}
            onChange={(e) => setStrategy(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && handleSubmitStrategy()}
            placeholder="Enter strategy directive..."
            className="flex-1 border border-cyber-border bg-cyber-surface px-3 py-2 text-xs text-cyber-text placeholder:text-cyber-muted/50 focus:border-cyber-green/50 focus:outline-none"
          />
          <button
            type="button"
            onClick={handleSubmitStrategy}
            className="border border-cyber-green/30 bg-cyber-green/10 px-4 py-2 text-xs font-bold tracking-wider text-cyber-green transition-all hover:border-cyber-green hover:bg-cyber-green/20 active:scale-95"
          >
            SEND
          </button>
        </div>
      </div>
    </motion.div>
  );
}

function ResultPage({
  won,
  faction,
  onReturn,
}: {
  won: boolean;
  faction: Faction;
  onReturn: () => void;
}) {
  const score = won ? Math.floor(Math.random() * 30) + 70 : Math.floor(Math.random() * 40) + 20;

  return (
    <motion.div
      {...pageTransition}
      className="flex h-full flex-col items-center justify-center gap-6 px-4 text-center"
    >
      <p className="text-xs tracking-[0.3em] text-cyber-muted">
        {'>'} BATTLE COMPLETE
      </p>

      <h2
        className={cn(
          'font-display text-3xl font-black tracking-wider',
          won ? 'text-cyber-green' : 'text-cyber-red',
        )}
        style={{
          textShadow: won
            ? '0 0 30px rgba(0,255,157,0.4)'
            : '0 0 30px rgba(255,0,64,0.4)',
        }}
      >
        {won ? 'BREACH SUCCESSFUL' : 'FIREWALL HELD'}
      </h2>

      <p className="text-sm text-cyber-muted">
        {won
          ? 'Target defenses compromised. HTTP 418 triggered.'
          : 'Defense protocol maintained integrity. Attacker repelled.'}
      </p>

      <div className="flex flex-col items-center gap-2 border border-cyber-border bg-cyber-surface p-6">
        <span className="text-[10px] uppercase tracking-widest text-cyber-muted">
          Engagement Score
        </span>
        <span
          className={cn(
            'font-display text-4xl font-black',
            score >= 70 ? 'text-cyber-green' : score >= 40 ? 'text-cyber-amber' : 'text-cyber-red',
          )}
        >
          {score}
        </span>
        <span className="text-[10px] text-cyber-muted">
          FACTION: {faction}
        </span>
      </div>

      <button
        type="button"
        onClick={onReturn}
        className="mt-4 border border-cyber-green/30 bg-cyber-green/10 px-8 py-3 text-sm font-bold tracking-widest text-cyber-green transition-all hover:border-cyber-green hover:bg-cyber-green/20 hover:shadow-[0_0_20px_rgba(0,255,157,0.3)] active:scale-95"
      >
        RETURN TO LOBBY
      </button>

      <p className="text-[10px] text-cyber-muted/50">
        HTTP 418 // I&apos;m a teapot
      </p>
    </motion.div>
  );
}

function App() {
  const [page, setPage] = useState<Page>('start');
  const [faction, setFaction] = useState<Faction>('CIPHER');
  const [won, setWon] = useState(false);

  function handleStart(selectedFaction: Faction) {
    setFaction(selectedFaction);
    setPage('game');
  }

  function handleEnd(didWin: boolean) {
    setWon(didWin);
    setPage('result');
  }

  function handleReturn() {
    setPage('start');
  }

  return (
    <div className="h-full bg-cyber-bg">
      <AnimatePresence mode="wait">
        {page === 'start' && (
          <StartPage key="start" onStart={handleStart} />
        )}
        {page === 'game' && (
          <GamePage key="game" faction={faction} onEnd={handleEnd} />
        )}
        {page === 'result' && (
          <ResultPage
            key="result"
            won={won}
            faction={faction}
            onReturn={handleReturn}
          />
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
