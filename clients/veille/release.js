export const version='0.15.0';
export async function updates(check,apply,t,notify){
 check.textContent='Strates '+version+' · '+t('checkVersion');
 if(!('serviceWorker' in navigator)){check.disabled=true;return;}
 let applying=false,reg;
 navigator.serviceWorker.addEventListener('controllerchange',()=>{if(applying)location.reload();});
 function ready(){
  if(!reg.waiting||!navigator.serviceWorker.controller)return;
  apply.hidden=false;check.textContent=t('updateReady');
  check.onclick=apply.onclick=()=>{
   if(!reg.waiting){location.reload();return;}
   applying=true;reg.waiting.postMessage('activate');
  };
 }
 async function checkNow(manual){
  try{
   if(!reg){
    reg=await navigator.serviceWorker.register('./sw.js',{updateViaCache:'none'});
    function watch(){
     const w=reg.installing;
     w?.addEventListener('statechange',()=>{if(w.state==='installed')setTimeout(ready,50);});
    }
    reg.addEventListener('updatefound',watch);watch();
   }
   if(navigator.onLine)await reg.update();
   else throw Error();
   ready();
   if(manual&&!reg.waiting)notify(t(reg.installing?'loading':'currentVersion'));
  }catch{if(manual)notify(t('network'));}
 }
 check.onclick=()=>checkNow(true);
 await checkNow(false);
}
