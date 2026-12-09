/**
 * Script standalone untuk Windows Task Scheduler / Cron (Backup otomatis 2 minggu sekali).
 * Jalankan: node scripts/auto-backup.mjs
 */
import { checkAndRunScheduledBackup } from '../lib/backup.js';

checkAndRunScheduledBackup()
  .then((res) => {
    if (res.ran) {
      console.log('Backup otomatis 2 minggu berhasil dibuat:', res.backup.fileName);
    } else {
      console.log('Belum jatuh tempo backup otomatis. Jadwal berikutnya:', res.schedule?.nextAutoBackupAt || 'Nonaktif');
    }
    process.exit(0);
  })
  .catch((err) => {
    console.error('Gagal menjalankan backup otomatis:', err);
    process.exit(1);
  });
