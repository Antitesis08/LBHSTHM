import { prisma } from '../../../../../../lib/prisma';
import { requireRole } from '../../../../../../lib/auth';
import { ADVOCATE_ROLES } from '../../../../../../lib/roles';

/**
 * POST /api/finances/fundings/[id]/submit
 * Petugas mengirimkan laporan pertanggungjawaban pengeluaran & seluruh kuitansi ke Bendahara
 */
export async function POST(request, { params }) {
  const { user, error } = await requireRole(ADVOCATE_ROLES);
  if (error) return error;

  const { id } = await params;
  const body = await request.json().catch(() => ({}));
  const zeroExpenseReturn = Boolean(body.zeroExpenseReturn);
  const submitNote = String(body.submitNote || '').trim();

  const funding = await prisma.caseFunding.findUnique({
    where: { id },
    include: {
      case: { select: { code: true, title: true } },
      expenses: true,
    },
  });

  if (!funding) {
    return Response.json({ error: 'Data penyaluran dana tidak ditemukan.' }, { status: 404 });
  }
  if (funding.recipientId !== user.id) {
    return Response.json({ error: 'Anda tidak berhak mengajukan laporan dana petugas lain.' }, { status: 403 });
  }
  if (!['DISALURKAN', 'PERLU_REVISI'].includes(funding.status)) {
    return Response.json(
      { error: 'Laporan ini sudah dikirim untuk verifikasi atau sudah selesai diverifikasi.' },
      { status: 400 }
    );
  }

  if (funding.expenses.length === 0 && !zeroExpenseReturn) {
    return Response.json(
      {
        error: 'Tambahkan minimal satu rincian pengeluaran beserta bukti kuitansi, atau centang opsi pengembalian penuh jika tidak ada pengeluaran.',
      },
      { status: 400 }
    );
  }

  const missingReceipt = funding.expenses.find((exp) => !exp.receiptUrl);
  if (missingReceipt) {
    return Response.json(
      { error: `Rincian "${missingReceipt.description}" belum memiliki bukti kuitansi.` },
      { status: 400 }
    );
  }

  const updated = await prisma.$transaction(async (tx) => {
    if (funding.expenses.length > 0) {
      await tx.caseExpense.updateMany({
        where: { fundingId: funding.id },
        data: { status: 'DIAJUKAN' },
      });
    }

    return tx.caseFunding.update({
      where: { id: funding.id },
      data: {
        status: 'MENUNGGU_VERIFIKASI',
        submittedAt: new Date(),
        verificationNotes: submitNote
          ? submitNote
          : zeroExpenseReturn
            ? 'Seluruh dana tidak digunakan dan akan dikembalikan penuh kepada Bendahara.'
            : funding.status === 'PERLU_REVISI'
              ? null
              : funding.verificationNotes,
      },
      include: {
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
      },
    });
  });

  const totalSpent = updated.expenses.reduce((sum, e) => sum + Number(e.amount || 0), 0);
  const bendaharas = await prisma.user.findMany({
    where: { role: 'BENDAHARA', isActive: true },
    select: { id: true },
  });
  if (bendaharas.length > 0) {
    await prisma.notification.createMany({
      data: bendaharas.map((b) => ({
        userId: b.id,
        title: `Laporan Pembiayaan Perkara Masuk [${funding.case.code}]`,
        body: `${user.name} mengirimkan laporan pertanggungjawaban (${updated.expenses.length} kuitansi, total Rp ${totalSpent.toLocaleString('id-ID')}) untuk perkara "${funding.case.title}". Silakan verifikasi di menu Pembiayaan Perkara.`,
      })),
    });
  }

  return Response.json({ funding: updated });
}
