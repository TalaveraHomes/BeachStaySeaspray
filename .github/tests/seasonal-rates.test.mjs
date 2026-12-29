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

test('nightly stays add cleaning, capped booking fee, and 13 percent tax on rent plus cleaning',()=>{
  const shortStay=rates.quoteStay('2027-01-10','2027-01-13');
  assert.equal(shortStay.nights,3);
  assert.equal(shortStay.rent,465);
  assert.equal(shortStay.cleaning,120);
  assert.equal(shortStay.bookingFee,75);
  assert.equal(shortStay.tax,76.05);
  assert.equal(shortStay.total,736.05);
  assert.equal(shortStay.snowbird,false);
  assert.equal(shortStay.credit,undefined);

  const longer=rates.quoteStay('2027-06-10','2027-06-15');
  assert.equal(longer.nights,5);
  assert.equal(longer.rent,1895);
  assert.equal(longer.bookingFee,125);
  assert.equal(longer.tax,Math.round((1895+120)*0.13*100)/100);
  assert.equal(longer.total,Math.round((1895+120+125+longer.tax)*100)/100);

  const capped=rates.quoteStay('2027-06-01','2027-06-16');
  assert.equal(capped.nights,15);
  assert.equal(capped.bookingFee,350);
});

test('stays that cross a season boundary use each night’s own rate',()=>{
  const quote=rates.quoteStay('2027-03-14','2027-03-17');
  assert.equal(quote.nights,3);
  assert.equal(quote.rent,155+259+259);
  assert.equal(quote.cleaning,120);
});

test('winter stays of 28 nights or more use the prorated snowbird rate',()=>{
  const month=rates.quoteStay('2027-01-04','2027-02-01');
  assert.equal(month.nights,28);
  assert.equal(month.snowbird,true);
  assert.equal(month.rent,Math.round(28/30*2050));
  assert.equal(month.cleaning,null);
  assert.equal(month.total,month.rent);

  const nearbyMonth=rates.quoteStay('2027-01-02','2027-02-01');
  assert.equal(nearbyMonth.nights,30);
  assert.equal(nearbyMonth.snowbird,true);
  assert.equal(nearbyMonth.rent,2050);

  const twoMonths=rates.quoteStay('2027-01-01','2027-02-26');
  assert.equal(twoMonths.nights,56);
  assert.equal(twoMonths.snowbird,true);
  assert.equal(twoMonths.rent,Math.round(56/30*1950));
});

test('January 1 to January 31 uses the regular snowbird monthly rate',()=>{
  const month=rates.quoteStay('2027-01-01','2027-01-31');
  assert.equal(month.nights,30);
  assert.equal(month.snowbird,true);
  assert.equal(month.promo,undefined);
  assert.equal(month.rent,2050);
  assert.equal(month.total,2050);
  assert.equal(month.cleaning,null);
  assert.equal(month.tax,null);
  const otherJanuary=rates.quoteStay('2027-01-10','2027-01-13');
  assert.equal(otherJanuary.snowbird,false);
  assert.equal(otherJanuary.total,736.05);
});

test('savings badge requires a real all-in discount of at least 1 percent and 1 dollar',()=>{
  assert.equal(rates.savingsAgainst(736.05,736.05),null);
  assert.equal(rates.savingsAgainst(736.05,740),null);
  const savings=rates.savingsAgainst(736.05,900);
  assert.equal(savings.amount,163.95);
  assert.equal(savings.percent,18);
  const july=rates.quoteStay('2027-07-09','2027-07-16');
  assert.equal(july.total,3308.49);
  const seaspray=rates.allInFromRent(2929,7);
  assert.equal(seaspray.total,3620.37);
  const live=rates.savingsAgainst(july.total,seaspray.total);
  assert.equal(live.amount,311.88);
  assert.equal(live.percent,9);
});
