import { requestLocale, serverT } from '@/lib/i18n/server';
import { GUIDE_ROOT, ORGANIZATION, SITE_URL } from '@/lib/seo/site';

const SITE_LD = JSON.stringify({ '@context': 'https://schema.org', '@type': 'WebSite', name: 'Chess Compass', url: SITE_URL, publisher: ORGANIZATION });

/** The workspace draws the page in the browser; this is what a reader without JavaScript gets. */
export default async function WorkspaceHomePage() {
  const t = await serverT();
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: SITE_LD }} />
      <noscript>
        <h1>{t('Know your next move, and why.')}</h1>
        <p>{t('Build a transposition-aware opening repertoire, drill it with spaced repetition, and scout opponents from their real games.')}</p>
        <a href={GUIDE_ROOT[await requestLocale()]}>{t('Opening guides')}</a>
      </noscript>
    </>
  );
}
