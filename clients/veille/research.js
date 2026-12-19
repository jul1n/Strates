import {endpoint} from './config.js';

export const identity=r=>r.id?'rss:'+r.id:r.localKey||r.key||(r.doi?'doi:'+r.doi.trim().toLowerCase():r.link||r.title);
export const metadata=new WeakMap();
export const words=r=>[r.title,(r.blocks||[]).filter(([k])=>!['img','video','embed'].includes(k)).map(x=>x[1]).join(' ')||r.summary,r.crossref].filter(Boolean).join('. ');
export async function digest(text){
 const bytes=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(String(text)));
 return Array.from(new Uint8Array(bytes),n=>n.toString(16).padStart(2,'0')).join('');
}
export function notes(row,section,owner,csrf,node,t,signal){
 if(!owner||!csrf||!navigator.onLine)return;
 const box=node('details',null,'sharedNote'),state=node('small'),area=node('textarea'),save=node('button',t('pushNote')),other=node('pre');
 area.oninput=()=>area.dataset.dirty='1';area.maxLength=6000;area.disabled=save.disabled=true;area.setAttribute('aria-label',t('shared'));
 const local=node('button',t('fromDevice'));
 local.hidden=!row.note;local.disabled=true;
 local.onclick=()=>{if(!area.value||confirm(t('replace'))){area.value=row.note;area.dataset.dirty='1';}};
 box.append(node('summary',t('shared')),node('small',t('privacyNote')),area,save,local,state,other);
 section.append(box);
 let rev=null;
 async function request(write){
  save.disabled=true;state.textContent=t('loading');
  try{
   const body=new URLSearchParams({_csrf:csrf,owner,key:await digest(identity(row))});
   if(write){body.set('rev',rev);body.set('note',area.value);}
   const res=await fetch(endpoint+'?c=veille&a=notes',{method:'POST',body,signal,redirect:'error',cache:'no-store'});
   if(!res.ok&&res.status!==409)throw Error();
   const data=await res.json();
   if(!Number.isInteger(data.rev))throw Error();
   rev=data.rev;
   if(res.status===409){
    other.textContent=t('remoteNote')+'\n'+data.note;
    state.textContent=t('conflict');save.textContent=t('replaceRemote');
   }else{
    other.textContent='';save.textContent=t('pushNote');
    if(!write)area.value=data.note;else if(area.value===body.get('note'))delete area.dataset.dirty;
    state.textContent=write?t('done'):'';
   }
   area.disabled=local.disabled=save.disabled=false;
  }catch{state.textContent=t('failed');save.disabled=rev===null;}
 }
 box.ontoggle=()=>{if(box.open&&rev===null)request(false);};
 save.onclick=()=>{if(!other.textContent||confirm(t('replaceRemote')))request(true);};
}

export function notices(paper){
 const alerts=[];
 for(const field of ['updated-by','update-to']){
  for(const item of paper[field]||[]){
   if(/correct|retract|errat|concern|withdraw|removal|corrigend/i.test(item.type||item.label))
    alerts.push([field,item.type||item.label,item.DOI]);
  }
 }
 for(const [type,rels] of Object.entries(paper.relation||{})){
  if(/correct|retract|errat|concern|withdraw/i.test(type))
   for(const rel of rels)alerts.push(['relation',type,rel.id]);
 }
 return alerts;
}
export function alerts(box,items,node,t){
 for(const [direction,type,id] of items){
  const line=node('p',t(direction==='update-to'?'noticeFor':direction==='updated-by'?'noticeFrom':'relatedNotice')+' · '+type+' ','warning');
  if(/^10\.\d+\//.test(id)){
   const a=node('a',id);a.href='https://doi.org/'+encodeURI(id);a.target='_blank';a.rel='noreferrer';line.append(a);
  }
  box.append(line);
 }
}
export async function openCopy(doi){
 const request=async url=>{
  const res=await fetch(url,{credentials:'omit',referrerPolicy:'no-referrer',signal:AbortSignal.timeout(8500)});
  if(!res.ok)throw Error();
  return res.json();
 };
 const key=encodeURIComponent(doi);
 const results=await Promise.allSettled([
  request('https://api.openalex.org/works/https://doi.org/'+key).then(w=>{
   if(w.doi?.toLowerCase()!=='https://doi.org/'+doi.toLowerCase())return [];
   return (w.locations||[]).filter(x=>x.is_oa).map(x=>x.pdf_url);
  }),
  request('https://api.archives-ouvertes.fr/search/?q='+encodeURIComponent('doiId_s:"'+doi.replace(/["\\]/g,'')+'"')+'&fl=doiId_s,fileMain_s&wt=json').then(w=>
   w.response.docs.filter(x=>x.doiId_s?.toLowerCase()===doi.toLowerCase()).map(x=>x.fileMain_s))
 ]);
 const links=results.flatMap(r=>r.status==='fulfilled'?r.value:[]).filter(u=>/^https:\/\//i.test(u));
 return {url:links[0],partial:results.some(r=>r.status==='rejected')};
}
