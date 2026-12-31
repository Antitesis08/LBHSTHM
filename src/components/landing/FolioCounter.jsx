'use client';

/**
 * Mechanical vertical slot-roll odometer counter for editorial folio indices (01..N).
 * Translates by exact line-box em increments so digits stay centered in the mask.
 */
export default function FolioCounter({ activeIndex = 0, total = 1, className = '' }) {
  const safeTotal = Math.max(1, total);
  const clamped = Math.max(0, Math.min(safeTotal - 1, activeIndex));
  const digits = Array.from({ length: safeTotal }, (_, i) => String(i + 1).padStart(2, '0'));

  return (
    <span className={`lp-folio-roll ${className}`.trim()} aria-hidden="true">
      <span className="lp-folio-window">
        <span
          className="lp-folio-track"
          style={{ transform: `translate3d(0, calc(${clamped} * -1.2em), 0)` }}
        >
          {digits.map((num) => (
            <span className="lp-folio-digit" key={num}>
              {num}
            </span>
          ))}
        </span>
      </span>
    </span>
  );
}
