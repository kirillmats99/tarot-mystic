import React, { useEffect, useMemo, useState } from 'react';
import { ArrowLeft, BookOpen, Brain, Check, ChevronLeft, ChevronRight, CircleHelp, Plus, Save, Sparkles, Trash2, Trophy } from 'lucide-react';
import './tarot-academy.css';
import { translate as t } from './i18n.js';

const STORAGE_KEY = 'lunora-tarot-academy-v1';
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

export default function TarotAcademy({ locale = 'en', deck = [], cardArt = {}, assetBase = '', getMeaning, initData = '', apiBase = '', onBack, onUseCustomSpread }) {
  const [tab, setTab] = useState('learn');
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
        fetch(apiBase + '/api/tarot/learning?' + new URLSearchParams({ initData })),
        fetch(apiBase + '/api/tarot/spreads?' + new URLSearchParams({ initData })),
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
    <div className="academy-progress"><div><b>{progress.learnedCards.length} / {cards.length}</b><span>{t(locale, 'learned')}</span></div><div className="academy-progress-track"><i style={{ width: (progress.learnedCards.length / Math.max(1, cards.length) * 100) + '%' }}/></div><div><b>{progress.quizCorrect}</b><span>{t(locale, 'correct')}</span></div></div>
    <div className="academy-tabs" role="tablist" aria-label={t(locale, 'academySections')}>
      <button type="button" className={tab === 'learn' ? 'active' : ''} onClick={() => { setTab('learn'); setSelected(''); }}><BookOpen size={15}/>{t(locale, 'learning')}</button>
      <button type="button" className={tab === 'quiz' ? 'active' : ''} onClick={() => { setTab('quiz'); setSelected(''); if (!quizCard) startQuiz(); }}><Brain size={15}/>{t(locale, 'practice')}</button>
      <button type="button" className={tab === 'custom' || tab === 'create' ? 'active' : ''} onClick={() => { setTab('custom'); setSelected(''); }}><Sparkles size={15}/>{t(locale, 'mySpreads')}</button>
    </div>
    {error && <p className="academy-error" role="status">{error}</p>}
    {loading && <p className="muted">{t(locale, 'loadingProgress')}</p>}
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
        {customSpreads.length ? customSpreads.map((item) => <article className="academy-spread" key={item.id}><div><b>{item.title}</b><small>{item.positions.length} позиций · {item.positions.map((position) => position.label).join(' · ')}</small></div><div className="academy-spread-actions"><button type="button" onClick={() => onUseCustomSpread({ id: 'custom_' + item.id, title: item.title, subtitle: 'Твой авторский расклад', count: item.positions.length, tag: 'МОЙ РАСКЛАД', positions: item.positions })}>Использовать</button><button type="button" aria-label={'Удалить ' + item.title} onClick={() => deleteSpread(item.id)}><Trash2 size={15}/></button></div></article>) : <div className="academy-empty"><Sparkles size={24}/><b>Пока нет своих раскладов</b><span>Собери расклад из 2–10 позиций под конкретный вопрос.</span></div>}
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
