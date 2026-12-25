import test from 'node:test';
import assert from 'node:assert/strict';
import {annualCards,grantPurchase,redeem,track} from '../server/universe.js';
import {numbers,solarReturn} from '../src/universe.js';

test('annual cards have unique artwork and prompts',()=>{
 const cards=annualCards();
 assert.equal(new Set(cards.map(c=>c.name)).size,13);
 assert.ok(cards.every(c=>c.positionPrompt&&c.image.endsWith('.jpg')));
});
test('numbers validate civil dates',()=>{
 assert.deepEqual(numbers('2000-02-29',2027),[6,2,6]);
 assert.equal(numbers('2025-02-29'),null);
});
test('solar longitude crosses Aries',()=>{
 const center=Date.parse('2027-03-21T12:00Z');
 const time=solarReturn('1990-03-21',2027,0,d=>(360+(d-center)/86400000)%360);
 assert.ok(Math.abs(time-center)<=60000);
});
test('gift creation does not give a reading to the buyer',async()=>{
 const calls=[];
 await grantPurchase({query:(...args)=>calls.push(args)},{id:4,telegram_user_id:3,product_code:'u_gift_year'});
 assert.equal(calls.length,1);
 assert.match(calls[0][1][3],/^[a-f0-9-]{36}$/);
});
test('invalid gift is rejected before connecting and used gift rolls back',async()=>{
 const calls=[];
 const pool={connect:async()=>({query:async sql=>{calls.push(sql);return {rows:[]}},release(){}})};
 assert.equal(await redeem(pool,1,'bad'),false);
 assert.equal(calls.length,0);
 assert.equal(await redeem(pool,1,'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa'),false);
 assert.equal(calls.at(-1),'ROLLBACK');
});
test('ignore referral codes and isolate campaign names',async()=>{
 const calls=[];
 const pool={query:(...args)=>calls.push(args)};
 await track(pool,1,'ref_123',false);
 await track(pool,2,'ad_winter',true);
 assert.equal(calls.length,2);
 assert.deepEqual(calls[0][1],[2,'winter']);
});

test('PDF references valid page objects and binary streams',async()=>{
 const {makePdf}=await import('../src/readingPdf.js');
 const pdf=makePdf([new Uint8Array([0xff,0]),new Uint8Array([255,0,254])]);
 const raw=Buffer.from(await pdf.arrayBuffer()).toString('latin1');
 assert.equal(pdf.type,'application/pdf');
 assert.match(raw,/Count 2/);
 const split=Number(raw.match(/startxref\n(\d+)/)[1]);
 assert.equal(raw.slice(split,split+4),'xref');
 raw.slice(split).split('\n').slice(3,11).forEach((row,i)=>{
  assert.ok(raw.slice(Number(row.slice(0,10))).startsWith((i+1)+' 0 obj'));
 });
});
