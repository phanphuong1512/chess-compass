import type { Metadata, Viewport } from 'next';
import '@fontsource-variable/archivo/wdth.css';
import './globals.css';

export const metadata: Metadata = {
  title: {
    default: 'Chess Compass: opening repertoire trainer',
    template: '%s · Chess Compass',
  },
  description: 'Build a transposition-aware opening repertoire, drill it with spaced repetition, and scout opponents from their real games.',
};

export const viewport: Viewport = {
  themeColor: '#151a26',
};

// Runs before paint so a stored theme applies without a flash; dark is the default.
const themeScript = `(function(){try{var t=localStorage.getItem('cc_theme');if(t!=='light'&&t!=='dark'){t='dark'}document.documentElement.dataset.theme=t}catch(e){}})()`;

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" data-theme="dark" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
      </head>
      <body className="antialiased bg-canvas text-fg">
        {children}
      </body>
    </html>
  );
}
