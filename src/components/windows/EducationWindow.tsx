import React, { useMemo, useState } from 'react';
import { GraduationCap, BookOpen, Award, ChevronDown, ChevronRight, Search } from 'lucide-react';
import { EDUCATION_ITEMS, IFRS_COURSES } from '../../data/portfolioData';
import { useLanguage } from '../../i18n/LanguageContext';
import { WindowId } from '../../types/os';

interface EducationWindowProps {
  onOpenWindow: (id: WindowId) => void;
}

export const EducationWindow: React.FC<EducationWindowProps> = ({ onOpenWindow }) => {
  const { lang, t } = useLanguage();
  const isPt = lang === 'pt-BR';

  const [academicExpanded, setAcademicExpanded] = useState(true);
  const [coursesExpanded, setCoursesExpanded] = useState(true);
  const [courseSearch, setCourseSearch] = useState('');

  const filteredCourses = useMemo(() => {
    const q = courseSearch.trim().toLowerCase();
    if (!q) return IFRS_COURSES;
    return IFRS_COURSES.filter(
      (c) =>
        c.titlePt.toLowerCase().includes(q) || c.titleEn.toLowerCase().includes(q)
    );
  }, [courseSearch]);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
      <div className="xp-section-banner">
        <div
          style={{
            display: 'flex',
            flexWrap: 'wrap',
            justifyContent: 'space-between',
            alignItems: 'center',
            gap: 10,
          }}
        >
          <div>
            <h2 style={{ margin: '0 0 6px', fontSize: 19, fontWeight: 800 }}>
              {t.education.headerTitle}
            </h2>
            <p style={{ margin: 0, fontSize: 13, color: '#d7e9ff' }}>
              {t.education.headerSubtitle}
            </p>
          </div>

          <button
            type="button"
            className="btn-xp-chrome"
            onClick={() => onOpenWindow('certifications')}
          >
            <Award size={15} />
            {t.education.certsShortcut}
          </button>
        </div>
      </div>

      {/* Expandable Academic Section */}
      <div className="xp-card" style={{ padding: 0, overflow: 'hidden' }}>
        <button
          type="button"
          onClick={() => setAcademicExpanded((v) => !v)}
          aria-expanded={academicExpanded}
          style={{
            width: '100%',
            padding: '13px 16px',
            border: 'none',
            background: 'linear-gradient(180deg, #eef5fd 0%, #dfeaf8 100%)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            cursor: 'pointer',
            fontWeight: 800,
            fontSize: 14.5,
            color: '#0a357d',
          }}
        >
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: 8 }}>
            <GraduationCap size={18} />
            {t.education.academicSection}
          </span>
          {academicExpanded ? <ChevronDown size={18} /> : <ChevronRight size={18} />}
        </button>

        {academicExpanded && (
          <div style={{ padding: 16, display: 'flex', flexDirection: 'column', gap: 12 }}>
            {EDUCATION_ITEMS.map((edu) => (
              <div
                key={edu.id}
                style={{
                  padding: '12px 14px',
                  borderRadius: 7,
                  border: '1px solid #c6d7ec',
                  background: '#ffffff',
                }}
              >
                <div style={{ fontWeight: 800, fontSize: 14.5, color: '#0b2554' }}>
                  {isPt ? edu.degreePt : edu.degreeEn}
                </div>
                <div style={{ fontSize: 13, fontWeight: 700, color: '#165cd4', marginTop: 2 }}>
                  {edu.institution}
                </div>
                <div style={{ fontSize: 12, color: '#486581', marginTop: 3 }}>
                  {isPt ? edu.periodPt : edu.periodEn}
                </div>
                {(edu.focusPt || edu.focusEn) && (
                  <p style={{ margin: '8px 0 0', fontSize: 12.5, lineHeight: 1.5, color: '#243b53' }}>
                    {isPt ? edu.focusPt : edu.focusEn}
                  </p>
                )}
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Expandable IFRS Courses Section */}
      <div className="xp-card" style={{ padding: 0, overflow: 'hidden' }}>
        <button
          type="button"
          onClick={() => setCoursesExpanded((v) => !v)}
          aria-expanded={coursesExpanded}
          style={{
            width: '100%',
            padding: '13px 16px',
            border: 'none',
            background: 'linear-gradient(180deg, #eef5fd 0%, #dfeaf8 100%)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            cursor: 'pointer',
            fontWeight: 800,
            fontSize: 14.5,
            color: '#0a357d',
          }}
        >
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: 8 }}>
            <BookOpen size={18} />
            {t.education.coursesSection}
          </span>
          {coursesExpanded ? <ChevronDown size={18} /> : <ChevronRight size={18} />}
        </button>

        {coursesExpanded && (
          <div style={{ padding: 16, display: 'flex', flexDirection: 'column', gap: 12 }}>
            <div style={{ position: 'relative' }}>
              <Search
                size={15}
                color="#52606d"
                style={{ position: 'absolute', left: 10, top: 11 }}
              />
              <input
                type="search"
                className="xp-input"
                style={{ paddingLeft: 32 }}
                value={courseSearch}
                onChange={(e) => setCourseSearch(e.target.value)}
                placeholder={t.education.searchCourse}
              />
            </div>

            <div
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))',
                gap: 8,
              }}
            >
              {filteredCourses.map((course) => (
                <div
                  key={course.number}
                  style={{
                    padding: '9px 11px',
                    borderRadius: 6,
                    border: '1px solid #cbd9eb',
                    background: '#f8fbff',
                    fontSize: 12.5,
                    display: 'flex',
                    alignItems: 'flex-start',
                    gap: 8,
                  }}
                >
                  <span
                    style={{
                      fontWeight: 800,
                      color: '#165cd4',
                      fontFamily: 'var(--font-mono)',
                      fontSize: 11.5,
                    }}
                  >
                    #{String(course.number).padStart(2, '0')}
                  </span>
                  <span style={{ color: '#1f2933', lineHeight: 1.4 }}>
                    {isPt ? course.titlePt : course.titleEn}
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
