import { useEffect } from 'react';
import CookieConsent from './CookieConsent';
import { LEGAL_UPDATED, legalPolicies, vendorLegalLinks } from '../legalPolicies';

const currentYear = new Date().getFullYear();

export default function VendorLegalPage({ slug }) {
  const policy = legalPolicies[slug];

  useEffect(() => {
    document.title = policy ? `${policy.title} | CountryDrive Vendor` : 'Legal information | CountryDrive Vendor';
    const description = policy?.intro || 'CountryDrive Vendor legal and policy information.';
    let meta = document.querySelector('meta[name="description"]');
    if (!meta) {
      meta = document.createElement('meta');
      meta.name = 'description';
      document.head.appendChild(meta);
    }
    meta.content = description;
  }, [policy]);

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-4 py-4 sm:px-6">
          <a href="/legal/vendor-terms" className="inline-flex items-center gap-1.5 text-sm font-extrabold tracking-tight text-slate-900 focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#FF7900]"><img src="/uploads/logo/Glossy Orange, White, and Teal Swoosh.png" alt="" className="h-8 w-12 object-contain" />CountryDrive <span className="text-[#FF7A00]">Vendor</span></a>
          <a href="/" className="rounded-lg border border-slate-300 px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#FF7900]">Vendor portal</a>
        </div>
      </header>
      <div className="px-4 sm:px-6"><CookieConsent /></div>
      <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6 sm:py-12">
        <nav className="mb-5 text-xs text-slate-500" aria-label="Breadcrumb"><a href="/" className="underline underline-offset-2">Vendor portal</a><span className="px-2" aria-hidden="true">/</span><span>Legal &amp; Support</span></nav>
        {policy ? (
          <>
            <header className="max-w-3xl">
              <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-[#FF7A00]">CountryDrive Vendor · Legal &amp; Trust</p>
              <h1 className="mt-2 text-3xl font-extrabold tracking-tight sm:text-4xl">{policy.title}</h1>
              <p className="mt-4 text-sm leading-7 text-slate-600 sm:text-base">{policy.intro}</p>
              <div className="mt-4 flex flex-wrap gap-x-6 gap-y-1 text-xs font-medium text-slate-500"><span>Effective date: {LEGAL_UPDATED}</span><span>Last updated: {LEGAL_UPDATED}</span></div>
            </header>
            <div className="mt-8 grid gap-6 lg:grid-cols-[260px_minmax(0,1fr)]">
              <aside className="h-fit rounded-2xl border border-slate-200 bg-white p-4 lg:sticky lg:top-5">
                <h2 className="text-sm font-bold">Legal and support</h2>
                <nav aria-label="Vendor legal pages" className="mt-3 grid gap-1">
                  {vendorLegalLinks.map((item) => (
                    <a key={item.slug} href={`/legal/${item.slug}`} aria-current={slug === item.slug ? 'page' : undefined} className={`rounded-lg px-2.5 py-2 text-xs leading-5 focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#FF7900] ${slug === item.slug ? 'bg-orange-50 font-semibold text-[#C2410C]' : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'}`}>{item.label}</a>
                  ))}
                  <button type="button" className="mt-2 rounded-lg px-2.5 py-2 text-left text-xs font-semibold text-[#E56A00] hover:bg-orange-50 focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#FF7900]" onClick={() => window.dispatchEvent(new Event('countrydrive:open-cookie-settings'))}>Cookie settings</button>
                </nav>
              </aside>
              <article className="min-w-0 rounded-2xl border border-slate-200 bg-white p-5 sm:p-8">
                <nav className="mb-8 rounded-xl bg-slate-50 p-4" aria-label="On this page">
                  <h2 className="text-sm font-bold">On this page</h2>
                  <ol className="mt-2 grid gap-1 sm:grid-cols-2">{policy.sections.map(([heading], index) => <li key={heading}><a className="text-xs leading-5 text-[#E56A00] underline decoration-[#FF7A00]-200 underline-offset-2 hover:decoration-[#FF7A00]-700" href={`#section-${index + 1}`}>{heading}</a></li>)}</ol>
                </nav>
                {policy.sections.map(([heading, content], index) => (
                  <section key={heading} id={`section-${index + 1}`} className="border-b border-slate-100 py-5 first:pt-0 last:border-0">
                    <h2 className="text-lg font-bold tracking-tight text-slate-900">{heading}</h2>
                    <p className="mt-2 whitespace-pre-line text-sm leading-7 text-slate-600">{content}</p>
                  </section>
                ))}
              </article>
            </div>
          </>
        ) : (
          <section className="rounded-2xl border border-slate-200 bg-white p-6"><h1 className="text-2xl font-bold">Policy not found</h1><p className="mt-2 text-sm text-slate-600">This policy link is not available.</p><a className="mt-4 inline-block text-sm font-semibold text-[#E56A00] underline" href="/legal/vendor-terms">View Vendor Terms</a></section>
        )}
      </main>
      <footer className="border-t border-slate-200 bg-white">
        <div className="mx-auto flex max-w-7xl flex-col gap-4 px-4 py-5 text-xs text-slate-500 sm:px-6">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <p>© {currentYear} CountryDrive</p>
            <nav className="flex flex-wrap gap-x-4 gap-y-2" aria-label="Vendor legal links">
              <a className="hover:text-[#E56A00]" href="/legal/vendor-terms">Vendor Terms</a>
              <a className="hover:text-[#E56A00]" href="/legal/privacy">Privacy</a>
              <a className="hover:text-[#E56A00]" href="/legal/cookies">Cookie Policy</a>
              <a className="hover:text-[#E56A00]" href="/legal/commission-payouts">Payouts</a>
              <a className="hover:text-[#E56A00]" href="/legal/vendor-cancellations">Cancellations &amp; Claims</a>
              <a className="hover:text-[#E56A00]" href="/legal/contact">Support</a>
            </nav>
          </div>
          <div>
            <button
              type="button"
              className="inline-flex min-h-10 items-center rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-slate-700 shadow-sm hover:border-orange-300 hover:bg-orange-50 hover:text-[#C2410C] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FF7900]"
              onClick={() => window.dispatchEvent(new Event('countrydrive:open-cookie-settings'))}
            >
              Cookie settings
            </button>
          </div>
        </div>
      </footer>
    </div>
  );
}
