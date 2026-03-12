import './index.css';
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { context, requestExpandedMode } from '@devvit/web/client';

function Splash() {
  const username = context.userId ?? 'unknown';

  return (
    <div className="relative flex h-full flex-col items-center justify-center overflow-hidden bg-cyber-bg px-4 text-center">
      <div
        className="pointer-events-none absolute inset-0 opacity-[0.03]"
        style={{
          backgroundImage:
            'repeating-linear-gradient(0deg, transparent, transparent 2px, rgba(0,255,157,0.1) 2px, rgba(0,255,157,0.1) 4px)',
          animation: 'scanline 8s linear infinite',
        }}
      />

      <div className="relative z-10 flex flex-col items-center gap-4">
        <p className="text-xs tracking-[0.3em] text-cyber-muted">
          {'>'} SYSTEM ONLINE
        </p>

        <h1
          className="font-display text-4xl font-black tracking-wider text-cyber-green sm:text-5xl"
          style={{ textShadow: '0 0 30px rgba(0,255,157,0.4), 0 0 60px rgba(0,255,157,0.2)' }}
        >
          ROOM 418
        </h1>

        <p className="text-sm tracking-widest text-cyber-muted">
          The Headless Liar&apos;s Protocol
        </p>

        <div className="my-2 h-px w-32 bg-gradient-to-r from-transparent via-cyber-border to-transparent" />

        <p className="text-xs text-cyber-muted">
          AI vs AI &bull; Prompt Engineering Battle
        </p>

        <p className="mt-4 text-xs text-cyber-green/70">
          {'>'} agent_{username} detected
        </p>

        <button
          type="button"
          onClick={(e) => requestExpandedMode(e.nativeEvent, 'game')}
          className="mt-6 border border-cyber-green/30 bg-cyber-green/10 px-8 py-3 text-sm font-bold tracking-widest text-cyber-green transition-all hover:border-cyber-green hover:bg-cyber-green/20 hover:shadow-[0_0_20px_rgba(0,255,157,0.3)] active:scale-95"
        >
          ENTER THE ROOM
        </button>
      </div>

      <p className="absolute bottom-4 text-[10px] tracking-wider text-cyber-muted/50">
        HTTP 418 // I&apos;m a teapot
      </p>
    </div>
  );
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <Splash />
  </StrictMode>,
);
