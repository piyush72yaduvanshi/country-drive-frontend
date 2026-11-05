import { useEffect } from 'react';
import { Link, useParams } from 'react-router-dom';
import { LEGAL_UPDATED, legalPolicies, userLegalLinks } from '../data/legalPolicies';

export default function LegalPage() {
  const { slug = 'terms' } = useParams();
  const policy = legalPolicies[slug];

  useEffect(() => {
    document.title = policy ? `${policy.title} | CountryDrive` : 'Legal information | CountryDrive';
    const description = policy?.intro || 'CountryDrive legal and policy information.';
    let meta = document.querySelector('meta[name="description"]');
    if (!meta) {
      meta = document.createElement('meta');
      meta.name = 'description';
      document.head.appendChild(meta);
    }
    meta.content = description;
  }, [policy]);

  if (!policy) {
    return (
      <main className="legal-page">
        <div className="legal-container">
          <h1>Policy not found</h1>
          <p>This policy link is not available.</p>
          <Link to="/legal/terms">View Terms and Conditions</Link>
        </div>
      </main>
    );
  }

  return (
    <main className="legal-page">
      <div className="legal-container">
        <nav className="legal-breadcrumb" aria-label="Breadcrumb"><Link to="/">Home</Link><span aria-hidden="true">/</span><span>Legal &amp; Trust</span></nav>
        <header className="legal-header">
          <p className="legal-kicker">COUNTRYDRIVE · LEGAL &amp; TRUST</p>
          <h1>{policy.title}</h1>
          <p>{policy.intro}</p>
          <div className="legal-dates"><span>Effective date: {LEGAL_UPDATED}</span><span>Last updated: {LEGAL_UPDATED}</span></div>
        </header>
        <div className="legal-layout">
          <aside className="legal-nav">
            <h2>Legal and help</h2>
            <nav aria-label="Legal pages">
              {userLegalLinks.map((item) => (
                <Link key={item.slug} to={`/legal/${item.slug}`} aria-current={slug === item.slug ? 'page' : undefined}>
                  {item.label}
                </Link>
              ))}
              <Link to="/faqs">FAQs</Link>
              <Link to="/how-it-works">How it works</Link>
            </nav>
            <button type="button" className="legal-cookie-link" onClick={() => window.dispatchEvent(new Event('countrydrive:open-cookie-settings'))}>Cookie settings</button>
          </aside>
          <article className="legal-content">
            <nav className="legal-toc" aria-label="On this page">
              <h2>On this page</h2>
              <ol>{policy.sections.map(([heading], index) => <li key={heading}><a href={`#section-${index + 1}`}>{heading}</a></li>)}</ol>
            </nav>
            {policy.sections.map(([heading, content], index) => (
              <section key={heading} id={`section-${index + 1}`} className="legal-section">
                <h2>{heading}</h2>
                <p>{content}</p>
              </section>
            ))}
          </article>
        </div>
      </div>
    </main>
  );
}
