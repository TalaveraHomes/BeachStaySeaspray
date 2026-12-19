'use strict';
const form=document.querySelector('#sign-book');
const files=document.querySelector('#book-photos');
const thumbs=document.querySelector('#book-thumbs');
const status=document.querySelector('#sign-status');
const state=document.querySelector('#book-state');
const memories=document.querySelector('#book-entries');
const allowed=new Set(['image/jpeg','image/png','image/webp']);
let thumbnails=[];
function resetThumbs(){for(const u of thumbnails)URL.revokeObjectURL(u);thumbnails=[];thumbs.replaceChildren();}
function tell(value,error=false){status.textContent=value;status.toggleAttribute('data-error',error);}
function validateFiles(list){
 if(list.length>3)throw new Error('Please choose up to three photos.');
 for(const file of list){
  if(!allowed.has(file.type))throw new Error('Choose JPEG, PNG or WebP photos.');
  if(file.size>15*1024*1024)throw new Error('Please choose photos smaller than 15 MB each.');
 }
}
files.addEventListener('change',()=>{
 resetThumbs();tell('');const selected=[...files.files];
 try{validateFiles(selected);}catch(err){tell(err.message,true);files.value='';return;}
 selected.forEach((f,i)=>{const img=new Image();const url=URL.createObjectURL(f);thumbnails.push(url);img.src=url;img.alt='Selected photo '+(i+1);thumbs.append(img);});
});
async function optimize(file){
 const bitmap=await createImageBitmap(file);
 try{
  const scale=Math.min(1,1400/Math.max(bitmap.width,bitmap.height));
  const canvas=document.createElement('canvas');canvas.width=Math.max(1,Math.round(bitmap.width*scale));canvas.height=Math.max(1,Math.round(bitmap.height*scale));
  const ctx=canvas.getContext('2d',{alpha:false});ctx.fillStyle='#fff';ctx.fillRect(0,0,canvas.width,canvas.height);ctx.drawImage(bitmap,0,0,canvas.width,canvas.height);
  for(const q of [.83,.68,.5]){const blob=await new Promise(resolve=>canvas.toBlob(resolve,'image/jpeg',q));if(blob&&blob.size<520000)return blob;}
  throw new Error('One photo is too detailed to upload. Try a smaller copy.');
 }finally{bitmap.close();}
}
form.addEventListener('submit',async e=>{
 e.preventDefault();const b=form.querySelector('button[type=submit]');b.disabled=true;tell('Sending your entry…');
 try{
  const selected=[...files.files];validateFiles(selected);const body=new FormData(form);
  for(let i=0;i<selected.length;i++)body.append('photos',await optimize(selected[i]),'photo-'+(i+1)+'.jpg');
  const res=await fetch('./api/guestbook',{method:'POST',body});
  const payload=await res.json().catch(()=>null);if(!res.ok||payload?.ok!==true)throw new Error(payload?.error||'Couldn’t send your entry. Please try again.');
  form.reset();resetThumbs();tell('Thank you for signing the guest book. Your entry was sent for review.');
 }catch(error){tell(error.message||'Couldn’t send your entry. Please try again.',true);}
 finally{b.disabled=false;}
});
function render(item){
 const article=document.createElement('article');article.className='memory';
 const name=document.createElement('h3');name.textContent=item.name;
 const hometown=document.createElement('p');hometown.className='memory-location';hometown.textContent=item.hometown;
 const note=document.createElement('p');note.textContent=item.memory;article.append(name,hometown,note);
 if(item.photoCount){const div=document.createElement('div');div.className='memory-photos';for(let i=0;i<item.photoCount;i++){const a=document.createElement('a'),img=new Image();a.href='./api/guestbook?photo='+encodeURIComponent(item.id)+'&index='+i;a.target='_blank';a.rel='noopener';img.src=a.href;img.loading='lazy';img.alt='Photo shared by '+item.name; a.append(img);div.append(a);}article.append(div);}
 return article;
}
(async function load(){
 try{const res=await fetch('./api/guestbook');if(!res.ok)throw new Error('load');const d=await res.json();if(d.entries.length){state.hidden=true;for(const item of d.entries)memories.append(render(item));}else state.textContent='No entries yet. Yours could be the first.';}
 catch{state.textContent='The guest book couldn’t load. Please try again shortly.';}
})();
