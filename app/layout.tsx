import type { Metadata, Viewport } from 'next';
import '@fontsource-variable/archivo/wdth.css';
import './globals.css';

export const metadata: Metadata = {
  title: 'Chess Compass: opening repertoire trainer',
  description: 'Build a transposition-aware opening repertoire, drill it with spaced repetition, and scout opponents from their real games.',
};

export const viewport: Viewport = {
  themeColor: [
    { media: '(prefers-color-scheme: light)', color: '#f3f5f9' },
    { media: '(prefers-color-scheme: dark)', color: '#151a26' },
  ],
};

// Runs before paint so the stored or OS theme applies without a flash.
const themeScript = `(function(){try{var t=localStorage.getItem('cc_theme');if(t!=='light'&&t!=='dark'){t=matchMedia('(prefers-color-scheme: dark)').matches?'dark':'light'}document.documentElement.dataset.theme=t}catch(e){}})()`;

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
      </head>
      <body className="antialiased bg-canvas text-fg">
        {children}
      </body>
    </html>
  );
}
