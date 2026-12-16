import React from 'react';
import { DesktopShortcut, WindowId } from '../types/os';
import { useLanguage } from '../i18n/LanguageContext';
import { DesktopIconGraphic } from './DesktopIconsSvg';

interface DesktopIconProps {
  shortcut: DesktopShortcut;
  isSelected: boolean;
  onSelect: (id: WindowId) => void;
  onOpen: (id: WindowId) => void;
}

export const DesktopIcon: React.FC<DesktopIconProps> = ({
  shortcut,
  isSelected,
  onSelect,
  onOpen,
}) => {
  const { lang } = useLanguage();
  const label = lang === 'pt-BR' ? shortcut.labelPt : shortcut.labelEn;
  const subtitle = lang === 'pt-BR' ? shortcut.subtitlePt : shortcut.subtitleEn;

  return (
    <button
      type="button"
      className={`desktop-icon-btn ${isSelected ? 'selected' : ''}`}
      onClick={(e) => {
        e.stopPropagation();
        onSelect(shortcut.id);
        onOpen(shortcut.id);
      }}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          onOpen(shortcut.id);
        }
      }}
      aria-label={`${label} — ${subtitle}`}
      title={`${label} (${subtitle})`}
    >
      <span className="desktop-icon-graphic" aria-hidden="true">
        <DesktopIconGraphic id={shortcut.id} size={42} />
      </span>
      <span className="desktop-icon-label">{label}</span>
    </button>
  );
};
