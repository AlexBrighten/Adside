import type { Metadata, Viewport } from 'next';
import { Geist, Geist_Mono } from 'next/font/google';
import { Analytics } from '@vercel/analytics/next';
import { IntroPitchModal } from '@/components/IntroPitchModal';
import { PitchModalProvider } from '@/components/PitchModalProvider';
import './globals.css';

const geistSans = Geist({
  variable: '--font-geist-sans',
  subsets: ['latin'],
});

const geistMono = Geist_Mono({
  variable: '--font-geist-mono',
  subsets: ['latin'],
});

export const metadata: Metadata = {
  title: 'Adside Prospect Dashboard',
  description:
    'Prioritized Adside prospect shortlist, outreach draft workbench, pricing sensitivity models, and live multi-channel AI ad audits.',
  robots: {
    index: false,
    follow: false,
  },
};

export const viewport: Viewport = {
  themeColor: '#0144F5',
};

const themeInitScript = `
  try {
    var t = localStorage.getItem('adside_bento_theme_v1');
    if (t === 'dark' || t === 'light') {
      document.documentElement.setAttribute('data-theme', t);
    }
  } catch (e) {}
`;

export default function RootLayout({ children }: LayoutProps<'/'>) {
  return (
    <html
      lang="en"
      data-theme="light"
      suppressHydrationWarning
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeInitScript }} />
      </head>
      <body className="min-h-full flex flex-col">
        <PitchModalProvider>
          {children}
          <IntroPitchModal />
        </PitchModalProvider>
        <Analytics />
      </body>
    </html>
  );
}
