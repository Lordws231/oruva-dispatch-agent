'use strict';

// Oruva Dispatch Agent — deterministic, dependency-free dispatch scoring.
// Human dispatchers make the final call; this agent ranks and explains.

const VEHICLE_CAPACITY_KG = { motorcycle: 15, car: 80, van: 300 };
const LARGE_PARCELS = new Set(['large', 'bulky', 'pallet']);

function norm(value) {
  return String(value == null ? '' : value).trim().toLowerCase();
}

function capacityOf(rider) {
  if (Number.isFinite(rider.capacityKg)) return rider.capacityKg;
  return VEHICLE_CAPACITY_KG[norm(rider.vehicle)] || 15;
}

function slaMinutesLeft(order, now) {
  const created = order.createdAt ? Date.parse(order.createdAt) : now;
  const budget = Number.isFinite(order.slaMinutes) ? order.slaMinutes : 120;
  return budget - (now - created) / 60000;
}

function scoreRider(order, rider, now = Date.now()) {
  const reasons = [];
  const weight = Number(order.weightKg) || 0;
  if (rider.available === false) reasons.push('rider unavailable');
  if (weight > capacityOf(rider)) reasons.push('parcel exceeds vehicle capacity');
  if (LARGE_PARCELS.has(norm(order.parcelSize)) && norm(rider.vehicle) === 'motorcycle') {
    reasons.push('large parcel needs a car or van');
  }
  if (reasons.length) return { riderId: rider.id, name: rider.name, eligible: false, score: null, reasons };

  let score = 100;
  if (norm(rider.zone) === norm(order.pickupZone)) { score += 20; reasons.push('same pickup zone'); }
  else { score -= 25; reasons.push('different pickup zone'); }
  const load = Number(rider.activeOrders) || 0;
  score -= load * 8;
  reasons.push(load === 0 ? 'no active orders' : load + ' active order(s)');
  if (Number.isFinite(rider.rating)) { score += rider.rating * 2; reasons.push('rating ' + rider.rating); }
  const headroom = capacityOf(rider) - weight;
  if (headroom >= 0 && headroom <= 5) { score += 5; reasons.push('tight vehicle fit'); }
  const left = slaMinutesLeft(order, now);
  if (left <= 30) { score += norm(rider.zone) === norm(order.pickupZone) ? 15 : -10; reasons.push('SLA risk: ' + Math.round(left) + ' min left'); }
  return { riderId: rider.id, name: rider.name, eligible: true, score: Math.round(score), reasons };
}

function rankRiders(order, riders, now = Date.now()) {
  return (riders || []).map((r) => scoreRider(order, r, now))
    .sort((a, b) => (b.eligible - a.eligible) || ((b.score || -999) - (a.score || -999)));
}

function assignOrder(order, riders, queue = [], now = Date.now()) {
  const ranked = rankRiders(order, riders, now);
  const best = ranked.find((r) => r.eligible);
  const left = slaMinutesLeft(order, now);
  if (best) {
    return { status: 'assigned', orderId: order.id, rider: best, ranked,
      slaMinutesLeft: Math.round(left), assignedAt: new Date(now).toISOString(),
      note: 'Human dispatcher confirms before the rider is notified.' };
  }
  const escalated = left <= 15;
  return { status: escalated ? 'escalated' : 'queued', orderId: order.id, ranked,
    queuePosition: queue.length + 1, slaMinutesLeft: Math.round(left),
    note: escalated ? 'SLA breach risk: escalate to a human dispatcher now.'
                    : 'No eligible rider yet; order queued for the next available rider.' };
}

const DEMO_RIDERS = [
  { id: 'rider-ada', name: 'Ada', zone: 'Ikeja', vehicle: 'motorcycle', available: true, activeOrders: 0, rating: 4.9 },
  { id: 'rider-bola', name: 'Bola', zone: 'Yaba', vehicle: 'car', available: true, activeOrders: 1, rating: 4.7 },
  { id: 'rider-chidi', name: 'Chidi', zone: 'Ikeja', vehicle: 'van', available: false, activeOrders: 0, rating: 4.8 }
];

module.exports = { scoreRider, rankRiders, assignOrder, slaMinutesLeft, DEMO_RIDERS };
