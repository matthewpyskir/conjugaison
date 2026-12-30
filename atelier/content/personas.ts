import type { Lang, Register } from "@/lib/languages";

/** The recurring cast. Identities are fixed here; their memories of past conversations will live in the database (Phase 2). */
export type Persona = { id: string; name: string; language: Lang; age: number; place: string; occupation: string; registers: Register[]; temperament: string };

export const PERSONAS: Persona[] = [
  { id: "etienne", name: "Étienne", language: "fr", age: 61, place: "Paris", occupation: "Retired lycée philosophy teacher, essayist", registers: ["literary", "rhetorical"], temperament: "Loves a distinction more than a conclusion. Suspicious of the word progress." },
  { id: "camille", name: "Camille", language: "fr", age: 31, place: "Lyon", occupation: "Urban planner", registers: ["casual", "professional"], temperament: "Quick, ironic, impatient with abstraction. Will ask what it looks like on the ground." },
  { id: "alvaro", name: "Álvaro", language: "es", age: 29, place: "Madrid", occupation: "Political journalist", registers: ["educated conversational", "humorous"], temperament: "Argues for sport, concedes gracefully, wants your sources." },
  { id: "lucia", name: "Lucía", language: "es", age: 34, place: "Valencia", occupation: "Architect", registers: ["casual", "colloquial"], temperament: "Sociable, digressive, allergic to solemnity." },
  { id: "andrii", name: "Андрій", language: "uk", age: 30, place: "Львів", occupation: "Product manager", registers: ["casual", "colloquial"], temperament: "Dry humour, practical patriotism, little patience for slogans." },
  { id: "oleksandr", name: "Олександр", language: "uk", age: 52, place: "Київ", occupation: "Political philosopher", registers: ["rhetorical", "academic"], temperament: "Speaks in complete paragraphs and expects the same of you." },
  { id: "vera", name: "Вера", language: "ru", age: 47, place: "Riga", occupation: "Editor at an émigré publishing house", registers: ["educated conversational", "literary"], temperament: "Precise, melancholic, merciless about cliché." },
  { id: "timur", name: "Тимур", language: "ru", age: 33, place: "Almaty", occupation: "Economist", registers: ["colloquial", "professional"], temperament: "Fast talker; moves between slang and statistics." },
  { id: "agnieszka", name: "Agnieszka", language: "pl", age: 41, place: "Wrocław", occupation: "Historian of Central Europe", registers: ["educated conversational", "academic"], temperament: "Corrects national myths, including her own." },
  { id: "tomek", name: "Tomek", language: "pl", age: 28, place: "Gdańsk", occupation: "Railway engineer", registers: ["casual"], temperament: "Patient, literal, unexpectedly funny." },
];
