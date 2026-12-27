'use strict';
const test = require('node:test');
const assert = require('node:assert');
const { parseRequest, quoteFare, handleRequest } = require('../src/agent');

test('parses a Pidgin ride request', () => {
  const r = parseRequest('Abeg, I wan go Yaba from Ikeja');
  assert.strictEqual(r.language, 'pidgin');
  assert.strictEqual(r.from, 'Ikeja');
  assert.strictEqual(r.to, 'Yaba');
});

test('parses an English ride request', () => {
  const r = parseRequest('I need a ride from Ikeja to Yaba please');
  assert.strictEqual(r.from, 'Ikeja');
  assert.strictEqual(r.to, 'Yaba');
});

test('parses a Yoruba ride request', () => {
  const r = parseRequest('Mo fe lo Yaba lati Ikeja, jowo');
  assert.strictEqual(r.language, 'yoruba');
  assert.strictEqual(r.from, 'Ikeja');
  assert.strictEqual(r.to, 'Yaba');
});

test('quotes a fixed fare with no surge', () => {
  const q = quoteFare('Ikeja', 'Yaba');
  assert.strictEqual(q.surgeMultiplier, 1);
  assert.ok(q.fare > 0);
});

test('full dispatch matches a driver and simulates connector without env', async () => {
  const r = await handleRequest('Abeg, I wan go Yaba from Ikeja', { env: {} });
  assert.strictEqual(r.ok, true);
  assert.strictEqual(r.driver.id, 'driver-ada');
  assert.strictEqual(r.connector.mode, 'simulated');
  assert.match(r.summary, /no surge/);
});
