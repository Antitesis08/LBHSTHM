'use client';

import { useRef } from 'react';

/**
 * Tactile magnetic pull wrapper strictly for desktop fine-pointer devices.
 * Animates GPU transform only and honors prefers-reduced-motion.
 */
export default function MagneticWrap({ children, className = '', strength = 0.24, maxOffset = 9 }) {
  const ref = useRef(null);

  function handlePointerMove(event) {
    if (event.pointerType !== 'mouse' || !ref.current) return;
    if (typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      return;
    }
    const rect = ref.current.getBoundingClientRect();
    const dx = (event.clientX - (rect.left + rect.width / 2)) * strength;
    const dy = (event.clientY - (rect.top + rect.height / 2)) * strength;
    const clampedX = Math.max(-maxOffset, Math.min(maxOffset, dx));
    const clampedY = Math.max(-maxOffset * 0.75, Math.min(maxOffset * 0.75, dy));
    ref.current.style.transform = `translate3d(${clampedX.toFixed(2)}px, ${clampedY.toFixed(2)}px, 0)`;
  }

  function handlePointerLeave() {
    if (!ref.current) return;
    ref.current.style.transform = 'translate3d(0px, 0px, 0)';
  }

  return (
    <span
      ref={ref}
      className={`lp-magnetic ${className}`.trim()}
      onPointerMove={handlePointerMove}
      onPointerLeave={handlePointerLeave}
    >
      {children}
    </span>
  );
}
