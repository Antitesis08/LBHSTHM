import React from 'react';
import fs from 'fs/promises';
import os from 'os';
import path from 'path';
import { execFile } from 'child_process';
import { promisify } from 'util';
import JSZip from 'jszip';
import { Document, Page, Text, View, StyleSheet, renderToBuffer } from '@react-pdf/renderer';
import { getSessionUser } from '../../../../lib/auth';
import { MAX_DOCUMENT_SIZE_BYTES, MAX_DOCUMENT_SIZE_MB } from '../../../../lib/fileLimits';

const execFileAsync = promisify(execFile);

const styles = StyleSheet.create({
  page: {
    paddingTop: 42,
    paddingBottom: 42,
    paddingHorizontal: 46,
    fontFamily: 'Helvetica',
    fontSize: 10.5,
    lineHeight: 1.45,
    color: '#111827',
  },
  header: {
    borderBottomWidth: 1,
    borderBottomColor: '#cbd5e1',
    paddingBottom: 8,
    marginBottom: 14,
  },
  headerTitle: {
    fontSize: 12,
    fontWeight: 'bold',
    color: '#0f172a',
  },
  headerSub: {
    fontSize: 8.5,
    color: '#64748b',
    marginTop: 2,
  },
  paragraph: {
    marginBottom: 7,
  },
  table: {
    marginTop: 6,
    marginBottom: 10,
    borderWidth: 0.75,
    borderColor: '#94a3b8',
  },
  tableRow: {
    flexDirection: 'row',
    borderBottomWidth: 0.5,
    borderBottomColor: '#cbd5e1',
  },
  tableCell: {
    flex: 1,
    padding: 5,
    fontSize: 9.5,
    borderRightWidth: 0.5,
    borderRightColor: '#cbd5e1',
  },
});

function decodeXmlEntities(str) {
  return String(str || '')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&apos;/g, "'");
}

function extractTextFromXmlFragment(xml) {
  const matches = xml.match(/<w:t[^>]*>([\s\S]*?)<\/w:t>/g) || [];
  return matches
    .map((m) => decodeXmlEntities(m.replace(/<[^>]+>/g, '')))
    .join('')
    .trim();
}

function parseDocxBlocks(docXml) {
  const blocks = [];
  const bodyMatch = docXml.match(/<w:body[^>]*>([\s\S]*?)<\/w:body>/);
  const body = bodyMatch ? bodyMatch[1] : docXml;

  const tokenRegex = /<w:tbl[\s\S]*?<\/w:tbl>|<w:p\b[\s\S]*?<\/w:p>/g;
  let match;
  while ((match = tokenRegex.exec(body)) !== null) {
    const chunk = match[0];
    if (chunk.startsWith('<w:tbl')) {
      const rows = [];
      const rowMatches = chunk.match(/<w:tr[\s\S]*?<\/w:tr>/g) || [];
      for (const rXml of rowMatches) {
        const cellMatches = rXml.match(/<w:tc[\s\S]*?<\/w:tc>/g) || [];
        const cells = cellMatches.map((cXml) => {
          const ps = cXml.match(/<w:p\b[\s\S]*?<\/w:p>/g) || [];
          return ps.map(extractTextFromXmlFragment).filter(Boolean).join('\n');
        });
        if (cells.some(Boolean)) rows.push(cells);
      }
      if (rows.length > 0) blocks.push({ type: 'table', rows });
    } else {
      const text = extractTextFromXmlFragment(chunk);
      if (text) blocks.push({ type: 'paragraph', text });
    }
  }
  return blocks;
}

async function convertViaMicrosoftWord(inPath, outPath) {
  if (process.platform !== 'win32') return null;

  const psScript = [
    '$ErrorActionPreference = "Stop"',
    '$word = $null',
    '$doc = $null',
    'try {',
    '  $word = New-Object -ComObject Word.Application',
    '  $word.Visible = $false',
    '  $word.DisplayAlerts = 0',
    '  $doc = $word.Documents.Open($env:WORD_IN_PATH, $false, $true)',
    '  $doc.ExportAsFixedFormat($env:WORD_OUT_PATH, 17)',
    '} finally {',
    '  if ($doc -ne $null) { try { $doc.Close($false) } catch {} }',
    '  if ($word -ne $null) { try { $word.Quit($false) } catch {} }',
    '}',
  ].join('; ');

  try {
    await execFileAsync(
      'powershell.exe',
      ['-NoProfile', '-NonInteractive', '-ExecutionPolicy', 'Bypass', '-Command', psScript],
      {
        timeout: 45000,
        env: {
          ...process.env,
          WORD_IN_PATH: inPath,
          WORD_OUT_PATH: outPath,
        },
      }
    );
    const pdfBuf = await fs.readFile(outPath);
    if (pdfBuf && pdfBuf.length > 0) return pdfBuf;
  } catch (err) {
    console.warn('Microsoft Word COM fallback triggered:', err?.message || err);
  }
  return null;
}

async function convertViaLibreOffice(inPath, tmpDir, outPath) {
  const candidates =
    process.platform === 'win32'
      ? [
          'C:\\Program Files\\LibreOffice\\program\\soffice.exe',
          'C:\\Program Files (x86)\\LibreOffice\\program\\soffice.exe',
          'soffice',
        ]
      : ['soffice', 'libreoffice'];

  for (const bin of candidates) {
    try {
      await execFileAsync(
        bin,
        ['--headless', '--convert-to', 'pdf', '--outdir', tmpDir, inPath],
        { timeout: 45000 }
      );
      const pdfBuf = await fs.readFile(outPath);
      if (pdfBuf && pdfBuf.length > 0) return pdfBuf;
    } catch {
      // Try next binary candidate
    }
  }
  return null;
}

async function convertViaInternalFallback(arrayBuffer, baseName) {
  const zip = await JSZip.loadAsync(arrayBuffer);
  const docEntry = zip.file('word/document.xml');
  if (!docEntry) {
    throw new Error('INVALID_DOCX');
  }

  const docXml = await docEntry.async('string');
  const blocks = parseDocxBlocks(docXml);

  const pdfElement = React.createElement(
    Document,
    { title: baseName },
    React.createElement(
      Page,
      { size: 'A4', style: styles.page },
      React.createElement(
        View,
        { style: styles.header },
        React.createElement(Text, { style: styles.headerTitle }, baseName),
        React.createElement(
          Text,
          { style: styles.headerSub },
          'Dikonversi otomatis dari DOCX ke PDF melalui Sistem Informasi LKBH STHM'
        )
      ),
      blocks.length === 0
        ? React.createElement(Text, { style: styles.paragraph }, '(Dokumen tidak memiliki teks yang dapat dibaca)')
        : blocks.map((b, idx) => {
            if (b.type === 'table') {
              return React.createElement(
                View,
                { key: `tbl-${idx}`, style: styles.table },
                b.rows.map((row, rIdx) =>
                  React.createElement(
                    View,
                    { key: `r-${rIdx}`, style: styles.tableRow },
                    row.map((cell, cIdx) =>
                      React.createElement(Text, { key: `c-${cIdx}`, style: styles.tableCell }, cell || ' ')
                    )
                  )
                )
              );
            }
            return React.createElement(Text, { key: `p-${idx}`, style: styles.paragraph }, b.text);
          })
    )
  );

  return await renderToBuffer(pdfElement);
}

export async function POST(request) {
  const user = await getSessionUser();
  if (!user) {
    return Response.json({ error: 'Silakan login terlebih dahulu.' }, { status: 401 });
  }

  const formData = await request.formData();
  const file = formData.get('file');
  if (!file || typeof file === 'string') {
    return Response.json({ error: 'File DOCX wajib dipilih.' }, { status: 400 });
  }

  const fileName = file.name || 'dokumen.docx';
  if (!fileName.toLowerCase().endsWith('.docx')) {
    return Response.json({ error: 'Hanya file berformat .docx yang dapat dikonversi ke PDF.' }, { status: 400 });
  }

  if (file.size > MAX_DOCUMENT_SIZE_BYTES) {
    return Response.json({ error: `Ukuran file DOCX maksimal ${MAX_DOCUMENT_SIZE_MB} MB.` }, { status: 400 });
  }

  let tmpDir = null;
  try {
    const arrayBuffer = await file.arrayBuffer();
    const zip = await JSZip.loadAsync(arrayBuffer);
    if (!zip.file('word/document.xml')) {
      return Response.json({ error: 'Struktur file DOCX tidak valid.' }, { status: 400 });
    }

    const baseName = fileName.replace(/\.docx$/i, '');
    tmpDir = await fs.mkdtemp(path.join(os.tmpdir(), 'lkbh-docx-'));
    const inPath = path.join(tmpDir, 'input.docx');
    const outPath = path.join(tmpDir, 'input.pdf');
    await fs.writeFile(inPath, Buffer.from(arrayBuffer));

    let pdfBuffer = await convertViaMicrosoftWord(inPath, outPath);
    if (!pdfBuffer) {
      pdfBuffer = await convertViaLibreOffice(inPath, tmpDir, outPath);
    }
    if (!pdfBuffer) {
      pdfBuffer = await convertViaInternalFallback(arrayBuffer, baseName);
    }

    const safeOutName = `${baseName.replace(/[^a-zA-Z0-9._ -]/g, '_')}.pdf`;

    return new Response(pdfBuffer, {
      status: 200,
      headers: {
        'Content-Type': 'application/pdf',
        'Content-Disposition': `attachment; filename="${safeOutName}"`,
      },
    });
  } catch (err) {
    console.error('DOCX to PDF conversion error:', err);
    return Response.json({ error: 'Gagal mengonversi file DOCX ke PDF. Pastikan file .docx tidak rusak.' }, { status: 500 });
  } finally {
    if (tmpDir) {
      await fs.rm(tmpDir, { recursive: true, force: true }).catch(() => {});
    }
  }
}
