'use client';

import { useState } from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import { FileText, ClipboardList, UserCheck, Calendar, ShieldAlert } from 'lucide-react';
import DocumentList from '../../../../src/components/DocumentList';

export default function AdminCaseTabsClient({
  caseData,
  documents = [],
  hearings = [],
  advocateNames,
  hasAdvocate,
}) {
  const prefersReducedMotion = useReducedMotion();
  const hasSupervision = Boolean(caseData.consultationNotes || hearings.length > 0);
  const [activeTab, setActiveTab] = useState('kronologi');

  const tabs = [
    { key: 'kronologi', label: 'Kronologi & Info', icon: ClipboardList },
    ...(hasSupervision
      ? [{ key: 'supervisi', label: `Supervisi Petugas (${hearings.length})`, icon: UserCheck }]
      : []),
    { key: 'dokumen', label: `Berkas & Dokumen (${documents.length})`, icon: FileText },
  ];

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
      {/* Sliding Tabs Bar */}
      <div className="cust-tabs-bar" role="tablist" aria-label="Informasi Pendukung Perkara">
        {tabs.map((tab) => {
          const Icon = tab.icon;
          const active = activeTab === tab.key;
          return (
            <button
              key={tab.key}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => setActiveTab(tab.key)}
              className={`cust-tab-btn${active ? ' is-active' : ''}`}
            >
              {active && (
                <motion.span
                  layoutId="adminCaseDetailInfoTab"
                  className="cust-tab-pill-bg"
                  transition={
                    prefersReducedMotion
                      ? { duration: 0 }
                      : { type: 'spring', stiffness: 420, damping: 32 }
                  }
                />
              )}
              <Icon size={15} />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      {/* TAB 1: BERKAS & DOKUMEN */}
      {activeTab === 'dokumen' && (
        <section className="ui-card">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14, flexWrap: 'wrap', gap: 8 }}>
            <h2 style={{ fontSize: 'var(--fs-md)', fontWeight: 700, margin: 0, color: 'var(--txt-primary)', display: 'flex', alignItems: 'center', gap: 7 }}>
              <FileText size={16} color="var(--forest-deep)" /> Berkas &amp; Dokumen Perkara ({documents.length})
            </h2>
          </div>
          <DocumentList
            docs={documents}
            canArchive={false}
            hideInternalCategories={false}
          />
        </section>
      )}

      {/* TAB 2: KRONOLOGI & INFO */}
      {activeTab === 'kronologi' && (
        <section className="ui-card" style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))',
              gap: 12,
            }}
          >
            <div style={{ padding: '12px 14px', borderRadius: 10, background: 'var(--bg-subtle)', border: '1px solid var(--card-border)' }}>
              <div style={{ fontSize: 'var(--fs-xs)', color: 'var(--txt-muted)', fontWeight: 600 }}>Bentuk Layanan</div>
              <div style={{ fontSize: 'var(--fs-base)', fontWeight: 700, color: 'var(--txt-primary)', marginTop: 4 }}>
                {caseData.serviceType ? caseData.serviceType.replaceAll('_', ' ') : 'Menunggu Penetapan Rapat'}
              </div>
            </div>

            <div style={{ padding: '12px 14px', borderRadius: 10, background: 'var(--bg-subtle)', border: '1px solid var(--card-border)' }}>
              <div style={{ fontSize: 'var(--fs-xs)', color: 'var(--txt-muted)', fontWeight: 600 }}>Kategori &amp; Bidang</div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap', marginTop: 5 }}>
                <span
                  style={{
                    fontSize: 'var(--fs-xs)',
                    fontWeight: 600,
                    padding: '3px 9px',
                    borderRadius: 6,
                    background: caseData.isProBono ? 'var(--status-success-bg)' : 'var(--bg-card)',
                    color: caseData.isProBono ? 'var(--txt-success)' : 'var(--ink)',
                    border: `1px solid ${caseData.isProBono ? 'var(--status-success-border)' : 'var(--card-border)'}`,
                  }}
                >
                  {caseData.isProBono ? 'Pro Bono' : 'Reguler'}
                </span>
                {caseData.caseCategory && (
                  <span
                    style={{
                      fontSize: 'var(--fs-xs)',
                      fontWeight: 600,
                      padding: '3px 9px',
                      borderRadius: 6,
                      background: 'var(--status-info-bg)',
                      color: 'var(--txt-info)',
                      border: '1px solid var(--status-info-border)',
                    }}
                  >
                    {caseData.caseCategory === 'LITIGASI' ? 'Litigasi' : 'Non-Litigasi'}
                  </span>
                )}
                {caseData.lawField && (
                  <span
                    style={{
                      fontSize: 'var(--fs-xs)',
                      fontWeight: 600,
                      padding: '3px 9px',
                      borderRadius: 6,
                      background: 'var(--bg-card)',
                      color: 'var(--txt-secondary)',
                      border: '1px solid var(--card-border)',
                    }}
                  >
                    {caseData.lawField === 'PIDANA'
                      ? 'Pidana'
                      : caseData.lawField === 'PERDATA'
                      ? 'Perdata'
                      : caseData.lawField}
                  </span>
                )}
              </div>
            </div>

            <div style={{ padding: '12px 14px', borderRadius: 10, background: 'var(--bg-subtle)', border: '1px solid var(--card-border)' }}>
              <div style={{ fontSize: 'var(--fs-xs)', color: 'var(--txt-muted)', fontWeight: 600 }}>Tim Advokat / Petugas</div>
              <div style={{ marginTop: 5 }}>
                <span
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: 6,
                    fontSize: 'var(--fs-xs)',
                    fontWeight: 600,
                    padding: '3px 10px',
                    borderRadius: 6,
                    background: hasAdvocate ? 'var(--status-success-bg)' : 'var(--status-warning-bg)',
                    color: hasAdvocate ? 'var(--txt-success)' : 'var(--txt-warning)',
                    border: `1px solid ${hasAdvocate ? 'var(--status-success-border)' : 'var(--status-warning-border)'}`,
                  }}
                >
                  <span
                    style={{
                      width: 6,
                      height: 6,
                      borderRadius: '50%',
                      background: hasAdvocate ? 'var(--status-success-solid)' : '#D97706',
                      flexShrink: 0,
                    }}
                  />
                  {advocateNames}
                </span>
              </div>
            </div>

            <div style={{ padding: '12px 14px', borderRadius: 10, background: 'var(--bg-subtle)', border: '1px solid var(--card-border)' }}>
              <div style={{ fontSize: 'var(--fs-xs)', color: 'var(--txt-muted)', fontWeight: 600 }}>Tahapan Progres</div>
              <div style={{ fontSize: 'var(--fs-sm)', fontWeight: 700, color: caseData.litigationStage ? 'var(--txt-brand)' : 'var(--muted)', marginTop: 5 }}>
                {caseData.litigationStage || 'Belum memasuki tahapan persidangan'}
              </div>
            </div>
          </div>

          <div>
            <div style={{ fontSize: 'var(--fs-xs)', fontWeight: 700, color: 'var(--txt-muted)', marginBottom: 6 }}>
              Uraian Kronologi Pemohon
            </div>
            <div
              style={{
                background: 'var(--bg-subtle)',
                padding: '14px 16px',
                borderRadius: 9,
                border: '1px solid var(--card-border)',
                fontSize: 'var(--fs-sm)',
                lineHeight: 1.7,
                color: 'var(--txt-secondary)',
                whiteSpace: 'pre-wrap',
              }}
            >
              {caseData.description || 'Tidak ada uraian kronologi.'}
            </div>
          </div>

          {caseData.rejectionReason && (
            <div
              style={{
                background: 'var(--status-danger-bg)',
                border: '1px solid var(--status-danger-border)',
                padding: '12px 14px',
                borderRadius: 9,
                color: 'var(--txt-danger)',
                fontSize: 'var(--fs-sm)',
                display: 'flex',
                alignItems: 'flex-start',
                gap: 8,
              }}
            >
              <ShieldAlert size={16} style={{ flexShrink: 0, marginTop: 2 }} />
              <div>
                <strong>Alasan Penolakan Rapat:</strong> {caseData.rejectionReason}
              </div>
            </div>
          )}
        </section>
      )}

      {/* TAB 3: SUPERVISI PETUGAS */}
      {activeTab === 'supervisi' && hasSupervision && (
        <section className="ui-card" style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          {caseData.consultationNotes && (
            <div>
              <div style={{ fontSize: 'var(--fs-xs)', fontWeight: 700, color: 'var(--txt-muted)', marginBottom: 6 }}>
                Catatan &amp; Arahan Yuridis Petugas
              </div>
              <div
                style={{
                  background: 'var(--bg-subtle)',
                  padding: '12px 14px',
                  borderRadius: 9,
                  border: '1px solid var(--card-border)',
                  fontSize: 'var(--fs-sm)',
                  lineHeight: 1.65,
                  color: 'var(--txt-secondary)',
                  whiteSpace: 'pre-wrap',
                }}
              >
                {caseData.consultationNotes}
              </div>
            </div>
          )}

          {hearings.length > 0 && (
            <div>
              <div style={{ fontSize: 'var(--fs-xs)', fontWeight: 700, color: 'var(--txt-muted)', marginBottom: 8, display: 'flex', alignItems: 'center', gap: 5 }}>
                <Calendar size={14} /> Agenda Sidang &amp; Pemeriksaan ({hearings.length})
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                {hearings.map((h) => (
                  <div
                    key={h.id}
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'flex-start',
                      flexWrap: 'wrap',
                      gap: 10,
                      background: 'var(--bg-subtle)',
                      padding: '11px 14px',
                      borderRadius: 9,
                      border: '1px solid var(--card-border)',
                      fontSize: 'var(--fs-sm)',
                    }}
                  >
                    <div>
                      <div style={{ fontWeight: 600, color: 'var(--txt-primary)' }}>{h.title}</div>
                      <div style={{ fontSize: 'var(--fs-xs)', color: 'var(--txt-muted)', marginTop: 2 }}>
                        {new Intl.DateTimeFormat('id-ID', { dateStyle: 'medium' }).format(new Date(h.date))} ·{' '}
                        {h.location || 'Pengadilan'} {h.stage ? `· (${h.stage})` : ''}
                      </div>
                    </div>
                    {h.notes && (
                      <span style={{ fontSize: 'var(--fs-xs)', color: 'var(--txt-secondary)', fontStyle: 'italic', maxWidth: '45%' }}>
                        {h.notes}
                      </span>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}
        </section>
      )}
    </div>
  );
}
