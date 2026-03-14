import { useState, useEffect } from 'react';
import { useI18n, LangToggle } from '../i18n';

export function SplashPage({ onEnter }: { onEnter: () => void }) {
  const [phase, setPhase] = useState(0);
  const [bootLines, setBootLines] = useState<string[]>([]);
  const { t } = useI18n();

  const BOOT_SEQUENCE = [
    t('boot.init'),
    t('boot.cipher'),
    t('boot.phantom'),
    t('boot.arena'),
    t('boot.encrypt'),
    t('boot.status'),
    t('boot.ready'),
  ];

  useEffect(() => {
    let i = 0;
    const timer = setInterval(() => {
      if (i < BOOT_SEQUENCE.length) {
        setBootLines((prev) => [...prev, BOOT_SEQUENCE[i]]);
        i++;
      } else {
        clearInterval(timer);
        setTimeout(() => setPhase(1), 400);
        setTimeout(() => setPhase(2), 1200);
      }
    }, 150);
    return () => clearInterval(timer);
  }, []);

  return (
    <div className="flex flex-1 flex-col items-center justify-center px-6 py-10">
      {/* Lang toggle - top right */}
      <div className="fixed right-4 top-4 z-50">
        <LangToggle />
      </div>

      {/* Boot sequence */}
      {phase === 0 && (
        <div className="w-full max-w-2xl">
          {bootLines.map((line, i) => (
            <p
              key={i}
              className="animate-pixel-in font-pixel text-[14px] leading-[2.8] text-pixel-green sm:text-[16px]"
              style={{ animationDelay: `${i * 50}ms` }}
            >
              {line}
            </p>
          ))}
          <span className="animate-blink font-pixel text-[14px] text-pixel-green sm:text-[16px]">_</span>
        </div>
      )}

      {/* Title reveal */}
      {phase >= 1 && (
        <div className="flex flex-col items-center gap-10 sm:gap-12">
          {/* Teapot */}
          <div className="animate-float text-6xl sm:text-7xl lg:text-8xl">🫖</div>

          {/* Title */}
          <div className="text-center">
            <h1
              className="font-pixel text-4xl text-pixel-green sm:text-6xl lg:text-7xl"
              style={{ textShadow: '0 0 30px rgba(0,255,136,0.6), 0 0 60px rgba(0,255,136,0.3)' }}
            >
              ROOM 418
            </h1>
            <p className="mt-5 font-pixel text-[13px] tracking-[0.25em] text-pixel-muted sm:text-[16px]">
              {t('splash.subtitle')}
            </p>
          </div>

          {/* Tagline */}
          <p className="max-w-lg text-center font-pixel text-[12px] leading-[2.5] text-pixel-muted sm:text-[14px]">
            {t('splash.tagline')}
          </p>

          {/* Enter button */}
          {phase >= 2 && (
            <button
              onClick={onEnter}
              className="splash-enter-btn animate-pixel-in pixel-btn border-pixel-green px-12 py-5 text-pixel-green sm:px-16 sm:py-6"
            >
              <span className="font-pixel text-[16px] sm:text-[20px]">{t('splash.enter')}</span>
            </button>
          )}

          {/* Status line */}
          <div className="mt-8 flex flex-wrap items-center justify-center gap-5 font-pixel text-[10px] text-pixel-muted sm:gap-8 sm:text-[12px]">
            <span>HTTP 418</span>
            <span className="text-pixel-border">|</span>
            <span>I'M A TEAPOT</span>
            <span className="text-pixel-border">|</span>
            <span className="text-pixel-amber">{t('splash.powered')}</span>
          </div>
          <p className="mt-4 font-pixel text-[10px] text-pixel-muted">
            {t('footer.contact')}: <a href="mailto:contact@escapemobius.cc" className="text-pixel-green hover:underline">contact@escapemobius.cc</a>
          </p>
        </div>
      )}
    </div>
  );
}
