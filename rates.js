'use strict';
(function(){
const dollars=new Intl.NumberFormat('en-US',{style:'currency',currency:'USD',minimumFractionDigits:0,maximumFractionDigits:2});
const money=amount=>dollars.format(amount);
function el(id){return document.getElementById(id);}
function setText(id,value){const node=el(id);if(node)node.textContent=value;}
function config(){return window.BeachStayRateConfig;}

function monthDay(iso){return iso.slice(5);}
function inWindow(iso,start,end){
 const value=monthDay(iso);
 return start<=end ? value>=start&&value<=end : value>=start||value<=end;
}
function addDays(iso,count){
 const date=new Date(iso+'T00:00:00Z');
 date.setUTCDate(date.getUTCDate()+count);
 return date.toISOString().slice(0,10);
}
function nightCount(arrival,departure){
 return Math.round((Date.parse(departure+'T00:00:00Z')-Date.parse(arrival+'T00:00:00Z'))/86400000);
}
function seasonFor(iso){
 return config().seasons.find(season=>inWindow(iso,season.start,season.end))||null;
}
function nightlyRate(iso){
 const season=seasonFor(iso);
 return season?season.nightly:null;
}
function roundCents(amount){
 return Math.round(amount*100)/100;
}
function allInFromRent(rent,nights){
 const rates=config();
 const cleaning=rates.cleaningFee;
 const bookingFee=Math.min(nights*rates.bookingFeePerNight,rates.bookingFeeCap);
 const tax=roundCents((rent+cleaning)*rates.taxRate);
 return {rent,cleaning,bookingFee,tax,total:roundCents(rent+cleaning+bookingFee+tax)};
}
function winterGetawayQuote(arrival,departure){
 const promo=config().winterGetaway;
 if(!promo||arrival!==promo.arrival||departure!==promo.departure)return null;
 const nights=nightCount(arrival,departure);
 return {arrival,departure,nights,snowbird:false,promo:true,rent:promo.price,cleaning:null,bookingFee:null,tax:null,total:promo.price,groups:[{label:promo.label,detail:promo.dateLabel,amount:promo.price}]};
}
function quoteStay(arrival,departure){
 const rates=config();
 const nights=nightCount(arrival,departure);
 if(nights<1)return null;
 const promo=winterGetawayQuote(arrival,departure);
 if(promo)return promo;
 const stayNights=[];
 for(let i=0;i<nights;i++)stayNights.push(addDays(arrival,i));
 const snowbirdStay=nights>=rates.snowbird.minimumNights&&stayNights.every(day=>inWindow(day,rates.snowbird.start,rates.snowbird.end));
 let rent=0;
 const groups=[];
 if(snowbirdStay){
  const monthly=nights>=rates.snowbird.longStayNights?rates.snowbird.longStayMonthly:rates.snowbird.monthly;
  rent=Math.round(nights/rates.snowbird.monthNights*monthly);
  groups.push({label:rates.snowbird.label,detail:nights+' nights · '+money(monthly)+'/month prorated',amount:rent});
  return {arrival,departure,nights,snowbird:true,rent,cleaning:null,bookingFee:null,tax:null,total:rent,groups};
 }
 for(const day of stayNights){
  const season=seasonFor(day);
  if(!season)return null;
  rent+=season.nightly;
  const last=groups[groups.length-1];
  if(last&&last.id===season.id){last.nights+=1;last.amount+=season.nightly;}
  else groups.push({id:season.id,label:season.label,nights:1,amount:season.nightly,rate:season.nightly});
 }
 for(const group of groups)group.detail=group.nights+(group.nights===1?' night':' nights')+' · '+money(group.rate)+'/night';
 const priced=allInFromRent(rent,nights);
 return {arrival,departure,nights,snowbird:false,groups,...priced};
}
function savingsAgainst(ourTotal,seasprayTotal){
 if(!(ourTotal>0)||!(seasprayTotal>0))return null;
 const amount=roundCents(seasprayTotal-ourTotal);
 const percent=seasprayTotal?amount/seasprayTotal:0;
 if(amount<1||percent<0.01)return null;
 return {amount,percent:Math.round(percent*100),seasprayTotal};
}

function renderStay(quote){
 const box=el('stay-total');
 if(!box||!quote)return;
 box.hidden=false;
 box.className='panel book-panel stay-summary'+(quote.promo?' promo-stay':'');
 const badge=el('snowbird-badge');
 if(badge){
  badge.hidden=!(quote.snowbird||quote.promo);
  badge.textContent=quote.promo?(config().winterGetaway?.label||'Winter Beach Getaway'):'Snowbird Rate';
  badge.className=quote.promo?'book-offer promo-badge':'book-offer';
 }
 const dateLabel=new Intl.DateTimeFormat('en-US',{month:'long',day:'numeric',year:'numeric',timeZone:'UTC'});
 const asDate=iso=>dateLabel.format(new Date(iso+'T00:00:00Z'));
 setText('stay-dates',asDate(quote.arrival)+' to '+asDate(quote.departure));
 setText('stay-nights',quote.nights+(quote.nights===1?' night':' nights'));
 const lines=el('stay-lines');
 if(lines){
  lines.replaceChildren();
  const rows=quote.promo
   ? []
   : quote.snowbird
   ? [['Rent',money(quote.rent)]]
   : [
     ['Rent',money(quote.rent)],
     ['Cleaning fee',money(quote.cleaning)],
     ['Booking fee',money(quote.bookingFee)],
     ['Taxes 13%',money(quote.tax)]
    ];
  for(const [label,value] of rows){
   const row=document.createElement('div');
   const term=document.createElement('dt');
   const detail=document.createElement('dd');
   term.textContent=label;
   detail.textContent=value;
   row.append(term,detail);
   lines.append(row);
  }
 }
 setText('stay-total-label',quote.promo?'January special':quote.snowbird?'Monthly rent':'Estimated total');
 setText('stay-total-value',money(quote.total));
 setText('rate-status',quote.promo
  ?'January special for check-in January 1 and checkout January 31, 2027. We will confirm the stay details when we review your request.'
  :quote.snowbird
  ?"Seaspray's front desk confirms monthly cleaning, booking fee, and tax."
  :'Estimated all-in total for this Owner Referral stay.');
 const savings=el('stay-savings');
 if(savings)savings.hidden=true;
 const seaspray=el('seaspray-total');
 if(seaspray){seaspray.hidden=true;seaspray.textContent='';}
}

function renderSavings(savings){
 const badge=el('stay-savings');
 const seaspray=el('seaspray-total');
 if(!badge||!seaspray)return;
 if(!savings){
  badge.hidden=true;
  badge.textContent='';
  seaspray.hidden=true;
  seaspray.textContent='';
  return;
 }
 badge.hidden=false;
 badge.textContent=savings.percent+'% off · Save '+money(savings.amount)+' vs. Seaspray';
 seaspray.hidden=false;
 seaspray.textContent=money(savings.seasprayTotal);
}

function renderIdle(){
 const box=el('stay-total');
 if(box)box.hidden=true;
 renderSavings(null);
 setText('rate-status','Select check-in and checkout dates to see the stay total.');
}

function renderRateCard(){
 const body=el('rate-card-body');
 const rates=config();
 if(!body||!rates)return;
 body.replaceChildren();
 const rows=[
  ...rates.seasons.map(season=>[season.label,season.start,season.end,money(season.nightly)+'/night']),
  [rates.snowbird.label,rates.snowbird.start,rates.snowbird.end,money(rates.snowbird.monthly)+'/month · '+money(rates.snowbird.longStayMonthly)+'/month for 2+ months']
 ];
 const today=new Intl.DateTimeFormat('en-CA',{timeZone:'America/Chicago',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date());
 if(rates.winterGetaway&&today<rates.winterGetaway.arrival)rows.unshift([rates.winterGetaway.label,rates.winterGetaway.arrival,rates.winterGetaway.departure,money(rates.winterGetaway.price)+' for this stay']);
 const labels={
  '11-01':'Nov 1','03-14':'Mar 14','03-15':'Mar 15','05-22':'May 22','05-23':'May 23','07-31':'Jul 31','08-01':'Aug 1','10-31':'Oct 31',
  '2027-01-01':'Jan 1, 2027','2027-01-31':'Jan 31, 2027'
 };
 for(const [name,start,end,price] of rows){
  const tr=document.createElement('tr');
  const dates=labels[start]&&labels[end]?labels[start]+' – '+labels[end]:start;
  for(const value of [name, dates, price]){
   const td=document.createElement('td');
   td.textContent=value;
   tr.append(td);
  }
  body.append(tr);
 }
}

window.BeachStayRates={nightlyRate,quoteStay,allInFromRent,savingsAgainst,renderStay,renderSavings,renderIdle,renderRateCard,money,minimumNights:()=>config().minimumNights,winterGetaway:()=>config().winterGetaway};
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',renderRateCard);
else renderRateCard();
})();
