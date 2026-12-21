import React, { useEffect, useRef, useState } from 'react';
import { ChevronLeft, ChevronRight, Film } from 'lucide-react';
import { apiClient } from '../../services/apiClient';

export default function VideoGuidesSection() {
  const [guides, setGuides] = useState([]);
  const [loading, setLoading] = useState(true);
  const carouselRef = useRef(null);
  const [canScrollLeft, setCanScrollLeft] = useState(false);
  const [canScrollRight, setCanScrollRight] = useState(false);

  const updateScrollButtons = () => {
    const carousel = carouselRef.current;
    if (!carousel) return;
    setCanScrollLeft(carousel.scrollLeft > 2);
    setCanScrollRight(carousel.scrollLeft + carousel.clientWidth < carousel.scrollWidth - 2);
  };

  useEffect(() => {
    const carousel = carouselRef.current;
    if (!carousel) return;
    updateScrollButtons();
    const observer = new ResizeObserver(updateScrollButtons);
    observer.observe(carousel);
    return () => observer.disconnect();
  }, [guides.length, loading]);

  const slide = (direction) => {
    const carousel = carouselRef.current;
    const firstCard = carousel?.firstElementChild;
    if (!firstCard) return;
    const gap = parseFloat(getComputedStyle(carousel).columnGap) || 0;
    const step = firstCard.getBoundingClientRect().width + gap;
    carousel.scrollBy({
      left: step * direction,
      behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth',
    });
  };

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
        <header className="video-guides-header">
          <div>
            <p>Watch &amp; Explore</p>
            <h2 id="video-guides-title">Quick Video Guides</h2>
          </div>
          {(canScrollLeft || canScrollRight) && (
            <div className="video-guides-navigation">
              <button type="button" aria-label="Previous video guides" disabled={!canScrollLeft} onClick={() => slide(-1)}><ChevronLeft size={18} /></button>
              <button type="button" aria-label="Next video guides" disabled={!canScrollRight} onClick={() => slide(1)}><ChevronRight size={18} /></button>
            </div>
          )}
        </header>
        {loading ? (
          <div className="video-guides-grid" role="status" aria-label="Loading video guides" aria-busy="true">
            {Array.from({ length: 3 }, (_, index) => (
              <article className="video-guide-card" key={index} aria-hidden="true">
                <div className="cd-skeleton" style={{ aspectRatio: '16 / 9' }} />
                <div className="cd-skeleton" style={{ width: '75%', height: 18, marginTop: 12 }} />
                <div className="cd-skeleton" style={{ width: '90%', height: 12, marginTop: 8 }} />
              </article>
            ))}
          </div>
        ) : guides.length ? (
          <div className="video-guides-grid" ref={carouselRef} onScroll={updateScrollButtons} tabIndex={0} aria-label="Video guides carousel">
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
