export const host='https://beachstayseaspray.com';
export const idOK=s=>/^[A-F0-9]{8}$/.test(s||'');
export const workflow=env=>env.BOOKING_WORKFLOW==='true'&&!!env.GUESTBOOK_DB&&!!env.BOOKING_MAILER&&!!env.BOOKING_ACCESS_ISSUER&&!!env.BOOKING_ACCESS_AUD&&!!env.BOOKING_OWNER_1&&!!env.BOOKING_OWNER_2;
export const headers={'Cache-Control':'no-store, private','X-Robots-Tag':'noindex, nofollow','X-Content-Type-Options':'nosniff','Referrer-Policy':'no-referrer'};
export const json=(data,status=200)=>Response.json(data,{status,headers});
export const err=(message,status=400)=>json({message},status);
export const ownerPath=id=>host+'/owner-requests/'+id;
export const nights=(a,b)=>(Date.parse(b)-Date.parse(a))/86400000;
export const fmt=c=>new Intl.NumberFormat('en-US',{style:'currency',currency:'USD'}).format(c/100);
export const escape=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const enc=new TextEncoder();
export const token=()=>[...crypto.getRandomValues(new Uint8Array(32))].map(b=>b.toString(16).padStart(2,'0')).join('');
export const digest=async s=>[...new Uint8Array(await crypto.subtle.digest('SHA-256',enc.encode(s)))].map(b=>b.toString(16).padStart(2,'0')).join('');
export const same=(r)=>new URL(r.url).origin===host&&r.headers.get('Origin')===host;
export async function body(request,max=1100000){
 if(!/^application\/json\b/i.test(request.headers.get('Content-Type')||'')||!request.body)throw Error('body');
 const rd=request.body.getReader(),parts=[];let total=0;
 while(true){const r=await rd.read();if(r.done)break;total+=r.value.length;if(total>max){await rd.cancel();throw Error('body size');}parts.push(r.value);}
 const bytes=new Uint8Array(total);let at=0;for(const v of parts){bytes.set(v,at);at+=v.length;}
 return JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(bytes));
}
export async function mail(env,path,data){
 const r=await env.BOOKING_MAILER.fetch('https://booking-mail.internal/'+path,{
   method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(data)
 });
 return r.ok&&(await r.json()).ok===true;
}
export async function saveInquiry(env,x){
 await env.GUESTBOOK_DB.prepare('INSERT INTO stay_inquiries (id,created,check_in,check_out,guest_name,guest_email,guest_phone,guests,notes) VALUES (?,?,?,?,?,?,?,?,?)')
  .bind(x.id,Date.now(),x.arrival,x.departure,x.name,x.email,x.phone,x.guests,x.notes).run();
}
export const phase=async (db,id,from,to)=>(await db.prepare('UPDATE stay_inquiries SET stage=? WHERE id=? AND stage=?').bind(to,id,from).run()).meta.changes===1;
export const loadInquiry=(db,id)=>db.prepare('SELECT i.*,o.nightly,o.cleaning,o.fees,o.tax,o.benchmark,o.expires FROM stay_inquiries i LEFT JOIN stay_offers o ON i.id=o.request_id WHERE i.id=?').bind(id).first();

function b64url(s){return Uint8Array.from(atob(s.replace(/-/g,'+').replace(/_/g,'/')),v=>v.charCodeAt(0))}
const readPart=s=>JSON.parse(new TextDecoder().decode(b64url(s)));
export async function ownerIdentity({request,env}){
 if(!workflow(env)||new URL(request.url).origin!==host)return null;
 const assertion=request.headers.get('Cf-Access-Jwt-Assertion')||'';
 if(!/^[\w-]+\.[\w-]+\.[\w-]+$/.test(assertion)||assertion.length>8192)return null;
 try{
  const configured=new URL(env.BOOKING_ACCESS_ISSUER);
  if(!/^[a-z0-9-]+\.cloudflareaccess\.com$/.test(configured.hostname)||configured.origin!==env.BOOKING_ACCESS_ISSUER||configured.protocol!=='https:')return null;
  const [h,p,s]=assertion.split('.'),keyHeader=readPart(h),claims=readPart(p),now=Math.floor(Date.now()/1000);
  const who=String(claims.email||'').toLowerCase(),allowed=[env.BOOKING_OWNER_1,env.BOOKING_OWNER_2].map(x=>x.toLowerCase());
  if(keyHeader.alg!=='RS256'||typeof keyHeader.kid!=='string'||claims.iss!==configured.origin||!Array.isArray(claims.aud)||!claims.aud.includes(env.BOOKING_ACCESS_AUD)||!Number.isInteger(claims.exp)||claims.exp<=now||(claims.nbf!=null&&(!Number.isInteger(claims.nbf)||claims.nbf>now))||!allowed.includes(who))return null;
  const resp=await fetch(new URL('/cdn-cgi/access/certs',configured),{redirect:'error',signal:AbortSignal.timeout(3500)});
  if(!resp.ok)return null;
  const jwk=(await resp.json()).keys.find(x=>x.kid===keyHeader.kid&&x.kty==='RSA');
  if(!jwk)return null;
  const key=await crypto.subtle.importKey('jwk',jwk,{name:'RSASSA-PKCS1-v1_5',hash:'SHA-256'},false,['verify']);
  return await crypto.subtle.verify('RSASSA-PKCS1-v1_5',key,b64url(s),enc.encode(h+'.'+p))?who:null;
 }catch{return null;}
}
export function page(title,markup,script=''){
 const nonce=token();
 const csp="default-src 'none'; style-src 'unsafe-inline'; script-src 'nonce-"+nonce+"'; connect-src 'self'; form-action 'self'; frame-ancestors 'none'; base-uri 'none'";
 const css='body{margin:0;background:#f9f6ef;color:#153735;font:16px system-ui;line-height:1.5}main{max-width:44rem;margin:auto;padding:24px}h1,h2{font-family:Georgia,serif}section{border:1px solid #bccdc3;background:white;border-radius:12px;padding:18px;margin:16px 0}a{color:#174940}label{display:block;margin:.75rem 0}input:not([type=checkbox]),textarea{display:block;width:100%;box-sizing:border-box;padding:.62rem;border:1px solid #849c93;border-radius:6px;background:#fff;color:inherit;font:inherit}button{background:#174940;color:white;font:inherit;border:0;border-radius:6px;padding:.75rem 1rem;cursor:pointer}button[disabled]{opacity:.6}small{display:block}pre{white-space:pre-wrap;word-break:break-word}output{display:block;margin:.5rem 0;font-weight:bold}.grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(135px,1fr));gap:10px}[hidden]{display:none!important}';
 return new Response('<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>'+escape(title)+'</title><style>'+css+'</style><main><small>BEACH STAY SEASPRAY · UNIT 202C</small><h1>'+escape(title)+'</h1>'+markup+'</main>'+(script?'<script nonce="'+nonce+'">'+script+'</script>':'')+'</html>',{headers:{...headers,'Content-Type':'text/html; charset=utf-8','Content-Security-Policy':csp}});
}
