import React,{useState} from 'react';
import {numbers} from './universe.js';
import {annualReadingSlots} from './annualReading.js';
import {CardBack} from './NightSky.jsx';

const ideas=['','Инициатива. Какой первый шаг ты откладываешь?','Партнёрство. Кого стоит услышать?','Творчество. Чем хочется поделиться?','Порядок. Что можно упростить?','Перемены. Что стоит попробовать впервые?','Забота. Где тебе нужна поддержка?','Исследование. Какой вопрос заслуживает времени?','Ресурсы. Куда уходит энергия?','Завершение. Что можно отпустить?'];

export default function Universe({profile,access,navigate,buy,allowed,redeem,palette,choose,busy,refresh}){
 const [key,setKey]=useState('');
 const n=numbers(profile?.birthDate);
 const weekly=access?.weekly||[];
 const total=weekly.reduce((s,x)=>s+x.total,0);
 const peak=weekly[0];
 return <main className="content-page universe">
  <button className="back-link" onClick={()=>navigate('world')}>Мой мир</button>
  <h2>Личная вселенная</h2>
  {!access&&<p role="status">Для покупок войди через Telegram. Если данные не загрузились, повтори запрос.</p>}
  <button disabled={busy} onClick={refresh}>Обновить покупки и историю</button>
  <section><small>ТАРО · 2027</small><h3>Двенадцать месяцев и тема года</h3>
   <p>До 7 января включительно · 249 Stars, затем 399. С Mystic Plus · 199 Stars. Время московское.</p><p>13 карт с вопросами для размышления. После оплаты расклад появится в истории. Каждая покупка создаёт новый расклад.</p>
   <details><summary>Посмотреть содержание</summary>{annualReadingSlots().map(x=><span key={x.id}>{x.label} · </span>)}</details>
   {buy('u_year','Купить расклад')}{buy('u_gift_year','Подарить годовой расклад')}
   <button onClick={()=>navigate('history')}>Открыть историю</button>
  </section>
  <section><h3>Сертификаты</h3>
   <p>Отправь код лично. Активировать его может один другой аккаунт.</p>
   {buy('u_gift','Подарить обычный расклад')}
   {access?.items.filter(x=>x.gift_key).map(x=><details key={x.gift_key}><summary>{x.product==='u_gift'?'Обычный':'Годовой'} · показать код</summary><code>{x.gift_key}</code></details>)}
   <input aria-label="Полученный код" placeholder="Полученный код" value={key} onChange={e=>setKey(e.target.value)}/>
   <button disabled={!key.trim()||busy} onClick={async()=>{if(await redeem(key.trim()))setKey('')}}>Активировать</button>
  </section>
  <section><h3>Нумерология</h3>
   {n?<><p>Число пути · {n[0]} — {ideas[n[0]]}</p>
   {allowed('u_numbers')?<><p>Число дня рождения · {n[1]} — {ideas[n[1]]}</p><p>Личный год · {n[2]} — {ideas[n[2]]}</p></>:buy('u_numbers','Число рождения и личный год')}</>:<button onClick={()=>navigate('settings')}>Заполнить дату рождения</button>}
   <small>Цифры даты складываются до одной цифры. Символическая практика для самопознания.</small>
  </section>
  <section><h3>Последние 7 дней</h3>
   <p>Раскладов в дневнике · {total}</p>
   {peak&&<p>Чаще всего · {peak.title} ({peak.total})</p>}
   {access?.plus?<>{weekly.map(x=><p key={x.spread_id}>{x.title} · {Math.round(x.total*100/total)}%</p>)}<p>Заметок · {weekly.reduce((s,x)=>s+x.notes,0)}. Как изменился твой взгляд на главный вопрос недели?</p></>:<button onClick={()=>navigate('offers')}>Подробный обзор с Mystic Plus</button>}
  </section>
  <section><h3>Рубашка карт</h3><div style={{width:68,color:palette}}><CardBack/></div>
   {['Золото','Аметист','Бирюза'].map((name,i)=><button key={name} disabled={i>0&&!allowed('u_deck')} onClick={()=>choose(['','#caa0ff','#71e6d5'][i])}>{name}</button>)}
   {!allowed('u_deck')&&buy('u_deck','Открыть обе палитры')}
  </section>
  <p>В Mystic Plus включены палитры, нумерология, расширенные транзиты, PDF и полный обзор недели.</p>
  <button onClick={()=>navigate('astro')}>Транзиты и соляр в натальной карте</button>
 </main>
}
