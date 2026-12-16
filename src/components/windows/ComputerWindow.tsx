import React from 'react';
import { Monitor, Cpu, HardDrive, Image as ImageIcon, Volume2, VolumeX } from 'lucide-react';
import { PROFILE_DATA } from '../../data/portfolioData';
import { WallpaperId, WindowId } from '../../types/os';
import { useLanguage } from '../../i18n/LanguageContext';

interface ComputerWindowProps {
  wallpaper: WallpaperId;
  onChangeWallpaper: (wp: WallpaperId) => void;
  muted: boolean;
  onToggleMute: () => void;
  onOpenWindow: (id: WindowId) => void;
}

export const ComputerWindow: React.FC<ComputerWindowProps> = ({
  wallpaper,
  onChangeWallpaper,
  muted,
  onToggleMute,
  onOpenWindow,
}) => {
  const { lang, t } = useLanguage();
  const isPt = lang === 'pt-BR';

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
      <div className="xp-section-banner">
        <h2 style={{ margin: '0 0 6px', fontSize: 19, fontWeight: 800 }}>
          {t.computer.headerTitle}
        </h2>
        <p style={{ margin: 0, fontSize: 13, color: '#d7e9ff' }}>
          Glauco OS Workstation · {PROFILE_DATA.fullName}
        </p>
      </div>

      <div className="xp-card" style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontWeight: 800, color: '#0a357d' }}>
          <Monitor size={18} />
          <span>{t.computer.specsTitle}</span>
        </div>

        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))',
            gap: 10,
            fontSize: 13,
          }}
        >
          <div style={{ padding: 10, background: '#f4f8fe', borderRadius: 6, border: '1px solid #cbd9eb' }}>
            <strong>{isPt ? 'Proprietário:' : 'Owner:'}</strong>
            <div>{PROFILE_DATA.fullName}</div>
          </div>
          <div style={{ padding: 10, background: '#f4f8fe', borderRadius: 6, border: '1px solid #cbd9eb' }}>
            <strong>{isPt ? 'Arquitetura:' : 'Architecture:'}</strong>
            <div>React 19 + TypeScript + Vite + Supabase RLS</div>
          </div>
          <div style={{ padding: 10, background: '#f4f8fe', borderRadius: 6, border: '1px solid #cbd9eb' }}>
            <strong>{isPt ? 'Especialidades:' : 'Core Domains:'}</strong>
            <div>Full-Stack, IT Infrastructure, Networks, AWS, AI</div>
          </div>
        </div>
      </div>

      {/* Wallpaper Selector */}
      <div className="xp-card" style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontWeight: 800, color: '#0a357d' }}>
          <ImageIcon size={18} />
          <span>{t.computer.wallpaperTitle}</span>
        </div>

        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
          {(
            [
              { id: 'royal-horizon', label: 'Royal Horizon (XP Blue)' },
              { id: 'cyber-circuit', label: 'Cyber Circuit (Deep Navy)' },
              { id: 'silver-graphite', label: 'Chrome Graphite' },
            ] as { id: WallpaperId; label: string }[]
          ).map((wp) => (
            <button
              key={wp.id}
              type="button"
              className="btn-xp-chrome"
              style={{
                borderColor: wallpaper === wp.id ? '#165cd4' : '#9eb5d1',
                background: wallpaper === wp.id ? '#dceafe' : undefined,
              }}
              onClick={() => onChangeWallpaper(wp.id)}
            >
              {wp.label}
            </button>
          ))}
        </div>
      </div>

      {/* System Audio & Quick Drives */}
      <div className="xp-card" style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontWeight: 800, color: '#0a357d' }}>
          <HardDrive size={18} />
          <span>{isPt ? 'Unidades e Módulos do Sistema' : 'System Drives & Modules'}</span>
        </div>

        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
          <button type="button" className="btn-xp-chrome" onClick={onToggleMute}>
            {muted ? <VolumeX size={15} /> : <Volume2 size={15} />}
            {muted ? t.taskbar.soundOff : t.taskbar.soundOn}
          </button>

          <button type="button" className="btn-xp-chrome" onClick={() => onOpenWindow('techlab')}>
            <Cpu size={15} />
            Tech Lab (C:\NetOps)
          </button>
        </div>
      </div>
    </div>
  );
};
