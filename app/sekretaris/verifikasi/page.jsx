import { redirect } from 'next/navigation';
import { requireRole } from '../../../lib/auth';

export const metadata = {
  title: 'Verifikasi Berkas Hasil Perkara | LKBH STHM',
  description: 'Penelaahan dan persetujuan (ACC) berkas penyelesaian perkara oleh Sekretariat LKBH STHM.',
};

export default async function VerifikasiBerkasPage() {
  const { error } = await requireRole(['SEKRETARIS']);
  if (error) redirect('/unauthorized');

  redirect('/sekretaris/dossier');
}
