import {randomInt, randomUUID} from 'node:crypto';
import {deck, cardArt, CARD_ASSET_BASE} from '../src/deck.js';
import {annualReadingSlots} from '../src/annualReading.js';

export function annualCards() {
  const available = deck.slice();
  const prompts = [
    'Какой проект стоит начать с малого?', 'Как выразить близким свою поддержку?',
    'Что поможет освоить новый навык?', 'Какую привычку стоит пересмотреть?',
    'Как распределить время между работой и отдыхом?', 'Какие расходы хочется проверить?',
    'Где можно попросить о помощи?', 'Чему хочется посвятить свободное время?',
    'Какой рабочий результат важен лично тебе?', 'Какие границы стоит обсудить?',
    'Что пора завершить?', 'Какое открытие хочется взять с собой дальше?',
    'Что объединяет эти месяцы и какой шаг зависит от тебя?'
  ];
  return annualReadingSlots().map(({label},position)=>{
    const [[name,en,,image]]=available.splice(randomInt(available.length),1);
    return {name,en,image:CARD_ASSET_BASE+(image||cardArt[name]),position,positionLabel:label,positionPrompt:prompts[position]};
  });
}

export async function grantPurchase(client,order) {
  const code=order.product_code;
  if (!code.startsWith('u_')) return;
  const gift=code.startsWith('u_gift');
  await client.query('INSERT INTO universe_access(payment_id,owner_id,product,gift_key) VALUES($1,$2,$3,$4)',
    [order.id,order.telegram_user_id,code,gift?randomUUID():null]);
  if(code==='u_year') await deliverYear(client,order.telegram_user_id,order.amount);
}

async function deliverYear(client,id,amount){
  await client.query(`INSERT INTO readings(telegram_user_id,spread_id,title,tier_stars,cards)
    VALUES($1,'annual','Твой 2027 год',$2,$3::jsonb)`,[id,amount,JSON.stringify(annualCards())]);
}

export async function redeem(pool,id,key){
  if(typeof key!=='string'||!/^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/i.test(key)) return false;
  const c=await pool.connect();
  try{
    await c.query('BEGIN');
    const {rows:[gift]}=await c.query(`UPDATE universe_access SET recipient=$1
      WHERE gift_key=$2 AND recipient IS NULL AND owner_id<>$1 RETURNING product`,[id,key]);
    if(!gift){await c.query('ROLLBACK');return false}
    if(gift.product==='u_gift_year') await deliverYear(c,id,249);
    else await c.query(`INSERT INTO user_credits(telegram_user_id,balance) VALUES($1,1)
      ON CONFLICT(telegram_user_id) DO UPDATE SET balance=user_credits.balance+1`,[id]);
    await c.query('COMMIT');
    return true;
  }catch(e){await c.query('ROLLBACK');throw e}
  finally{c.release()}
}

export async function track(pool,id,source,opened){
  if(!pool)return;
  const campaign=/^ad_([a-zA-Z0-9_-]{1,48})$/.exec(source||'')?.[1];
  if(campaign) await pool.query('INSERT INTO acquisition(uid,channel) VALUES($1,$2) ON CONFLICT DO NOTHING',[id,campaign]);
  if(opened) await pool.query('UPDATE acquisition SET opened=true WHERE uid=$1 AND NOT opened',[id]);
}

export const report=`SELECT channel,count(*)::int AS users,count(*) FILTER(WHERE opened)::int AS opens,
 count(*) FILTER(WHERE EXISTS(SELECT 1 FROM readings r WHERE r.telegram_user_id=a.uid AND r.created_at>=a.since))::int AS readers,
 count(*) FILTER(WHERE sales>0)::int AS buyers, sum(sales)::int AS stars,
 count(*) FILTER(WHERE annual>0)::int AS annual_buyers,sum(annual)::int AS annual_stars
 FROM acquisition a CROSS JOIN LATERAL (
 SELECT coalesce(sum(amount),0) sales,coalesce(sum(amount) FILTER(WHERE product_code IN ('u_year','u_gift_year')),0) annual
 FROM payment_transactions WHERE telegram_user_id=a.uid AND status='paid' AND paid_at>=a.since
 ) p GROUP BY channel ORDER BY stars DESC`;
