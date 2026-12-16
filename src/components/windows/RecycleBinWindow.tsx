import React, { useState } from 'react';
import { Trash2, FileText } from 'lucide-react';
import { useLanguage } from '../../i18n/LanguageContext';

export const RecycleBinWindow: React.FC = () => {
  const { lang, t } = useLanguage();
  const isPt = lang === 'pt-BR';
  const [selectedFile, setSelectedFile] = useState<string | null>(null);

  const discardedItems = [
    {
      name: 'layout_portfolio_estatico_v1.html',
      size: '14 KB',
      date: '2026-10-12',
      notePt: 'Substituído por esta Workstation OS interativa em React 19 + TypeScript.',
      noteEn: 'Replaced by this interactive Workstation OS built with React 19 + TypeScript.',
    },
    {
      name: 'rascunho_sem_responsividade.css',
      size: '8 KB',
      date: '2026-11-03',
      notePt: 'Descartado após implementação de suporte completo para desktop, tablet e mobile.',
      noteEn: 'Discarded after implementing full desktop, tablet, and mobile responsiveness.',
    },
    {
      name: 'tickets_incidentes_resolvidos.log',
      size: '42 KB',
      date: '2026-12-01',
      notePt: 'Registro simbólico de incidentes de rede, Active Directory e GPON diagnosticados.',
      noteEn: 'Symbolic log of diagnosed network, Active Directory, and GPON incidents.',
    },
  ];

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
      <div className="xp-section-banner">
        <h2 style={{ margin: '0 0 6px', fontSize: 19, fontWeight: 800 }}>
          {t.recycle.headerTitle}
        </h2>
        <p style={{ margin: 0, fontSize: 13, color: '#d7e9ff' }}>
          {t.recycle.headerSubtitle}
        </p>
      </div>

      <div className="xp-card" style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
        {discardedItems.map((item) => (
          <div
            key={item.name}
            style={{
              padding: '10px 12px',
              borderRadius: 6,
              border: '1px solid #cbd9eb',
              background: selectedFile === item.name ? '#e6f0fd' : '#f8fbff',
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              flexWrap: 'wrap',
              gap: 8,
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <FileText size={16} color="#52606d" />
              <div>
                <div style={{ fontWeight: 700, fontSize: 13 }}>{item.name}</div>
                <div style={{ fontSize: 11.5, color: '#52606d' }}>
                  {item.size} · {item.date}
                </div>
              </div>
            </div>

            <button
              type="button"
              className="btn-xp-chrome"
              style={{ padding: '4px 10px', fontSize: 12 }}
              onClick={() =>
                setSelectedFile(selectedFile === item.name ? null : item.name)
              }
            >
              {isPt ? 'Inspecionar' : 'Inspect'}
            </button>

            {selectedFile === item.name && (
              <div
                style={{
                  width: '100%',
                  marginTop: 6,
                  paddingTop: 6,
                  borderTop: '1px dashed #b6c8e0',
                  fontSize: 12.5,
                  color: '#243b53',
                }}
              >
                {isPt ? item.notePt : item.noteEn}
              </div>
            )}
          </div>
        ))}
      </div>

      <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 12, color: '#486581' }}>
        <Trash2 size={14} />
        <span>{t.recycle.emptyNote}</span>
      </div>
    </div>
  );
};
