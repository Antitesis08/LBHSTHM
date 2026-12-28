import { prisma } from '../../../../../../lib/prisma';
import { requireRole } from '../../../../../../lib/auth';
import { notifyPengawas } from '../../../../../../lib/pengawasNotify';
import { validateSafeText } from '../../../../../../lib/inputSanitizer';
import { validateAndSaveReceipt } from '../../../../../../lib/receiptUpload';

/**
 * POST /api/finances/fundings/[id]/verify
 * Bendahara memverifikasi laporan pengeluaran & kuitansi dari Petugas:
 * - REQUEST_REVISION: kembalikan ke Petugas dengan catatan perbaikan
 * - APPROVE: setujui laporan; jika terdapat sisa dana wajib unggah bukti kuitansi pengembalian
 *            dan otomatis dicatat sebagai Dana Masuk di Buku Kas
 */
export async function POST(request, { params }) {
  const { user, error } = await requireRole(['BENDAHARA']);
  if (error) return error;

  const { id } = await params;
  const funding = await prisma.caseFunding.findUnique({
    where: { id },
    include: {
      case: { select: { id: true, code: true, title: true } },
      recipient: { select: { id: true, name: true } },
      expenses: true,
    },
  });

  if (!funding) {
    return Response.json({ error: 'Data penyaluran dana tidak ditemukan.' }, { status: 404 });
  }
  if (funding.status !== 'MENUNGGU_VERIFIKASI') {
    return Response.json(
      { error: 'Laporan ini belum diajukan oleh petugas atau sudah selesai diverifikasi.' },
      { status: 400 }
    );
  }

  const formData = await request.formData();
  const decision = String(formData.get('decision') || '').trim();
  const verificationNotes = String(formData.get('verificationNotes') || '').trim();
  const flaggedRaw = String(formData.get('flaggedExpenseIds') || '[]');
  const refundReceiptFile = formData.get('refundReceipt');

  let flaggedIds = [];
  try {
    const parsed = JSON.parse(flaggedRaw);
    if (Array.isArray(parsed)) flaggedIds = parsed.filter(Boolean);
  } catch {
    flaggedIds = [];
  }

  if (!['APPROVE', 'REQUEST_REVISION'].includes(decision)) {
    return Response.json({ error: 'Pilih keputusan verifikasi yang sesuai.' }, { status: 400 });
  }

  const fundingInclude = {
    case: {
      select: {
        id: true,
        code: true,
        title: true,
        status: true,
        caseCategory: true,
        client: { select: { name: true } },
      },
    },
    recipient: { select: { id: true, name: true, email: true } },
    disbursedBy: { select: { id: true, name: true } },
    verifiedBy: { select: { id: true, name: true } },
    expenses: {
      orderBy: { createdAt: 'asc' },
      include: { createdBy: { select: { id: true, name: true } } },
    },
  };

  if (decision === 'REQUEST_REVISION') {
    const noteErr = validateSafeText(verificationNotes, {
      label: 'Catatan perbaikan untuk petugas',
      minLength: 10,
    });
    if (noteErr) {
      return Response.json({ error: noteErr }, { status: 400 });
    }

    const updated = await prisma.$transaction(async (tx) => {
      if (funding.expenses.length > 0) {
        const targetIds = flaggedIds.length > 0 ? flaggedIds : funding.expenses.map((e) => e.id);
        await tx.caseExpense.updateMany({
          where: { fundingId: funding.id, id: { in: targetIds } },
          data: {
            status: 'PERLU_REVISI',
            reviewNotes: verificationNotes,
            reviewedAt: new Date(),
            reviewedById: user.id,
          },
        });
      }

      return tx.caseFunding.update({
        where: { id: funding.id },
        data: {
          status: 'PERLU_REVISI',
          verificationNotes,
        },
        include: fundingInclude,
      });
    });

    await prisma.notification.create({
      data: {
        userId: funding.recipientId,
        title: `Laporan Pembiayaan Perlu Revisi [${funding.case.code}]`,
        body: `${user.name} mengembalikan laporan pengeluaran perkara "${funding.case.title}" untuk diperbaiki: ${verificationNotes}`,
      },
    });

    return Response.json({ funding: updated });
  }

  // APPROVE branch
  const totalSpent = funding.expenses.reduce((sum, e) => sum + Number(e.amount || 0), 0);
  const remaining = Math.max(0, Number(funding.amount) - totalSpent);

  let savedRefund = null;
  if (remaining > 0) {
    try {
      savedRefund = await validateAndSaveReceipt(
        refundReceiptFile,
        'pengembalian',
        'Bukti kuitansi pengembalian sisa dana'
      );
    } catch (uploadErr) {
      return Response.json(
        {
          error:
            uploadErr.message ||
            'Terdapat sisa dana yang wajib dikembalikan. Unggah bukti kuitansi pengembalian sisa dana terlebih dahulu.',
        },
        { status: uploadErr.status || 400 }
      );
    }
  }

  const verifiedAt = new Date();
  const updated = await prisma.$transaction(async (tx) => {
    if (funding.expenses.length > 0) {
      await tx.caseExpense.updateMany({
        where: { fundingId: funding.id },
        data: {
          status: 'DISETUJUI',
          reviewedAt: verifiedAt,
          reviewedById: user.id,
          reviewNotes: null,
        },
      });
    }

    const updatedFunding = await tx.caseFunding.update({
      where: { id: funding.id },
      data: {
        status: 'TERVERIFIKASI',
        verifiedAt,
        verifiedById: user.id,
        verificationNotes: verificationNotes || 'Laporan pengeluaran dan bukti kuitansi telah diverifikasi.',
        ...(savedRefund
          ? {
              refundAmount: remaining,
              refundReceiptUrl: savedRefund.url,
              refundReceiptName: savedRefund.fileName,
              refundReceiptMime: savedRefund.mimeType,
              refundRecordedAt: verifiedAt,
            }
          : { refundAmount: 0 }),
      },
      include: fundingInclude,
    });

    if (savedRefund && remaining > 0) {
      await tx.financialRecord.create({
        data: {
          type: 'INCOME',
          category: 'Pengembalian Sisa Dana Perkara',
          amount: remaining,
          description: `[${funding.case.code}] Pengembalian sisa dana pembiayaan perkara dari ${funding.recipient.name} (${funding.stageLabel})`,
          proofUrl: savedRefund.url,
          proofName: savedRefund.fileName,
          proofMime: savedRefund.mimeType,
          fundingId: funding.id,
          caseId: funding.case.id,
          date: verifiedAt,
          recordedBy: user.name,
        },
      });
    }

    return updatedFunding;
  });

  await prisma.notification.create({
    data: {
      userId: funding.recipientId,
      title: `Laporan Pembiayaan Diverifikasi [${funding.case.code}]`,
      body: `Laporan pengeluaran Anda untuk perkara "${funding.case.title}" sebesar Rp ${totalSpent.toLocaleString('id-ID')} telah disetujui oleh ${user.name}${
        remaining > 0 ? ` dengan pengembalian sisa dana Rp ${remaining.toLocaleString('id-ID')}.` : '.'
      }`,
    },
  });

  await notifyPengawas({
    title: `Verifikasi Pembiayaan Perkara Selesai [${funding.case.code}]`,
    body: `${user.name} memverifikasi laporan pembiayaan perkara "${funding.case.title}" dari ${funding.recipient.name}. Total pengeluaran Rp ${totalSpent.toLocaleString('id-ID')}${
      remaining > 0 ? `, sisa dana dikembalikan Rp ${remaining.toLocaleString('id-ID')}.` : '.'
    }`,
  });

  return Response.json({ funding: updated, refundRecorded: remaining > 0 ? remaining : 0 });
}
