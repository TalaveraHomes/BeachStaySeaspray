export const PROPERTY_ID = 'SXRlbTo1Njk4Nw==';
export const PUBLIC_HOSTS = [
  'https://www.seaspraycondos.com',
  'https://seaspraycondos.rezfusion.com'
];
export const SOURCE_HEADERS = {
  Accept: 'application/json',
  'Accept-Language': 'en-US,en;q=0.9',
  Referer: 'https://www.seaspraycondos.com/vacation-rental-search/202c/',
  'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36'
};

export function datesUrl(host, start, end) {
  const url = new URL(`/wp-json/lmpm/v1/properties/${PROPERTY_ID}/dates`, host);
  url.searchParams.set('start', start);
  url.searchParams.set('end', end);
  url.searchParams.set('pms_id', PROPERTY_ID);
  return url.toString();
}

export function quoteUrl(host, arrival, departure, guests) {
  const url = new URL(`/wp-json/lmpm/v1/properties/${PROPERTY_ID}/property-items/search`, host);
  for (const [key, value] of Object.entries({
    page: 1,
    size: 50,
    exclusive: 'false',
    start: arrival,
    end: departure,
    startDate: arrival,
    endDate: departure,
    adults: guests,
    pms_id: PROPERTY_ID,
    listing_type: 1
  })) url.searchParams.set(key, value);
  return url.toString();
}

export function calendarEnd(start) {
  return `${Number(start.slice(0, 4)) + 1}-12-31`;
}

export function publicDateUrls(start, end = calendarEnd(start)) {
  return PUBLIC_HOSTS.map(host => datesUrl(host, start, end));
}

export function publicQuoteUrls(arrival, departure, guests) {
  return PUBLIC_HOSTS.map(host => quoteUrl(host, arrival, departure, guests));
}

function sleep(ms) {
  return new Promise(resolve => setTimeout(resolve, ms));
}

export async function fetchPublicPayload(urls, {timeout = 15000, startsWith = '[', rounds = 2} = {}) {
  let lastError = 'Seaspray public calendar unavailable.';
  for (let round = 1; round <= rounds; round++) {
    const results = await Promise.allSettled(urls.map(async url => {
      const response = await fetch(url, {
        headers: SOURCE_HEADERS,
        redirect: 'follow',
        signal: AbortSignal.timeout(timeout)
      });
      const text = await response.text();
      if (response.ok && text.trim().startsWith(startsWith)) return text;
      throw new Error(`HTTP ${response.status} from ${new URL(url).host}`);
    }));
    const success = results.find(result => result.status === 'fulfilled');
    if (success) return success.value;
    lastError = results.map(result => result.reason?.message || String(result.reason)).join('; ');
    if (round < rounds) await sleep(round * 800);
  }
  throw new Error(lastError);
}
