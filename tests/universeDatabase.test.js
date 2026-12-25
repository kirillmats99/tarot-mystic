import test from 'node:test';
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {mkdtempSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';

test('isolated PostgreSQL: payment retries, concurrent gift claims and attribution',async t=>{
  let bin;
  try {bin=execFileSync('pg_config',['--bindir'],{encoding:'utf8'}).trim()}
  catch{if(process.env.GITHUB_ACTIONS)throw Error('Missing PostgreSQL binaries');return t.skip('Requires local PostgreSQL')}
  const dir=mkdtempSync(join(tmpdir(),'lunora-'));
  const data=join(dir,'pg');
  const pg=(name,...args)=>execFileSync(join(bin,name),args,{stdio:'inherit'});
  t.after(()=>rmSync(dir,{recursive:true,force:true}));
  pg('initdb','-D',data,'-U','tester','-A','trust','--no-sync');
  pg('pg_ctl','-D',data,'-l',join(dir,'log'),'-o',"-c listen_addresses='' -k "+dir,'-w','start');
  try{
    process.env.DATABASE_URL='postgresql://tester@localhost/postgres?host='+encodeURIComponent(dir);
    process.env.NODE_ENV='test';
    const {initializeDatabase,saveTelegramUser,pool}=await import('../server/db.js');
    try{
      const {handleSuccessfulPayment}=await import('../server/payments.js');
      const {track,redeem,report}=await import('../server/universe.js');
      await initializeDatabase();
      await initializeDatabase();
      for(const id of [1,2,3])await saveTelegramUser({id});
      await track(pool,1,'ad_dec',false);
      await track(pool,1,'ad_jan',true);
      for(const product of ['u_year','u_gift_year','u_gift']){
        const amount=product==='u_gift'?50:249;
        await pool.query("INSERT INTO payment_transactions(telegram_user_id,invoice_payload,amount,product_code) VALUES(1,$1,$2,$1)",[product,amount]);
        const payment={telegram_payment_charge_id:product,invoice_payload:product,currency:'XTR',total_amount:amount};
        await assert.rejects(handleSuccessfulPayment(2,payment));
        await assert.rejects(handleSuccessfulPayment(1,{...payment,total_amount:1}));
        await Promise.all([handleSuccessfulPayment(1,payment),handleSuccessfulPayment(1,payment)]);
        if(product!=='u_year'){
          const {rows:[{gift_key:key}]}=await pool.query('SELECT gift_key FROM universe_access WHERE product=$1',[product]);
          assert.equal(await redeem(pool,1,key),false);
          const results=await Promise.all([redeem(pool,2,key),redeem(pool,3,key)]);
          assert.equal(results.filter(Boolean).length,1);
        }
      }
      const {rows}=await pool.query(report);
      assert.equal(rows[0].channel,'dec');
      assert.equal(rows[0].stars,548);
      assert.equal(rows[0].opens,1);
      assert.equal(rows[0].readers,1);
      assert.equal((await pool.query('SELECT * FROM readings')).rowCount,2);
      assert.equal((await pool.query('SELECT sum(balance)::int AS credits FROM user_credits WHERE telegram_user_id IN (2,3)')).rows[0].credits,1);
    }finally{await pool.end()}
  }finally{pg('pg_ctl','-D',data,'-m','fast','-w','stop')}
});
