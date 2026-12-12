'use client';

import React from 'react';
import { useI18n } from '@/components/i18n/I18nProvider';
import { tk } from '@/lib/i18n';
import { PIECE_SETS } from '@/lib/board/prefs';

/**
 * About and credits. Lists only what the site really uses: the data it reads, the engine it
 * ships, the libraries in package.json, and the art and fonts on screen. Names and licences are
 * not translated; the line saying what each one does is.
 */

interface Credit {
  name: string;
  href: string;
  role: string;
  roleVars?: Record<string, string>;
  licence: string;
  licenceHref?: string;
}

interface Section {
  title: string;
  note?: string;
  items: Credit[];
}

const SECTIONS: Section[] = [
  {
    title: tk('Data'),
    note: tk('Requests go straight to these public services. Chess Compass stores only what you save to your own repertoire.'),
    items: [
      {
        name: 'Lichess Opening Explorer',
        href: 'https://lichess.org/api#tag/Opening-Explorer',
        role: tk('Master and online game statistics in the explorer, the scout and the opening library.'),
        licence: 'Lichess API',
        licenceHref: 'https://lichess.org/api',
      },
      {
        name: 'Lichess cloud evaluation',
        href: 'https://lichess.org/api#tag/Analysis',
        role: tk('Stored engine evaluations, used before running the engine in your browser.'),
        licence: 'Lichess API',
        licenceHref: 'https://lichess.org/api',
      },
      {
        name: 'Lichess puzzles',
        href: 'https://database.lichess.org/#puzzles',
        role: tk('Tactical puzzles and the puzzles in middlegame lessons.'),
        licence: 'CC0',
        licenceHref: 'https://creativecommons.org/publicdomain/zero/1.0/',
      },
      {
        name: 'Syzygy tablebases (Lichess)',
        href: 'https://tablebase.lichess.ovh',
        role: tk('Exact results for endgames with up to seven pieces, and the defence in endgame lessons.'),
        licence: 'Lichess API',
        licenceHref: 'https://lichess.org/api',
      },
      {
        name: 'Lichess studies and broadcasts',
        href: 'https://lichess.org/api#tag/Studies',
        role: tk('Importing a public study or a tournament broadcast you link to.'),
        licence: 'Lichess API',
        licenceHref: 'https://lichess.org/api',
      },
      {
        name: 'Chess.com Published-Data API',
        href: 'https://www.chess.com/news/view/published-data-api',
        role: tk('Your public Chess.com games, for game review, statistics and building a repertoire.'),
        licence: 'Chess.com API',
        licenceHref: 'https://www.chess.com/news/view/published-data-api',
      },
      {
        name: 'lichess-org/chess-openings',
        href: 'https://github.com/lichess-org/chess-openings',
        role: tk('Opening names and ECO codes.'),
        licence: 'CC0',
        licenceHref: 'https://creativecommons.org/publicdomain/zero/1.0/',
      },
    ],
  },
  {
    title: tk('Engine'),
    note: tk('The engine runs in your browser. It is free software: you may get its source code and the licence text below.'),
    items: [
      {
        name: 'Stockfish 19',
        href: 'https://github.com/official-stockfish/Stockfish',
        role: tk('Analysis, game review and engine lines.'),
        licence: 'GPL-3.0',
        licenceHref: '/stockfish/COPYING.txt',
      },
      {
        name: 'stockfish.js (lite WebAssembly build)',
        href: 'https://github.com/nmrugg/stockfish.js',
        role: tk('The build of Stockfish that runs in the browser.'),
        licence: 'GPL-3.0',
        licenceHref: '/stockfish/COPYING.txt',
      },
    ],
  },
  {
    title: tk('Board and pieces'),
    items: [
      {
        name: 'chessground',
        href: 'https://github.com/lichess-org/chessground',
        role: tk('The interactive board.'),
        licence: 'GPL-3.0-or-later',
        licenceHref: 'https://github.com/lichess-org/chessground/blob/master/LICENSE',
      },
      {
        name: 'cburnett',
        href: 'https://commons.wikimedia.org/wiki/Category:SVG_chess_pieces',
        role: tk('Piece set by Colin M.L. Burnett, also used for the difficulty icons.'),
        licence: 'GPLv2+',
        licenceHref: 'https://www.gnu.org/licenses/old-licenses/gpl-2.0.html',
      },
      ...PIECE_SETS.filter((p) => p.id !== 'cburnett').map((p) => ({
        name: p.name,
        href: 'https://github.com/lichess-org/lila/blob/master/COPYING.md',
        role: tk('Piece set by {author}, as published with Lichess. Choose it in Settings.'),
        roleVars: { author: p.author },
        licence: p.license,
        licenceHref: p.licenseUrl,
      })),
      {
        name: 'chess.js',
        href: 'https://github.com/jhlywa/chess.js',
        role: tk('Move rules, FEN and PGN.'),
        licence: 'BSD-2-Clause',
        licenceHref: 'https://github.com/jhlywa/chess.js/blob/master/LICENSE',
      },
    ],
  },
  {
    title: tk('Software'),
    items: [
      { name: 'Next.js', href: 'https://nextjs.org', role: tk('Web framework.'), licence: 'MIT' },
      { name: 'React', href: 'https://react.dev', role: tk('User interface.'), licence: 'MIT' },
      { name: 'Tailwind CSS', href: 'https://tailwindcss.com', role: tk('Styling.'), licence: 'MIT' },
      {
        name: 'ts-fsrs',
        href: 'https://github.com/open-spaced-repetition/ts-fsrs',
        role: tk('FSRS memory model for the adaptive review schedule.'),
        licence: 'MIT',
      },
      { name: 'Dexie.js', href: 'https://dexie.org', role: tk('Offline storage in your browser.'), licence: 'Apache-2.0' },
      { name: 'Framer Motion', href: 'https://motion.dev', role: tk('Animation.'), licence: 'MIT' },
      { name: 'jose', href: 'https://github.com/panva/jose', role: tk('Sign-in tokens.'), licence: 'MIT' },
      { name: 'Lucide', href: 'https://lucide.dev', role: tk('Icons.'), licence: 'ISC' },
      { name: 'Phosphor Icons', href: 'https://phosphoricons.com', role: tk('Icons.'), licence: 'MIT' },
      { name: 'OpenNext for Cloudflare', href: 'https://opennext.js.org/cloudflare', role: tk('Running the site on Cloudflare Workers.'), licence: 'MIT' },
    ],
  },
  {
    title: tk('Fonts'),
    items: [
      { name: 'Be Vietnam Pro', href: 'https://fonts.google.com/specimen/Be+Vietnam+Pro', role: tk('All text on the site.'), licence: 'OFL-1.1' },
      { name: 'Roboto', href: 'https://fonts.google.com/specimen/Roboto', role: tk('The Google sign-in button.'), licence: 'OFL-1.1' },
    ],
  },
];

const OWN_WORK: Array<[string, string]> = [
  [
    tk('Opening library'),
    tk('Each course is built from the moves masters play most often, checked with Stockfish, then cut to the lines you are likely to meet. The plans and explanations are written for this site.'),
  ],
  [
    tk('Endgames'),
    tk('Positions chosen for this site in the chapter order of the classic endgame syllabus, checked with the tablebases. They are not copied from any book.'),
  ],
  [
    tk('Middlegame lessons'),
    tk('The explanations are written for this site; the example puzzles come from the Lichess puzzle database.'),
  ],
  [
    tk('Spaced repetition'),
    tk('The 1-3-7-14-30 day ladder and the review rules are our own; the adaptive mode uses the FSRS memory model through ts-fsrs.'),
  ],
];

const LINK = 'font-medium text-fg underline decoration-line underline-offset-2 transition-colors hover:decoration-fg';

function ExternalLink({ href, children, className = LINK }: { href: string; children: React.ReactNode; className?: string }) {
  const external = /^https?:/.test(href);
  return (
    <a href={href} className={className} {...(external ? { target: '_blank', rel: 'noopener noreferrer' } : {})}>
      {children}
    </a>
  );
}

export default function AboutView() {
  const { t } = useI18n();
  return (
    <div className="mx-auto max-w-3xl space-y-10 pb-6">
      <header className="space-y-3">
        <h1 className="font-narrow text-2xl font-bold text-fg sm:text-3xl">{t('About')}</h1>
        <p className="text-sm leading-relaxed text-fg-2">
          {t('Chess Compass helps you build an opening repertoire, remember it and see where your own games leave it. It stands on free data and free software from the chess community, listed here with their licences.')}
        </p>
        <p className="text-xs text-fg-3">{t('Not affiliated with or endorsed by Chess.com or Lichess.')}</p>
      </header>

      <section aria-labelledby="about-own" className="space-y-4">
        <h2 id="about-own" className="text-xs font-semibold uppercase tracking-[0.12em] text-fg-3">
          {t('Made for this site')}
        </h2>
        <dl className="grid gap-x-6 gap-y-3 rounded-xl border border-line bg-surface p-4 text-sm sm:grid-cols-[10rem_minmax(0,1fr)]">
          {OWN_WORK.map(([k, v]) => (
            <React.Fragment key={k}>
              <dt className="font-semibold text-fg">{t(k)}</dt>
              <dd className="-mt-2 leading-relaxed text-fg-2 sm:mt-0">{t(v)}</dd>
            </React.Fragment>
          ))}
        </dl>
      </section>

      {SECTIONS.map((section, i) => (
        <section key={section.title} aria-labelledby={`about-s${i}`} className="space-y-3">
          <div className="space-y-1">
            <h2 id={`about-s${i}`} className="text-xs font-semibold uppercase tracking-[0.12em] text-fg-3">
              {t(section.title)}
            </h2>
            {section.note && <p className="text-xs leading-relaxed text-fg-3">{t(section.note)}</p>}
          </div>
          <ul className="divide-y divide-line overflow-hidden rounded-xl border border-line bg-surface">
            {section.items.map((item) => (
              <li key={item.name} className="flex flex-col gap-1 px-4 py-3 sm:flex-row sm:items-baseline sm:gap-4">
                <div className="min-w-0 flex-1">
                  <ExternalLink href={item.href}>{item.name}</ExternalLink>
                  <p className="mt-0.5 text-xs leading-relaxed text-fg-3">{t(item.role, item.roleVars)}</p>
                </div>
                {item.licenceHref ? (
                  <ExternalLink
                    href={item.licenceHref}
                    className="shrink-0 self-start rounded-full border border-line px-2 py-0.5 font-mono text-[11px] text-fg-2 transition-colors hover:border-fg-3 hover:text-fg"
                  >
                    {item.licence}
                  </ExternalLink>
                ) : (
                  <span className="shrink-0 self-start rounded-full border border-line px-2 py-0.5 font-mono text-[11px] text-fg-2">
                    {item.licence}
                  </span>
                )}
              </li>
            ))}
          </ul>
        </section>
      ))}

      <p className="text-xs leading-relaxed text-fg-3">
        {t('Something missing or wrong here? Tell us with the Feedback button and we will fix it.')}
      </p>
    </div>
  );
}
