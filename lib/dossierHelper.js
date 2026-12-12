/**
 * Mengambil hanya dokumen hasil anonimisasi pada pengiriman terakhir (batch terbaru).
 * Jika sudah ada beberapa kali unggah pada waktu berbeda (misal setelah revisi),
 * unggahan lama tidak ikut ditampilkan atau masuk ke paket Dossier.
 */
export function getLatestAnonymizedDocs(docs = []) {
  const anonDocs = (docs || []).filter((d) => d.isAnonymized);
  if (anonDocs.length <= 1) return anonDocs;

  const sorted = [...anonDocs].sort(
    (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
  );
  const latestTs = new Date(sorted[0].createdAt).getTime();

  return sorted.filter((d) => Math.abs(latestTs - new Date(d.createdAt).getTime()) <= 60_000);
}
