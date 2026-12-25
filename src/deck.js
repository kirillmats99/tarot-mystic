const deck = [
  ['Шут','THE FOOL',''], ['Маг','THE MAGICIAN',''], ['Верховная Жрица','THE HIGH PRIESTESS',''],
  ['Императрица','THE EMPRESS',''], ['Император','THE EMPEROR',''], ['Иерофант','THE HIEROPHANT',''],
  ['Влюблённые','THE LOVERS',''], ['Колесница','THE CHARIOT',''], ['Сила','STRENGTH',''],
  ['Отшельник','THE HERMIT',''], ['Колесо Фортуны','WHEEL OF FORTUNE',''], ['Справедливость','JUSTICE',''],
  ['Повешенный','THE HANGED MAN',''], ['Смерть','DEATH',''], ['Умеренность','TEMPERANCE',''],
  ['Дьявол','THE DEVIL',''], ['Башня','THE TOWER',''], ['Звезда','THE STAR',''],
  ['Луна','THE MOON',''], ['Солнце','THE SUN',''], ['Суд','JUDGEMENT',''], ['Мир','THE WORLD','']
];

const minorRanks = [
  ['Туз','ACE','01'],['Двойка','TWO','02'],['Тройка','THREE','03'],['Четвёрка','FOUR','04'],
  ['Пятёрка','FIVE','05'],['Шестёрка','SIX','06'],['Семёрка','SEVEN','07'],['Восьмёрка','EIGHT','08'],
  ['Девятка','NINE','09'],['Десятка','TEN','10'],['Паж','PAGE','11'],['Рыцарь','KNIGHT','12'],
  ['Королева','QUEEN','13'],['Король','KING','14']
];
const minorSuits = [
  { file:'Cups', ru:'Кубков', en:'CUPS', symbol:'' },
  { file:'Pents', ru:'Пентаклей', en:'PENTACLES', symbol:'' },
  { file:'Swords', ru:'Мечей', en:'SWORDS', symbol:'' },
  { file:'Wands', ru:'Жезлов', en:'WANDS', symbol:'' }
];
const minorArcana = minorSuits.flatMap(suit => minorRanks.map(([ru,en,number]) => [
  ru + ' ' + suit.ru, en + ' OF ' + suit.en, suit.symbol, suit.file + number + '.jpg'
]));
deck.push(...minorArcana);

const CARD_ASSET_BASE = 'https://cdn.jsdelivr.net/gh/mixvlad/TarotCards@main/tarot/rider-waite/720px/';
const cardArt = {
  "Шут": "00_Fool.jpg",
  "Маг": "01_Magician.jpg",
  "Верховная Жрица": "02_High_Priestess.jpg",
  "Императрица": "03_Empress.jpg",
  "Император": "04_Emperor.jpg",
  "Иерофант": "05_Hierophant.jpg",
  "Влюблённые": "06_Lovers.jpg",
  "Колесница": "07_Chariot.jpg",
  "Сила": "08_Strength.jpg",
  "Отшельник": "09_Hermit.jpg",
  "Колесо Фортуны": "10_Wheel_of_Fortune.jpg",
  "Справедливость": "11_Justice.jpg",
  "Повешенный": "12_Hanged_Man.jpg",
  "Смерть": "13_Death.jpg",
  "Умеренность": "14_Temperance.jpg",
  "Дьявол": "15_Devil.jpg",
  "Башня": "16_Tower.jpg",
  "Звезда": "17_Star.jpg",
  "Луна": "18_Moon.jpg",
  "Солнце": "19_Sun.jpg",
  "Суд": "20_Judgement.jpg",
  "Мир": "21_World.jpg"
};


export {deck, cardArt, CARD_ASSET_BASE};
