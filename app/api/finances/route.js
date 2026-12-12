import { prisma } from '../../../lib/prisma';
import { requireRole } from '../../../lib/auth';
import { LEADERSHIP_ROLES, OVERSIGHT_ROLES } from '../../../lib/roles';
import { validateSafeText } from '../../../lib/inputSanitizer';

/**
 * GET /api/finances
 * Laporan Keuangan Lembaga sesuai Lampiran F
 * RBAC: BENDAHARA, KEPALA_LKBH, PEMBINA, PENGAWAS, SUPER_ADMIN
 */
export async function GET(request) {
  const { user, error } = await requireRole(['BENDAHARA', ...LEADERSHIP_ROLES, ...OVERSIGHT_ROLES]);
  if (error) return error;

  const records = await prisma.financialRecord.findMany({
    orderBy: { date: 'desc' },
  });

  let totalIncome = 0;
  let totalExpense = 0;

  records.forEach((r) => {
    if (r.type === 'INCOME') totalIncome += r.amount;
    else if (r.type === 'EXPENSE') totalExpense += r.amount;
  });

  const netBalance = totalIncome - totalExpense;

  // Breakdown per category
  const categories = {};
  records.forEach((r) => {
    if (!categories[r.category]) {
      categories[r.category] = { category: r.category, type: r.type, total: 0, count: 0 };
    }
    categories[r.category].total += r.amount;
    categories[r.category].count += 1;
  });

  return Response.json({
    records,
    summary: {
      totalIncome,
      totalExpense,
      netBalance,
      breakdown: Object.values(categories),
    },
  });
}

/**
 * POST /api/finances
 * Menambah catatan kas masuk / kas keluar LKBH
 * RBAC: khusus BENDAHARA (PEMBINA & KEPALA_LKBH hanya pengawasan read-only)
 */
export async function POST(request) {
  const { user, error } = await requireRole(['BENDAHARA']);
  if (error) return error;

  const body = await request.json().catch(() => ({}));
  const { type, category, amount, description, proofUrl, date } = body;

  if (!type || !category || !amount || !description) {
    return Response.json(
      { error: 'Tipe (INCOME/EXPENSE), kategori, jumlah, dan uraian wajib diisi.' },
      { status: 400 }
    );
  }
  if (Number(amount) < 1000) {
    return Response.json({ error: 'Jumlah nominal minimal Rp 1.000.' }, { status: 400 });
  }
  const descErr = validateSafeText(description, { label: 'Uraian transaksi', minLength: 10 });
  if (descErr) {
    return Response.json({ error: descErr }, { status: 400 });
  }

  const record = await prisma.financialRecord.create({
    data: {
      type,
      category: category.trim(),
      amount: parseFloat(amount),
      description: description.trim(),
      proofUrl: proofUrl || null,
      date: date ? new Date(date) : new Date(),
      recordedBy: user.name,
    },
  });

  // Notifikasi ke Pembina, Kepala LKBH & Dewan Pengawas (SOP-04 Keuangan)
  const watchers = await prisma.user.findMany({
    where: { role: { in: ['PEMBINA', 'KEPALA_LKBH', 'PENGAWAS'] }, isActive: true },
    select: { id: true },
  });
  if (watchers.length > 0) {
    await prisma.notification.createMany({
      data: watchers.map((w) => ({
        userId: w.id,
        title: `Transaksi Keuangan Baru (${type === 'INCOME' ? 'Pemasukan' : 'Pengeluaran'})`,
        body: `${user.name} mencatat ${category.trim()} sebesar Rp ${Number(amount).toLocaleString('id-ID')}: ${description.trim()}`,
      })),
    });
  }

  return Response.json({ record }, { status: 201 });
}
