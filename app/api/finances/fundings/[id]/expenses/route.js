import { prisma } from '../../../../../../lib/prisma';
import { requireRole } from '../../../../../../lib/auth';
import { ADVOCATE_ROLES } from '../../../../../../lib/roles';
import { validateSafeText } from '../../../../../../lib/inputSanitizer';
import { validateAndSaveReceipt } from '../../../../../../lib/receiptUpload';

/**
 * POST /api/finances/fundings/[id]/expenses
 * Petugas menambahkan rincian pengeluaran dana beserta unggahan kuitansi wajib
 */
export async function POST(request, { params }) {
  const { user, error } = await requireRole(ADVOCATE_ROLES);
  if (error) return error;

  const { id } = await params;
  const funding = await prisma.caseFunding.findUnique({
    where: { id },
    select: { id: true, caseId: true, recipientId: true, status: true },
  });

  if (!funding) {
    return Response.json({ error: 'Data penyaluran dana tidak ditemukan.' }, { status: 404 });
  }
  if (funding.recipientId !== user.id) {
    return Response.json({ error: 'Anda tidak berhak mencatat pengeluaran pada dana petugas lain.' }, { status: 403 });
  }
  if (!['DISALURKAN', 'PERLU_REVISI'].includes(funding.status)) {
    return Response.json(
      { error: 'Laporan sedang dalam proses verifikasi atau sudah selesai sehingga pengeluaran tidak dapat ditambah.' },
      { status: 400 }
    );
  }

  const formData = await request.formData();
  const category = String(formData.get('category') || '').trim();
  const amountRaw = String(formData.get('amount') || '').trim();
  const description = String(formData.get('description') || '').trim();
  const expenseDateRaw = String(formData.get('expenseDate') || '').trim();
  const receiptFile = formData.get('receipt');

  if (!category || !amountRaw || !description) {
    return Response.json(
      { error: 'Kategori, nominal pengeluaran, dan uraian wajib diisi.' },
      { status: 400 }
    );
  }
  const numAmount = Number(amountRaw);
  if (!Number.isFinite(numAmount) || numAmount < 1000) {
    return Response.json({ error: 'Nominal pengeluaran minimal Rp 1.000.' }, { status: 400 });
  }
  const descErr = validateSafeText(description, { label: 'Uraian pengeluaran', minLength: 5 });
  if (descErr) {
    return Response.json({ error: descErr }, { status: 400 });
  }

  let savedReceipt;
  try {
    savedReceipt = await validateAndSaveReceipt(
      receiptFile,
      'pengeluaran-petugas',
      'Bukti kuitansi pengeluaran'
    );
  } catch (uploadErr) {
    return Response.json(
      { error: uploadErr.message || 'Bukti kuitansi pengeluaran wajib diunggah.' },
      { status: uploadErr.status || 400 }
    );
  }

  const expense = await prisma.caseExpense.create({
    data: {
      caseId: funding.caseId,
      fundingId: funding.id,
      category,
      amount: numAmount,
      description,
      expenseDate: expenseDateRaw ? new Date(expenseDateRaw) : new Date(),
      receiptUrl: savedReceipt.url,
      receiptName: savedReceipt.fileName,
      receiptMime: savedReceipt.mimeType,
      status: 'DRAFT',
      createdById: user.id,
    },
    include: {
      createdBy: { select: { id: true, name: true } },
    },
  });

  return Response.json({ expense }, { status: 201 });
}
