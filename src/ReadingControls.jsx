import React from 'react';
import { Check, Sparkles } from 'lucide-react';

const options = [
  [50, 'Обычный', 'Значения карт и общий итог'],
  [99, 'Глубокий', 'Связи карт и повторяющиеся темы'],
  [149, 'Премиум', 'Сценарии, шаги и вопросы для дневника'],
];

export function ReadingOptions({ tier, setTier, catalog, disabled }) {
  return <fieldset className="reading-options" disabled={disabled}>
    <legend>Глубина толкования</legend>
    {options.map(([value, name, hint]) => {
      const price = catalog.find(item => item.code === 'reading_' + value)?.amount;
      return <label key={value} className={value === tier ? 'chosen' : ''}>
        <input type="radio" name="depth" value={value} checked={value === tier} onChange={() => setTier(value)}/>
        <span><b>{name}</b><small>{hint}</small></span>
        <strong>{price == null ? '—' : price + ' Stars'}</strong>
      </label>;
    })}
  </fieldset>;
}

export function QuestionField({ question, setQuestion, daily }) {
  const ideas = daily ? ['На что обратить внимание сегодня?', 'Что поможет мне сохранить спокойствие?']
    : ['Что я упускаю из виду?', 'С чего начать?'];
  return <section className="intention">
    <label htmlFor="reading-question">Твой вопрос <small>необязательно</small></label>
    <textarea id="reading-question" value={question} onChange={event => setQuestion(event.target.value)}
      maxLength={500} placeholder="О чём сейчас думаешь?" rows={3}/>
    <div className="intent-tools">
      <small>Выбери подсказку или напиши свой вопрос</small><small>{question.length}/500</small>
    </div>
    <div className="suggestions">{ideas.map(idea =>
      <button key={idea} type="button" disabled={Boolean(question.trim()) && !ideas.includes(question)}
        aria-pressed={idea === question} onClick={() => setQuestion(idea === question ? '' : idea)}>
        {question === idea ? <Check size={15}/> : <Sparkles size={15}/>}{idea}
      </button>)}</div>
  </section>;
}

export function ReadingSteps({ step }) {
  return <ol className="reading-steps" aria-label="Этапы расклада">
    {['Вопрос', 'Карты', 'Итог'].map((title, i) =>
      <li key={title} aria-current={step === i ? 'step' : undefined} className={i <= step ? 'reached' : ''}>
        <span>{i < step ? <Check size={13}/> : i+1}</span>{title}
      </li>)}
  </ol>;
}

export function CardImage({ src, className }) {
  const [unavailable, setUnavailable] = React.useState(null);
  if (!src || unavailable === src) return <Sparkles className="missing-art" aria-hidden="true"/>;
  return <img className={className} src={src} alt="" loading="lazy" onError={() => setUnavailable(src)}/>;
}
