import { test } from 'node:test';
import assert from 'node:assert/strict';
import { generate, diff, type EngineInput } from './engine.ts';
const base = (o: Partial<EngineInput> = {}): EngineInput => ({
  month: '2026-12', emps: [{ id: 1, name: 'A', active: true, offType: 'FIXED', offDay: 0, prefOffDay: 0 }],
  bps: [{ id: 1, label: 'B/CS', policy: 'ALL_DAYS', minStaff: 1, rules: {} }], assigns: [{ emp: 1, bp: 1 }], unav: [], holidays: [], overrides: {}, ...o
});
test('fixed Sunday off on a 365-day process leaves a gap every Sunday', () => {
  assert.equal(generate(base()).conflicts.filter(c => c.type === 'COVERAGE_GAP').length, 4);
});
test('pending leave does not block allocation but warns', () => {
  const r = generate(base({ unav: [{ emp: 1, from: '2026-12-10', to: '2026-12-10', type: 'LEAVE', status: 'PENDING' }] }));
  assert.ok(!r.conflicts.some(c => c.date === '2026-12-10' && c.sev === 'ERROR'));
  assert.ok(r.conflicts.some(c => c.type === 'PENDING_LEAVE'));
});
test('minimum of 2 with one employee is flagged', () => {
  const r = generate(base({ bps: [{ id: 1, label: 'B/CS', policy: 'ALL_DAYS', minStaff: 2, rules: {} }] }));
  assert.ok(r.conflicts.some(c => c.type === 'INSUFFICIENT_STAFF'));
});
test('closed-Sunday policy needs no Sunday coverage', () => {
  const r = generate(base({ bps: [{ id: 1, label: 'B/CS', policy: 'EXCL_SUNDAYS_HOLIDAYS', minStaff: 1, rules: {} }] }));
  assert.equal(r.conflicts.filter(c => c.sev === 'ERROR').length, 0);
});
test('approved leave on a sole resource creates a gap that diff reports', () => {
  const b = base({ bps: [{ id: 1, label: 'B/CS', policy: 'EXCL_SUNDAYS_HOLIDAYS', minStaff: 1, rules: {} }] }), r0 = generate(b);
  const r1 = generate({ ...b, unav: [{ emp: 1, from: '2026-12-09', to: '2026-12-09', type: 'LEAVE', status: 'APPROVED' }] });
  assert.equal(diff(r0.conflicts, r1.conflicts).created.length, 1);
});
test('duplicate assignment does not inflate coverage', () => {
  const b = base({
    bps: [{
      id: 1,
      label: 'B/CS',
      policy: 'ALL_DAYS',
      minStaff: 2,
      rules: {}
    }],
    emps: [
      { id: 1, name: 'A', active: true, offType: 'FIXED', offDay: 0, prefOffDay: 0 },
      { id: 2, name: 'B', active: true, offType: 'FIXED', offDay: 0, prefOffDay: 0 }
    ],
    assigns: [
      { emp: 1, bp: 1 },
      { emp: 1, bp: 1 },
      { emp: 2, bp: 1 }
    ]
  });

  const result = generate(b);

  assert.equal(
    result.coverage['1|2026-12-01'].working,
    2
  );
});