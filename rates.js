'use strict';
(function(){
const dollars=new Intl.NumberFormat('en-US',{style:'currency',currency:'USD',maximumFractionDigits:0});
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
function welcomeCredit(nights,firstTime,snowbird){
 const credit=config().welcomeCredit;
 if(!firstTime||snowbird)return 0;
 if(nights>=credit.longStayMinNights)return credit.longStayAmount;
 if(nights>=credit.shortStayMinNights&&nights<=credit.shortStayMaxNights)return credit.shortStayAmount;
 return 0;
}
function quoteStay(arrival,departure,firstTime){
 const rates=config();
 const nights=nightCount(arrival,departure);
 if(nights<1)return null;
 const stayNights=[];
 for(let i=0;i<nights;i++)stayNights.push(addDays(arrival,i));
 const snowbirdStay=nights>=rates.snowbird.minimumNights&&stayNights.every(day=>inWindow(day,rates.snowbird.start,rates.snowbird.end));
 let rent=0;
 const groups=[];
 if(snowbirdStay){
  const monthly=nights>=rates.snowbird.longStayNights?rates.snowbird.longStayMonthly:rates.snowbird.monthly;
  rent=Math.round(nights/rates.snowbird.monthNights*monthly);
  groups.push({label:rates.snowbird.label,detail:nights+' nights · '+money(monthly)+'/month prorated',amount:rent});
 }else{
  for(const day of stayNights){
   const season=seasonFor(day);
   if(!season)return null;
   rent+=season.nightly;
   const last=groups[groups.length-1];
   if(last&&last.id===season.id){last.nights+=1;last.amount+=season.nightly;}
   else groups.push({id:season.id,label:season.label,nights:1,amount:season.nightly,rate:season.nightly});
  }
  for(const group of groups)group.detail=group.nights+(group.nights===1?' night':' nights')+' · '+money(group.rate)+'/night';
 }
 const credit=welcomeCredit(nights,firstTime!==false,snowbirdStay);
 return {arrival,departure,nights,snowbird:snowbirdStay,rent,credit,total:rent-credit,groups,firstTime:firstTime!==false&&!snowbirdStay};
}

function renderStay(quote){
 const box=el('stay-total');
 if(!box||!quote)return;
 box.hidden=false;
 const badge=el('snowbird-badge');
 if(badge)badge.hidden=!quote.snowbird;
 const toggleWrap=el('first-time-wrap');
 if(toggleWrap)toggleWrap.hidden=quote.snowbird;
 const dateLabel=new Intl.DateTimeFormat('en-US',{month:'long',day:'numeric',year:'numeric',timeZone:'UTC'});
 const asDate=iso=>dateLabel.format(new Date(iso+'T00:00:00Z'));
 setText('stay-dates',asDate(quote.arrival)+' to '+asDate(quote.departure));
 setText('stay-nights',quote.nights+(quote.nights===1?' night':' nights'));
 const lines=el('stay-lines');
 if(lines){
  lines.replaceChildren();
  for(const group of quote.groups){
   const row=document.createElement('div');
   const term=document.createElement('dt');
   const detail=document.createElement('dd');
   term.textContent=group.label;
   detail.textContent=group.detail+' · '+money(group.amount);
   row.append(term,detail);
   lines.append(row);
  }
 }
 const credit=el('stay-credit');
 if(credit){
  credit.hidden=!quote.credit;
  credit.textContent=quote.credit?'First-time guest welcome credit: -'+money(quote.credit):'';
 }
 setText('stay-total-value',money(quote.total));
 setText('rate-status','Estimated rent before cleaning, booking fee, and taxes.');
}

function renderIdle(){
 const box=el('stay-total');
 if(box)box.hidden=true;
 setText('rate-status','Select check-in and checkout dates to see the stay total.');
}

function renderRateCard(){
 const body=el('rate-card-body');
 const rates=config();
 if(!body||!rates)return;
 body.replaceChildren();
 const rows=[
  ...rates.seasons.map(season=>[season.label,season.start,season.end,money(season.nightly)+'/night']),
  [rates.snowbird.label,rates.snowbird.start,rates.snowbird.end,money(rates.snowbird.monthly)+'/month · '+money(rates.snowbird.longStayMonthly)+'/month for 2+ months'],
  ['First-Time Guest Welcome Credit','Nightly stays','',money(rates.welcomeCredit.shortStayAmount)+' off 3–4 nights · '+money(rates.welcomeCredit.longStayAmount)+' off 5+ nights']
 ];
 const labels={
  '11-01':'Nov 1','03-14':'Mar 14','03-15':'Mar 15','05-22':'May 22','05-23':'May 23','07-31':'Jul 31','08-01':'Aug 1','10-31':'Oct 31'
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

window.BeachStayRates={nightlyRate,quoteStay,renderStay,renderIdle,renderRateCard,money,minimumNights:()=>config().minimumNights};
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',renderRateCard);
else renderRateCard();
})();
