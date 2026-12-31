#!/usr/bin/env node
import {readFileSync, writeFileSync, existsSync} from 'node:fs';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import {
  PROPERTY_ID as ID,
  SOURCE_HEADERS,
  calendarEnd,
  fetchPublicPayload,
  publicDateUrls
} from '../seaspray-public.js';

const OUT = resolve('booked-dates.json');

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
  return publicDateUrls(start, calendarEnd(start))[0];
}

export function sourceUrls(now = new Date()) {
  const start = chicagoToday(now);
  return publicDateUrls(start, calendarEnd(start));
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

async function launchBrowser(chromium) {
  const options = {headless: true, args: ['--disable-blink-features=AutomationControlled']};
  try {
    return await chromium.launch({...options, channel: 'chrome'});
  } catch {
    return await chromium.launch(options);
  }
}

export async function fetchWithBrowser(urls) {
  const {chromium} = await import('playwright');
  const browser = await launchBrowser(chromium);
  try {
    const page = await browser.newPage({userAgent: SOURCE_HEADERS['User-Agent']});
    await page.goto('https://www.seaspraycondos.com/vacation-rental-search/202c/', {
      waitUntil: 'domcontentloaded',
      timeout: 60000
    });
    for (let i = 0; i < 20 && /just a moment/i.test(await page.title()); i++) {
      await page.waitForTimeout(1500);
    }
    let lastError = 'Browser calendar fetch failed.';
    for (const url of urls) {
      try {
        const text = await page.evaluate(async ({source, accept}) => {
          const response = await fetch(source, {headers: {Accept: accept}});
          return await response.text();
        }, {source: url, accept: 'application/json'});
        if (String(text || '').trim().startsWith('[')) return text;
        lastError = 'Browser calendar response was not a JSON array.';
      } catch (error) {
        lastError = error.message || String(error);
      }
      try {
        const response = await page.goto(url, {waitUntil: 'domcontentloaded', timeout: 30000});
        const text = await response.text();
        if (String(text || '').trim().startsWith('[')) return text;
      } catch (error) {
        lastError = error.message || String(error);
      }
    }
    throw new Error(lastError);
  } finally {
    await browser.close();
  }
}

async function fetchSource() {
  const urls = sourceUrls();
  try {
    return await fetchPublicPayload(urls, {timeout: 20000, startsWith: '[', rounds: 3});
  } catch (error) {
    if (!process.argv.includes('--browser')) throw error;
    return fetchWithBrowser(urls);
  }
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

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  main().catch(error => {
    console.error(error.message || error);
    process.exit(1);
  });
}
