import React, { useState } from 'react';
import { ArrowLeft, ArrowRight, Sparkles, X } from 'lucide-react';
import './luna-guide.css';

const pages = {
ru:[
['ЗНАКОМСТВО С LUNORA','Привет{name}!','Я Луна, твой проводник. Здесь Таро, астрология и личные открытия собраны в одном пространстве.','Рада, что ты здесь.'],
['ТАРО','Задай вопрос. Найди новый взгляд.','Выбирай тему — отношения, работа, важное решение или карта дня. Я объясню значение каждой карты простыми словами и соберу общий вывод.','Карты помогают размышлять, но не принимают решения за тебя.'],
['АСТРОЛОГИЯ','Посмотри на свою карту неба.','Исследуй натальную карту, положение планет и знаков, читай персональный гороскоп и открывай совместимость.','Для подробной натальной карты понадобятся данные рождения.'],
['ТВОЙ ЛИЧНЫЙ КОСМОС','Всё важное — рядом.','Сохраняй историю раскладов, возвращайся к заметкам, следи за лунным календарём и открывай новые разделы в своём темпе.','Твоё пространство будет расти вместе с тобой.'],
['ПОЧЕМУ LUNORA','Меньше сложных слов. Больше смысла.','Таро и астрология — в одном пространстве. Понятные объяснения для новичков, персональные возможности и история открытий. Без обещаний чудес — с уважением к твоему выбору.','А теперь давай начнём.']
],
en:[
['MEET LUNORA','Hello{name}!','I’m Luna, your guide. Tarot, astrology and self-discovery come together here in one personal space.','I’m glad you’re here.'],
['TAROT','Ask a question. Find a new perspective.','Choose relationships, work, a decision or your card of the day. I’ll explain each card clearly and bring the reading together into one helpful takeaway.','Cards are prompts for reflection, not decisions made for you.'],
['ASTROLOGY','Explore your map of the sky.','Discover your natal chart, planets and signs, read your personal horoscope and explore compatibility.','A detailed natal chart needs your birth details.'],
['YOUR PERSONAL WORLD','Everything meaningful, close at hand.','Keep your reading history, return to your notes, follow the lunar calendar and explore new spaces at your own pace.','Your space can grow with you.'],
['WHY LUNORA','Less jargon. More meaning.','Tarot and astrology in one thoughtful space, with clear explanations for beginners and a history of your discoveries. No promises of miracles — just room to reflect and choose.','Let’s begin.']
]};

function Portrait(){return <svg className="luna-guide-portrait" viewBox="0 0 280 300" role="img" aria-label="Луна — проводник LUNORA">
<defs><linearGradient id="lunaHair" x1="0" y1="0" x2="1" y2="1"><stop stopColor="#344b49"/><stop offset="1" stopColor="#080e13"/></linearGradient><linearGradient id="lunaSkin" x1="0" y1="0" x2="1" y2="1"><stop stopColor="#f1d7bd"/><stop offset="1" stopColor="#b98f7d"/></linearGradient><linearGradient id="lunaDress" x1="0" y1="0" x2="1" y2="1"><stop stopColor="#334b48"/><stop offset="1" stopColor="#111d22"/></linearGradient></defs>
<circle cx="140" cy="142" r="112" fill="#d8bd8b" opacity=".08"/><circle cx="140" cy="135" r="102" fill="none" stroke="#d8bd8b" strokeOpacity=".36"/><circle cx="140" cy="135" r="88" fill="none" stroke="#a9c1b4" strokeOpacity=".2" strokeDasharray="2 7"/>
<path d="M37 300c8-65 45-94 103-94s95 29 103 94" fill="url(#lunaDress)" stroke="#d8bd8b" strokeOpacity=".48"/><path d="M83 112c-4-55 21-91 61-91 44 0 67 35 58 99l-8 92c-8 25-32 44-56 44-31 0-51-20-58-49z" fill="url(#lunaHair)"/>
<path d="M103 101c0-30 17-52 39-52 26 0 43 23 43 55v48c0 42-19 68-43 68-25 0-42-26-42-68z" fill="url(#lunaSkin)"/><path d="M98 113c-11-46 6-84 39-91 36-8 64 18 68 59-15-9-28-25-35-43-13 25-39 39-72 41z" fill="url(#lunaHair)"/><path d="M103 111c-10 29-8 82 8 111-28-17-40-54-35-95 4-36 19-69 45-87zM180 104c13 28 13 83-2 118 26-18 38-52 34-91-3-38-18-68-43-87z" fill="#101b20"/>
<path d="M119 130c7-5 15-5 22 0m10 0c7-5 15-5 22 0M122 143c4 3 9 3 13 0m20 0c4 3 9 3 13 0m-26 0-3 17 7 2m-14 15c7 6 16 6 23 0" fill="none" stroke="#57443e" strokeWidth="2" strokeLinecap="round"/>
<path d="m126 202 14 17 14-17M105 227l35 34 35-34 20 73H85z" fill="url(#lunaDress)" stroke="#d8bd8b" strokeOpacity=".5"/><path d="M140 230v68m-15-46 15 14 15-14" fill="none" stroke="#d8bd8b" strokeOpacity=".6"/><circle cx="140" cy="242" r="6" fill="#e7d09e"/><path d="M223 72a18 18 0 1 1-24-24 19 19 0 0 0 24 24z" fill="#e8d2a4"/></svg>}

export default function LunaGuide({locale='ru',name='',onClose}){
 const [step,setStep]=useState(0), ru=locale==='ru', list=ru?pages.ru:pages.en, item=list[step], last=step===4;
 const labels=ru?['Пропустить','Назад','Дальше','Открыть LUNORA']:['Skip','Back','Next','Explore LUNORA'];
 const greeting=name.trim()?', '+name.trim():'';
 return <section className="luna-guide" role="dialog" aria-modal="true" aria-labelledby="luna-guide-title">
 <div className="luna-guide-stars" aria-hidden="true"><i/><i/><i/><i/><i/><i/><i/></div><button className="luna-guide-close" onClick={onClose} aria-label={labels[0]}><X size={19}/></button>
 <div className="luna-guide-layout"><div className="luna-guide-character"><div className="luna-guide-orbit"/><Portrait/><span className="luna-guide-name">LUNA · GUIDE</span></div>
 <div className="luna-guide-dialogue"><p className="luna-guide-eyebrow">{item[0]}</p><h1 id="luna-guide-title">{item[1].replace('{name}',greeting)}</h1><p className="luna-guide-text">{item[2]}</p><p className="luna-guide-note">{item[3]}</p>
 <div className="luna-guide-progress" aria-label={ru?`Шаг ${step+1} из 5`:`Step ${step+1} of 5`}>{list.map((_,i)=><span key={i} className={i<=step?'active':''}/>)}</div>
 <div className="luna-guide-actions">{step?<button className="luna-guide-back" onClick={()=>setStep(v=>v-1)}><ArrowLeft size={16}/>{labels[1]}</button>:<button className="luna-guide-skip" onClick={onClose}>{labels[0]}</button>}
 <button className="luna-guide-next" onClick={()=>last?onClose():setStep(v=>v+1)}>{last?labels[3]:labels[2]}{last?<Sparkles size={16}/>:<ArrowRight size={16}/>}</button></div></div></div></section>;
}
