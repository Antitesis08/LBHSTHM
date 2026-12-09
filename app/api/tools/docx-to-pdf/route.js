import React from 'react';
import JSZip from 'jszip';
import { Document, Page, Text, View, StyleSheet, renderToBuffer } from '@react-pdf/renderer';
import { getSessionUser } from '../../../../lib/auth';
import { MAX_DOCUMENT_SIZE_BYTES, MAX_DOCUMENT_SIZE_MB } from '../../../../lib/fileLimits';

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

  // Match top-level tables and paragraphs in document order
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

  try {
    const arrayBuffer = await file.arrayBuffer();
    const zip = await JSZip.loadAsync(arrayBuffer);
    const docEntry = zip.file('word/document.xml');
    if (!docEntry) {
      return Response.json({ error: 'Struktur file DOCX tidak valid.' }, { status: 400 });
    }

    const docXml = await docEntry.async('string');
    const blocks = parseDocxBlocks(docXml);
    const baseName = fileName.replace(/\.docx$/i, '');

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

    const pdfBuffer = await renderToBuffer(pdfElement);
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
  }
}
