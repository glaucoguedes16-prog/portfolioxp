import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { DESKTOP_SHORTCUTS, PROFILE_DATA } from './data/portfolioData';
import { WallpaperId, WindowId, WindowState } from './types/os';
import { useLanguage } from './i18n/LanguageContext';
import { soundEngine } from './utils/soundEffects';
import { BootSequence } from './components/BootSequence';
import { DesktopIcon } from './components/DesktopIcon';
import { WindowFrame } from './components/WindowFrame';
import { Taskbar } from './components/Taskbar';
import { StartMenu } from './components/StartMenu';
import { ProfileWindow } from './components/windows/ProfileWindow';
import { ExperienceWindow } from './components/windows/ExperienceWindow';
import { ProjectsWindow } from './components/windows/ProjectsWindow';
import { TechnologiesWindow } from './components/windows/TechnologiesWindow';
import { EducationWindow } from './components/windows/EducationWindow';
import { CertificationsWindow } from './components/windows/CertificationsWindow';
import { TechLabWindow } from './components/windows/TechLabWindow';
import { GuestbookWindow } from './components/windows/GuestbookWindow';
import { MusicPlayerWindow } from './components/windows/MusicPlayerWindow';
import { CalendarWindow } from './components/windows/CalendarWindow';
import { ContactWindow } from './components/windows/ContactWindow';
import { ComputerWindow } from './components/windows/ComputerWindow';
import { RecycleBinWindow } from './components/windows/RecycleBinWindow';

const ALL_WINDOW_IDS: WindowId[] = [
  'profile',
  'projects',
  'experience',
  'technologies',
  'education',
  'certifications',
  'techlab',
  'guestbook',
  'music',
  'calendar',
  'contact',
  'computer',
  'recycle',
];

function createInitialWindows(): WindowState[] {
  const isCompact = typeof window !== 'undefined' && window.innerWidth <= 900;
  return ALL_WINDOW_IDS.map((id, idx) => {
    const isProfileDefault = id === 'profile';
    const baseWidth = id === 'techlab' || id === 'projects' ? 840 : id === 'music' || id === 'calendar' ? 540 : 760;
    const baseHeight = id === 'music' ? 540 : id === 'calendar' ? 470 : 560;
    const offset = (idx % 6) * 26;

    return {
      id,
      isOpen: isProfileDefault,
      isMinimized: false,
      isMaximized: false,
      zIndex: isProfileDefault ? 20 : 10 + idx,
      position: {
        x: isCompact ? 0 : Math.min(260, 145 + offset),
        y: isCompact ? 0 : Math.min(120, 26 + offset),
      },
      size: {
        width: typeof window !== 'undefined' ? Math.max(280, Math.min(baseWidth, window.innerWidth - 170)) : baseWidth,
        height: typeof window !== 'undefined' ? Math.max(240, Math.min(baseHeight, window.innerHeight - 86)) : baseHeight,
      },
    };
  });
}

export const App: React.FC = () => {
  const { lang } = useLanguage();
  const [booted, setBooted] = useState(false);
  const [windows, setWindows] = useState<WindowState[]>(() => createInitialWindows());
  const [topZ, setTopZ] = useState(30);
  const [focusedWindowId, setFocusedWindowId] = useState<WindowId | null>('profile');
  const [selectedIconId, setSelectedIconId] = useState<WindowId | null>('profile');
  const [startMenuOpen, setStartMenuOpen] = useState(false);
  const [muted, setMuted] = useState(() => soundEngine.isMuted());
  const [wallpaper, setWallpaper] = useState<WallpaperId>(() => {
    try {
      const saved = localStorage.getItem('glauco_os_wallpaper') as WallpaperId | null;
      if (saved === 'royal-horizon' || saved === 'cyber-circuit' || saved === 'silver-graphite') {
        return saved;
      }
    } catch {
      // Ignore
    }
    return 'royal-horizon';
  });

  const handleChangeWallpaper = (wp: WallpaperId) => {
    setWallpaper(wp);
    try {
      localStorage.setItem('glauco_os_wallpaper', wp);
    } catch {
      // Ignore
    }
  };

  const handleToggleMute = () => {
    const next = !muted;
    soundEngine.setMuted(next);
    setMuted(next);
  };

  const focusWindow = useCallback((id: WindowId) => {
    setTopZ((prevZ) => {
      const nextZ = prevZ + 1;
      setWindows((prev) =>
        prev.map((w) =>
          w.id === id ? { ...w, isMinimized: false, zIndex: nextZ } : w
        )
      );
      return nextZ;
    });
    setFocusedWindowId(id);
  }, []);

  const openWindow = useCallback((id: WindowId) => {
    soundEngine.playWindowOpen();
    setTopZ((prevZ) => {
      const nextZ = prevZ + 1;
      setWindows((prev) =>
        prev.map((w) =>
          w.id === id
            ? { ...w, isOpen: true, isMinimized: false, zIndex: nextZ }
            : w
        )
      );
      return nextZ;
    });
    setFocusedWindowId(id);
    setSelectedIconId(id);
  }, []);

  const minimizeWindow = useCallback((id: WindowId) => {
    soundEngine.playClick();
    setWindows((prev) =>
      prev.map((w) => (w.id === id ? { ...w, isMinimized: true } : w))
    );
    setFocusedWindowId((curr) => (curr === id ? null : curr));
  }, []);

  const toggleMaximizeWindow = useCallback((id: WindowId) => {
    soundEngine.playClick();
    setWindows((prev) =>
      prev.map((w) =>
        w.id === id ? { ...w, isMaximized: !w.isMaximized } : w
      )
    );
    focusWindow(id);
  }, [focusWindow]);

  const closeWindow = useCallback((id: WindowId) => {
    soundEngine.playWindowClose();
    setWindows((prev) =>
      prev.map((w) =>
        w.id === id ? { ...w, isOpen: false, isMinimized: false, isMaximized: false } : w
      )
    );
    setFocusedWindowId((curr) => (curr === id ? null : curr));
  }, []);

  const moveWindow = useCallback((id: WindowId, pos: { x: number; y: number }) => {
    setWindows((prev) =>
      prev.map((w) => (w.id === id ? { ...w, position: pos } : w))
    );
  }, []);

  const resizeWindow = useCallback((id: WindowId, size: { width: number; height: number }) => {
    setWindows((prev) =>
      prev.map((w) => (w.id === id ? { ...w, size } : w))
    );
  }, []);

  const handleTaskClick = useCallback(
    (id: WindowId) => {
      const target = windows.find((w) => w.id === id);
      if (!target) return;

      if (target.isMinimized) {
        focusWindow(id);
      } else if (focusedWindowId === id) {
        minimizeWindow(id);
      } else {
        focusWindow(id);
      }
    },
    [windows, focusedWindowId, focusWindow, minimizeWindow]
  );

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && startMenuOpen) {
        setStartMenuOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [startMenuOpen]);

  const renderWindowBody = useMemo(
    () => (id: WindowId) => {
      switch (id) {
        case 'profile':
          return <ProfileWindow onOpenWindow={openWindow} />;
        case 'experience':
          return <ExperienceWindow />;
        case 'projects':
          return <ProjectsWindow />;
        case 'technologies':
          return <TechnologiesWindow />;
        case 'education':
          return <EducationWindow onOpenWindow={openWindow} />;
        case 'certifications':
          return <CertificationsWindow />;
        case 'techlab':
          return <TechLabWindow />;
        case 'guestbook':
          return <GuestbookWindow />;
        case 'music':
          return <MusicPlayerWindow />;
        case 'calendar':
          return <CalendarWindow />;
        case 'contact':
          return <ContactWindow />;
        case 'computer':
          return (
            <ComputerWindow
              wallpaper={wallpaper}
              onChangeWallpaper={handleChangeWallpaper}
              muted={muted}
              onToggleMute={handleToggleMute}
              onOpenWindow={openWindow}
            />
          );
        case 'recycle':
          return <RecycleBinWindow />;
      }
    },
    [openWindow, wallpaper, muted]
  );

  return (
    <>
      {!booted && <BootSequence onComplete={() => setBooted(true)} />}

      <main
        className={`desktop-shell wallpaper-${wallpaper}`}
        onClick={() => {
          setStartMenuOpen(false);
          setSelectedIconId(null);
        }}
      >
        <div className="desktop-workspace">
          {/* Desktop Shortcuts Grid */}
          <nav
            className="desktop-icons-grid"
            aria-label={lang === 'pt-BR' ? 'Ícones da Área de Trabalho' : 'Desktop Shortcuts'}
          >
            {DESKTOP_SHORTCUTS.map((shortcut) => (
              <DesktopIcon
                key={shortcut.id}
                shortcut={shortcut}
                isSelected={selectedIconId === shortcut.id}
                onSelect={setSelectedIconId}
                onOpen={openWindow}
              />
            ))}
          </nav>

          {/* Subtle Workstation Watermark */}
          <div className="desktop-watermark" aria-hidden="true">
            <div className="desktop-watermark-title">
              GLAUCO OS // WORKSTATION EDITION
            </div>
            <div className="desktop-watermark-sub">
              {PROFILE_DATA.fullName} · Catolé do Rocha, PB
            </div>
          </div>

          {/* Open Windows */}
          {windows.map((win) => (
            <WindowFrame
              key={win.id}
              windowState={win}
              isFocused={focusedWindowId === win.id}
              onFocus={focusWindow}
              onMinimize={minimizeWindow}
              onToggleMaximize={toggleMaximizeWindow}
              onClose={closeWindow}
              onMove={moveWindow}
              onResize={resizeWindow}
            >
              {renderWindowBody(win.id)}
            </WindowFrame>
          ))}
        </div>

        <StartMenu
          isOpen={startMenuOpen}
          wallpaper={wallpaper}
          onChangeWallpaper={handleChangeWallpaper}
          onOpenWindow={openWindow}
          onCloseMenu={() => setStartMenuOpen(false)}
          onRestartBoot={() => setBooted(false)}
        />

        <Taskbar
          windows={windows}
          focusedWindowId={focusedWindowId}
          startMenuOpen={startMenuOpen}
          muted={muted}
          onToggleStartMenu={() => setStartMenuOpen((o) => !o)}
          onTaskClick={handleTaskClick}
          onToggleMute={handleToggleMute}
          onOpenCalendar={() => openWindow('calendar')}
        />
      </main>
    </>
  );
};
