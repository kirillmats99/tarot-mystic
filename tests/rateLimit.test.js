import test from 'node:test';
import assert from 'node:assert/strict';
import { createRateLimiter } from '../server/rateLimit.js';
test('allows up to the configured request count in a window',()=>{
 const limiter=createRateLimiter({limit:2,windowMs:1000});
 assert.equal(limiter.consume('user-1',100).allowed,true);
 assert.equal(limiter.consume('user-1',200).allowed,true);
 const blocked=limiter.consume('user-1',300);
 assert.equal(blocked.allowed,false); assert.equal(blocked.retryAfterMs,800);
});
test('separates users and resets after the window',()=>{
 const limiter=createRateLimiter({limit:1,windowMs:500});
 assert.equal(limiter.consume('a',100).allowed,true); assert.equal(limiter.consume('b',100).allowed,true);
 assert.equal(limiter.consume('a',599).allowed,false); assert.equal(limiter.consume('a',600).allowed,true);
});
