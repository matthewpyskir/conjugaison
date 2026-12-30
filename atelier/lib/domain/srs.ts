import { fsrs, type Card, type Grade } from "ts-fsrs";

/** Day-level scheduling: a forgotten card is shown again within the session, but its next real test is tomorrow. */
const scheduler = fsrs({ request_retention: 0.9, enable_short_term: false, enable_fuzz: true, maximum_interval: 730 });

export type CardState = {
  due: Date; stability: number; difficulty: number; scheduledDays: number; learningSteps: number;
  reps: number; lapses: number; state: number; lastReview: Date | null;
};

export function schedule(card: CardState, rating: 1 | 2 | 3 | 4, now = new Date()): CardState {
  const input: Card = {
    due: card.due, stability: card.stability, difficulty: card.difficulty, elapsed_days: 0,
    scheduled_days: card.scheduledDays, learning_steps: card.learningSteps, reps: card.reps, lapses: card.lapses,
    state: card.state, last_review: card.lastReview ?? undefined,
  };
  const { card: next } = scheduler.next(input, now, rating as Grade);
  return {
    due: next.due, stability: next.stability, difficulty: next.difficulty, scheduledDays: next.scheduled_days,
    learningSteps: next.learning_steps, reps: next.reps, lapses: next.lapses, state: next.state, lastReview: now,
  };
}

/** Alternate languages so that no two neighbours share one where that can be avoided. */
export function interleave<T>(items: T[], groupOf: (t: T) => string): T[] {
  const groups = new Map<string, T[]>();
  for (const i of items) groups.set(groupOf(i), [...(groups.get(groupOf(i)) ?? []), i]);
  const out: T[] = [];
  let last = "";
  while (groups.size) {
    const order = [...groups.entries()].sort((a, b) => b[1].length - a[1].length);
    const [key, list] = order.find(([k]) => k !== last) ?? order[0]!;
    out.push(list.shift()!);
    last = key;
    if (!list.length) groups.delete(key);
  }
  return out;
}
