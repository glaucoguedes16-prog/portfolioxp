import React, { useState } from 'react';
import {
  Layers,
  ChevronDown,
  ChevronUp,
  ExternalLink,
  Info,
  PlusCircle,
  Cpu,
  Server,
  Monitor,
  Brain,
  MessageSquareWarning,
  Activity,
} from 'lucide-react';
import { PROJECTS } from '../../data/portfolioData';
import { ProjectItem } from '../../types/os';
import { useLanguage } from '../../i18n/LanguageContext';

function renderProjectVisual(type: ProjectItem['accentType']) {
  const iconProps = { size: 32, color: '#ffffff' };
  switch (type) {
    case 'itsm':
      return <Server {...iconProps} />;
    case 'portfolio':
      return <Monitor {...iconProps} />;
    case 'knn':
      return <Layers {...iconProps} />;
    case 'cnn':
      return <Brain {...iconProps} />;
    case 'nlp':
      return <MessageSquareWarning {...iconProps} />;
    case 'regression':
      return <Activity {...iconProps} />;
  }
}

export const ProjectsWindow: React.FC = () => {
  const { lang, t } = useLanguage();
  const isPt = lang === 'pt-BR';
  const [expandedId, setExpandedId] = useState<string | null>('mini-itsm');

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
      <div className="xp-section-banner">
        <h2 style={{ margin: '0 0 6px', fontSize: 19, fontWeight: 800 }}>
          {t.projects.headerTitle}
        </h2>
        <p style={{ margin: 0, fontSize: 13, color: '#d7e9ff', lineHeight: 1.5 }}>
          {t.projects.headerSubtitle}
        </p>
      </div>

      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(310px, 1fr))',
          gap: 16,
        }}
      >
        {PROJECTS.map((project) => {
          const isExpanded = expandedId === project.id;
          const details = isPt ? project.detailsPt : project.detailsEn;

          return (
            <article
              key={project.id}
              className="xp-card"
              style={{
                display: 'flex',
                flexDirection: 'column',
                padding: 0,
                overflow: 'hidden',
              }}
            >
              {/* Metallic Y2K Thumbnail Header */}
              <div
                style={{
                  padding: '16px',
                  background:
                    'linear-gradient(135deg, #071e4c 0%, #10459e 58%, #1d6ee8 100%)',
                  color: '#ffffff',
                  display: 'flex',
                  alignItems: 'center',
                  gap: 14,
                  borderBottom: '1px solid #8ebeff',
                }}
              >
                <div
                  style={{
                    width: 54,
                    height: 54,
                    borderRadius: 12,
                    background: 'rgba(255, 255, 255, 0.14)',
                    border: '1px solid rgba(255, 255, 255, 0.45)',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    flexShrink: 0,
                  }}
                >
                  {renderProjectVisual(project.accentType)}
                </div>

                <div style={{ minWidth: 0 }}>
                  <div
                    style={{
                      fontSize: 11,
                      fontWeight: 700,
                      color: '#a8d1ff',
                      marginBottom: 3,
                    }}
                  >
                    {isPt ? project.categoryPt : project.categoryEn}
                  </div>
                  <h3 style={{ margin: 0, fontSize: 15, fontWeight: 800, lineHeight: 1.3 }}>
                    {project.title}
                  </h3>
                </div>
              </div>

              <div
                style={{
                  padding: '14px 16px',
                  flex: 1,
                  display: 'flex',
                  flexDirection: 'column',
                  gap: 12,
                }}
              >
                <div
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: 6,
                    fontSize: 11.5,
                    fontWeight: 700,
                    color: '#0d43a3',
                    background: '#e5effb',
                    padding: '4px 10px',
                    borderRadius: 6,
                    width: 'fit-content',
                  }}
                >
                  <Cpu size={13} />
                  {isPt ? project.statusPt : project.statusEn}
                </div>

                <p style={{ margin: 0, fontSize: 13, lineHeight: 1.55, color: '#243b53' }}>
                  {isPt ? project.summaryPt : project.summaryEn}
                </p>

                {isExpanded && (
                  <div
                    style={{
                      background: '#f2f7fd',
                      border: '1px solid #c5d8f0',
                      borderRadius: 6,
                      padding: '10px 12px',
                    }}
                  >
                    <ul
                      style={{
                        margin: 0,
                        paddingLeft: 18,
                        fontSize: 12.5,
                        lineHeight: 1.55,
                        color: '#1f2933',
                        display: 'flex',
                        flexDirection: 'column',
                        gap: 6,
                      }}
                    >
                      {details.map((d, idx) => (
                        <li key={idx}>{d}</li>
                      ))}
                    </ul>
                  </div>
                )}

                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 5, marginTop: 'auto' }}>
                  {project.technologies.map((tech) => (
                    <span
                      key={tech}
                      style={{
                        fontSize: 11,
                        fontWeight: 600,
                        padding: '3px 8px',
                        borderRadius: 4,
                        background: '#eef3f9',
                        border: '1px solid #c3d2e6',
                        color: '#183661',
                      }}
                    >
                      {tech}
                    </span>
                  ))}
                </div>

                <div
                  style={{
                    paddingTop: 10,
                    borderTop: '1px solid #dce6f2',
                    display: 'flex',
                    flexWrap: 'wrap',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: 8,
                  }}
                >
                  <button
                    type="button"
                    className="btn-xp-chrome"
                    onClick={() =>
                      setExpandedId(isExpanded ? null : project.id)
                    }
                  >
                    {isExpanded ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
                    {isExpanded ? t.projects.closeDetails : t.projects.viewDetails}
                  </button>

                  {project.publicUrl ? (
                    <a
                      href={project.publicUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="btn-xp-primary"
                      style={{ textDecoration: 'none', padding: '7px 12px', fontSize: 12.5 }}
                    >
                      <ExternalLink size={14} />
                      {t.projects.openExternal}
                    </a>
                  ) : (
                    <span
                      style={{
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: 5,
                        fontSize: 11,
                        color: '#486581',
                      }}
                    >
                      <Info size={13} />
                      {t.projects.demoBadge}
                    </span>
                  )}
                </div>
              </div>
            </article>
          );
        })}

        {/* Reserved Slot for Future Projects */}
        <article
          className="xp-card"
          style={{
            border: '2px dashed #82a7d9',
            background: 'linear-gradient(180deg, #f4f8fe 0%, #e7f0fb 100%)',
            display: 'flex',
            flexDirection: 'column',
            justifyContent: 'center',
            alignItems: 'flex-start',
            gap: 10,
            padding: 20,
          }}
        >
          <div
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: 6,
              fontSize: 11,
              fontWeight: 700,
              color: '#0d47ab',
              background: '#d6e6fc',
              padding: '4px 10px',
              borderRadius: 999,
            }}
          >
            <PlusCircle size={13} />
            {t.projects.futureTag}
          </div>

          <h3 style={{ margin: 0, fontSize: 16, color: '#0a357d' }}>
            {t.projects.futureTitle}
          </h3>

          <p style={{ margin: 0, fontSize: 13, lineHeight: 1.55, color: '#334e68' }}>
            {t.projects.futureDesc}
          </p>
        </article>
      </div>
    </div>
  );
};
