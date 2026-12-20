(() => {
const spots = new Map((window.SEASPRAY_LOCATIONS || []).map((entry,i)=>[entry[0],{name:entry[1],text:entry[4],n:i+1}]));
const locate=document.getElementById('locate-spot');
let selectedId='';
const title=document.getElementById('spot-title'), text=document.getElementById('spot-description');
const controls=[...document.querySelectorAll('[data-spot]')];
function render(id){
 const spot=spots.get(id);
 selectedId=spot?id:'';
 locate.hidden=!spot;
 title.textContent=spot?(id==='unit-202c'?spot.name:spot.n+'. '+spot.name):'Find your way around';
 text.textContent=spot?spot.text:'Miracle Strip Parkway is at the top of the map. The beach is at the bottom.';
 controls.forEach(el=>{const selected=el.dataset.spot===id;el.classList.toggle('selected',selected);if(selected)el.setAttribute('aria-current','location');else el.removeAttribute('aria-current');});
}
controls.forEach(el=>el.addEventListener('click',e=>{
 e.preventDefault();const id=el.dataset.spot;if(location.hash!=='#'+id)history.pushState(null,'','#'+id);render(id);
 if(el.closest('#map-key')&&matchMedia('(max-width:42rem)').matches)document.getElementById('location-details').scrollIntoView({block:'start'});
}));
locate.addEventListener('click',e=>{
 const pin=controls.find(el=>el.ownerSVGElement&&el.dataset.spot===selectedId);if(!pin)return;
 e.preventDefault();pin.scrollIntoView({block:'center',inline:'nearest'});pin.focus({preventScroll:true});
});
addEventListener('hashchange',()=>render(location.hash.slice(1)));
render(location.hash.slice(1));
})();
