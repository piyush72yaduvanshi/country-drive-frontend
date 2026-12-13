import React, { useEffect, useId, useRef, useState } from 'react';
import { CalendarDays, ChevronDown, ChevronLeft, ChevronRight, Clock, X } from 'lucide-react';
import { formatLocalTripTime } from '../../utils/tripDates';

const dayKey = (date) => formatLocalTripTime(date).slice(0, 10);
const shortDate = (date) => date.toLocaleDateString('en-IN', { weekday: 'short', day: 'numeric', month: 'short' });
const timeLabel = (time) => new Date(`2000-01-01T${time}`).toLocaleTimeString('en-IN', {
  hour: 'numeric', minute: '2-digit', hour12: true,
});
const monthStart = (date) => new Date(date.getFullYear(), date.getMonth(), 1);
const times = Array.from({ length: 48 }, (_, i) =>
  `${String(Math.floor(i / 2)).padStart(2, '0')}:${i % 2 ? '30' : '00'}`);
const groups = [
  ['Morning', '5 am – 12 pm', 10, 24],
  ['Afternoon', '12 pm – 5 pm', 24, 34],
  ['Evening', '5 pm – 9 pm', 34, 42],
  ['Night', '9 pm – midnight', 42, 48],
  ['Early morning', '12 am – 5 am', 0, 10],
];

export default function TripDateTimePicker({ label, value, minDateTime, onChange }) {
  const [panel, setPanel] = useState(null);
  const [draft, setDraft] = useState(null);
  const [month, setMonth] = useState(() => monthStart(new Date()));
  const root = useRef(null);
  const triggers = useRef({});
  const id = useId();
  const [date = '', time = ''] = ((draft?.original === value ? draft?.value : value) ?? '').split('T');
  const today = new Date();
  const minimum = [dayKey(today), minDateTime?.slice(0, 10)].filter(Boolean).sort().at(-1);
  const monthName = month.toLocaleDateString('en-IN', { month: 'long', year: 'numeric' });
  const daysInMonth = new Date(month.getFullYear(), month.getMonth() + 1, 0).getDate();

  useEffect(() => {
    if (!panel) return;
    const outside = (event) => { if (!root.current?.contains(event.target)) setPanel(null); };
    document.addEventListener('pointerdown', outside);
    return () => document.removeEventListener('pointerdown', outside);
  }, [panel]);

  const close = () => {
    triggers.current[panel]?.focus();
    setPanel(null);
  };
  const toggle = (next) => {
    if (panel === next) return close();
    if (next === 'time' && !date) next = 'date';
    setMonth(monthStart(new Date(`${date >= minimum ? date : minimum}T00:00:00`)));
    setPanel(next);
  };
  const chooseDate = (nextDate) => {
    const combined = `${nextDate}T${time}`;
    if (time && (!minDateTime || combined >= minDateTime)) {
      setDraft(null);
      onChange(combined);
      close();
    } else {
      setDraft({ original: value, value: `${nextDate}T` });
      setPanel('time');
    }
  };
  const chooseTime = (nextTime) => {
    setDraft(null);
    onChange(`${date}T${nextTime}`);
    close();
  };

  return (
    <div className="cd-picker" ref={root} onKeyDown={(event) => {
      if (event.key === 'Escape' && panel) { event.stopPropagation(); close(); }
    }}>
      <div className="cd-picker-triggers">
        {[
          ['date', CalendarDays, date ? new Date(`${date}T00:00:00`).toLocaleDateString('en-IN', {
            weekday: 'short', day: 'numeric', month: 'short', year: 'numeric',
          }) : 'Select date'],
          ['time', Clock, time ? timeLabel(time) : 'Select time'],
        ].map(([key, Icon, title]) => (
          <button key={key} type="button" ref={(element) => { triggers.current[key] = element; }}
            aria-label={`${label} ${key}: ${title}`} aria-expanded={panel === key}
            aria-controls={panel ? id : undefined} onClick={() => toggle(key)}>
            <Icon size={17} aria-hidden="true" /><span>{title}</span><ChevronDown size={13} aria-hidden="true" />
          </button>
        ))}
      </div>
      {panel && (
        <section id={id} className="cd-picker-panel" aria-label={`Choose ${label.toLowerCase()} ${panel}`}>
          <header>
            <strong>Choose {label.toLowerCase()} {panel}</strong>
            <button type="button" aria-label="Close picker" onClick={close}><X size={19} /></button>
          </header>
          {panel === 'date' ? (
            <div className="cd-picker-calendar">
              <div className="cd-picker-presets">
                {['Today', 'Tomorrow', 'Day after'].map((preset, index) => {
                  const day = new Date(today.getFullYear(), today.getMonth(), today.getDate() + index);
                  const key = dayKey(day);
                  return <button key={preset} type="button" disabled={key < minimum} aria-pressed={key === date} onClick={() => chooseDate(key)}>
                    <strong>{preset}</strong><small>{shortDate(day)}</small>
                  </button>;
                })}
              </div>
              <div className="cd-picker-month">
                <button type="button" aria-label="Previous month" disabled={dayKey(month) <= minimum.slice(0, 7) + '-01'}
                  onClick={() => setMonth(new Date(month.getFullYear(), month.getMonth() - 1, 1))}><ChevronLeft size={19} /></button>
                <strong aria-live="polite">{monthName}</strong>
                <button type="button" aria-label="Next month"
                  onClick={() => setMonth(new Date(month.getFullYear(), month.getMonth() + 1, 1))}><ChevronRight size={19} /></button>
              </div>
              <div className="cd-picker-days">
                {['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'].map((day) => <span key={day}>{day}</span>)}
                {Array.from({ length: month.getDay() }, (_, i) => <span key={`blank-${i}`} />)}
                {Array.from({ length: daysInMonth }, (_, i) => {
                  const day = new Date(month.getFullYear(), month.getMonth(), i + 1);
                  const key = dayKey(day);
                  return <button key={key} type="button" disabled={key < minimum} aria-pressed={key === date}
                    aria-label={shortDate(day)} onClick={() => chooseDate(key)}>{i + 1}</button>;
                })}
              </div>
            </div>
          ) : (
            <div className="cd-picker-times">
              {groups.map(([name, range, first, last]) => (
                <div key={name}>
                  <h4><Clock size={16} /> {name} <small>{range}</small></h4>
                  <div className="cd-picker-time-grid">
                    {times.slice(first, last).map((slot) => (
                      <button key={slot} type="button" aria-pressed={slot === time}
                        disabled={Boolean(minDateTime && `${date}T${slot}` < minDateTime)}
                        onClick={() => chooseTime(slot)}>{timeLabel(slot)}</button>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      )}
    </div>
  );
}
