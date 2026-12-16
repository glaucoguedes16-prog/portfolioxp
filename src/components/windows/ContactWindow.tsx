import React, { useState } from 'react';
import {
  Mail,
  Phone,
  MapPin,
  ExternalLink,
  Copy,
  Check,
  MessageCircle,
  Linkedin,
  Github,
} from 'lucide-react';
import { PROFILE_DATA } from '../../data/portfolioData';
import { useLanguage } from '../../i18n/LanguageContext';

export const ContactWindow: React.FC = () => {
  const { lang, t } = useLanguage();
  const isPt = lang === 'pt-BR';
  const [copiedField, setCopiedField] = useState<string | null>(null);

  const handleCopy = async (key: string, value: string) => {
    try {
      await navigator.clipboard.writeText(value);
      setCopiedField(key);
      window.setTimeout(() => setCopiedField(null), 2000);
    } catch {
      // Ignore clipboard fallback
    }
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
      <div className="xp-section-banner">
        <h2 style={{ margin: '0 0 6px', fontSize: 19, fontWeight: 800 }}>
          {t.contact.headerTitle}
        </h2>
        <p style={{ margin: 0, fontSize: 13, color: '#d7e9ff' }}>
          {t.contact.headerSubtitle}
        </p>
      </div>

      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))',
          gap: 12,
        }}
      >
        {/* Email */}
        <div className="xp-card" style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, color: '#0a357d', fontWeight: 800 }}>
            <Mail size={18} />
            <span>E-mail</span>
          </div>
          <div style={{ fontSize: 14, fontWeight: 700, wordBreak: 'break-all' }}>
            {PROFILE_DATA.email}
          </div>
          <div style={{ display: 'flex', gap: 8, marginTop: 'auto' }}>
            <a
              href={`mailto:${PROFILE_DATA.email}`}
              className="btn-xp-primary"
              style={{ textDecoration: 'none', padding: '7px 12px', fontSize: 12.5 }}
            >
              <Mail size={14} />
              {t.contact.openLink}
            </a>
            <button
              type="button"
              className="btn-xp-chrome"
              onClick={() => handleCopy('email', PROFILE_DATA.email)}
            >
              {copiedField === 'email' ? <Check size={14} /> : <Copy size={14} />}
              {copiedField === 'email' ? t.contact.copiedBtn : t.contact.copyBtn}
            </button>
          </div>
        </div>

        {/* Phone & WhatsApp */}
        <div className="xp-card" style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, color: '#0a357d', fontWeight: 800 }}>
            <Phone size={18} />
            <span>{isPt ? 'Telefone / WhatsApp' : 'Phone / WhatsApp'}</span>
          </div>
          <div style={{ fontSize: 14, fontWeight: 700 }}>{PROFILE_DATA.phone}</div>
          <div style={{ display: 'flex', gap: 8, marginTop: 'auto' }}>
            <a
              href={PROFILE_DATA.whatsappLink}
              target="_blank"
              rel="noopener noreferrer"
              className="btn-xp-primary"
              style={{ textDecoration: 'none', padding: '7px 12px', fontSize: 12.5 }}
            >
              <MessageCircle size={14} />
              WhatsApp
            </a>
            <button
              type="button"
              className="btn-xp-chrome"
              onClick={() => handleCopy('phone', PROFILE_DATA.phone)}
            >
              {copiedField === 'phone' ? <Check size={14} /> : <Copy size={14} />}
              {copiedField === 'phone' ? t.contact.copiedBtn : t.contact.copyBtn}
            </button>
          </div>
        </div>

        {/* LinkedIn */}
        <div className="xp-card" style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, color: '#0a357d', fontWeight: 800 }}>
            <Linkedin size={18} />
            <span>LinkedIn</span>
          </div>
          <div style={{ fontSize: 12.5, color: '#334e68', wordBreak: 'break-all' }}>
            {PROFILE_DATA.linkedinUrl}
          </div>
          <div style={{ display: 'flex', gap: 8, marginTop: 'auto' }}>
            <a
              href={PROFILE_DATA.linkedinUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="btn-xp-primary"
              style={{ textDecoration: 'none', padding: '7px 12px', fontSize: 12.5 }}
            >
              <ExternalLink size={14} />
              {t.contact.openLink}
            </a>
          </div>
        </div>

        {/* GitHub */}
        <div className="xp-card" style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, color: '#0a357d', fontWeight: 800 }}>
            <Github size={18} />
            <span>GitHub</span>
          </div>
          <div style={{ fontSize: 12.5, color: '#334e68', wordBreak: 'break-all' }}>
            {PROFILE_DATA.githubUrl}
          </div>
          <div style={{ display: 'flex', gap: 8, marginTop: 'auto' }}>
            <a
              href={PROFILE_DATA.githubUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="btn-xp-primary"
              style={{ textDecoration: 'none', padding: '7px 12px', fontSize: 12.5 }}
            >
              <ExternalLink size={14} />
              {t.contact.openLink}
            </a>
          </div>
        </div>
      </div>

      {/* Location Card */}
      <div className="xp-card" style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
        <MapPin size={22} color="#165cd4" />
        <div>
          <strong style={{ display: 'block', fontSize: 14, color: '#0b2554' }}>
            {isPt ? 'Localização' : 'Location'}
          </strong>
          <span style={{ fontSize: 13.5, color: '#334e68' }}>{PROFILE_DATA.location}</span>
        </div>
      </div>
    </div>
  );
};
