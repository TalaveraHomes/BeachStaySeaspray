import {PDFDocument,StandardFonts,rgb} from 'pdf-lib';
import {referralPDF} from './referral-template.js';
export async function makeReferral(i,notes=''){
 const doc=await PDFDocument.load(referralPDF),page=doc.getPages()[0],font=await doc.embedFont(StandardFonts.HelveticaBold),height=page.getHeight();
 const safe=s=>String(s).normalize('NFC').replace(/\s+/g,' ').trim();
 const put=(x,top,w,value)=>{
  const text=safe(value);if(!text)return;
  let size=9;
  while(size>6&&font.widthOfTextAtSize(text,size)>w-4)size-=.25;
  if(font.widthOfTextAtSize(text,size)>w-4)throw Error('A value does not fit the official form.');
  page.drawRectangle({x,y:height-top-11,width:w,height:11,color:rgb(1,1,1)});
  page.drawText(text,{x:x+2,y:height-top-8.8,size,font,color:rgb(.06,.14,.20)});
 };
 const date=s=>s.slice(5,7)+'/'+s.slice(8,10)+'/'+s.slice(0,4);
 put(65,534.5,57,'202C'); put(302,402.9,95,(i.nightly/100).toFixed(2));
 put(95,551.4,197,i.guest_name);put(353,551.4,214,i.guests);put(107,568.6,188,i.guest_phone);put(363,568.6,204,i.guest_email);
 put(109,602.6,154,date(i.check_in));put(365,602.6,204,date(i.check_out));put(202,619.7,366,notes);
 // Deliberately leave the pet fields and owner signature untouched for the owner to complete.
 return await doc.save();
}
