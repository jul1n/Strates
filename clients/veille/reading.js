export function tidy(value){
 return String(value??'').replace(/\r\n?/g,'\n').split(/[\n\u2028\u2029]/u)
  .map(line=>line.replace(/[\u200B\uFEFF]/gu,'').replace(/\s+/gu,' ').trim()).filter(Boolean).join('\n');
}
function secure(url){
 try{const u=new URL(url);return u.protocol==='https:'&&!u.username&&!u.password?u:null;}catch{return null;}
}
export function picture(url,alt=''){
 if(!secure(url))return null;
 const img=new Image();
 img.loading='lazy';img.decoding='async';img.referrerPolicy='no-referrer';img.alt=alt;
 img.onerror=()=>img.remove();img.src=url;
 return img;
}
function player(url){
 const u=secure(url);
 if(!u)return '';
 const host=u.hostname.replace(/^(www|m)\./,''),parts=u.pathname.split('/').filter(Boolean);
 if(['youtube.com','youtube-nocookie.com','youtu.be'].includes(host)){
  const id=host==='youtu.be'?parts[0]:parts[0]==='watch'?u.searchParams.get('v'):['embed','shorts','live'].includes(parts[0])?parts[1]:'';
  if(/^[\w-]{11}$/.test(id||''))return 'https://www.youtube-nocookie.com/embed/'+id;
 }
 if(['vimeo.com','player.vimeo.com'].includes(host)&&/^\d+$/.test(parts.at(-1)||''))return 'https://player.vimeo.com/video/'+parts.at(-1);
 const id=parts.at(-1)?.split('_')[0];
 if(['dailymotion.com','dai.ly'].includes(host)&&/^[a-zA-Z0-9]+$/.test(id||''))return 'https://www.dailymotion.com/embed/video/'+id;
 return '';
}
export function renderText(section,row,t,node,images){
 const seen=new Set(),blocks=row.blocks?.length?[...row.blocks]:[['p',row.summary]];
 if(row.image&&!blocks.some(b=>b[0]==='img'))blocks.unshift(['img',row.image]);
 if(player(row.link))blocks.push(['embed',row.link]);
 for(const [kind,value,alt] of blocks){
  if(['img','video','embed'].includes(kind)){
   const src=kind==='embed'?player(value):secure(value)?.href;
   if(!src||seen.has(src))continue;
   seen.add(src);
   if(kind==='img'){if(!images)continue;const img=picture(src,alt);if(img)section.append(img);continue;}
   const play=node('button','▶  '+t('play')+' · '+new URL(src).hostname,'play');
   play.onclick=()=>{
    const media=node(kind==='embed'?'iframe':'video');
    if(kind==='embed'){
     media.allowFullscreen=true;media.title=row.title;media.referrerPolicy='strict-origin';
     media.allow='fullscreen; picture-in-picture';
    }else{media.controls=true;media.playsInline=true;}
    media.src=src;play.replaceWith(media);
   };
   const out=node('a',t('videoLink'),'videoLink');
   out.href=value;out.target='_blank';out.rel='noopener noreferrer';
   section.append(play,out);continue;
  }
  if(kind==='pre'){section.append(node('pre',value));continue;}
  for(const line of tidy(value).split('\n')){
   if(line)section.append(node(['h4','blockquote','figcaption'].includes(kind)?kind:'p',(kind==='li'?'• ':'')+line));
  }
 }
 if(!section.children.length)section.append(node('p',t('noText')));
}
