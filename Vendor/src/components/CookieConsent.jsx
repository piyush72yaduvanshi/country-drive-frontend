import { useEffect, useRef, useState } from 'react';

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
    dialogRef.current?.querySelector('button, input')?.focus();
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
    const next = { necessary: true, preferences: allowPreferences, updatedAt: new Date().toISOString() };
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
        <aside className="fixed bottom-4 left-4 right-4 z-[9999] mx-auto flex w-full max-w-5xl flex-col gap-4 rounded-2xl border border-slate-200 bg-white p-4 shadow-2xl sm:flex-row sm:items-center sm:justify-between sm:p-5" aria-label="Cookie choices">
          <div className="min-w-0">
            <h2 className="text-sm font-bold text-slate-900">Cookie settings</h2>
            <p className="mt-1 text-xs leading-5 text-slate-600">Necessary storage supports core site functions. Optional preferences are not enabled unless you choose them. No analytics or marketing trackers are currently registered in this portal.</p>
            <a className="mt-1 inline-block text-xs font-semibold text-[#E56A00] underline underline-offset-2" href="/legal/cookies">Read the Cookie Policy</a>
          </div>
          <div className="flex flex-wrap gap-2 sm:shrink-0">
            <button type="button" className="rounded-lg border border-slate-300 px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 focus-visible:outline focus-visible:outline-2 focus-visible:outline-orange-600" onClick={() => saveConsent(false)}>Reject Optional</button>
            <button type="button" className="rounded-lg border border-slate-300 px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 focus-visible:outline focus-visible:outline-2 focus-visible:outline-orange-600" onClick={(event) => { previousFocusRef.current = event.currentTarget; setPreferences(false); setSaveError(''); setOpen(true); }}>Customize</button>
            <button type="button" className="rounded-lg cd-vendor-brand-gradient px-3 py-2 text-xs font-semibold text-white hover:opacity-95 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-orange-600" onClick={() => saveConsent(true)}>Accept All</button>
          </div>
        </aside>
      )}
      {open && (
        <div className="fixed inset-0 z-[10000] flex items-center justify-center bg-slate-950/60 p-3" onMouseDown={(event) => { if (event.target === event.currentTarget) closeDialog(); }}>
          <section className="max-h-[90vh] w-full max-w-xl overflow-y-auto rounded-2xl bg-white p-5 shadow-2xl sm:p-7" role="dialog" aria-modal="true" aria-labelledby="vendor-cookie-dialog-title" ref={dialogRef}>
            <div className="flex items-start justify-between gap-4">
              <div><p className="text-[11px] font-bold uppercase tracking-[0.16em] text-[#FF7A00]">Your privacy</p><h2 id="vendor-cookie-dialog-title" className="mt-1 text-xl font-bold text-slate-900">Cookie preferences</h2></div>
              <button type="button" className="rounded-lg p-2 text-xl leading-none text-slate-500 hover:bg-slate-100 focus-visible:outline focus-visible:outline-2 focus-visible:outline-orange-600" onClick={closeDialog} aria-label="Close cookie preferences">×</button>
            </div>
            <p className="mt-3 text-sm leading-6 text-slate-600">Choose whether optional preference storage may be used. This consent interface does not load optional tracking scripts. Analytics and Marketing are omitted because no such integrations are currently registered.</p>
            <CookieCategory title="Strictly Necessary" description="Core security, session, and remembering this consent choice." checked disabled onChange={() => {}} />
            <CookieCategory title="Preferences" description="Optional storage for user interface preferences; no additional preference cookie is currently activated." checked={preferences} onChange={setPreferences} />
            {saveError && <p className="mt-3 rounded-lg bg-rose-50 p-3 text-sm text-rose-700" role="alert">{saveError}</p>}
            <div className="mt-5 flex flex-wrap justify-end gap-2">
              <button type="button" className="rounded-lg border border-slate-300 px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50" onClick={() => saveConsent(false)}>Reject Optional</button>
              <button type="button" className="rounded-lg cd-vendor-brand-gradient px-4 py-2.5 text-sm font-semibold text-white hover:opacity-95" onClick={() => saveConsent(preferences)}>Save preferences</button>
            </div>
          </section>
        </div>
      )}
    </>
  );
}

function CookieCategory({ title, description, checked, disabled = false, onChange }) {
  return (
    <div className="mt-4 flex items-center justify-between gap-4 rounded-xl border border-slate-200 p-4">
      <div><h3 className="text-sm font-semibold text-slate-900">{title}</h3><p className="mt-1 text-xs leading-5 text-slate-600">{description}</p></div>
      <label className="relative inline-flex shrink-0 cursor-pointer items-center">
        <span className="sr-only">{disabled ? `${title}, always enabled` : `Allow ${title.toLowerCase()} storage`}</span>
        <input type="checkbox" className="peer sr-only" checked={checked} disabled={disabled} onChange={(event) => onChange(event.target.checked)} />
        <span className="h-6 w-11 rounded-full bg-slate-300 transition peer-checked:cd-vendor-brand-gradient peer-focus-visible:outline peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-orange-600 peer-disabled:cursor-not-allowed peer-disabled:opacity-70 after:absolute after:left-0.5 after:top-0.5 after:h-5 after:w-5 after:rounded-full after:bg-white after:shadow after:transition after:content-[''] peer-checked:after:translate-x-5" aria-hidden="true" />
      </label>
    </div>
  );
}
