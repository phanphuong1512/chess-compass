import type { TacticTopic } from './types';

export const TACTICS_PROGRESS_KEY = 'cc_tactics_progress';

export type TacticsProgressMap = Record<string, string[]>;

export function parseTacticsProgress(raw: string | null): TacticsProgressMap {
  if (!raw) return {};
  try {
    const parsed: unknown = JSON.parse(raw);
    if (typeof parsed !== 'object' || parsed === null || Array.isArray(parsed)) return {};
    const out: TacticsProgressMap = {};
    for (const [topicId, value] of Object.entries(parsed as Record<string, unknown>)) {
      if (!Array.isArray(value)) continue;
      const seen = new Set<string>();
      for (const item of value) {
        if (typeof item === 'string' && item.length > 0) seen.add(item);
      }
      if (seen.size > 0) out[topicId] = [...seen];
    }
    return out;
  } catch {
    return {};
  }
}

export function markExerciseSolved(
  map: TacticsProgressMap,
  topicId: string,
  exerciseId: string
): TacticsProgressMap {
  const existing = map[topicId] ?? [];
  if (existing.includes(exerciseId)) return map;
  return {
    ...map,
    [topicId]: [...existing, exerciseId],
  };
}

export function resetTopicProgress(map: TacticsProgressMap, topicId: string): TacticsProgressMap {
  if (!(topicId in map)) return map;
  const next = { ...map };
  delete next[topicId];
  return next;
}

export function topicProgress(
  topic: TacticTopic,
  map: TacticsProgressMap
): { solved: number; total: number; done: boolean } {
  const validIds = new Set(topic.exercises.map((e) => e.id));
  const solvedIds = new Set((map[topic.id] ?? []).filter((id) => validIds.has(id)));
  const solved = solvedIds.size;
  const total = topic.exercises.length;
  return { solved, total, done: total > 0 && solved >= total };
}

export function overallProgress(
  topics: TacticTopic[],
  map: TacticsProgressMap
): { topicsDone: number; topicsTotal: number; exercisesSolved: number; exercisesTotal: number } {
  let topicsDone = 0;
  let exercisesSolved = 0;
  let exercisesTotal = 0;
  for (const topic of topics) {
    const p = topicProgress(topic, map);
    if (p.done) topicsDone += 1;
    exercisesSolved += p.solved;
    exercisesTotal += p.total;
  }
  return {
    topicsDone,
    topicsTotal: topics.length,
    exercisesSolved,
    exercisesTotal,
  };
}
