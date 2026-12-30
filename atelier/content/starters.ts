import type { Kind, Lang, Register } from "@/lib/languages";

/** A small opening collection, added only on request. Drafted by an AI model and not yet checked by native readers. */
export type Starter = {
  language: Lang; term: string; kind: Kind; register: Register; definition: string; translation: string;
  example: string; cue: string; grammar?: string; related?: string[];
};
const s = (language: Lang, term: string, kind: Kind, register: Register, translation: string, definition: string, example: string, cue: string, grammar = "", related: string[] = []): Starter =>
  ({ language, term, kind, register, translation, definition, example, cue, grammar, related });

export const STARTERS: Starter[] = [
  s("fr", "un enjeu de taille", "collocation", "educated conversational", "a major issue; something with a lot at stake", "Question importante dont l'issue compte beaucoup.",
    "La reconstruction du réseau électrique est un enjeu de taille pour le pays.", "Say that a political question matters enormously because a great deal depends on it.", "Usually with être or représenter.", ["un défi majeur", "de premier plan"]),
  s("fr", "dès lors que", "discourse", "professional", "once; from the moment that; given that", "À partir du moment où ; étant donné que.",
    "Dès lors que le budget est voté, les travaux peuvent commencer.", "Link a condition that is now met to its logical consequence, as in a policy note.", "Followed by the indicative.", ["dès lors", "du moment que"]),
  s("fr", "quitte à", "formula", "educated conversational", "even if it means", "En acceptant le risque ou l'inconvénient de.",
    "Je préfère dire ce que je pense, quitte à déplaire.", "Say you will do something and accept its unpleasant consequence.", "+ infinitive"),
  s("fr", "tirer son épingle du jeu", "idiom", "educated conversational", "to come out of a tricky situation well", "Se sortir habilement d'une situation délicate.",
    "Malgré la crise, la région a su tirer son épingle du jeu.", "Describe someone who managed to come out of a difficult situation rather well."),
  s("fr", "avoir beau", "pattern", "neutral", "however much one does something (in vain)", "S'efforcer en vain ; bien que.",
    "On a beau multiplier les réformes, les mentalités évoluent lentement.", "Concede that repeated effort has not produced the result.", "avoir beau + infinitive, always followed by a second clause"),
  s("fr", "remettre en cause", "collocation", "professional", "to call into question", "Contester ce qui semblait établi.",
    "Cette découverte remet en cause l'interprétation traditionnelle de la révolte.", "Say that new evidence makes an accepted interpretation doubtful."),
  s("fr", "ça ne mange pas de pain", "idiom", "colloquial", "it can't hurt; it costs nothing", "Cela n'engage à rien, ne coûte rien.",
    "Pose-lui la question, ça ne mange pas de pain.", "Encourage a friend to try something harmless with nothing to lose."),
  s("fr", "en l'occurrence", "discourse", "professional", "in this case; as it happens", "Dans le cas présent.",
    "Il faut un responsable, en l'occurrence le ministre.", "Specify that the general statement applies to the particular case at hand."),

  s("es", "a raíz de", "formula", "professional", "as a result of; in the wake of", "Como consecuencia de; a partir de.",
    "A raíz de la crisis de 2008, muchos jóvenes se marcharon al extranjero.", "Explain that emigration rose as a direct result of an economic crisis."),
  s("es", "poner de manifiesto", "collocation", "professional", "to make evident; to reveal", "Hacer patente, mostrar con claridad.",
    "El informe pone de manifiesto las carencias del sistema.", "Say that a report clearly reveals the weaknesses of a system.", "", ["dejar claro", "evidenciar"]),
  s("es", "dar por sentado", "collocation", "neutral", "to take for granted", "Considerar algo como seguro o admitido.",
    "No podemos dar por sentado que la democracia durará siempre.", "Warn against assuming that something will always be there.", "dar por sentado que + indicative; agrees with the object: dar por sentada una idea"),
  s("es", "no tener ni pies ni cabeza", "idiom", "colloquial", "to make no sense at all", "Carecer por completo de sentido.",
    "Su explicación no tiene ni pies ni cabeza.", "Dismiss an explanation as completely nonsensical, among friends."),
  s("es", "por mucho que", "pattern", "neutral", "however much; no matter how much", "Aunque… en gran medida.",
    "Por mucho que insistas, no voy a cambiar de opinión.", "Tell someone that insisting will not make you change your mind.", "+ subjunctive for something not yet settled; + indicative for an established fact"),
  s("es", "ir al grano", "idiom", "colloquial", "to get to the point", "Tratar lo esencial sin rodeos.",
    "No tengo mucho tiempo, así que voy a ir al grano.", "Announce that you will skip the preliminaries."),
  s("es", "a estas alturas", "discourse", "neutral", "at this point; by now", "En este momento, después de lo ocurrido.",
    "A estas alturas nadie cree en esa promesa.", "Say that by now, after everything, nobody believes a promise."),
  s("es", "ser pan comido", "idiom", "colloquial", "to be a piece of cake", "Ser algo muy fácil.",
    "Para ella, el examen fue pan comido.", "Say informally that an exam was extremely easy for someone."),

  s("uk", "брати до уваги", "collocation", "neutral", "to take into account", "Зважати на щось, враховувати.",
    "Потрібно брати до уваги історичний контекст.", "Insist that the historical context must be considered.", "+ accusative; perfective: взяти до уваги", ["зважати на", "враховувати"]),
  s("uk", "з огляду на", "discourse", "professional", "in view of; considering", "Беручи до уваги щось.",
    "З огляду на ситуацію ми відклали зустріч.", "Explain a postponement by pointing to the circumstances, in a professional tone.", "+ accusative"),
  s("uk", "як на мене", "discourse", "casual", "if you ask me; to my mind", "На мою думку (невимушено).",
    "Як на мене, фільм трохи затягнутий.", "Offer a personal opinion about a film in relaxed company."),
  s("uk", "дати раду", "idiom", "colloquial", "to cope with; to manage", "Упоратися з чимось.",
    "Не хвилюйся, ми дамо собі раду.", "Reassure someone that you will manage on your own.", "дати раду + dative; дати собі раду (з чимось)", ["упоратися", "впоратися"]),
  s("uk", "мати рацію", "collocation", "neutral", "to be right", "Правильно думати, говорити.",
    "Тут ти маєш рацію, я помилився.", "Concede to your opponent that they are correct."),
  s("uk", "ні сіло ні впало", "idiom", "colloquial", "out of the blue; for no reason", "Раптово, без жодної причини.",
    "Ні сіло ні впало він почав говорити про політику.", "Describe someone suddenly raising a subject for no reason at all."),
  s("uk", "попри те, що", "discourse", "educated conversational", "despite the fact that", "Незважаючи на те, що.",
    "Попри те, що грошей бракувало, школу відбудували.", "Say that something was rebuilt although money was short.", "", ["незважаючи на те, що", "дарма що"]),
  s("uk", "лити воду на млин", "idiom", "rhetorical", "to play into someone's hands", "Діяти на користь комусь, зазвичай супротивникові.",
    "Такі заяви тільки ллють воду на млин популістів.", "Accuse a public statement of unintentionally helping the other side.", "+ genitive or possessive: на чийсь млин"),

  s("ru", "сойти на нет", "idiom", "educated conversational", "to fade away; to come to nothing", "Постепенно исчезнуть, прекратиться.",
    "К весне интерес к этой теме сошёл на нет.", "Say that public interest gradually disappeared."),
  s("ru", "так или иначе", "discourse", "neutral", "one way or another; in any case", "Любым способом; в любом случае.",
    "Так или иначе, решение придётся принимать.", "Say that a decision will be needed whatever happens."),
  s("ru", "спустить на тормозах", "idiom", "colloquial", "to let a matter quietly drop", "Намеренно не доводить дело до конца, замять.",
    "Расследование спустили на тормозах.", "Say that an investigation was deliberately allowed to fizzle out."),
  s("ru", "во главу угла", "idiom", "professional", "(to put) at the centre; as the top priority", "Считая самым важным, основным.",
    "Реформа ставит во главу угла интересы регионов.", "Say that a reform treats regional interests as paramount.", "with ставить / поставить"),
  s("ru", "мягко говоря", "discourse", "neutral", "to put it mildly", "Выражаясь осторожнее, чем следовало бы.",
    "Прогноз оказался, мягко говоря, неточным.", "Signal that your criticism is an understatement."),

  s("pl", "wziąć pod uwagę", "collocation", "neutral", "to take into account", "Uwzględnić coś.",
    "Trzeba wziąć pod uwagę koszty odbudowy.", "Insist that the costs must be considered.", "+ accusative; imperfective: brać pod uwagę"),
  s("pl", "w gruncie rzeczy", "discourse", "educated conversational", "in essence; when it comes down to it", "W istocie, naprawdę.",
    "W gruncie rzeczy obie strony chcą tego samego.", "Say that underneath, both sides want the same thing."),
  s("pl", "ni z tego, ni z owego", "idiom", "colloquial", "out of the blue", "Nagle, bez wyraźnego powodu.",
    "Ni z tego, ni z owego zaczął się śmiać.", "Describe someone who began laughing for no visible reason."),
  s("pl", "mieć coś na sumieniu", "idiom", "neutral", "to have something on one's conscience", "Być winnym czegoś.",
    "Każde imperium ma coś na sumieniu.", "Suggest that every empire is guilty of something."),
  s("pl", "z drugiej strony", "discourse", "neutral", "on the other hand", "Biorąc pod uwagę inny aspekt.",
    "Z drugiej strony trudno odmówić mu racji.", "Introduce the opposing consideration in an argument."),
];
