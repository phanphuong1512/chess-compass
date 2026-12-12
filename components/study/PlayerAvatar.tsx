'use client';

import React from 'react';
import { Bird, Cat, Dog, Fish, Rabbit, Snail, Squirrel, Turtle, type LucideIcon } from 'lucide-react';
import type { AnimalAvatar, PublicAvatar } from '@/lib/progress/identity';

export const ANIMAL_ICON: Record<AnimalAvatar, { Icon: LucideIcon; tone: string; label: string }> = {
  cat: { Icon: Cat, tone: 'bg-warn/20 text-warn', label: 'Cat' },
  dog: { Icon: Dog, tone: 'bg-ink/20 text-ink', label: 'Dog' },
  rabbit: { Icon: Rabbit, tone: 'bg-loss/15 text-loss', label: 'Rabbit' },
  bird: { Icon: Bird, tone: 'bg-win/20 text-win', label: 'Bird' },
  squirrel: { Icon: Squirrel, tone: 'bg-warn/15 text-warn', label: 'Squirrel' },
  turtle: { Icon: Turtle, tone: 'bg-win/15 text-win', label: 'Turtle' },
  fish: { Icon: Fish, tone: 'bg-ink/15 text-ink', label: 'Fish' },
  snail: { Icon: Snail, tone: 'bg-fg/10 text-fg', label: 'Snail' },
};

const INITIAL_TONES = ['bg-ink/20 text-ink', 'bg-win/20 text-win', 'bg-warn/20 text-warn', 'bg-loss/20 text-loss', 'bg-fg/10 text-fg'];

function toneFor(name: string): string {
  let h = 0;
  for (const c of name) h = (h * 31 + c.charCodeAt(0)) >>> 0;
  return INITIAL_TONES[h % INITIAL_TONES.length];
}

/** A player's avatar: their Google picture, the animal they picked, or their initial. */
export default function PlayerAvatar({ avatar, name, size }: { avatar?: PublicAvatar | null; name: string; size: number }) {
  const [broken, setBroken] = React.useState(false);
  const box = { width: size, height: size };
  if (avatar?.kind === 'google' && !broken) {
    return (
      // eslint-disable-next-line @next/next/no-img-element
      <img
        src={avatar.url}
        alt=""
        width={size}
        height={size}
        referrerPolicy="no-referrer"
        loading="lazy"
        onError={() => setBroken(true)}
        style={box}
        className="shrink-0 rounded-full bg-sunken object-cover"
      />
    );
  }
  if (avatar?.kind === 'animal') {
    const { Icon, tone } = ANIMAL_ICON[avatar.id];
    return (
      <span aria-hidden="true" style={box} className={`flex shrink-0 items-center justify-center rounded-full ${tone}`}>
        <Icon style={{ width: size * 0.55, height: size * 0.55 }} strokeWidth={1.75} />
      </span>
    );
  }
  return (
    <span
      aria-hidden="true"
      style={{ ...box, fontSize: Math.round(size * 0.4) }}
      className={`flex shrink-0 items-center justify-center rounded-full font-bold ${toneFor(name)}`}
    >
      {name.trim().charAt(0).toUpperCase() || '?'}
    </span>
  );
}
