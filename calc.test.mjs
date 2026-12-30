import test from 'node:test';
import assert from 'node:assert/strict';
import * as c from './calc.js';
const near = (a, b, d = 0.05) => assert.ok(Math.abs(a - b) <= d, `${a} != ${b}`);

test('смена и штат на обычный день', () => {
  assert.equal(c.needOnShift(48), 7);
  assert.equal(c.baseStaff(7, 5), 10);
  assert.equal(c.withReserve(10), 12);
  assert.equal(c.baseStaff(7, 6), 9);
  assert.equal(c.withReserve(9), 11);
});
test('дни запуска', () => {
  near(c.workHours(420), 114.5);
  assert.equal(c.needOnShift(c.workHours(420)), 17);
  assert.equal(c.needOnShift(c.workHours(690)), 27);
});
test('статусы', () => {
  assert.equal(c.load(6, 48).status, 'deficit');
  assert.equal(c.load(7, 48).status, 'balance');
  assert.equal(c.load(8, 48).status, 'balance');
  assert.equal(c.load(9, 48).status, 'reserve');
});
test('сверка с заданием', () => {
  near(c.perHotLead(c.MONTHS.aug), 9.8);
  near(c.teamActiveHours(), 57.04);
  near(c.eveningPerHour(c.MONTHS.aug), 28.2);
});
test('подрядчик, предел смены и вечер', () => {
  assert.equal(c.capacity(7), 179);
  assert.equal(c.capacity(12), 308);
  near(c.WORK_HOURS / c.teamActiveHours(), 0.8415, 0.001);
  assert.ok(c.TEAM.onShift >= c.needOnShift(c.WORK_HOURS));
  assert.ok(c.TEAM.staff < c.needOnShift(c.workHours(c.LAUNCH.avg)));
  assert.ok(7 + c.TEAM.staff >= c.needOnShift(c.workHours(c.LAUNCH.avg)));
  assert.equal(c.needOnShift(c.workHours(c.LAUNCH.peak)) - 7 - c.TEAM.staff, 8);
  near(c.eveningContacts(c.MONTHS.aug), 113, 0.5);
  near(7 * c.EVENING.hours * 60 / c.eveningContacts(c.MONTHS.aug), 14.9, 0.1);
});
