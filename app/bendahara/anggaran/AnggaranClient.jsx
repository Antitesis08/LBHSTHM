'use client';

import { useState } from 'react';
import {
  DollarSign,
  Plus,
  Search,
  Filter,
  Receipt,
  FileText,
  AlertCircle,
  CheckCircle2,
  Calendar,
  X,
  CreditCard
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

export default function AnggaranClient({ initialCases }) {
  const [cases, setCases] = useState(initialCases);
  const [search, setSearch] = useState('');
  const [selectedCase, setSelectedCase] = useState(null);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [feedback, setFeedback] = useState({ type: '', text: '' });

  const [formData, setFormData] = useState({
    caseId: '',
    amount: '',
    category: 'Transport & Akomodasi Sidang',
    description: '',
    receiptUrl: ''
  });

  const categories = [
    'Transport & Akomodasi Sidang',
    'Panjar Biaya Perkara Pengadilan',
    'Pengiriman Berkas / Pos Kilat / Somasi',
    'Penggandaan Berkas & Meterai Dokumen',
    'Biaya Saksi & Keterangan Ahli',
    'Operasional Mediasi Luar Pengadilan'
  ];

  const notify = (text, type = 'info') => {
    showToast(text, type, 4500);
  };

  const filteredCases = cases.filter(
    (c) =>
      c.code.toLowerCase().includes(search.toLowerCase()) ||
      c.title.toLowerCase().includes(search.toLowerCase()) ||
      c.client.name.toLowerCase().includes(search.toLowerCase())
  );

  const totalOperationalCost = cases.reduce((acc, c) => {
    const caseTotal = (c.expenses || []).reduce((sub, e) => sub + e.amount, 0);
    return acc + caseTotal;
  }, 0);

  const openExpenseModal = (c) => {
    setSelectedCase(c);
    setFormData({
      caseId: c ? c.id : '',
      amount: '',
      category: 'Transport & Akomodasi Sidang',
      description: '',
      receiptUrl: ''
    });
    setIsModalOpen(true);
  };

  const handleAddExpense = async (e) => {
    e.preventDefault();
    if (!formData.caseId) {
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
        body: JSON.stringify({ ...formData, amount: numericAmount })
      });
      const data = await res.json();

      if (!res.ok) {
        throw new Error(data.error || 'Gagal menambahkan biaya operasional.');
      }

      // Update local state
      setCases((prev) =>
        prev.map((c) => {
          if (c.id === formData.caseId) {
            return {
              ...c,
              expenses: [data.expense, ...(c.expenses || [])]
            };
          }
          return c;
        })
      );

      setIsModalOpen(false);
      window.dispatchEvent(new Event('lbh:refresh-badges'));
      notify('Biaya operasional perkara berhasil dicatat dan disinkronkan ke Buku Kas!', 'success');
    } catch (err) {
      notify(err.message, 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const formatRupiah = (val) =>
    new Intl.NumberFormat('id-ID', {
      style: 'currency',
      currency: 'IDR',
      maximumFractionDigits: 0
    }).format(val || 0);

  return (
    <div style={{ maxWidth: 1100, margin: '0 auto', padding: '24px 20px 80px' }}>
      <PageBreadcrumbs
        items={[
          { label: 'Ikhtisar Keuangan', href: '/bendahara/dashboard' },
          { label: 'Anggaran Biaya Operasional Perkara' },
        ]}
        backHref="/bendahara/dashboard"
      />
      {/* Header */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 24, flexWrap: 'wrap', gap: 16 }}>
        <div>
          <span style={{ fontSize: 13, fontWeight: 600, color: 'var(--olive)' }}>
            Lampiran F · AD/ART LKBH STHM
          </span>
          <h1 style={{ fontSize: 26, fontWeight: 600, margin: '6px 0 4px', fontFamily: 'Space Grotesk, sans-serif', color: 'var(--ink)', letterSpacing: '-0.02em' }}>
            Anggaran Biaya Operasional Perkara
          </h1>
          <p style={{ margin: 0, color: 'var(--muted)', fontSize: 14 }}>
            Monitoring dan alokasi dana bantuan hukum cuma-cuma (pro bono) bersumber dari DIPA &amp; Hibah STHM.
          </p>
        </div>

        <button
          onClick={() => openExpenseModal(null)}
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: 8,
            backgroundColor: 'var(--olive, #3b4a2e)',
            color: '#fff',
            border: 'none',
            padding: '10px 18px',
            borderRadius: 8,
            fontSize: 14,
            fontWeight: 600,
            cursor: 'pointer'
          }}
        >
          <Plus size={16} /> Catat Biaya Perkara
        </button>
      </div>

      {feedback.text && (
        <div
          style={{
            padding: '12px 16px',
            borderRadius: 8,
            marginBottom: 20,
            display: 'flex',
            alignItems: 'center',
            gap: 10,
            backgroundColor: feedback.type === 'error' ? '#fef2f2' : '#f0fdf4',
            color: feedback.type === 'error' ? '#991b1b' : '#166534',
            border: `1px solid ${feedback.type === 'error' ? '#fecaca' : '#bbf7d0'}`
          }}
        >
          {feedback.type === 'error' ? <AlertCircle size={18} /> : <CheckCircle2 size={18} />}
          <span style={{ fontSize: 13 }}>{feedback.text}</span>
        </div>
      )}

      {/* Metric Card */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', gap: 16, marginBottom: 24 }}>
        <div style={{ background: '#fff', border: '1px solid var(--line)', borderRadius: 12, padding: 20 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span style={{ fontSize: 13, color: 'var(--muted)', fontWeight: 500 }}>Total Realisasi Biaya Kasus</span>
            <DollarSign size={18} strokeWidth={1.75} color="var(--gold)" />
          </div>
          <div style={{ fontFamily: 'Space Grotesk, sans-serif', fontSize: 26, fontWeight: 600, marginTop: 8, color: 'var(--ink)', fontVariantNumeric: 'tabular-nums' }}>
            {formatRupiah(totalOperationalCost)}
          </div>
          <div style={{ fontSize: 12, color: 'var(--olive)', marginTop: 4 }}>
            Disalurkan untuk advokasi non-profit &amp; peradilan pro bono
          </div>
        </div>

        <div style={{ background: '#fff', border: '1px solid var(--line)', borderRadius: 12, padding: 20 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span style={{ fontSize: 13, color: 'var(--muted)', fontWeight: 500 }}>Jumlah Perkara Berjalan</span>
            <FileText size={18} strokeWidth={1.75} color="var(--olive)" />
          </div>
          <div style={{ fontFamily: 'Space Grotesk, sans-serif', fontSize: 26, fontWeight: 600, marginTop: 8, color: 'var(--ink)', fontVariantNumeric: 'tabular-nums' }}>
            {cases.length} Perkara
          </div>
          <div style={{ fontSize: 12, color: 'var(--muted)', marginTop: 4 }}>
            Terdaftar resmi di Sekretariat LKBH
          </div>
        </div>
      </div>

      {/* Search Bar */}
      <div style={{ marginBottom: 20 }}>
        <div style={{ position: 'relative', maxWidth: 400 }}>
          <Search size={16} color="#9ca3af" style={{ position: 'absolute', left: 12, top: 12 }} />
          <input
            type="text"
            placeholder="Cari nomor kode, judul, atau nama klien..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            style={{
              width: '100%',
              padding: '10px 12px 10px 36px',
              borderRadius: 8,
              border: '1px solid #d1d5db',
              fontSize: 14
            }}
          />
        </div>
      </div>

      {/* Case List with Operational Expenses — 2-level Grouped by Client */}
      <GroupedCaseAccordion
        cases={filteredCases}
        groupByUser={true}
        enableFilters={false}
        pendingMode="BENDAHARA"
        emptyMessage="Tidak ada perkara yang sesuai pencarian."
        renderRightSummary={(c) => {
          const total = (c.expenses || []).reduce((sum, e) => sum + e.amount, 0);
          return formatRupiah(total);
        }}
        renderDetail={(c) => {
          const caseExpenses = c.expenses || [];
          const caseTotal = caseExpenses.reduce((sum, e) => sum + e.amount, 0);
          return (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10 }}>
                <div style={{ fontSize: 12, color: '#475569' }}>
                  Petugas: <strong>{c.consultant?.user?.name || 'Belum ditugaskan'}</strong> · Total Alokasi: <strong style={{ color: '#0f172a' }}>{formatRupiah(caseTotal)}</strong>
                </div>
                <button
                  type="button"
                  onClick={() => openExpenseModal(c)}
                  style={{ display: 'inline-flex', alignItems: 'center', gap: 6, background: '#fff', border: '1px solid #cbd5e1', padding: '6px 12px', borderRadius: 6, fontSize: 12, fontWeight: 700, cursor: 'pointer' }}
                >
                  <Plus size={13} /> Catat Biaya
                </button>
              </div>
              {caseExpenses.length === 0 ? (
                <div style={{ padding: 12, background: '#fff', borderRadius: 6, fontSize: 12, color: '#64748b', textAlign: 'center', border: '1px solid #e2e8f0' }}>
                  Belum ada catatan pengeluaran operasional untuk perkara ini.
                </div>
              ) : (
                <div style={{ overflowX: 'auto', background: '#fff', borderRadius: 8, border: '1px solid #e2e8f0' }}>
                  <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 12 }}>
                    <thead>
                      <tr style={{ background: '#f8fafc', borderBottom: '1px solid #e2e8f0', color: '#475569', textAlign: 'left' }}>
                        <th style={{ padding: '8px 10px' }}>Kategori</th>
                        <th style={{ padding: '8px 10px' }}>Uraian</th>
                        <th style={{ padding: '8px 10px', textAlign: 'right' }}>Nominal</th>
                        <th style={{ padding: '8px 10px', textAlign: 'right' }}>Tanggal</th>
                      </tr>
                    </thead>
                    <tbody>
                      {caseExpenses.map((exp) => (
                        <tr key={exp.id} style={{ borderBottom: '1px solid #f1f5f9' }}>
                          <td style={{ padding: '8px 10px', fontWeight: 600 }}>{exp.category}</td>
                          <td style={{ padding: '8px 10px', color: '#475569' }}>{exp.description}</td>
                          <td style={{ padding: '8px 10px', fontWeight: 700, color: '#991b1b', textAlign: 'right' }}>{formatRupiah(exp.amount)}</td>
                          <td style={{ padding: '8px 10px', color: '#94a3b8', textAlign: 'right' }}>{new Date(exp.createdAt).toLocaleDateString('id-ID')}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          );
        }}
      />

      {/* Modal Add Expense */}
      {isModalOpen && (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            background: 'rgba(0,0,0,0.5)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: 20,
            zIndex: 1000
          }}
        >
          <div
            style={{
              background: '#fff',
              borderRadius: 12,
              padding: 24,
              maxWidth: 500,
              width: '100%',
              boxShadow: '0 20px 25px -5px rgba(0,0,0,0.2)'
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
              <h3 style={{ margin: 0, fontSize: 18, fontWeight: 700 }}>Catat Biaya Operasional Perkara</h3>
              <button
                onClick={() => setIsModalOpen(false)}
                style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#657068' }}
              >
                <X size={20} />
              </button>
            </div>

            <form onSubmit={handleAddExpense} noValidate style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
              <div>
                <label style={{ display: 'block', fontSize: 12, fontWeight: 600, marginBottom: 4, color: '#374151' }}>
                  Perkara Terkait
                </label>
                <select
                  value={formData.caseId}
                  onChange={(e) => setFormData({ ...formData, caseId: e.target.value })}
                  required
                  style={{ width: '100%', padding: '8px 10px', borderRadius: 6, border: '1px solid #d1d5db', fontSize: 13 }}
                >
                  <option value="">-- Pilih Perkara --</option>
                  {cases.map((c) => (
                    <option key={c.id} value={c.id}>
                      [{c.code}] {c.title} - {c.client.name}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label style={{ display: 'block', fontSize: 12, fontWeight: 600, marginBottom: 4, color: '#374151' }}>
                  Kategori Pengeluaran
                </label>
                <select
                  value={formData.category}
                  onChange={(e) => setFormData({ ...formData, category: e.target.value })}
                  required
                  style={{ width: '100%', padding: '8px 10px', borderRadius: 6, border: '1px solid #d1d5db', fontSize: 13 }}
                >
                  {categories.map((cat) => (
                    <option key={cat} value={cat}>
                      {cat}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label style={{ display: 'block', fontSize: 12, fontWeight: 600, marginBottom: 4, color: '#374151' }}>
                  Nominal Biaya (Rp)
                </label>
                <div style={{ fontSize: 11.5, color: '#64748b', marginBottom: 4 }}>
                  Contoh: <strong>150.000</strong>
                </div>
                <input
                  type="text"
                  inputMode="numeric"
                  placeholder="Nominal Biaya (Rp)"
                  value={formatNominalInput(formData.amount)}
                  onChange={(e) => setFormData({ ...formData, amount: parseNominalDigits(e.target.value) })}
                  required
                  style={{ width: '100%', padding: '8px 10px', borderRadius: 6, border: '1px solid #d1d5db', fontSize: 13 }}
                />
              </div>

              <div>
                <label style={{ display: 'block', fontSize: 12, fontWeight: 600, marginBottom: 4, color: '#374151' }}>
                  Uraian Keperluan Operasional
                </label>
                <textarea
                  rows={3}
                  placeholder="Contoh: Tiket KRL dan transport petugas menghadiri sidang pembacaan gugatan di PN Jaktim."
                  value={formData.description}
                  onChange={(e) => setFormData({ ...formData, description: filterSafeTextInput(e.target.value, (m) => notify(m, 'error')) })}
                  required
                  style={{ width: '100%', padding: '8px 10px', borderRadius: 6, border: '1px solid #d1d5db', fontSize: 13 }}
                />
                <span style={{ fontSize: 11, color: formData.description.trim().length < 10 ? '#dc2626' : '#16a34a', display: 'block', marginTop: 3 }}>
                  Minimal 10 karakter ({formData.description.trim().length} karakter) · Hanya huruf, angka, titik (.), dan koma (,).
                </span>
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10, marginTop: 10 }}>
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  style={{ padding: '8px 14px', borderRadius: 6, border: '1px solid #d1d5db', background: '#fff', fontSize: 13, cursor: 'pointer' }}
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  style={{
                    padding: '8px 16px',
                    borderRadius: 6,
                    border: 'none',
                    background: 'var(--olive, #3b4a2e)',
                    color: '#fff',
                    fontSize: 13,
                    fontWeight: 600,
                    cursor: submitting ? 'not-allowed' : 'pointer'
                  }}
                >
                  {submitting ? 'Menyimpan...' : 'Simpan Biaya'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
