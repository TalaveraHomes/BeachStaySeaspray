import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';

const read = name => readFileSync(new URL('../../' + name, import.meta.url), 'utf8');

test('pet policy modal and booking copy use only the verified Seaspray dog rules', () => {
  const policy = read('pet-policy.js');
  const home = read('index.html');
  const availability = read('availability.html');
  for (const fact of [
    'dogs only',
    '30 lb limit per dog',
    'maximum of 2 dogs',
    '$25 + tax per dog, per night, payable at check-in',
    'declared and registered at check-in',
    "sign Seaspray's pet agreement",
    'vaccinations must be current',
    '$150 fine',
    'immediate eviction with no refund',
    "unit's patio or balcony",
    'north-end grassy relief areas',
    'leashed or under positive control',
    'Minimum $25 cleanup or violation fee',
    'courtyard, pool area, beach walkovers, south grassy area, picnic deck, or on the beach',
    'Okaloosa County Ordinance Ch. 16-43',
    'fines up to $500'
  ]) {
    assert.match(policy, new RegExp(fact.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')));
  }
  assert.match(home, /Pet-Friendly · View details/);
  assert.match(home, /class="hero-promo"/);
  assert.match(home, /Winter Beach Getaway/);
  assert.match(availability, /Are you bringing a dog\?/);
  assert.match(availability, /placeholder="e.g., 18 lbs"/);
  assert.match(read('app.js'), /designated north-end grassy relief areas/);
  assert.doesNotMatch(policy, /\bcats?\b|puppy fee|\$50\b|\$100 deposit/i);
});
