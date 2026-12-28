'use client';

import { CheckCircle2 } from 'lucide-react';

/**
 * TaskStatusBadge — Penanda konsisten di pojok kanan Header .ui-task-card:
 * - pending: pill merah '• Perlu Aksi' dengan animasi dot sonar #EF4444
 * - done: pill hijau '✓ Selesai'
 */
export default function TaskStatusBadge({ done = false, pendingLabel = 'Perlu Aksi', doneLabel = 'Selesai' }) {
  if (done) {
    return (
      <span
        style={{
          display: 'inline-flex',
          alignItems: 'center',
          gap: 5,
          padding: '4px 10px',
          borderRadius: 999,
          background: 'var(--status-success-bg)',
          color: 'var(--txt-success)',
          border: '1px solid var(--status-success-border)',
          fontSize: 'var(--fs-xs)',
          fontWeight: 700,
          whiteSpace: 'nowrap',
          flexShrink: 0,
        }}
      >
        <CheckCircle2 size={12.5} strokeWidth={2.3} /> {doneLabel}
      </span>
    );
  }

  return (
    <span className="portal-action-pill" style={{ whiteSpace: 'nowrap', flexShrink: 0 }}>
      <span className="portal-action-pill-dot" aria-hidden="true" />
      {pendingLabel}
    </span>
  );
}
