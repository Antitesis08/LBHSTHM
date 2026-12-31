'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { DEFAULT_LANDING_CONTENT, mergeLandingContent } from '../../../lib/landingContent';
import LandingNav from './LandingNav';
import LandingHero from './LandingHero';
import LandingSections from './LandingSections';
import LandingFooter from './LandingFooter';
import LandingAuthModal from './LandingAuthModal';
import LandingCursor from './LandingCursor';

export default function LandingExperience({
  initialContent = DEFAULT_LANDING_CONTENT,
  initialOfficers = [],
}) {
  const rootRef = useRef(null);
  const lenisRef = useRef(null);
  const progressBarRef = useRef(null);
  const sealRef = useRef(null);

  const [landing, setLanding] = useState(() => mergeLandingContent(initialContent));
  const [publicOfficers, setPublicOfficers] = useState(
    Array.isArray(initialOfficers) ? initialOfficers : []
  );
  const [isScrolled, setIsScrolled] = useState(false);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [authOpen, setAuthOpen] = useState(false);
  const [authMode, setAuthMode] = useState('register');
  const [selectedService, setSelectedService] = useState('');
  const [activeServiceIdx, setActiveServiceIdx] = useState(0);
  const [activeMissionIdx, setActiveMissionIdx] = useState(0);

  const missionList = Array.isArray(landing.missionItems)
    ? landing.missionItems.filter((item) => item && item.trim())
    : [];
  const activityList = Array.isArray(landing.activities) ? landing.activities : [];
  const officerList =
    publicOfficers.length > 0
      ? publicOfficers
      : Array.isArray(landing.officers)
      ? landing.officers
      : [];

  // Silent client refresh so live CMS edits stay synced on back-navigation
  useEffect(() => {
    let active = true;
    fetch('/api/settings/landing', { cache: 'no-store' })
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (!active || !data) return;
        if (data.content) setLanding(mergeLandingContent(data.content));
        if (Array.isArray(data.publicOfficers)) setPublicOfficers(data.publicOfficers);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  // Delegated pointer-tracked 1px brass hairline sheen on dark architectural slabs (wide desktop only)
  useEffect(() => {
    if (typeof window === 'undefined' || !rootRef.current) return undefined;
    const fineDesktop = window.matchMedia('(min-width: 1024px) and (hover: hover) and (pointer: fine)');
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
    if (!fineDesktop.matches || reducedMotion.matches) return undefined;

    const rootEl = rootRef.current;
    let activeCard = null;

    const handlePointerMove = (event) => {
      const targetCard =
        event.target instanceof Element ? event.target.closest('[data-sheen-card]') : null;
      if (activeCard && activeCard !== targetCard) {
        activeCard.style.setProperty('--mx', '-999px');
        activeCard.style.setProperty('--my', '-999px');
      }
      activeCard = targetCard;
      if (!targetCard) return;
      const rect = targetCard.getBoundingClientRect();
      targetCard.style.setProperty('--mx', `${(event.clientX - rect.left).toFixed(1)}px`);
      targetCard.style.setProperty('--my', `${(event.clientY - rect.top).toFixed(1)}px`);
    };

    const handlePointerLeave = () => {
      if (activeCard) {
        activeCard.style.setProperty('--mx', '-999px');
        activeCard.style.setProperty('--my', '-999px');
        activeCard = null;
      }
    };

    rootEl.addEventListener('pointermove', handlePointerMove, { passive: true });
    rootEl.addEventListener('pointerleave', handlePointerLeave);
    return () => {
      rootEl.removeEventListener('pointermove', handlePointerMove);
      rootEl.removeEventListener('pointerleave', handlePointerLeave);
    };
  }, []);

  // Scroll chrome updates (navbar polarity + scroll progress bar + seal rotation)
  useEffect(() => {
    function syncScrollChrome() {
      const y = window.scrollY || 0;
      setIsScrolled(y > 96);

      const docHeight = Math.max(
        document.documentElement.scrollHeight - window.innerHeight,
        1
      );
      const progress = Math.max(0, Math.min(1, y / docHeight));

      if (progressBarRef.current) {
        progressBarRef.current.style.transform = `scaleX(${progress.toFixed(4)})`;
      }
      if (sealRef.current && !window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
        sealRef.current.style.transform = `rotate(${(progress * 260).toFixed(1)}deg)`;
      }
    }

    syncScrollChrome();
    window.addEventListener('scroll', syncScrollChrome, { passive: true });
    window.addEventListener('resize', syncScrollChrome, { passive: true });
    return () => {
      window.removeEventListener('scroll', syncScrollChrome);
      window.removeEventListener('resize', syncScrollChrome);
    };
  }, []);

  // Lazy-loaded Lenis smooth scroll + GSAP ScrollTrigger choreography (strictly scoped to /)
  useEffect(() => {
    if (typeof window === 'undefined' || !rootRef.current) return undefined;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      return undefined;
    }

    let cancelled = false;
    let lenis = null;
    let gsapCtx = null;
    let gsapLib = null;
    let tickerFn = null;

    async function mountMotionEngine() {
      try {
        const [{ default: Lenis }, gsapModule, scrollTriggerModule] = await Promise.all([
          import('lenis'),
          import('gsap'),
          import('gsap/ScrollTrigger'),
        ]);

        if (cancelled || !rootRef.current) return;

        const gsap = gsapModule.default || gsapModule.gsap || gsapModule;
        const ScrollTrigger = scrollTriggerModule.ScrollTrigger || scrollTriggerModule.default;
        gsap.registerPlugin(ScrollTrigger);
        gsapLib = gsap;

        lenis = new Lenis({
          duration: 1.15,
          easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
          smoothWheel: true,
          wheelMultiplier: 0.95,
          touchMultiplier: 1.1,
        });
        lenisRef.current = lenis;

        lenis.on('scroll', ScrollTrigger.update);

        tickerFn = (time) => {
          lenis?.raf(time * 1000);
        };
        gsap.ticker.add(tickerFn);
        gsap.ticker.lagSmoothing(0);

        gsapCtx = gsap.context(() => {
          // 1. Signature Moment #1: Immediate (< 1.0s) Choreographed First-Paint Hero Reveal
          const heroTl = gsap.timeline({ defaults: { ease: 'power4.out' } });

          const heroImg = rootRef.current.querySelector('.lp-hero-img');
          if (heroImg) {
            heroTl.fromTo(
              heroImg,
              { scale: 1.12 },
              { scale: 1.02, duration: 1.05, ease: 'power3.out' },
              0
            );
          }

          heroTl
            .fromTo(
              '[data-hero-rule]',
              { scaleX: 0 },
              { scaleX: 1, duration: 0.85, stagger: 0.08, ease: 'power3.out' },
              0.04
            )
            .fromTo(
              '[data-hero-line]',
              { yPercent: 112, opacity: 0 },
              { yPercent: 0, opacity: 1, duration: 0.92, stagger: 0.09 },
              0.06
            )
            .fromTo(
              '[data-hero-fade]',
              { y: 18, opacity: 0 },
              { y: 0, opacity: 1, duration: 0.72, stagger: 0.06, ease: 'power3.out' },
              0.24
            );

          // Hero scroll parallax depth
          if (heroImg) {
            gsap.to('.lp-hero-media', {
              yPercent: 15,
              scale: 1.08,
              ease: 'none',
              scrollTrigger: {
                trigger: '.lp-hero',
                start: 'top top',
                end: 'bottom top',
                scrub: true,
              },
            });
          }

          // Architectural 1px hairline draw animations
          gsap.utils.toArray('[data-draw-rule]').forEach((ruleEl) => {
            gsap.fromTo(
              ruleEl,
              { scaleX: 0 },
              {
                scaleX: 1,
                duration: 0.9,
                ease: 'power3.out',
                scrollTrigger: {
                  trigger: ruleEl,
                  start: 'top 88%',
                  once: true,
                },
              }
            );
          });

          // Refined typographic rises
          gsap.utils.toArray('[data-reveal-up]').forEach((el) => {
            gsap.fromTo(
              el,
              { y: 28, opacity: 0 },
              {
                y: 0,
                opacity: 1,
                duration: 0.82,
                ease: 'power3.out',
                clearProps: 'transform',
                scrollTrigger: {
                  trigger: el,
                  start: 'top 88%',
                  once: true,
                },
              }
            );
          });

          // Section 2: Scroll-scrubbed word-by-word illumination manifesto
          const scrubParagraph = rootRef.current.querySelector('[data-scrub-paragraph]');
          const scrubWords = rootRef.current.querySelectorAll('[data-scrub-word]');
          if (scrubParagraph && scrubWords.length > 0) {
            gsap.fromTo(
              scrubWords,
              { opacity: 0.22 },
              {
                opacity: 1,
                stagger: 0.04,
                ease: 'none',
                scrollTrigger: {
                  trigger: scrubParagraph,
                  start: 'top 82%',
                  end: 'bottom 52%',
                  scrub: 0.4,
                },
              }
            );
          }

          // Section 3: Signature Moment #2 — Sticky Split-Screen Editorial Charter + Scrubbed Progress (Desktop >= 1024px)
          const mm = gsap.matchMedia();
          mm.add('(min-width: 1024px)', () => {
            const visionStage = rootRef.current.querySelector('[data-vision-stage]');
            const visionProgress = rootRef.current.querySelector('[data-vision-progress]');

            if (visionStage && visionProgress) {
              gsap.fromTo(
                visionProgress,
                { scaleX: 0.1 },
                {
                  scaleX: 1,
                  ease: 'none',
                  scrollTrigger: {
                    trigger: visionStage,
                    start: 'top 64%',
                    end: 'bottom 60%',
                    scrub: 0.3,
                  },
                }
              );
            }
          });

          // Track active mission chapter tightly at eye level across all viewports
          gsap.utils.toArray('[data-mission-item]').forEach((item) => {
            const index = Number(item.getAttribute('data-mission-item')) || 0;
            ScrollTrigger.create({
              trigger: item,
              start: 'top 66%',
              end: 'bottom 34%',
              onEnter: () => setActiveMissionIdx(index),
              onEnterBack: () => setActiveMissionIdx(index),
            });
          });

          // Dual-track scroll-scrubbed kinetic typographic bridge
          const kineticBand = rootRef.current.querySelector('[data-kinetic-band]');
          if (kineticBand) {
            gsap.fromTo(
              '[data-kinetic-forward]',
              { xPercent: -6 },
              {
                xPercent: 5,
                ease: 'none',
                scrollTrigger: {
                  trigger: kineticBand,
                  start: 'top bottom',
                  end: 'bottom top',
                  scrub: 0.5,
                },
              }
            );
            gsap.fromTo(
              '[data-kinetic-reverse]',
              { xPercent: 5 },
              {
                xPercent: -6,
                ease: 'none',
                scrollTrigger: {
                  trigger: kineticBand,
                  start: 'top bottom',
                  end: 'bottom top',
                  scrub: 0.5,
                },
              }
            );
          }

          // Clip-path media shutter reveals + inner scale settle (1.12 -> 1.0)
          gsap.utils.toArray('[data-media-reveal]').forEach((frame) => {
            const img = frame.querySelector('[data-media-img]');
            gsap.fromTo(
              frame,
              { clipPath: 'inset(10% 0% 10% 0%)' },
              {
                clipPath: 'inset(0% 0% 0% 0%)',
                duration: 0.95,
                ease: 'power4.out',
                scrollTrigger: {
                  trigger: frame,
                  start: 'top 86%',
                  once: true,
                },
              }
            );
            if (img) {
              gsap.fromTo(
                img,
                { scale: 1.12 },
                {
                  scale: 1,
                  duration: 1.15,
                  ease: 'power3.out',
                  scrollTrigger: {
                    trigger: frame,
                    start: 'top 86%',
                    once: true,
                  },
                }
              );
            }
          });

          // Section 7 horizontal brass rail scrub + closing slab scale settle
          const stageRail = rootRef.current.querySelector('[data-stage-rail]');
          if (stageRail) {
            gsap.fromTo(
              stageRail,
              { scaleX: 0 },
              {
                scaleX: 1,
                ease: 'none',
                scrollTrigger: {
                  trigger: '.lp-stages',
                  start: 'top 76%',
                  end: 'center 52%',
                  scrub: 0.4,
                },
              }
            );
          }

          const closingSlab = rootRef.current.querySelector('[data-closing-slab]');
          if (closingSlab) {
            gsap.fromTo(
              closingSlab,
              { scale: 0.965, opacity: 0.85 },
              {
                scale: 1,
                opacity: 1,
                duration: 0.85,
                ease: 'power3.out',
                scrollTrigger: {
                  trigger: closingSlab,
                  start: 'top 86%',
                  once: true,
                },
              }
            );
          }

          // Monumental footer wordmark reveal
          const footerWordmark = rootRef.current.querySelector('[data-footer-wordmark]');
          if (footerWordmark) {
            gsap.fromTo(
              footerWordmark,
              { yPercent: 105 },
              {
                yPercent: 0,
                duration: 1.0,
                ease: 'power4.out',
                scrollTrigger: {
                  trigger: '.lp-footer-monument',
                  start: 'top 92%',
                  once: true,
                },
              }
            );
          }

          ScrollTrigger.refresh();
        }, rootRef);
      } catch {
        // Gracefully degrade to native scrolling & static visibility if dynamic import fails.
      }
    }

    mountMotionEngine();

    return () => {
      cancelled = true;
      if (gsapCtx) {
        gsapCtx.revert();
        gsapCtx = null;
      }
      if (tickerFn && gsapLib?.ticker) {
        gsapLib.ticker.remove(tickerFn);
      }
      if (lenis) {
        lenis.destroy();
        lenis = null;
      }
      lenisRef.current = null;
      // Ensure zero leftover Lenis classes or scroll locks when navigating to inner routes
      document.documentElement.classList.remove(
        'lenis',
        'lenis-smooth',
        'lenis-stopped',
        'lenis-scrolling'
      );
      document.body.style.overflow = '';
    };
  }, [missionList.length, officerList.length, activityList.length]);

  // Pause Lenis & lock native scroll cleanly while modal or fullscreen drawer is open
  useEffect(() => {
    const locked = authOpen || drawerOpen;
    if (lenisRef.current) {
      if (locked) lenisRef.current.stop();
      else lenisRef.current.start();
    }
    if (!locked) return undefined;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = prevOverflow;
    };
  }, [authOpen, drawerOpen]);

  // Escape closes auth modal or fullscreen menu drawer
  useEffect(() => {
    if (!authOpen && !drawerOpen) return undefined;
    function handleKeyDown(event) {
      if (event.key === 'Escape') {
        if (authOpen) setAuthOpen(false);
        else if (drawerOpen) setDrawerOpen(false);
      }
    }
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [authOpen, drawerOpen]);

  const handleAnchorClick = useCallback((event, selector) => {
    setDrawerOpen(false);
    if (!selector || !selector.startsWith('#')) return;
    const target = document.querySelector(selector);
    if (!target) return;
    event.preventDefault();
    try {
      window.history.pushState(null, '', selector);
    } catch {
      // Ignore history errors
    }
    if (lenisRef.current) {
      lenisRef.current.scrollTo(target, {
        offset: selector === '#beranda' ? 0 : -76,
        duration: 1.15,
      });
    } else {
      target.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  }, []);

  const handleScrollTop = useCallback(() => {
    if (lenisRef.current) {
      lenisRef.current.scrollTo(0, { duration: 1.2 });
    } else {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  }, []);

  const handleOpenAuth = useCallback((nextMode, serviceTitle = '') => {
    setAuthMode(nextMode);
    setSelectedService(serviceTitle);
    setDrawerOpen(false);
    setAuthOpen(true);
  }, []);

  return (
    <div ref={rootRef} className="lp-shell">
      <a className="lp-skip-link" href="#konten-utama">
        Lewati ke konten utama
      </a>

      <LandingNav
        landing={landing}
        hasOfficers={officerList.length > 0}
        hasActivities={activityList.length > 0}
        isScrolled={isScrolled}
        drawerOpen={drawerOpen}
        setDrawerOpen={setDrawerOpen}
        progressBarRef={progressBarRef}
        onAnchorClick={handleAnchorClick}
        onOpenAuth={handleOpenAuth}
      />

      <main id="konten-utama">
        <LandingHero
          landing={landing}
          sealRef={sealRef}
          onOpenAuth={handleOpenAuth}
          onAnchorClick={handleAnchorClick}
        />

        <LandingSections
          landing={landing}
          officerList={officerList}
          activityList={activityList}
          missionList={missionList}
          activeServiceIdx={activeServiceIdx}
          setActiveServiceIdx={setActiveServiceIdx}
          activeMissionIdx={activeMissionIdx}
          onOpenAuth={handleOpenAuth}
        />
      </main>

      <LandingFooter
        landing={landing}
        hasOfficers={officerList.length > 0}
        hasActivities={activityList.length > 0}
        onAnchorClick={handleAnchorClick}
        onScrollTop={handleScrollTop}
      />

      <LandingAuthModal
        open={authOpen}
        mode={authMode}
        setMode={setAuthMode}
        selectedService={selectedService}
        onClose={() => setAuthOpen(false)}
      />

      <LandingCursor suspended={authOpen || drawerOpen} />
    </div>
  );
}
