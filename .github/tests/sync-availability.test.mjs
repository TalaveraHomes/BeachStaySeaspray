import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtempSync, writeFileSync, readFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {spawnSync} from 'node:child_process';
import {daysFromBookedDates, onRequestGet} from '../../functions/api/availability.js';
import {fetchPublicPayload, publicDateUrls, PUBLIC_HOSTS} from '../../seaspray-public.js';
import {sourceUrls} from '../../scripts/sync-availability.mjs';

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

test('public calendar URLs include the visitor site and the unblocked Rezfusion origin', () => {
  const urls = sourceUrls(new Date('2026-12-24T12:00:00Z'));
  assert.equal(urls.length, 2);
  assert.match(urls[0], /^https:\/\/www\.seaspraycondos\.com\/wp-json\/lmpm\/v1\/properties\//);
  assert.match(urls[1], /^https:\/\/seaspraycondos\.rezfusion\.com\/wp-json\/lmpm\/v1\/properties\//);
  assert.deepEqual(PUBLIC_HOSTS, ['https://www.seaspraycondos.com', 'https://seaspraycondos.rezfusion.com']);
  assert.equal(publicDateUrls('2026-12-24', '2027-12-31').length, 2);
});

test('public fetch uses the Rezfusion calendar when the custom domain is challenged', async () => {
  const originalFetch = globalThis.fetch;
  globalThis.fetch = async url => {
    if (String(url).includes('www.seaspraycondos.com')) return new Response('<html>challenge</html>', {status: 403});
    if (String(url).includes('seaspraycondos.rezfusion.com')) {
      return Response.json([{date:'2027-06-01', property_id:'SXRlbTo1Njk4Nw==', disable_check_in:false, disable_check_out:false}]);
    }
    throw new Error('unexpected fetch ' + url);
  };
  try {
    const text = await fetchPublicPayload(publicDateUrls('2026-12-24', '2027-12-31'), {timeout: 1000, rounds: 1});
    assert.equal(JSON.parse(text)[0].date, '2027-06-01');
  } finally {
    globalThis.fetch = originalFetch;
  }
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
  const june = daysFromBookedDates(data, '2027-06-01', '2027-06-30', '2026-12-23');
  assert.equal(june['2027-06-01'].status, 'open');
  assert.equal(june['2027-06-15'].stay, true);
  assert.equal(june['2027-06-30'].arrive, true);
  assert.equal(data.booked.includes('2027-06-01'), false);

  const response = await onRequestGet({
    request: new Request('https://beachstayseaspray.com/api/availability?month=2027-01'),
    env: {AVAILABILITY_LIVE: 'false', ASSETS: {fetch: async () => Response.json(data)}}
  });
  assert.equal(response.status, 200);
  assert.equal(response.headers.get('Cache-Control'), 'no-store');
  const body = await response.json();
  assert.equal(body.checkedAt, data.syncedAt);
  assert.equal(body.live, false);
  assert.equal(body.days['2027-01-15'].stay, true);
});

test('availability API prefers a live Seaspray calendar and falls back to the snapshot', async () => {
  const snapshot = JSON.parse(readFileSync(new URL('../../booked-dates.json', import.meta.url), 'utf8'));
  const liveRows = [
    {date:'2027-06-01', property_id:'SXRlbTo1Njk4Nw==', disable_check_in:false, disable_check_out:false},
    {date:'2027-06-02', property_id:'SXRlbTo1Njk4Nw==', disable_check_in:false, disable_check_out:false}
  ];
  const originalFetch = globalThis.fetch;
  globalThis.fetch = async url => {
    if (String(url).includes('/wp-json/lmpm/v1/properties/')) return Response.json(liveRows);
    throw new Error('unexpected fetch ' + url);
  };
  try {
    const live = await onRequestGet({
      request: new Request('https://beachstayseaspray.com/api/availability?month=2027-06'),
      env: {ASSETS: {fetch: async () => Response.json(snapshot)}}
    });
    assert.equal(live.status, 200);
    assert.equal(live.headers.get('Cache-Control'), 'no-store');
    const liveBody = await live.json();
    assert.equal(liveBody.live, true);
    assert.equal(liveBody.days['2027-06-01'].stay, true);
  } finally {
    globalThis.fetch = originalFetch;
  }

  globalThis.fetch = async url => {
    if (String(url).includes('www.seaspraycondos.com')) return new Response('<html>challenge</html>', {status: 403});
    if (String(url).includes('seaspraycondos.rezfusion.com')) return Response.json(liveRows);
    throw new Error('unexpected fetch ' + url);
  };
  try {
    const live = await onRequestGet({
      request: new Request('https://beachstayseaspray.com/api/availability?month=2027-06'),
      env: {ASSETS: {fetch: async () => Response.json(snapshot)}}
    });
    const liveBody = await live.json();
    assert.equal(liveBody.live, true);
    assert.equal(liveBody.days['2027-06-01'].stay, true);
  } finally {
    globalThis.fetch = originalFetch;
  }

  globalThis.fetch = async () => new Response('<html>challenge</html>', {status: 403});
  try {
    const fallback = await onRequestGet({
      request: new Request('https://beachstayseaspray.com/api/availability?month=2027-06'),
      env: {ASSETS: {fetch: async () => Response.json(snapshot)}}
    });
    assert.equal(fallback.status, 200);
    assert.equal(fallback.headers.get('Cache-Control'), 'no-store');
    const fallbackBody = await fallback.json();
    assert.equal(fallbackBody.live, false);
    assert.equal(fallbackBody.checkedAt, snapshot.syncedAt);
    assert.equal(fallbackBody.days['2027-06-15'].stay, true);
  } finally {
    globalThis.fetch = originalFetch;
  }
});
