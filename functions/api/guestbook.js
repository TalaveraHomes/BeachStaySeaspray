const noCache='no-store';
const maxPhoto=520000;
const maxBody=1600000;
const json=(payload,status=200)=>new Response(JSON.stringify(payload),{status,headers:{'content-type':'application/json; charset=utf-8','cache-control':noCache,'x-content-type-options':'nosniff'}});
const moderator=async (request,env)=>{
 const expected=env.GUESTBOOK_ADMIN_TOKEN;
 const received=request.headers.get('authorization')||'';
 if(typeof expected!=='string'||expected.length<32||received.length>250||!received.startsWith('Bearer '))return false;
 const encoder=new TextEncoder();
 const [a,b]=await Promise.all([crypto.subtle.digest('SHA-256',encoder.encode(expected)),crypto.subtle.digest('SHA-256',encoder.encode(received.slice(7)))]);
 return crypto.subtle.timingSafeEqual(a,b);
};
const sameSite=(request,origin)=>request.headers.get('origin')===origin;
const idValid=id=>typeof id==='string'&&/^[a-f0-9-]{36}$/.test(id);
function asText(f,field,max,min=1){
 const v=f.get(field);return typeof v==='string'&&v.trim().length>=min&&v.trim().length<=max?v.trim():null;
}
function cleanJpeg(buf){
 const b=new Uint8Array(buf);
 if(b.length<16||b[0]!==255||b[1]!==216||b.at(-2)!==255||b.at(-1)!==217)return null;
 const out=new Uint8Array(b.length);out.set(b.subarray(0,2));let i=2,j=2,frame=false;
 while(i<b.length-3){
  if(b[i]!==255)return null;
  const marker=b[i+1],n=(b[i+2]<<8)|b[i+3];
  if(n<2||i+2+n>b.length)return null;
  if(marker===192||marker===193||marker===194){if(n<8)return null;const height=b[i+5]*256+b[i+6],width=b[i+7]*256+b[i+8];if(!width||!height||width>1400||height>1400)return null;frame=true;}
  if(marker===218){if(!frame)return null;out.set(b.subarray(i),j);return out.slice(0,j+b.length-i).buffer;}
  if(!(marker>=225&&marker<=239)&&marker!==254){out.set(b.subarray(i,i+2+n),j);j+=2+n;}
  i+=2+n;
 }
 return null;
}
async function limit(db,env,req){
 if(typeof env.GUESTBOOK_RATE_KEY!=='string'||env.GUESTBOOK_RATE_KEY.length<32)return false;
 const ip=req.headers.get('CF-Connecting-IP')||'unknown';
 const day=Math.floor(Date.now()/86400000);
 const enc=new TextEncoder(),key=await crypto.subtle.importKey('raw',enc.encode(env.GUESTBOOK_RATE_KEY),{name:'HMAC',hash:'SHA-256'},false,['sign']);
 const digest=await crypto.subtle.sign('HMAC',key,enc.encode(day+':'+ip));
 const clientKey=Array.from(new Uint8Array(digest),x=>x.toString(16).padStart(2,'0')).join('');
 const row=await db.prepare('INSERT INTO guestbook_limits(client_key,window,n) VALUES(?,?,1) ON CONFLICT(client_key,window) DO UPDATE SET n=n+1 RETURNING n').bind(clientKey,day).first();
 await db.prepare('DELETE FROM guestbook_limits WHERE window < ?').bind(day-1).run();
 return row.n<=7;
}
async function boundedForm(req){
 const len=Number(req.headers.get('content-length')||0);
 if(len>maxBody||!req.body)return null;
 const parts=[];let size=0;const reader=req.body.getReader();
 while(true){const chunk=await reader.read();if(chunk.done)break;size+=chunk.value.byteLength;if(size>maxBody){await reader.cancel();return null;}parts.push(chunk.value);}
 const contentType=req.headers.get('content-type')||'';
 if(!contentType.startsWith('multipart/form-data;'))return null;
 return new Response(new Blob(parts),{headers:{'content-type':contentType}}).formData().catch(()=>null);
}
export async function onRequest({request,env}){
 const db=env.GUESTBOOK_DB;if(!db)return json({error:'The guest book is not ready yet.'},503);
 const url=new URL(request.url),isAdmin=url.searchParams.has('moderate');
 try{
 if(request.method==='GET'){
  if(url.searchParams.has('feedback')){
   if(!(await moderator(request,env)))return json({error:'Unauthorized.'},401);
   const data=await db.prepare('SELECT id,note,created FROM stay_feedback ORDER BY created DESC LIMIT 100').all();
   return json({feedback:data.results});
  }
  if(isAdmin&&!(await moderator(request,env)))return json({error:'Unauthorized.'},401);
  if(url.searchParams.has('photo')){
   const id=url.searchParams.get('photo'),index=url.searchParams.get('index');
   if(!idValid(id)||!['0','1','2'].includes(index))return json({error:'Not found.'},404);
   const row=await db.prepare("SELECT p.jpg FROM memory_photos p JOIN memories m ON p.entry_id=m.id WHERE p.entry_id=? AND p.position=? AND (m.status='approved' OR ?=1)").bind(id,Number(index),isAdmin?1:0).first();
   if(!row)return json({error:'Not found.'},404);
   return new Response(new Uint8Array(row.jpg),{headers:{'content-type':'image/jpeg','cache-control':noCache,'x-content-type-options':'nosniff','cross-origin-resource-policy':'same-origin','content-security-policy':"default-src 'none'"}});
  }
  const fields='id,name,hometown,memory,photo_count AS photoCount';
  const result=isAdmin
   ?await db.prepare('SELECT '+fields+",status FROM memories WHERE status!='rejected' ORDER BY CASE status WHEN 'pending' THEN 0 ELSE 1 END,created DESC LIMIT 100").all()
   :await db.prepare('SELECT '+fields+" FROM memories WHERE status='approved' ORDER BY created DESC LIMIT 50").all();
  return json({entries:result.results});
 }
 if(request.method!=='POST')return json({error:'Method not allowed.'},405);
 if(!sameSite(request,url.origin))return json({error:'Please open the guest book directly.'},403);
 if(isAdmin){
  if(!(await moderator(request,env)))return json({error:'Unauthorized.'},401);
  if(Number(request.headers.get('content-length')||0)>1000||!(request.headers.get('content-type')||'').startsWith('application/json'))return json({error:'Invalid choice.'},400);
  const raw=await request.text();if(raw.length>1000)return json({error:'Invalid choice.'},400);
  const body=JSON.parse(raw);
  if(!idValid(body?.id)||!['approved','rejected'].includes(body?.status))return json({error:'Invalid choice.'},400);
  if(body.status==='rejected'){
   await db.batch([db.prepare('DELETE FROM memory_photos WHERE entry_id=?').bind(body.id),db.prepare('DELETE FROM memories WHERE id=?').bind(body.id)]);
  }else{await db.prepare("UPDATE memories SET status='approved' WHERE id=?").bind(body.id).run();}
  return json({ok:true});
 }
 if(typeof env.GUESTBOOK_RATE_KEY!=='string'||env.GUESTBOOK_RATE_KEY.length<32)return json({error:'The guest book is not ready yet.'},503);
 if(!(await limit(db,env,request)))return json({error:'Too many attempts today. Please try again tomorrow.'},429);
 const form=await boundedForm(request);
 if(!form)return json({error:'The photos or entry are too large.'},413);
 if(url.searchParams.has('feedback')){
  const note=asText(form,'note',1400,3);
  if(!note||form.get('website')||form.getAll('photos').length)return json({error:'Please enter your feedback before sending.'},400);
  await db.prepare('INSERT INTO stay_feedback(id,note) VALUES(?,?)').bind(crypto.randomUUID(),note).run();
  return json({ok:true},201);
 }
 const name=asText(form,'name',60),home=asText(form,'hometown',80),memory=asText(form,'memory',900,3);
 if(!name||!home||!memory||form.get('consent')!=='on')return json({error:'Please add your name, hometown, memory, and permission to display the entry.'},400);
 if(form.get('website'))return json({error:'Could not save this entry.'},400);
 const photos=form.getAll('photos');
 if(photos.length>3)return json({error:'Please choose no more than three photos.'},400);
 const id=crypto.randomUUID(),writes=[db.prepare('INSERT INTO memories(id,name,hometown,memory,photo_count) VALUES(?,?,?,?,?)').bind(id,name,home,memory,photos.length)];
 for(const [i,photo] of photos.entries()){
  if(!(photo instanceof File)||photo.type!=='image/jpeg'||photo.size>maxPhoto)return json({error:'One photo is too large or uses an unsupported format.'},400);
  const cleaned=cleanJpeg(await photo.arrayBuffer());
  if(!cleaned)return json({error:'One photo could not be processed.'},400);
  writes.push(db.prepare('INSERT INTO memory_photos(entry_id,position,jpg) VALUES(?,?,?)').bind(id,i,cleaned));
 }
 await db.batch(writes);return json({ok:true},201);
 }catch{return json({error:'The guest book is temporarily unavailable.'},503);}
}
