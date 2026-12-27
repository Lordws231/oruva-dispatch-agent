'use strict';
const test = require('node:test');
const assert = require('node:assert');
const { assignOrder, rankRiders, DEMO_RIDERS } = require('../src/agent');

test('assigns the best same-zone rider', () => {
  const r = assignOrder({ id: 'o1', pickupZone: 'Ikeja', weightKg: 2, parcelSize: 'small', slaMinutes: 60 }, DEMO_RIDERS);
  assert.strictEqual(r.status, 'assigned');
  assert.strictEqual(r.rider.riderId, 'rider-ada');
});

test('large parcel is not assigned to a motorcycle', () => {
  const ranked = rankRiders({ id: 'o2', pickupZone: 'Ikeja', weightKg: 40, parcelSize: 'large', slaMinutes: 60 }, DEMO_RIDERS);
  assert.strictEqual(ranked.find((x) => x.riderId === 'rider-ada').eligible, false);
});

test('queues when no rider is eligible', () => {
  const r = assignOrder({ id: 'o3', pickupZone: 'Ikeja', weightKg: 2, slaMinutes: 120 },
    [{ id: 'x', name: 'X', zone: 'Ikeja', vehicle: 'car', available: false }]);
  assert.strictEqual(r.status, 'queued');
});

test('escalates when SLA is at risk and nobody is eligible', () => {
  const r = assignOrder({ id: 'o4', pickupZone: 'Ikeja', weightKg: 2, slaMinutes: 10 },
    [{ id: 'x', name: 'X', zone: 'Ikeja', vehicle: 'car', available: false }]);
  assert.strictEqual(r.status, 'escalated');
});
