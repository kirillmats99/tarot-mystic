import test from 'node:test';
import assert from 'node:assert/strict';
import { isValidPngImage, STORY_IMAGE_MAX_BYTES, STORY_IMAGE_TTL_MS } from '../server/storyMedia.js';

test('accepts a PNG signature and rejects non-PNG or truncated content', () => {
  const valid = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0x00]);
  assert.equal(isValidPngImage(valid), true);
  assert.equal(isValidPngImage(Buffer.from('not a png')), false);
  assert.equal(isValidPngImage(valid.subarray(0, 7)), false);
  assert.equal(isValidPngImage(null), false);
  assert.equal(isValidPngImage('image/png'), false);
});

test('story media limits remain bounded and short-lived', () => {
  assert.equal(STORY_IMAGE_MAX_BYTES, 5 * 1024 * 1024);
  assert.equal(STORY_IMAGE_TTL_MS, 15 * 60 * 1000);
});
