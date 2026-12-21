'use strict';
(function(){
const dollars=new Intl.NumberFormat('en-US',{style:'currency',currency:'USD'});
const money=cents=>dollars.format(cents/100);
function el(id){return document.getElementById(id);}
function setText(id,value){const node=el(id);if(node)node.textContent=value;}
function show(id,on){const node=el(id);if(node)node.hidden=!on;}

async function loadQuote(arrival,departure,guests){
 const query=new URLSearchParams({arrival,departure,guests:String(guests||2)});
 const r=await fetch('/api/202c-rates?'+query,{cache:'no-store',headers:{Accept:'application/json'},signal:AbortSignal.timeout(9000)});
 const d=await r.json().catch(()=>null);
 if(!r.ok||!d?.verified||!d.quote)throw Error(d?.message||'Seaspray’s listed rate could not be verified for these dates.');
 return d.quote;
}

function renderQuote(quote){
 setText('rate-listed',money(quote.listedRent));
 setText('rate-direct',money(quote.beachStayRent));
 setText('rate-save',money(quote.savings));
 setText('rate-meta',quote.nights+(quote.nights===1?' night':' nights')+' · '+quote.guests+(quote.guests===1?' guest':' guests')+' · rent only, before fees and tax');
 setText('rate-status','Verified from Seaspray’s live 202C quote. Request these dates as an Owner Referral to save 10% off Seaspray’s listed rate. Seaspray Condominiums’ rental office books and confirms the reservation.');
 show('rate-compare',true);
 show('rate-empty',false);
}

function renderMiss(message){
 setText('rate-status',message||'Live Seaspray rates could not be verified right now. No estimated prices are shown.');
 show('rate-compare',false);
 show('rate-empty',true);
}

async function compareFromForm(form){
 const arrival=form.arrival.value,departure=form.departure.value,guests=Number(form.guests.value||2);
 if(!arrival||!departure){renderMiss('Choose check-in and checkout dates to compare live rates.');return;}
 setText('rate-status','Checking Seaspray’s listed rate…');
 try{renderQuote(await loadQuote(arrival,departure,guests));}
 catch(err){renderMiss(err.message);}
}

const form=el('rate-form');
if(form){
 form.addEventListener('submit',e=>{e.preventDefault();compareFromForm(form);});
}

window.BeachStayRates={loadQuote,renderQuote,renderMiss,compareFromForm,money};
})();
