import React, { useEffect, useMemo, useState } from 'react';
import { ChevronLeft, ChevronRight, Clock, Calendar as CalendarIcon } from 'lucide-react';
import { useLanguage } from '../../i18n/LanguageContext';

export const CalendarWindow: React.FC = () => {
  const { lang, t } = useLanguage();
  const [now, setNow] = useState(() => new Date());
  const [viewDate, setViewDate] = useState(() => {
    const d = new Date();
    return new Date(d.getFullYear(), d.getMonth(), 1);
  });

  useEffect(() => {
    const timer = window.setInterval(() => setNow(new Date()), 1000);
    return () => window.clearInterval(timer);
  }, []);

  const weekdays = useMemo(() => {
    const baseSunday = new Date(2026, 0, 4); // Sunday
    return Array.from({ length: 7 }, (_, i) => {
      const d = new Date(baseSunday);
      d.setDate(baseSunday.getDate() + i);
      return new Intl.DateTimeFormat(lang, { weekday: 'short' }).format(d);
    });
  }, [lang]);

  const monthLabel = useMemo(() => {
    return new Intl.DateTimeFormat(lang, {
      month: 'long',
      year: 'numeric',
    }).format(viewDate);
  }, [lang, viewDate]);

  const calendarCells = useMemo(() => {
    const year = viewDate.getFullYear();
    const month = viewDate.getMonth();
    const firstDayOfWeek = new Date(year, month, 1).getDay();
    const daysInMonth = new Date(year, month + 1, 0).getDate();

    const cells: (number | null)[] = [];
    for (let i = 0; i < firstDayOfWeek; i++) {
      cells.push(null);
    }
    for (let day = 1; day <= daysInMonth; day++) {
      cells.push(day);
    }
    while (cells.length % 7 !== 0) {
      cells.push(null);
    }
    return cells;
  }, [viewDate]);

  const isToday = (day: number | null) => {
    if (!day) return false;
    return (
      day === now.getDate() &&
      viewDate.getMonth() === now.getMonth() &&
      viewDate.getFullYear() === now.getFullYear()
    );
  };

  const liveClock = new Intl.DateTimeFormat(lang, {
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  }).format(now);

  const fullDateLabel = new Intl.DateTimeFormat(lang, {
    dateStyle: 'full',
  }).format(now);

  const timeZone = Intl.DateTimeFormat().resolvedOptions().timeZone;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
      {/* Live Clock Banner */}
      <div
        className="xp-section-banner"
        style={{
          display: 'flex',
          flexWrap: 'wrap',
          justifyContent: 'space-between',
          alignItems: 'center',
          gap: 12,
        }}
      >
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 12, color: '#b7d7ff' }}>
            <Clock size={14} />
            <span>{t.calendar.localTimeLabel}</span>
          </div>
          <div style={{ fontSize: 28, fontWeight: 800, fontFamily: 'var(--font-mono)' }}>
            {liveClock}
          </div>
          <div style={{ fontSize: 12.5, color: '#dcebff' }}>{fullDateLabel}</div>
        </div>

        <div style={{ textAlign: 'right' }}>
          <div style={{ fontSize: 11.5, color: '#b7d7ff' }}>{t.calendar.timezoneLabel}</div>
          <div style={{ fontSize: 13, fontWeight: 700, fontFamily: 'var(--font-mono)' }}>{timeZone}</div>
          <button
            type="button"
            className="btn-xp-chrome"
            style={{ marginTop: 8, padding: '5px 11px', fontSize: 12 }}
            onClick={() => setViewDate(new Date(now.getFullYear(), now.getMonth(), 1))}
          >
            <CalendarIcon size={13} />
            {t.calendar.todayBtn}
          </button>
        </div>
      </div>

      {/* Month Navigator + Grid */}
      <div className="xp-card">
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            marginBottom: 12,
          }}
        >
          <button
            type="button"
            className="btn-xp-chrome"
            onClick={() =>
              setViewDate((d) => new Date(d.getFullYear(), d.getMonth() - 1, 1))
            }
            aria-label="Previous month"
          >
            <ChevronLeft size={16} />
          </button>

          <strong
            style={{
              fontSize: 16,
              color: '#0a357d',
              textTransform: 'capitalize',
            }}
          >
            {monthLabel}
          </strong>

          <button
            type="button"
            className="btn-xp-chrome"
            onClick={() =>
              setViewDate((d) => new Date(d.getFullYear(), d.getMonth() + 1, 1))
            }
            aria-label="Next month"
          >
            <ChevronRight size={16} />
          </button>
        </div>

        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(7, minmax(0, 1fr))',
            gap: 6,
            textAlign: 'center',
          }}
        >
          {weekdays.map((wd) => (
            <div
              key={wd}
              style={{
                fontSize: 11.5,
                fontWeight: 800,
                color: '#165cd4',
                padding: '6px 0',
                textTransform: 'uppercase',
              }}
            >
              {wd}
            </div>
          ))}

          {calendarCells.map((day, idx) => {
            const today = isToday(day);
            return (
              <div
                key={idx}
                style={{
                  height: 38,
                  borderRadius: 6,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  fontSize: 13,
                  fontWeight: today ? 800 : 600,
                  background: today
                    ? 'linear-gradient(180deg, #2589ff 0%, #0d47ab 100%)'
                    : day
                      ? '#f4f8fe'
                      : 'transparent',
                  color: today ? '#ffffff' : '#1f2933',
                  border: today
                    ? '1px solid #07255a'
                    : day
                      ? '1px solid #d1e0f2'
                      : '1px solid transparent',
                }}
              >
                {day ?? ''}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
