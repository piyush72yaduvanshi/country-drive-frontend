import React, { useEffect, useState } from 'react';
import { Film } from 'lucide-react';
import { apiClient } from '../../services/apiClient';

export default function VideoGuidesSection() {
  const [guides, setGuides] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    apiClient.get('/video-guides')
      .then((response) => {
        const items = response.data?.guides ?? response.data;
        if (active) setGuides(Array.isArray(items) ? items.filter((guide) => guide.videoUrl) : []);
      })
      .catch(() => {
        if (active) setGuides([]);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => { active = false; };
  }, []);

  return (
    <section className="home-video-guides" aria-labelledby="video-guides-title">
      <div className="section-inner">
        <header>
          <p>Watch &amp; Explore</p>
          <h2 id="video-guides-title">Quick Video Guides</h2>
        </header>
        {loading ? (
          <p className="video-guides-empty" role="status">Loading video guides…</p>
        ) : guides.length ? (
          <div className="video-guides-grid">
            {guides.map((guide) => (
              <article key={guide.id} className="video-guide-card">
                <video controls playsInline preload="none" poster={guide.thumbnailUrl || undefined} src={guide.videoUrl} aria-label={guide.title}>
                  {guide.captionUrl && <track kind="captions" srcLang="en" label="English" src={guide.captionUrl} />}
                </video>
                <h3>{guide.title}</h3>
                {guide.description && <p>{guide.description}</p>}
              </article>
            ))}
          </div>
        ) : (
          <div className="video-guides-empty">
            <Film size={24} aria-hidden="true" />
            <p>Video guides coming soon.</p>
          </div>
        )}
      </div>
    </section>
  );
}
