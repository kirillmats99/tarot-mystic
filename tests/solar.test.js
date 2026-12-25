import test from 'node:test';
import assert from 'node:assert/strict';
import {solarChart} from '../src/solar.js';

test('2027 solar return at zero longitude falls near March equinox',()=>{
 const {moment,moon}=solarChart({planets:[{key:'sun',longitude:0}],birthDate:'1999-03-21',
  timezone:'Europe/Moscow',latitude:55.75,longitude:37.62});
 assert.ok(Math.abs(moment-Date.parse('2027-03-20T18:00Z'))<86400000);
 assert.ok(moon.Sign.key);
});
