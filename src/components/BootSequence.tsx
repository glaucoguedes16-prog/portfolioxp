import React, { useEffect, useState } from 'react';
import { Monitor, Play, SkipForward } from 'lucide-react';
import { PROFILE_DATA } from '../data/portfolioData';
import { useLanguage } from '../i18n/LanguageContext';
import { soundEngine } from '../utils/soundEffects';

interface BootSequenceProps {
  onComplete: () => void;
}

export const BootSequence: React.FC<BootSequenceProps> = ({ onComplete }) => {
  const { t, lang, toggleLang } = useLanguage();
  const [stage, setStage] = useState<'loading' | 'welcome'>('loading');
  const [progress, setProgress] = useState(18);

  useEffect(() => {
    if (stage !== 'loading') return;

    const timer = window.setInterval(() => {
      setProgress((prev) => {
        if (prev >= 100) {
          window.clearInterval(timer);
          setStage('welcome');
          return 100;
        }
        return Math.min(100, prev + 22);
      });
    }, 240);

    return () => window.clearInterval(timer);
  }, [stage]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Enter') {
        soundEngine.playStartupChime();
        onComplete();
      } else if (e.key === 'Escape') {
        onComplete();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onComplete]);

  const handleEnterDesktop = () => {
    soundEngine.playStartupChime();
    onComplete();
  };

  const handleSkip = () => {
    onComplete();
  };

  return (
    <div className="boot-screen" role="dialog" aria-modal="true" aria-label={t.boot.welcomeTitle}>
      <div style={{ position: 'absolute', top: 20, left: 24, display: 'flex', gap: 8 }}>
        <button
          type="button"
          className="boot-skip-top"
          style={{ position: 'static' }}
          onClick={toggleLang}
          title={t.taskbar.langSwitch}
        >
          {lang === 'pt-BR' ? 'PT-BR | EN' : 'EN | PT-BR'}
        </button>
      </div>

      <button type="button" className="boot-skip-top" onClick={handleSkip}>
        <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
          <SkipForward size={15} />
          {t.boot.skipBtn}
        </span>
      </button>

      {stage === 'loading' ? (
        <div className="boot-logo-box">
          <div className="boot-emblem" aria-hidden="true">
            <Monitor size={42} color="#ffffff" />
          </div>
          <h1 className="boot-title">GLAUCO OS</h1>
          <p className="boot-subtitle">{t.boot.biosHeader}</p>

          <div
            className="boot-progress-track"
            role="progressbar"
            aria-valuenow={progress}
            aria-valuemin={0}
            aria-valuemax={100}
          >
            <div className="boot-progress-bar" style={{ width: `${progress}%` }} />
          </div>

          <p className="boot-status-text">
            {progress < 65 ? t.boot.checkingHardware : t.boot.loadingProfile} ({progress}%)
          </p>
        </div>
      ) : (
        <div className="login-card">
          <div className="login-top-band" />
          <div className="login-body">
            <div
              style={{
                fontSize: 11,
                fontWeight: 700,
                letterSpacing: '0.1em',
                textTransform: 'uppercase',
                color: '#8ec2ff',
                marginBottom: 8,
              }}
            >
              {t.boot.welcomeTitle}
            </div>

            <div className="login-avatar-frame">
              <img
                src={PROFILE_DATA.avatarUrl}
                alt={PROFILE_DATA.fullName}
                onError={(e) => {
              const img = e.currentTarget as HTMLImageElement;
              if (!img.dataset.fallbackApplied) {
                img.dataset.fallbackApplied = 'true';
                img.src = "data:image/svg+xml;utf8,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 96 96'%3E%3Cdefs%3E%3ClinearGradient id='g' x1='0' y1='0' x2='1' y2='1'%3E%3Cstop offset='0%25' stop-color='%232589ff'/%3E%3Cstop offset='100%25' stop-color='%2308245c'/%3E%3C/linearGradient%3E%3C/defs%3E%3Crect width='96' height='96' rx='16' fill='url(%23g)'/%3E%3Ccircle cx='48' cy='36' r='16' fill='%23e6f0ff'/%3E%3Cpath d='M22 80c0-14 11-23 26-23s26 9 26 23' fill='%23bdd8ff'/%3E%3C/svg%3E";
              }
            }}
              />
            </div>

            <h1 className="login-user-name">{PROFILE_DATA.shortName}</h1>
            <p className="login-user-role">{t.boot.userRole}</p>

            <div className="login-actions">
              <button type="button" className="btn-xp-primary" onClick={handleEnterDesktop}>
                <Play size={16} />
                {t.boot.enterBtn}
              </button>
            </div>

            <p style={{ fontSize: 11.5, color: '#9bc0f5', marginTop: 18, marginBottom: 0 }}>
              {t.boot.hint}
            </p>
          </div>
        </div>
      )}
    </div>
  );
};
