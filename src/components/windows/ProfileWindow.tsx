import React from 'react';
import {
  FileText,
  Download,
  MapPin,
  Mail,
  Phone,
  Globe,
  Shield,
  FolderGit2,
  Send,
  CheckCircle2,
  Linkedin,
} from 'lucide-react';
import { PROFILE_DATA } from '../../data/portfolioData';
import { useLanguage } from '../../i18n/LanguageContext';
import { WindowId } from '../../types/os';

interface ProfileWindowProps {
  onOpenWindow: (id: WindowId) => void;
}

export const ProfileWindow: React.FC<ProfileWindowProps> = ({ onOpenWindow }) => {
  const { lang, t } = useLanguage();
  const isPt = lang === 'pt-BR';

  const paragraphs = isPt
    ? PROFILE_DATA.profileParagraphsPt
    : PROFILE_DATA.profileParagraphsEn;
  const pillars = isPt ? PROFILE_DATA.pillarsPt : PROFILE_DATA.pillarsEn;
  const keySkills = isPt ? PROFILE_DATA.keySkillsPt : PROFILE_DATA.keySkillsEn;
  const softSkills = isPt
    ? PROFILE_DATA.professionalSkillsPt
    : PROFILE_DATA.professionalSkillsEn;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
      {/* Hero Banner */}
      <div
        className="xp-section-banner"
        style={{
          display: 'flex',
          flexWrap: 'wrap',
          gap: 20,
          alignItems: 'center',
        }}
      >
        <div
          style={{
            width: 112,
            height: 112,
            borderRadius: 14,
            padding: 3,
            background: 'linear-gradient(135deg, #ffffff 0%, #8ec5ff 60%, #165cd4 100%)',
            boxShadow: '0 8px 22px rgba(4, 15, 42, 0.45)',
            flexShrink: 0,
          }}
        >
          <img
            src={PROFILE_DATA.avatarUrl}
            alt={PROFILE_DATA.fullName}
            style={{
              width: '100%',
              height: '100%',
              objectFit: 'cover',
              borderRadius: 11,
              display: 'block',
            }}
            onError={(e) => {
              const img = e.currentTarget as HTMLImageElement;
              if (!img.dataset.fallbackApplied) {
                img.dataset.fallbackApplied = 'true';
                img.src = "data:image/svg+xml;utf8,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 96 96'%3E%3Cdefs%3E%3ClinearGradient id='g' x1='0' y1='0' x2='1' y2='1'%3E%3Cstop offset='0%25' stop-color='%232589ff'/%3E%3Cstop offset='100%25' stop-color='%2308245c'/%3E%3C/linearGradient%3E%3C/defs%3E%3Crect width='96' height='96' rx='16' fill='url(%23g)'/%3E%3Ccircle cx='48' cy='36' r='16' fill='%23e6f0ff'/%3E%3Cpath d='M22 80c0-14 11-23 26-23s26 9 26 23' fill='%23bdd8ff'/%3E%3C/svg%3E";
              }
            }}
          />
        </div>

        <div style={{ flex: 1, minWidth: 240 }}>
          <div
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: 6,
              fontSize: 11,
              fontWeight: 700,
              textTransform: 'uppercase',
              letterSpacing: '0.06em',
              background: 'rgba(255,255,255,0.16)',
              padding: '3px 10px',
              borderRadius: 999,
              marginBottom: 8,
            }}
          >
            <Shield size={13} />
            {t.profile.badge}
          </div>

          <h1 style={{ margin: '0 0 6px', fontSize: 22, fontWeight: 800 }}>
            {PROFILE_DATA.fullName}
          </h1>

          <p style={{ margin: '0 0 12px', fontSize: 13.5, color: '#d7e9ff', fontWeight: 600 }}>
            {t.profile.roleHeadline}
          </p>

          <div
            style={{
              display: 'flex',
              flexWrap: 'wrap',
              gap: 14,
              fontSize: 12,
              color: '#e5f1ff',
              marginBottom: 14,
            }}
          >
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}>
              <MapPin size={14} />
              {PROFILE_DATA.location}
            </span>
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}>
              <Mail size={14} />
              {PROFILE_DATA.email}
            </span>
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}>
              <Phone size={14} />
              {PROFILE_DATA.phone}
            </span>
          </div>

          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
            <a
              href={PROFILE_DATA.resumePdfUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="btn-xp-chrome"
              style={{ textDecoration: 'none' }}
            >
              <FileText size={15} />
              {t.profile.viewPdfBtn}
            </a>

            <a
              href={PROFILE_DATA.resumePdfUrl}
              download="Glauco_Guedes_Resume.pdf"
              className="btn-xp-chrome"
              style={{ textDecoration: 'none' }}
            >
              <Download size={15} />
              {t.profile.downloadPdfBtn}
            </a>

            <button
              type="button"
              className="btn-xp-chrome"
              onClick={() => onOpenWindow('projects')}
            >
              <FolderGit2 size={15} />
              {t.profile.projectsBtn}
            </button>

            <a
              href={PROFILE_DATA.linkedinUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="btn-xp-chrome"
              style={{ textDecoration: 'none' }}
            >
              <Linkedin size={15} />
              LinkedIn
            </a>

            <button
              type="button"
              className="btn-xp-chrome"
              onClick={() => onOpenWindow('contact')}
            >
              <Send size={15} />
              {t.profile.contactBtn}
            </button>
          </div>
        </div>
      </div>

      {/* Professional Objective */}
      <div className="xp-card">
        <h2 style={{ margin: '0 0 8px', fontSize: 15, color: '#0a3d91' }}>
          {t.profile.objectiveTitle}
        </h2>
        <p style={{ margin: 0, fontSize: 13.5, lineHeight: 1.6, color: '#243447' }}>
          {isPt ? PROFILE_DATA.objectivePt : PROFILE_DATA.objectiveEn}
        </p>
      </div>

      {/* Core Pillars */}
      <div className="xp-card">
        <h2 style={{ margin: '0 0 10px', fontSize: 15, color: '#0a3d91' }}>
          {t.profile.pillarsTitle}
        </h2>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
          {pillars.map((pillar) => (
            <span key={pillar} className="xp-chip">
              <CheckCircle2 size={13} color="#165cd4" />
              {pillar}
            </span>
          ))}
        </div>
      </div>

      {/* Detailed Profile */}
      <div className="xp-card">
        <h2 style={{ margin: '0 0 10px', fontSize: 15, color: '#0a3d91' }}>
          {t.profile.aboutTitle}
        </h2>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          {paragraphs.map((p, idx) => (
            <p key={idx} style={{ margin: 0, fontSize: 13.5, lineHeight: 1.62, color: '#243447' }}>
              {p}
            </p>
          ))}
        </div>
      </div>

      {/* Bottom 3-column grid: Languages, Key Skills, Professional Skills */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))',
          gap: 14,
        }}
      >
        <div className="xp-card">
          <h3
            style={{
              margin: '0 0 10px',
              fontSize: 14,
              color: '#0a3d91',
              display: 'flex',
              alignItems: 'center',
              gap: 6,
            }}
          >
            <Globe size={15} />
            {t.profile.languagesTitle}
          </h3>
          <ul style={{ margin: 0, paddingLeft: 18, fontSize: 13, lineHeight: 1.7 }}>
            {PROFILE_DATA.languages.map((item) => (
              <li key={item.nameEn}>
                <strong>{isPt ? item.namePt : item.nameEn}:</strong>{' '}
                {isPt ? item.levelPt : item.levelEn}
              </li>
            ))}
          </ul>
        </div>

        <div className="xp-card">
          <h3 style={{ margin: '0 0 10px', fontSize: 14, color: '#0a3d91' }}>
            {t.profile.keySkillsTitle}
          </h3>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
            {keySkills.map((sk) => (
              <span key={sk} className="xp-chip">
                {sk}
              </span>
            ))}
          </div>
        </div>

        <div className="xp-card">
          <h3 style={{ margin: '0 0 10px', fontSize: 14, color: '#0a3d91' }}>
            {t.profile.softSkillsTitle}
          </h3>
          <ul style={{ margin: 0, paddingLeft: 18, fontSize: 12.5, lineHeight: 1.6 }}>
            {softSkills.map((s) => (
              <li key={s}>{s}</li>
            ))}
          </ul>
        </div>
      </div>
    </div>
  );
};
