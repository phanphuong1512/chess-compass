import type { Metadata, Viewport } from 'next';
import { cookies, headers } from 'next/headers';
import { Be_Vietnam_Pro } from 'next/font/google';
import { I18nProvider } from '@/components/i18n/I18nProvider';
import IconButtonTips from '@/components/ui/IconButtonTips';
import { LOCALE_COOKIE, parseLocale, translate } from '@/lib/i18n';
// Roboto 500: the font Google's "Sign in with Google" button template requires.
import '@fontsource/roboto/500.css';
import './globals.css';
import { boardThemeScript } from '@/lib/board/prefs';

const beVietnamPro = Be_Vietnam_Pro({
  subsets: ['latin', 'vietnamese'],
  weight: ['400', '500', '600', '700', '800'],
  variable: '--font-be-vietnam',
  display: 'swap',
});

export async function generateMetadata(): Promise<Metadata> {
  const cookieLocale = (await cookies()).get(LOCALE_COOKIE)?.value;
  const acceptLang = cookieLocale ? null : (await headers()).get('accept-language');
  const locale = cookieLocale
    ? parseLocale(cookieLocale)
    : acceptLang && /(?:^|,)\s*vi\b/i.test(acceptLang)
    ? 'vi'
    : 'en';
  return {
    title: {
      default: translate(locale, 'Chess Compass: opening repertoire trainer'),
      template: '%s · Chess Compass',
    },
    description: translate(
      locale,
      'Build a transposition-aware opening repertoire, drill it with spaced repetition, and scout opponents from their real games.'
    ),
    // Static files in public/: served as assets, so they never start the worker.
    icons: {
      icon: [
        // The version makes browsers drop the old favicon they keep.
        { url: '/favicon.ico?v=2', sizes: '16x16 32x32 48x48' },
        { url: '/icon-192.png?v=2', type: 'image/png', sizes: '192x192' },
      ],
      apple: { url: '/apple-icon.png?v=2', sizes: '180x180' },
    },
    manifest: '/manifest.webmanifest',
  };
}

export const viewport: Viewport = {
  themeColor: '#262421',
  viewportFit: 'cover',
};

// Runs before paint so a stored theme applies without a flash; dark is the default.
const themeScript = `(function(){try{var t=localStorage.getItem('cc_theme');if(t!=='light'&&t!=='dark'){t='dark'}document.documentElement.dataset.theme=t;if(localStorage.getItem('cc_last_account'))document.documentElement.dataset.lastAccount='1'}catch(e){}})()`;

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const cookieLocale = (await cookies()).get(LOCALE_COOKIE)?.value;
  const acceptLang = cookieLocale ? null : (await headers()).get('accept-language');
  const locale = cookieLocale
    ? parseLocale(cookieLocale)
    : acceptLang && /(?:^|,)\s*vi\b/i.test(acceptLang)
    ? 'vi'
    : 'en';
  return (
    <html lang={locale} data-theme="dark" className={beVietnamPro.variable} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
        <script dangerouslySetInnerHTML={{ __html: boardThemeScript() }} />
      </head>
      <body className="antialiased bg-canvas text-fg">
        <I18nProvider initialLocale={locale}>
          {children}
          <IconButtonTips />
        </I18nProvider>
      </body>
    </html>
  );
}
