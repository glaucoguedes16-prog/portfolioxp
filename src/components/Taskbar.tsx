import React, { useEffect, useState } from 'react';
import { Monitor, Volume2, VolumeX, Globe, ShieldCheck } from 'lucide-react';
import { WindowId, WindowState } from '../types/os';
import { useLanguage } from '../i18n/LanguageContext';
import { WINDOW_TITLES } from '../i18n/translations';
import { DesktopIconGraphic } from './DesktopIconsSvg';

interface TaskbarProps {
  windows: WindowState[];
  focusedWindowId: WindowId | null;
  startMenuOpen: boolean;
  muted: boolean;
  onToggleStartMenu: () => void;
  onTaskClick: (id: WindowId) => void;
  onToggleMute: () => void;
  onOpenCalendar: () => void;
}

export const Taskbar: React.FC<TaskbarProps> = ({
  windows,
  focusedWindowId,
  startMenuOpen,
  muted,
  onToggleStartMenu,
  onTaskClick,
  onToggleMute,
  onOpenCalendar,
}) => {
  const { lang, toggleLang, t } = useLanguage();
  const [now, setNow] = useState(() => new Date());

  useEffect(() => {
    const timer = window.setInterval(() => setNow(new Date()), 1000);
    return () => window.clearInterval(timer);
  }, []);

  const openWindows = windows.filter((w) => w.isOpen);

  const formattedTime = new Intl.DateTimeFormat(lang, {
    hour: '2-digit',
    minute: '2-digit',
  }).format(now);

  const formattedDate = new Intl.DateTimeFormat(lang, {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  }).format(now);

  return (
    <footer className="os-taskbar" role="navigation" aria-label="Taskbar">
      <button
        type="button"
        className={`start-button ${startMenuOpen ? 'active' : ''}`}
        onClick={(e) => {
          e.stopPropagation();
          onToggleStartMenu();
        }}
        aria-expanded={startMenuOpen}
        aria-haspopup="menu"
      >
        <Monitor size={18} color="#0d47ab" strokeWidth={2.4} />
        <span>{t.taskbar.start}</span>
      </button>

      <div className="taskbar-tasks">
        {openWindows.map((win) => {
          const isFocused = focusedWindowId === win.id && !win.isMinimized;
          const title = WINDOW_TITLES[lang][win.id];
          return (
            <button
              key={win.id}
              type="button"
              className={`taskbar-item ${isFocused ? 'focused' : ''} ${
                win.isMinimized ? 'minimized' : ''
              }`}
              onClick={() => onTaskClick(win.id)}
              title={title}
            >
              <DesktopIconGraphic id={win.id} size={16} />
              <span style={{ overflow: 'hidden', textOverflow: 'ellipsis' }}>{title}</span>
            </button>
          );
        })}
      </div>

      <div className="taskbar-tray">
        <span
          title={t.taskbar.systemOnline}
          style={{ display: 'inline-flex', alignItems: 'center', color: '#7ee787' }}
        >
          <ShieldCheck size={15} />
        </span>

        <button
          type="button"
          className="tray-icon-btn"
          onClick={toggleLang}
          title={t.taskbar.langSwitch}
          aria-label={t.taskbar.langSwitch}
        >
          <Globe size={13} />
          <span>{lang === 'pt-BR' ? 'PT' : 'EN'}</span>
        </button>

        <button
          type="button"
          className="tray-icon-btn"
          onClick={onToggleMute}
          title={muted ? t.taskbar.soundOff : t.taskbar.soundOn}
          aria-label={muted ? t.taskbar.soundOff : t.taskbar.soundOn}
        >
          {muted ? <VolumeX size={14} /> : <Volume2 size={14} />}
        </button>

        <button
          type="button"
          className="tray-clock-btn"
          onClick={onOpenCalendar}
          title={t.taskbar.openCalendar}
          aria-label={t.taskbar.openCalendar}
        >
          <span className="tray-time">{formattedTime}</span>
          <span className="tray-date">{formattedDate}</span>
        </button>
      </div>
    </footer>
  );
};
