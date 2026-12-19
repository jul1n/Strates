import {openCopy,notices,alerts} from './research.js';
const fold=s=>(s||'').normalize('NFKD').toLowerCase().replace(/[^\p{L}\p{N}]/gu,'');
const valid=s=>/^10\.\d{4,9}\/\S+$/i.test(s||'');
export async function lookup(row){
 const doi=valid(row.doi)?row.doi:'';
 const url='https://api.crossref.org/works'+(doi?'/'+encodeURIComponent(doi):
 '?rows=4&query.title='+encodeURIComponent(row.title.slice(0,400)));
 const res=await fetch(url,{credentials:'omit',referrerPolicy:'no-referrer',signal:AbortSignal.timeout(10000)});
 if(!res.ok)throw Error();
 const {message}=await res.json();
 const hits=doi?[message].filter(x=>x.DOI?.toLowerCase()===doi.toLowerCase()):
 message.items.filter(x=>valid(x.DOI)&&fold(x.title?.[0])===fold(row.title)&&fold(row.title).length>=24);
 if(hits.length!==1)return null;
 const paper=hits[0];
 const raw=String(paper.abstract||'').slice(0,50000).replace(/<[^>]*>/g,' ');
 const doc=new DOMParser().parseFromString('<a>'+raw.replaceAll('<','&lt;').replaceAll('&nbsp;',' ')+'</a>','application/xml');
 const abstract=doc.querySelector('parsererror')?raw:doc.documentElement.textContent;
 return {notices:notices(paper),doi:paper.DOI,abstract:abstract.replace(/\s+/g,' ').trim()};
}
export function sciencePanel(row,section,node,t){
 const length=Math.max(row.summary?.length||0,(row.blocks||[]).filter(([k])=>!['img','video','embed'].includes(k)).reduce((n,b)=>n+b[1].length,0));
 if(!row.pdf&&!valid(row.doi)&&(length>650||!row.title))return;
 const box=node('div',null,'researchLinks'),msg=node('small'),body=node('p');
 function link(href,label){
  if(!/^https?:\/\//i.test(href))return;
  const a=node('a',label,'btn');a.rel='noopener noreferrer';a.target='_blank';a.href=href;box.append(a);
 }
 const publisher=doi=>link('https://doi.org/'+encodeURI(doi).replaceAll('#','%23'),t('publisherLink'));
 if(row.pdf)link(row.pdf,t('openPDF'));
 if(valid(row.doi))publisher(row.doi);
 else if(row.link)link(row.link,t('publisherLink'));
 const checkOA=()=>{
  if(!valid(row.doi)||row.pdf||box.querySelector('.oa'))return;
  const oa=node('button',t('oaFind'),'oa'),status=node('small',t('oaHint'));
  box.append(oa,status);
  oa.onclick=async()=>{
   oa.disabled=true;status.textContent=t('loading');
   try{
    const hit=await openCopy(row.doi);
    if(hit.url){row.pdf=hit.url;link(hit.url,t('openPDF')+' · '+new URL(hit.url).hostname);oa.remove();status.remove();}
    else status.textContent=t(hit.partial?'oaPartial':'oaMissing');
   }catch{status.textContent=t('failed');}
   finally{oa.disabled=false;}
  };
  if(localStorage.getItem('strates.oa')==='yes'&&navigator.onLine)oa.click();
 };
 const alertBox=node('div');
 box.append(alertBox);
 alerts(alertBox,row.notices||notices(row.science||{}),node,t);
 checkOA();
 if(row.crossref)body.textContent=row.crossref;
 if(row.title||valid(row.doi)){
  const btn=node('button',t('checkPaper'));box.append(btn);
  msg.textContent=t(valid(row.doi)?'sendDoi':'sendTitle');
  btn.onclick=async()=>{
   btn.disabled=true;msg.textContent=t('loading');
   try{
    const hit=await lookup(row);
    if(!box.isConnected)return;
    if(!hit){msg.textContent=t('noMatchPaper');return;}
    if(!valid(row.doi))publisher(hit.doi);
    row.doi=hit.doi;row.notices=hit.notices;
    alertBox.replaceChildren();alerts(alertBox,hit.notices,node,t);checkOA();
    if(hit.abstract)row.crossref=hit.abstract;
    body.textContent=row.crossref||'';msg.textContent=hit.abstract?'Crossref · '+hit.doi:t('noAbstract');
    btn.remove();
   }catch{msg.textContent=t('failed');btn.disabled=false;}
  };
 }else if(row.crossref){body.textContent=row.crossref;msg.textContent='Crossref';}
 box.append(msg,body);section.append(box);
}
