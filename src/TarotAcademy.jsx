import { accountKey } from './accountCache.js';
import React, { useEffect, useMemo, useState } from 'react';
import { ArrowLeft, BookOpen, Brain, Check, ChevronLeft, ChevronRight, CircleHelp, Plus, Save, Sparkles, Trash2, Trophy, LockKeyhole } from 'lucide-react';
import './tarot-academy.css';
import { translate as t } from './i18n.js';

const STORAGE_KEY = accountKey('lunora-tarot-academy-v1');
const LESSON_PROGRESS_KEY = accountKey('lunora-academy-lessons-v1');
const COURSE = [
  { id:'intro', free:true, titleRu:'Знакомство с Таро', titleEn:'Meet the Tarot', time:'8 мин', descRu:'Что такое Таро и как работать с ним бережно.', descEn:'What Tarot is and how to approach it thoughtfully.', bodyRu:['Таро — это система из 78 символических карт. Она помогает исследовать вопрос, замечать разные стороны ситуации и формулировать мысли.','Карты не выносят приговоров и не гарантируют будущее. Используй их как инструмент размышления: сопоставляй символы с реальными фактами и собственным опытом.','Колода состоит из 22 Старших арканов и 56 Младших арканов. В следующих уроках ты узнаешь, как устроена эта система.'], bodyEn:['Tarot is a system of 78 symbolic cards. It can help you explore a question, notice different perspectives and put thoughts into words.','Cards do not issue verdicts or guarantee the future. Treat them as a reflection tool and compare symbols with real facts and your own experience.','A deck contains 22 Major Arcana and 56 Minor Arcana. The next lessons explain how the system works.'], qRu:'Сколько карт в классической колоде Таро?',qEn:'How many cards are in a traditional Tarot deck?',optsRu:['52','78','84'],optsEn:['52','78','84'],answer:1,whyRu:'Верно: 22 Старших и 56 Младших арканов.',whyEn:'Correct: 22 Major Arcana and 56 Minor Arcana.'},
  { id:'first-reading', free:true, titleRu:'Первый осознанный расклад', titleEn:'Your First Reading', time:'10 мин', descRu:'Как сформулировать вопрос и прочитать карту.', descEn:'How to frame a question and interpret a card.', bodyRu:['Начинай с открытого и конкретного вопроса. Вместо «Что точно случится?» попробуй «На что мне обратить внимание в этой ситуации?».','Перед раскладом определи тему и временной горизонт. Не задавай один и тот же вопрос снова и снова в поисках желаемого ответа.','Прочитай изображение: что первым привлекло внимание? Затем вспомни традиционное значение карты и свяжи его с вопросом. Запиши собственную мысль.'],bodyEn:['Start with an open, focused question. Instead of “What will definitely happen?” try “What should I pay attention to in this situation?”.','Choose a topic and timeframe before drawing. Avoid repeating the same question until you get the answer you want.','Observe the image, notice what stands out, recall the traditional meaning and connect it to your question. Write down your own interpretation.'],qRu:'Какой вопрос лучше подходит для осознанного расклада?',qEn:'Which question is better for a reflective reading?',optsRu:['Что точно произойдёт завтра?','На что мне обратить внимание в этой ситуации?','Когда другой человек изменится?'],optsEn:['What exactly will happen tomorrow?','What should I pay attention to in this situation?','When will someone else change?'],answer:1,whyRu:'Открытый вопрос помогает исследовать ситуацию, не выдавая трактовку за гарантию.',whyEn:'An open question explores a situation without presenting an interpretation as a guarantee.'},
  { id:'major', titleRu:'Старшие арканы',titleEn:'The Major Arcana',time:'12 мин',descRu:'22 архетипа и путь от Шута до Мира.',descEn:'22 archetypes and the journey from The Fool to The World.',bodyRu:['Старшие арканы описывают крупные темы, этапы и внутренние перемены. Их часто рассматривают как символический путь развития.','Шут связан с началом и открытостью новому, Маг — с инициативой и навыками, Отшельник — с поиском внутреннего ответа, Мир — с завершением цикла.','Не своди карту к одному ключевому слову. Учитывай вопрос, изображение, позицию и соседние карты.'],bodyEn:['The Major Arcana explore larger themes, stages and inner changes. They are often read as a symbolic journey.','The Fool suggests beginnings, the Magician initiative, the Hermit inner searching and the World completion.','Avoid reducing a card to one keyword. Consider the question, imagery, position and surrounding cards.'],qRu:'Какая карта традиционно связана с завершением цикла?',qEn:'Which card is traditionally associated with completion?',optsRu:['Шут','Мир','Башня'],optsEn:['The Fool','The World','The Tower'],answer:1,whyRu:'Мир часто символизирует завершение, интеграцию опыта и целостность.',whyEn:'The World often symbolizes completion, integration and wholeness.'},
  { id:'suits',titleRu:'Четыре масти',titleEn:'The Four Suits',time:'12 мин',descRu:'Кубки, Мечи, Жезлы и Пентакли.',descEn:'Cups, Swords, Wands and Pentacles.',bodyRu:['Младшие арканы делятся на четыре масти. Кубки часто связаны с чувствами и отношениями; Мечи — с мыслями и решениями.','Жезлы говорят об энергии, инициативе и творчестве. Пентакли — о материальном мире, ресурсах и практических делах.','Это ориентиры, а не жёсткие правила: значение всегда зависит от контекста.'],bodyEn:['The Minor Arcana has four suits. Cups often relate to feelings and relationships; Swords to thoughts and decisions.','Wands suggest energy, initiative and creativity. Pentacles concern the material world, resources and practical matters.','These are guides, not rigid rules: context always matters.'],qRu:'Какая масть чаще связана с ресурсами и практическими делами?',qEn:'Which suit is most associated with resources and practical matters?',optsRu:['Кубки','Пентакли','Мечи'],optsEn:['Cups','Pentacles','Swords'],answer:1,whyRu:'Пентакли связаны с ресурсами, работой, телом и материальной стороной жизни.',whyEn:'Pentacles relate to resources, work, the body and material life.'},
  { id:'numbers',titleRu:'Числа и придворные карты',titleEn:'Numbers and Court Cards',time:'14 мин',descRu:'Как числа и персонажи меняют оттенок масти.',descEn:'How numbers and people add nuance to a suit.',bodyRu:['Числа от Туза до Десятки помогают увидеть развитие темы: импульс, рост, напряжение, устойчивость или завершение.','Пажи часто символизируют интерес и обучение, Рыцари — движение, Королевы — зрелое выражение качества, Короли — управление им.','Сначала соединяй число и масть, а затем проверяй трактовку по изображению и вопросу.'],bodyEn:['Numbers from Ace to Ten can show a theme developing: a spark, growth, tension, stability or completion.','Pages often suggest curiosity and learning, Knights movement, Queens mature expression and Kings stewardship.','Combine number and suit, then check your reading against the image and the question.'],qRu:'Что помогает уточнить значение младшего аркана?',qEn:'What helps refine a Minor Arcana card meaning?',optsRu:['Только цвет карты','Число и масть вместе с контекстом','Случайное значение'],optsEn:['Only the card color','Number and suit together with context','A random keyword'],answer:1,whyRu:'Значение складывается из числа, масти, изображения и контекста вопроса.',whyEn:'Meaning emerges from the number, suit, imagery and question context.'},
  { id:'combinations',titleRu:'Сочетания карт',titleEn:'Reading Card Combinations',time:'15 мин',descRu:'Учимся видеть общую историю, а не набор значений.',descEn:'See a shared story instead of isolated keywords.',bodyRu:['В сочетании ищи общую тему: карты усиливают друг друга, показывают контраст или последовательность.','Сначала прочитай каждую карту отдельно. Затем спроси: что повторяется, где напряжение, какая карта меняет тон истории?','Не придумывай сложный сюжет только ради красивой трактовки. Объяснение должно отвечать исходному вопросу.'],bodyEn:['In a combination, look for a shared theme: cards may reinforce, contrast or sequence one another.','Read each card first. Then ask what repeats, where tension appears and which card changes the tone.','Do not invent an elaborate story just to sound impressive. The interpretation should answer the original question.'],qRu:'С чего лучше начать чтение сочетания?',qEn:'What is the best first step when reading a combination?',optsRu:['Сразу придумать общий сюжет','Понять каждую карту отдельно','Игнорировать вопрос'],optsEn:['Invent a story immediately','Understand each card individually','Ignore the question'],answer:1,whyRu:'Сначала отдельные значения, затем связи и общий смысл.',whyEn:'Start with individual meanings, then explore connections and the shared message.'},
  { id:'spreads',titleRu:'Расклады и позиции',titleEn:'Spreads and Positions',time:'14 мин',descRu:'Как выбирать схему под задачу.',descEn:'Choose a spread that fits the question.',bodyRu:['Одна карта подходит для короткой подсказки или фокуса дня. Три карты позволяют рассмотреть ситуацию, влияющий фактор и следующий шаг.','Большой расклад не обязательно лучше. Выбирай минимальное число позиций, достаточное для ясного ответа.','Перед вытягиванием карт прочитай названия позиций: каждая из них должна отвечать за отдельную часть вопроса.'],bodyEn:['One card works for a brief prompt or daily focus. Three cards can explore a situation, an influencing factor and a next step.','A larger spread is not automatically better. Use the smallest number of positions that gives clarity.','Read the position labels before drawing: each should address a distinct part of the question.'],qRu:'Какой принцип полезен при выборе расклада?',qEn:'Which principle helps when choosing a spread?',optsRu:['Чем больше карт, тем точнее','Подбирать простую схему под вопрос','Всегда использовать одну схему'],optsEn:['More cards always means more accuracy','Choose a simple layout that fits the question','Always use the same spread'],answer:1,whyRu:'Схема должна помогать вопросу, а не усложнять чтение.',whyEn:'The spread should serve the question, not make the reading needlessly complex.'},
  { id:'ethics',titleRu:'Этика и самостоятельная практика',titleEn:'Ethics and Independent Practice',time:'10 мин',descRu:'Границы, ответственность и дневник Таро.',descEn:'Boundaries, responsibility and a Tarot journal.',bodyRu:['Не используй карты вместо медицинской, юридической или финансовой консультации. Не принимай важные решения только на основании расклада.','Не трактуй карты как способ контролировать другого человека или нарушать его личные границы. Сосредоточься на собственных действиях и выборе.','Веди дневник: записывай вопрос, карты, первую трактовку и то, что понял позже. Это помогает замечать собственные шаблоны.'],bodyEn:['Do not use cards as a substitute for medical, legal or financial advice. Do not make major decisions based only on a reading.','Do not treat cards as a way to control another person or cross their boundaries. Focus on your own choices and actions.','Keep a journal: record the question, cards, first interpretation and what you learned later. This helps reveal your patterns.'],qRu:'Для чего полезен дневник Таро?',qEn:'Why keep a Tarot journal?',optsRu:['Чтобы предсказывать всё точнее','Чтобы отслеживать свои трактовки и наблюдения','Чтобы заменить консультации специалистов'],optsEn:['To predict everything with certainty','To track interpretations and observations','To replace professional advice'],answer:1,whyRu:'Дневник помогает учиться на собственных наблюдениях, не подменяя реальность.',whyEn:'A journal helps you learn from observations without replacing real-world judgment.'}
];
const DEFAULT_POSITIONS = [
  { label: 'Суть ситуации', prompt: 'Что сейчас важнее всего увидеть в этой ситуации?' },
  { label: 'Что влияет', prompt: 'Какой фактор или привычка влияет на происходящее?' },
  { label: 'Следующий шаг', prompt: 'Какое действие поможет двигаться осознаннее?' },
];

function readLocalProgress() {
  try {
    const value = JSON.parse(localStorage.getItem(STORAGE_KEY) || '{}');
    return { learnedCards: Array.isArray(value.learnedCards) ? value.learnedCards : [], quizCorrect: Number(value.quizCorrect) || 0, quizAttempts: Number(value.quizAttempts) || 0 };
  } catch { return { learnedCards: [], quizCorrect: 0, quizAttempts: 0 }; }
}

export default function TarotAcademy({ locale = 'en', deck = [], cardArt = {}, assetBase = '', getMeaning, initData = '', apiBase = '', onBack, onUseCustomSpread, onSubscribe }) {
  const [tab, setTab] = useState('course');
  const [activeLesson, setActiveLesson] = useState('intro');
  const [lessonAnswer, setLessonAnswer] = useState('');
  const [lessonChecked, setLessonChecked] = useState(false);
  const [completedLessons, setCompletedLessons] = useState(() => { try { const v=JSON.parse(localStorage.getItem(LESSON_PROGRESS_KEY)||'[]'); return Array.isArray(v)?v:[]; } catch { return []; } });
  const [lessonCloudReady,setLessonCloudReady]=useState(!initData);
  const [plusActive, setPlusActive] = useState(false);
  const [accessLoading, setAccessLoading] = useState(Boolean(initData));
  const [query, setQuery] = useState('');
  const [selected, setSelected] = useState('');
  const [progress, setProgress] = useState(readLocalProgress);
  const [customSpreads, setCustomSpreads] = useState([]);
  const [loading, setLoading] = useState(Boolean(initData));
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [title, setTitle] = useState('');
  const [positions, setPositions] = useState(DEFAULT_POSITIONS);
  const [quizCard, setQuizCard] = useState(null);
  const [quizOptions, setQuizOptions] = useState([]);
  const [quizAnswer, setQuizAnswer] = useState('');
  const [quizChecked, setQuizChecked] = useState(false);

  const cards = useMemo(() => deck.map((card, index) => ({
    name: String(card?.[0] || ''),
    english: String(card?.[1] || ''),
    image: String(card?.[3] || cardArt[String(card?.[0] || '')] || ''),
    major: index < 22,
    suit: index < 22 ? 'Старший аркан' : String(card?.[0] || '').split(' ').at(-1) || 'Младший аркан',
  })).filter((card) => card.name), [deck, cardArt]);
  const filtered = useMemo(() => cards.filter((card) => (card.name + ' ' + card.english).toLocaleLowerCase('ru').includes(query.trim().toLocaleLowerCase('ru'))), [cards, query]);
  const currentCard = cards.find((card) => card.name === selected);
  const learned = new Set(progress.learnedCards);

  const loadData = async () => {
    if (!initData || !apiBase) { setLoading(false); return; }
    try {
      const [learningResponse, spreadsResponse] = await Promise.all([
        fetch(apiBase + '/api/tarot/learning', { headers: { 'X-Telegram-Init-Data': initData } }),
        fetch(apiBase + '/api/tarot/spreads', { headers: { 'X-Telegram-Init-Data': initData } }),
      ]);
      const [learning, spreads] = await Promise.all([learningResponse.json(), spreadsResponse.json()]);
      if (!learningResponse.ok || !learning.ok || !spreadsResponse.ok || !spreads.ok) throw new Error('Не удалось загрузить обучение и расклады.');
      const next = { learnedCards: learning.progress.learnedCards || [], quizCorrect: learning.progress.quizCorrect || 0, quizAttempts: learning.progress.quizAttempts || 0 };
      setProgress(next);
      localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
      setCustomSpreads(spreads.spreads || []);
    } catch (loadError) { setError(loadError.message || 'Данные временно недоступны.'); }
    finally { setLoading(false); }
  };

  useEffect(() => { loadData(); }, [initData]);
  useEffect(()=>{
    if(!initData||!apiBase){setLessonCloudReady(true);return undefined;}
    let cancelled=false;
    fetch(apiBase + '/api/user-state?' + new URLSearchParams({ key:'academy_lessons' }), { headers: { 'X-Telegram-Init-Data': initData } })
      .then(async response=>{const data=await response.json().catch(()=>({}));if(!response.ok||!data.ok)throw new Error('sync');return data;})
      .then(data=>{
        if(cancelled)return;
        const remote=Array.isArray(data.state)?data.state:[];
        const local=(()=>{try{const v=JSON.parse(localStorage.getItem(LESSON_PROGRESS_KEY)||'[]');return Array.isArray(v)?v:[];}catch{return[];}})();
        const merged=[...new Set([...remote,...local])];
        setCompletedLessons(merged);
        try{localStorage.setItem(LESSON_PROGRESS_KEY,JSON.stringify(merged));}catch{}
      }).catch(()=>{}).finally(()=>{if(!cancelled)setLessonCloudReady(true);});
    return ()=>{cancelled=true;};
  },[initData,apiBase]);
  useEffect(()=>{
    if(!lessonCloudReady||!initData||!apiBase)return;
    fetch(apiBase+'/api/user-state',{method:'PUT',headers:{'Content-Type':'application/json'},body:JSON.stringify({initData,key:'academy_lessons',state:completedLessons})}).catch(()=>{});
  },[completedLessons,lessonCloudReady,initData,apiBase]);

  useEffect(() => {
    if (!initData || !apiBase) { setAccessLoading(false); return; }
    let cancelled = false;
    fetch(apiBase + '/api/tarot/academy/access', { headers: { 'X-Telegram-Init-Data': initData } })
      .then((response) => response.json().then((data) => ({ response, data })))
      .then(({ response, data }) => { if (!cancelled && response.ok && data.ok) setPlusActive(Boolean(data.plusActive)); })
      .catch(() => {})
      .finally(() => { if (!cancelled) setAccessLoading(false); });
    return () => { cancelled = true; };
  }, [initData, apiBase]);

  const lesson = COURSE.find((item) => item.id === activeLesson) || COURSE[0];
  const isRu = locale === 'ru';
  const lessonText = (ru, en) => isRu ? ru : en;
  const chooseLesson = (item) => { setActiveLesson(item.id); setLessonAnswer(''); setLessonChecked(false); };
  const finishLesson = () => {
    if (!lesson || lessonAnswer === '' || lessonChecked) return;
    if (Number(lessonAnswer) === lesson.answer) {
      const next = [...new Set([...completedLessons, lesson.id])];
      setCompletedLessons(next);
      try { localStorage.setItem(LESSON_PROGRESS_KEY, JSON.stringify(next)); } catch {}
    }
    setLessonChecked(true);
  };

  const persistProgress = async (next) => {
    setProgress(next);
    localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    if (!initData || !apiBase) return;
    try {
      const response = await fetch(apiBase + '/api/tarot/learning', { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ initData, ...next }) });
      const data = await response.json().catch(() => ({}));
      if (!response.ok || !data.ok) throw new Error(data.error || 'Не удалось сохранить прогресс.');
    } catch (saveError) { setError(saveError.message || 'Прогресс сохранён только на этом устройстве.'); }
  };

  const toggleLearned = (name) => {
    const next = learned.has(name) ? progress.learnedCards.filter((item) => item !== name) : [...progress.learnedCards, name];
    persistProgress({ ...progress, learnedCards: next });
  };

  const startQuiz = () => {
    if (cards.length < 4) return;
    const pool = [...cards].sort(() => Math.random() - 0.5);
    const target = pool[0];
    const choices = [target, ...pool.slice(1, 4)].sort(() => Math.random() - 0.5);
    setQuizCard(target);
    setQuizOptions(choices);
    setQuizAnswer('');
    setQuizChecked(false);
  };

  const checkQuiz = () => {
    if (!quizCard || !quizAnswer || quizChecked) return;
    const correct = quizAnswer === quizCard.name;
    const next = { ...progress, quizAttempts: progress.quizAttempts + 1, quizCorrect: progress.quizCorrect + (correct ? 1 : 0) };
    persistProgress(next);
    setQuizChecked(true);
  };

  const updatePosition = (index, key, value) => setPositions((items) => items.map((item, i) => i === index ? { ...item, [key]: value } : item));
  const addPosition = () => { if (positions.length < 10) setPositions((items) => [...items, { label: '', prompt: '' }]); };
  const removePosition = (index) => { if (positions.length > 2) setPositions((items) => items.filter((_, i) => i !== index)); };

  const saveSpread = async () => {
    setError('');
    if (!initData) { setError('Создание и сохранение раскладов доступно после входа через Telegram.'); return; }
    setSaving(true);
    try {
      const response = await fetch(apiBase + '/api/tarot/spreads', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ initData, title, positions }) });
      const data = await response.json().catch(() => ({}));
      if (!response.ok || !data.ok) throw new Error(data.error || 'Не удалось сохранить расклад.');
      setCustomSpreads((items) => [data.spread, ...items]);
      setTitle('');
      setPositions(DEFAULT_POSITIONS);
      setTab('custom');
    } catch (saveError) { setError(saveError.message || 'Не удалось сохранить расклад.'); }
    finally { setSaving(false); }
  };

  const deleteSpread = async (id) => {
    if (!initData) return;
    setError('');
    try {
      const response = await fetch(apiBase + '/api/tarot/spreads/' + encodeURIComponent(id), { method: 'DELETE', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ initData }) });
      const data = await response.json().catch(() => ({}));
      if (!response.ok || !data.ok) throw new Error(data.error || 'Не удалось удалить расклад.');
      setCustomSpreads((items) => items.filter((item) => item.id !== id));
    } catch (deleteError) { setError(deleteError.message || 'Не удалось удалить расклад.'); }
  };

  return <main className="content-page tarot-academy-page">
    <button className="back-link" type="button" onClick={selected ? () => setSelected('') : onBack}><ArrowLeft size={16}/> {selected ? t(locale, 'backCards') : t(locale, 'backTarot')}</button>
    <header className="academy-heading"><span className="eyebrow">LUNORA · TAROT ACADEMY</span><h2>{t(locale, 'academyTitle')}</h2><p className="muted intro">{t(locale, 'academyIntro')}</p></header>
    <div className="academy-progress"><div><b>{completedLessons.length} / {COURSE.length}</b><span>{lessonText('уроков пройдено','lessons completed')}</span></div><div className="academy-progress-track"><i style={{ width: (completedLessons.length / COURSE.length * 100) + '%' }}/></div><div><b>{progress.quizCorrect}</b><span>{t(locale, 'correct')}</span></div></div>
    <div className="academy-tabs academy-tabs-course" role="tablist" aria-label={t(locale, 'academySections')}>
      <button type="button" className={tab === 'course' ? 'active' : ''} onClick={() => { setTab('course'); setSelected(''); }}><BookOpen size={15}/>{lessonText('Уроки','Lessons')}</button>
      <button type="button" className={tab === 'learn' ? 'active' : ''} onClick={() => { setTab('learn'); setSelected(''); }}><BookOpen size={15}/>{t(locale, 'learning')}</button>
      <button type="button" className={tab === 'quiz' ? 'active' : ''} onClick={() => { setTab('quiz'); setSelected(''); if (!quizCard) startQuiz(); }}><Brain size={15}/>{t(locale, 'practice')}</button>
      <button type="button" className={tab === 'custom' || tab === 'create' ? 'active' : ''} onClick={() => { setTab('custom'); setSelected(''); }}><Sparkles size={15}/>{t(locale, 'mySpreads')}</button>
    </div>
    {error && <p className="academy-error" role="status">{error}</p>}
    {loading && <p className="muted">{t(locale, 'loadingProgress')}</p>}
    {!loading && tab === 'course' && <section className="academy-course">
      <div className="academy-course-intro"><span className="eyebrow">{lessonText('ПУТЬ ТАРОЛОГА','YOUR TAROT PATH')}</span><h3>{lessonText('От первого знакомства до уверенной практики','From first steps to confident practice')}</h3><p>{lessonText('Короткие уроки, примеры и проверка знаний после каждого модуля. Первые два урока открыты всем.','Short lessons, examples and a knowledge check after each module. The first two lessons are free for everyone.')}</p><div className="academy-course-meta"><span>{COURSE.length} {lessonText('уроков','lessons')}</span><span>{lessonText('2 бесплатно','2 free')}</span><span>{lessonText('Остальное в MYSTIC PLUS','The rest in MYSTIC PLUS')}</span></div></div>
      {!activeLesson ? null : <>
        <div className="academy-lesson-list">{COURSE.map((item,index)=>{const locked=!item.free&&!plusActive;return <button key={item.id} type="button" className={'academy-lesson-row'+(activeLesson===item.id?' active':'')+(completedLessons.includes(item.id)?' completed':'')+(locked?' locked':'')} onClick={()=>{if(locked)return;chooseLesson(item);}} disabled={locked||accessLoading}><span className="academy-lesson-number">{completedLessons.includes(item.id)?<Check size={16}/>:locked?<LockKeyhole size={15}/>:String(index+1).padStart(2,'0')}</span><span className="academy-lesson-copy"><b>{isRu?item.titleRu:item.titleEn}</b><small>{isRu?item.descRu:item.descEn}</small></span><span className="academy-lesson-time">{item.time}</span>{item.free?<span className="academy-free-tag">{lessonText('Бесплатно','FREE')}</span>:<span className="academy-plus-tag">PLUS</span>}</button>;})}</div>
        <article className="academy-lesson-panel"><div className="academy-lesson-panel-top"><span>{lessonText('УРОК','LESSON')} {COURSE.findIndex((item)=>item.id===lesson.id)+1} / {COURSE.length}</span><span>{lesson.time}</span></div><h3>{isRu?lesson.titleRu:lesson.titleEn}</h3><p className="academy-lesson-summary">{isRu?lesson.descRu:lesson.descEn}</p>{(isRu?lesson.bodyRu:lesson.bodyEn).map((paragraph,index)=><p className="academy-lesson-paragraph" key={index}>{paragraph}</p>)}<div className="academy-lesson-quiz"><span className="eyebrow">{lessonText('ПРОВЕРЬ СЕБЯ','QUICK CHECK')}</span><h4>{isRu?lesson.qRu:lesson.qEn}</h4><div className="academy-lesson-options">{(isRu?lesson.optsRu:lesson.optsEn).map((option,index)=><button type="button" key={option} disabled={lessonChecked} className={lessonChecked&&index===lesson.answer?'correct':lessonChecked&&Number(lessonAnswer)===index?'wrong':''} onClick={()=>setLessonAnswer(String(index))}>{option}</button>)}</div>{lessonChecked&&<p className={'academy-lesson-feedback '+(Number(lessonAnswer)===lesson.answer?'success':'retry')}>{Number(lessonAnswer)===lesson.answer?(isRu?lesson.whyRu:lesson.whyEn):lessonText('Попробуй ещё раз: перечитай объяснение и проверь ответ.','Not quite. Review the lesson and try again.')}</p>}{!lessonChecked?<button type="button" className="academy-primary" disabled={lessonAnswer==='' } onClick={finishLesson}>{lessonText('Проверить ответ','Check answer')}</button>:<button type="button" className="academy-primary" onClick={()=>{const next=COURSE[COURSE.findIndex((item)=>item.id===lesson.id)+1];if(next){const locked=!next.free&&!plusActive;if(locked){setTab('course');return;}chooseLesson(next);}else{setTab('learn');}}}>{lessonText('Продолжить обучение','Continue learning')} <ChevronRight size={15}/></button>}</div></article>
      </>}
      {!plusActive&&<div className="academy-course-upsell"><div><b>{lessonText('Открой всю Академию','Unlock the full Academy')}</b><p>{lessonText('8 уроков, практика и последовательная программа обучения входят в MYSTIC PLUS.','All 8 lessons, practice and the complete learning path are included in MYSTIC PLUS.')}</p><small>{lessonText('Подписка — 299 Telegram Stars / 30 дней','MYSTIC PLUS · 299 Telegram Stars / 30 days')}</small></div><button type="button" className="academy-primary" onClick={onSubscribe} disabled={!onSubscribe}>{lessonText('Открыть MYSTIC PLUS','Get MYSTIC PLUS')}</button></div>}
      {plusActive&&<p className="academy-plus-active"><Check size={15}/>{lessonText('MYSTIC PLUS активна — все уроки открыты','MYSTIC PLUS is active — all lessons unlocked')}</p>}
    </section>}
    {!loading && tab === 'learn' && <>
      {currentCard ? <section className="academy-card-detail">
        <div className="academy-card-art">{currentCard.image && <img src={assetBase + encodeURIComponent(currentCard.image)} alt={'Карта ' + currentCard.name}/>}<span>{currentCard.name}</span></div>
        <div className="academy-card-copy"><small>{currentCard.major ? 'СТАРШИЙ АРКАН' : currentCard.suit.toUpperCase()}</small><h3>{currentCard.name}</h3><p className="academy-english">{currentCard.english}</p><b >{t(locale, 'keyMeaning')}</b><p>{getMeaning(currentCard.name)}</p><b >{t(locale, 'practiceQuestion')}</b><p>Как эта тема может проявляться в моей жизни сейчас? Какие реальные факты подтверждают моё прочтение?</p>
          <button type="button" className={learned.has(currentCard.name) ? 'academy-learned is-done' : 'academy-learned'} onClick={() => toggleLearned(currentCard.name)}>{learned.has(currentCard.name) ? <><Check size={16}/ >{t(locale, 'studied')}</> : <><BookOpen size={16}/ >{t(locale, 'markLearned')}</>}</button>
        </div>
      </section> : <>
        <label className="academy-search"><input value={query} onChange={(event) => setQuery(event.target.value)} placeholder={t(locale, 'findCard')} aria-label="Поиск карты"/></label>
        <div className="academy-card-grid">{filtered.map((card) => <button type="button" key={card.name} className={learned.has(card.name) ? 'academy-card-tile is-done' : 'academy-card-tile'} onClick={() => setSelected(card.name)}><span>{card.image && <img src={assetBase + encodeURIComponent(card.image)} alt=""/>}{learned.has(card.name) && <i><Check size={12}/></i>}</span><b>{card.name}</b><small>{card.major ? 'Старший аркан' : card.suit}</small></button>)}</div>
      </>}
    </>}
    {!loading && tab === 'quiz' && <section className="academy-quiz">
      <div className="academy-quiz-icon"><CircleHelp size={27}/></div><span className="eyebrow">ПРОВЕРЬ СЕБЯ</span><h3>{quizCard ? 'Как называется эта карта?' : 'Готов начать тренировку?'}</h3>
      {quizCard && <div className="academy-quiz-card">{quizCard.image && <img src={assetBase + encodeURIComponent(quizCard.image)} alt="Изображение карты"/>}<b>{getMeaning(quizCard.name)}</b></div>}
      {quizCard && <div className="academy-quiz-options">{quizOptions.map((card) => <button type="button" key={card.name} disabled={quizChecked} className={quizChecked && card.name === quizCard.name ? 'correct' : quizChecked && card.name === quizAnswer ? 'wrong' : ''} onClick={() => setQuizAnswer(card.name)}>{card.name}</button>)}</div>}
      {quizChecked && <p className="academy-quiz-feedback">{quizAnswer === quizCard?.name ? 'Верно! Отлично запомнил символ.' : 'Почти! Правильный ответ: ' + quizCard?.name}</p>}
      {quizCard && !quizChecked ? <button type="button" className="academy-primary" disabled={!quizAnswer} onClick={checkQuiz}>Проверить ответ</button> : <button type="button" className="academy-primary" onClick={startQuiz}>Следующий вопрос</button>}
      <small>Точность: {progress.quizAttempts ? Math.round(progress.quizCorrect / progress.quizAttempts * 100) : 0}% · Ответов: {progress.quizAttempts}</small>
    </section>}
    {!loading && (tab === 'custom' || tab === 'create') && <>
      {tab === 'custom' ? <section className="academy-custom">
        <div className="academy-custom-head"><div><b>Твои расклады</b><small>Сохраняются в личном профиле Telegram</small></div><button type="button" className="academy-add" onClick={() => setTab('create')}><Plus size={16}/> Создать</button></div>
        {customSpreads.length ? customSpreads.map((item) => <article className="academy-spread" key={item.id}><div><b>{item.title}</b><small>{item.positions.length} позиций · {item.positions.map((position) => position.label).join(' · ')}</small></div><div className="academy-spread-actions"><button type="button" onClick={()=>{setTitle(item.title);setPositions(item.positions.map(p=>({...p})));setTab('create')}}>Создать копию</button><button type="button" onClick={() => onUseCustomSpread({ id: 'custom_' + item.id, title: item.title, subtitle: 'Твой авторский расклад', count: item.positions.length, tag: 'МОЙ РАСКЛАД', positions: item.positions })}>Использовать</button><button type="button" aria-label={'Удалить ' + item.title} onClick={() => deleteSpread(item.id)}><Trash2 size={15}/></button></div></article>) : <div className="academy-empty"><Sparkles size={24}/><b>Пока нет своих раскладов</b><span>Собери расклад из 2–10 позиций под конкретный вопрос.</span></div>}
      </section> : <section className="academy-builder">
        <button type="button" className="academy-back-small" onClick={() => setTab('custom')}><ChevronLeft size={15}/> К моим раскладам</button><h3>Новый расклад</h3><label>Название<input value={title} maxLength={40} onChange={(event) => setTitle(event.target.value)} placeholder="Например, Мой внутренний компас"/></label>
        <div className="academy-builder-heading"><b>Позиции карт</b><small>{positions.length} / 10</small></div>
        {positions.map((position, index) => <div className="academy-position" key={index}><div><b>Позиция {index + 1}</b>{positions.length > 2 && <button type="button" onClick={() => removePosition(index)} aria-label={'Удалить позицию ' + (index + 1)}><Trash2 size={14}/></button>}</div><input value={position.label} maxLength={32} onChange={(event) => updatePosition(index, 'label', event.target.value)} placeholder="Название позиции"/><textarea value={position.prompt} maxLength={160} onChange={(event) => updatePosition(index, 'prompt', event.target.value)} placeholder="Что помогает понять эта позиция?"/></div>)}
        <button type="button" className="academy-add-position" disabled={positions.length >= 10} onClick={addPosition}><Plus size={15}/> Добавить позицию</button>
        <button type="button" className="academy-primary" disabled={saving || !title.trim() || positions.some((position) => !position.label.trim())} onClick={saveSpread}><Save size={16}/> {saving ? 'Сохраняем…' : 'Сохранить расклад'}</button>
      </section>}
    </>}
    <p className="academy-foot"><Trophy size={13}/> Маленькие шаги складываются в мастерство</p>
  </main>;
}

