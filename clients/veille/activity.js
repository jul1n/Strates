import {identity,words,digest} from './research.js';
const key=(owner,kind)=>'strates14:'+owner+':'+kind;
function read(name){
 try{return JSON.parse(localStorage.getItem(name)||'{}');}catch{return {};}
}
function put(name,value){
 try{localStorage.setItem(name,JSON.stringify(value));}catch{}
}
export const minutes=row=>Math.max(1,Math.ceil(words(row).trim().split(/\s+/).length/220));
export async function record(owner,row){
 if(!owner)return;
 const name=key(owner,'opens'),hash=await digest(identity(row)),history=read(name);
 delete history[hash];
 history[hash]={day:Date.now(),feed:String(row.feed||''),min:minutes(row)};
 put(name,Object.fromEntries(Object.entries(history).slice(-2000)));
}
export function activity(owner,catalog,t,node,box){
 const name=key(owner,'opens'),all=Object.values(read(name)).filter(x=>Date.now()-x.day<30*86400000);
 const counts=new Map();
 for(const x of all){
  const feed=catalog.get(x.feed)?.name||t('other');
  counts.set(feed,(counts.get(feed)||0)+1);
 }
 box.append(node('h3',t('activity')),node('p',all.length+' · '+t('opened')+' · '+all.reduce((a,x)=>a+x.min,0)+' min '+t('estimate')));
 for(const [feed,n] of [...counts].sort((a,b)=>b[1]-a[1]))box.append(node('div',feed+' · '+n));
 const clear=node('button',t('resetStats'));clear.onclick=()=>{localStorage.removeItem(name);box.replaceChildren();activity(owner,catalog,t,node,box);};box.append(clear);
}
export function progress(owner,id,position){
 const name=key(owner,'audio'),map=read(name);
 if(position===undefined)return map[id]||0;
 delete map[id];if(position>0)map[id]=position;
 put(name,Object.fromEntries(Object.entries(map).slice(-200)));
}
export function paint(reader,part,offset,content){
 if(!globalThis.CSS?.highlights)return;
 CSS.highlights.delete('spoken');
 if(!reader.open||!part)return;
 const phrase=part.trim();if(!phrase)return;
 let occurrence=content.slice(0,offset).split(phrase).length-1;
 const blocks=reader.querySelectorAll('section h2,.prose p,.prose h4,.prose blockquote,.prose pre,.prose figcaption,.researchLinks p:not(.warning)');
 for(const block of blocks){
  const text=block.firstChild;if(text?.nodeType!==3)continue;
  let at=text.data.indexOf(phrase);
  while(at>=0){
   if(occurrence--<=0){
    const range=new Range();range.setStart(text,at);range.setEnd(text,at+phrase.length);
    CSS.highlights.set('spoken',new Highlight(range));
    const rect=range.getBoundingClientRect(),frame=reader.getBoundingClientRect();
    if(rect.top<frame.top+170||rect.bottom>frame.bottom-50)reader.scrollBy({top:rect.top-frame.top-frame.height*.48,behavior:'instant'});
    return;
   }
   at=text.data.indexOf(phrase,at+phrase.length);
  }
 }
}
