'use strict';
const config=window.GUEST_CONFIG||{};
const topicMap=Object.fromEntries([["wifi", "wifi", "Wi-Fi"], ["parking", "car", "Parking"], ["pets", "house", "Pet registration"], ["tv", "tv", "TV & remotes"], ["lamps", "sun", "Floor lamps"], ["beachchairs", "beach", "Beach chairs"], ["beachgear", "beach", "Beach toys & gear"], ["supplies", "house", "Supplies & ice"], ["babygear", "house", "Baby gear"], ["checkin", "door", "Check-in"], ["checkout", "clock", "Check-out"], ["laundry", "wash", "Laundry"], ["service", "service", "Service issues & requests"], ["extras", "house", "House rules"]].map(([id,icon,title])=>[id,{icon,title}]));
const $=id=>document.getElementById(id);
const create=(tag,text,cls)=>{
  const el=document.createElement(tag);
  if(text!=null)el.textContent=text;
  if(cls)el.className=cls;
  return el;
};
const icon=id=>{
  const ns='http://www.w3.org/2000/svg';
  const svg=document.createElementNS(ns,'svg');svg.classList.add('icon');svg.setAttribute('aria-hidden','true');
  const use=document.createElementNS(ns,'use');use.setAttribute('href','#i-'+id);svg.append(use);return svg;
};
function link(label,href,cls){const el=create('a',label,cls);el.href=href;return el;}
function validUrl(value){
  if(!value)return '';
  try{const url=new URL(value);return url.protocol==='https:'||url.protocol==='http:'?url.href:'';}catch{return '';}
}
function emailPath(value){return encodeURIComponent(value).replace(/%40/gi,'@');}
const directory={"cam": "https://www.seaspraycondos.com/beach-cam", "calendar": "https://www.destinfwb.com/explore/events/", "attractions": "https://www.groupon.com/local/fort-walton-beach-fl/things-to-do", "eat": "https://www.yelp.com/search?find_desc=Restaurants&find_loc=Fort+Walton+Beach%2C+FL+32548", "amenities": "https://www.seaspraycondos.com/list-vacation-rental-amenities/", "social": "https://www.facebook.com/STENSRUDS", "reviews": "/feedback", "reserve": "/availability", "policy": "https://www.seaspraycondos.com/property-policies/", "office": "https://www.seaspraycondos.com/contact-seaspray-beach-vacation-rentals"};
const dialog=$('sheet');
let activeTrigger=null,activeTopic='';
function showSheet(trigger,img,label,title){
  activeTrigger=trigger||document.activeElement;
  $('sheet-icon').replaceChildren(icon(img));
  $('sheet-label').textContent=label;
  $('sheet-title').textContent=title;
  const body=$('sheet-content');body.replaceChildren();
  if(!dialog.open)dialog.showModal();
  dialog.scrollTop=0;
  $('sheet-close').focus({preventScroll:true});
  return body;
}
$('sheet-close').addEventListener('click',()=>dialog.close());
dialog.addEventListener('click',e=>{
  if(e.target!==dialog)return;
  const box=dialog.getBoundingClientRect();
  if(e.clientX<box.left||e.clientX>box.right||e.clientY<box.top||e.clientY>box.bottom)dialog.close();
});
dialog.addEventListener('close',()=>{
  activeTopic='';
  if(activeTrigger instanceof HTMLElement&&activeTrigger!==document.body)activeTrigger.focus({preventScroll:true});
  activeTrigger=null;
});
function showTopic(id,trigger){
  const topic=topicMap[id];if(!topic)return;
  activeTopic=id;
  const body=showSheet(trigger,topic.icon,'Guest directory',topic.title);
  if(id==='wifi'){
    if(!config.wifiName&&!config.wifiPassword)body.append(create('p','Check your arrival instructions for the Wi-Fi network and password. If you can’t find them, contact the host through your reservation.'));
    for(const [label,value] of [['Network',config.wifiName],['Password',config.wifiPassword]]){
      if(!value)continue;
      body.append(create('strong',label,'detail-label'));
      const row=create('div',null,'detail');const copy=create('button','Copy','copy-value');copy.type='button';copy.setAttribute('aria-label','Copy '+label.toLowerCase());
      copy.addEventListener('click',async()=>{if(await copyText(value)){copy.textContent='Copied';announce(label+' copied.');}else{const range=document.createRange();range.selectNodeContents(row.firstChild);const sel=window.getSelection();sel.removeAllRanges();sel.addRange(range);announce('Select and copy the '+label.toLowerCase()+'.');}});
      row.append(create('span',value),copy);body.append(row);
    }
  }else if(id==='extras'){
    body.append(create('p','A quick reference to Seaspray’s published rules. Your reservation, property notices and official policies still apply.'));
    const rules=[
      ['Quiet hours & common areas','Keep noise low after 10 p.m. and avoid disturbing neighbors at any hour. Keep stairs and hallways clear of coolers and beach gear.'],
      ['Pool & beach','The pool is heated and open year-round. Posted daily hours are 9 a.m. to 10 p.m. No glass or smoking around the pool or on the beach. The pool rules also prohibit vaping and floats; use headphones for music. Follow posted beach flags and remove beach gear when you leave.'],
      ['Smoking & grills','No smoking inside the condo. Use designated grills, not balconies, patios or the beach.'],
      ['Parking & pets','Display your parking permit. Each unit has one parking spot; refer to your check-in paperwork for additional spaces and guest parking. Unit 202C is pet-friendly for dogs only: maximum 2 dogs, with a 30 lb limit per dog. Register dogs with the rental office and use the designated north-end grassy relief areas.'],
      ['Inside 202C','Keep within the unit’s eight-guest limit. Use only toilet paper in the toilet. Leave furniture in place and use your own beach towels.'],
      ['Before you leave','Check out before 10 a.m. unless your reservation says otherwise. Take out trash, start the dishwasher, remove your food and return the key cards.']
    ];
    const list=create('dl',null,'rules-list');for(const [title,note] of rules)list.append(create('dt',title),create('dd',note));body.append(list);
    body.append(link('Read the full official rules',directory.policy,'secondary'));
  }else if(id==='service'){
    body.append(create('p','For repairs, an urgent issue or missing supplies, contact the rental office. Include Unit 202C, a short description and the best number to reach you.'));
    const options=create('div',null,'support-links');
    options.append(link('Call the rental office','tel:+18004282726','primary'),link('Office contact info',directory.office,'secondary'));body.append(options);
    body.append(create('p','For urgent issues after hours, use the emergency contact in your arrival materials or posted at the office.'));
  }else{
    const keys={parking:'parkingInstructions',pets:'petInstructions',tv:'tvInstructions',lamps:'lampInstructions',beachchairs:'beachInstructions',beachgear:'gearInstructions',supplies:'supplyInstructions',babygear:'babyInstructions',checkin:'checkinInstructions',checkout:'checkoutChecklist',laundry:'laundryInstructions',extras:'extraInstructions'};
    if(id==='checkout')body.append(create('p',config.checkoutTime?'Check out by '+config.checkoutTime+' local time. Follow any different instructions in your reservation.':'Check your reservation for your check-out time.'));
    const values=(Array.isArray(config[keys[id]])?config[keys[id]]:[]).filter(x=>typeof x==='string'&&x.trim()&&!/will be (added|posted)|will appear/i.test(x));
    if(values.length){const list=create('ul');values.forEach(v=>list.append(create('li',v)));body.append(list);}
    else body.append(create('p','Check the instructions provided with your reservation. If you need help, contact your host.'));
    if(id==='beachchairs'){
      const figure=create('figure',null,'chair-photo');figure.style.margin='1rem 0';
      const photo=create('img');photo.src='/beach-chairs-guide.png';photo.alt='Folded beach chairs hanging on the rack beside the balcony stairway';photo.style.cssText='display:block;width:100%;height:clamp(180px,44vw,340px);object-fit:cover;object-position:50% 65%;border-radius:12px';
      const full=create('a');full.href=photo.src;full.target='_blank';full.rel='noopener noreferrer';full.setAttribute('aria-label','View full beach chair photo');full.append(photo);
      figure.append(full,create('figcaption','Beach chair rack beside the balcony stairway.'));body.append(figure);
    }
    if(['checkin','checkout'].includes(id)&&config.flexTiming)body.append(create('p',config.flexTiming));
    if(id==='beachgear'&&typeof config.hostSms==='string'&&/^\+1\d{10}$/.test(config.hostSms))body.append(link('Chat with us','sms:'+config.hostSms,'primary'));
    const video=validUrl(config.tvVideoUrl);
    if(id==='tv'&&video){const watch=link('Watch the TV walkthrough',video,'secondary');watch.target='_blank';watch.rel='noopener noreferrer';body.append(watch);}
  }
  if(['checkin','checkout','parking','laundry'].includes(id)){const line=create('div');line.append(link('See Seaspray’s rental policies',directory.policy,'text-action'));body.append(line);}
  const mapLinks={laundry:['Find coin laundry on the map','/property-map#laundry'],service:['Find the rental office on the map','/property-map#office'],checkin:['Find the rental office on the map','/property-map#office'],checkout:['Find the dumpster on the map','/property-map#trash'],extras:['Open the property map','/property-map']};
  if(mapLinks[id])body.append(link(...mapLinks[id],'secondary'));
  const help=link('Get more help','#help','text-action');help.addEventListener('click',()=>{dialog.close();setTimeout(()=>$('help-title').focus({preventScroll:true}),0);});
  const footer=create('div',null,'guide-footer');footer.append(help);body.append(footer);
}
if($('help-title'))$('help-title').tabIndex=-1;
function shareUrl(){const url=new URL(location.href);url.hash='';url.search='';return url.href;}
async function copyText(value){
  if(!navigator.clipboard?.writeText)return false;
  try{await navigator.clipboard.writeText(value);return true;}catch{return false;}
}
function announce(message){
  let target=$('share-status');
  if(!target&&dialog.open){
    target=create('p',null,'sr');target.id='share-status';target.setAttribute('role','status');$('sheet-content').append(target);
  }
  if(!target)target=$('toast');target.hidden=false;target.textContent=message;
}
function share(trigger){
  activeTopic='';
  const url=shareUrl(),body=showSheet(trigger,'share','Take the guide with you','Share this guide');
  body.append(create('p','Open a draft in your email app to send yourself the guide. Nothing is sent automatically.'));
  const form=create('form',null,'share-form');
  const label=create('label','Your email (optional)','detail-label');label.htmlFor='guest-email';
  const address=create('input');address.type='email';address.id='guest-email';address.autocomplete='email';address.placeholder='you@example.com';address.inputMode='email';address.spellcheck=false;
  const email=create('button','Open email draft','primary');email.type='submit';
  form.append(label,address,email);
  form.addEventListener('submit',e=>{
    e.preventDefault();if(!address.reportValidity())return;
    const subject='Seaspray 202C guest guide';
    const message='Here’s the guest guide for Seaspray 202C:\n\n'+url;
    announce('Opening your email app.');
    location.href='mailto:'+emailPath(address.value.trim())+'?subject='+encodeURIComponent(subject)+'&body='+encodeURIComponent(message);
  });
  const controls=create('div',null,'share-controls');
  const copy=create('button','Copy link','secondary');copy.type='button';controls.append(copy);
  const showUrl=create('input',null,'share-url');showUrl.value=url;showUrl.readOnly=true;showUrl.hidden=true;showUrl.setAttribute('aria-label','Guest guide link');
  copy.addEventListener('click',async()=>{
    if(await copyText(url)){copy.textContent='Link copied';announce('Link copied.');}
    else{showUrl.hidden=false;showUrl.focus();showUrl.select();announce('The link is selected. Copy it from here.');}
  });
  if(typeof navigator.share==='function'){
    const native=create('button','More ways to share','secondary');native.type='button';
    native.addEventListener('click',async()=>{try{await navigator.share({title:'Seaspray 202C guest guide',url});}catch(e){if(e.name!=='AbortError'){showUrl.hidden=false;showUrl.focus();showUrl.select();}}});controls.append(native);
  }
  const state=create('p',null,'sr');state.id='share-status';state.setAttribute('role','status');
  body.append(form,controls,showUrl,state);
}
function reserve(trigger){
  activeTopic='';
  const body=showSheet(trigger,'tag','Return to Seaspray','Reserve & Save on Your Next Stay');
  body.append(create('p','See available dates for Unit 202C, or send us your dates on Facebook and ask about returning-guest rates.'));
  const opts=create('div',null,'support-links');
  opts.append(link('Check availability for 202C',directory.reserve,'primary'),link('Message us on Facebook',directory.social,'secondary'));
  body.append(opts);
}
document.querySelectorAll('[data-reserve]').forEach(button=>button.addEventListener('click',()=>reserve(button)));
document.querySelectorAll('[data-topic]').forEach(button=>button.addEventListener('click',()=>showTopic(button.dataset.topic,button)));
document.querySelectorAll('[data-share]').forEach(button=>button.addEventListener('click',()=>share(button)));
const search=$('search'),clear=$('clear'),cards=[...$('topics').querySelectorAll('.topic')];
function normalize(s){return s.toLowerCase().replace(/wi[-\s]?fi/g,'wifi').replace(/check[-\s]?out/g,'checkout').replace(/[^a-z0-9 ]/g,' ');}
function filter(){
  const words=normalize(search.value).trim().split(/\s+/).filter(Boolean);
  let found=0;
  cards.forEach(c=>{
    const keep=!words.length||words.every(w=>normalize(c.textContent+' '+c.dataset.terms).includes(w));
    c.hidden=!keep;if(keep)found++;
  });
  clear.hidden=!search.value;$('empty').hidden=found>0;
  $('result-status').textContent=words.length?(found===1?'1 topic found':found+' topics found'):'';
}
search.addEventListener('input',filter);
clear.addEventListener('click',()=>{search.value='';filter();search.focus();});
function deepLink(){const id=location.hash.slice(1);if(topicMap[id]&&activeTopic!==id){$('faq').scrollIntoView({block:'start'});showTopic(id,document.querySelector('[data-topic="'+id+'"]'));}}
window.addEventListener('hashchange',deepLink);deepLink();
const topSearch=$('directory-search'),topClear=$('directory-clear'),directoryList=$('directory-options');
const directoryLinks=[...directoryList.querySelectorAll('.directory-link')];
let searchResults=[];
function directoryFilter(){
  const words=normalize(topSearch.value).trim().split(/\s+/).filter(Boolean);
  const matches=text=>words.every(word=>normalize(text).includes(word));
  searchResults.forEach(el=>el.remove());searchResults=[];
  let count=0;
  for(const item of directoryLinks){
    item.hidden=!!words.length&&!matches(item.textContent+' '+(item.dataset.terms||''));
    if(!item.hidden)count++;
  }
  if(words.length){
    for(const card of cards){
      if(!matches(card.textContent+' '+card.dataset.terms))continue;
      const button=card.cloneNode(true);button.hidden=false;
      button.addEventListener('click',()=>showTopic(button.dataset.topic,button));
      directoryList.append(button);searchResults.push(button);count++;
    }
  }
  topClear.hidden=!topSearch.value;$('directory-empty').hidden=count>0;
  $('directory-status').textContent=words.length?(count===1?'1 result':count+' results'):'';
}
topSearch.addEventListener('input',directoryFilter);
directoryFilter();
topClear.addEventListener('click',()=>{topSearch.value='';directoryFilter();topSearch.focus();});

if(typeof config.hostEmail==='string'&&/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(config.hostEmail)){
  $('host').href='mailto:'+emailPath(config.hostEmail);$('host').hidden=false;
}
for(const item of (Array.isArray(config.reviews)?config.reviews:[])){
  const url=validUrl(item?.url);if(url&&item.label)$('review-links').append(link(item.label,url,'secondary'));
}
for(const item of (Array.isArray(config.offers)?config.offers:[])){
  const url=validUrl(item?.url);if(!url||!item.title)continue;
  const entry=create('div',null,'list-link');entry.append(link(item.title,url));if(item.detail)entry.append(create('small',item.detail));
  $('offer-items').append(entry);$('offers').hidden=false;$('explore').hidden=false;
}
