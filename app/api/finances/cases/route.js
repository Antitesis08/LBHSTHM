import { prisma } from '../../../../lib/prisma';
import { requireRole } from '../../../../lib/auth';
import { ADVOCATE_ROLES, LEADERSHIP_ROLES, OVERSIGHT_ROLES } from '../../../../lib/roles';
import { notifyPengawas } from '../../../../lib/pengawasNotify';
import { validateSafeText } from '../../../../lib/inputSanitizer';

/**
 * GET /api/finances/cases
 * Mengambil daftar beban biaya operasional per perkara (Lampiran F)
 * RBAC: BENDAHARA, KEPALA_LKBH, PEMBINA, PENGAWAS, SUPER_ADMIN
 */
export async function GET(request) {
  const { user, error } = await requireRole(['BENDAHARA', ...LEADERSHIP_ROLES, ...OVERSIGHT_ROLES]);
  if (error) return error;

  const cases = await prisma.case.findMany({
    include: {
      client: { select: { name: true } },
      consultant: { include: { user: { select: { name: true } } } },
      expenses: { orderBy: { createdAt: 'desc' } },
    },
    orderBy: { createdAt: 'desc' },
  });

  return Response.json({ cases });
}

/**
 * POST /api/finances/cases
 * Mencatat pengeluaran operasional untuk perkara tertentu
 * RBAC: BENDAHARA, CONSULTANT (PEMBINA & KEPALA_LKBH read-only)
 */
export async function POST(request) {
  const { user, error } = await requireRole(['BENDAHARA', ...ADVOCATE_ROLES]);
  if (error) return error;

  const body = await request.json().catch(() => ({}));
  const { caseId, amount, category, description, receiptUrl } = body;

  if (!caseId || !amount || !category || !description) {
    return Response.json(
      { error: 'ID Kasus, jumlah, kategori, dan deskripsi wajib diisi.' },
      { status: 400 }
    );
  }
  if (Number(amount) < 1000) {
    return Response.json({ error: 'Nominal biaya minimal Rp 1.000.' }, { status: 400 });
  }
  const descErr = validateSafeText(description, { label: 'Uraian keperluan operasional', minLength: 10 });
  if (descErr) {
    return Response.json({ error: descErr }, { status: 400 });
  }

  const foundCase = await prisma.case.findUnique({
    where: { id: caseId },
    select: { id: true, code: true, title: true },
  });

  if (!foundCase) {
    return Response.json({ error: 'Kasus tidak ditemukan.' }, { status: 404 });
  }

  const numAmount = parseFloat(amount);

  // 1. Simpan di CaseExpense
  const expense = await prisma.caseExpense.create({
    data: {
      caseId,
      amount: numAmount,
      category,
      description,
      receiptUrl: receiptUrl || null,
      createdById: user.id,
    },
  });

  // 2. Sinkronkan ke Buku Kas Utama (FinancialRecord)
  await prisma.financialRecord.create({
    data: {
      type: 'EXPENSE',
      category: `Operasional Perkara: ${foundCase.code}`,
      amount: numAmount,
      description: `[${foundCase.code}] ${description} (${category})`,
      proofUrl: receiptUrl || null,
      date: new Date(),
      recordedBy: user.name,
    },
  });

  await notifyPengawas({
    title: `[SOP-04 Keuangan] Biaya Operasional [${foundCase.code}]`,
    body: `${user.name} mencatat pengeluaran ${category} sebesar Rp ${numAmount.toLocaleString('id-ID')} untuk perkara "${foundCase.title}".`,
  });

  return Response.json({ expense }, { status: 201 });
}
