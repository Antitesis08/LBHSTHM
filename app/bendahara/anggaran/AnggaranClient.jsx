'use client';

import { useState, useEffect } from 'react';
import { createPortal } from 'react-dom';
import {
  DollarSign,
  Plus,
  FileText,
  X,
  UserCheck,
  Receipt,
  Save,
} from 'lucide-react';
import GroupedCaseAccordion from '../../../src/components/GroupedCaseAccordion';
import PageBreadcrumbs from '../../../src/components/PageBreadcrumbs';
import { showToast } from '../../../src/components/GlobalToast';
import { filterSafeTextInput, validateSafeText, showValidationAlert } from '../../../lib/inputSanitizer';

const formatNominalInput = (raw) => {
  const digits = String(raw || '').replace(/\D/g, '');
  if (!digits) return '';
  return digits.replace(/\B(?=(\d{3})+(?!\d))/g, '.');
};
const parseNominalDigits = (val) => String(val || '').replace(/\D/g, '');

const EXPENSE_CATEGORIES = [
  'Transport & Akomodasi Sidang',
  'Panjar Biaya Perkara Pengadilan',
  'Pengiriman Berkas / Pos Kilat / Somasi',
  'Penggandaan Berkas & Meterai Dokumen',
  'Biaya Saksi & Keterangan Ahli',
  'Operasional Mediasi Luar Pengadilan',
];

const formatRupiah = (val) =>
  new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    maximumFractionDigits: 0,
  }).format(val || 0);

export default function AnggaranClient({ initialCases = [] }) {
  const [cases, setCases] = useState(initialCases);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [inlineFormCaseId, setInlineFormCaseId] = useState(null);
  const [submitting, setSubmitting] = useState(false);

  const [formData, setFormData] = useState({
    caseId: '',
    amount: '',
    category: EXPENSE_CATEGORIES[0],
    description: '',
    receiptUrl: '',
  });

  const notify = (text, type = 'info') => {
    showToast(text, type, 4500);
  };

  useEffect(() => {
    if (!isModalOpen) return;
    const onKey = (e) => {
      if (e.key === 'Escape') setIsModalOpen(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [isModalOpen]);

  const totalOperationalCost = cases.reduce((acc, c) => {
    const caseTotal = (c.expenses || []).reduce((sub, e) => sub + e.amount, 0);
    return acc + caseTotal;
  }, 0);

  const unbudgetedCount = cases.filter(
    (c) => ['DITUGASKAN', 'PROSES'].includes(c.status) && (!c.expenses || c.expenses.length === 0)
  ).length;

  const openGlobalExpenseModal = () => {
    setInlineFormCaseId(null);
    setFormData({
      caseId: '',
      amount: '',
      category: EXPENSE_CATEGORIES[0],
      description: '',
      receiptUrl: '',
    });
    setIsModalOpen(true);
  };

  const openInlineExpenseForm = (c) => {
    if (inlineFormCaseId === c.id) {
      setInlineFormCaseId(null);
      return;
    }
    setFormData({
      caseId: c.id,
      amount: '',
      category: EXPENSE_CATEGORIES[0],
      description: '',
      receiptUrl: '',
    });
    setInlineFormCaseId(c.id);
  };

  const handleAddExpense = async (e, overrideCaseId = null) => {
    e.preventDefault();
    const targetCaseId = overrideCaseId || formData.caseId;
    if (!targetCaseId) {
      const msg = 'Silakan pilih perkara terkait terlebih dahulu.';
      showValidationAlert(msg);
      notify(msg, 'error');
      return;
    }
    const numericAmount = Number(parseNominalDigits(formData.amount));
    if (!numericAmount || numericAmount < 1000) {
      const msg = 'Nominal biaya operasional masih kurang dari syarat minimal Rp 1.000.';
      showValidationAlert(msg);
      notify(msg, 'error');
      return;
    }
    const descErr = validateSafeText(formData.description, {
      label: 'Uraian keperluan operasional',
      minLength: 10,
    });
    if (descErr) {
      showValidationAlert(descErr);
      notify(descErr, 'error');
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch('/api/finances/cases', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...formData, caseId: targetCaseId, amount: numericAmount }),
      });
      const data = await res.json();

      if (!res.ok) {
        throw new Error(data.error || 'Gagal menambahkan biaya operasional.');
      }

      setCases((prev) =>
        prev.map((c) => {
          if (c.id === targetCaseId) {
            return {
              ...c,
              expenses: [data.expense, ...(c.expenses || [])],
            };
          }
          return c;
        })
      );

      setIsModalOpen(false);
      setInlineFormCaseId(null);
      setFormData({
        caseId: '',
        amount: '',
        category: EXPENSE_CATEGORIES[0],
        description: '',
        receiptUrl: '',
      });
      window.dispatchEvent(new Event('lbh:refresh-badges'));
      notify('Biaya operasional perkara berhasil dicatat dan disinkronkan ke Buku Kas!', 'success');
    } catch (err) {
      notify(err.message, 'error');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
      <PageBreadcrumbs
        items={[
          { label: 'Ikhtisar Keuangan', href: '/bendahara/dashboard' },
          { label: 'Anggaran Biaya Operasional Perkara' },
        ]}
        backHref="/bendahara/dashboard"
      />

      {/* Clean Header */}
      <div className="cust-header-row">
        <div>
          <h1 className="cust-page-title">Anggaran Biaya Operasional Perkara</h1>
          <p className="cust-page-sub">
            Monitoring dan alokasi dana bantuan hukum cuma-cuma (pro bono) bersumber dari DIPA &amp; Hibah STHM.
          </p>
        </div>

        <button
          type="button"
          onClick={openGlobalExpenseModal}
          className="btn-primary"
        >
          <Plus size={16} /> Catat Biaya Perkara
        </button>
      </div>

      {/* Compact Mini Stats Strip (Label on Top, Number Below) */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))',
          gap: 12,
        }}
      >
        <div className="ui-card" style={{ padding: '14px 16px', display: 'flex', flexDirection: 'column', gap: 4 }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', fontSize: 'var(--fs-xs)', fontWeight: 600, color: 'var(--txt-muted)' }}>
            <span>Total Realisasi Biaya Kasus</span>
            <DollarSign size={15} color="#B6914B" />
          </div>
          <div style={{ fontSize: 'var(--fs-xl)', fontWeight: 700, color: 'var(--txt-primary)', fontVariantNumeric: 'tabular-nums' }}>
            {formatRupiah(totalOperationalCost)}
          </div>
        </div>

        <div className="ui-card" style={{ padding: '14px 16px', display: 'flex', flexDirection: 'column', gap: 4 }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', fontSize: 'var(--fs-xs)', fontWeight: 600, color: 'var(--txt-muted)' }}>
            <span>Jumlah Perkara Terdaftar</span>
            <FileText size={15} color="var(--forest-deep)" />
          </div>
          <div style={{ fontSize: 'var(--fs-xl)', fontWeight: 700, color: 'var(--txt-primary)', fontVariantNumeric: 'tabular-nums' }}>
            {cases.length} Perkara
          </div>
        </div>

        <div className="ui-card" style={{ padding: '14px 16px', display: 'flex', flexDirection: 'column', gap: 4 }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', fontSize: 'var(--fs-xs)', fontWeight: 600, color: 'var(--txt-muted)' }}>
            <span>Belum Ada Alokasi Biaya</span>
            <Receipt size={15} color={unbudgetedCount > 0 ? '#991B1B' : '#15803D'} />
          </div>
          <div
            style={{
              fontSize: 'var(--fs-xl)',
              fontWeight: 700,
              color: unbudgetedCount > 0 ? '#991B1B' : '#166534',
              fontVariantNumeric: 'tabular-nums',
            }}
          >
            {unbudgetedCount} Perkara
          </div>
        </div>
      </div>

      {/* Case List with Operational Expenses — Standard Filter Bar + Per-Client Tables */}
      <GroupedCaseAccordion
        cases={cases}
        groupByUser={true}
        enableFilters={true}
        pendingMode="BENDAHARA"
        emptyMessage="Tidak ada perkara yang sesuai filter."
        renderRightSummary={(c) => {
          const total = (c.expenses || []).reduce((sum, e) => sum + e.amount, 0);
          return formatRupiah(total);
        }}
        renderDetail={(c) => {
          const caseExpenses = c.expenses || [];
          const caseTotal = caseExpenses.reduce((sum, e) => sum + e.amount, 0);
          const isInlineOpen = inlineFormCaseId === c.id;

          return (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
              {/* Top Action Bar inside Drawer */}
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
                <span style={{ fontSize: 'var(--fs-xs)', fontWeight: 600, color: 'var(--txt-muted)' }}>
                  Rincian Realisasi Biaya Operasional Perkara
                </span>
                <button
                  type="button"
                  onClick={() => openInlineExpenseForm(c)}
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: 6,
                    padding: '8px 14px',
                    borderRadius: 8,
                    fontSize: 'var(--fs-xs)',
                    fontWeight: 600,
                    cursor: 'pointer',
                    background: isInlineOpen ? '#FFFFFF' : 'var(--forest-deep)',
                    color: isInlineOpen ? 'var(--ink)' : 'var(--cream-text)',
                    border: `1px solid ${isInlineOpen ? 'var(--card-border)' : 'var(--forest-deep)'}`,
                  }}
                >
                  {isInlineOpen ? <X size={14} /> : <Plus size={14} />}
                  {isInlineOpen ? 'Tutup Form' : 'Catat Biaya'}
                </button>
              </div>

              {/* 2-Column Highlight Card */}
              <div
                className="ui-card"
                style={{
                  padding: '14px 16px',
                  display: 'grid',
                  gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
                  gap: 14,
                }}
              >
                <div>
                  <div style={{ fontSize: 'var(--fs-xs)', fontWeight: 600, color: 'var(--txt-muted)', display: 'flex', alignItems: 'center', gap: 5, marginBottom: 4 }}>
                    <UserCheck size={13} /> Petugas Pembimbing
                  </div>
                  <div style={{ fontSize: 'var(--fs-sm)', fontWeight: 600, color: 'var(--txt-primary)' }}>
                    {c.consultant?.user?.name || 'Belum ditugaskan'}
                  </div>
                </div>

                <div>
                  <div style={{ fontSize: 'var(--fs-xs)', fontWeight: 600, color: 'var(--txt-muted)', display: 'flex', alignItems: 'center', gap: 5, marginBottom: 4 }}>
                    <DollarSign size={13} /> Total Alokasi Biaya
                  </div>
                  <div style={{ fontSize: 'var(--fs-md)', fontWeight: 700, color: caseTotal > 0 ? '#991B1B' : 'var(--ink)', fontVariantNumeric: 'tabular-nums' }}>
                    {formatRupiah(caseTotal)}
                  </div>
                </div>
              </div>

              {/* Inline Add Expense Form (No Nested Modal!) */}
              {isInlineOpen && (
                <form
                  onSubmit={(e) => handleAddExpense(e, c.id)}
                  noValidate
                  className="ui-card"
                  style={{
                    padding: '16px 18px',
                    background: '#FBF8F3',
                    borderColor: 'var(--forest-deep)',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: 12,
                  }}
                >
                  <div style={{ fontSize: 'var(--fs-base)', fontWeight: 700, color: 'var(--txt-brand)', display: 'flex', alignItems: 'center', gap: 7 }}>
                    <Plus size={16} /> Catat Biaya Operasional — {c.code}
                  </div>

                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: 12 }}>
                    <label style={{ display: 'flex', flexDirection: 'column', gap: 5, fontSize: 'var(--fs-xs)', fontWeight: 600, color: 'var(--txt-primary)' }}>
                      Kategori Pengeluaran
                      <select
                        value={formData.category}
                        onChange={(e) => setFormData({ ...formData, category: e.target.value })}
                        required
                        style={{
                          padding: '9px 11px',
                          borderRadius: 8,
                          border: '1.5px solid var(--card-border)',
                          fontSize: 'var(--fs-sm)',
                          background: '#FFFFFF',
                          color: 'var(--txt-primary)',
                        }}
                      >
                        {EXPENSE_CATEGORIES.map((cat) => (
                          <option key={cat} value={cat}>
                            {cat}
                          </option>
                        ))}
                      </select>
                    </label>

                    <label style={{ display: 'flex', flexDirection: 'column', gap: 5, fontSize: 'var(--fs-xs)', fontWeight: 600, color: 'var(--txt-primary)' }}>
                      Nominal Biaya (Rp) — cth: 150.000
                      <input
                        type="text"
                        inputMode="numeric"
                        placeholder="150.000"
                        value={formatNominalInput(formData.amount)}
                        onChange={(e) => setFormData({ ...formData, amount: parseNominalDigits(e.target.value) })}
                        required
                        style={{
                          padding: '9px 11px',
                          borderRadius: 8,
                          border: '1.5px solid var(--card-border)',
                          fontSize: 'var(--fs-sm)',
                          background: '#FFFFFF',
                          color: 'var(--txt-primary)',
                          fontVariantNumeric: 'tabular-nums',
                        }}
                      />
                    </label>
                  </div>

                  <label style={{ display: 'flex', flexDirection: 'column', gap: 5, fontSize: 'var(--fs-xs)', fontWeight: 600, color: 'var(--txt-primary)' }}>
                    Uraian Keperluan Operasional
                    <textarea
                      rows={3}
                      placeholder="Contoh: Tiket KRL dan transport petugas menghadiri sidang pembacaan gugatan di PN Jaktim."
                      value={formData.description}
                      onChange={(e) =>
                        setFormData({
                          ...formData,
                          description: filterSafeTextInput(e.target.value, (m) => notify(m, 'error')),
                        })
                      }
                      required
                      style={{
                        padding: '9px 11px',
                        borderRadius: 8,
                        border: '1.5px solid var(--card-border)',
                        fontSize: 'var(--fs-sm)',
                        background: '#FFFFFF',
                        color: 'var(--txt-primary)',
                        lineHeight: 1.5,
                        resize: 'vertical',
                      }}
                    />
                    <span
                      style={{
                        fontSize: 'var(--fs-xs)',
                        fontWeight: 600,
                        color: formData.description.trim().length < 10 ? '#991B1B' : '#166534',
                      }}
                    >
                      Minimal 10 karakter ({formData.description.trim().length} karakter) · Huruf, angka, titik (.), koma (,).
                    </span>
                  </label>

                  <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8 }}>
                    <button
                      type="button"
                      onClick={() => setInlineFormCaseId(null)}
                      style={{
                        padding: '8px 14px',
                        borderRadius: 7,
                        border: '1px solid var(--card-border)',
                        background: '#FFFFFF',
                        color: 'var(--txt-secondary)',
                        fontSize: 'var(--fs-xs)',
                        fontWeight: 600,
                        cursor: 'pointer',
                      }}
                    >
                      Batal
                    </button>
                    <button
                      type="submit"
                      disabled={submitting}
                      style={{
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: 6,
                        padding: '8px 16px',
                        borderRadius: 7,
                        border: '1px solid var(--forest-deep)',
                        background: 'var(--forest-deep)',
                        color: 'var(--txt-on-dark)',
                        fontSize: 'var(--fs-xs)',
                        fontWeight: 600,
                        opacity: submitting ? 0.65 : 1,
                        cursor: submitting ? 'not-allowed' : 'pointer',
                      }}
                    >
                      <Save size={14} />
                      {submitting ? 'Menyimpan...' : 'Simpan Biaya'}
                    </button>
                  </div>
                </form>
              )}

              {/* Numbered Expense History Table */}
              <div className="ui-card" style={{ overflow: 'hidden' }}>
                <div style={{ padding: '12px 16px', borderBottom: '1px solid var(--card-border)', background: '#FBF8F3', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <h4 style={{ margin: 0, fontSize: 'var(--fs-sm)', fontWeight: 700, color: 'var(--txt-primary)' }}>
                    Riwayat Pengeluaran Operasional ({caseExpenses.length})
                  </h4>
                </div>

                {caseExpenses.length === 0 ? (
                  <div style={{ padding: '24px 16px', textAlign: 'center', fontSize: 'var(--fs-sm)', color: 'var(--txt-muted)' }}>
                    Belum ada catatan pengeluaran operasional untuk perkara ini.
                  </div>
                ) : (
                  <div className="ui-table-wrap">
                    <table className="ui-table">
                      <thead>
                        <tr>
                          <th className="ui-table-num" style={{ color: 'var(--txt-on-dark)' }}>No</th>
                          <th>Kategori</th>
                          <th>Uraian</th>
                          <th style={{ textAlign: 'right' }}>Nominal</th>
                          <th style={{ textAlign: 'right' }}>Tanggal</th>
                        </tr>
                      </thead>
                      <tbody>
                        {caseExpenses.map((exp, idx) => (
                          <tr key={exp.id}>
                            <td className="ui-table-num">{idx + 1}</td>
                            <td style={{ fontWeight: 600, color: 'var(--txt-primary)', fontSize: 'var(--fs-xs)' }}>{exp.category}</td>
                            <td style={{ color: 'var(--txt-secondary)', fontSize: 'var(--fs-xs)' }}>{exp.description}</td>
                            <td style={{ fontWeight: 700, color: 'var(--txt-danger)', textAlign: 'right', whiteSpace: 'nowrap', fontVariantNumeric: 'tabular-nums' }}>
                              {formatRupiah(exp.amount)}
                            </td>
                            <td style={{ color: 'var(--txt-muted)', textAlign: 'right', whiteSpace: 'nowrap', fontSize: 'var(--fs-xs)', fontVariantNumeric: 'tabular-nums' }}>
                              {new Date(exp.createdAt).toLocaleDateString('id-ID')}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            </div>
          );
        }}
      />

      {/* Forest Cream Global Modal (+ Catat Biaya Perkara from Header) */}
      {isModalOpen &&
        typeof document !== 'undefined' &&
        createPortal(
          <div
            onMouseDown={(e) => {
              if (e.target === e.currentTarget) setIsModalOpen(false);
            }}
            style={{
              position: 'fixed',
              inset: 0,
              background: 'rgba(15, 42, 36, 0.52)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              padding: 20,
              zIndex: 980,
            }}
          >
            <div
              role="dialog"
              aria-modal="true"
              aria-label="Catat Biaya Operasional Perkara"
              style={{
                background: '#FCF9F4',
                borderRadius: 14,
                maxWidth: 540,
                width: '100%',
                overflow: 'hidden',
                border: '1.5px solid #C8BBAE',
                boxShadow: '0 24px 48px rgba(15, 42, 36, 0.28)',
              }}
            >
              <div
                style={{
                  background: '#1F4E42',
                  color: 'var(--txt-on-dark)',
                  padding: '16px 20px',
                  borderBottom: '2px solid #D8C28A',
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  gap: 12,
                }}
              >
                <div>
                  <h3 style={{ margin: 0, fontSize: 'var(--fs-md)', fontWeight: 700, color: 'var(--txt-on-dark)' }}>
                    Catat Biaya Operasional Perkara
                  </h3>
                  <div style={{ fontSize: 'var(--fs-xs)', color: 'var(--txt-on-dark-muted)', marginTop: 2 }}>
                    Biaya langsung disinkronkan ke Buku Kas Umum LKBH
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="ui-case-drawer-close"
                  aria-label="Tutup modal"
                >
                  <X size={18} />
                </button>
              </div>

              <form onSubmit={(e) => handleAddExpense(e)} noValidate style={{ padding: 20, display: 'flex', flexDirection: 'column', gap: 14 }}>
                <label style={{ display: 'flex', flexDirection: 'column', gap: 5, fontSize: 'var(--fs-xs)', fontWeight: 600, color: 'var(--txt-primary)' }}>
                  Perkara Terkait
                  <select
                    value={formData.caseId}
                    onChange={(e) => setFormData({ ...formData, caseId: e.target.value })}
                    required
                    style={{
                      width: '100%',
                      padding: '9px 11px',
                      borderRadius: 8,
                      border: '1.5px solid #C8BBAE',
                      fontSize: 'var(--fs-sm)',
                      background: '#FFFFFF',
                      color: 'var(--txt-primary)',
                    }}
                  >
                    <option value="">-- Pilih Perkara --</option>
                    {cases.map((c) => (
                      <option key={c.id} value={c.id}>
                        [{c.code}] {c.title} - {c.client.name}
                      </option>
                    ))}
                  </select>
                </label>

                <label style={{ display: 'flex', flexDirection: 'column', gap: 5, fontSize: 'var(--fs-xs)', fontWeight: 600, color: 'var(--txt-primary)' }}>
                  Kategori Pengeluaran
                  <select
                    value={formData.category}
                    onChange={(e) => setFormData({ ...formData, category: e.target.value })}
                    required
                    style={{
                      width: '100%',
                      padding: '9px 11px',
                      borderRadius: 8,
                      border: '1.5px solid #C8BBAE',
                      fontSize: 'var(--fs-sm)',
                      background: '#FFFFFF',
                      color: 'var(--txt-primary)',
                    }}
                  >
                    {EXPENSE_CATEGORIES.map((cat) => (
                      <option key={cat} value={cat}>
                        {cat}
                      </option>
                    ))}
                  </select>
                </label>

                <label style={{ display: 'flex', flexDirection: 'column', gap: 5, fontSize: 'var(--fs-xs)', fontWeight: 600, color: 'var(--txt-primary)' }}>
                  Nominal Biaya (Rp)
                  <span style={{ fontSize: 'var(--fs-xs)', fontWeight: 400, color: 'var(--txt-muted)' }}>
                    Contoh: <strong>150.000</strong>
                  </span>
                  <input
                    type="text"
                    inputMode="numeric"
                    placeholder="Nominal Biaya (Rp)"
                    value={formatNominalInput(formData.amount)}
                    onChange={(e) => setFormData({ ...formData, amount: parseNominalDigits(e.target.value) })}
                    required
                    style={{
                      width: '100%',
                      padding: '9px 11px',
                      borderRadius: 8,
                      border: '1.5px solid #C8BBAE',
                      fontSize: 'var(--fs-sm)',
                      background: '#FFFFFF',
                      color: 'var(--txt-primary)',
                      fontVariantNumeric: 'tabular-nums',
                    }}
                  />
                </label>

                <label style={{ display: 'flex', flexDirection: 'column', gap: 5, fontSize: 'var(--fs-xs)', fontWeight: 600, color: 'var(--txt-primary)' }}>
                  Uraian Keperluan Operasional
                  <textarea
                    rows={3}
                    placeholder="Contoh: Tiket KRL dan transport petugas menghadiri sidang pembacaan gugatan di PN Jaktim."
                    value={formData.description}
                    onChange={(e) =>
                      setFormData({
                        ...formData,
                        description: filterSafeTextInput(e.target.value, (m) => notify(m, 'error')),
                      })
                    }
                    required
                    style={{
                      width: '100%',
                      padding: '9px 11px',
                      borderRadius: 8,
                      border: '1.5px solid #C8BBAE',
                      fontSize: 'var(--fs-sm)',
                      background: '#FFFFFF',
                      color: 'var(--txt-primary)',
                      lineHeight: 1.5,
                      resize: 'vertical',
                    }}
                  />
                  <span
                    style={{
                      fontSize: 'var(--fs-xs)',
                      fontWeight: 600,
                      color: formData.description.trim().length < 10 ? '#991B1B' : '#166534',
                    }}
                  >
                    Minimal 10 karakter ({formData.description.trim().length} karakter) · Hanya huruf, angka, titik (.), dan koma (,).
                  </span>
                </label>

                <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10, marginTop: 4 }}>
                  <button
                    type="button"
                    onClick={() => setIsModalOpen(false)}
                    style={{
                      padding: '9px 15px',
                      borderRadius: 8,
                      border: '1px solid #C8BBAE',
                      background: '#FFFFFF',
                      color: 'var(--txt-secondary)',
                      fontSize: 'var(--fs-sm)',
                      fontWeight: 600,
                      cursor: 'pointer',
                    }}
                  >
                    Batal
                  </button>
                  <button
                    type="submit"
                    disabled={submitting}
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: 6,
                      padding: '9px 18px',
                      borderRadius: 8,
                      border: '1px solid #1F4E42',
                      background: '#1F4E42',
                      color: 'var(--txt-on-dark)',
                      fontSize: 'var(--fs-sm)',
                      fontWeight: 600,
                      opacity: submitting ? 0.65 : 1,
                      cursor: submitting ? 'not-allowed' : 'pointer',
                    }}
                  >
                    <Save size={15} />
                    {submitting ? 'Menyimpan...' : 'Simpan Biaya'}
                  </button>
                </div>
              </form>
            </div>
          </div>,
          document.body
        )}
    </div>
  );
}
