import React from 'react';
import { FileText, Download, ExternalLink, RotateCcw, Image as ImageIcon, Calendar as CalendarIcon } from 'lucide-react';
import { DESKTOP_SHORTCUTS, PROFILE_DATA } from '../data/portfolioData';
import { WallpaperId, WindowId } from '../types/os';
import { useLanguage } from '../i18n/LanguageContext';
import { DesktopIconGraphic } from './DesktopIconsSvg';

interface StartMenuProps {
  isOpen: boolean;
  wallpaper: WallpaperId;
  onChangeWallpaper: (wp: WallpaperId) => void;
  onOpenWindow: (id: WindowId) => void;
  onCloseMenu: () => void;
  onRestartBoot: () => void;
}

export const StartMenu: React.FC<StartMenuProps> = ({
  isOpen,
  wallpaper,
  onChangeWallpaper,
  onOpenWindow,
  onCloseMenu,
  onRestartBoot,
}) => {
  const { lang, t } = useLanguage();

  if (!isOpen) return null;

  return (
    <div
      className="start-menu-panel"
      role="menu"
      onClick={(e) => e.stopPropagation()}
    >
      <div className="start-menu-header">
        <img
          src={PROFILE_DATA.avatarUrl}
          alt={PROFILE_DATA.fullName}
          className="start-menu-avatar"
          onError={(e) => {
              const img = e.currentTarget as HTMLImageElement;
              if (!img.dataset.fallbackApplied) {
                img.dataset.fallbackApplied = 'true';
                img.src = "data:image/svg+xml;utf8,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 96 96'%3E%3Cdefs%3E%3ClinearGradient id='g' x1='0' y1='0' x2='1' y2='1'%3E%3Cstop offset='0%25' stop-color='%232589ff'/%3E%3Cstop offset='100%25' stop-color='%2308245c'/%3E%3C/linearGradient%3E%3C/defs%3E%3Crect width='96' height='96' rx='16' fill='url(%23g)'/%3E%3Ccircle cx='48' cy='36' r='16' fill='%23e6f0ff'/%3E%3Cpath d='M22 80c0-14 11-23 26-23s26 9 26 23' fill='%23bdd8ff'/%3E%3C/svg%3E";
              }
            }}
        />
        <div>
          <div style={{ fontWeight: 800, fontSize: 15 }}>{PROFILE_DATA.shortName}</div>
          <div style={{ fontSize: 11.5, color: '#cfe4ff' }}>{t.startMenu.subtitle}</div>
        </div>
      </div>

      <div className="start-menu-columns">
        <div className="start-menu-left">
          <div
            style={{
              fontSize: 10.5,
              fontWeight: 700,
              color: '#4c6788',
              padding: '2px 8px 4px',
              textTransform: 'uppercase',
            }}
          >
            {t.startMenu.programs}
          </div>
          {DESKTOP_SHORTCUTS.map((item) => (
            <button
              key={item.id}
              type="button"
              className="start-item"
              role="menuitem"
              onClick={() => {
                onOpenWindow(item.id);
                onCloseMenu();
              }}
            >
              <DesktopIconGraphic id={item.id} size={22} />
              <span>{lang === 'pt-BR' ? item.labelPt : item.labelEn}</span>
            </button>
          ))}
        </div>

        <div className="start-menu-right">
          <div
            style={{
              fontSize: 10.5,
              fontWeight: 700,
              color: '#2a466e',
              padding: '2px 6px',
              textTransform: 'uppercase',
            }}
          >
            {t.startMenu.quickAccess}
          </div>

          <button
            type="button"
            className="start-item"
            onClick={() => {
              onOpenWindow('calendar');
              onCloseMenu();
            }}
          >
            <CalendarIcon size={16} />
            <span>{lang === 'pt-BR' ? 'Calendário & Relógio' : 'Calendar & Clock'}</span>
          </button>

          <a
            href={PROFILE_DATA.resumePdfUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="start-item"
            onClick={onCloseMenu}
          >
            <FileText size={16} />
            <span>{t.startMenu.viewPdf}</span>
          </a>

          <a
            href={PROFILE_DATA.resumePdfUrl}
            download="Glauco_Guedes_Resume.pdf"
            className="start-item"
            onClick={onCloseMenu}
          >
            <Download size={16} />
            <span>{t.startMenu.downloadPdf}</span>
          </a>

          <a
            href={PROFILE_DATA.linkedinUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="start-item"
            onClick={onCloseMenu}
          >
            <ExternalLink size={16} />
            <span>LinkedIn</span>
          </a>

          <a
            href={PROFILE_DATA.githubUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="start-item"
            onClick={onCloseMenu}
          >
            <ExternalLink size={16} />
            <span>GitHub</span>
          </a>

          <hr style={{ width: '100%', border: 'none', borderTop: '1px solid #b5cae6', margin: '4px 0' }} />

          <div style={{ padding: '0 6px' }}>
            <label
              htmlFor="start-wp-select"
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: 5,
                fontSize: 11,
                fontWeight: 700,
                color: '#1e3963',
                marginBottom: 4,
              }}
            >
              <ImageIcon size={13} />
              {t.startMenu.wallpaper}
            </label>
            <select
              id="start-wp-select"
              className="xp-select"
              style={{ padding: '5px 8px', fontSize: 11.5 }}
              value={wallpaper}
              onChange={(e) => onChangeWallpaper(e.target.value as WallpaperId)}
            >
              <option value="royal-horizon">Royal Horizon (XP Blue)</option>
              <option value="cyber-circuit">Cyber Circuit (Deep Navy)</option>
              <option value="silver-graphite">Chrome Graphite</option>
            </select>
          </div>
        </div>
      </div>

      <div className="start-menu-footer">
        <span>Glauco OS v2.6</span>
        <button
          type="button"
          className="btn-xp-chrome"
          style={{ padding: '4px 10px', fontSize: 11.5 }}
          onClick={() => {
            onCloseMenu();
            onRestartBoot();
          }}
        >
          <RotateCcw size={13} />
          {t.startMenu.restartBoot}
        </button>
      </div>
    </div>
  );
};
