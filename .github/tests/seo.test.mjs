import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';

const read = name => readFileSync(new URL('../../' + name, import.meta.url), 'utf8');
const pages = {
  'index.html': {
    title: 'Beachfront Condo on Okaloosa Island | BeachStay Seaspray 202C',
    canonical: 'https://beachstayseaspray.com/'
  },
  'guest-guide.html': {
    title: 'Guest Guide for Seaspray 202C | BeachStay Seaspray',
    canonical: 'https://beachstayseaspray.com/guest-guide'
  },
  'availability.html': {
    title: 'Check Availability | BeachStay Seaspray 202C',
    canonical: 'https://beachstayseaspray.com/availability'
  },
  'property-map.html': {
    title: 'Property Map | BeachStay Seaspray 202C',
    canonical: 'https://beachstayseaspray.com/property-map'
  },
  'feedback.html': {
    title: 'Feedback &amp; Reviews | BeachStay Seaspray 202C',
    canonical: 'https://beachstayseaspray.com/feedback'
  },
  'guestbook.html': {
    title: 'Guest Book | BeachStay Seaspray 202C',
    canonical: 'https://beachstayseaspray.com/guestbook'
  },
  'chat.html': {
    title: 'Chat with Us | BeachStay Seaspray 202C',
    canonical: 'https://beachstayseaspray.com/chat'
  },
  '404.html': {
    title: 'Page not found | BeachStay Seaspray 202C',
    canonical: 'https://beachstayseaspray.com/404.html'
  }
};

test('public pages have unique titles, descriptions, canonicals, and social tags', () => {
  const titles = new Set();
  for (const [file, expected] of Object.entries(pages)) {
    const html = read(file);
    assert.match(html, new RegExp('<title>' + expected.title.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '</title>'));
    assert.match(html, /<meta name="description" content="[^"]{40,}">/);
    assert.match(html, new RegExp('<link rel="canonical" href="' + expected.canonical.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '">'));
    for (const tag of ['og:title', 'og:description', 'og:url', 'og:type', 'og:image', 'twitter:card', 'twitter:title', 'twitter:description', 'twitter:image']) {
      assert.match(html, new RegExp(tag));
    }
    assert.equal((html.match(/<h1[\s>]/g) || []).length, 1, file + ' should have one h1');
    assert.match(html, /favicon\.ico\?v=3/);
    assert.match(html, /apple-touch-icon\.png\?v=3/);
    assert.match(html, /site\.webmanifest\?v=3/);
    assert.doesNotMatch(html, /favicon\.svg"/);
    titles.add(expected.title);
  }
  assert.equal(titles.size, Object.keys(pages).length);
});

test('homepage is conversion-focused and keeps guest guide off the fold', () => {
  const html = read('index.html');
  assert.match(html, /Check Dates &amp; Rates/);
  assert.match(html, /Stay as Our Guest/);
  assert.match(html, /preferred guest rates/);
  assert.match(html, /Owner Referral/);
  assert.match(html, /Private, Gated, and<br> Room to Roam/);
  assert.match(html, /Seaspray is a private, gated property with on-site security during high season\. It sits next to miles of undeveloped beach, made for endless early-morning walks, with plenty of room to spread out even on the busiest days\./);
  assert.match(html, /class="stay-glance"[\s\S]*class="stay-overview"[\s\S]*id="gallery"/);
  assert.match(html, /What guests say/);
  assert.match(html, /GUEST REVIEWS/);
  assert.doesNotMatch(html, /VERIFIED ON FACEBOOK/);
  assert.equal((html.match(/aria-label="5 out of 5 stars"/g) || []).length, 3);
  assert.equal((html.match(/★★★★★/g) || []).length, 3);
  assert.match(html, /Rejane Teixeira/);
  assert.match(html, /Perfect family beach getaway/);
  assert.match(html, /We loved our stay at this beachfront condo/);
  assert.match(html, /Gene Wurst/);
  assert.match(html, /This was a vacation where you go and relax/);
  assert.match(html, /Priscilla Giacomelli/);
  assert.match(html, /I highly recommend it—an incredible place for the beach, leisure, and relaxation/);
  assert.doesNotMatch(html, /Facebook Review|Dec 2026|Read reviews on Facebook|STENSRUDS\/reviews/);
  assert.match(html, /https:\/\/www\.facebook\.com\/STENSRUDS\//);
  assert.doesNotMatch(html, /Bryan Shreve|aggregateRating|4\.9/i);
  assert.match(html, /At Seaspray Resort/);
  assert.doesNotMatch(html, /Private Beach Access/);
  assert.match(html, /Resort Sauna/);
  assert.match(html, /Pet-Friendly · View details/);
  assert.match(html, /On-Site Laundry/);
  assert.doesNotMatch(html, /in-unit washer|in-unit dryer|washer\/dryer in the condo/i);
  assert.match(html, /on-site coin laundry/);
  assert.match(html, /href="\/guest-guide#laundry"/);
  assert.match(html, /data-pet-policy/);
  assert.match(html, /id="pet-policy-modal"/);
  assert.match(html, /pet-policy\.js\?v=1/);
  assert.doesNotMatch(html, /Gulf-view/i);
  assert.doesNotMatch(html, /10%/);
  assert.match(html, /seaspray-hero-beach-boardwalk-emerald-gulf\.webp/);
  assert.match(html, /seaspray-hero-gulf-drone\.webp/);
  assert.match(html, /hero-loop\.mp4/);
  assert.match(html, /styles\.css\?v=42/);
  assert.match(read('styles.css'), /\.stay-total-line strong\{font:700 2rem\/1 var\(--sans\);font-variant-numeric:lining-nums tabular-nums\}/);
  assert.doesNotMatch(html, /Winter Beach Getaway|January Special|January special|\$1,400|Request Jan 1–31 Stay|promo=winter-getaway|hero-promo|promo-bar/);
  assert.doesNotMatch(read('styles.css'), /promo-bar|hero-promo|winter-promo|promo-stay/);
  assert.match(html, /class="cobia-season-bar" data-cobia-promo/);
  assert.match(html, /Spring Cobia Season/);
  assert.match(html, /April &amp; May on Okaloosa Island/);
  assert.match(html, /class="cobia-season-bar"[\s\S]*href="\/availability\?month=2027-04">Check dates &amp; rates/);
  assert.match(html, /class="cobia-season-card" href="\/availability\?month=2027-04"/);
  assert.match(html, /class="stay-cta" href="\/availability">Check Dates &amp; Rates/);
  assert.match(html, /class="mast-link" href="\/availability">Dates &amp; Rates/);
  assert.match(read('availability.html'), /URLSearchParams\(location\.search/);
  assert.match(read('availability.html'), /get\('month'\)/);
  assert.match(html, /alt="Fish the spring cobia migration from Seaspray, Fort Walton Beach, April &amp; May"/);
  assert.match(html, /cobia-season-square\.webp/);
  assert.match(html, /cobia-season-portrait\.webp/);
  assert.match(html, /cobia-season-square\.jpg/);
  assert.match(html, /cobia-season-portrait\.jpg/);
  assert.doesNotMatch(html, /cobia-season[\s\S]{0,400}\$\d|%\s*off|discount/i);
  assert.match(read('styles.css'), /\.cobia-season-bar\{/);
  assert.match(read('styles.css'), /\.cobia-season-card\{/);
  assert.match(read('styles.css'), /\.cobia-season-bar\{background:#d15a32/);
  assert.match(read('styles.css'), /@media \(min-width:64rem\)\{\s*\.cobia-season-card\{position:absolute;right:\.75rem;bottom:0/);
  assert.doesNotMatch(html, /DM TO BOOK|Gulf-facing|Dec 25/i);
  assert.match(html, /hero-loop\.mp4\?v=6/);
  assert.match(html, /seaspray-hero-gulf-drone\.webp\?v=4/);
  assert.match(read('styles.css'), /\.stay-hero::after\{[^}]*#0b202873/);
  assert.match(read('styles.css'), /@media \(min-width:46\.01rem\)\{\s*\.stay-hero\{min-height:min\(64vh,36rem\)\}/);
  assert.match(read('styles.css'), /@media\(max-width:46rem\)\{\s*\.stay-hero\{min-height:min\(58svh,32rem\)\}/);
  assert.match(read('styles.css'), /\.stay-hero img,\.stay-hero video\{[^}]*object-position:center 60%/);
  assert.doesNotMatch(read('styles.css'), /#0b2028d9 100%/);
  assert.match(html, /amenity-pool\.webp/);
  assert.match(html, /amenity-picnic-deck-v2\.webp/);
  assert.match(html, /amenity-playground-v2\.webp/);
  assert.match(html, /data-full="\/images\/amenity-picnic-deck-v2\.webp"/);
  assert.match(html, /data-full="\/images\/amenity-playground-v2\.webp"/);
  assert.doesNotMatch(html, /amenity-courtyard\.webp/);
  assert.doesNotMatch(html, /amenity-beach-access\.webp/);
  assert.match(html, /seaspray-aerial-grounds-v2\.jpg/);
  assert.match(html, /width="1772" height="1856"/);
  assert.doesNotMatch(html, /seaspray-aerial-grounds\.webp/);
  assert.doesNotMatch(html, /seaspray-aerial-grounds\.jpg/);
  assert.match(html, /Courtyard lawns, pool, and Gulf beachfront/);
  assert.doesNotMatch(html, /seaspray-aerial\.webp/);
  assert.doesNotMatch(html, /Courtyard lawns, pool, and beach walkovers/);
  assert.doesNotMatch(html, /Open Courtyard Lawn/);
  assert.match(read('styles.css'), /\.stay-glance-grid\{display:grid;grid-template-columns:repeat\(3,minmax\(0,1fr\)\)/);
  assert.match(read('styles.css'), /\.amenity-cards\{display:grid;grid-template-columns:repeat\(6,minmax\(0,1fr\)\)/);
  assert.match(read('styles.css'), /\.amenity-cards article:nth-child\(n\+4\)\{grid-column:span 3\}/);
  assert.match(html, /Pet-Friendly/);
  assert.doesNotMatch(html, /Palm-Lined Courtyard/);
  assert.doesNotMatch(html, /seaspray-gulf-front-pool-and-beach\.webp/);
  assert.match(html, /seaspray-gulf-sunset-pier\.webp/);
  assert.match(html, /seaspray-202c-living-room-balcony\.webp/);
  assert.match(html, /seaspray-white-sand-beach-umbrellas\.jpg/);
  assert.match(html, /seaspray-green-canvas-beach-chairs\.jpg/);
  assert.match(html, /width="933" height="699"/);
  assert.match(html, /width="880" height="660"/);
  assert.doesNotMatch(html, /seaspray-white-sand-beach\.webp/);
  assert.match(html, /Courtyard Balcony/);
  assert.doesNotMatch(html, /Gulf-view balcony|bunk bed/i);
  const unitGallery = html.match(/id="gallery"[\s\S]*?<\/section>/)[0];
  const resortGallery = html.match(/class="stay-amenities"[\s\S]*?<\/section>/)[0];
  assert.doesNotMatch(unitGallery, /seaspray-white-sand-beach-umbrellas\.jpg|seaspray-green-canvas-beach-chairs\.jpg|seaspray-gulf-sunset-pier\.webp/);
  assert.match(resortGallery, /seaspray-white-sand-beach-umbrellas\.jpg/);
  assert.match(resortGallery, /seaspray-green-canvas-beach-chairs\.jpg/);
  assert.match(resortGallery, /seaspray-gulf-sunset-pier\.webp/);
  assert.match(read('styles.css'), /\.place-banner img\{[^}]*aspect-ratio:4\/3/);
  assert.match(read('styles.css'), /\.beach-pair\{display:grid;grid-template-columns:repeat\(2,minmax\(0,1fr\)\)/);
  const unitOrder = ['Living Room', 'Living Room to Balcony', 'Dining Area', 'Full Kitchen', 'Primary Bedroom', 'Full Bathroom', 'Second Bedroom', 'Courtyard Balcony'];
  const resortOrder = ['Courtyard lawns, pool, and Gulf beachfront', 'Picnic Deck &amp; Grills', 'Playground', 'Fitness Center (Gym)', 'Resort Sauna', 'Beachfront Pool &amp; Sun Deck', 'White-Sand Beach', 'Okaloosa Island Sunsets'];
  for (const [section, labels] of [[unitGallery, unitOrder], [resortGallery, resortOrder]]) {
    let cursor = 0;
    for (const label of labels) {
      const next = section.indexOf(label, cursor);
      assert.ok(next >= 0, label + ' should appear in gallery order');
      cursor = next + label.length;
    }
  }
  assert.match(read('property-map.html'), /src="\/seaspray-aerial\.webp"/);
  const availability = read('availability.html');
  assert.match(availability, /Stay as Our Guest/);
  assert.match(availability, /preferred guest rates/);
  assert.match(availability, /Owner Referral/);
  assert.match(availability, /front desk/);
  assert.match(availability, /Book Now/);
  assert.match(availability, /id="stay-total"[\s\S]*id="book-modal"[\s\S]*class="legend/);
  assert.doesNotMatch(availability, /First-time guest|Welcome Credit|welcome credit/i);
  assert.doesNotMatch(read('rates.js'), /welcomeCredit|First-time|Welcome Credit/);
  assert.doesNotMatch(read('rates-config.js'), /welcomeCredit/);
  assert.match(availability, /\/api\/stay-request/);
  assert.match(availability, /name="website"/);
  assert.match(availability, /Request sent\. Reference/);
  assert.doesNotMatch(availability, /mailto:/);
  assert.match(availability, /Online stay requests are not open yet/);
  assert.match(availability, /We'll confirm availability and lock in your Owner Referral rate—usually within minutes/);
  assert.doesNotMatch(availability, /Winter Beach Getaway|January Special|January special|\$1,400|Request Jan 1–31 Stay|promo=winter-getaway|winter-promo|modal-promo-badge/);
  assert.doesNotMatch(read('rates.js'), /winterGetaway|January special|Winter Beach Getaway/);
  assert.doesNotMatch(read('rates-config.js'), /winterGetaway|Winter Beach Getaway|1400/);
  assert.doesNotMatch(read('functions/api/stay-request.js'), /winterGetaway|January special|Winter Beach Getaway|1400/);
  assert.match(availability, /id="modal-total-label"/);
  assert.match(availability, /Pet-Friendly · Pet policy/);
  assert.match(availability, /Are you bringing a dog\?/);
  assert.match(availability, /name="bringingDog"/);
  assert.match(availability, /How many dogs\?/);
  assert.match(availability, /30 lbs max per dog/);
  assert.match(availability, /e\.g\., Miniature Goldendoodle/);
  assert.match(availability, /Pet Policy Details/);
  assert.match(availability, /id="pet-policy-modal"/);
  const policy = read('pet-policy.js');
  assert.match(policy, /dogs only/);
  assert.match(policy, /30 lb limit per dog/);
  assert.match(policy, /maximum of 2 dogs/);
  assert.match(policy, /\$25 \+ tax per dog, per night/);
  assert.match(policy, /\$150 fine/);
  assert.match(policy, /north-end grassy relief areas/);
  assert.match(policy, /Okaloosa County Ordinance Ch\. 16-43/);
  assert.match(policy, /fines up to \$500/);
  assert.doesNotMatch(policy, /\b0[1-9]\b/);
  assert.match(read('app.js'), /dogs only: maximum 2 dogs, with a 30 lb limit per dog/);
  assert.doesNotMatch(read('app.js'), /If bringing a pet, confirm eligibility/);
  assert.doesNotMatch(availability, /DM TO BOOK|Gulf-facing|Dec 25/i);
  assert.match(availability, /seaspraycondos\.com\/wp-json\/lmpm\/v1\/properties/);
  assert.match(read('rates.js'), /% off · Save /);
  assert.doesNotMatch(availability, /ASAP|Automatic sending activates on beachstayseaspray\.com/);
  assert.doesNotMatch(availability, /10%/);
  assert.doesNotMatch(read('rates.js'), /10%/);
  assert.match(html, /href="\/guest-guide"/);
  assert.doesNotMatch(html, /Already staying/i);
  assert.doesNotMatch(html, /Open Guest Guide/i);
  assert.doesNotMatch(html, /id="directory-search"/);
  assert.match(html, /"@type": \["VacationRental", "LodgingBusiness"\]/);
  assert.match(html, /1530 Miracle Strip Pkwy SE, Unit 202C/);
  assert.match(html, /\+1-210-818-2745/);
  const marketing = html.replace(/<section class="stay-reviews"[\s\S]*?<\/section>/, ' ').replace(/<dialog[\s\S]*?<\/dialog>/g, ' ');
  const visible = marketing.replace(/<script[\s\S]*?<\/script>/g, ' ').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
  assert.ok(visible.split(' ').length < 540, 'homepage marketing copy should stay concise');
  assert.doesNotMatch(visible, /\$25 \+ tax per dog|30 lb limit per dog|undeclared pets/i);
  assert.doesNotMatch(availability, /Facebook Review|Read reviews on Facebook|STENSRUDS\/reviews/);
  assert.match(availability, /Priscilla Giacomelli/);
  assert.match(availability, /https:\/\/www\.facebook\.com\/STENSRUDS\//);
});

test('guest guide keeps search, stay topics, and help contacts', () => {
  const html = read('guest-guide.html');
  for (const id of ['directory-search', 'search', 'topics', 'help', 'sheet', 'wifi']) {
    assert.match(html, new RegExp(id === 'wifi' ? 'data-topic="wifi"' : 'id="' + id + '"'));
  }
  for (const topic of ['wifi', 'parking', 'tv', 'checkin', 'checkout', 'laundry', 'service', 'extras']) {
    assert.match(html, new RegExp('data-topic="' + topic + '"'));
  }
  assert.match(html, /tel:\+18004282726/);
  assert.match(html, /href="\/chat"/);
});

test('site icons use the approved boardwalk photo', () => {
  const svg = read('favicon.svg');
  assert.doesNotMatch(svg, /#0a3348|#a8d9d0/);
  assert.match(svg, /data:image\/png;base64,/);
  const manifest = JSON.parse(read('site.webmanifest'));
  assert.equal(manifest.icons.length, 2);
  for (const icon of manifest.icons) assert.match(icon.src, /favicon-(192|512)x(192|512)\.png\?v=3/);
});

test('robots and sitemap declare the public site', () => {
  const robots = read('robots.txt');
  const sitemap = read('sitemap.xml');
  assert.match(robots, /Allow: \//);
  assert.match(robots, /Sitemap: https:\/\/beachstayseaspray.com\/sitemap.xml/);
  for (const path of ['/', '/guest-guide', '/availability', '/property-map', '/feedback', '/guestbook', '/chat']) {
    assert.match(sitemap, new RegExp('<loc>https://beachstayseaspray.com' + path.replace('/', '\\/') + '</loc>'));
  }
  assert.doesNotMatch(sitemap, /owner-rates/);
});

test('images on marketing and guide pages have alt text', () => {
  for (const file of ['index.html', 'guest-guide.html', 'property-map.html']) {
    const html = read(file);
    for (const img of html.match(/<img\b[^>]*>/g) || []) {
      assert.match(img, /\balt="[^"]+"/);
    }
  }
});

test('public pages include Facebook and Instagram follow links', () => {
  for (const file of ['index.html', 'guest-guide.html', 'availability.html', 'property-map.html', 'feedback.html', 'guestbook.html', 'chat.html', '404.html']) {
    const html = read(file);
    assert.match(html, /https:\/\/www\.facebook\.com\/STENSRUDS\//);
    assert.match(html, /https:\/\/www\.instagram\.com\/beachstayseaspray\//);
    assert.match(html, /aria-label="BeachStay Seaspray on Facebook"/);
    assert.match(html, /aria-label="BeachStay Seaspray on Instagram"/);
    assert.match(html, /target="_blank" rel="noopener noreferrer"/);
  }
  const home = read('index.html');
  assert.match(home, /class="stay-follow"/);
  assert.match(home, /class="footer-social"/);
  assert.doesNotMatch(home.replaceAll('month=2027-04', ''), /\b0[1-9]\b/);
});
