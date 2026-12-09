import React from 'react';
import { Document, Page, Text, View, StyleSheet, renderToBuffer } from '@react-pdf/renderer';

const styles = StyleSheet.create({
  page: {
    padding: 44,
    fontSize: 10,
    fontFamily: 'Helvetica',
    lineHeight: 1.5,
  },
  header: {
    textAlign: 'center',
    marginBottom: 16,
    borderBottomWidth: 2,
    borderBottomColor: '#1e293b',
    paddingBottom: 12,
  },
  orgName: {
    fontSize: 14,
    fontFamily: 'Helvetica-Bold',
    color: '#0f172a',
    marginBottom: 2,
  },
  orgSubtitle: {
    fontSize: 9,
    color: '#475569',
  },
  title: {
    fontSize: 12,
    fontFamily: 'Helvetica-Bold',
    textAlign: 'center',
    marginTop: 12,
    marginBottom: 14,
    color: '#0f172a',
    textDecoration: 'underline',
  },
  metaBox: {
    backgroundColor: '#f8fafc',
    borderWidth: 1,
    borderColor: '#cbd5e1',
    padding: 10,
    marginBottom: 14,
  },
  metaRow: {
    flexDirection: 'row',
    marginBottom: 4,
  },
  metaLabel: {
    width: '30%',
    fontFamily: 'Helvetica-Bold',
    color: '#334155',
  },
  metaValue: {
    width: '70%',
    color: '#0f172a',
  },
  sectionTitle: {
    fontSize: 11,
    fontFamily: 'Helvetica-Bold',
    color: '#0f172a',
    marginTop: 8,
    marginBottom: 6,
  },
  caseCard: {
    borderWidth: 1,
    borderColor: '#fecaca',
    backgroundColor: '#fef2f2',
    padding: 8,
    marginBottom: 8,
  },
  caseCode: {
    fontSize: 10,
    fontFamily: 'Helvetica-Bold',
    color: '#991b1b',
  },
  caseDetail: {
    fontSize: 9,
    color: '#334155',
    marginTop: 2,
  },
  notesBox: {
    borderWidth: 1,
    borderColor: '#cbd5e1',
    padding: 10,
    marginTop: 6,
    marginBottom: 16,
  },
  footer: {
    marginTop: 20,
    fontSize: 9,
    color: '#475569',
    textAlign: 'right',
  },
});

export async function renderLaporanAuditSop({
  sopKey,
  sopTitle,
  sopDescription,
  auditorName,
  notes,
  nonCompliantCases,
  recipientsText,
}) {
  const dateStr = new Intl.DateTimeFormat('id-ID', {
    dateStyle: 'long',
    timeStyle: 'short',
  }).format(new Date());

  const doc = (
    <Document>
      <Page size="A4" style={styles.page}>
        <View style={styles.header}>
          <Text style={styles.orgName}>DEWAN PENGAWAS LKBH STHM</Text>
          <Text style={styles.orgSubtitle}>
            Lembaga Konsultasi dan Bantuan Hukum Sekolah Tinggi Hukum Militer
          </Text>
        </View>

        <Text style={styles.title}>LAPORAN HASIL AUDIT KEPATUHAN SOP ({sopKey})</Text>

        <View style={styles.metaBox}>
          <View style={styles.metaRow}>
            <Text style={styles.metaLabel}>Matriks SOP Diaudit</Text>
            <Text style={styles.metaValue}>: {sopTitle}</Text>
          </View>
          <View style={styles.metaRow}>
            <Text style={styles.metaLabel}>Kriteria Kepatuhan</Text>
            <Text style={styles.metaValue}>: {sopDescription}</Text>
          </View>
          <View style={styles.metaRow}>
            <Text style={styles.metaLabel}>Tanggal Audit</Text>
            <Text style={styles.metaValue}>: {dateStr}</Text>
          </View>
          <View style={styles.metaRow}>
            <Text style={styles.metaLabel}>Pengirim (Auditor)</Text>
            <Text style={styles.metaValue}>: {auditorName} (Dewan Pengawas)</Text>
          </View>
          <View style={styles.metaRow}>
            <Text style={styles.metaLabel}>Ditujukan Kepada</Text>
            <Text style={styles.metaValue}>: {recipientsText}</Text>
          </View>
          <View style={styles.metaRow}>
            <Text style={styles.metaLabel}>Total Temuan</Text>
            <Text style={styles.metaValue}>: {nonCompliantCases.length} perkara belum patuh</Text>
          </View>
        </View>

        <Text style={styles.sectionTitle}>Daftar Perkara Tidak Sesuai Matriks {sopKey}</Text>
        {nonCompliantCases.length === 0 ? (
          <View style={styles.notesBox}>
            <Text>Seluruh perkara telah mematuhi standar {sopTitle} (0 temuan pelanggaran).</Text>
          </View>
        ) : (
          nonCompliantCases.map((c, idx) => (
            <View key={c.id || idx} style={styles.caseCard}>
              <Text style={styles.caseCode}>
                {idx + 1}. {c.code} — {c.title}
              </Text>
              <Text style={styles.caseDetail}>
                Klien: {c.clientName || '-'} | Konsultan: {c.consultantName || 'Belum ditugaskan'} | Status: {c.status}
              </Text>
              <Text style={styles.caseDetail}>Ketidaksesuaian: {c.issue}</Text>
            </View>
          ))
        )}

        {notes ? (
          <>
            <Text style={styles.sectionTitle}>Catatan & Rekomendasi Dewan Pengawas</Text>
            <View style={styles.notesBox}>
              <Text>{notes}</Text>
            </View>
          </>
        ) : null}

        <View style={styles.footer}>
          <Text>Diterbitkan secara otomatis oleh Sistem Pengawasan LKBH STHM</Text>
          <Text>{auditorName} — Dewan Pengawas</Text>
        </View>
      </Page>
    </Document>
  );

  return renderToBuffer(doc);
}
