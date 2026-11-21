import { useEffect, useRef } from 'react';

const DEFAULT_RESUME_DELAY = 1800;

export function useAutoCarousel(scrollRef, { speed = 0.35, mobileOnly = true } = {}) {
  const pausedRef = useRef(false);
  const resumeTimerRef = useRef(null);

  useEffect(() => {
    const element = scrollRef.current;
    if (!element) return undefined;

    const mobileQuery = window.matchMedia('(max-width: 1024px)');
    const reducedMotionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
    let frameId;
    let direction = 1;

    const animate = () => {
      const canAnimate = (!mobileOnly || mobileQuery.matches)
        && !reducedMotionQuery.matches
        && element.scrollWidth > element.clientWidth;

      if (canAnimate && !pausedRef.current) {
        const maxScroll = element.scrollWidth - element.clientWidth;
        element.scrollLeft += speed * direction;

        if (element.scrollLeft >= maxScroll - 1) direction = -1;
        if (element.scrollLeft <= 1) direction = 1;
      }
      frameId = window.requestAnimationFrame(animate);
    };

    frameId = window.requestAnimationFrame(animate);
    return () => {
      window.cancelAnimationFrame(frameId);
      window.clearTimeout(resumeTimerRef.current);
    };
  }, [mobileOnly, scrollRef, speed]);

  const pause = () => {
    pausedRef.current = true;
    window.clearTimeout(resumeTimerRef.current);
  };

  const resume = () => {
    window.clearTimeout(resumeTimerRef.current);
    resumeTimerRef.current = window.setTimeout(() => {
      pausedRef.current = false;
    }, DEFAULT_RESUME_DELAY);
  };

  return {
    onMouseEnter: pause,
    onMouseLeave: resume,
    onTouchStart: pause,
    onTouchEnd: resume,
    onPointerDown: pause,
    onPointerUp: resume,
  };
}
