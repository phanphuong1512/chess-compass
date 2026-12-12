import { FUNDAMENTAL_TOPICS } from './fundamental';
import { ADVANCED_TOPICS } from './advanced';
import type { TacticId, TacticSection, TacticTopic } from './types';

export const TACTIC_SECTIONS: TacticSection[] = [
  {
    id: 'fundamental',
    title: 'Fundamental tactics',
    subtitle: 'Eight core tactical patterns every player relies on in the middlegame.',
  },
  {
    id: 'advanced',
    title: 'Advanced tactics',
    subtitle: 'Ten sharper combinations to spot hidden sacrifices and tactical themes.',
  },
];

export const TACTIC_TOPICS: TacticTopic[] = [...FUNDAMENTAL_TOPICS, ...ADVANCED_TOPICS];

export function topicById(id: string): TacticTopic | undefined {
  return TACTIC_TOPICS.find((t) => t.id === id);
}

export function nextTopic(id: TacticId): TacticTopic | null {
  const index = TACTIC_TOPICS.findIndex((t) => t.id === id);
  if (index < 0 || index >= TACTIC_TOPICS.length - 1) return null;
  return TACTIC_TOPICS[index + 1];
}

/** All translatable English strings defined in the tactics curriculum. */
export function tacticsCatalogTexts(): string[] {
  const keys: string[] = [];
  for (const s of TACTIC_SECTIONS) {
    keys.push(s.title, s.subtitle);
  }
  for (const topic of TACTIC_TOPICS) {
    keys.push(topic.title, topic.subtitle, topic.concept);
    for (const ex of topic.exercises) {
      keys.push(ex.title, ex.prompt, ex.explanation);
    }
  }
  return keys;
}
