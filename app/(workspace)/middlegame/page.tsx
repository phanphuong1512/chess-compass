import { pageMetadata } from '@/lib/i18n/server';

export const generateMetadata = () =>
  pageMetadata(
    'Middlegame Tactics',
    'Practice all 18 chess tactical motifs from Lichess Practice: pins, skewers, forks, zugzwang, Greek gift, interference, and more.'
  );

export default function MiddlegamePage() {
  return null;
}
