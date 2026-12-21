import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {readFileSync} from 'node:fs';

const context={window:{},document:{readyState:'complete',getElementById(){return null;},addEventListener(){}}};
vm.createContext(context);
vm.runInContext(readFileSync(new URL('../../rates-config.js',import.meta.url),'utf8'),context);
vm.runInContext(readFileSync(new URL('../../rates.js',import.meta.url),'utf8'),context);
const rates=context.window.BeachStayRates;

test('seasonal nightly rates follow the published calendar',()=>{
  assert.equal(rates.nightlyRate('2027-01-10'),155);
  assert.equal(rates.nightlyRate('2027-03-14'),155);
  assert.equal(rates.nightlyRate('2027-03-15'),259);
  assert.equal(rates.nightlyRate('2027-05-22'),259);
  assert.equal(rates.nightlyRate('2027-05-23'),379);
  assert.equal(rates.nightlyRate('2027-07-31'),379);
  assert.equal(rates.nightlyRate('2027-08-01'),235);
  assert.equal(rates.nightlyRate('2026-10-31'),235);
  assert.equal(rates.nightlyRate('2026-11-01'),155);
});

test('stay totals add each night and apply the first-time welcome credit',()=>{
  const shortStay=rates.quoteStay('2027-01-10','2027-01-13',true);
  assert.equal(shortStay.nights,3);
  assert.equal(shortStay.rent,465);
  assert.equal(shortStay.credit,75);
  assert.equal(shortStay.total,390);
  assert.equal(shortStay.snowbird,false);

  const longer=rates.quoteStay('2027-06-10','2027-06-15',true);
  assert.equal(longer.nights,5);
  assert.equal(longer.rent,1895);
  assert.equal(longer.credit,150);
  assert.equal(longer.total,1745);

  const returning=rates.quoteStay('2027-01-10','2027-01-13',false);
  assert.equal(returning.credit,0);
  assert.equal(returning.total,465);
});

test('stays that cross a season boundary use each night’s own rate',()=>{
  const quote=rates.quoteStay('2027-03-14','2027-03-17',true);
  assert.equal(quote.nights,3);
  assert.equal(quote.rent,155+259+259);
  assert.equal(quote.credit,75);
});

test('winter stays of 28 nights or more use the prorated snowbird rate',()=>{
  const month=rates.quoteStay('2027-01-04','2027-02-01',true);
  assert.equal(month.nights,28);
  assert.equal(month.snowbird,true);
  assert.equal(month.credit,0);
  assert.equal(month.rent,Math.round(28/30*2050));

  const fullMonth=rates.quoteStay('2027-01-01','2027-01-31',true);
  assert.equal(fullMonth.nights,30);
  assert.equal(fullMonth.rent,2050);

  const twoMonths=rates.quoteStay('2027-01-01','2027-02-26',true);
  assert.equal(twoMonths.nights,56);
  assert.equal(twoMonths.snowbird,true);
  assert.equal(twoMonths.rent,Math.round(56/30*1950));
  assert.equal(twoMonths.credit,0);
});
