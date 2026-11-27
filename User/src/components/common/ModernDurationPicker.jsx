import React, { useState, useEffect, useRef } from 'react';
import { Clock, ChevronDown, Check, X } from 'lucide-react';

const DURATION_OPTIONS = [
  { id: 'hourly', name: 'Hourly (Standard)', subtitle: 'Pay per hour, flexible return' },
  { id: '1 hour', name: '1 Hour', subtitle: 'Quick errands & short rides' },
  { id: '2 hours', name: '2 Hours', subtitle: 'City commute & meetings' },
  { id: '4 hours', name: '4 Hours', subtitle: 'Half-day city travel' },
  { id: '8 hours', name: '8 Hours', subtitle: 'Full-day work or shopping' },
  { id: '1 day', name: '1 Day (24h)', subtitle: 'Complete 24-hour booking' },
  { id: 'weekend', name: 'Weekend Trip (3 Days)', subtitle: '72-hour outstation getaway' },
];

/**
 * Interactive duration dropdown popover matching ModernCityPicker and ModernDateTimePicker.
 */
export default function ModernDurationPicker({
  value = 'hourly',
  onChange,
  label = 'Duration',
}) {
  const [isOpen, setIsOpen] = useState(false);
  const containerRef = useRef(null);

  const selectedOption =
    DURATION_OPTIONS.find((opt) => opt.id.toLowerCase() === (value || '').toLowerCase()) ||
    DURATION_OPTIONS[0];

  useEffect(() => {
    function handleClickOutside(e) {
      if (containerRef.current && !containerRef.current.contains(e.target)) {
        setIsOpen(false);
      }
    }
    if (isOpen) {
      document.addEventListener('mousedown', handleClickOutside);
    }
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, [isOpen]);

  const handleSelect = (durationId) => {
    onChange?.(durationId);
    setIsOpen(false);
  };

  return (
    <div className="modern-duration-picker-wrap" ref={containerRef} style={{ position: 'relative', width: '100%' }}>
      {/* Trigger Button */}
      <button
        type="button"
        onClick={() => setIsOpen((prev) => !prev)}
        aria-haspopup="listbox"
        aria-expanded={isOpen}
        style={{
          width: '100%',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: '8px',
          background: 'transparent',
          border: 'none',
          padding: 0,
          textAlign: 'left',
          cursor: 'pointer',
          outline: 'none',
        }}
      >
        <div style={{ display: 'flex', flexDirection: 'column', gap: '2px', minWidth: 0 }}>
          {label && (
            <span style={{ fontSize: '11px', fontWeight: 700, color: 'var(--text-dark, #0F172A)', letterSpacing: '0.02em' }}>
              {label}
            </span>
          )}
          <div style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '14px', fontWeight: 700 }}>
            <span style={{ color: selectedOption.id !== 'hourly' ? '#0F172A' : '#64748B', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
              {selectedOption.name}
            </span>
          </div>
        </div>
        <ChevronDown
          size={16}
          color="#64748B"
          style={{
            transform: isOpen ? 'rotate(180deg)' : 'none',
            transition: 'transform 0.2s ease',
            flexShrink: 0,
          }}
        />
      </button>

      {/* Modern Popover Panel */}
      {isOpen && (
        <div
          role="listbox"
          style={{
            position: 'absolute',
            top: 'calc(100% + 10px)',
            left: 0,
            zIndex: 1000,
            width: '300px',
            maxWidth: 'calc(100vw - 48px)',
            background: '#FFFFFF',
            borderRadius: '18px',
            border: '1px solid #E2E8F0',
            boxShadow: '0 20px 40px -10px rgba(0, 0, 0, 0.16), 0 0 0 1px rgba(0,0,0,0.04)',
            padding: '16px',
            display: 'flex',
            flexDirection: 'column',
            gap: '8px',
            animation: 'fadeIn 0.15s ease',
          }}
        >
          {/* Header */}
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', borderBottom: '1px solid #F1F5F9', paddingBottom: '10px', marginBottom: '2px' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <div style={{ width: '28px', height: '28px', borderRadius: '8px', background: 'rgba(255, 122, 0, 0.1)', color: 'var(--orange-primary, #FF7A00)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                <Clock size={15} />
              </div>
              <strong style={{ fontSize: '14px', color: '#0F172A' }}>Select Duration</strong>
            </div>
            <button
              type="button"
              onClick={() => setIsOpen(false)}
              aria-label="Close duration menu"
              style={{ background: 'none', border: 'none', color: '#94A3B8', cursor: 'pointer', padding: '4px' }}
            >
              <X size={16} />
            </button>
          </div>

          {/* Options List */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: '6px', maxHeight: '280px', overflowY: 'auto' }}>
            {DURATION_OPTIONS.map((opt) => {
              const isSel = selectedOption.id === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  role="option"
                  aria-selected={isSel}
                  onClick={() => handleSelect(opt.id)}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    padding: '10px 12px',
                    borderRadius: '12px',
                    background: isSel ? '#FFF7ED' : '#FFFFFF',
                    border: `1px solid ${isSel ? 'var(--orange-primary, #FF7A00)' : '#F1F5F9'}`,
                    cursor: 'pointer',
                    textAlign: 'left',
                    transition: 'all 0.15s ease',
                  }}
                  onMouseEnter={(e) => {
                    if (!isSel) e.currentTarget.style.background = '#F8FAFC';
                  }}
                  onMouseLeave={(e) => {
                    if (!isSel) e.currentTarget.style.background = '#FFFFFF';
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                    <Clock size={16} color={isSel ? 'var(--orange-primary, #FF7A00)' : '#94A3B8'} />
                    <div>
                      <strong style={{ fontSize: '13.5px', color: '#0F172A', display: 'block' }}>{opt.name}</strong>
                      <span style={{ fontSize: '11px', color: '#64748B' }}>{opt.subtitle}</span>
                    </div>
                  </div>
                  {isSel && <Check size={16} color="var(--orange-primary, #FF7A00)" />}
                </button>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}

