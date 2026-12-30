import type { Lang, SourceLang } from "@/lib/languages";

/** Contrastive items. The first option is correct; options are shuffled on screen. Drafted by an AI model, awaiting native review. */
export type ContrastItem = {
  id: string; language: Lang; from: SourceLang; pattern: string; task: string; sentence: string; options: [string, string, string?]; why: string;
};
const c = (id: string, language: Lang, from: SourceLang, pattern: string, task: string, sentence: string, options: ContrastItem["options"], why: string): ContrastItem =>
  ({ id, language, from, pattern, task, sentence, options, why });

export const CONTRAST: ContrastItem[] = [
  c("es-01", "es", "fr", "llevar + gerundio for duration", "I have been living in Madrid for three years.", "Llevo tres años ___ en Madrid.", ["viviendo", "vivir", "vivido"], "Llevar + time + gerund expresses an action still going on. French reaches for ça fait… que, English for a perfect tense."),
  c("es-02", "es", "fr", "personal a", "I see my brother on Sundays.", "Veo ___ mi hermano los domingos.", ["a", "(nothing)"], "A specific human direct object takes a. French has no equivalent: je vois mon frère."),
  c("es-03", "es", "fr", "imperfect subjunctive after si", "If I had more time, I would read more.", "Si ___ más tiempo, leería más.", ["tuviera", "tenía", "tendría"], "Unreal conditions need the imperfect subjunctive. French uses the plain imperfect (si j'avais), which tempts you towards tenía."),
  c("es-04", "es", "en", "no article with professions", "My father is a doctor.", "Mi padre es ___.", ["médico", "un médico"], "An unqualified profession takes no article; it returns with a description: es un médico excelente."),
  c("es-05", "es", "en", "false friend: realizar", "I realised it was late.", "___ de que era tarde.", ["Me di cuenta", "Realicé"], "Realizar means to carry out. Darse cuenta de is to realise."),
  c("es-06", "es", "fr", "acabar de, not venir de", "I have just arrived.", "___ llegar.", ["Acabo de", "Vengo de"], "French venir de marks the recent past; Spanish uses acabar de. Vengo de + infinitive describes where you are coming from."),
  c("es-07", "es", "fr", "ir a + infinitive", "I am going to study.", "Voy ___ estudiar.", ["a", "(nothing)"], "French je vais étudier has no preposition; Spanish requires a."),
  c("es-08", "es", "fr", "gender: la leche", "The milk is cold.", "___ leche está fría.", ["La", "El"], "French le lait is masculine; la leche is feminine. Similar traps: la sangre / le sang, la sal / le sel."),
  c("es-09", "es", "fr", "false friend: largo / large", "The river is very wide.", "El río es muy ___.", ["ancho", "largo"], "Largo means long. French large means wide, which Spanish expresses with ancho."),
  c("es-10", "es", "en", "false friend: eventualmente", "He eventually accepted.", "___ aceptó.", ["Finalmente", "Eventualmente"], "Eventualmente means possibly or occasionally, never in the end."),
  c("es-11", "es", "en", "perfect for the current day (Spain)", "This morning I spoke to the director. (as usually said in Madrid)", "Esta mañana ___ con el director.", ["he hablado", "hablé"], "Peninsular Spanish generally prefers the perfect within a period still felt as current. Hablé is normal in much of Latin America and in parts of Spain."),
  c("es-12", "es", "en", "false friend: constipado", "He has a cold.", "Está ___.", ["constipado", "embarazado"], "Estar constipado is to have a cold in Spain; the English lookalike is estreñido. Embarazada means pregnant."),

  c("fr-01", "fr", "en", "present with depuis", "I have lived in Lyon for three years.", "J'___ à Lyon depuis trois ans.", ["habite", "ai habité"], "An action still in progress takes the present with depuis, unlike the English perfect."),
  c("fr-02", "fr", "es", "imperfect after si", "If I had the time, I would read more.", "Si j'___ le temps, je lirais davantage.", ["avais", "aurais", "aie"], "French uses the imperfect indicative. The Spanish subjunctive (tuviera) has no counterpart here."),
  c("fr-03", "fr", "es", "no personal a", "I see my brother.", "Je vois ___ mon frère.", ["(nothing)", "à"], "French direct objects take no preposition, even for people."),
  c("fr-04", "fr", "en", "false friend: éventuellement", "He eventually accepted.", "Il a ___ accepté.", ["finalement", "éventuellement"], "Éventuellement means possibly, if need be."),
  c("fr-05", "fr", "en", "assister à, not attendre", "I attended the conference.", "J'ai ___ la conférence.", ["assisté à", "attendu"], "Attendre is to wait for. Attending is assister à."),
  c("fr-06", "fr", "es", "aller + bare infinitive", "I am going to study.", "Je vais ___ étudier.", ["(nothing)", "à"], "Spanish voy a estudiar carries a preposition; the French near future does not."),
  c("fr-07", "fr", "es", "espérer que + indicative", "I hope he will come tomorrow.", "J'espère qu'il ___ demain.", ["viendra", "vienne"], "Spanish esperar que takes the subjunctive (que venga); French espérer que takes the indicative."),
  c("fr-08", "fr", "es", "gender: le sang", "Blood is red.", "___ sang est rouge.", ["Le", "La"], "La sangre is feminine in Spanish; le sang is masculine."),
  c("fr-09", "fr", "en", "pas de", "I have no money.", "Je n'ai pas ___ argent.", ["d'", "de l'", "un"], "After a negative, partitive and indefinite articles reduce to de."),
  c("fr-10", "fr", "es", "false friend: long / large", "a very long river", "un fleuve très ___", ["long", "large"], "Large means wide. Spanish largo is the trap."),
  c("fr-11", "fr", "es", "comprendre, not entendre", "I did not understand the rule: can you explain it to me?", "Je n'ai pas ___ la règle : peux-tu me l'expliquer ?", ["compris", "entendu"], "Spanish entender is to understand; French entendre is first of all to hear."),
  c("fr-12", "fr", "es", "future after quand", "When you are in Paris, call me.", "Quand tu ___ à Paris, appelle-moi.", ["seras", "es", "sois"], "French uses the future; Spanish the subjunctive (cuando estés); English the present."),
  c("fr-13", "fr", "en", "pronoun en", "What do you think of his proposal? Here is what I think of it.", "Voici ce que j'___ pense.", ["en", "y"], "Penser de asks for an opinion and yields en. Penser à, to have in mind, yields y."),
  c("fr-14", "fr", "es", "après que + indicative", "After he left, everyone began to talk. (careful style)", "Après qu'il ___ parti, tout le monde s'est mis à parler.", ["fut", "soit"], "Careful usage keeps the indicative because the event is a fact. The subjunctive is very common in speech and still criticised in writing."),

  c("uk-01", "uk", "ru", "брати участь", "I am taking part in the meeting.", "Я ___ участь у зустрічі.", ["беру", "приймаю"], "Приймати участь копіює російське принимать участие. Українською — брати участь."),
  c("uk-02", "uk", "ru", "asking the time", "What time is it?", "___", ["Котра година?", "Скільки часу?", "Який час?"], "Година — hour; час — time in general. Скільки часу? asks how much time."),
  c("uk-03", "uk", "ru", "дякувати + dative", "Thank you for your help.", "Дякую ___ за допомогу.", ["вам", "вас"], "Дякувати governs the dative; Russian благодарить the accusative."),
  c("uk-04", "uk", "ru", "наступний, not слідуючий", "We will meet next week.", "Зустрінемося ___ тижня.", ["наступного", "слідуючого"], "Слідуючий is a calque of следующий."),
  c("uk-05", "uk", "ru", "вибачте, not вибачаюсь", "Excuse me, please.", "___, будь ласка.", ["Вибачте", "Вибачаюсь"], "The -ся form literally means excusing oneself. Careful usage asks the other person: вибачте, перепрошую."),
  c("uk-06", "uk", "ru", "згідно з + instrumental", "according to the law", "згідно ___", ["із законом", "закону"], "Згідно з takes the instrumental. The bare dative follows Russian согласно закону."),
  c("uk-07", "uk", "ru", "фахівець з, not по", "She is a specialist in economics.", "Вона фахівець ___.", ["з економіки", "по економіці"], "Russian по spreads into many Ukrainian phrases where з, за, для or a bare case belongs."),
  c("uk-08", "uk", "ru", "хворіти на + accusative", "He is ill with flu.", "Він хворіє ___.", ["на грип", "грипом"], "Хворіти на щось; Russian болеть чем."),
  c("uk-09", "uk", "ru", "йдеться про", "The article is about judicial reform.", "У статті ___ про судову реформу.", ["йдеться", "мова йде"], "Мова йде про is widely heard but considered a calque of речь идёт о; йдеться про is the preferred form."),
  c("uk-10", "uk", "ru", "протягом, not на протязі", "over the course of a year", "___ року", ["протягом", "на протязі"], "Протяг is a draught of air. Duration is протягом or упродовж."),
  c("uk-11", "uk", "en", "мати сенс", "That makes sense.", "Це ___ сенс.", ["має", "робить"], "To make sense is a calque in робити сенс; Ukrainian has sense rather than makes it."),
  c("uk-12", "uk", "ru", "vocative", "Good afternoon, Mr Oleksandr!", "Добрий день, пане ___!", ["Олександре", "Олександр"], "The vocative is alive and expected in Ukrainian address."),
  c("uk-13", "uk", "ru", "ставлення / відношення", "My attitude to this idea has changed.", "Моє ___ до цієї ідеї змінилося.", ["ставлення", "відношення"], "Ставлення is an attitude; стосунки are relations between people; відношення is a ratio or logical relation."),
  c("uk-14", "uk", "ru", "будь-який, not любий", "You may ask any question.", "Можете поставити ___ запитання.", ["будь-яке", "любе"], "Любий means dear in Ukrainian."),
  c("uk-15", "uk", "pl", "false friend: диван / dywan", "There is a carpet on the floor.", "На підлозі лежить ___.", ["килим", "диван"], "Polish dywan is a carpet; Ukrainian диван is a sofa."),

  c("ru-01", "ru", "uk", "false friend: неделя", "Choose the meaning.", "Я буду там через неделю.", ["in a week", "after Sunday"], "Неделя is a week; Ukrainian неділя is Sunday, Russian воскресенье."),
  c("ru-02", "ru", "uk", "false friend: час", "Choose the meaning.", "Прошёл час.", ["An hour passed.", "Time passed."], "Час is an hour; Ukrainian час is time, Russian время."),
  c("ru-03", "ru", "uk", "false friend: уродливый", "Choose the meaning.", "уродливое здание", ["an ugly building", "a beautiful building"], "Ukrainian вродливий means good-looking. The two words mean the opposite."),
  c("ru-04", "ru", "uk", "false friend: наглый", "Choose the meaning.", "наглый ответ", ["an insolent reply", "a sudden reply"], "Ukrainian наглий and Polish nagły mean sudden."),
  c("ru-05", "ru", "uk", "false friend: мешкать", "Choose the meaning.", "Не мешкай!", ["Don't dawdle!", "Don't live here!"], "Ukrainian мешкати is to reside; Russian мешкать is to linger."),

  c("pl-01", "pl", "uk", "false friend: dywan", "Choose the meaning.", "Kupiliśmy nowy dywan.", ["We bought a new carpet.", "We bought a new sofa."], "A sofa is kanapa or sofa in Polish."),
  c("pl-02", "pl", "ru", "false friend: zapomnieć", "Choose the meaning.", "Zapomniałem o spotkaniu.", ["I forgot about the meeting.", "I remembered the meeting."], "Russian запомнить means to commit to memory, the exact opposite."),
  c("pl-03", "pl", "ru", "false friend: uroda", "Choose the meaning.", "kobieta wielkiej urody", ["a woman of great beauty", "a very ugly woman"], "Uroda is beauty. Russian урод is a freak."),
  c("pl-04", "pl", "uk", "pan / pani + third person", "Ask a man you do not know whether he speaks Polish.", "Czy ___ po polsku?", ["mówi pan", "mówicie"], "Polite address uses pan or pani with the third person singular. The second person plural of Ukrainian ви does not transfer."),
  c("pl-05", "pl", "uk", "false friend: sklep", "Choose the meaning.", "Sklep jest zamknięty.", ["The shop is closed.", "The crypt is closed."], "Ukrainian and Russian склеп is a burial vault."),
  c("pl-06", "pl", "ru", "false friend: nagły", "Choose the meaning.", "nagła decyzja", ["a sudden decision", "an insolent decision"], "Russian наглый means insolent."),
  c("pl-07", "pl", "en", "genitive of negation", "I have no time.", "Nie mam ___.", ["czasu", "czas"], "A negated verb turns its accusative object into the genitive."),
  c("pl-08", "pl", "uk", "false friend: owoce", "Choose the meaning.", "Proszę jeść więcej owoców.", ["Please eat more fruit.", "Please eat more vegetables."], "Ukrainian овочі are vegetables; Polish vegetables are warzywa."),
];
