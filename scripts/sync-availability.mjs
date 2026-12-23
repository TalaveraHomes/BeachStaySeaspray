#!/usr/bin/env node
import {readFileSync, writeFileSync, existsSync} from 'node:fs';
import {resolve} from 'node:path';

const ID = 'SXRlbTo1Njk4Nw==';
const OUT = resolve('booked-dates.json');
const SOURCE_HEADERS = {
  Accept: 'application/json',
  'Accept-Language': 'en-US,en;q=0.9',
  Referer: 'https://www.seaspraycondos.com/vacation-rental-search/202c/',
  'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36'
};

function arg(name) {
  const index = process.argv.indexOf(name);
  return index >= 0 ? process.argv[index + 1] : '';
}

function chicagoToday(now = new Date()) {
  const parts = Object.fromEntries(new Intl.DateTimeFormat('en-CA', {
    timeZone: 'America/Chicago', year: 'numeric', month: '2-digit', day: '2-digit'
  }).formatToParts(now).map(({type, value}) => [type, value]));
  return `${parts.year}-${parts.month}-${parts.day}`;
}

export function sourceUrl(now = new Date()) {
  const start = chicagoToday(now);
  const end = `${Number(start.slice(0, 4)) + 1}-12-31`;
  return `https://www.seaspraycondos.com/wp-json/lmpm/v1/properties/${ID}/dates?start=${start}&end=${end}&pms_id=${ID}`;
}

function validDate(value) {
  return typeof value === 'string' && /^20\d{2}-\d{2}-\d{2}$/.test(value) && new Date(value + 'T00:00:00Z').toISOString().slice(0, 10) === value;
}

export function parseAvailability(text) {
  const trimmed = String(text || '').trim();
  if (!trimmed.startsWith('[')) throw new Error('Seaspray availability response was not a JSON array.');
  const rows = JSON.parse(trimmed);
  if (!Array.isArray(rows) || !rows.length) throw new Error('Seaspray availability response was empty.');
  const seen = new Set();
  for (const row of rows) {
    if (!row || row.property_id !== ID || !validDate(row.date) || seen.has(row.date)) {
      throw new Error('Seaspray availability response contained an invalid date record.');
    }
    if (typeof row.disable_check_in !== 'boolean' || typeof row.disable_check_out !== 'boolean') {
      throw new Error('Seaspray availability response was missing check-in rules.');
    }
    if (row.status != null && row.status !== '' && row.status !== 'booked') {
      throw new Error('Seaspray availability response contained an unknown status.');
    }
    seen.add(row.date);
  }
  return rows;
}

export function buildBookedDates(rows, syncedAt) {
  const dates = rows.map(row => row.date).sort();
  const booked = [];
  const noCheckIn = [];
  const noCheckOut = [];
  for (const row of [...rows].sort((a, b) => a.date.localeCompare(b.date))) {
    if (row.status === 'booked') booked.push(row.date);
    if (row.disable_check_in) noCheckIn.push(row.date);
    if (row.disable_check_out) noCheckOut.push(row.date);
  }
  return {
    unit: '202C',
    start: dates[0],
    end: dates[dates.length - 1],
    syncedAt,
    minimumNights: 3,
    booked,
    noCheckIn,
    noCheckOut
  };
}

function availabilityKey(data) {
  return JSON.stringify({
    unit: data.unit,
    start: data.start,
    end: data.end,
    minimumNights: data.minimumNights,
    booked: data.booked,
    noCheckIn: data.noCheckIn,
    noCheckOut: data.noCheckOut
  });
}

function sleep(ms) {
  return new Promise(resolve => setTimeout(resolve, ms));
}

async function fetchSource() {
  let lastError = 'Seaspray availability could not be fetched.';
  for (let attempt = 1; attempt <= 3; attempt++) {
    try {
      const response = await fetch(sourceUrl(), {
        headers: SOURCE_HEADERS,
        redirect: 'follow',
        signal: AbortSignal.timeout(30000)
      });
      const text = await response.text();
      if (response.ok && text.trim().startsWith('[')) return text;
      lastError = `Seaspray availability request failed with HTTP ${response.status}.`;
    } catch (error) {
      lastError = error.message || String(error);
    }
    if (attempt < 3) await sleep(attempt * 1500);
  }
  throw new Error(lastError);
}

async function readSource() {
  const input = arg('--input');
  if (input) return readFileSync(resolve(input), 'utf8');
  return fetchSource();
}

async function main() {
  const syncedAt = arg('--synced-at') || new Date().toISOString().replace(/\.\d{3}Z$/, 'Z');
  const next = buildBookedDates(parseAvailability(await readSource()), syncedAt);
  if (existsSync(OUT)) {
    const current = JSON.parse(readFileSync(OUT, 'utf8'));
    if (availabilityKey(current) === availabilityKey(next)) {
      console.log('Availability dates unchanged.');
      return;
    }
  }
  writeFileSync(OUT, JSON.stringify(next, null, 2) + '\n');
  console.log(`Wrote ${OUT} for ${next.start} through ${next.end}.`);
}

import {pathToFileURL} from 'node:url';

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  main().catch(error => {
    console.error(error.message || error);
    process.exit(1);
  });
}
