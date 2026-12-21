const MAJOR = {
  ru: ['Шут','Маг','Верховная Жрица','Императрица','Император','Иерофант','Влюблённые','Колесница','Сила','Отшельник','Колесо Фортуны','Справедливость','Повешенный','Смерть','Умеренность','Дьявол','Башня','Звезда','Луна','Солнце','Суд','Мир'],
  en: ['The Fool','The Magician','The High Priestess','The Empress','The Emperor','The Hierophant','The Lovers','The Chariot','Strength','The Hermit','Wheel of Fortune','Justice','The Hanged Man','Death','Temperance','The Devil','The Tower','The Star','The Moon','The Sun','Judgement','The World'],
  es: ['El Loco','El Mago','La Sacerdotisa','La Emperatriz','El Emperador','El Hierofante','Los Enamorados','El Carro','La Fuerza','El Ermitaño','La Rueda de la Fortuna','La Justicia','El Colgado','La Muerte','La Templanza','El Diablo','La Torre','La Estrella','La Luna','El Sol','El Juicio','El Mundo'],
  'pt-BR': ['O Louco','O Mago','A Sacerdotisa','A Imperatriz','O Imperador','O Hierofante','Os Enamorados','O Carro','A Força','O Eremita','A Roda da Fortuna','A Justiça','O Enforcado','A Morte','A Temperança','O Diabo','A Torre','A Estrela','A Lua','O Sol','O Julgamento','O Mundo'],
};
const SUITS = {
  ru: ['Кубков','Пентаклей','Мечей','Жезлов'], en: ['Cups','Pentacles','Swords','Wands'],
  es: ['Copas','Oros','Espadas','Bastos'], 'pt-BR': ['Copas','Ouros','Espadas','Paus'],
};
const RANKS = {
  ru: ['Туз','Двойка','Тройка','Четвёрка','Пятёрка','Шестёрка','Семёрка','Восьмёрка','Девятка','Десятка','Паж','Рыцарь','Королева','Король'],
  en: ['Ace','Two','Three','Four','Five','Six','Seven','Eight','Nine','Ten','Page','Knight','Queen','King'],
  es: ['As','Dos','Tres','Cuatro','Cinco','Seis','Siete','Ocho','Nueve','Diez','Sota','Caballero','Reina','Rey'],
  'pt-BR': ['Ás','Dois','Três','Quatro','Cinco','Seis','Sete','Oito','Nove','Dez','Pajem','Cavaleiro','Rainha','Rei'],
};
const MAJOR_MEANINGS = {
  en: [
    'A fresh start, openness and the courage to explore. Take a thoughtful step without ignoring real-world risks.',
    'You already have useful skills and resources. Turn intention into a clear, practical action.',
    'Some information is still hidden. Listen inwardly, but distinguish intuition from anxious assumptions.',
    'Growth, care and creativity. Give a relationship or project room and time to develop.',
    'Structure, boundaries and responsibility. A calm decision and a clear plan can help.',
    'Learning, tradition and trusted guidance. Consider experience while making your own choice.',
    'Connection, partnership and an important choice. Let your values guide the decision.',
    'Progress through discipline and direction. Choose a goal and keep your focus.',
    'Patience, gentle confidence and self-control can work better than force.',
    'A pause for reflection and an answer that comes from within. You do not need to follow every outside opinion.',
    'Circumstances may turn and a new phase may begin. You can still choose how to respond.',
    'Honesty, balance and consequences. Look at the facts and acknowledge your part.',
    'A delay or a different perspective may be needed. Reconsider the approach before applying more pressure.',
    'An old chapter ends, making room for change. This is a symbol of transition, not a literal event.',
    'Restore balance through patience and steady progress. Avoid extremes.',
    'A strong attachment, temptation or repeating pattern. Notice what limits your freedom to choose.',
    'An unstable structure may collapse or a sudden truth may emerge. Use the insight to build more firmly.',
    'Hope, inspiration and renewed trust. Small consistent steps can bring clarity.',
    'Uncertainty, fears or incomplete information. Check assumptions before treating them as facts.',
    'Clarity, joy and renewed energy. Notice what is working and allow yourself to be seen.',
    'Review past experience and move forward consciously. Learn from it without remaining stuck in regret.',
    'A major cycle reaches completion. Recognize your progress and choose your next direction.',
  ],
  es: [
    'Un nuevo comienzo, apertura y valor para explorar. Da un paso consciente sin ignorar los riesgos reales.',
    'Ya tienes habilidades y recursos útiles. Convierte la intención en una acción concreta.',
    'Aún falta información. Escucha tu interior y distingue la intuición de las suposiciones nacidas del miedo.',
    'Crecimiento, cuidado y creatividad. Da tiempo y espacio para que una relación o proyecto evolucione.',
    'Estructura, límites y responsabilidad. Un plan claro y una decisión serena pueden ayudar.',
    'Aprendizaje, tradición y orientación de confianza. Valora la experiencia sin renunciar a tu criterio.',
    'Conexión, pareja y una elección importante. Deja que tus valores guíen la decisión.',
    'Avance mediante disciplina y dirección. Elige una meta y mantén el rumbo.',
    'La paciencia, la confianza serena y el autocontrol pueden funcionar mejor que la presión.',
    'Una pausa para reflexionar y encontrar tu propia respuesta. No tienes que seguir todas las opiniones externas.',
    'Las circunstancias pueden cambiar y comenzar una nueva etapa. Aún puedes elegir cómo responder.',
    'Honestidad, equilibrio y consecuencias. Observa los hechos y reconoce tu parte.',
    'Puede hacer falta una pausa o una perspectiva distinta. Revisa el enfoque antes de insistir.',
    'Termina una etapa y se abre espacio para el cambio. Es un símbolo de transición, no un hecho literal.',
    'Recupera el equilibrio con paciencia y avances constantes. Evita los extremos.',
    'Un apego intenso, una tentación o un patrón repetido. Observa qué limita tu libertad de elección.',
    'Una base inestable puede derrumbarse o surgir una verdad repentina. Usa esa claridad para reconstruir mejor.',
    'Esperanza, inspiración y confianza renovada. Los pequeños pasos constantes pueden aportar claridad.',
    'Incertidumbre, temores o información incompleta. Comprueba tus suposiciones antes de tratarlas como hechos.',
    'Claridad, alegría y energía renovada. Reconoce lo que funciona y permite que te vean.',
    'Revisa la experiencia pasada y avanza con conciencia. Aprende sin quedarte atrapado en el arrepentimiento.',
    'Se completa un ciclo importante. Reconoce tu camino y elige tu siguiente dirección.',
  ],
  'pt-BR': [
    'Um novo começo, abertura e coragem para explorar. Dê um passo consciente sem ignorar os riscos reais.',
    'Você já tem habilidades e recursos úteis. Transforme a intenção em uma ação concreta.',
    'Ainda faltam informações. Escute sua intuição, mas diferencie-a de suposições causadas pela ansiedade.',
    'Crescimento, cuidado e criatividade. Dê tempo e espaço para uma relação ou projeto se desenvolver.',
    'Estrutura, limites e responsabilidade. Um plano claro e uma decisão tranquila podem ajudar.',
    'Aprendizado, tradição e orientação confiável. Considere a experiência sem abrir mão do seu próprio julgamento.',
    'Conexão, parceria e uma escolha importante. Deixe seus valores guiarem a decisão.',
    'Progresso com disciplina e direção. Escolha um objetivo e mantenha o foco.',
    'Paciência, confiança serena e autocontrole podem funcionar melhor do que a pressão.',
    'Uma pausa para refletir e encontrar sua própria resposta. Você não precisa seguir toda opinião externa.',
    'As circunstâncias podem mudar e uma nova fase começar. Você ainda pode escolher como reagir.',
    'Honestidade, equilíbrio e consequências. Observe os fatos e reconheça sua parte.',
    'Talvez seja preciso esperar ou olhar por outro ângulo. Reavalie a abordagem antes de aumentar a pressão.',
    'Um ciclo antigo termina e abre espaço para mudanças. É um símbolo de transição, não um evento literal.',
    'Recupere o equilíbrio com paciência e progresso constante. Evite extremos.',
    'Um apego forte, uma tentação ou um padrão repetitivo. Perceba o que limita sua liberdade de escolha.',
    'Uma estrutura frágil pode ruir ou uma verdade repentina pode aparecer. Use essa clareza para reconstruir melhor.',
    'Esperança, inspiração e confiança renovada. Pequenos passos consistentes podem trazer clareza.',
    'Incerteza, medos ou informações incompletas. Verifique as suposições antes de tratá-las como fatos.',
    'Clareza, alegria e energia renovada. Perceba o que está dando certo e permita-se aparecer.',
    'Reavalie experiências passadas e avance com consciência. Aprenda sem ficar preso ao arrependimento.',
    'Um grande ciclo chega ao fim. Reconheça sua jornada e escolha a próxima direção.',
  ],
};
const MINOR_FOCUS = {
  en: ['a new opportunity worth exploring','a choice or a need for balance','early results, cooperation and growth','stability, a pause and consolidating progress','tension, disagreement or a lesson to reconsider','help, movement toward calmer ground and exchange','a test of patience and an honest look at your capacity','active effort, practice and growing skill','personal achievement, maturity and a goal within reach','the end of a cycle and the results of accumulated choices','curiosity, learning and first news','movement, determination and the drive to make progress','mature understanding, sensitivity and confident guidance','responsibility, experience and sound decisions'],
  es: ['una nueva oportunidad que merece explorarse','una elección o la necesidad de equilibrio','primeros resultados, cooperación y crecimiento','estabilidad, pausa y consolidación de avances','tensión, desacuerdo o una lección que revisar','ayuda, avance hacia una etapa más tranquila e intercambio','una prueba de paciencia y una evaluación sincera de tus fuerzas','acción, práctica y desarrollo gradual de habilidades','logro personal, madurez y una meta cercana','el cierre de un ciclo y las consecuencias de decisiones acumuladas','curiosidad, aprendizaje y primeras noticias','movimiento, determinación y deseo de avanzar','comprensión madura, sensibilidad y guía segura','responsabilidad, experiencia y decisiones acertadas'],
  'pt-BR': ['uma nova oportunidade que vale explorar','uma escolha ou a necessidade de equilíbrio','primeiros resultados, cooperação e crescimento','estabilidade, pausa e consolidação do progresso','tensão, conflito ou uma lição a reconsiderar','ajuda, avanço para uma fase mais tranquila e troca','um teste de paciência e uma avaliação honesta das suas forças','ação, prática e desenvolvimento gradual de habilidade','conquista pessoal, maturidade e uma meta próxima','o fim de um ciclo e os efeitos das escolhas acumuladas','curiosidade, aprendizado e primeiras notícias','movimento, determinação e vontade de avançar','compreensão madura, sensibilidade e orientação segura','responsabilidade, experiência e boas decisões'],
};
const SUIT_FOCUS = {
  en: ['emotions, relationships, closeness and inner life','money, work, habits and material stability','thoughts, conversations, decisions and difficult questions','energy, ideas, ambition and the desire to act'],
  es: ['emociones, relaciones, cercanía y mundo interior','dinero, trabajo, hábitos y estabilidad material','pensamientos, conversaciones, decisiones y asuntos difíciles','energía, ideas, ambición y ganas de actuar'],
  'pt-BR': ['emoções, relacionamentos, proximidade e vida interior','dinheiro, trabalho, hábitos e estabilidade material','pensamentos, conversas, decisões e questões difíceis','energia, ideias, ambição e vontade de agir'],
};
const DEFAULT_LOCALE = 'en';
export function localizeTarotCardName(name, locale = DEFAULT_LOCALE) {
  const lang = MAJOR[locale] ? locale : DEFAULT_LOCALE;
  const majorIndex = MAJOR.ru.indexOf(name);
  if (majorIndex >= 0) return MAJOR[lang][majorIndex];
  const parts = String(name || '').split(' ');
  const suit = SUITS.ru.indexOf(parts.at(-1));
  const rank = RANKS.ru.indexOf(parts.slice(0, -1).join(' '));
  if (suit < 0 || rank < 0) return name;
  return lang === 'ru' ? name : lang === 'en' ? RANKS[lang][rank] + ' of ' + SUITS[lang][suit] : RANKS[lang][rank] + ' de ' + SUITS[lang][suit];
}
export function localizeTarotCardMeaning(name, locale = DEFAULT_LOCALE) {
  const lang = MAJOR[locale] ? locale : DEFAULT_LOCALE;
  const majorIndex = MAJOR.ru.indexOf(name);
  if (majorIndex >= 0) return lang === 'ru' ? '' : MAJOR_MEANINGS[lang][majorIndex];
  const parts = String(name || '').split(' ');
  const suit = SUITS.ru.indexOf(parts.at(-1));
  const rank = RANKS.ru.indexOf(parts.slice(0, -1).join(' '));
  if (lang === 'ru' || suit < 0 || rank < 0) return '';
  const focus = MINOR_FOCUS[lang][rank];
  const suitFocus = SUIT_FOCUS[lang][suit];
  if (lang === 'en') return 'This card points to ' + focus + ' in the area of ' + suitFocus + '. Consider one practical step that can help you respond with clarity.';
  if (lang === 'es') return 'Esta carta señala ' + focus + ' en el ámbito de ' + suitFocus + '. Piensa en un paso práctico que te ayude a responder con claridad.';
  return 'Esta carta aponta para ' + focus + ' na área de ' + suitFocus + '. Considere um passo prático para responder com clareza.';
}
export function getLocalizedTarotSuitName(suit, locale = DEFAULT_LOCALE) {
  const lang = MAJOR[locale] ? locale : DEFAULT_LOCALE;
  const index = SUITS.ru.indexOf(suit);
  if (index < 0 || lang === 'ru') return suit;
  return SUITS[lang][index];
}
