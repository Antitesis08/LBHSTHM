import fs from 'fs/promises';
import path from 'path';
import { prisma } from './prisma';

const BACKUP_DIR = path.join(process.cwd(), 'backups');
const SCHEDULE_FILE = path.join(BACKUP_DIR, 'schedule.json');
const FOURTEEN_DAYS_MS = 14 * 24 * 60 * 60 * 1000;

async function ensureBackupDir() {
  await fs.mkdir(BACKUP_DIR, { recursive: true });
}

export function sanitizeBackupFilename(name) {
  const base = path.basename(String(name || ''));
  if (!base || !base.endsWith('.json') || base === 'schedule.json' || base.includes('..')) {
    return null;
  }
  return base;
}

export async function getScheduleConfig() {
  await ensureBackupDir();
  try {
    const raw = await fs.readFile(SCHEDULE_FILE, 'utf8');
    const parsed = JSON.parse(raw);
    return {
      enabled: parsed.enabled !== false,
      intervalDays: Number(parsed.intervalDays) || 14,
      lastAutoBackupAt: parsed.lastAutoBackupAt || null,
      nextAutoBackupAt: parsed.nextAutoBackupAt || null,
    };
  } catch {
    const now = new Date();
    const initial = {
      enabled: true,
      intervalDays: 14,
      lastAutoBackupAt: null,
      nextAutoBackupAt: new Date(now.getTime() + FOURTEEN_DAYS_MS).toISOString(),
    };
    await fs.writeFile(SCHEDULE_FILE, JSON.stringify(initial, null, 2), 'utf8');
    return initial;
  }
}

export async function updateScheduleConfig(patch) {
  const current = await getScheduleConfig();
  const enabled = typeof patch.enabled === 'boolean' ? patch.enabled : current.enabled;
  const intervalDays = Number(patch.intervalDays) || current.intervalDays || 14;
  const lastAutoBackupAt = patch.lastAutoBackupAt !== undefined ? patch.lastAutoBackupAt : current.lastAutoBackupAt;

  const baseTime = lastAutoBackupAt ? new Date(lastAutoBackupAt).getTime() : Date.now();
  const nextAutoBackupAt = enabled
    ? new Date(baseTime + intervalDays * 24 * 60 * 60 * 1000).toISOString()
    : null;

  const updated = { enabled, intervalDays, lastAutoBackupAt, nextAutoBackupAt };
  await ensureBackupDir();
  await fs.writeFile(SCHEDULE_FILE, JSON.stringify(updated, null, 2), 'utf8');
  return updated;
}

export async function createBackup({ trigger = 'MANUAL', createdBy = 'Super Admin' } = {}) {
  await ensureBackupDir();

  const [
    users,
    consultantProfiles,
    availabilities,
    cases,
    documents,
    schedules,
    messages,
    notifications,
    caseHearings,
    caseExpenses,
    financialRecords,
    serviceContents,
    galleryItems,
    auditReports,
  ] = await Promise.all([
    prisma.user.findMany(),
    prisma.consultantProfile.findMany(),
    prisma.availability.findMany(),
    prisma.case.findMany(),
    prisma.document.findMany(),
    prisma.schedule.findMany(),
    prisma.message.findMany(),
    prisma.notification.findMany(),
    prisma.caseHearing.findMany(),
    prisma.caseExpense.findMany(),
    prisma.financialRecord.findMany(),
    prisma.serviceContent.findMany(),
    prisma.galleryItem.findMany(),
    prisma.auditReport ? prisma.auditReport.findMany() : Promise.resolve([]),
  ]);

  const createdAt = new Date().toISOString();
  const stamp = createdAt.replace(/[:.]/g, '-').slice(0, 19);
  const tag = trigger === 'AUTO' ? 'auto-2minggu' : 'manual';
  const fileName = `backup-${stamp}-${tag}.json`;

  const payload = {
    version: 1,
    createdAt,
    trigger,
    createdBy,
    counts: {
      users: users.length,
      consultantProfiles: consultantProfiles.length,
      cases: cases.length,
      documents: documents.length,
      financialRecords: financialRecords.length,
      auditReports: auditReports.length,
    },
    data: {
      users,
      consultantProfiles,
      availabilities,
      cases,
      documents,
      schedules,
      messages,
      notifications,
      caseHearings,
      caseExpenses,
      financialRecords,
      serviceContents,
      galleryItems,
      auditReports,
    },
  };

  const fullPath = path.join(BACKUP_DIR, fileName);
  const serialized = JSON.stringify(payload, null, 2);
  await fs.writeFile(fullPath, serialized, 'utf8');

  if (trigger === 'AUTO') {
    await updateScheduleConfig({ lastAutoBackupAt: createdAt });
  }

  return {
    fileName,
    createdAt,
    trigger,
    createdBy,
    sizeBytes: Buffer.byteLength(serialized, 'utf8'),
    counts: payload.counts,
  };
}

/**
 * Checks if the 14-day periodic automatic backup is due and runs it automatically.
 */
export async function checkAndRunScheduledBackup() {
  const cfg = await getScheduleConfig();
  if (!cfg.enabled) return { ran: false, schedule: cfg };

  const intervalMs = (cfg.intervalDays || 14) * 24 * 60 * 60 * 1000;
  const lastMs = cfg.lastAutoBackupAt ? new Date(cfg.lastAutoBackupAt).getTime() : 0;
  const due = !cfg.lastAutoBackupAt || Date.now() - lastMs >= intervalMs;

  if (!due) return { ran: false, schedule: cfg };

  const backup = await createBackup({ trigger: 'AUTO', createdBy: 'Sistem Otomatis (2 Minggu)' });
  const updatedSchedule = await getScheduleConfig();
  return { ran: true, backup, schedule: updatedSchedule };
}

export async function listBackups() {
  await ensureBackupDir();
  const entries = await fs.readdir(BACKUP_DIR);
  const jsonFiles = entries.filter((f) => f.endsWith('.json') && f !== 'schedule.json');

  const items = await Promise.all(
    jsonFiles.map(async (fileName) => {
      const fullPath = path.join(BACKUP_DIR, fileName);
      const stat = await fs.stat(fullPath);
      let meta = { trigger: fileName.includes('auto') ? 'AUTO' : 'MANUAL', createdBy: '-', counts: null, createdAt: stat.mtime.toISOString() };
      try {
        const raw = await fs.readFile(fullPath, 'utf8');
        const parsed = JSON.parse(raw);
        meta = {
          trigger: parsed.trigger || meta.trigger,
          createdBy: parsed.createdBy || '-',
          counts: parsed.counts || null,
          createdAt: parsed.createdAt || meta.createdAt,
        };
      } catch {
        // Keep filesystem fallback
      }
      return {
        fileName,
        sizeBytes: stat.size,
        ...meta,
      };
    })
  );

  return items.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
}

export async function readBackupFile(fileName) {
  const safe = sanitizeBackupFilename(fileName);
  if (!safe) throw new Error('Nama file backup tidak valid.');
  const fullPath = path.join(BACKUP_DIR, safe);
  const raw = await fs.readFile(fullPath, 'utf8');
  return { fileName: safe, raw, parsed: JSON.parse(raw) };
}

export async function deleteBackupFile(fileName) {
  const safe = sanitizeBackupFilename(fileName);
  if (!safe) throw new Error('Nama file backup tidak valid.');
  await fs.unlink(path.join(BACKUP_DIR, safe));
  return { deleted: safe };
}

export async function restoreFromBackupData(backupPayload) {
  const data = backupPayload?.data;
  if (!data || !Array.isArray(data.users)) {
    throw new Error('Format file backup tidak valid (tidak ditemukan struktur data pengguna).');
  }

  await prisma.$transaction(async (tx) => {
    // 1. Hapus tabel anak terlebih dahulu agar tidak melanggar foreign key
    if (tx.auditReport) await tx.auditReport.deleteMany();
    await tx.caseExpense.deleteMany();
    await tx.caseHearing.deleteMany();
    await tx.notification.deleteMany();
    await tx.message.deleteMany();
    await tx.schedule.deleteMany();
    await tx.document.deleteMany();
    await tx.case.deleteMany();
    await tx.availability.deleteMany();
    await tx.consultantProfile.deleteMany();
    await tx.financialRecord.deleteMany();
    await tx.serviceContent.deleteMany();
    await tx.galleryItem.deleteMany();
    await tx.user.deleteMany();

    // 2. Pulihkan tabel induk → anak secara berurutan
    if (data.users?.length) await tx.user.createMany({ data: data.users, skipDuplicates: true });
    if (data.consultantProfiles?.length) await tx.consultantProfile.createMany({ data: data.consultantProfiles, skipDuplicates: true });
    if (data.availabilities?.length) await tx.availability.createMany({ data: data.availabilities, skipDuplicates: true });
    if (data.cases?.length) await tx.case.createMany({ data: data.cases, skipDuplicates: true });
    if (data.documents?.length) await tx.document.createMany({ data: data.documents, skipDuplicates: true });
    if (data.schedules?.length) await tx.schedule.createMany({ data: data.schedules, skipDuplicates: true });
    if (data.messages?.length) await tx.message.createMany({ data: data.messages, skipDuplicates: true });
    if (data.notifications?.length) await tx.notification.createMany({ data: data.notifications, skipDuplicates: true });
    if (data.caseHearings?.length) await tx.caseHearing.createMany({ data: data.caseHearings, skipDuplicates: true });
    if (data.caseExpenses?.length) await tx.caseExpense.createMany({ data: data.caseExpenses, skipDuplicates: true });
    if (data.financialRecords?.length) await tx.financialRecord.createMany({ data: data.financialRecords, skipDuplicates: true });
    if (data.serviceContents?.length) await tx.serviceContent.createMany({ data: data.serviceContents, skipDuplicates: true });
    if (data.galleryItems?.length) await tx.galleryItem.createMany({ data: data.galleryItems, skipDuplicates: true });
    if (tx.auditReport && data.auditReports?.length) {
      await tx.auditReport.createMany({ data: data.auditReports, skipDuplicates: true });
    }
  });

  return {
    restoredAt: new Date().toISOString(),
    counts: {
      users: data.users?.length || 0,
      cases: data.cases?.length || 0,
      documents: data.documents?.length || 0,
      financialRecords: data.financialRecords?.length || 0,
    },
  };
}
