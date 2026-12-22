import test from 'node:test';
import assert from 'node:assert/strict';
import { angularDistance, buildNatalTransitForecast, matchMajorAspect } from '../src/horoscopeTransits.js';

test('measures shortest angular distance across the 0/360 boundary', () => {
  assert.equal(angularDistance(359, 1), 2);
  assert.equal(angularDistance(10, 190), 180);
  assert.equal(angularDistance(Number.NaN, 0), null);
});

test('matches only supported major aspects inside their configured orb', () => {
  assert.equal(matchMajorAspect(1).key, 'conjunction');
  assert.equal(matchMajorAspect(89).key, 'square');
  assert.equal(matchMajorAspect(40), null);
});

test('builds a sampled personal transit report from a saved natal chart', () => {
  const chart = {
    latitude: 52.3676,
    longitude: 4.9041,
    timeUnknown: false,
    planets: [
      { key: 'sun', longitude: 270 },
      { key: 'moon', longitude: 110 },
      { key: 'mercury', longitude: 15 },
      { key: 'venus', longitude: 45 },
      { key: 'mars', longitude: 210 },
    ],
  };
  const report = buildNatalTransitForecast(chart, 'week', new Date(2026, 11, 22, 12));
  assert.equal(report.period, 'week');
  assert.equal(report.sampleCount, 7);
  assert.equal(report.sampledAt, 'local-noon');
  assert.ok(Array.isArray(report.aspects));
  assert.ok(report.aspects.length <= 8);
  assert.ok(report.aspects.every(item => Number.isFinite(item.bestOrb) && item.count >= 1));
});
