'use client';

import React from 'react';
import { GraduationCap } from 'lucide-react';
import CornerNotice from './CornerNotice';
import { useI18n } from '@/components/i18n/I18nProvider';

const DISMISSED_KEY = 'cc:first-lesson-dismissed';

/** For someone who has a repertoire and has never learned a line: offers the first lesson, until closed once. */
export default function FirstLessonNotice({ name, onStart }: { name: string; onStart: () => void }) {
  const { t } = useI18n();
  const [open, setOpen] = React.useState(() => {
    try {
      return !localStorage.getItem(DISMISSED_KEY);
    } catch {
      return true;
    }
  });
  if (!open) return null;
  return (
    <CornerNotice
      icon={GraduationCap}
      title={t('Your first lesson is ready')}
      body={t('Learn the first line of {name} now, move by move on the board.', { name })}
      action={{ label: t('Learn the first line'), onClick: onStart, cta: 'first-lesson' }}
      onClose={() => {
        setOpen(false);
        try {
          localStorage.setItem(DISMISSED_KEY, '1');
        } catch {
          // storage blocked: closed for this visit
        }
      }}
    />
  );
}
