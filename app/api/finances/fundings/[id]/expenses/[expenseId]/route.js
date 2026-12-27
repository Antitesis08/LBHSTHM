import { prisma } from '../../../../../../../lib/prisma';
import { requireRole } from '../../../../../../../lib/auth';
import { ADVOCATE_ROLES } from '../../../../../../../lib/roles';
import { validateSafeText } from '../../../../../../../lib/inputSanitizer';
import { validateAndSaveReceipt } from '../../../../../../../lib/receiptUpload';

/**
 * PATCH /api/finances/fundings/[id]/expenses/[expenseId]
 * Mengubah rincian pengeluaran / mengganti kuitansi (termasuk saat revisi dari Bendahara)
 */
export async function PATCH(request, { params }) {
  const { user, error } = await requireRole(ADVOCATE_ROLES);
  if (error) return error;

  const { id, expenseId } = await params;
  const funding = await prisma.caseFunding.findUnique({
    where: { id },
    select: { id: true, recipientId: true, status: true },
  });

  if (!funding) {
    return Response.json({ error: 'Data penyaluran dana tidak ditemukan.' }, { status: 404 });
  }
  if (funding.recipientId !== user.id) {
    return Response.json({ error: 'Anda tidak berhak mengubah pengeluaran pada dana petugas lain.' }, { status: 403 });
  }
  if (!['DISALURKAN', 'PERLU_REVISI'].includes(funding.status)) {
    return Response.json(
      { error: 'Laporan sedang diverifikasi atau sudah disetujui sehingga tidak dapat diubah.' },
      { status: 400 }
    );
  }

  const existing = await prisma.caseExpense.findFirst({
    where: { id: expenseId, fundingId: id },
  });
  if (!existing) {
    return Response.json({ error: 'Rincian pengeluaran tidak ditemukan.' }, { status: 404 });
  }

  const formData = await request.formData();
  const category = String(formData.get('category') || existing.category).trim();
  const amountRaw = String(formData.get('amount') || existing.amount).trim();
  const description = String(formData.get('description') || existing.description).trim();
  const expenseDateRaw = String(formData.get('expenseDate') || '').trim();
  const receiptFile = formData.get('receipt');

  const numAmount = Number(amountRaw);
  if (!Number.isFinite(numAmount) || numAmount < 1000) {
    return Response.json({ error: 'Nominal pengeluaran minimal Rp 1.000.' }, { status: 400 });
  }
  const descErr = validateSafeText(description, { label: 'Uraian pengeluaran', minLength: 5 });
  if (descErr) {
    return Response.json({ error: descErr }, { status: 400 });
  }

  const updateData = {
    category,
    amount: numAmount,
    description,
    expenseDate: expenseDateRaw ? new Date(expenseDateRaw) : existing.expenseDate,
    status: 'DRAFT',
    reviewNotes: null,
  };

  if (receiptFile && typeof receiptFile === 'object' && receiptFile.size > 0) {
    try {
      const saved = await validateAndSaveReceipt(
        receiptFile,
        'pengeluaran-petugas',
        'Bukti kuitansi pengeluaran'
      );
      updateData.receiptUrl = saved.url;
      updateData.receiptName = saved.fileName;
      updateData.receiptMime = saved.mimeType;
    } catch (uploadErr) {
      return Response.json(
        { error: uploadErr.message || 'Gagal mengunggah kuitansi baru.' },
        { status: uploadErr.status || 400 }
      );
    }
  }

  const expense = await prisma.caseExpense.update({
    where: { id: expenseId },
    data: updateData,
    include: {
      createdBy: { select: { id: true, name: true } },
    },
  });

  return Response.json({ expense });
}

/**
 * DELETE /api/finances/fundings/[id]/expenses/[expenseId]
 * Menghapus rincian pengeluaran sebelum diajukan ke Bendahara / saat revisi
 */
export async function DELETE(request, { params }) {
  const { user, error } = await requireRole(ADVOCATE_ROLES);
  if (error) return error;

  const { id, expenseId } = await params;
  const funding = await prisma.caseFunding.findUnique({
    where: { id },
    select: { id: true, recipientId: true, status: true },
  });

  if (!funding) {
    return Response.json({ error: 'Data penyaluran dana tidak ditemukan.' }, { status: 404 });
  }
  if (funding.recipientId !== user.id) {
    return Response.json({ error: 'Anda tidak berhak menghapus pengeluaran pada dana petugas lain.' }, { status: 403 });
  }
  if (!['DISALURKAN', 'PERLU_REVISI'].includes(funding.status)) {
    return Response.json(
      { error: 'Laporan sedang diverifikasi atau sudah disetujui sehingga tidak dapat dihapus.' },
      { status: 400 }
    );
  }

  const existing = await prisma.caseExpense.findFirst({
    where: { id: expenseId, fundingId: id },
  });
  if (!existing) {
    return Response.json({ error: 'Rincian pengeluaran tidak ditemukan.' }, { status: 404 });
  }

  await prisma.caseExpense.delete({ where: { id: expenseId } });
  return Response.json({ deletedId: expenseId });
}
