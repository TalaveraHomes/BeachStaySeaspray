import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtempSync, writeFileSync, readFileSync, copyFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {spawnSync} from 'node:child_process';
import {daysFromBookedDates, onRequestGet} from '../../functions/api/availability.js';

const root = new URL('../../', import.meta.url);
const script = new URL('../../scripts/sync-availability.mjs', import.meta.url);

test('sync script writes availability only and refuses an HTML challenge', () => {
  const dir = mkdtempSync(join(tmpdir(), 'booked-dates-'));
  const input = join(dir, 'raw.json');
  writeFileSync(input, JSON.stringify([
    {date:'2026-12-21', property_id:'SXRlbTo1Njk4Nw==', status:'booked', disable_check_in:true, disable_check_out:true, mlos:3, rate:135},
    {date:'2026-12-22', property_id:'SXRlbTo1Njk4Nw==', status:null, disable_check_in:false, disable_check_out:false, mlos:3, rate:135}
  ]));
  const first = spawnSync(process.execPath, [script.pathname, '--input', input, '--synced-at', '2026-12-21T14:21:00Z'], {cwd: dir, encoding:'utf8'});
  assert.equal(first.status, 0, first.stderr);
  const saved = JSON.parse(readFileSync(join(dir, 'booked-dates.json'), 'utf8'));
  assert.deepEqual(saved.booked, ['2026-12-21']);
  assert.equal(saved.syncedAt, '2026-12-21T14:21:00Z');
  assert.equal(JSON.stringify(saved).includes('rate'), false);

  const before = readFileSync(join(dir, 'booked-dates.json'), 'utf8');
  const challenge = join(dir, 'challenge.html');
  writeFileSync(challenge, '<html>challenge</html>');
  const failed = spawnSync(process.execPath, [script.pathname, '--input', challenge], {cwd: dir, encoding:'utf8'});
  assert.notEqual(failed.status, 0);
  assert.equal(readFileSync(join(dir, 'booked-dates.json'), 'utf8'), before);
});

test('availability API serves the synced booked dates without calling Seaspray', async () => {
  const data = JSON.parse(readFileSync(new URL('../../booked-dates.json', import.meta.url), 'utf8'));
  const days = daysFromBookedDates(data, '2027-01-01', '2027-01-31', '2026-12-21');
  assert.equal(days['2027-01-10'].status, 'open');
  assert.equal(days['2027-01-10'].stay, true);
  const february = daysFromBookedDates(data, '2027-02-01', '2027-02-28', '2026-12-21');
  assert.equal(february['2027-02-01'].status, 'unavailable');
  assert.equal(february['2027-02-01'].depart, true);
  assert.equal(february['2027-02-28'].stay, false);

  const response = await onRequestGet({
    request: new Request('https://beachstayseaspray.com/api/availability?month=2027-01'),
    env: {ASSETS: {fetch: async () => Response.json(data)}}
  });
  assert.equal(response.status, 200);
  const body = await response.json();
  assert.equal(body.checkedAt, '2026-12-21T14:21:00Z');
  assert.equal(body.days['2027-01-15'].stay, true);
});
