import test from 'node:test';
import assert from 'node:assert/strict';
import { normalizePeopleProfiles } from '../server/people.js';
const valid = { id:'person-1', name:'Анна', relation:'Друг', birthDate:'1995-05-12', birthTime:'', unknownTime:true, location:{name:'Tallinn',displayName:'Tallinn, Estonia',latitude:59.437,longitude:24.7536} };
test('normalizes valid private profiles and strips unknown fields',()=>assert.deepEqual(normalizePeopleProfiles([{...valid,secret:'discard'}]),[{...valid,updatedAt:null}]));
test('rejects duplicate ids, future dates, invalid coordinates and more than 30 profiles',()=>{
 assert.throws(()=>normalizePeopleProfiles([valid,valid]),/уникальный идентификатор/i);
 assert.throws(()=>normalizePeopleProfiles([{...valid,birthDate:'2999-01-01'}]),/дату рождения/i);
 assert.throws(()=>normalizePeopleProfiles([{...valid,location:{...valid.location,latitude:120}}]),/город/i);
 assert.throws(()=>normalizePeopleProfiles(Array.from({length:31},(_,i)=>({...valid,id:'p'+i}))),/30 профилей/i);
});
test('requires a valid time when the unknown-time flag is false',()=>assert.throws(()=>normalizePeopleProfiles([{...valid,unknownTime:false,birthTime:'25:99'}]),/время рождения/i));
