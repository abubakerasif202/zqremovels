import assert from 'node:assert/strict';
import test from 'node:test';
import { DRAFT_KEY, readDraft, writeDraft } from '../site-src/data/move-draft.mjs';
import {
  addBriefToNotes, CLEARANCE_NOTES_LIMIT, consumeBrief, OFFICE_BRIEF_LIMIT,
  pendingBrief, readPlannerDraft, stageBrief,
} from '../site-src/resources/brief-transfer.mjs';
import { buildOfficeBrief, render as renderOffice } from '../site-src/resources/office.mjs';
import { buildClearanceBrief, render as renderClearance } from '../site-src/resources/clearance.mjs';
import { buildDownsizingBrief, render as renderDownsizing } from '../site-src/resources/downsizing.mjs';

function memoryStorage() {
  const values = new Map();
  return {
    getItem: key => values.get(key) ?? null,
    setItem: (key, value) => values.set(key, value),
    removeItem: key => values.delete(key),
  };
}

test('office brief handles blanks, invalid quantities, scheduling, and restart priorities', () => {
  assert.equal(buildOfficeBrief({}), '');
  assert.equal(buildOfficeBrief({ desks: -1, chairs: '7.25', computers: '1e2', staffDate: '2026-02-30', lift: '__proto__' }), '');
  const brief = buildOfficeBrief({
    workstations: 45, desks: '31', monitors: 62, cabinets: '10', lift: 'check', dock: 'confirmed',
    staffDate: '2028-02-29', staffSequence: 'Move dispatch last', restart: 'Restore phone queue first',
  });
  assert.match(brief, /^Office relocation brief: Workstations: 45, Desks: 31, Monitors: 62, Filing cabinets: 10/);
  assert.match(brief, /Lift: Still to confirm; Loading dock: Confirmed/);
  assert.match(brief, /Staff move date to discuss: 2028-02-29/);
  assert.match(brief, /Business restart requirements: Restore phone queue first/);
});

test('a complete office brief stays within budget without chopping its last detail', () => {
  const counts = Object.fromEntries(['workstations', 'desks', 'chairs', 'computers', 'monitors', 'cabinets', 'meetingTables'].map(key => [key, '1000']));
  const text = 'Long description '.repeat(4).slice(0, 58);
  const fields = Object.fromEntries(['staffSequence', 'downtime', 'restart', 'equipmentPacking', 'meetingInventory'].map(key => [key, text]));
  const brief = buildOfficeBrief({ ...counts, ...fields, lift: 'check', dock: 'check', staffDate: '2099-12-31' });
  assert.ok(brief.length <= OFFICE_BRIEF_LIMIT);
  assert.ok(brief.endsWith(`Meeting-room items: ${text.trim()}`));
});

test('clearance classifies retained, relocated and assessed items without quoting a price', () => {
  assert.equal(buildClearanceBrief({ scope: 'toString', size: 'constructor', handover: '2026-02-29' }), '');
  const brief = buildClearanceBrief({
    scope: 'partial', size: 'larger', living: 'Two armchairs', outdoor: 'Empty garden shed',
    retain: 'Family album', relocate: 'Original mirror', disposal: 'Damaged shelf', access: 'Shared driveway',
    handover: '2027-01-14',
  });
  assert.match(brief, /Scope: Selected rooms or items/);
  assert.match(brief, /Garage, shed or outdoor areas: Empty garden shed/);
  assert.match(brief, /Retain: Family album; Relocate separately: Original mirror; Assess for disposal: Damaged shelf/);
  assert.match(brief, /Property handover: 2027-01-14, to discuss$/);
  assert.doesNotMatch(brief, /\$|fixed price|available/);
  const rooms = Object.fromEntries(['living', 'sleeping', 'kitchen', 'outdoor'].map(key => [key, 'A'.repeat(68)]));
  const notes = Object.fromEntries(['retain', 'relocate', 'disposal', 'access'].map(key => [key, 'A'.repeat(56)]));
  const full = buildClearanceBrief({ ...rooms, ...notes, scope: 'partial', size: 'larger', handover: '2099-12-31' });
  assert.ok(full.length <= CLEARANCE_NOTES_LIMIT);
  assert.ok(full.endsWith('Property handover: 2099-12-31, to discuss'));
});

test('downsizing defaults unknown decisions to hold and separates completed from remaining checks', () => {
  assert.equal(buildDownsizingBrief({}), '');
  const brief = buildDownsizingBrief({
    item1: 'Cabinet', decision1: 'constructor', item2: 'Coat rack', decision2: 'donate',
    item3: 'Lounge chair', decision3: 'keep', dimensions: 'on',
  });
  assert.match(brief, /Cabinet — Hold until a decision is agreed/);
  assert.match(brief, /Coat rack — Offer for donation, subject to acceptance/);
  assert.match(brief, /Lounge chair — Keep in place/);
  assert.match(brief, /Completed: Measure doorways and destination space/);
  assert.match(brief, /Still to check: Label items by decision and destination/);
});

test('pending transfers are isolated by planner and never replace move drafts or existing notes', () => {
  const storage = memoryStorage();
  writeDraft(storage, { pickup: 'Salisbury', scope: 'interstate', package: 'large3' });
  const original = storage.getItem(DRAFT_KEY);
  assert.equal(stageBrief(storage, 'office', 'Office relocation brief: Desks: 31'), true);
  assert.equal(stageBrief(storage, 'clearance', 'Clearance assessment brief: Retain: Cabinet'), true);
  assert.equal(consumeBrief(storage, 'office', 'Existing notes.', 20).status, 'full');
  assert.equal(pendingBrief(storage, 'office'), 'Office relocation brief: Desks: 31');
  assert.deepEqual(consumeBrief(storage, 'office', 'Existing notes.  '), {
    status: 'added', value: 'Existing notes.  \n\nOffice relocation brief: Desks: 31',
  });
  assert.equal(consumeBrief(storage, 'office', '').status, 'none');
  assert.match(pendingBrief(storage, 'clearance'), /^Clearance assessment brief:/);
  assert.equal(storage.getItem(DRAFT_KEY), original);
  assert.equal(readDraft(storage).scope, 'interstate');
  assert.equal(addBriefToNotes('Same briefing', 'Same briefing', 20), 'Same briefing');
});

test('storage corruption, blocked storage and oversized pending data fail closed', () => {
  const storage = memoryStorage();
  storage.setItem('zq-office-planner-fields-v1', '{"desks":"3"}');
  assert.deepEqual(readPlannerDraft(storage, 'office'), { desks: '3' });
  assert.deepEqual(readPlannerDraft(storage, 'clearance'), {});
  storage.setItem('zq-office-planner-fields-v1', '{broken');
  assert.deepEqual(readPlannerDraft(storage, 'office'), {});
  storage.setItem('zq-office-planner-fields-v1', '[]');
  assert.deepEqual(readPlannerDraft(storage, 'office'), {});
  assert.deepEqual(readPlannerDraft(undefined, 'office'), {});
  assert.equal(stageBrief(undefined, 'clearance', 'Details'), false);
  assert.equal(stageBrief(storage, 'unknown', 'Details'), false);
  assert.equal(stageBrief(storage, 'clearance', 'A'.repeat(CLEARANCE_NOTES_LIMIT + 1)), false);
  storage.setItem('zq-office-planner-brief-v1', 'A'.repeat(OFFICE_BRIEF_LIMIT + 1));
  assert.equal(pendingBrief(storage, 'office'), '');
  assert.deepEqual(consumeBrief(undefined, 'office', 'Kept'), { status: 'none', value: 'Kept' });
});

test('brief markup keeps non-JavaScript journeys and makes printing/transfer opt-in', () => {
  for (const render of [renderOffice, renderClearance, renderDownsizing]) {
    const html = render();
    assert.match(html, /<form data-planning-form hidden>/);
    assert.match(html, /data-print-brief type="button"/);
    assert.match(html, /type="reset"/);
    assert.doesNotMatch(html, /<form[^>]*action=/);
  }
  assert.match(renderOffice(), /data-send-brief type="button"/);
  assert.match(renderClearance(), /data-send-brief type="button"/);
  assert.doesNotMatch(renderDownsizing(), /data-send-brief/);
});
