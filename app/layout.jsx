import { Poppins, DM_Sans, Space_Grotesk } from 'next/font/google';
import '../src/styles.css';
import MotionProvider from '../src/components/MotionProvider';
import GlobalToast from '../src/components/GlobalToast';
import DisplayScaleButton from '../src/components/DisplayScaleButton';

const poppins = Poppins({
  subsets: ['latin'],
  weight: ['400', '500', '600', '700'],
  variable: '--font-poppins',
  display: 'swap',
});

const dmSans = DM_Sans({
  subsets: ['latin'],
  weight: ['400', '500', '600', '700'],
  variable: '--font-dm-sans',
  display: 'swap',
});

const spaceGrotesk = Space_Grotesk({
  subsets: ['latin'],
  weight: ['500', '600', '700'],
  variable: '--font-space-grotesk',
  display: 'swap',
});

export const metadata = {
  title: 'LBH STHM | Layanan Bantuan Hukum',
  description: 'Layanan konsultasi dan bantuan hukum LBH STHM.',
};

export default function RootLayout({ children }) {
  return (
    <html lang="id" className={`${poppins.variable} ${dmSans.variable} ${spaceGrotesk.variable}`}>
      <body>
        <MotionProvider>
          {children}
          <GlobalToast />
          <DisplayScaleButton />
        </MotionProvider>
      </body>
    </html>
  );
}
