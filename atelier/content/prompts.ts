/**
 * Writing tasks. The wording is in English on purpose: a prompt in the target language would hand over the vocabulary
 * the exercise is meant to test. Benchmarks are identical in every language and return about every three months.
 */
export type WritingTask = { key: string; title: string; prompt: string; benchmark: boolean; minutes: number };

export const TASKS: WritingTask[] = [
  { key: "b-anecdote", title: "Anecdote", benchmark: true, minutes: 10, prompt: "Tell a true story in which something went wrong and you came out looking slightly foolish. Make it funny." },
  { key: "b-argument", title: "Argument", benchmark: true, minutes: 15, prompt: "After a war or disaster, should a country rebuild its cities as they were, or use the chance to change them? Take a position and answer the strongest objection." },
  { key: "b-portrait", title: "Portrait", benchmark: true, minutes: 10, prompt: "Describe someone you admire so that a stranger would recognise them at a dinner party: how they speak, argue, listen." },
  { key: "b-formal", title: "Formal letter", benchmark: true, minutes: 15, prompt: "Write to a public institution asking for access to its archive for a research project. Explain the project, the need and the timetable." },
  { key: "institutions", title: "Institutions", benchmark: false, minutes: 15, prompt: "Which matters more for a country's success: its institutions or its culture? Use one historical example." },
  { key: "city", title: "A city", benchmark: false, minutes: 10, prompt: "Choose a city you know well. What does its street plan reveal about the people who ruled it?" },
  { key: "misunderstanding", title: "Misunderstanding", benchmark: false, minutes: 10, prompt: "Describe a cultural misunderstanding from both sides, so that each person seems reasonable." },
  { key: "book", title: "Recommendation", benchmark: false, minutes: 10, prompt: "Persuade a sceptical friend to read a book you love, without summarising its plot." },
  { key: "register", title: "Bad news, twice", benchmark: false, minutes: 15, prompt: "A project will be three months late. Tell your closest colleague in a message, then tell the funder in a letter." },
  { key: "memory", title: "Memory", benchmark: false, minutes: 10, prompt: "What should a nation be allowed to forget?" },
];
export const task = (key: string) => TASKS.find((t) => t.key === key);
export const BENCHMARK_INTERVAL_DAYS = 90;
