import React, { useMemo, useState } from 'react';
import {
  Code2,
  Database,
  Network,
  Cloud,
  BrainCircuit,
  Wrench,
  Search,
} from 'lucide-react';
import { TECH_CATEGORIES } from '../../data/portfolioData';
import { useLanguage } from '../../i18n/LanguageContext';

function renderCategoryIcon(id: string) {
  const props = { size: 18, color: '#165cd4' };
  switch (id) {
    case 'development':
      return <Code2 {...props} />;
    case 'database-data':
      return <Database {...props} />;
    case 'infra-networks':
      return <Network {...props} />;
    case 'cloud-devops':
      return <Cloud {...props} />;
    case 'artificial-intelligence':
      return <BrainCircuit {...props} />;
    default:
      return <Wrench {...props} />;
  }
}

export const TechnologiesWindow: React.FC = () => {
  const { lang, t } = useLanguage();
  const isPt = lang === 'pt-BR';

  const [query, setQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>('all');

  const filteredCategories = useMemo(() => {
    const q = query.trim().toLowerCase();
    return TECH_CATEGORIES.filter(
      (cat) => selectedCategory === 'all' || cat.id === selectedCategory
    )
      .map((cat) => ({
        ...cat,
        filteredItems: q
          ? cat.items.filter((item) => item.toLowerCase().includes(q))
          : cat.items,
      }))
      .filter((cat) => cat.filteredItems.length > 0);
  }, [query, selectedCategory]);

  const totalCount = useMemo(
    () => filteredCategories.reduce((acc, c) => acc + c.filteredItems.length, 0),
    [filteredCategories]
  );

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
      <div className="xp-section-banner">
        <h2 style={{ margin: '0 0 6px', fontSize: 19, fontWeight: 800 }}>
          {t.technologies.headerTitle}
        </h2>
        <p style={{ margin: 0, fontSize: 13, color: '#d7e9ff', lineHeight: 1.5 }}>
          {t.technologies.headerSubtitle}
        </p>
      </div>

      {/* Filter & Search Bar */}
      <div className="xp-card" style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
        <div style={{ position: 'relative' }}>
          <Search
            size={16}
            color="#52606d"
            style={{ position: 'absolute', left: 11, top: 11 }}
          />
          <input
            type="search"
            className="xp-input"
            style={{ paddingLeft: 34 }}
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={t.technologies.searchPlaceholder}
            aria-label={t.technologies.searchPlaceholder}
          />
        </div>

        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, alignItems: 'center' }}>
          <button
            type="button"
            className="btn-xp-chrome"
            style={{
              padding: '5px 11px',
              fontSize: 12,
              borderColor: selectedCategory === 'all' ? '#165cd4' : '#9eb5d1',
              background: selectedCategory === 'all' ? '#dceafe' : undefined,
            }}
            onClick={() => setSelectedCategory('all')}
          >
            {t.technologies.allCategories}
          </button>

          {TECH_CATEGORIES.map((cat) => (
            <button
              key={cat.id}
              type="button"
              className="btn-xp-chrome"
              style={{
                padding: '5px 11px',
                fontSize: 12,
                borderColor: selectedCategory === cat.id ? '#165cd4' : '#9eb5d1',
                background: selectedCategory === cat.id ? '#dceafe' : undefined,
              }}
              onClick={() => setSelectedCategory(cat.id)}
            >
              {isPt ? cat.titlePt : cat.titleEn}
            </button>
          ))}

          <span style={{ marginLeft: 'auto', fontSize: 12, fontWeight: 700, color: '#334e68' }}>
            {totalCount} {t.technologies.countLabel}
          </span>
        </div>
      </div>

      {/* Categories Grid */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))',
          gap: 14,
        }}
      >
        {filteredCategories.map((cat) => (
          <div key={cat.id} className="xp-card">
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: 8,
                marginBottom: 6,
              }}
            >
              {renderCategoryIcon(cat.id)}
              <h3 style={{ margin: 0, fontSize: 15, fontWeight: 800, color: '#0a357d' }}>
                {isPt ? cat.titlePt : cat.titleEn}
              </h3>
            </div>

            <p style={{ margin: '0 0 12px', fontSize: 12.5, color: '#486581', lineHeight: 1.45 }}>
              {isPt ? cat.descriptionPt : cat.descriptionEn}
            </p>

            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
              {cat.filteredItems.map((item) => (
                <span
                  key={item}
                  style={{
                    padding: '5px 10px',
                    borderRadius: 6,
                    fontSize: 12,
                    fontWeight: 600,
                    background: 'linear-gradient(180deg, #ffffff 0%, #e6effa 100%)',
                    border: '1px solid #abc5e6',
                    color: '#0b2d66',
                    boxShadow: '0 1px 2px rgba(10, 35, 80, 0.06)',
                  }}
                >
                  {item}
                </span>
              ))}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};
