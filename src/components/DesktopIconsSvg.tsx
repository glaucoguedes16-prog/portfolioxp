import React from 'react';
import { WindowId } from '../types/os';

interface Props {
  id: WindowId;
  size?: number;
}

export const DesktopIconGraphic: React.FC<Props> = ({ id, size = 42 }) => {
  switch (id) {
    case 'profile':
      return (
        <svg width={size} height={size} viewBox="0 0 48 48" fill="none">
          <defs>
            <linearGradient id="profBg" x1="0" y1="0" x2="48" y2="48">
              <stop offset="0%" stopColor="#3DA0FF" />
              <stop offset="100%" stopColor="#0A3A8C" />
            </linearGradient>
            <linearGradient id="chromeRim" x1="0" y1="0" x2="0" y2="48">
              <stop offset="0%" stopColor="#FFFFFF" />
              <stop offset="100%" stopColor="#9FB3C8" />
            </linearGradient>
          </defs>
          <rect x="4" y="4" width="40" height="40" rx="10" fill="url(#profBg)" stroke="url(#chromeRim)" strokeWidth="2.2" />
          <circle cx="24" cy="18" r="7" fill="#EAF4FF" />
          <path d="M12 37C12 30.8 17.2 27 24 27C30.8 27 36 30.8 36 37" fill="#CBE3FF" />
        </svg>
      );
    case 'projects':
      return (
        <svg width={size} height={size} viewBox="0 0 48 48" fill="none">
          <defs>
            <linearGradient id="folderTop" x1="0" y1="8" x2="44" y2="42">
              <stop offset="0%" stopColor="#5BB4FF" />
              <stop offset="55%" stopColor="#165CD4" />
              <stop offset="100%" stopColor="#082866" />
            </linearGradient>
          </defs>
          <path d="M5 13C5 10.8 6.8 9 9 9H19L23 13H39C41.2 13 43 14.8 43 17V36C43 38.2 41.2 40 39 40H9C6.8 40 5 38.2 5 36V13Z" fill="url(#folderTop)" stroke="#DCEBFF" strokeWidth="2" />
          <rect x="11" y="20" width="26" height="14" rx="2.5" fill="#06193D" stroke="#85C1FF" strokeWidth="1.4" />
          <path d="M17 25L14 27L17 29M25 25L28 27L25 29M22 24L20 30" stroke="#7CC4FF" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      );
    case 'experience':
      return (
        <svg width={size} height={size} viewBox="0 0 48 48" fill="none">
          <defs>
            <linearGradient id="caseGrad" x1="6" y1="12" x2="42" y2="40">
              <stop offset="0%" stopColor="#E6EEF8" />
              <stop offset="45%" stopColor="#8AA6C9" />
              <stop offset="100%" stopColor="#3B5375" />
            </linearGradient>
          </defs>
          <rect x="16" y="8" width="16" height="7" rx="2.5" stroke="#D9E8FC" strokeWidth="2.4" />
          <rect x="6" y="14" width="36" height="26" rx="5" fill="url(#caseGrad)" stroke="#FFFFFF" strokeWidth="1.8" />
          <rect x="6" y="23" width="36" height="4" fill="#0D43A3" />
          <rect x="20" y="21" width="8" height="8" rx="1.5" fill="#2589FF" stroke="#FFFFFF" strokeWidth="1.4" />
        </svg>
      );
    case 'technologies':
      return (
        <svg width={size} height={size} viewBox="0 0 48 48" fill="none">
          <rect x="9" y="9" width="30" height="30" rx="6" fill="#0B2E70" stroke="#C8DDF8" strokeWidth="2.2" />
          <rect x="16" y="16" width="16" height="16" rx="3" fill="#2589FF" stroke="#FFFFFF" strokeWidth="1.5" />
          <path d="M15 4V9M24 4V9M33 4V9M15 39V44M24 39V44M33 39V44M4 15H9M4 24H9M4 33H9M39 15H44M39 24H44M39 33H44" stroke="#DCEBFF" strokeWidth="2.2" strokeLinecap="round" />
        </svg>
      );
    case 'education':
      return (
        <svg width={size} height={size} viewBox="0 0 48 48" fill="none">
          <path d="M24 9L4 19L24 29L44 19L24 9Z" fill="#2589FF" stroke="#FFFFFF" strokeWidth="1.8" strokeLinejoin="round" />
          <path d="M12 24V34C12 37 17.4 40 24 40C30.6 40 36 37 36 34V24" fill="#0C3B8C" stroke="#C9E0FF" strokeWidth="1.8" />
          <path d="M41 20.5V32" stroke="#DCEBFF" strokeWidth="2.2" strokeLinecap="round" />
        </svg>
      );
    case 'certifications':
      return (
        <svg width={size} height={size} viewBox="0 0 48 48" fill="none">
          <rect x="8" y="6" width="32" height="36" rx="4" fill="#F2F7FF" stroke="#165CD4" strokeWidth="2.2" />
          <line x1="14" y1="14" x2="34" y2="14" stroke="#0D43A3" strokeWidth="2.2" strokeLinecap="round" />
          <line x1="14" y1="20" x2="28" y2="20" stroke="#5A7BA6" strokeWidth="2" strokeLinecap="round" />
          <circle cx="30" cy="30" r="6" fill="#2589FF" stroke="#082866" strokeWidth="1.6" />
          <path d="M27.5 30L29.3 31.8L32.8 28.2" stroke="#FFFFFF" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      );
    case 'techlab':
      return (
        <svg width={size} height={size} viewBox="0 0 48 48" fill="none">
          <rect x="5" y="7" width="38" height="34" rx="6" fill="#061636" stroke="#B7D4FA" strokeWidth="2.2" />
          <rect x="5" y="7" width="38" height="7" rx="4" fill="#1864D8" />
          <path d="M13 22L19 26.5L13 31" stroke="#4DA6FF" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
          <line x1="22" y1="31" x2="34" y2="31" stroke="#E6F0FF" strokeWidth="2.4" strokeLinecap="round" />
        </svg>
      );
    case 'guestbook':
      return (
        <svg width={size} height={size} viewBox="0 0 48 48" fill="none">
          <rect x="7" y="8" width="34" height="26" rx="6" fill="#2589FF" stroke="#FFFFFF" strokeWidth="2" />
          <path d="M16 34L12 41L23 34" fill="#2589FF" stroke="#FFFFFF" strokeWidth="2" strokeLinejoin="round" />
          <line x1="14" y1="17" x2="34" y2="17" stroke="#FFFFFF" strokeWidth="2.2" strokeLinecap="round" />
          <line x1="14" y1="23" x2="28" y2="23" stroke="#D2E7FF" strokeWidth="2.2" strokeLinecap="round" />
        </svg>
      );
    case 'music':
      return (
        <svg width={size} height={size} viewBox="0 0 48 48" fill="none">
          <circle cx="24" cy="24" r="19" fill="#0B337A" stroke="#DCEBFF" strokeWidth="2.2" />
          <circle cx="24" cy="24" r="12" stroke="#4DA6FF" strokeWidth="1.5" strokeDasharray="3 2" />
          <circle cx="24" cy="24" r="5" fill="#E6F0FF" stroke="#165CD4" strokeWidth="2" />
        </svg>
      );
    case 'calendar':
      return (
        <svg width={size} height={size} viewBox="0 0 48 48" fill="none">
          <rect x="6" y="9" width="36" height="33" rx="5" fill="#F4F8FF" stroke="#0D43A3" strokeWidth="2.2" />
          <path d="M6 14C6 11.2 8.2 9 11 9H37C39.8 9 42 11.2 42 14V19H6V14Z" fill="#1864D8" />
          <rect x="13" y="24" width="6" height="5" rx="1" fill="#2589FF" />
          <rect x="21" y="24" width="6" height="5" rx="1" fill="#89B4E8" />
          <rect x="29" y="24" width="6" height="5" rx="1" fill="#89B4E8" />
          <rect x="13" y="32" width="6" height="5" rx="1" fill="#89B4E8" />
          <rect x="21" y="32" width="6" height="5" rx="1" fill="#0D43A3" />
        </svg>
      );
    case 'contact':
      return (
        <svg width={size} height={size} viewBox="0 0 48 48" fill="none">
          <rect x="5" y="11" width="38" height="26" rx="5" fill="#EBF3FF" stroke="#165CD4" strokeWidth="2.2" />
          <path d="M7 13L24 26L41 13" stroke="#0D43A3" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      );
    case 'computer':
      return (
        <svg width={size} height={size} viewBox="0 0 48 48" fill="none">
          <rect x="6" y="7" width="36" height="26" rx="4" fill="#D9E4F2" stroke="#52606D" strokeWidth="2" />
          <rect x="10" y="11" width="28" height="18" rx="2" fill="#0D47AB" />
          <path d="M12 25C18 19 27 17 36 21V27H12V25Z" fill="#3D95FF" />
          <path d="M19 33H29L33 41H15L19 33Z" fill="#B6C6DA" stroke="#52606D" strokeWidth="1.6" />
        </svg>
      );
    case 'recycle':
    default:
      return (
        <svg width={size} height={size} viewBox="0 0 48 48" fill="none">
          <path d="M12 15H36L33 41H15L12 15Z" fill="#DCE6F3" stroke="#486581" strokeWidth="2" />
          <rect x="9" y="11" width="30" height="4" rx="2" fill="#9FB3C8" stroke="#334E68" strokeWidth="1.6" />
          <path d="M19 20V35M24 20V35M29 20V35" stroke="#627D98" strokeWidth="1.8" strokeLinecap="round" />
        </svg>
      );
  }
};
