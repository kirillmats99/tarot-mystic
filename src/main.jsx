import React, { useEffect, useMemo, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { Sparkles, Moon, Sun, History, UserRound, ChevronRight, ArrowLeft, RotateCcw, Plus, LockKeyhole, Stars } from 'lucide-react';
import './style.css';

const spreads = [
  { id: 'daily', icon: '☾', title: 'Карта дня', subtitle: 'Подсказка и энергия сегодняшнего дня', count: 1, tag: 'БЫСТРЫЙ РАСКЛАД' },
  { id: 'love', icon: '♡', title: 'Любовь и отношения', subtitle: 'Чувства, взаимность и развитие отношений', count: 3, tag: 'ОТНОШЕНИЯ' },
  { id: 'past', icon: '✧', title: 'Прошлое · Настоящее · Будущее', subtitle: 'Три этапа одной истории', count: 3, tag: 'КЛАССИКА' },
  { id: 'money', icon: '♜', title: 'Деньги и карьера', subtitle: 'Возможности, препятствия и решения', count: 3, tag: 'ПУТЬ И УСПЕХ' },
  { id: 'choice', icon: '⚖', title: 'Выбор пути', subtitle: 'Две дороги и возможные последствия', count: 3, tag: 'РЕШЕНИЕ' },
  { id: 'cross', icon: '✥', title: 'Кельтский крест', subtitle: 'Подробный анализ ситуации', count: 10, tag: 'ГЛУБОКИЙ РАСКЛАД' },
];

const deck = [
  ['Шут','THE FOOL','☀'], ['Маг','THE MAGICIAN','✦'], ['Верховная Жрица','THE HIGH PRIESTESS','☾'],
  ['Императрица','THE EMPRESS','♕'], ['Император','THE EMPEROR','♜'], ['Иерофант','THE HIEROPHANT','✥'],
  ['Влюблённые','THE LOVERS','♡'], ['Колесница','THE CHARIOT','♘'], ['Сила','STRENGTH','♌'],
  ['Отшельник','THE HERMIT','☽'], ['Колесо Фортуны','WHEEL OF FORTUNE','☸'], ['Справедливость','JUSTICE','⚖'],
  ['Повешенный','THE HANGED MAN','⌖'], ['Смерть','DEATH','☠'], ['Умеренность','TEMPERANCE','⚗'],
  ['Дьявол','THE DEVIL','♆'], ['Башня','THE TOWER','ϟ'], ['Звезда','THE STAR','☆'],
  ['Луна','THE MOON','☾'], ['Солнце','THE SUN','☼'], ['Суд','JUDGEMENT','♧'], ['Мир','THE WORLD','◎']
];

const minorRanks = [
  ['Туз','ACE','01'],['Двойка','TWO','02'],['Тройка','THREE','03'],['Четвёрка','FOUR','04'],
  ['Пятёрка','FIVE','05'],['Шестёрка','SIX','06'],['Семёрка','SEVEN','07'],['Восьмёрка','EIGHT','08'],
  ['Девятка','NINE','09'],['Десятка','TEN','10'],['Паж','PAGE','11'],['Рыцарь','KNIGHT','12'],
  ['Королева','QUEEN','13'],['Король','KING','14']
];
const minorSuits = [
  { file:'Cups', ru:'Кубков', en:'CUPS', symbol:'♡' },
  { file:'Pentacles', ru:'Пентаклей', en:'PENTACLES', symbol:'✧' },
  { file:'Swords', ru:'Мечей', en:'SWORDS', symbol:'⚔' },
  { file:'Wands', ru:'Жезлов', en:'WANDS', symbol:'♜' }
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

function App() {
  const [page, setPage] = useState('home');
  const [spread, setSpread] = useState(null);
  const [question, setQuestion] = useState('');
  const [cards, setCards] = useState([]);
  const [revealed, setRevealed] = useState([]);
  const [historyItems, setHistoryItems] = useState(() => {
    try { return JSON.parse(localStorage.getItem('tarot-history') || '[]'); } catch { return []; }
  });
  const [activeReading, setActiveReading] = useState(null);

  useEffect(() => {
    const tg = window.Telegram?.WebApp;
    if (tg) { tg.ready(); tg.expand(); tg.setHeaderColor('#100d12'); tg.setBackgroundColor('#100d12'); }
  }, []);

  const begin = (item) => { setSpread(item); setQuestion(''); setPage('question'); };
  const makeDeck = () => {
    const shuffled = [...deck].sort(() => Math.random() - 0.5);
    setCards(shuffled.slice(0, spread.count).map((c, i) => ({ name:c[0], en:c[1], symbol:c[2], image: CARD_ASSET_BASE + (c[3] || cardArt[c[0]]), position:i })));
    setRevealed([]);
    setPage('draw');
  };
  const reveal = (index) => {
    if (revealed.includes(index)) return;
    const next = [...revealed, index];
    setRevealed(next);
    if (next.length === spread.count) {
      const reading = { id: Date.now(), title: spread.title, question, cards, date: new Date().toLocaleString('ru-RU'), spread: spread.id };
      setActiveReading(reading);
      const updated = [reading, ...historyItems];
      setHistoryItems(updated);
      localStorage.setItem('tarot-history', JSON.stringify(updated));
      setTimeout(() => setPage('result'), 650);
    }
  };
  const positions = spread?.id === 'past' ? ['Прошлое','Настоящее','Будущее'] : spread?.id === 'love' ? ['Ваши чувства','Что скрыто','Возможное развитие'] : spread?.id === 'money' ? ['Текущая ситуация','Возможность','Совет'] : spread?.id === 'choice' ? ['Суть выбора','Первый путь','Второй путь'] : spread?.id === 'daily' ? ['Энергия дня'] : Array.from({length:spread?.count || 0},(_,i)=>'Позиция '+(i+1));

  return <div className="app-shell">
    <div className="ambient ambient-one"></div><div className="ambient ambient-two"></div>
    <header className="topbar">
      <button className="brand" onClick={()=>setPage('home')}><span className="brand-mark">✧</span><span><b>TAROT</b><small>MYSTIC ORACLE</small></span></button>
      <button className="history-shortcut" onClick={()=>setPage('history')} aria-label="История"><History size={19}/></button>
    </header>

    {page === 'home' && <main className="home-page">
      <div className="hero">
        <div className="moon-art"><div className="moon-ring"></div><span>☾</span><i>✦</i><em>✧</em></div>
        <p className="eyebrow">ПРОСТРАНСТВО СИМВОЛОВ И ТАЙН</p>
        <h1>Услышь, что<br/><span>говорят карты</span></h1>
        <p className="hero-copy">Остановись на мгновение. Сформулируй вопрос. Позволь древним символам подсветить то, что скрыто в глубине.</p>
        <button className="primary-btn" onClick={()=>setPage('spreads')}><Sparkles size={17}/> Начать расклад <ChevronRight size={17}/></button>
        <div className="price-note"><Stars size={13}/> Один расклад · 50 Telegram Stars</div>
      </div>
      <section className="home-bottom">
        <div className="section-heading"><span>ВАШЕ ПРОСТРАНСТВО</span><div className="heading-line"/></div>
        <div className="quick-grid">
          <button className="quick-card" onClick={()=>setPage('spreads')}><span className="quick-icon">✧</span><b>Новый расклад</b><small>Открой свой вопрос</small></button>
          <button className="quick-card" onClick={()=>setPage('history')}><span className="quick-icon">☷</span><b>Моя история</b><small>{historyItems.length} раскладов сохранено</small></button>
        </div>
      </section>
    </main>}

    {page === 'spreads' && <main className="content-page">
      <button className="back-link" onClick={()=>setPage('home')}><ArrowLeft size={16}/> На главную</button>
      <p className="eyebrow">ВЫБЕРИ СВОЙ ПУТЬ</p><h2>Какой ответ<br/><span>ты ищешь?</span></h2>
      <p className="muted intro">Каждый расклад — отдельный разговор с символами Таро.</p>
      <div className="spread-list">{spreads.map(s=><button className="spread-card" key={s.id} onClick={()=>begin(s)}><span className="spread-symbol">{s.icon}</span><span className="spread-info"><small>{s.tag}</small><b>{s.title}</b><em>{s.subtitle}</em><i>{s.count} {s.count===1?'карта':'карт'} · 50 ⭐</i></span><ChevronRight className="spread-arrow" size={18}/></button>)}</div>
    </main>}

    {page === 'question' && <main className="content-page">
      <button className="back-link" onClick={()=>setPage('spreads')}><ArrowLeft size={16}/> Назад к раскладам</button>
      <p className="eyebrow">НАСТРОЙСЯ НА ВОПРОС</p><h2>{spread.title}</h2>
      <div className="question-panel"><span className="panel-symbol">☾</span><p>Сосредоточься на том, что действительно важно. Вопрос может быть конкретным или общим.</p><textarea value={question} onChange={e=>setQuestion(e.target.value)} maxLength={500} placeholder="О чём ты хочешь спросить карты? (необязательно)"/><small>{question.length}/500</small></div>
      <div className="payment-panel"><div><b>Стоимость расклада</b><small>Одно полное толкование</small></div><strong>50 ⭐</strong></div>
      <button className="primary-btn full" onClick={makeDeck}><LockKeyhole size={16}/> Продолжить <ChevronRight size={17}/></button>
      <p className="tiny-note">Демонстрационный режим: оплата Telegram Stars будет подключена на следующем этапе.</p>
    </main>}

    {page === 'draw' && <main className="content-page draw-page">
      <p className="eyebrow">ТВОЙ РАСКЛАД НАЧИНАЕТСЯ</p><h2>Выбери свои<br/><span>карты</span></h2>
      <p className="muted intro">Коснись каждой карты, чтобы открыть её символ. Выбрано: {revealed.length} из {spread.count}</p>
      <div className="draw-grid">{cards.map((c,i)=><button key={i} className={'tarot-card '+(revealed.includes(i)?'flipped':'')} onClick={()=>reveal(i)}><div className="card-inner"><div className="card-back"><span className="card-corner">✧</span><div className="card-back-orbit">☾</div><div className="card-back-center">✥</div><span className="card-corner bottom">✧</span></div><div className="card-front"><img className="tarot-art" src={c.image} alt={c.name} loading="lazy" /><b>{c.name}</b><small>{c.en}</small></div></div></button>)}</div>
      {revealed.length===spread.count && <p className="muted center">Карты открыты. Собираем послание…</p>}
    </main>}

    {page === 'result' && activeReading && <main className="content-page result-page">
      <p className="eyebrow">ТВОЁ ПОСЛАНИЕ</p><h2>Символы <span>раскрыты</span></h2>
      <p className="muted intro">{activeReading.title} · {activeReading.date}</p>
      {activeReading.question && <div className="question-quote">«{activeReading.question}»</div>}
      <div className="result-cards">{activeReading.cards.map((c,i)=><div className="result-card" key={i}><div className="mini-card">{c.image ? <img className="mini-tarot-art" src={c.image} alt={c.name} loading="lazy" /> : <><span>{c.symbol}</span><small>{c.name}</small></>}</div><div><small className="position-label">{positions[i] || 'Позиция '+(i+1)}</small><b>{c.name}</b><p>{getMeaning(c.name)}</p></div></div>)}</div>
      <div className="interpretation"><span className="eyebrow">ОБЩАЯ КАРТИНА</span><p>Карты предлагают посмотреть на ситуацию с новой стороны. Обрати внимание на повторяющиеся темы, свои чувства и решения, которые находятся в твоих руках. Это символическая подсказка для размышления, а не предопределённый сценарий.</p><div className="advice"><b>✧ Совет расклада</b><p>Не торопись с выводами. Дай себе время услышать собственный ответ.</p></div></div>
      <button className="primary-btn full" onClick={()=>setPage('spreads')}><Plus size={17}/> Новый расклад</button>
      <button className="secondary-btn full" onClick={()=>setPage('history')}>Моя история</button>
    </main>}

    {page === 'history' && <main className="content-page">
      <button className="back-link" onClick={()=>setPage('home')}><ArrowLeft size={16}/> На главную</button>
      <p className="eyebrow">ТВОЙ ЛИЧНЫЙ АРХИВ</p><h2>История <span>раскладов</span></h2>
      {historyItems.length===0 ? <div className="empty-state"><span>☾</span><b>Здесь пока тихо</b><p>Твои расклады будут бережно храниться здесь.</p><button className="primary-btn" onClick={()=>setPage('spreads')}>Сделать первый расклад</button></div> : <div className="history-list">{historyItems.map(item=><button className="history-item" key={item.id} onClick={()=>{setActiveReading(item);setSpread(spreads.find(s=>s.id===item.spread)||spreads[0]);setPage('result')}}><span>✧</span><div><b>{item.title}</b><small>{item.date} · {item.cards.length} карт</small></div><ChevronRight size={17}/></button>)}</div>}
    </main>}

    <nav className="bottom-nav"><button className={page==='home'?'active':''} onClick={()=>setPage('home')}><Moon size={18}/><span>Главная</span></button><button className={['spreads','question','draw'].includes(page)?'active':''} onClick={()=>setPage('spreads')}><Stars size={18}/><span>Расклад</span></button><button className={page==='history'?'active':''} onClick={()=>setPage('history')}><History size={18}/><span>История</span></button></nav>
    <footer>✧ TAROT MYSTIC <span>·</span> СИМВОЛЫ ДЛЯ САМОПОЗНАНИЯ</footer>
  </div>;
}

function getMeaning(name) {
  const meanings = {
    'Шут':'Символ нового начала, открытости и готовности сделать шаг в неизвестность. Карта приглашает сохранять любопытство, не теряя осознанности.',
    'Маг':'Ресурсы и способности уже ближе, чем кажется. Время соединить намерение с конкретным действием.',
    'Верховная Жрица':'Тишина, интуиция и скрытая информация. Не все ответы лежат на поверхности — прислушайся к себе.',
    'Императрица':'Рост, забота, чувственность и созидание. Дай важному для тебя делу пространство для развития.',
    'Император':'Структура, границы и ответственность. Устойчивость рождается из ясных решений.',
    'Иерофант':'Традиции, знания и ценности. Возможно, полезно обратиться к проверенному опыту или наставнику.',
    'Влюблённые':'Близость и выбор в согласии с собственными ценностями. Честность важнее красивых обещаний.',
    'Колесница':'Движение вперёд благодаря собранности и дисциплине. Определи направление и удерживай курс.',
    'Сила':'Мягкая уверенность, терпение и внутренняя стойкость. Не всякую ситуацию нужно преодолевать напором.',
    'Отшельник':'Время для паузы и самостоятельного осмысления. Ответ может прийти через уединение.',
    'Колесо Фортуны':'Перемены и циклы. Не всё зависит от контроля, но можно выбрать, как встретить новый этап.',
    'Справедливость':'Баланс, честность и последствия решений. Важно увидеть ситуацию без самообмана.',
    'Повешенный':'Пауза и смена перспективы. Иногда продвижение начинается с отказа от привычного взгляда.',
    'Смерть':'Завершение этапа и освобождение места для нового. Это символ трансформации, а не буквального события.',
    'Умеренность':'Мера, восстановление и соединение противоположностей. Ищи спокойный, устойчивый темп.',
    'Дьявол':'Привязанности и повторяющиеся шаблоны. Заметь, что ограничивает свободу выбора.',
    'Башня':'Пересмотр непрочной основы. Неожиданная ясность может помочь построить более честную опору.',
    'Звезда':'Надежда, вдохновение и постепенное восстановление доверия к будущему.',
    'Луна':'Неопределённость, эмоции и воображение. Проверяй предположения и не спеши принимать страх за факт.',
    'Солнце':'Ясность, жизненная энергия и открытость. Замечай то, что приносит тепло и уверенность.',
    'Суд':'Переоценка опыта и готовность ответить на важный внутренний зов.',
    'Мир':'Завершённость, интеграция опыта и переход к следующему циклу.'
  };
  return meanings[name] || 'Эта карта приглашает внимательно исследовать ситуацию, свои мотивы и доступные варианты действий.';
}

createRoot(document.getElementById('root')).render(<App />);
