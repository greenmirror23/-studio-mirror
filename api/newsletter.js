const {createHmac,randomBytes,createCipheriv,createDecipheriv}=require('node:crypto')
const env=process.env, site='https://studiomirror.fr'
const mac=s=>createHmac('sha256',env.SM_SECRET).update(s).digest()
const hash=s=>mac(s).toString('hex')
function seal(email,day){
 const iv=mac('iv/'+email+'/'+day).subarray(0,12)
 const cipher=createCipheriv('aes-256-gcm',mac('confirm-v1'),iv)
 return Buffer.concat([iv,cipher.update(JSON.stringify([email,day])),cipher.final(),cipher.getAuthTag()]).toString('base64url')
}
function open(token){
 const raw=Buffer.from(token,'base64url')
 const d=createDecipheriv('aes-256-gcm',mac('confirm-v1'),raw.subarray(0,12))
 d.setAuthTag(raw.subarray(-16))
 const [email,hour]=JSON.parse(Buffer.concat([d.update(raw.subarray(12,-16)),d.final()]).toString())
 if(Date.now()>hour*3600000+25*3600000)throw Error()
 return email
}
async function call(url,options,missing=false){
 const r=await fetch(url,{...options,signal:AbortSignal.timeout(6000)})
 if(missing&&r.status===404)return null
 if(!r.ok)throw Error('Provider '+r.status)
 return r.json()
}
const resend=(path,data,key)=>call('https://api.resend.com/'+path,{method:data?'POST':'GET',headers:{Authorization:'Bearer '+env.RESEND_API_KEY,'Content-Type':'application/json',...(key?{'Idempotency-Key':key}:{})},body:data?JSON.stringify(data):undefined},!data)
const stripe=(path,data,key)=>call('https://api.stripe.com/v1/'+path,{method:data?'POST':'GET',headers:{Authorization:'Bearer '+env.SM_STRIPE_KEY,'Stripe-Version':'2026-12-16.endive','Content-Type':'application/x-www-form-urlencoded',...(key?{'Idempotency-Key':key}:{})},body:data?new URLSearchParams(data):undefined})
const mail=(email,subject,content,key)=>resend('emails',{from:'Studio Mirror <'+env.SM_FROM+'>',to:[email],subject,html:'<div style="background:#fffaf4;color:#29221d;max-width:520px;padding:32px;font:16px/1.6 Arial,sans-serif"><b style="letter-spacing:3px">STUDIO MIRROR</b>'+content+'<p style="font-size:12px">Studio Mirror · <a href="'+site+'">studiomirror.fr</a> · Contact : greenmirror23@gmail.com</p></div>'},key)
const limits=new Map()
function tooOften(ip){
 const minute=Math.floor(Date.now()/60000)
 if(limits.size>5000)limits.clear()
 const k=hash(ip),old=limits.get(k)
 const count=old?.minute===minute?old.count+1:1
 limits.set(k,{minute,count})
 return count>8
}
module.exports=async(req,res)=>{
 res.setHeader('Cache-Control','no-store')
 const ready=!!(env.SM_LIVE==='yes'&&env.SM_FROM&&env.RESEND_API_KEY&&env.SM_SEGMENT&&env.SM_STRIPE_KEY&&env.SM_COUPON&&env.SM_SECRET?.length>=32)
 if(req.method==='GET')return res.status(200).json({ready})
 const fail=n=>res.status(n).json({ok:false})
 if(req.method!=='POST')return fail(405)
 if(!ready)return fail(503)
 if(![site,'https://www.studiomirror.fr'].includes(req.headers.origin)||!req.headers['content-type']?.startsWith('application/json'))return fail(403)
 if(tooOften(req.headers['x-real-ip']||req.socket?.remoteAddress||'unknown'))return fail(429)
 const {email:input,consent,token}=req.body||{}
 const hour=Math.floor(Date.now()/3600000)
 try{
 if(!token){
 const email=typeof input==='string'?input.trim().toLowerCase():''
 if(consent!==true||email.length>254||!/^[^\s@<>]+@[^\s@<>]+\.[^\s@<>]+$/.test(email))return fail(400)
 const link=site+'/#lettre='+seal(email,hour)
 await mail(email,'Confirmez votre inscription à Studio Mirror','<h1>Une dernière étape</h1><p>Confirmez votre adresse pour recevoir nos nouveautés, nos offres et votre code de réduction de 10 % sur votre première commande.</p><p><a style="color:#fff;background:#29221d;padding:12px 18px;display:inline-block;border-radius:28px" href="'+link+'">Confirmer mon inscription</a></p><p>Lien valable 24 h. Si vous n’avez rien demandé, ignorez cet e-mail. Aucune inscription ne sera effectuée.</p>','confirm-'+hash(email+'/'+hour))
 return res.status(200).json({ok:true})
 }
 let email
 try{if(typeof token!=='string'||token.length>600)throw Error();email=open(token)}catch{return fail(400)}
 const id=hash('offer/'+email),code='SM'+id.slice(0,14).toUpperCase()
 let promo=(await stripe('promotion_codes?code='+code+'&limit=1')).data[0]
 if(!promo)promo=await stripe('promotion_codes',{'promotion[type]':'coupon','promotion[coupon]':env.SM_COUPON,code,max_redemptions:'1','restrictions[first_time_transaction]':'true','metadata[source]':'studio-newsletter'},'sm-'+id)
 if(promo.promotion?.coupon!==env.SM_COUPON||promo.max_redemptions!==1)throw Error()
 if(!promo.active&&!promo.times_redeemed)throw Error()
 const contact=await resend('contacts/'+encodeURIComponent(email))
 if(contact?.unsubscribed)return fail(409)
 if(!contact)await resend('contacts',{email,segments:[{id:env.SM_SEGMENT}]})
 else{
 const segments=await resend('contacts/'+contact.id+'/segments')
 if(segments.has_more&&!segments.data.some(x=>x.id===env.SM_SEGMENT))return fail(409)
 if(!segments.data.some(x=>x.id===env.SM_SEGMENT))await resend('contacts/'+contact.id+'/segments/'+env.SM_SEGMENT,{})
 }
 if(promo.times_redeemed)return res.status(200).json({used:true})
 await mail(email,'Bienvenue chez Studio Mirror · Vos 10 %','<h1>Bienvenue dans l’atelier</h1><p>Voici votre code personnel de 10 % sur votre première commande de lampes Studio Mirror.</p><p style="font-size:21px;letter-spacing:2px"><b>'+code+'</b></p><p>À saisir une seule fois dans « Ajouter un code promotionnel » au paiement.</p><a href="'+site+'">Découvrir la collection</a><p>Pour vous désinscrire, <a href="mailto:greenmirror23@gmail.com?subject=Desinscription%20Studio%20Mirror">écrivez-nous</a> ou utilisez le lien dans chaque newsletter.</p>','welcome-'+id+'-'+hour)
 return res.status(200).json({ok:true})
 }catch{return fail(502)}
}