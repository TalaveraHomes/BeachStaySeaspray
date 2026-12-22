import test from 'node:test';
import assert from 'node:assert/strict';
import {beachStayRent, buildQuote} from '../../functions/api/202c-rates.js';

const ID='SXRlbTo1Njk4Nw==';
const quote=(listed,fees=100,tax=50)=>({
 property_id:ID,currency:'USD',start_date:'2027-01-10',end_date:'2027-01-13',adults:2,
 unavailable:false,error:false,empty_quote_result:false,has_valid_booking_policy:true,advance_booking_window_is_valid:true,
 dates:[
  {date:'2027-01-10',property_id:ID,unavailable:false},
  {date:'2027-01-11',property_id:ID,unavailable:false},
  {date:'2027-01-12',property_id:ID,unavailable:false}
 ],
 cost_summary:{item:{subtotal:{deal:listed}},fees:{subtotal:{deal:fees}},total_tax_amount:tax,total:{deal:listed+fees+tax}}
});

test('BeachStay rent is 10 percent less than a verified Seaspray listed rent',()=>{
 assert.equal(beachStayRent(10000),9000);
 assert.equal(beachStayRent(19999),17999);
 const built=buildQuote(quote(450), '2027-01-10','2027-01-13',2);
 assert.equal(built.listedRent,45000);
 assert.equal(built.beachStayRent,40500);
 assert.equal(built.savings,4500);
 assert.equal(built.discountPercent,10);
});

test('unverified or mismatched Seaspray quotes are rejected',()=>{
 assert.equal(buildQuote({...quote(450),unavailable:true}, '2027-01-10','2027-01-13',2),null);
 assert.equal(buildQuote({...quote(450),adults:4}, '2027-01-10','2027-01-13',2),null);
 assert.equal(buildQuote({...quote(450),cost_summary:{item:{subtotal:{deal:450}},fees:{subtotal:{deal:100}},total_tax_amount:50,total:{deal:1}}}, '2027-01-10','2027-01-13',2),null);
});
