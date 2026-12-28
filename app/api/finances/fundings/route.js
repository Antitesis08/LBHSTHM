import { prisma } from '../../../../lib/prisma';
import { requireRole } from '../../../../lib/auth';
import { ADVOCATE_ROLES, LEADERSHIP_ROLES, OVERSIGHT_ROLES, isAdvocateRole } from '../../../../lib/roles';
import { getCaseAdvocateList } from '../../../../lib/caseAssignments';
import { notifyPengawas } from '../../../../lib/pengawasNotify';
import { validateSafeText } from '../../../../lib/inputSanitizer';
import { validateAndSaveReceipt } from '../../../../lib/receiptUpload';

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
 * GET /api/finances/fundings
 * - Bendahara / Pimpinan / Pengawas: semua penyaluran pembiayaan perkara + daftar perkara & saldo kas
 * - Petugas: hanya penyaluran yang ditujukan kepada dirinya sendiri
 */
export async function GET() {
  const { user, error } = await requireRole([
    'BENDAHARA',
    ...ADVOCATE_ROLES,
    ...LEADERSHIP_ROLES,
    ...OVERSIGHT_ROLES,
  ]);
  if (error) return error;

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
      include: {
        createdBy: { select: { id: true, name: true } },
      },
    },
  };

  if (isAdvocateRole(user.role)) {
    const fundings = await prisma.caseFunding.findMany({
      where: { recipientId: user.id },
      include: fundingInclude,
      orderBy: { createdAt: 'desc' },
    });
    return Response.json({ fundings });
  }

  const [fundings, casesRaw, balance] = await Promise.all([
    prisma.caseFunding.findMany({
      include: fundingInclude,
      orderBy: { createdAt: 'desc' },
    }),
    prisma.case.findMany({
      where: {
        OR: [{ consultantId: { not: null } }, { caseAdvocates: { some: {} } }],
      },
      include: {
        client: { select: { name: true } },
        consultant: { include: { user: { select: { id: true, name: true } } } },
        caseAdvocates: { include: { consultant: { include: { user: { select: { id: true, name: true } } } } } },
      },
      orderBy: { createdAt: 'desc' },
    }),
    getLiveCashBalance(),
  ]);

  const cases = casesRaw.map((c) => ({
    id: c.id,
    code: c.code,
    title: c.title,
    status: c.status,
    clientName: c.client?.name || 'Klien',
    advocates: getCaseAdvocateList(c).filter((a) => Boolean(a.userId)),
  }));

  return Response.json({ fundings, cases, balance });
}

/**
 * POST /api/finances/fundings
 * Penyaluran Dana Pembiayaan Perkara oleh Bendahara kepada Petugas spesifik (wajib unggah kuitansi)
 * RBAC: khusus BENDAHARA
 */
export async function POST(request) {
  const { user, error } = await requireRole(['BENDAHARA']);
  if (error) return error;

  const formData = await request.formData();
  const caseId = String(formData.get('caseId') || '').trim();
  const recipientId = String(formData.get('recipientId') || '').trim();
  const stageLabel = String(formData.get('stageLabel') || 'Tahap Awal').trim();
  const purpose = String(formData.get('purpose') || '').trim();
  const amountRaw = String(formData.get('amount') || '').trim();
  const disbursedAtRaw = String(formData.get('disbursedAt') || '').trim();
  const receiptFile = formData.get('receipt');

  if (!caseId || !recipientId || !amountRaw || !purpose) {
    return Response.json(
      { error: 'Perkara, petugas penerima, nominal dana, dan keperluan pembiayaan wajib diisi.' },
      { status: 400 }
    );
  }
  const numAmount = Number(amountRaw);
  if (!Number.isFinite(numAmount) || numAmount < 1000) {
    return Response.json({ error: 'Nominal penyaluran minimal Rp 1.000.' }, { status: 400 });
  }
  const purposeErr = validateSafeText(purpose, { label: 'Keperluan pembiayaan perkara', minLength: 10 });
  if (purposeErr) {
    return Response.json({ error: purposeErr }, { status: 400 });
  }

  const foundCase = await prisma.case.findUnique({
    where: { id: caseId },
    include: {
      consultant: { include: { user: { select: { id: true, name: true } } } },
      caseAdvocates: { include: { consultant: { include: { user: { select: { id: true, name: true } } } } } },
    },
  });
  if (!foundCase) {
    return Response.json({ error: 'Perkara tidak ditemukan.' }, { status: 404 });
  }

  const assignedAdvocates = getCaseAdvocateList(foundCase);
  const recipientMatch = assignedAdvocates.find((a) => a.userId === recipientId);
  if (!recipientMatch) {
    return Response.json(
      { error: 'Petugas penerima harus berasal dari tim petugas yang ditugaskan pada perkara tersebut.' },
      { status: 400 }
    );
  }

  const balance = await getLiveCashBalance();
  if (numAmount > balance.netBalance) {
    return Response.json(
      {
        error: `Saldo kas tidak mencukupi untuk penyaluran ini. Saldo tersedia saat ini Rp ${balance.netBalance.toLocaleString('id-ID')}. Silakan catat dana masuk terlebih dahulu.`,
      },
      { status: 400 }
    );
  }

  let savedReceipt;
  try {
    savedReceipt = await validateAndSaveReceipt(
      receiptFile,
      'penyaluran',
      'Bukti kuitansi penyerahan dana pembiayaan'
    );
  } catch (uploadErr) {
    return Response.json(
      { error: uploadErr.message || 'Bukti kuitansi penyerahan wajib diunggah.' },
      { status: uploadErr.status || 400 }
    );
  }

  const disbursedDate = disbursedAtRaw ? new Date(disbursedAtRaw) : new Date();
  const normalizedStage = stageLabel || 'Tahap Awal';

  const funding = await prisma.$transaction(async (tx) => {
    const created = await tx.caseFunding.create({
      data: {
        caseId: foundCase.id,
        recipientId: recipientMatch.userId,
        disbursedById: user.id,
        stageLabel: normalizedStage,
        amount: numAmount,
        purpose,
        receiptUrl: savedReceipt.url,
        receiptName: savedReceipt.fileName,
        receiptMime: savedReceipt.mimeType,
        disbursedAt: disbursedDate,
        status: 'DISALURKAN',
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
        expenses: true,
      },
    });

    await tx.financialRecord.create({
      data: {
        type: 'EXPENSE',
        category: 'Pembiayaan Perkara',
        amount: numAmount,
        description: `[${foundCase.code}] Penyaluran dana pembiayaan perkara kepada ${recipientMatch.name} (${normalizedStage}): ${purpose}`,
        proofUrl: savedReceipt.url,
        proofName: savedReceipt.fileName,
        proofMime: savedReceipt.mimeType,
        fundingId: created.id,
        caseId: foundCase.id,
        date: disbursedDate,
        recordedBy: user.name,
      },
    });

    return created;
  });

  await prisma.notification.create({
    data: {
      userId: recipientMatch.userId,
      title: `Dana Pembiayaan Perkara Diterima [${foundCase.code}]`,
      body: `${user.name} menyalurkan dana pembiayaan sebesar Rp ${numAmount.toLocaleString('id-ID')} (${normalizedStage}) untuk perkara "${foundCase.title}". Buka menu Pembiayaan Perkara untuk melihat kuitansi dan melaporkan pengeluaran.`,
    },
  });

  await notifyPengawas({
    title: `Penyaluran Pembiayaan Perkara [${foundCase.code}]`,
    body: `${user.name} menyalurkan dana sebesar Rp ${numAmount.toLocaleString('id-ID')} kepada ${recipientMatch.name} (${normalizedStage}) untuk perkara "${foundCase.title}".`,
  });

  return Response.json({ funding }, { status: 201 });
}
