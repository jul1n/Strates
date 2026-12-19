async function fingerprint(url){
 const bytes=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(url));
 return Array.from(new Uint8Array(bytes),n=>n.toString(16).padStart(2,'0')).join('');
}
export async function plan(file,feeds){
 if(!file||file.size>2*1024*1024)throw Error();
 const text=await file.text();
 if(/<!DOCTYPE|<!ENTITY/i.test(text))throw Error();
 const doc=new DOMParser().parseFromString(text,'application/xml');
 const body=doc.querySelector('opml > body');
 if(!body||doc.querySelector('parsererror'))throw Error();
 const seen=new Set(feeds.map(f=>f.urlHash)),items=[];
 let duplicates=0,invalid=0;
 const name=n=>(n.getAttribute('text')||n.getAttribute('title')||'').trim();
 for(const n of body.querySelectorAll('outline[xmlUrl],outline[xmlurl]')){
  let url;
  try{
   url=new URL(n.getAttribute('xmlUrl')||n.getAttribute('xmlurl'));
   if(!['http:','https:'].includes(url.protocol)||url.username||url.password)throw Error();
   url.hash='';
  }catch{invalid++;continue;}
  const hash=await fingerprint(url.href);
  if(seen.has(hash)){duplicates++;continue;}
  seen.add(hash);
  const path=[];
  for(let p=n.parentElement;p&&p!==body;p=p.parentElement){
   if(path.length>32)throw Error();
   if(name(p))path.unshift(name(p));
  }
  items.push({hash,title:name(n)||url.hostname,url:url.href,host:url.hostname,folder:path.join(' › ')});
 }
 return {items,duplicates,invalid};
}
export function payload(items,csrf){
 const doc=document.implementation.createDocument(null,'opml');
 const root=doc.documentElement;
 root.setAttribute('version','2.0');root.append(doc.createElement('head'));
 const body=doc.createElement('body');root.append(body);
 const groups=new Map([['',body]]);
 function outline(parent,attrs){
  const n=doc.createElement('outline');
  for(const [k,v] of Object.entries(attrs))n.setAttribute(k,v);
  parent.append(n);return n;
 }
 for(const {title,url,folder} of items){
  if(!groups.has(folder))groups.set(folder,outline(body,{text:folder}));
  outline(groups.get(folder),{text:title,type:'rss',xmlUrl:url});
 }
 const data=new FormData();
 data.set('_csrf',csrf);
 data.set('file',new Blob([new XMLSerializer().serializeToString(doc)],{type:'text/xml'}),'subscriptions.opml');
 return data;
}
