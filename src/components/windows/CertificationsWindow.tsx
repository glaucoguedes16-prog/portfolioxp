import React, { useMemo, useState } from 'react';
import { Award, ShieldCheck } from 'lucide-react';
import { CERTIFICATIONS } from '../../data/portfolioData';
import { CertificationItem } from '../../types/os';
import { useLanguage } from '../../i18n/LanguageContext';

type DomainFilter = 'all' | CertificationItem['domain'];

export const CertificationsWindow: React.FC = () => {
  const { t } = useLanguage();
  const [domain, setDomain] = useState<DomainFilter>('all');

  const filtered = useMemo(() => {
    if (domain === 'all') return CERTIFICATIONS;
    return CERTIFICATIONS.filter((c) => c.domain === domain);
  }, [domain]);

  const filters: { id: DomainFilter; label: string }[] = [
    { id: 'all', label: t.certifications.filterAll },
    { id: 'aws-cloud', label: t.certifications.filterAws },
    { id: 'devops-containers', label: t.certifications.filterDevops },
    { id: 'infra-linux-sec', label: t.certifications.filterInfra },
    { id: 'programming-data', label: t.certifications.filterProg },
    { id: 'ai', label: t.certifications.filterAi },
  ];

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
      <div className="xp-section-banner">
        <h2 style={{ margin: '0 0 6px', fontSize: 19, fontWeight: 800 }}>
          {t.certifications.headerTitle}
        </h2>
        <p style={{ margin: 0, fontSize: 13, color: '#d7e9ff' }}>
          {t.certifications.headerSubtitle}
        </p>
      </div>

      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
        {filters.map((f) => (
          <button
            key={f.id}
            type="button"
            className="btn-xp-chrome"
            style={{
              padding: '6px 11px',
              fontSize: 12,
              borderColor: domain === f.id ? '#165cd4' : '#9eb5d1',
              background: domain === f.id ? '#dceafe' : undefined,
            }}
            onClick={() => setDomain(f.id)}
          >
            {f.label}
          </button>
        ))}
      </div>

      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))',
          gap: 12,
        }}
      >
        {filtered.map((cert) => (
          <div
            key={`${cert.number}-${cert.credential}`}
            className="xp-card"
            style={{
              display: 'flex',
              flexDirection: 'column',
              justifyContent: 'space-between',
              gap: 8,
              borderTop: '3px solid #165cd4',
            }}
          >
            <div>
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  marginBottom: 6,
                }}
              >
                <span
                  style={{
                    fontSize: 11,
                    fontWeight: 800,
                    color: '#165cd4',
                    fontFamily: 'var(--font-mono)',
                  }}
                >
                  #{String(cert.number).padStart(2, '0')}
                </span>
                <span className="xp-chip" style={{ padding: '2px 8px', fontSize: 11 }}>
                  <Award size={12} />
                  {cert.institution}
                </span>
              </div>

              <h3 style={{ margin: 0, fontSize: 14, fontWeight: 800, color: '#0b2554', lineHeight: 1.35 }}>
                {cert.title}
              </h3>
            </div>

            <div
              style={{
                paddingTop: 8,
                borderTop: '1px solid #e0e9f5',
                fontSize: 11.5,
                color: '#334e68',
                display: 'flex',
                alignItems: 'center',
                gap: 6,
                fontFamily: 'var(--font-mono)',
                wordBreak: 'break-all',
              }}
            >
              <ShieldCheck size={14} color="#165cd4" style={{ flexShrink: 0 }} />
              <span>{cert.credential}</span>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};
