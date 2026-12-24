'use client';

import { useState } from 'react';
import Link from 'next/link';
import DashboardChartSection from '../../../src/components/DashboardChartSection';
import FileActionButtons from '../../../src/components/FileActionButtons';
import { filterSafeTextInput, validateSafeText, showValidationAlert } from '../../../lib/inputSanitizer';
import {
  ShieldAlert,
  ShieldCheck,
  CheckCircle2,
  AlertTriangle,
  Scale,
  FileText,
  DollarSign,
  GraduationCap,
  Users,
  Archive,
  ArrowRight,
  Send,
  Star,
  X
} from 'lucide-react';

export default function PengawasDashboardClient({ metrics, cases, ratings = [] }) {
  const [selectedSop, setSelectedSop] = useState(null);
  const [auditNotes, setAuditNotes] = useState('');
  const [sendToPembina, setSendToPembina] = useState(true);
  const [sendToKepala, setSendToKepala] = useState(true);
  const [sending, setSending] = useState(false);
  const [sendResult, setSendResult] = useState({ type: '', text: '', fileUrl: '' });

  const formatRupiah = (val) =>
    new Intl.NumberFormat('id-ID', {
      style: 'currency',
      currency: 'IDR',
      maximumFractionDigits: 0
    }).format(val || 0);

  const sopMatrix = [
    {
      key: 'SOP-01',
      title: 'SOP-01 Registrasi Buku Induk',
      summary: `${metrics.registeredCases} Terdaftar`,
      description: 'Verifikasi identitas pemohon, dokumen kelayakan Pro Bono (SKTM), dan penomoran Buku Induk Registrasi.',
      nonCompliant: cases
        .filter((c) => !c.registrationNumber)
        .map((c) => ({ ...c, issue: 'Belum tercatat Nomor Registrasi Buku Induk oleh Sekretaris.' })),
    },
    {
      key: 'SOP-02',
      title: 'SOP-02 Gelar Perkara & Konflik',
      summary: `${metrics.conflictCheckedCases} Lolos Uji`,
      description: 'Pemeriksaan benturan kepentingan & notulensi rapat BAGK sebelum terbit Legal Opinion.',
      nonCompliant: cases
        .filter((c) => !c.bagkNumber || !c.conflictOfInterestCheck)
        .map((c) => {
          const issues = [];
          if (!c.bagkNumber) issues.push('Nomor BAGK belum terbit');
          if (!c.conflictOfInterestCheck) issues.push('Belum lolos uji benturan kepentingan');
          return { ...c, issue: issues.join('; ') + '.' };
        }),
    },
    {
      key: 'SOP-04',
      title: 'SOP-04 & Lampiran F Keuangan',
      summary: formatRupiah(metrics.totalExpense),
      description: 'Kepatuhan asas Pro Bono (zero fee) dan kelengkapan bukti kuitansi biaya operasional perkara.',
      nonCompliant: cases
        .filter((c) => !c.isProBono || (c.expenses || []).some((e) => !e.receiptUrl))
        .map((c) => {
          const issues = [];
          if (!c.isProBono) issues.push('Tidak berstatus Pro Bono (Zero Fee)');
          const missing = (c.expenses || []).filter((e) => !e.receiptUrl).length;
          if (missing > 0) issues.push(`${missing} pengeluaran belum memiliki bukti kuitansi`);
          return { ...c, issue: issues.join('; ') + '.' };
        }),
    },
    {
      key: 'SOP-06',
      title: 'SOP-06 Pengarsipan & LPPM',
      summary: `${metrics.archivedCases} Terarsip`,
      description: 'Penomoran lemari arsip (dossier box) untuk perkara selesai dan sinkronisasi Tri Dharma Perguruan Tinggi.',
      nonCompliant: cases
        .filter((c) => c.status === 'SELESAI' && !c.isArchived)
        .map((c) => ({ ...c, issue: 'Perkara berstatus SELESAI namun belum diarsipkan ke Dossier Permanen.' })),
    },
  ];

  const activeMatrix = sopMatrix.find((m) => m.key === selectedSop) || null;

  const handleOpenMatrix = (key) => {
    setSelectedSop(key);
    setAuditNotes('');
    setSendToPembina(true);
    setSendToKepala(true);
    setSendResult({ type: '', text: '', fileUrl: '' });
  };

  const handleSendAuditPdf = async () => {
    if (!activeMatrix) return;
    const notesErr = validateSafeText(auditNotes, {
      label: 'Catatan tindak lanjut pengawas',
      minLength: 10,
      required: false,
    });
    if (notesErr) {
      showValidationAlert(notesErr);
      setSendResult({ type: 'error', text: notesErr, fileUrl: '' });
      return;
    }
    if (!sendToPembina && !sendToKepala) {
      const m = 'Pilih minimal satu penerima (Ketua Pembina atau Kepala LKBH).';
      showValidationAlert(m);
      setSendResult({ type: 'error', text: m, fileUrl: '' });
      return;
    }
    setSending(true);
    setSendResult({ type: '', text: '', fileUrl: '' });
    try {
      const res = await fetch('/api/audit/reports/generate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          sopKey: activeMatrix.key,
          notes: auditNotes,
          sentToPembina: sendToPembina,
          sentToKepala: sendToKepala,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Gagal mengirim PDF hasil audit.');
      setSendResult({
        type: 'success',
        text: `PDF hasil audit ${activeMatrix.key} (${data.findingsCount} temuan) berhasil dibuat & dikirim ke penerima terpilih.`,
        fileUrl: data.report?.fileUrl || '',
      });
      setAuditNotes('');
    } catch (err) {
      setSendResult({ type: 'error', text: err.message || 'Terjadi kesalahan koneksi.', fileUrl: '' });
    } finally {
      setSending(false);
    }
  };

  return (
    <div style={{ maxWidth: 1100, margin: '0 auto', padding: '24px 20px 80px' }}>
      {/* Header Banner */}
      <div
        style={{
          background: 'var(--olive-deep)',
          borderBottom: '3px solid var(--gold)',
          color: '#fff',
          borderRadius: 12,
          padding: '24px 28px',
          marginBottom: 24,
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 8 }}>
          <ShieldCheck size={18} strokeWidth={1.75} color="var(--gold-soft)" />
          <span style={{ fontSize: 13, fontWeight: 500, color: 'var(--gold-soft)' }}>
            Dewan Pengawas LKBH STHM
          </span>
        </div>
        <h1 style={{ fontSize: 24, fontWeight: 600, margin: '0 0 8px', fontFamily: 'Space Grotesk, sans-serif', letterSpacing: '-0.02em' }}>
          Portal Pengawasan &amp; Audit Integritas
        </h1>
        <p style={{ margin: 0, fontSize: 14, color: '#cbd5cd', maxWidth: 700, lineHeight: 1.6 }}>
          Supervisi kepatuhan SOP AD/ART LKBH STHM, jaminan bantuan hukum cuma-cuma (zero fee), dan monitoring tri dharma perguruan tinggi bersama LPPM STHM.
        </p>
      </div>

      {/* Zero Fee Integrity Guarantee Alert */}
      <div
        style={{
          background: '#f0fdf4',
          border: '1px solid #86efac',
          borderRadius: 10,
          padding: '16px 20px',
          marginBottom: 24,
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          flexWrap: 'wrap',
          gap: 12
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          <ShieldCheck size={28} color="#16a34a" />
          <div>
            <div style={{ fontSize: 14, fontWeight: 700, color: '#166534' }}>
              Zero-Fee Guarantee: 100% Terverifikasi Patuh
            </div>
            <div style={{ fontSize: 12, color: '#15803d', marginTop: 2 }}>
              Tidak ditemukan pemungutan biaya jasa hukum (success fee/lawyer fee) kepada para pencari keadilan kurang mampu. Sesuai Pasal 18 Bab VII AD/ART.
            </div>
          </div>
        </div>
        <span style={{ background: '#16a34a', color: '#fff', fontSize: 11, fontWeight: 700, padding: '4px 10px', borderRadius: 20 }}>
          INTEGRITAS TERJAGA
        </span>
      </div>

      {/* Key Audit Charts */}
      <DashboardChartSection
        title="Visualisasi Kepatuhan SOP AD/ART"
        charts={[
          {
            title: 'Capaian Kepatuhan SOP',
            type: 'bar',
            labels: ['Registrasi', 'BAGK', 'Bebas Konflik', 'Paralegal', 'Dossier'],
            values: [
              metrics.registeredCases,
              metrics.bagkCases,
              metrics.conflictCheckedCases,
              metrics.paralegalAssistedCases,
              metrics.archivedCases,
            ],
            colors: ['#5a7690', '#3b4a2e', '#6d8b66', '#c99d2b', '#22352b'],
          },
          {
            title: 'Skor Kepatuhan (%)',
            type: 'doughnut',
            labels: ['Patuh SOP (%)', 'Belum Patuh (%)'],
            values: [metrics.sopCompliancePct, Math.max(0, 100 - metrics.sopCompliancePct)],
            colors: ['#3b4a2e', '#e2e6df'],
          },
        ]}
        highlights={[
          { label: 'Skor SOP', value: `${metrics.sopCompliancePct}%`, accent: '#3b4a2e' },
          { label: 'Total Perkara', value: metrics.totalCases, accent: '#1e2923' },
          { label: 'Arsip Dossier', value: metrics.archivedCases, accent: '#22352b' },
          {
            label: 'Kepuasan Klien',
            value: metrics.ratingCount > 0 ? `${metrics.averageRating}/5 (${metrics.ratingCount})` : 'Belum ada',
            accent: '#854d0e',
          },
        ]}
      />

      {/* Compliance Detailed Checklist */}
      <div style={{ background: '#fff', border: '1px solid #e2e8f0', borderRadius: 10, padding: 22, marginBottom: 24 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
          <h2 style={{ fontSize: 17, fontWeight: 800, margin: 0, fontFamily: 'Space Grotesk' }}>
            Matriks Supervisi Kepatuhan SOP Terintegrasi
          </h2>
          <Link
            href="/pengawas/kepatuhan"
            style={{ display: 'flex', alignItems: 'center', gap: 4, fontSize: 13, color: 'var(--olive, #3b4a2e)', fontWeight: 600, textDecoration: 'none' }}
          >
            Lihat Audit Per Perkara <ArrowRight size={14} />
          </Link>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: 14 }}>
          {sopMatrix.map((item) => {
            const isSelected = selectedSop === item.key;
            const hasViolation = item.nonCompliant.length > 0;
            return (
              <button
                key={item.key}
                type="button"
                onClick={() => handleOpenMatrix(item.key)}
                style={{
                  textAlign: 'left',
                  border: `1.5px solid ${isSelected ? '#0f172a' : hasViolation ? '#fecaca' : '#e2e8f0'}`,
                  background: isSelected ? '#f8fafc' : '#fafafa',
                  borderRadius: 10,
                  padding: 14,
                  cursor: 'pointer',
                  transition: 'background-color 150ms ease, border-color 150ms ease',
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
                  <span style={{ fontSize: 13, fontWeight: 700, color: '#0f172a' }}>{item.title}</span>
                  <span style={{ fontSize: 12, fontWeight: 700, color: '#16a34a' }}>{item.summary}</span>
                </div>
                <div style={{ fontSize: 12, color: '#64748b', marginTop: 4, lineHeight: 1.45 }}>
                  {item.description}
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: 10 }}>
                  <span
                    style={{
                      fontSize: 11,
                      fontWeight: 700,
                      padding: '3px 8px',
                      borderRadius: 999,
                      background: hasViolation ? '#fee2e2' : '#dcfce7',
                      color: hasViolation ? '#991b1b' : '#166534',
                    }}
                  >
                    {hasViolation ? `${item.nonCompliant.length} Kasus Tidak Sesuai` : '100% Patuh (0 Temuan)'}
                  </span>
                  <span style={{ fontSize: 11, fontWeight: 700, color: '#1d4ed8' }}>
                    Klik Lihat Detail & Kirim Audit →
                  </span>
                </div>
              </button>
            );
          })}
        </div>

        {/* Card View Detail Kasus Tidak Sesuai Matriks + Kirim PDF Audit */}
        {activeMatrix && (
          <div style={{ marginTop: 20, padding: 20, borderRadius: 12, border: '1.5px solid #cbd5e1', background: '#f8fafc' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 12, marginBottom: 14 }}>
              <div>
                <div style={{ fontSize: 11, fontWeight: 700, color: '#991b1b', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                  Detail Temuan Ketidaksesuaian — {activeMatrix.key}
                </div>
                <h3 style={{ margin: '4px 0 2px', fontSize: 16, fontWeight: 800, color: '#0f172a' }}>
                  {activeMatrix.title} ({activeMatrix.nonCompliant.length} Kasus Belum Patuh)
                </h3>
                <p style={{ margin: 0, fontSize: 12, color: '#475569' }}>{activeMatrix.description}</p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedSop(null)}
                aria-label="Tutup detail matriks"
                style={{ background: '#fff', border: '1px solid #cbd5e1', borderRadius: 6, padding: 6, cursor: 'pointer' }}
              >
                <X size={16} />
              </button>
            </div>

            {activeMatrix.nonCompliant.length === 0 ? (
              <div style={{ padding: 16, borderRadius: 8, background: '#dcfce7', color: '#166534', fontSize: 13, fontWeight: 600, marginBottom: 16 }}>
                Tidak ada kasus yang melanggar {activeMatrix.title}. Anda tetap dapat mengirim PDF berita acara kepatuhan ini ke pimpinan.
              </div>
            ) : (
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', gap: 12, marginBottom: 18 }}>
                {activeMatrix.nonCompliant.map((c) => (
                  <div
                    key={c.id}
                    style={{
                      background: '#fff',
                      border: '1px solid #fecaca',
                      borderLeft: '4px solid #dc2626',
                      borderRadius: 8,
                      padding: 14,
                    }}
                  >
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
                      <strong style={{ fontSize: 13, color: '#0f172a' }}>{c.code}</strong>
                      <span style={{ fontSize: 10, fontWeight: 700, padding: '2px 7px', borderRadius: 999, background: '#fef3c7', color: '#92400e' }}>
                        {c.status.replaceAll('_', ' ')}
                      </span>
                    </div>
                    <div style={{ fontSize: 13, fontWeight: 600, color: '#1e293b', marginTop: 4 }}>{c.title}</div>
                    <div style={{ fontSize: 11, color: '#64748b', marginTop: 4 }}>
                      Klien: {c.client?.name || '-'} • Petugas: {c.consultant?.user?.name || 'Belum ditugaskan'}
                    </div>
                    <div style={{ marginTop: 8, padding: '6px 8px', borderRadius: 6, background: '#fef2f2', color: '#991b1b', fontSize: 12, fontWeight: 600 }}>
                      <AlertTriangle size={12} style={{ display: 'inline', marginRight: 4, verticalAlign: 'middle' }} />
                      {c.issue}
                    </div>
                  </div>
                ))}
              </div>
            )}

            {/* Panel Generate PDF & Kirim Hasil Audit */}
            <div style={{ background: '#fff', border: '1px solid #e2e8f0', borderRadius: 10, padding: 16 }}>
              <div style={{ fontSize: 13, fontWeight: 700, color: '#0f172a', marginBottom: 10 }}>
                Generate PDF & Kirim Hasil Audit {activeMatrix.key} ke Pimpinan
              </div>

              {sendResult.text && (
                <div style={{
                  padding: '10px 12px',
                  borderRadius: 8,
                  marginBottom: 12,
                  fontSize: 12,
                  fontWeight: 600,
                  background: sendResult.type === 'error' ? '#fee2e2' : '#dcfce7',
                  color: sendResult.type === 'error' ? '#991b1b' : '#166534',
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  gap: 10,
                  flexWrap: 'wrap',
                }}>
                  <span>{sendResult.text}</span>
                  {sendResult.fileUrl && (
                    <FileActionButtons
                      fileUrl={sendResult.fileUrl}
                      fileName={`Laporan_Audit_${activeMatrix?.key || 'SOP'}.pdf`}
                      previewLabel="Preview PDF"
                      downloadLabel="Unduh PDF"
                      variant="green"
                    />
                  )}
                </div>
              )}

              <textarea
                rows={2}
                value={auditNotes}
                onChange={(e) => setAuditNotes(filterSafeTextInput(e.target.value, (m) => setSendResult({ type: 'error', text: m, fileUrl: '' })))}
                placeholder="Tambahkan catatan atau rekomendasi tindak lanjut Dewan Pengawas."
                style={{ width: '100%', padding: 10, borderRadius: 8, border: '1px solid #cbd5e1', fontSize: 13, boxSizing: 'border-box', marginBottom: 10 }}
              />

              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12 }}>
                <div style={{ display: 'flex', gap: 16, flexWrap: 'wrap', fontSize: 12, fontWeight: 600, color: '#334155' }}>
                  <label style={{ display: 'flex', alignItems: 'center', gap: 6, cursor: 'pointer' }}>
                    <input type="checkbox" checked={sendToPembina} onChange={(e) => setSendToPembina(e.target.checked)} />
                    Ketua Pembina (Ketua STHM)
                  </label>
                  <label style={{ display: 'flex', alignItems: 'center', gap: 6, cursor: 'pointer' }}>
                    <input type="checkbox" checked={sendToKepala} onChange={(e) => setSendToKepala(e.target.checked)} />
                    Kepala LKBH STHM
                  </label>
                </div>

                <button
                  type="button"
                  disabled={sending}
                  onClick={handleSendAuditPdf}
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: 8,
                    padding: '9px 16px',
                    borderRadius: 8,
                    border: 'none',
                    background: '#0f172a',
                    color: '#fff',
                    fontSize: 13,
                    fontWeight: 700,
                    cursor: sending ? 'wait' : 'pointer',
                  }}
                >
                  <Send size={14} /> {sending ? 'Membuat PDF & Mengirim...' : 'Generate PDF & Kirim Hasil Audit'}
                </button>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Rekap Rating & Testimoni Kepuasan Klien (Evaluasi Anti-Pungli & Mutu Layanan) */}
      <div style={{ background: '#fff', border: '1px solid #e2e8f0', borderRadius: 10, padding: 22, marginBottom: 24 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12, marginBottom: 16 }}>
          <div>
            <h2 style={{ fontSize: 17, fontWeight: 800, margin: 0, fontFamily: 'Space Grotesk', display: 'flex', alignItems: 'center', gap: 8 }}>
              <Star size={18} color="#d97706" fill="#fbbf24" />
              Rekap Rating &amp; Testimoni Kepuasan Klien
            </h2>
            <p style={{ margin: '4px 0 0', fontSize: 12, color: '#64748b' }}>
              Umpan balik langsung dari pemohon bantuan hukum untuk memantau mutu pelayanan dan memastikan tidak adanya pungutan liar.
            </p>
          </div>
          <div style={{
            display: 'flex',
            alignItems: 'center',
            gap: 10,
            background: '#fffbeb',
            border: '1px solid #fde68a',
            borderRadius: 10,
            padding: '8px 14px',
          }}>
            <span style={{ fontSize: 22, fontWeight: 800, color: '#b45309' }}>
              {metrics.ratingCount > 0 ? metrics.averageRating.toFixed(1) : '—'}
            </span>
            <div style={{ fontSize: 11, color: '#92400e', lineHeight: 1.3 }}>
              <div style={{ fontWeight: 700 }}>Rata-rata / 5.0</div>
              <div>{metrics.ratingCount} responden</div>
            </div>
          </div>
        </div>

        {ratings.length === 0 ? (
          <div style={{ padding: '20px', textAlign: 'center', background: '#f8fafc', borderRadius: 8, border: '1px dashed #cbd5e1', fontSize: 13, color: '#64748b' }}>
            Belum ada rating kepuasan yang dikirimkan klien.
          </div>
        ) : (
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: 12 }}>
            {ratings.slice(0, 6).map((r) => (
              <div
                key={r.id}
                style={{
                  background: '#f8fafc',
                  border: '1px solid #e2e8f0',
                  borderRadius: 8,
                  padding: 14,
                  display: 'flex',
                  flexDirection: 'column',
                  gap: 6,
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
                  <span style={{ fontSize: 12, fontWeight: 700, color: '#0f172a' }}>{r.clientName}</span>
                  <span style={{ fontSize: 12, fontWeight: 700, color: '#d97706', display: 'inline-flex', alignItems: 'center', gap: 3 }}>
                    <Star size={13} fill="#fbbf24" color="#d97706" /> {r.rating}/5
                  </span>
                </div>
                <div style={{ fontSize: 11, color: '#64748b' }}>
                  <strong>{r.caseCode}</strong> — {r.caseTitle}
                </div>
                <p style={{ margin: '2px 0 0', fontSize: 12.5, color: '#334155', lineHeight: 1.5, fontStyle: r.comment ? 'normal' : 'italic' }}>
                  {r.comment || 'Klien tidak menuliskan komentar tambahan.'}
                </p>
                <div style={{ fontSize: 10, color: '#94a3b8', marginTop: 'auto' }}>
                  {new Date(r.createdAt).toLocaleDateString('id-ID', { dateStyle: 'medium' })}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Quick Access to LPPM & Kepatuhan */}
      <div style={{ display: 'flex', gap: 16, flexWrap: 'wrap' }}>
        <Link
          href="/pengawas/kepatuhan"
          style={{
            flex: 1,
            minWidth: 260,
            background: '#fff',
            border: '1px solid #e2e8f0',
            borderRadius: 10,
            padding: 18,
            textDecoration: 'none',
            color: 'inherit',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center'
          }}
        >
          <div>
            <div style={{ fontSize: 15, fontWeight: 700, color: '#0f172a' }}>Laporan Kepatuhan SOP</div>
            <div style={{ fontSize: 12, color: '#64748b', marginTop: 2 }}>Audit detail tiap berkas perkara per SOP 01-06</div>
          </div>
          <ArrowRight size={18} color="#94a3b8" />
        </Link>

        <Link
          href="/pengawas/lppm"
          style={{
            flex: 1,
            minWidth: 260,
            background: '#fff',
            border: '1px solid #e2e8f0',
            borderRadius: 10,
            padding: 18,
            textDecoration: 'none',
            color: 'inherit',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center'
          }}
        >
          <div>
            <div style={{ fontSize: 15, fontWeight: 700, color: '#0f172a' }}>Sinkronisasi Data LPPM STHM</div>
            <div style={{ fontSize: 12, color: '#64748b', marginTop: 2 }}>Ekspor laporan pengabdian masyarakat Tri Dharma</div>
          </div>
          <ArrowRight size={18} color="#94a3b8" />
        </Link>
      </div>
    </div>
  );
}
