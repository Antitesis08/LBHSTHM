'use client';

import { useState, useEffect } from 'react';
import { createPortal } from 'react-dom';
import {
  HelpCircle,
  X,
  Scale,
  ShieldCheck,
  AlertCircle,
  ListChecks,
  BookOpen,
} from 'lucide-react';
import { getRoleUserGuide } from '../../lib/roleUserGuides';

export default function RoleUserGuideButton({ role, variant = 'fab' }) {
  const [open, setOpen] = useState(false);
  const [mounted, setMounted] = useState(false);
  const guide = getRoleUserGuide(role);

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e) => {
      if (e.key === 'Escape') setOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open]);

  const modal =
    open && mounted && typeof document !== 'undefined'
      ? createPortal(
          <div
            className="role-guide-backdrop"
            role="dialog"
            aria-modal="true"
            aria-labelledby="role-guide-title"
            onClick={(e) => {
              if (e.target === e.currentTarget) setOpen(false);
            }}
          >
            <div className="role-guide-modal">
              <div className="role-guide-head">
                <div style={{ display: 'flex', alignItems: 'flex-start', gap: 12, minWidth: 0 }}>
                  <div className="role-guide-head-icon">
                    <BookOpen size={22} />
                  </div>
                  <div style={{ minWidth: 0 }}>
                    <span className="role-guide-eyebrow">
                      PANDUAN PENGGUNA &amp; KEPATUHAN AD/ART • SOP LKBH STHM
                    </span>
                    <h2 id="role-guide-title" className="role-guide-title">
                      {guide.roleLabel}
                    </h2>
                    <p className="role-guide-basis">{guide.dasarAturan}</p>
                  </div>
                </div>
                <button
                  type="button"
                  className="role-guide-close"
                  onClick={() => setOpen(false)}
                  aria-label="Tutup panduan pengguna"
                >
                  <X size={20} />
                </button>
              </div>

              <div className="role-guide-body">
                <div className="role-guide-summary">
                  <strong>Kedudukan &amp; Tugas Pokok:</strong> {guide.summary}
                </div>

                <div className="role-guide-grid">
                  <section className="role-guide-card role-guide-card-hak">
                    <div className="role-guide-card-title">
                      <Scale size={20} />
                      <h3>Hak &amp; Kewenangan</h3>
                    </div>
                    <ul>
                      {guide.hak.map((item, idx) => (
                        <li key={idx}>{item}</li>
                      ))}
                    </ul>
                  </section>

                  <section className="role-guide-card role-guide-card-kewajiban">
                    <div className="role-guide-card-title">
                      <ShieldCheck size={20} />
                      <h3>Kewajiban &amp; Kode Etik</h3>
                    </div>
                    <ul>
                      {guide.kewajiban.map((item, idx) => (
                        <li key={idx}>{item}</li>
                      ))}
                    </ul>
                  </section>
                </div>

                <section className="role-guide-section">
                  <div className="role-guide-card-title" style={{ color: 'var(--txt-success)' }}>
                    <ListChecks size={20} />
                    <h3>Alur Kerja di Aplikasi</h3>
                  </div>
                  <ol className="role-guide-steps">
                    {guide.steps.map((step, idx) => (
                      <li key={idx}>{step}</li>
                    ))}
                  </ol>
                </section>

                {guide.tips && guide.tips.length > 0 && (
                  <section className="role-guide-tips">
                    <AlertCircle size={20} style={{ flexShrink: 0, marginTop: 2 }} />
                    <div>
                      <strong>Catatan Penting:</strong>
                      <ul style={{ margin: '6px 0 0', paddingLeft: 18 }}>
                        {guide.tips.map((tip, idx) => (
                          <li key={idx}>{tip}</li>
                        ))}
                      </ul>
                    </div>
                  </section>
                )}
              </div>

              <div className="role-guide-foot">
                <button
                  type="button"
                  className="role-guide-confirm"
                  onClick={() => setOpen(false)}
                >
                  Mengerti &amp; Tutup Panduan
                </button>
              </div>
            </div>
          </div>,
          document.body
        )
      : null;

  return (
    <>
      <button
        type="button"
        className={variant === 'mobile-bar' ? 'mobile-guide-btn' : 'role-guide-fab'}
        onClick={() => setOpen(true)}
        title={`Panduan & Hak Kewajiban (${guide.roleLabel})`}
        aria-label={`Buka Panduan Pengguna dan Hak Kewajiban ${guide.roleLabel}`}
      >
        <HelpCircle size={variant === 'mobile-bar' ? 20 : 24} strokeWidth={2.2} aria-hidden="true" />
      </button>

      {modal}
    </>
  );
}
