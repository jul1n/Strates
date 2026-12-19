const locale=v=>v.lang.replaceAll('_','-').toLowerCase();
export function detect(text,meta,ui){
 const pref=localStorage.getItem('speech.lang');
 if(pref && pref!=='auto')return pref;
 const words=text.slice(0,3500).toLowerCase().match(/\p{L}+/gu)||[];
 const score=list=>words.filter(w=>list.includes(w)).length;
 const fr=score('le la les des du de dans une pour avec et sur par en aux qui est sont ce cette nous vous ces plus il que un'.split(' '));
 const en=score('the a an of in to for with and on by from this that are is it we you these as at was have has which'.split(' '));
 if(fr+en>=2&&fr!==en)return fr>en?'fr-FR':'en-GB';
 const code=String(meta||ui).toLowerCase().split(/[-_]/)[0];
 return /^(fr|fra|fre|french)$/.test(code)?'fr-FR':/^(en|eng|english)$/.test(code)?'en-GB':ui==='fr'?'fr-FR':'en-GB';
}
export function choices(voices,lang){
 const exact=lang.toLowerCase(),short=exact.slice(0,2);
 const rank=v=>(locale(v)===exact?0:100)+(v.localService?0:30)-(/natural|neural|premium|enhanced|naturel|amélior|multilingual/i.test(v.name)?10:0)-(v.default?1:0);
 return voices.filter(v=>locale(v).split('-')[0]===short)
 .sort((a,b)=>rank(a)-rank(b)||a.name.localeCompare(b.name)||a.voiceURI.localeCompare(b.voiceURI));
}
export function choose(voices,lang){
 const list=choices(voices,lang);
 return list.find(v=>v.voiceURI===localStorage.getItem('speech.'+lang))||
 list.find(v=>lang!=='fr-FR'||['fr','fr-fr'].includes(locale(v)));
}
