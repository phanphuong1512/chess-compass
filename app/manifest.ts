import type { MetadataRoute } from 'next';

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: 'Chess Compass',
    short_name: 'Chess Compass',
    description:
      'Build a transposition-aware opening repertoire, drill it with FSRS-6 spaced repetition, and scout opponents from real games.',
    start_url: '/repertoire',
    display: 'standalone',
    background_color: '#151a26',
    theme_color: '#151a26',
    icons: [
      { src: '/icon-192.png', sizes: '192x192', type: 'image/png' },
      { src: '/icon-512.png', sizes: '512x512', type: 'image/png' },
    ],
  };
}
