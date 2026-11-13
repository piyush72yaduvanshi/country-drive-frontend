import { useEffect, useRef, useState } from 'react';
import { Cookie } from 'lucide-react';

const STORAGE_KEY = 'countrydrive-cookie-consent-v1';
const OPEN_EVENT = 'countrydrive:open-cookie-settings';

function readConsent() {
  try {
    const stored = window.localStorage.getItem(STORAGE_KEY);
    if (!stored) return null;
    const value = JSON.parse(stored);
    return value?.necessary === true && typeof value.preferences === 'boolean' ? value : null;
  } catch (error) {
    console.error('Could not read cookie preferences:', error);
    return null;
  }
}

export default function CookieConsent() {
  const [consent, setConsent] = useState(readConsent);
  const [open, setOpen] = useState(false);
  const [preferences, setPreferences] = useState(false);
  const [saveError, setSaveError] = useState('');
  const dialogRef = useRef(null);
  const previousFocusRef = useRef(null);

  useEffect(() => {
    const openSettings = () => {
      previousFocusRef.current = document.activeElement;
      setPreferences(consent?.preferences === true);
      setSaveError('');
      setOpen(true);
    };
    window.addEventListener(OPEN_EVENT, openSettings);
    return () => window.removeEventListener(OPEN_EVENT, openSettings);
  }, [consent]);

  useEffect(() => {
    if (!open) return undefined;
    const focusTarget = dialogRef.current?.querySelector('button, input');
    focusTarget?.focus();
    const onKeyDown = (event) => {
      if (event.key === 'Escape') closeDialog();
      if (event.key === 'Tab' && dialogRef.current) {
        const focusable = [...dialogRef.current.querySelectorAll('button:not(:disabled), input:not(:disabled)')];
        if (!focusable.length) return;
        const first = focusable[0];
        const last = focusable[focusable.length - 1];
        if (event.shiftKey && document.activeElement === first) {
          event.preventDefault();
          last.focus();
        } else if (!event.shiftKey && document.activeElement === last) {
          event.preventDefault();
          first.focus();
        }
      }
    };
    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, [open]);

  function closeDialog() {
    setOpen(false);
    requestAnimationFrame(() => previousFocusRef.current?.focus?.());
  }

  function saveConsent(allowPreferences) {
    const next = {
      necessary: true,
      preferences: allowPreferences,
      updatedAt: new Date().toISOString(),
    };
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
      setConsent(next);
      setSaveError('');
      closeDialog();
    } catch (error) {
      console.error('Could not save cookie preferences:', error);
      setSaveError('Your choice could not be saved in this browser. Check browser storage settings and try again.');
    }
  }

  return (
    <>
      {!consent && !open && (
        <aside className="cookie-banner" aria-label="Cookie choices">
          <div className="cookie-banner-copy">
            <div className="cookie-banner-title-row">
              <Cookie size={17} className="cookie-title-icon" />
              <strong>Cookie Settings</strong>
            </div>
            <p>Necessary storage supports core site functions. Optional preferences are not enabled unless you choose them. No analytics or marketing trackers are currently registered in this portal.</p>
            <a href="/legal/cookies">Read the Cookie Policy</a>
          </div>
          <div className="cookie-banner-actions">
            <button type="button" className="cookie-button cookie-button-secondary" onClick={() => saveConsent(false)}>Reject Optional</button>
            <button type="button" className="cookie-button cookie-button-secondary" onClick={(event) => { previousFocusRef.current = event.currentTarget; setPreferences(false); setSaveError(''); setOpen(true); }}>Customize</button>
            <button type="button" className="cookie-button cookie-button-primary" onClick={() => saveConsent(true)}>Accept All</button>
          </div>
        </aside>
      )}
      {open && (
        <div className="cookie-dialog-backdrop" onMouseDown={(event) => { if (event.target === event.currentTarget) closeDialog(); }}>
          <section className="cookie-dialog" role="dialog" aria-modal="true" aria-labelledby="cookie-dialog-title" ref={dialogRef}>
            <div className="cookie-dialog-heading">
              <div>
                <p className="cookie-eyebrow">YOUR PRIVACY</p>
                <h2 id="cookie-dialog-title">Cookie preferences</h2>
              </div>
              <button type="button" className="cookie-close" onClick={closeDialog} aria-label="Close cookie preferences">×</button>
            </div>
            <p className="cookie-dialog-intro">Choose whether optional preference storage may be used. This consent interface does not load optional tracking scripts. Analytics and Marketing are omitted because no such integrations are currently registered.</p>
            <div className="cookie-category">
              <div><h3>Strictly Necessary</h3><p>Core security, session, and remembering this consent choice.</p></div>
              <label className="cookie-switch"><span className="sr-only">Strictly Necessary, always enabled</span><input type="checkbox" checked disabled /><span aria-hidden="true" /></label>
            </div>
            <div className="cookie-category">
              <div><h3>Preferences</h3><p>Optional storage for user interface preferences; no additional preference cookie is currently activated.</p></div>
              <label className="cookie-switch"><span className="sr-only">Allow optional preference storage</span><input type="checkbox" checked={preferences} onChange={(event) => setPreferences(event.target.checked)} /><span aria-hidden="true" /></label>
            </div>
            {saveError && <p className="cookie-error" role="alert">{saveError}</p>}
            <div className="cookie-dialog-actions">
              <button type="button" className="cookie-button cookie-button-secondary" onClick={() => saveConsent(false)}>Reject Optional</button>
              <button type="button" className="cookie-button cookie-button-primary" onClick={() => saveConsent(preferences)}>Save preferences</button>
            </div>
          </section>
        </div>
      )}
    </>
  );
}
