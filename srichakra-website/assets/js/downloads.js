(()=>{'use strict';
const m=document.getElementById('m');
const $=i=>document.getElementById(i),g=$('g'),pv=$('pv');let want=null,ok=false;
const cfg=window.SRICHAKRA||{};
/* With downloadGate on, the code must be created, emailed and checked by the server (see config.js).
   The PDFs are ordinary public files: to truly restrict them, the server must release them too. */
function save(b){const a=document.createElement('a');a.href='assets/pdf/'+b.dataset.f+'.pdf';a.download=b.dataset.f+'.pdf';document.body.appendChild(a);a.click();a.remove()}
const post=(u,d)=>fetch(u,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(d)}).then(r=>{if(!r.ok)throw Error(r.status)});
const err=(i,t)=>{$('e_'+i).textContent=t;$(i).setAttribute('aria-invalid',t?'true':'false');return !t};
const step=n=>{$('s1').hidden=n!==1;$('s2').hidden=n!==2;g.setAttribute('aria-labelledby',n===1?'gt':'to');g.scrollTop=0;$(n===1?'fn':'co').focus()};
const RULE={fn:v=>/\p{L}{2,}/u.test(v)?'':'Please enter your full name.',cn:v=>v.length>1?'':'Please enter your company name.',
 em:v=>/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v)?'':'Please enter a valid email address.',
 mo:v=>{const d=v.replace(/[^\d]/g,'');return /^\+?[\d\s()-]+$/.test(v)&&(/^\s*\+?91/.test(v)&&d.length>10?/^91[6-9]\d{9}$/.test(d):v.trim()[0]==='+'?d.length>=8&&d.length<=15&&!d.startsWith('91'):/^[6-9]\d{9}$/.test(d))?'':'Please enter a valid mobile number with country code.'}};
const chk=i=>err(i,RULE[i]($(i).value.trim()));
function send(){
  const bad=Object.keys(RULE).filter(i=>!chk(i));
  if(bad.length){$(bad[0]).focus();return}
  pv.showModal();pv.scrollTop=0;$('pt').focus({preventScroll:true});
}
async function agree(){
  const e=$('em').value.trim(),t=$('ag');t.disabled=true;
  try{await post(cfg.codeSendUrl,{full_name:$('fn').value.trim(),company:$('cn').value.trim(),email:e,mobile:$('mo').value.trim(),marketing:$('mk').checked,document:want?want.dataset.f:''})}
  catch(x){t.disabled=false;pv.close();err('em','We couldn’t send the code. Please try again, or email info@srichakra.in.');return}
  t.disabled=false;pv.close();$('to').textContent=e;$('co').value='';err('co','');step(2);
}
async function verify(){
  try{await post(cfg.codeVerifyUrl,{email:$('em').value.trim(),code:$('co').value.trim(),document:want?want.dataset.f:''})}
  catch(x){err('co','That code isn’t right. Please check and try again.');$('co').focus();return}
  ok=true;g.close();if(want)save(want);
}
document.addEventListener('click',e=>{
  const b=e.target.closest('button[data-u]');if(!b||b.disabled)return;
  if(ok||!cfg.downloadGate){save(b);return}
  want=b;$('gf').textContent='We’ll email you a code. Once you’re verified, you can download '+(b.closest('li')?b.closest('li').id+' and the other documents.':'the Company Profile and the other documents.');
  g.showModal();step(1);
});
$('b1').onclick=send;$('ag').onclick=agree;for(const b of[$('no'),pv.querySelector('.x')])b.onclick=()=>pv.close();$('b2').onclick=verify;$('bk').onclick=()=>step(1);g.querySelector('.x').onclick=()=>g.close();
g.addEventListener('close',()=>want?.focus());
for(const i in RULE)$(i).addEventListener('input',()=>{if($(i).getAttribute('aria-invalid')==='true'&&!RULE[i]($(i).value.trim()))err(i,'')});
g.addEventListener('keydown',e=>{if(e.key==='Enter'&&e.target.matches('input:not([type=checkbox])')){e.preventDefault();$('s1').hidden?verify():send()}});
})();
