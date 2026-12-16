import React, { useState } from 'react';
import { Briefcase, Calendar, MapPin, ChevronDown, ChevronRight, Server } from 'lucide-react';
import { EXPERIENCES } from '../../data/portfolioData';
import { useLanguage } from '../../i18n/LanguageContext';

export const ExperienceWindow: React.FC = () => {
  const { lang, t } = useLanguage();
  const isPt = lang === 'pt-BR';

  const [expandedIds, setExpandedIds] = useState<Record<string, boolean>>({
    'acao-contabilidade': true,
    'freelancer-it': true,
    'provedor-alsol-veloz': true,
    'lima-e-guedes': false,
  });

  const [onlyInfra, setOnlyInfra] = useState(false);

  const toggleItem = (id: string) => {
    setExpandedIds((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const visibleItems = onlyInfra
    ? EXPERIENCES.filter((e) => e.id !== 'lima-e-guedes')
    : EXPERIENCES;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
      <div className="xp-section-banner">
        <h2 style={{ margin: '0 0 6px', fontSize: 19, fontWeight: 800 }}>
          {t.experience.headerTitle}
        </h2>
        <p style={{ margin: '0 0 12px', fontSize: 13, color: '#d7e9ff', lineHeight: 1.5 }}>
          {t.experience.headerSubtitle}
        </p>

        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
          <button
            type="button"
            className="btn-xp-chrome"
            style={{
              background: !onlyInfra ? '#ffffff' : 'rgba(255,255,255,0.78)',
              borderColor: !onlyInfra ? '#072254' : '#8fb3e6',
            }}
            onClick={() => setOnlyInfra(false)}
          >
            {t.experience.filterAll}
          </button>
          <button
            type="button"
            className="btn-xp-chrome"
            style={{
              background: onlyInfra ? '#ffffff' : 'rgba(255,255,255,0.78)',
              borderColor: onlyInfra ? '#072254' : '#8fb3e6',
            }}
            onClick={() => setOnlyInfra(true)}
          >
            <Server size={14} />
            {t.experience.filterInfra}
          </button>
        </div>
      </div>

      <div style={{ fontSize: 12, color: '#455b78', fontStyle: 'italic' }}>
        {t.experience.expandHint}
      </div>

      {/* Interactive Timeline */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: 14, position: 'relative' }}>
        {visibleItems.map((exp) => {
          const isOpen = Boolean(expandedIds[exp.id]);
          const bullets = isPt ? exp.bulletsPt : exp.bulletsEn;

          return (
            <div
              key={exp.id}
              className="xp-card"
              style={{
                borderLeft: '5px solid #165cd4',
                padding: 0,
                overflow: 'hidden',
              }}
            >
              <button
                type="button"
                onClick={() => toggleItem(exp.id)}
                aria-expanded={isOpen}
                style={{
                  width: '100%',
                  textAlign: 'left',
                  padding: '14px 16px',
                  background: isOpen
                    ? 'linear-gradient(180deg, #eef5fd 0%, #ffffff 100%)'
                    : '#ffffff',
                  border: 'none',
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'flex-start',
                  justifyContent: 'space-between',
                  gap: 12,
                }}
              >
                <div>
                  <div
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: 6,
                      fontSize: 11,
                      fontWeight: 700,
                      color: '#0d47ab',
                      background: '#dfecfc',
                      padding: '2px 9px',
                      borderRadius: 999,
                      marginBottom: 6,
                    }}
                  >
                    <Briefcase size={12} />
                    {isPt ? exp.highlightTagPt : exp.highlightTagEn}
                  </div>

                  <h3 style={{ margin: '0 0 3px', fontSize: 16, color: '#0b2554' }}>
                    {exp.company}
                  </h3>

                  <div style={{ fontSize: 13.5, fontWeight: 700, color: '#1b4f9c', marginBottom: 6 }}>
                    {isPt ? exp.rolePt : exp.roleEn}
                  </div>

                  <div
                    style={{
                      display: 'flex',
                      flexWrap: 'wrap',
                      gap: 14,
                      fontSize: 12,
                      color: '#486581',
                    }}
                  >
                    <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                      <Calendar size={13} />
                      {isPt ? exp.periodPt : exp.periodEn}
                    </span>
                    <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                      <MapPin size={13} />
                      {exp.location} · {isPt ? exp.modalityPt : exp.modalityEn}
                    </span>
                  </div>
                </div>

                <span
                  style={{
                    color: '#165cd4',
                    paddingTop: 4,
                    flexShrink: 0,
                  }}
                >
                  {isOpen ? <ChevronDown size={20} /> : <ChevronRight size={20} />}
                </span>
              </button>

              {isOpen && (
                <div
                  style={{
                    padding: '12px 18px 16px',
                    borderTop: '1px solid #d5e2f2',
                    background: '#ffffff',
                  }}
                >
                  <div
                    style={{
                      fontSize: 12,
                      fontWeight: 700,
                      color: '#243b53',
                      marginBottom: 8,
                    }}
                  >
                    {t.experience.activitiesLabel}
                  </div>
                  <ul
                    style={{
                      margin: 0,
                      paddingLeft: 18,
                      display: 'flex',
                      flexDirection: 'column',
                      gap: 7,
                      fontSize: 13,
                      lineHeight: 1.55,
                      color: '#1f2933',
                    }}
                  >
                    {bullets.map((b, i) => (
                      <li key={i}>{b}</li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
};
