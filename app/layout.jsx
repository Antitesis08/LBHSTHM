import '../src/styles.css';
import GlobalToast from '../src/components/GlobalToast';

export const metadata = { title: 'LBH STHM | Layanan Bantuan Hukum', description: 'Layanan konsultasi dan bantuan hukum LBH STHM.' };

export default function RootLayout({ children }) {
  return (
    <html lang="id">
      <body>
        {children}
        <GlobalToast />
      </body>
    </html>
  );
}
