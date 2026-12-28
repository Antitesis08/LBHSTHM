import { prisma } from '../../../lib/prisma';
import { requireRole } from '../../../lib/auth';
import { LEADERSHIP_ROLES, OVERSIGHT_ROLES } from '../../../lib/roles';
import { validateSafeText } from '../../../lib/inputSanitizer';
import { validateAndSaveReceipt } from '../../../lib/receiptUpload';

async function getLiveCashBalance(db = prisma) {
  const records = await db.financialRecord.findMany({
    select: { type: true, amount: true },
  });
  let totalIncome = 0;
  let totalExpense = 0;
  for (const r of records) {
    if (r.type === 'INCOME') totalIncome += Number(r.amount || 0);
    else if (r.type === 'EXPENSE') totalExpense += Number(r.amount || 0);
  }
  return {
    totalIncome,
    totalExpense,
    netBalance: totalIncome - totalExpense,
  };
}

/**
 * GET /api/finances
 * Laporan Keuangan Lembaga sesuai Lampiran F
 * RBAC: BENDAHARA, KEPALA_LKBH, PEMBINA, PENGAWAS, PENASIHAT, SUPER_ADMIN
 */
export async function GET() {
  const { error } = await requireRole(['BENDAHARA', ...LEADERSHIP_ROLES, ...OVERSIGHT_ROLES]);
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
 * Menambah catatan kas masuk (wajib unggah kuitansi/bon penerimaan) / kas keluar LKBH
 * RBAC: khusus BENDAHARA
 */
export async function POST(request) {
  const { user, error } = await requireRole(['BENDAHARA']);
  if (error) return error;

  const contentType = String(request.headers.get('content-type') || '').toLowerCase();
  let type = '';
  let category = '';
  let amountRaw = '';
  let description = '';
  let dateRaw = '';
  let receiptFile = null;
  let existingProofUrl = null;

  if (contentType.includes('multipart/form-data')) {
    const formData = await request.formData();
    type = String(formData.get('type') || '').trim();
    category = String(formData.get('category') || '').trim();
    amountRaw = String(formData.get('amount') || '').trim();
    description = String(formData.get('description') || '').trim();
    dateRaw = String(formData.get('date') || '').trim();
    const candidate = formData.get('receipt');
    if (candidate && typeof candidate === 'object' && candidate.size > 0) {
      receiptFile = candidate;
    }
  } else {
    const body = await request.json().catch(() => ({}));
    type = String(body.type || '').trim();
    category = String(body.category || '').trim();
    amountRaw = String(body.amount || '').trim();
    description = String(body.description || '').trim();
    dateRaw = String(body.date || '').trim();
    existingProofUrl = body.proofUrl || null;
  }

  if (!['INCOME', 'EXPENSE'].includes(type)) {
    return Response.json({ error: 'Jenis transaksi harus berupa Pemasukan atau Pengeluaran.' }, { status: 400 });
  }
  if (!category || !amountRaw || !description) {
    return Response.json(
      { error: 'Jenis, kategori, jumlah nominal, dan uraian transaksi wajib diisi.' },
      { status: 400 }
    );
  }
  const numAmount = Number(amountRaw);
  if (!Number.isFinite(numAmount) || numAmount < 1000) {
    return Response.json({ error: 'Jumlah nominal minimal Rp 1.000.' }, { status: 400 });
  }
  const descErr = validateSafeText(description, { label: 'Uraian transaksi', minLength: 10 });
  if (descErr) {
    return Response.json({ error: descErr }, { status: 400 });
  }

  // Validasi wajib bukti kuitansi untuk SEMUA dana masuk (termasuk APBN)
  if (type === 'INCOME' && !receiptFile && !existingProofUrl) {
    return Response.json(
      { error: 'Bukti kuitansi atau bon penerimaan dana wajib diunggah sebelum data dana masuk dapat disimpan.' },
      { status: 400 }
    );
  }

  let proofUrl = existingProofUrl;
  let proofName = null;
  let proofMime = null;

  if (receiptFile) {
    try {
      const folder = type === 'INCOME' ? 'apbn' : 'kas';
      const label = type === 'INCOME' ? 'Bukti kuitansi / bon penerimaan dana' : 'Bukti kuitansi pengeluaran';
      const saved = await validateAndSaveReceipt(receiptFile, folder, label);
      proofUrl = saved.url;
      proofName = saved.fileName;
      proofMime = saved.mimeType;
    } catch (uploadErr) {
      return Response.json(
        { error: uploadErr.message || 'Gagal mengunggah bukti kuitansi.' },
        { status: uploadErr.status || 400 }
      );
    }
  }

  if (type === 'EXPENSE') {
    const balance = await getLiveCashBalance();
    if (numAmount > balance.netBalance) {
      return Response.json(
        {
          error: `Saldo kas tidak mencukupi. Saldo tersedia saat ini Rp ${balance.netBalance.toLocaleString('id-ID')}.`,
        },
        { status: 400 }
      );
    }
  }

  const record = await prisma.financialRecord.create({
    data: {
      type,
      category,
      amount: numAmount,
      description,
      proofUrl: proofUrl || null,
      proofName,
      proofMime,
      date: dateRaw ? new Date(dateRaw) : new Date(),
      recordedBy: user.name,
    },
  });

  const watchers = await prisma.user.findMany({
    where: { role: { in: ['PEMBINA', 'KEPALA_LKBH', 'PENGAWAS'] }, isActive: true },
    select: { id: true },
  });
  if (watchers.length > 0) {
    await prisma.notification.createMany({
      data: watchers.map((w) => ({
        userId: w.id,
        title: `Transaksi Keuangan Baru (${type === 'INCOME' ? 'Dana Masuk' : 'Pengeluaran'})`,
        body: `${user.name} mencatat ${category} sebesar Rp ${numAmount.toLocaleString('id-ID')}: ${description}`,
      })),
    });
  }

  return Response.json({ record }, { status: 201 });
}
