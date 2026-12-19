// Private service binding only. Keep public endpoints and preview URLs disabled.
const from='requests@notify.beachstayseaspray.com';
const office='frontdeskres@seaspraycondos.com';
const email=s=>typeof s==='string'&&s.length<=254&&/^[^\s@<>,;]+@[^\s@<>,;]+\.[^\s@<>,;]+$/.test(s);
const idOK=s=>/^[A-F0-9]{8}$/.test(s||'');
const bookingSubject=/^(?:TEST: )?New 202C stay request \| 20\d{2}-\d{2}-\d{2} to 20\d{2}-\d{2}-\d{2} \| [A-F0-9]{8}$/;
const base='https://beachstayseaspray.com';
const rejected=(status=400)=>Response.json({ok:false},{status});
const response=sent=>Response.json({ok:!!sent?.messageId});
export default { async fetch(request,env){
 const url=new URL(request.url),path=url.pathname;
 if(url.hostname!=='booking-mail.internal'||request.method!=='POST')return rejected(404);
 const owners=String(env.OWNER_RECIPIENTS||'').split(',').map(x=>x.trim().toLowerCase());
 if(owners.length!==2||new Set(owners).size!==2||!owners.every(email)||!env.SEND_EMAIL)return rejected(503);
 try{
  const raw=await request.text();if(raw.length>980000)return rejected(413);
  const p=JSON.parse(raw);
  if(path==='/deliver'){
   if(typeof p.subject!=='string'||!bookingSubject.test(p.subject)||typeof p.text!=='string'||p.text.length>2200)return rejected();
   return response(await env.SEND_EMAIL.send({from,to:owners,subject:p.subject,text:p.text}));
  }
  if(!idOK(p.id))return rejected();
  const link=base+'/owner-requests/'+p.id;
  if(path==='/alert-sms'){
   if(p.url!==link||env.SMS_ENABLED!=='true'||!/^AC[a-fA-F0-9]{32}$/.test(env.TWILIO_ACCOUNT_SID||'')||!/^MG[a-fA-F0-9]{32}$/.test(env.TWILIO_SERVICE_SID||'')||!/^\+1\d{10}$/.test(env.OWNER_SMS_TO||'')||!env.TWILIO_AUTH_TOKEN)return rejected(503);
   const r=await fetch('https://api.twilio.com/2010-04-01/Accounts/'+env.TWILIO_ACCOUNT_SID+'/Messages.json',{
    method:'POST',redirect:'error',signal:AbortSignal.timeout(5000),
    headers:{Authorization:'Basic '+btoa(env.TWILIO_ACCOUNT_SID+':'+env.TWILIO_AUTH_TOKEN),'Content-Type':'application/x-www-form-urlencoded'},
    body:new URLSearchParams({To:env.OWNER_SMS_TO,MessagingServiceSid:env.TWILIO_SERVICE_SID,Body:'New Seaspray 202C request. Review dates and price a proposal: '+link})
   });
   const result=await r.json();return Response.json({ok:r.ok&&typeof result.sid==='string'&&!['failed','undelivered'].includes(result.status)});
  }
  if(path==='/offer'){
   if(env.GUEST_EMAIL_ENABLED!=='true'||!email(p.to)||typeof p.text!=='string'||p.text.length>2200||!p.text.includes(base+'/stay-offer/'))return rejected(403);
   return response(await env.SEND_EMAIL.send({from,to:p.to,replyTo:owners[0],subject:'Your Seaspray 202C stay proposal | '+p.id,text:p.text}));
  }
  if(path==='/accepted'){
   if(p.url!==link)return rejected();
   return response(await env.SEND_EMAIL.send({from,to:owners,subject:'Guest accepted 202C proposal | '+p.id,text:'Review, sign, and submit the owner referral: '+link}));
  }
  if(path==='/referral'){
   if(env.OFFICE_EMAIL_ENABLED!=='true'||typeof p.pdf!=='string'||p.pdf.length>960000||!/^JVBERi0[A-Za-z0-9+/]+={0,2}$/.test(p.pdf)||p.pdf.length%4!==0)return rejected(403);
   return response(await env.SEND_EMAIL.send({from,to:office,replyTo:owners[0],subject:'Signed owner referral | Unit 202C | '+p.id,text:'Hello,\n\nPlease see the attached signed owner referral for Unit 202C. Please reply to confirm receipt and whether the reservation has been booked.\n\nThanks,\nEric and Cindy',attachments:[{filename:'Seaspray-202C-'+p.id+'-signed.pdf',content:p.pdf,type:'application/pdf',disposition:'attachment'}]}));
  }
  return rejected(404);
 }catch{return rejected(424);}
}};
