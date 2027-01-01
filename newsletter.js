(()=>{
const box=document.querySelector('#sm-letter')
if(!box)return
const api='/api/newsletter', key='studio-letter-v1'
const remember=value=>{try{localStorage.setItem(key,value)}catch{}}
const seen=()=>{try{return Number(localStorage.getItem(key))>Date.now()}catch{return false}}
const preview=location.hostname==='localhost'||location.hostname==='127.0.0.1'
const dialog=document.createElement('dialog')
dialog.id='sm-invite'
const style=document.createElement('style')
style.textContent=`
#sm-invite{margin:auto;padding:0;border:0;border-radius:22px;width:min(760px,92vw);max-height:92dvh;background:#fffaf4;color:#29221d;box-shadow:0 20px 90px #22160035;text-align:left;font:400 16px/1.45 Jost,sans-serif}
#sm-invite::backdrop{background:#211c1866;backdrop-filter:blur(4px)}
#sm-invite .sm-grid{display:grid;grid-template-columns:42% 1fr}
#sm-invite img{height:100%;width:100%;object-fit:cover;min-height:0}
#sm-invite .sm-copy{padding:50px 36px 28px}
#sm-invite .sm-close{position:absolute;right:10px;top:10px;width:36px;height:36px;border-radius:50%;border:0;background:#fffaf4;color:#211912;font:24px/1 sans-serif;cursor:pointer}
#sm-invite h2{font:400 clamp(30px,4vw,40px)/1.07 Jost,sans-serif;letter-spacing:-.04em;margin:15px 0}
#sm-invite p{margin:0 0 18px;font-size:16px}
#sm-invite small{font-size:11px;letter-spacing:.2em;text-transform:uppercase}
#sm-invite form,#sm-letter form{display:grid;gap:12px;width:100%;border:0;padding:0}
:is(#sm-invite,#sm-letter) form input[type=email]{box-sizing:border-box;width:100%;background:white;color:#28221c;padding:12px 14px;border:1px solid #baafa3;border-radius:9px;font:inherit;min-height:46px}
:is(#sm-invite,#sm-letter) form button{background:#29221d;color:white;border:1px solid #ffffff50;min-height:46px;border-radius:30px;font:500 15px Jost,sans-serif;text-transform:none;letter-spacing:normal;padding:10px;cursor:pointer}
:is(#sm-invite,#sm-letter) form label{display:flex;align-items:flex-start;gap:9px;font:400 14px/1.35 Jost,sans-serif}
:is(#sm-invite,#sm-letter) form input[type=checkbox]{appearance:auto;accent-color:#875436;flex:none;width:16px;height:16px;margin:2px 0}
:is(#sm-invite,#sm-letter) .sm-info{font-size:12px;line-height:1.4;opacity:.82}
:is(#sm-invite,#sm-letter) [role=status]{font-size:15px;line-height:1.4}
#sm-invite .sm-skip{border:none;background:none;text-decoration:underline;text-underline-offset:3px;display:block;margin:10px auto 0;color:inherit;cursor:pointer;padding:7px}
@media(max-width:620px){#sm-invite .sm-grid{display:block}#sm-invite img{height:clamp(90px,22dvh,185px);object-position:50% 44%}#sm-invite .sm-copy{padding:18px 22px}#sm-invite h2{margin:8px 0}#sm-invite p{margin-bottom:12px}}
`
document.head.append(style)
dialog.innerHTML=`<div class="sm-grid"><img loading="lazy" src="/assets/img/ambre-situ-600.webp" alt="La lampe Ambre allumée"><div class="sm-copy"><button type="button" class="sm-close" aria-label="Fermer">×</button><small>Studio Mirror</small><h2 id="sm-title">10 % sur votre première commande</h2><p>Entrez dans l’atelier. Découvrez nos nouvelles lampes et nos prochains coloris en avant-première.</p><div class="sm-slot"></div><button class="sm-skip" type="button">Plus tard</button></div></div>`
dialog.setAttribute('aria-labelledby','sm-title')
document.body.append(dialog)
const slot=dialog.querySelector('.sm-slot')
dialog.onclick=e=>{if(e.target===dialog||e.target.closest('.sm-close,.sm-skip'))dialog.close()}
dialog.onclose=()=>{if(!seen())remember(Date.now()+30*86400000)}
async function post(data){
 if(preview)throw Error('preview')
 const r=await fetch(api,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(data),signal:AbortSignal.timeout(18000)})
 if(!r.ok)throw Error(String(r.status))
 return r.json()
}
function mount(parent){
 parent.innerHTML=`<form><input type="email" required autocomplete="email" name="email" maxlength="254" aria-label="Adresse e-mail" placeholder="Votre adresse e-mail"><label><input type="checkbox" required name="consent">Je souhaite recevoir les nouveautés et les offres de Studio Mirror par e-mail.</label><button>Recevoir mes 10 %</button><span class="sm-info">Confirmez votre inscription par e-mail pour recevoir votre code de bienvenue. Désinscription à tout moment depuis chaque lettre.</span><details class="sm-info"><summary>Vos données</summary>Studio Mirror utilise votre adresse avec votre accord pour envoyer la lettre via Resend. Pour modifier ou supprimer vos données, écrivez à greenmirror23@gmail.com.</details></form><div role="status"></div>`
 const form=parent.querySelector('form'),status=parent.lastElementChild,btn=form.querySelector('button')
 form.onsubmit=async e=>{
 e.preventDefault()
 if(btn.disabled)return
 btn.disabled=true;status.textContent='Envoi en cours…'
 try{
 await post({email:form.elements.email.value.trim(),consent:form.elements.consent.checked})
 form.remove();status.textContent='Vérifiez votre boîte mail et vos indésirables. Confirmez votre adresse sous 24 h pour recevoir votre code.'
 remember(Date.now()+86400000)
 }catch{status.textContent=preview?'Aperçu local · Aucun e-mail envoyé.':'Envoi impossible pour le moment. Réessayez un peu plus tard.';btn.disabled=false}
 }
}
const token=location.hash.match(/^#lettre=([\w.-]+)$/)?.[1]
if(token){
 const photo=dialog.querySelector('img')
 photo.src='/collection-originale.jpeg'
 photo.alt='Quatre lampes Studio Mirror allumées, orange, violette, turquoise et rouge'
 style.textContent+=`
 #sm-invite img{display:block;object-position:50% 80%}
 @media(max-width:620px){#sm-invite img{height:min(66vw,36dvh)}}
 @media(min-width:621px){
 #sm-invite .sm-grid{position:relative}
 #sm-invite .sm-copy{grid-column:2}
 #sm-invite img{position:absolute;inset:0 auto 0 0;width:42%;object-position:50% 97%}
 }`
}
if(token)history.replaceState(null,'',location.pathname+location.search)
async function init(){
 if(!preview&&!(await (await fetch(api,{cache:'no-store'})).json()).ready)throw Error()
 mount(box);mount(slot)
 if(token){
 dialog.querySelector('h2').textContent='Encore un clic'
 dialog.querySelector('p').textContent='Confirmez votre inscription à la lettre Studio Mirror pour recevoir votre code de bienvenue.'
 slot.innerHTML='<button type="button" style="border:0;border-radius:32px;padding:14px 22px;background:#29221d;color:white;cursor:pointer">Confirmer mon inscription</button><div role="status"></div>'
 dialog.showModal()
 slot.firstChild.onclick=async()=>{
 const button=slot.firstChild;button.disabled=true;slot.lastChild.textContent='Confirmation en cours…'
 try{await post({token});remember(Date.now()+365*86400000);dialog.querySelector('h2').textContent='Bienvenue !';dialog.querySelector('p').textContent='Votre code a été envoyé par e-mail. Saisissez-le au paiement pour profiter de vos 10 %.';slot.replaceChildren();dialog.querySelector('.sm-skip').textContent='Découvrir les lampes'}
 catch(err){button.disabled=false;slot.lastChild.textContent=err.message==='400'?'Ce lien a expiré. Réinscrivez-vous en bas de page.':'Confirmation impossible. Réessayez ou contactez-nous.'}
 };return
 }
 const start=Date.now()
 const id=setInterval(()=>{
 if(seen()||Date.now()-start>120000){clearInterval(id);return}
 if(Date.now()-start<15000||document.hidden||document.querySelector('dialog[open],[aria-expanded="true"].menu-toggle')||document.activeElement.matches('input,textarea,select')||box.getBoundingClientRect().top<innerHeight)return
 clearInterval(id);dialog.showModal()
 },500)
}
init().catch(()=>{box.parentElement.hidden=true;if(token)alert('Inscription momentanément indisponible. Rouvrez votre lien plus tard.')})
})();
