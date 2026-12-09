import fs from 'fs/promises';
import path from 'path';
import { prisma } from '../../../lib/prisma';
import { requireRole } from '../../../lib/auth';
import { LEADERSHIP_ROLES, SYSTEM_ADMIN_ROLES } from '../../../lib/roles';
import { DEFAULT_DOCUMENT_TEMPLATES, mergeDocumentTemplates } from '../../../lib/documentTemplates';
import { MAX_DOCUMENT_SIZE_BYTES, MAX_DOCUMENT_SIZE_MB } from '../../../lib/fileLimits';

const EDITOR_ROLES = [...SYSTEM_ADMIN_ROLES, 'SEKRETARIS'];

export async function GET() {
  const { error } = await requireRole([...EDITOR_ROLES, ...LEADERSHIP_ROLES]);
  if (error) return error;

  try {
    const rows = await prisma.documentTemplate.findMany();
    return Response.json({ templates: mergeDocumentTemplates(rows) });
  } catch {
    return Response.json({ templates: mergeDocumentTemplates([]) });
  }
}

export async function PUT(request) {
  const { user, error } = await requireRole(EDITOR_ROLES);
  if (error) return error;

  const body = await request.json().catch(() => ({}));
  const key = String(body.key || '').trim();
  const base = DEFAULT_DOCUMENT_TEMPLATES.find((t) => t.key === key);
  if (!base) {
    return Response.json({ error: 'Template dokumen tidak ditemukan.' }, { status: 404 });
  }

  const headerTitle = String(body.headerTitle || '').trim();
  const bodyTemplate = String(body.bodyTemplate || '').trim();
  if (headerTitle.length < 3 || bodyTemplate.length < 10) {
    return Response.json(
      { error: 'Judul kop dokumen (min. 3 karakter) dan isi format dokumen (min. 10 karakter) wajib diisi.' },
      { status: 400 }
    );
  }

  try {
    const saved = await prisma.documentTemplate.upsert({
      where: { key },
      create: {
        key,
        name: String(body.name || base.name).trim(),
        category: String(body.category || base.category).trim(),
        headerTitle,
        headerSubtitle: String(body.headerSubtitle || '').trim() || null,
        bodyTemplate,
        footerNote: String(body.footerNote || '').trim() || null,
        docxFileUrl: base.docxFileUrl,
        updatedBy: user.name || user.email,
      },
      update: {
        name: String(body.name || base.name).trim(),
        headerTitle,
        headerSubtitle: String(body.headerSubtitle || '').trim() || null,
        bodyTemplate,
        footerNote: String(body.footerNote || '').trim() || null,
        updatedBy: user.name || user.email,
      },
    });
    return Response.json({
      template: saved,
      message: `Format dokumen "${saved.name}" berhasil diperbarui.`,
    });
  } catch (err) {
    console.error('Failed to update document template:', err);
    return Response.json(
      { error: 'Gagal menyimpan format dokumen. Pastikan skema database sudah disinkronkan (npx prisma db push).' },
      { status: 500 }
    );
  }
}

export async function POST(request) {
  const { user, error } = await requireRole(EDITOR_ROLES);
  if (error) return error;

  const formData = await request.formData();
  const key = String(formData.get('key') || '').trim();
  const file = formData.get('file');

  const base = DEFAULT_DOCUMENT_TEMPLATES.find((t) => t.key === key);
  if (!base) {
    return Response.json({ error: 'Template dokumen tidak ditemukan.' }, { status: 404 });
  }
  if (!file || typeof file === 'string') {
    return Response.json({ error: 'File template .docx wajib dipilih.' }, { status: 400 });
  }
  if (!(file.name || '').toLowerCase().endsWith('.docx')) {
    return Response.json({ error: 'File pengganti template wajib berformat .docx.' }, { status: 400 });
  }
  if (file.size > MAX_DOCUMENT_SIZE_BYTES) {
    return Response.json({ error: `Ukuran file maksimal ${MAX_DOCUMENT_SIZE_MB} MB.` }, { status: 400 });
  }

  try {
    const fileName = base.docxFileUrl
      ? path.basename(base.docxFileUrl)
      : `Template_${key}_LKBH_STHM.docx`;
    const templatesDir = path.join(process.cwd(), 'public', 'templates');
    await fs.mkdir(templatesDir, { recursive: true });
    const destPath = path.join(templatesDir, fileName);
    const buffer = Buffer.from(await file.arrayBuffer());
    await fs.writeFile(destPath, buffer);
    const publicUrl = `/templates/${fileName}`;

    try {
      await prisma.documentTemplate.upsert({
        where: { key },
        create: {
          key,
          name: base.name,
          category: base.category,
          headerTitle: base.headerTitle,
          headerSubtitle: base.headerSubtitle,
          bodyTemplate: base.bodyTemplate,
          footerNote: base.footerNote,
          docxFileUrl: publicUrl,
          updatedBy: user.name || user.email,
        },
        update: {
          docxFileUrl: publicUrl,
          updatedBy: user.name || user.email,
        },
      });
    } catch {
      // File on disk already updated even if DB table not pushed yet
    }

    return Response.json({
      docxFileUrl: publicUrl,
      message: `File template "${fileName}" berhasil diperbarui.`,
    });
  } catch (err) {
    console.error('Failed to upload template docx:', err);
    return Response.json({ error: 'Gagal menyimpan file template .docx.' }, { status: 500 });
  }
}
