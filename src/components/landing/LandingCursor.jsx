'use client';

import { useEffect, useRef, useState } from 'react';

/**
 * Surgical contextual desktop cursor tag mounted strictly on wide desktop
 * fine-pointer devices (>= 1024px) while the Landing Page is active and no
 * form modal is open. Renders an offset micro-tag beside the pointer so it
 * NEVER obscures button or link text, and cleans up 100% on route unmount.
 */
export default function LandingCursor({ suspended = false }) {
  const [enabled, setEnabled] = useState(false);
  const [label, setLabel] = useState('');
  const [active, setActive] = useState(false);
  const [visible, setVisible] = useState(false);
  const wrapRef = useRef(null);

  useEffect(() => {
    if (typeof window === 'undefined') return undefined;
    const fineDesktop = window.matchMedia('(min-width: 1024px) and (hover: hover) and (pointer: fine)');
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');

    const syncCapability = () => {
      setEnabled(fineDesktop.matches && !reducedMotion.matches);
    };
    syncCapability();

    fineDesktop.addEventListener?.('change', syncCapability);
    reducedMotion.addEventListener?.('change', syncCapability);
    return () => {
      fineDesktop.removeEventListener?.('change', syncCapability);
      reducedMotion.removeEventListener?.('change', syncCapability);
    };
  }, []);

  useEffect(() => {
    if (suspended) {
      setActive(false);
      setLabel('');
      setVisible(false);
    }
  }, [suspended]);

  useEffect(() => {
    if (!enabled || suspended) return undefined;

    const target = { x: -120, y: -120 };
    const current = { x: -120, y: -120 };
    let rafId = 0;
    let hasMoved = false;

    const tick = () => {
      current.x += (target.x - current.x) * 0.22;
      current.y += (target.y - current.y) * 0.22;
      if (wrapRef.current) {
        wrapRef.current.style.transform = `translate3d(${current.x.toFixed(1)}px, ${current.y.toFixed(1)}px, 0)`;
      }
      rafId = window.requestAnimationFrame(tick);
    };

    const handleMouseMove = (event) => {
      target.x = event.clientX;
      target.y = event.clientY;
      if (!hasMoved) {
        current.x = event.clientX;
        current.y = event.clientY;
        hasMoved = true;
        setVisible(true);
      }
      const match = event.target instanceof Element ? event.target.closest('[data-cursor]') : null;
      if (match) {
        const nextLabel = match.getAttribute('data-cursor') || '';
        setLabel(nextLabel);
        setActive(Boolean(nextLabel));
      } else {
        setLabel('');
        setActive(false);
      }
    };

    const clearHoverState = () => {
      setActive(false);
      setLabel('');
    };

    const handleMouseLeave = () => {
      setVisible(false);
      clearHoverState();
    };

    rafId = window.requestAnimationFrame(tick);
    window.addEventListener('mousemove', handleMouseMove, { passive: true });
    window.addEventListener('scroll', clearHoverState, { passive: true });
    window.addEventListener('mousedown', clearHoverState, { passive: true });
    document.addEventListener('mouseleave', handleMouseLeave);

    return () => {
      window.cancelAnimationFrame(rafId);
      window.removeEventListener('mousemove', handleMouseMove);
      window.removeEventListener('scroll', clearHoverState);
      window.removeEventListener('mousedown', clearHoverState);
      document.removeEventListener('mouseleave', handleMouseLeave);
    };
  }, [enabled, suspended]);

  if (!enabled || suspended) return null;

  return (
    <div
      ref={wrapRef}
      className={`lp-cursor${visible ? ' is-visible' : ''}${active ? ' is-active' : ''}`}
      aria-hidden="true"
    >
      <div className="lp-cursor-dot" />
      <div className="lp-cursor-tag">
        <span className="lp-cursor-label">{label}</span>
      </div>
    </div>
  );
}
