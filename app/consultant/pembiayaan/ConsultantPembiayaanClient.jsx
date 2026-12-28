'use client';

import { useState, useMemo } from 'react';
import { useRouter } from 'next/navigation';
import {
  Wallet,
  Eye,
  Upload,
  Plus,
  Send,
  Trash2,
  Pencil,
  CheckCircle2,
  AlertTriangle,
  Clock,
  Receipt,
  X,
} from 'lucide-react';
import PageBreadcrumbs from '../../../src/components/PageBreadcrumbs';
import ReceiptPreviewModal from '../../../src/components/ReceiptPreviewModal';
import { showToast } from '../../../src/components/GlobalToast';
import { filterSafeTextInput, validateSafeText, showValidationAlert } from '../../../lib/inputSanitizer';

const EXPENSE_CATEGORIES = [
  'Transport & Akomodasi Sidang',
  'Panjar Biaya Perkara Pengadilan',
  'Pengiriman Berkas / Pos Kilat / Somasi',
  'Penggandaan Berkas & Meterai Dokumen',
  'Biaya Saksi & Keterangan Ahli',
  'Operasional Mediasi Luar Pengadilan',
  'Keperluan Operasional Lainnya',
];

const formatNominalInput = (raw) => {
  const digits = String(raw || '').replace(/\D/g, '');
  if (!digits) return '';
  return digits.replace(/\B(?=(\d{3})+(?!\d))/g, '.');
};
const parseNominalDigits = (val) => String(val || '').replace(/\D/g, '');
const formatRupiah = (val) =>
  new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    maximumFractionDigits: 0,
  }).format(val || 0);

const STATUS_META = {
  DISALURKAN: { label: 'Perlu Laporan Pengeluaran', bg: '#eff6ff', border: '#bfdbfe', color: '#1d4ed8' },
  MENUNGGU_VERIFIKASI: { label: 'Menunggu Verifikasi Bendahara', bg: '#fffbeb', border: '#fcd34d', color: '#b45309' },
  PERLU_REVISI: { label: 'Perlu Revisi', bg: '#fef2f2', border: '#fca5a5', color: '#b91c1c' },
  TERVERIFIKASI: { label: 'Terverifikasi & Selesai', bg: '#f0fdf4', border: '#86efac', color: '#15803d' },
};

export default function ConsultantPembiayaanClient({ initialFundings = [] }) {
  const router = useRouter();
  const [fundings, setFundings] = useState(initialFundings);
  const [selectedId, setSelectedId] = useState(initialFundings[0]?.id || null);
  const [previewReceipt, setPreviewReceipt] = useState(null);

  // Add / Edit Expense state
  const [editingExpenseId, setEditingExpenseId] = useState(null);
  const [formCategory, setFormCategory] = useState(EXPENSE_CATEGORIES[0]);
  const [formDate, setFormDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [formAmount, setFormAmount] = useState('');
  const [formDesc, setFormDesc] = useState('');
  const [formReceipt, setFormReceipt] = useState(null);
  const [savingExpense, setSavingExpense] = useState(false);

  // Submit state
  const [zeroExpenseReturn, setZeroExpenseReturn] = useState(false);
  const [submitNote, setSubmitNote] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const notify = (text, type = 'info') => showToast(text, type, 4500);

  const summary = useMemo(() => {
    const totalReceived = fundings.reduce((s, f) => s + Number(f.amount || 0), 0);
    const totalReported = fundings.reduce(
      (s, f) => s + (f.expenses || []).reduce((es, e) => es + Number(e.amount || 0), 0),
      0
    );
    const needAction = fundings.filter((f) => ['DISALURKAN', 'PERLU_REVISI'].includes(f.status)).length;
    return { totalReceived, totalReported, needAction };
  }, [fundings]);

  const resetExpenseForm = () => {
    setEditingExpenseId(null);
    setFormCategory(EXPENSE_CATEGORIES[0]);
    setFormDate(new Date().toISOString().slice(0, 10));
    setFormAmount('');
    setFormDesc('');
    setFormReceipt(null);
  };

  const startEditExpense = (exp) => {
    setEditingExpenseId(exp.id);
    setFormCategory(exp.category || EXPENSE_CATEGORIES[0]);
    setFormDate(exp.expenseDate ? new Date(exp.expenseDate).toISOString().slice(0, 10) : new Date().toISOString().slice(0, 10));
    setFormAmount(String(Math.round(exp.amount || 0)));
    setFormDesc(exp.description || '');
    setFormReceipt(null);
  };

  const handleSaveExpense = async (e, funding) => {
    e.preventDefault();
    const numAmount = Number(parseNominalDigits(formAmount));
    if (!numAmount || numAmount < 1000) {
      const m = 'Nominal pengeluaran minimal Rp 1.000.';
      showValidationAlert(m);
      return notify(m, 'error');
    }
    const descErr = validateSafeText(formDesc, { label: 'Uraian pengeluaran', minLength: 5 });
    if (descErr) {
      showValidationAlert(descErr);
      return notify(descErr, 'error');
    }
    if (!editingExpenseId && !formReceipt) {
      const m = 'Bukti kuitansi pengeluaran wajib diunggah.';
      showValidationAlert(m);
      return notify(m, 'error');
    }
    if (formReceipt && formReceipt.size > 5 * 1024 * 1024) {
      const m = 'Ukuran berkas kuitansi melebihi batas maksimal 5 MB.';
      showValidationAlert(m);
      return notify(m, 'error');
    }

    setSavingExpense(true);
    try {
      const fd = new FormData();
      fd.append('category', formCategory);
      fd.append('expenseDate', formDate);
      fd.append('amount', String(numAmount));
      fd.append('description', formDesc.trim());
      if (formReceipt) fd.append('receipt', formReceipt);

      const url = editingExpenseId
        ? `/api/finances/fundings/${funding.id}/expenses/${editingExpenseId}`
        : `/api/finances/fundings/${funding.id}/expenses`;
      const method = editingExpenseId ? 'PATCH' : 'POST';

      const res = await fetch(url, { method, body: fd });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Gagal menyimpan pengeluaran.');

      setFundings((prev) =>
        prev.map((item) => {
          if (item.id !== funding.id) return item;
          const nextExpenses = editingExpenseId
            ? (item.expenses || []).map((ex) => (ex.id === editingExpenseId ? data.expense : ex))
            : [...(item.expenses || []), data.expense];
          return { ...item, expenses: nextExpenses };
        })
      );

      resetExpenseForm();
      setZeroExpenseReturn(false);
      notify(
        editingExpenseId ? 'Rincian pengeluaran berhasil diperbarui.' : 'Pengeluaran dan bukti kuitansi berhasil disimpan.',
        'success'
      );
      router.refresh();
    } catch (err) {
      notify(err.message || 'Terjadi kesalahan saat menyimpan pengeluaran.', 'error');
    } finally {
      setSavingExpense(false);
    }
  };

  const handleDeleteExpense = async (fundingId, expenseId) => {
    const ok = window.confirm('Hapus rincian pengeluaran ini?');
    if (!ok) return;

    try {
      const res = await fetch(`/api/finances/fundings/${fundingId}/expenses/${expenseId}`, {
        method: 'DELETE',
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Gagal menghapus pengeluaran.');

      setFundings((prev) =>
        prev.map((item) =>
          item.id === fundingId
            ? { ...item, expenses: (item.expenses || []).filter((e) => e.id !== expenseId) }
            : item
        )
      );
      if (editingExpenseId === expenseId) resetExpenseForm();
      notify('Rincian pengeluaran berhasil dihapus.', 'success');
    } catch (err) {
      notify(err.message || 'Terjadi kesalahan saat menghapus pengeluaran.', 'error');
    }
  };

  const handleSubmitReport = async (funding) => {
    const hasExpenses = (funding.expenses || []).length > 0;
    if (!hasExpenses && !zeroExpenseReturn) {
      const m = 'Tambahkan minimal satu rincian pengeluaran beserta bukti kuitansi, atau centang opsi pengembalian penuh jika seluruh dana tidak terpakai.';
      showValidationAlert(m);
      return notify(m, 'error');
    }

    const ok = window.confirm(
      hasExpenses
        ? `Kirim laporan (${funding.expenses.length} kuitansi) ke Bendahara untuk diverifikasi? Setelah dikirim, data terkunci sementara hingga verifikasi selesai.`
        : 'Kirim laporan tanpa pengeluaran (100% sisa dana dikembalikan ke Bendahara)?'
    );
    if (!ok) return;

    setSubmitting(true);
    try {
      const res = await fetch(`/api/finances/fundings/${funding.id}/submit`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ zeroExpenseReturn, submitNote: submitNote.trim() }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Gagal mengirim laporan.');

      setFundings((prev) => prev.map((item) => (item.id === funding.id ? data.funding : item)));
      resetExpenseForm();
      setZeroExpenseReturn(false);
      setSubmitNote('');
      notify('Laporan pengeluaran dan bukti kuitansi berhasil dikirim ke Bendahara.', 'success');
      router.refresh();
    } catch (err) {
      notify(err.message || 'Terjadi kesalahan saat mengirim laporan.', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
      <PageBreadcrumbs
        items={[
          { label: 'Dashboard Petugas', href: '/consultant/dashboard' },
          { label: 'Pembiayaan Perkara' },
        ]}
        backHref="/consultant/dashboard"
      />

      <div>
        <h1 className="cust-page-title">Pembiayaan Perkara</h1>
        <p className="cust-page-sub">
          Pantau dana pembiayaan perkara yang diterima dari Bendahara, lihat kuitansi penyerahan, dan laporkan setiap pengeluaran beserta kuitansinya.
        </p>
      </div>

      {/* Summary Cards */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: 14 }}>
        <div className="ui-card" style={{ padding: '16px 18px', borderLeft: '4px solid #15803d' }}>
          <div style={{ fontSize: 13, fontWeight: 600, color: '#64748b' }}>Total Dana Diterima</div>
          <div style={{ fontSize: 22, fontWeight: 800, color: '#14532d', marginTop: 4 }}>
            {formatRupiah(summary.totalReceived)}
          </div>
        </div>
        <div className="ui-card" style={{ padding: '16px 18px', borderLeft: '4px solid #1d4ed8' }}>
          <div style={{ fontSize: 13, fontWeight: 600, color: '#64748b' }}>Total Pengeluaran Dilaporkan</div>
          <div style={{ fontSize: 22, fontWeight: 800, color: '#0f172a', marginTop: 4 }}>
            {formatRupiah(summary.totalReported)}
          </div>
        </div>
        <div className="ui-card" style={{ padding: '16px 18px', borderLeft: '4px solid #d97706' }}>
          <div style={{ fontSize: 13, fontWeight: 600, color: '#64748b' }}>Perlu Laporan / Revisi</div>
          <div style={{ fontSize: 22, fontWeight: 800, color: '#b45309', marginTop: 4 }}>
            {summary.needAction} Penyaluran
          </div>
        </div>
      </div>

      {fundings.length === 0 ? (
        <div className="ui-card" style={{ padding: 40, textAlign: 'center', color: '#64748b' }}>
          <Wallet size={36} style={{ margin: '0 auto 10px', opacity: 0.45 }} />
          <div style={{ fontSize: 16, fontWeight: 700, color: '#334155' }}>
            Belum ada dana pembiayaan perkara yang disalurkan kepada Anda.
          </div>
          <div style={{ fontSize: 14, marginTop: 6 }}>
            Ketika Bendahara menyalurkan dana untuk perkara yang Anda tangani, rincian nominal dan bukti kuitansinya akan tampil di halaman ini.
          </div>
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          {fundings.map((f) => {
            const meta = STATUS_META[f.status] || STATUS_META.DISALURKAN;
            const isOpen = selectedId === f.id;
            const canEdit = ['DISALURKAN', 'PERLU_REVISI'].includes(f.status);
            const totalSpent = (f.expenses || []).reduce((s, e) => s + Number(e.amount || 0), 0);
            const difference = Number(f.amount || 0) - totalSpent;
            const remaining = Math.max(0, difference);
            const deficit = difference < 0 ? Math.abs(difference) : 0;

            return (
              <div
                key={f.id}
                className="ui-card"
                style={{
                  padding: 0,
                  overflow: 'hidden',
                  border: `1.5px solid ${f.status === 'PERLU_REVISI' ? '#dc2626' : f.status === 'DISALURKAN' ? '#3b82f6' : '#cbd5e1'}`,
                }}
              >
                <button
                  type="button"
                  onClick={() => {
                    resetExpenseForm();
                    setSelectedId(isOpen ? null : f.id);
                  }}
                  style={{
                    width: '100%',
                    textAlign: 'left',
                    background: isOpen ? '#f8fafc' : '#ffffff',
                    padding: '16px 20px',
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    flexWrap: 'wrap',
                    gap: 12,
                    cursor: 'pointer',
                  }}
                >
                  <div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
                      <span style={{ fontSize: 16.5, fontWeight: 800, color: '#0f172a' }}>
                        {f.case?.code} — {f.case?.title}
                      </span>
                      <span
                        style={{
                          padding: '3px 10px',
                          borderRadius: 999,
                          background: meta.bg,
                          border: `1px solid ${meta.border}`,
                          color: meta.color,
                          fontSize: 12.5,
                          fontWeight: 700,
                        }}
                      >
                        {meta.label}
                      </span>
                    </div>
                    <div style={{ fontSize: 13.5, color: '#475569', marginTop: 4 }}>
                      Tahap: <strong>{f.stageLabel}</strong> · Disalurkan oleh {f.disbursedBy?.name || 'Bendahara'} pada{' '}
                      {new Intl.DateTimeFormat('id-ID', { dateStyle: 'medium' }).format(new Date(f.disbursedAt))}
                    </div>
                  </div>

                  <div style={{ display: 'flex', alignItems: 'center', gap: 18 }}>
                    <div style={{ textAlign: 'right' }}>
                      <div style={{ fontSize: 12, color: '#64748b' }}>Dana Diterima</div>
                      <div style={{ fontSize: 16, fontWeight: 800, color: '#14532d' }}>{formatRupiah(f.amount)}</div>
                    </div>
                    <div style={{ textAlign: 'right' }}>
                      <div style={{ fontSize: 12, color: '#64748b' }}>Pengeluaran</div>
                      <div style={{ fontSize: 15, fontWeight: 700, color: '#1d4ed8' }}>{formatRupiah(totalSpent)}</div>
                    </div>
                    <div style={{ textAlign: 'right' }}>
                      <div style={{ fontSize: 12, color: '#64748b' }}>{deficit > 0 ? 'Kekurangan' : 'Sisa Dana'}</div>
                      <div style={{ fontSize: 15, fontWeight: 800, color: deficit > 0 ? '#b91c1c' : '#0f766e' }}>
                        {formatRupiah(deficit > 0 ? deficit : remaining)}
                      </div>
                    </div>
                  </div>
                </button>

                {isOpen && (
                  <div style={{ padding: '18px 20px', borderTop: '1px solid #e2e8f0', display: 'flex', flexDirection: 'column', gap: 16 }}>
                    {/* Received funding info + receipt from Bendahara */}
                    <div
                      style={{
                        padding: '14px 16px',
                        borderRadius: 10,
                        background: '#f0fdf4',
                        border: '1px solid #bbf7d0',
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                        flexWrap: 'wrap',
                        gap: 12,
                      }}
                    >
                      <div style={{ fontSize: 14, color: '#14532d' }}>
                        <div><strong>Keperluan Dana:</strong> {f.purpose}</div>
                        <div style={{ marginTop: 3 }}>
                          <strong>Nominal Diterima:</strong> {formatRupiah(f.amount)}
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() =>
                          setPreviewReceipt({
                            title: `Kuitansi Pembiayaan dari Bendahara — ${f.case?.code}`,
                            fileUrl: f.receiptUrl,
                            fileName: f.receiptName,
                            mimeType: f.receiptMime,
                          })
                        }
                        style={{
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: 6,
                          padding: '8px 14px',
                          borderRadius: 8,
                          background: '#14532d',
                          color: '#ffffff',
                          fontSize: 13.5,
                          fontWeight: 700,
                          cursor: 'pointer',
                        }}
                      >
                        <Receipt size={16} /> Lihat Kuitansi dari Bendahara
                      </button>
                    </div>

                    {/* Revision alert */}
                    {f.status === 'PERLU_REVISI' && (
                      <div
                        style={{
                          padding: '13px 16px',
                          borderRadius: 10,
                          background: '#fef2f2',
                          border: '1.5px solid #fca5a5',
                          color: '#991b1b',
                          fontSize: 14,
                          display: 'flex',
                          gap: 10,
                          alignItems: 'flex-start',
                        }}
                      >
                        <AlertTriangle size={20} style={{ flexShrink: 0, marginTop: 2 }} />
                        <div>
                          <strong>Catatan Revisi dari Bendahara:</strong>
                          <div style={{ marginTop: 4 }}>{f.verificationNotes}</div>
                        </div>
                      </div>
                    )}

                    {/* Status info when waiting or verified */}
                    {f.status === 'MENUNGGU_VERIFIKASI' && (
                      <div style={{ padding: '12px 16px', borderRadius: 10, background: '#fffbeb', border: '1px solid #fcd34d', color: '#92400e', fontSize: 14, display: 'flex', alignItems: 'center', gap: 9 }}>
                        <Clock size={18} />
                        Laporan pengeluaran Anda sedang diperiksa oleh Bendahara. Perubahan dikunci sementara hingga proses verifikasi selesai.
                      </div>
                    )}

                    {f.status === 'TERVERIFIKASI' && (
                      <div style={{ padding: '12px 16px', borderRadius: 10, background: '#f0fdf4', border: '1px solid #86efac', color: '#14532d', fontSize: 14, display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10 }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 9 }}>
                          <CheckCircle2 size={18} />
                          <span>
                            Laporan telah diverifikasi oleh {f.verifiedBy?.name || 'Bendahara'}.
                            {f.refundAmount > 0 ? ` Sisa dana dikembalikan: ${formatRupiah(f.refundAmount)}.` : ''}
                          </span>
                        </div>
                        {f.refundReceiptUrl && (
                          <button
                            type="button"
                            onClick={() =>
                              setPreviewReceipt({
                                title: `Kuitansi Pengembalian Sisa Dana — ${f.case?.code}`,
                                fileUrl: f.refundReceiptUrl,
                                fileName: f.refundReceiptName || '',
                                mimeType: f.refundReceiptMime || '',
                              })
                            }
                            style={{ display: 'inline-flex', alignItems: 'center', gap: 5, padding: '6px 12px', borderRadius: 8, background: '#14532d', color: '#ffffff', fontSize: 13, fontWeight: 700, cursor: 'pointer' }}
                          >
                            <Eye size={14} /> Kuitansi Pengembalian
                          </button>
                        )}
                      </div>
                    )}

                    {/* Recorded expenses table */}
                    <div>
                      <h3 style={{ margin: '0 0 10px', fontSize: 15.5, fontWeight: 700, color: '#0f172a' }}>
                        Daftar Pengeluaran yang Dicatat ({(f.expenses || []).length})
                      </h3>
                      <div className="ui-table-wrap">
                        <table className="ui-table">
                          <thead>
                            <tr>
                              <th>Tanggal</th>
                              <th>Kategori &amp; Uraian</th>
                              <th style={{ textAlign: 'center' }}>Kuitansi</th>
                              <th style={{ textAlign: 'right' }}>Nominal</th>
                              {canEdit && <th style={{ textAlign: 'center', width: 120 }}>Aksi</th>}
                            </tr>
                          </thead>
                          <tbody>
                            {(f.expenses || []).length === 0 ? (
                              <tr>
                                <td colSpan={canEdit ? 5 : 4} style={{ padding: 20, textAlign: 'center', color: '#64748b' }}>
                                  Belum ada pengeluaran yang dicatat pada penyaluran ini.
                                </td>
                              </tr>
                            ) : (
                              f.expenses.map((exp) => (
                                <tr key={exp.id} style={exp.status === 'PERLU_REVISI' ? { background: '#fef2f2' } : undefined}>
                                  <td style={{ whiteSpace: 'nowrap' }}>
                                    {new Intl.DateTimeFormat('id-ID', { dateStyle: 'medium' }).format(new Date(exp.expenseDate))}
                                  </td>
                                  <td>
                                    <div style={{ fontWeight: 700, color: '#0f172a' }}>{exp.category}</div>
                                    <div style={{ fontSize: 13, color: '#475569' }}>{exp.description}</div>
                                    {exp.status === 'PERLU_REVISI' && (
                                      <div style={{ fontSize: 12.5, color: '#b91c1c', fontWeight: 700, marginTop: 3 }}>
                                        Perlu diperbaiki: {exp.reviewNotes || 'Periksa kembali nominal/kuitansi.'}
                                      </div>
                                    )}
                                  </td>
                                  <td style={{ textAlign: 'center', whiteSpace: 'nowrap' }}>
                                    {exp.receiptUrl ? (
                                      <button
                                        type="button"
                                        onClick={() =>
                                          setPreviewReceipt({
                                            title: `Kuitansi Pengeluaran — ${exp.category}`,
                                            fileUrl: exp.receiptUrl,
                                            fileName: exp.receiptName || '',
                                            mimeType: exp.receiptMime || '',
                                          })
                                        }
                                        style={{ display: 'inline-flex', alignItems: 'center', gap: 5, padding: '5px 10px', borderRadius: 7, border: '1px solid #86efac', background: '#f0fdf4', color: '#14532d', fontSize: 13, fontWeight: 700, cursor: 'pointer' }}
                                      >
                                        <Eye size={14} /> Lihat
                                      </button>
                                    ) : (
                                      '-'
                                    )}
                                  </td>
                                  <td style={{ textAlign: 'right', fontWeight: 700, whiteSpace: 'nowrap' }}>
                                    {formatRupiah(exp.amount)}
                                  </td>
                                  {canEdit && (
                                    <td style={{ textAlign: 'center', whiteSpace: 'nowrap' }}>
                                      <div style={{ display: 'inline-flex', gap: 6 }}>
                                        <button
                                          type="button"
                                          onClick={() => startEditExpense(exp)}
                                          title="Ubah / perbaiki pengeluaran"
                                          style={{ padding: '5px 8px', borderRadius: 7, border: '1px solid #cbd5e1', background: '#ffffff', color: '#0f172a', cursor: 'pointer' }}
                                        >
                                          <Pencil size={14} />
                                        </button>
                                        <button
                                          type="button"
                                          onClick={() => handleDeleteExpense(f.id, exp.id)}
                                          title="Hapus pengeluaran"
                                          style={{ padding: '5px 8px', borderRadius: 7, border: '1px solid #fca5a5', background: '#fef2f2', color: '#b91c1c', cursor: 'pointer' }}
                                        >
                                          <Trash2 size={14} />
                                        </button>
                                      </div>
                                    </td>
                                  )}
                                </tr>
                              ))
                            )}
                          </tbody>
                        </table>
                      </div>
                    </div>

                    {/* Deficit notice */}
                    {deficit > 0 && (
                      <div style={{ padding: '11px 14px', borderRadius: 9, background: '#fffbeb', border: '1px solid #fcd34d', color: '#92400e', fontSize: 13.5 }}>
                        Total pengeluaran melebihi dana yang disalurkan sebesar <strong>{formatRupiah(deficit)}</strong>. Anda tetap dapat mengirim laporan ini; Bendahara akan meninjau untuk penyaluran dana susulan (top-up).
                      </div>
                    )}

                    {/* Add / Edit expense form */}
                    {canEdit && (
                      <form
                        onSubmit={(e) => handleSaveExpense(e, f)}
                        noValidate
                        style={{
                          padding: '16px 18px',
                          borderRadius: 12,
                          background: '#f8fafc',
                          border: '1px solid #cbd5e1',
                          display: 'flex',
                          flexDirection: 'column',
                          gap: 12,
                        }}
                      >
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                          <div style={{ fontSize: 15, fontWeight: 700, color: '#0f172a', display: 'flex', alignItems: 'center', gap: 7 }}>
                            <Plus size={16} /> {editingExpenseId ? 'Perbaiki Rincian Pengeluaran' : 'Tambah Pengeluaran Perkara'}
                          </div>
                          {editingExpenseId && (
                            <button
                              type="button"
                              onClick={resetExpenseForm}
                              style={{ display: 'inline-flex', alignItems: 'center', gap: 4, fontSize: 13, color: '#64748b', background: 'none', cursor: 'pointer' }}
                            >
                              <X size={14} /> Batal Edit
                            </button>
                          )}
                        </div>

                        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: 12 }}>
                          <label style={{ display: 'flex', flexDirection: 'column', gap: 4, fontSize: 13.5, fontWeight: 600 }}>
                            Kategori Pengeluaran
                            <select
                              value={formCategory}
                              onChange={(e) => setFormCategory(e.target.value)}
                              style={{ padding: '9px 11px', borderRadius: 8, border: '1.5px solid #94a3b8', fontSize: 14, background: '#ffffff' }}
                            >
                              {EXPENSE_CATEGORIES.map((cat) => (
                                <option key={cat} value={cat}>{cat}</option>
                              ))}
                            </select>
                          </label>

                          <label style={{ display: 'flex', flexDirection: 'column', gap: 4, fontSize: 13.5, fontWeight: 600 }}>
                            Tanggal Pengeluaran
                            <input
                              type="date"
                              value={formDate}
                              onChange={(e) => setFormDate(e.target.value)}
                              style={{ padding: '9px 11px', borderRadius: 8, border: '1.5px solid #94a3b8', fontSize: 14, background: '#ffffff' }}
                            />
                          </label>

                          <label style={{ display: 'flex', flexDirection: 'column', gap: 4, fontSize: 13.5, fontWeight: 600 }}>
                            Nominal Pengeluaran (Rp)
                            <input
                              type="text"
                              inputMode="numeric"
                              placeholder="Contoh: 250.000"
                              value={formatNominalInput(formAmount)}
                              onChange={(e) => setFormAmount(parseNominalDigits(e.target.value))}
                              style={{ padding: '9px 11px', borderRadius: 8, border: '1.5px solid #94a3b8', fontSize: 14, fontWeight: 700, background: '#ffffff' }}
                            />
                          </label>
                        </div>

                        <label style={{ display: 'flex', flexDirection: 'column', gap: 4, fontSize: 13.5, fontWeight: 600 }}>
                          Uraian Pengeluaran
                          <input
                            type="text"
                            placeholder="Contoh: Biaya transportasi sidang pertama di Pengadilan Negeri"
                            value={formDesc}
                            onChange={(e) => setFormDesc(filterSafeTextInput(e.target.value, notify))}
                            style={{ padding: '9px 11px', borderRadius: 8, border: '1.5px solid #94a3b8', fontSize: 14, background: '#ffffff' }}
                          />
                        </label>

                        <label style={{ display: 'flex', flexDirection: 'column', gap: 5, fontSize: 13.5, fontWeight: 600 }}>
                          {editingExpenseId
                            ? 'Ganti Bukti Kuitansi (Opsional jika tidak berubah)'
                            : 'Unggah Bukti Kuitansi Pengeluaran (Wajib)'}
                          <div
                            style={{
                              border: `1.5px dashed ${formReceipt ? '#16a34a' : '#b45309'}`,
                              borderRadius: 10,
                              padding: '10px 14px',
                              background: formReceipt ? '#f0fdf4' : '#ffffff',
                              display: 'flex',
                              flexDirection: 'column',
                              gap: 4,
                            }}
                          >
                            <input
                              type="file"
                              accept=".jpg,.jpeg,.png,.webp,.pdf"
                              onChange={(e) => setFormReceipt(e.target.files?.[0] || null)}
                              style={{ fontSize: 13.5 }}
                            />
                            <span style={{ fontSize: 12.5, color: formReceipt ? '#166534' : '#64748b', display: 'flex', alignItems: 'center', gap: 6 }}>
                              <Upload size={13} />
                              {formReceipt
                                ? `${formReceipt.name} (${Math.max(1, Math.round(formReceipt.size / 1024))} KB)`
                                : 'Format JPG, PNG, WEBP, atau PDF (maksimal 5 MB).'}
                            </span>
                          </div>
                        </label>

                        <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
                          <button
                            type="submit"
                            disabled={savingExpense}
                            style={{
                              display: 'inline-flex',
                              alignItems: 'center',
                              gap: 7,
                              padding: '9px 18px',
                              borderRadius: 8,
                              background: '#1d4ed8',
                              color: '#ffffff',
                              fontSize: 14,
                              fontWeight: 700,
                              cursor: savingExpense ? 'wait' : 'pointer',
                            }}
                          >
                            <Plus size={15} /> {savingExpense ? 'Menyimpan...' : editingExpenseId ? 'Simpan Perubahan' : 'Simpan Pengeluaran'}
                          </button>
                        </div>
                      </form>
                    )}

                    {/* Submit report panel */}
                    {canEdit && (
                      <div
                        style={{
                          padding: '14px 18px',
                          borderRadius: 12,
                          background: '#f0fdf4',
                          border: '1px solid #86efac',
                          display: 'flex',
                          flexDirection: 'column',
                          gap: 10,
                        }}
                      >
                        {(f.expenses || []).length === 0 && (
                          <label style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 14, color: '#14532d', fontWeight: 600, cursor: 'pointer' }}>
                            <input
                              type="checkbox"
                              checked={zeroExpenseReturn}
                              onChange={(e) => setZeroExpenseReturn(e.target.checked)}
                              style={{ width: 17, height: 17 }}
                            />
                            Tidak ada pengeluaran (seluruh dana sebesar {formatRupiah(f.amount)} akan dikembalikan ke Bendahara)
                          </label>
                        )}

                        <input
                          type="text"
                          placeholder="Catatan pengantar untuk Bendahara (opsional)..."
                          value={submitNote}
                          onChange={(e) => setSubmitNote(filterSafeTextInput(e.target.value, notify))}
                          style={{ padding: '9px 12px', borderRadius: 8, border: '1px solid #86efac', background: '#ffffff', fontSize: 14 }}
                        />

                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10 }}>
                          <div style={{ fontSize: 14, color: '#14532d' }}>
                            {deficit > 0 ? (
                              <>Kekurangan Dana: <strong style={{ color: '#b91c1c' }}>{formatRupiah(deficit)}</strong></>
                            ) : (
                              <>Sisa Dana Dikembalikan: <strong>{formatRupiah(remaining)}</strong></>
                            )}
                          </div>
                          <button
                            type="button"
                            disabled={submitting}
                            onClick={() => handleSubmitReport(f)}
                            style={{
                              display: 'inline-flex',
                              alignItems: 'center',
                              gap: 7,
                              padding: '10px 20px',
                              borderRadius: 9,
                              background: '#14532d',
                              color: '#ffffff',
                              fontSize: 14.5,
                              fontWeight: 700,
                              cursor: submitting ? 'wait' : 'pointer',
                            }}
                          >
                            <Send size={16} /> {submitting ? 'Mengirim...' : 'Kirim Laporan & Kuitansi ke Bendahara'}
                          </button>
                        </div>
                      </div>
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      <ReceiptPreviewModal
        open={Boolean(previewReceipt)}
        onClose={() => setPreviewReceipt(null)}
        title={previewReceipt?.title}
        fileUrl={previewReceipt?.fileUrl}
        fileName={previewReceipt?.fileName}
        mimeType={previewReceipt?.mimeType}
      />
    </div>
  );
}
