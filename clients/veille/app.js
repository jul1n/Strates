import {notes,identity,digest,metadata} from './research.js';
import {minutes,record,activity,progress,paint} from './activity.js';
import {cleanTitle,landscape} from './interface.js';
import {tidy,picture,renderText} from './reading.js';
import {enrich} from './library.js';
import {topics,classify,customRules} from './topics.js';
import * as device from './device.js';
import {bind} from './actions.js';
import {endpoint} from './config.js';

const $ = s => document.querySelector(s);
const form = $('#filters'), list = $('.papers'), status = $('#status');
const labels = await fetch('./labels.json').then(r=>r.json());
let language = navigator.language.startsWith('fr') ? 'fr' : 'en';
try { language = localStorage.getItem('strates.lang') || language; } catch {}
const t = k => labels[k][language] || labels[k].en;
const node = (tag,text,cls) => {
	const n=document.createElement(tag);
	if (text != null) n.textContent=text;
	if (cls) n.className=cls;
	return n;
};
const option = (text,value) => new Option(text,value);
const button = (text,cls) => node('button',text,'btn '+cls);
let scope='feeds', page=1, active, controller, lexical=false;
document.documentElement.lang=language;
$('#lang').textContent=language==='fr'?'EN':'FR';
$('#lang').onclick=()=>{
	try {localStorage.setItem('strates.lang',language==='fr'?'en':'fr');} catch {return;}
	location.reload();
};
for (const el of document.querySelectorAll('[data-t]')) {
	const text=t(el.dataset.t);
	if (el.matches('select,input')) {
		el.setAttribute('aria-label',text);
		if (el.matches('input')) el.placeholder=text;
	} else el.textContent=text;
}
const paths={
 sound:'M3 9h4l5-4v14l-5-4H3z M16 8q4 4 0 8 M19 5q7 7 0 14',
 share:'M12 15V3m-5 5 5-5 5 5M5 11H3v10h18V11h-2',
 phones:'M3 16v-4a9 9 0 0 1 18 0v4M3 13h4v8H5a2 2 0 0 1-2-2zM21 13h-4v8h2a2 2 0 0 0 2-2z',
 down:'M5 9l7 7 7-7',expand:'M4 9V4h5m6 0h5v5m0 6v5h-5m-6 0H4v-5',
 less:'M4 12h16',more:'M4 12h16M12 4v16',close:'M5 5l14 14M5 19L19 5',
 previousPaper:'M15 5l-7 7 7 7',nextPaper:'M9 5l7 7-7 7',
 site:'M14 4h6v6M20 4l-10 10M10 5H4v15h15v-6',
 feeds:'M3 4h7v7H3z M14 4h7v7h-7z M3 15h7v6H3z M14 15h7v6h-7z',
 unread:'M3 7l9 6 9-6M3 5h18v14H3z',
 stars:'M6 4Q6 3 8 3H16Q18 3 18 5V21L12 17 6 21Z',
 library:'M4 4v16M9 4v16M14 5l6 14',
 device:'M12 3v12m-5-5 5 5 5-5M4 16v5h16v-5',
 refresh:'M20 10a8 8 0 1 0-1 7M20 4v6h-6',
 search:'M17 10a7 7 0 1 1-14 0 7 7 0 1 1 14 0M15 15l6 6',
 filters:'M3 8h4m4 0h10M3 16h10m4 0h4M11 8a2 2 0 1 0-4 0 2 2 0 1 0 4 0M17 16a2 2 0 1 0-4 0 2 2 0 1 0 4 0',
 grid:'M4 5h16M4 12h16M4 19h16',
 tools:'M5 12h.2M12 12h.2M19 12h.2',
 settings:'M20 12a8 8 0 1 0-16 0 8 8 0 1 0 16 0M15 10a3 3 0 1 0-6 0 3 3 0 1 0 6 0M6 18q6-8 12 0',
 read:'M21 12a9 9 0 1 0-18 0 9 9 0 1 0 18 0M8 12l3 3 5-6',
 focus:'M12 6Q7 3 2 5v14q5-2 10 1 5-3 10-1V5q-5-2-10 1v14'
};
function icon(el,key,only=true){
 const svg=document.createElementNS('http://www.w3.org/2000/svg','svg');
 const p=document.createElementNS(svg.namespaceURI,'path');
 svg.setAttribute('viewBox','0 0 24 24');svg.setAttribute('aria-hidden','true');
 p.setAttribute('d',paths[key]);svg.append(p);
 if(only){el.title=el.textContent;el.setAttribute('aria-label',el.title);el.textContent='';}
 el.prepend(svg);
}
for(const el of document.querySelectorAll('[data-icon]'))icon(el,el.dataset.icon,!el.matches('#filterButton,.layout'));
$('#date').textContent=new Date().toLocaleDateString(language,{weekday:'long',day:'numeric',month:'long',year:'numeric'});
$('#filterButton').onclick=()=>{
 const panel=$('#panel');panel.hidden=!panel.hidden;if(!panel.hidden)buildChips();
 $('#filterButton').setAttribute('aria-expanded',String(!panel.hidden));
};
document.addEventListener('click',e=>{for(const pop of document.querySelectorAll('.pop[open]'))if(!pop.contains(e.target))pop.open=false;});
document.addEventListener('keydown',e=>{if(e.key==='Escape') for(const pop of document.querySelectorAll('.pop[open]'))pop.open=false;});

for(const v of ['cards','panorama','list','magazine','table']) $('#switch-view').add(option(t(v),v));
const streamKeys=['feeds','unread','stars'];
for(const key of ['feeds','stars']){
 const b=button(t(key==='device'?'deviceTab':key),'tab');icon(b,key,false);
 b.dataset.key=key;
 b.onclick=()=>{feedId=folderId='0';form.elements.folder.hidden=true;form.elements.q.value='';scope=key;topic.value='all';scrollTo(0,0);load();};
 $('.spaces').append(b);
}
for(const key of ['feeds','unread','device']){
 const b=button(t(key==='feeds'?'everything':key==='device'?'deviceTab':key),'state');
 b.dataset.key=key;
 b.onclick=()=>{if(key==='device'&&!device.opened()){askVault();return;}if(key==='device'){form.elements.q.value='';topic.value='all';}scope=key;scrollTo(0,0);load();};
 $('#states').append(b);
}
$('#fresh').href=endpoint;$('#login').onclick=welcome;
$('#logout').action=endpoint+'?c=auth&a=logout';
function details(label,values,doi=false) {
	const d=node('details');
	d.append(node('summary',t(label)+' ('+values.length+')'));
	for(const v of values) {
		const p=node('p');
		if(doi) {
			const a=node('a',v);
			a.href='https://doi.org/'+encodeURIComponent(v).replaceAll('%2F','/');
			a.target='_blank';a.rel='noreferrer';
			p.append(a);
		} else p.textContent=v;
		d.append(p);
	}
	return d;
}
const topic=$('#topic');
topic.add(option(t('topics'),'all'));
topics.forEach((v,i)=>topic.add(option(v[language],i)));
topic.add(option(t('unclassified'),'none'));
topic.onchange=()=>{page=1;load();};
function included(row) {
	if(topic.value==='all') return true;
	const hits=classify(row);
	return topic.value==='none' ? hits.length===0 : hits.some(h=>String(h.index)===topic.value);
}
let images=true;
try{images=localStorage.getItem('strates.remoteImages')!=='off';}catch{}
function imageLabel(){$('#images').textContent=t(images?'hideImages':'showImages');}
imageLabel();
$('#images').onclick=()=>{
 images=!images;imageLabel();
 try{localStorage.setItem('strates.remoteImages',images?'on':'off');}catch{}
 $('#images').closest('details').open=false;load();
};
function article(r) {
	const card=node('article'),meta=node('small'),check=node('input'),label=node('label');
	card.tabIndex=-1;metadata.set(card,r);
 card.onclick=e=>{
  if(e.target.closest('button,a,input,select,textarea,summary,details,label,video,audio,[contenteditable]')||window.getSelection()?.toString())return;
  openReader(rows.indexOf(r));
 };
	check.type='checkbox';check.className='pick';
	label.append(check,' '+t('pick'));
	meta.append(node('span',r.source_name),node('time',r.date),node('span',minutes(r)+' min'));
	const title=node('h2'),link=node('a',r.title||r.doi||r.link);link.title=link.textContent;
	link.href='#reader';link.onclick=e=>{e.preventDefault();openReader(rows.indexOf(r));};
 title.append(link);
 const site=external(r.link);
 card.append(meta,title,node('p',r.author,'authors'));
	const hits=classify(r);
	if(hits.length) {
		const tags=node('div',null,'tags');
		for(const h of hits) {
			const badge=node('button',topics[h.index][language]);
			badge.title=t('reason')+' · '+h.match;badge.setAttribute('aria-label',badge.textContent+' · '+badge.title);
			badge.onclick=()=>{topic.value=String(h.index);if(scope==='device') page=1;load();};
			tags.append(badge);
		}
		card.append(tags);
	}
	if(r.doi) {
		const copy=button(t('copy'),'copy');copy.hidden=true;copy.dataset.ok=t('copied');
		card.append(node('code',r.doi),copy);
	}
	if(r.id) for(const [kind,no,yes] of [['read','mark','unmark'],['star','star','unstar']]) {
		const b=button(t(r[kind]?yes:no),'change');
		Object.assign(b.dataset,{id:r.id,kind,state:r[kind]?'1':'0',on:t(yes),off:t(no),error:t('failed')});
		card.append(b);
	}
	if(r.summary) {
		const body=node('details',null,'text');
		body.append(node('summary',t('open')),node('p',r.summary,'abstract'));
		card.append(body);
	}
	if(r.summary) {
		const focus=button(t('focus'),'focus');
		focus.onclick=()=>openReader(rows.indexOf(r));
		card.querySelector('h2').after(focus);
	}
	enrich(card,r,{node,button,t,signal:controller.signal,report:data=>{report(data);updateMine(data);},local:scope==='device'});
	if(r.sources?.length>1) card.append(details('sources',r.sources));
	if(r.refs?.length) card.append(details('refs',r.refs,true));
	 const art=node('div',null,'art');
 const img=images&&picture(r.image);
 if(img){
  const fallback=r.blocks?.find(b=>b[0]==='img'&&b[1]!==r.image);
  if(fallback)img.onerror=()=>{const next=picture(fallback[1]);if(next)img.replaceWith(next);else img.remove();};
 }
 if(img)art.append(img);
  const body=node('div',null,'body'),foot=node('div',null,'foot'),extra=node('details',null,'extra');
 const more=node('summary',t('tools'));icon(more,'tools');extra.append(more);
 const source=feedCatalog.get(String(r.feed));
 if(source&&viewer&&scope!=='device'){
  const manage=button(t('edit')+' · '+source.name,'manageArticle');
  manage.onclick=()=>{extra.open=false;editFeed(source,feedFolders);};
  extra.append(manage);
 }
 const bookmark=card.querySelector('[data-kind=star]'),read=card.querySelector('[data-kind=read]'),focus=card.querySelector('.focus');
 if(bookmark){icon(bookmark,'stars');bookmark.classList.add('bookmark');}
 if(read){icon(read,'read');foot.append(read);}
 if(bookmark){bookmark.remove();foot.append(bookmark);}
 const url=site?.href||(r.doi?'https://doi.org/'+encodeURI(r.doi):null);
 if(url){
  const share=button(t('share'),'share');icon(share,'share');
  share.onclick=async()=>{
   if(navigator.share){
    try{await navigator.share({title:r.title||'',url});return;}
    catch(err){if(err.name==='AbortError')return;}
   }
   try{await navigator.clipboard.writeText(url);notify(t('copiedLink'));}
   catch{prompt(t('copyLink'),url);}
  };
  foot.append(share);
 }
 if(scope!=='device'&&(r.id||r.key)){
  const dl=button(t('download'),'download');icon(dl,'device');dl.dataset.key=r.id?'rss:'+r.id:r.key;
  paintDownload(dl);dl.onclick=()=>download([r]);foot.append(dl);
 }
 foot.append(speakButton(r));
 if(site)foot.append(site);
 if(focus){icon(focus,'focus',false);foot.append(focus);}
 const tags=card.querySelector('.tags');
 body.append(meta,title,card.querySelector('.authors'));
 if(r.summary)body.append(node('p',r.summary.slice(0,330),'excerpt'));
 else if(scope==='library')body.append(node('p',[r.doi,t('referenceOnly')].filter(Boolean).join(' · '),'excerpt'));
 if(tags)body.append(tags);
 const queueAdd=button(t('enqueue'),'queueAdd');
 queueAdd.onclick=()=>{enqueue([r]);extra.open=false;card.classList.remove('expanded');trigger.setAttribute('aria-expanded','false');};
 extra.append(queueAdd,label,...card.childNodes);
 r._dupes?.length&&showDuplicates(extra,r._dupes);
 card.dataset.doi=r.doi||'';
 if(r.doi){
  const count=node('button',r._dupes?.length?'×'+(r._dupes.length+1):'','doiCount');
  count.title=t('dupes');count.onclick=()=>{extra.open=true;const details=extra.querySelector('.duplicates');if(details){details.open=true;details.scrollIntoView({block:'nearest'});}};
  meta.append(count);
 }
 
 foot.append(extra);
 const trigger=button(t('rowTools'),'rowTools');icon(trigger,'tools');
 trigger.setAttribute('aria-expanded','false');
 trigger.onclick=()=>{
  const show=!card.classList.contains('expanded');
  for(const old of list.querySelectorAll('article.expanded')){
   old.classList.remove('expanded');old.querySelector('.rowTools').setAttribute('aria-expanded','false');
   old.querySelector('.extra').open=false;
  }
  card.classList.toggle('expanded',show);trigger.setAttribute('aria-expanded',String(show));extra.open=show;
 };
 body.append(trigger,foot);card.append(art,body);
 card.append(emblem(source,source?.name||r.source_name||'Strates'));
return card;
}
const reader=$('#reader'),group=$('#group');
let reading=0,startX=0,startY=0;
function external(url){
 if(!/^https?:\/\//i.test(url))return null;
 const a=node('a',t('site'),'external');
 a.href=url;a.rel='noopener noreferrer';a.target='_blank';icon(a,'site');return a;
}
function openReader(index) {
 if(reader.open&&reader.querySelector('.sharedNote textarea')?.dataset.dirty&&!confirm(t('discardNote')))return;
 stopVoice();
 const row=rows[index];
 if(!row)return;
 reading=index;
 const section=reader.querySelector('section'),text=node('div',null,'prose');
 const site=external(row.link);
 reader.querySelector('.external')?.remove();
 if(site)$('#close').before(site);
 section.replaceChildren(node('small',row.source_name+' · '+row.date),node('h2',row.title),node('p',row.author,'byline'),text);
 renderText(text,row,t,node,images);sciencePanel(row,section,node,t);
 notes(row,section,viewer,token,node,t,controller.signal);
 record(viewer||device.opened(),row).catch(()=>{});
 if(row.note)section.append(node('blockquote',row.note));
 $('#previousPaper').disabled=index===0;$('#nextPaper').disabled=index===rows.length-1;
 if(!reader.open)reader.showModal();
 reader.setAttribute('aria-label',row.title||t('focus'));
 reader.scrollTop=0;
}
function dismiss(){
 if(reader.querySelector('.sharedNote textarea')?.dataset.dirty&&!confirm(t('discardNote')))return;
 stopVoice();
 if(reader.classList.contains('closing'))return;
 reader.classList.add('closing');
 const finish=()=>{reader.classList.remove('closing');reader.close();reader.querySelector('section').replaceChildren();};
 if(matchMedia('(prefers-reduced-motion: reduce)').matches)finish();else setTimeout(finish,175);
}
reader.oncancel=e=>{e.preventDefault();dismiss();};
reader.onclick=e=>{
 if(e.target===reader){const r=reader.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)dismiss();}};
$('#close').onclick=dismiss;$('#talk').onclick=()=>listen(rows[reading],$('#talk'));
$('#previousPaper').onclick=()=>openReader(reading-1);
$('#nextPaper').onclick=()=>openReader(reading+1);
for(const id of ['less','more','close','previousPaper','nextPaper'])icon($('#'+id),id);
let size=17;
try{size=Number(localStorage.getItem('strates.font'))||17;}catch{}
function resize(delta){
 size=Math.min(28,Math.max(12,Math.round(size+delta)));
 reader.dataset.size=size;$('#size').textContent=size+' px';
 $('#less').disabled=size===12;$('#more').disabled=size===28;
 try{localStorage.setItem('strates.font',size);}catch{}
}
resize(0);$('#less').onclick=()=>resize(-1);$('#more').onclick=()=>resize(1);
reader.addEventListener('keydown',e=>{
 if(e.target.closest('input,textarea,select,#audioDock'))return;
	if(e.key==='ArrowRight')openReader(reading+1);
	if(e.key==='ArrowLeft')openReader(reading-1);
});
reader.ontouchstart=e=>{
 if(e.target.closest("textarea,select,input,#audioDock")){startX=NaN;return;}
	startX=e.touches[0].clientX;startY=e.touches[0].clientY;
};
reader.ontouchend=e=>{
	const end=e.changedTouches[0], dx=end.clientX-startX;
	if(!e.touches.length && Math.abs(dx)>90 && Math.abs(end.clientY-startY)<40 && !window.getSelection()?.toString())
		openReader(reading+(dx<0?1:-1));
};
window.addEventListener('scroll',()=>{$('#up').hidden=scrollY<650;},{passive:true});
$('#up').onclick=()=>scrollTo(0,0);
group.onchange=()=>{page=1;load();};
function resetMine() {
	$('#mine').hidden=group.hidden=true;
	$('#savedQueries').replaceChildren();$('#savedRules').replaceChildren();
	$('#rules').reset();$('#searches').reset();$('#rules').onsubmit=$('#searches').onsubmit=null;
	group.replaceChildren();
	customRules();refreshTopics();
}
function refreshTopics() {
	const previous=topic.selectedOptions[0]?.textContent;
	topic.replaceChildren(option(t('topics'),'all'));
	topics.forEach((v,i)=>topic.add(option(v[language],i)));
	topic.add(option(t('unclassified'),'none'));
	topic.value=[...topic.options].find(o=>o.textContent===previous)?.value||'all';
}
function updateMine(data) {
	customRules(data.rules);refreshTopics();
	const selectedGroup=group.value;
	const groups=[...new Set(data.items.flatMap(r=>r.groups||[]))].sort();
	group.replaceChildren(option(t('allGroups'),''),...groups.map(g=>option(g,g)));
	group.value=groups.includes(selectedGroup)?selectedGroup:'';
	for(const type of ['rules','searches']) {
		const dest=$(type==='rules'?'#savedRules':'#savedQueries');
		dest.replaceChildren();
		const panel=$('#'+type);
		const input=panel.querySelector('input');
		const values=data[type]||[];
		for(const value of values) {
			const run=button(value.name,'run'),del=button(t('delete'),'del');
			run.onclick=()=>{
				input.value=value.name;
				if(type==='rules') {
					panel.querySelector('textarea').value=value.words.split('|').join('\n');
					input.focus();return;
				}
				scope=value.scope;feedId=value.feed||'0';folderId=value.folder;
				form.elements.folder.hidden=true;
				for(const field of ['q','chron','mode','year']) form.elements[field].value=value[field];
				form.elements.doiOnly.checked=value.doiOnly;
				group.value=value.group;
				topic.value=[...topic.options].find(o=>o.textContent===value.topic)?.value||'all';
				page=1;load();
			};
			del.onclick=async()=>{
				if(!confirm(t('delete')+' '+value.name+' ?'))return;
				try {await device.preference(type,value.name,null);await load();} catch {warn();}
			};
			const line=node('div');line.append(run,del);dest.append(line);
		}
		panel.onsubmit=async e=>{
			e.preventDefault();
			const name=input.value.trim();
			if(!name || (values.some(v=>v.name===name) && !confirm(t('replace'))))return;
			const value=type==='rules'?{words:panel.querySelector('textarea').value.trim().split(/\n+/).join('|')}:
				{scope,feed:feedId,folder:folderId,group:group.value,topic:topic.selectedOptions[0]?.textContent,
				q:form.elements.q.value,chron:form.elements.chron.value,mode:form.elements.mode.value,
				year:form.elements.year.value,doiOnly:form.elements.doiOnly.checked};
			try {updateMine(await device.preference(type,name,value));panel.reset();if(type==='rules') await load();} catch {warn();}
		};
	}
}
const subs=$('#subscriptions');
landscape($('#guest'));
$('#help').setAttribute('aria-label',t('tipsTitle'));
function toggleHelp(open){$('#help').setAttribute('aria-expanded',String(open));}
$('#help').onclick=()=>toggleHelp($('#help').getAttribute('aria-expanded')!=='true');
document.addEventListener('click',e=>{if(!e.target.closest('#helpWrap'))toggleHelp(false);});
document.addEventListener('keydown',e=>{if(e.key==='Escape')toggleHelp(false);});
function switchArchive(){
 scope=scope==='library'?'feeds':'library';topic.value='all';
 $('#panel').hidden=true;$('#filterButton').setAttribute('aria-expanded','false');
 scrollTo(0,0);load();
}
$('#backFeed').onclick=$('#archiveToggle').onclick=switchArchive;
const editDialog=$('#feedEdit'),destFolder=$('#destination');
let moving=false,dragged=null,editing=null;
function editFeed(f,folders){
 editing=f;
 $('#feedName').textContent=f.name;
 $('#nativeEdit').href=endpoint+'?c=subscription&a=feed&id='+encodeURIComponent(f.id);
 destFolder.replaceChildren(...folders.filter(x=>x.id).map(x=>option(x.name,x.id)));
 destFolder.value=String(f.folder);
 $('#moveError').textContent='';
 editDialog.showModal();
}
async function moveFeed(f,dest){
 if(!viewer||!token||!f||!dest||moving)return;
 if(String(f.folder)===String(dest)){editDialog.close();return;}
 moving=true;$('#moveConfirm').disabled=true;
 const account=viewer;
 try{
  const result=await fetch(endpoint+'?c=feed&a=move',{method:'POST',mode:'same-origin',redirect:'error',
   headers:{'Content-Type':'application/json; charset=utf-8'},body:JSON.stringify({f_id:String(f.id),c_id:String(dest),_csrf:token}),signal:AbortSignal.timeout(15000)});
  if(!result.ok)throw Error();
  const check=await fetch(endpoint+'?c=veille&a=data&scope=feeds&page=1',{mode:'same-origin',redirect:'error',cache:'no-store',signal:AbortSignal.timeout(15000)}).then(r=>r.json());
  if(account!==viewer||check.owner!==viewer||!check.feeds.some(item=>item.id===f.id&&String(item.folder)===String(dest)))throw Error();
  editDialog.close();sources(check);
  const box=subs.querySelector('details[data-id="'+Number(dest)+'"]');if(box)box.open=true;
  if(folderId!=='0')await load();
  notify(t('moved')+' · '+f.name);
 }catch{if(editDialog.open)$('#moveError').textContent=t('moveFail');else notify(t('moveFail'));}
 finally{moving=false;$('#moveConfirm').disabled=false;}
}
$('#moveConfirm').onclick=()=>moveFeed(editing,destFolder.value);
function dragTarget(box,id){
 if(!id)return;
 box.ondragover=e=>{if(!dragged)return;e.preventDefault();e.dataTransfer.dropEffect='move';box.classList.add('dropzone');};
 box.ondragleave=e=>{if(!box.contains(e.relatedTarget))box.classList.remove('dropzone');};
 box.ondrop=e=>{e.preventDefault();box.classList.remove('dropzone');if(dragged)moveFeed(dragged,id);dragged=null;};
}
function sourceLine(f,folders){
 const wrap=node('div',null,'sourceLine'),b=button('','source'),edit=button('⋯','manage');
 b.title=f.name;b.append(node('span',f.name),node('b',String(f.unread||0)));
 b.setAttribute('aria-pressed',String(selectedFeeds().includes(String(f.id))));
 let hold=0,held=false;
 function cancelHold(){clearTimeout(hold);}
 b.onpointerdown=e=>{
  held=false;
  if(e.pointerType!=='touch')return;
  hold=setTimeout(()=>{held=true;editFeed(f,folders);},550);
 };
 b.onpointermove=e=>{if(e.pointerType==='touch')cancelHold();};
 b.onpointerup=b.onpointercancel=b.onpointerleave=cancelHold;
 b.oncontextmenu=e=>{if(held)e.preventDefault();};
 b.onclick=e=>{if(held){e.stopPropagation();held=false;return;}selectSource(0,f.id);};
 edit.title=t('edit')+' · '+f.name;edit.setAttribute('aria-label',edit.title);
 edit.onclick=()=>editFeed(f,folders);
 b.draggable=true;
 b.ondragstart=e=>{dragged=f;e.dataTransfer.setData('text/plain',String(f.id));e.dataTransfer.effectAllowed='move';};
 b.ondragend=()=>{dragged=null;subs.querySelectorAll('.dropzone').forEach(el=>el.classList.remove('dropzone'));};
 wrap.append(b,edit);return wrap;
}

let feedId='0';
function selectSource(folder,feed){
 folderId=String(folder);feedId=String(feed);form.elements.folder.hidden=true;
 if(['library','device'].includes(scope))scope='feeds';
 page=1;topic.value='all';$('#panel').hidden=true;$('#filterButton').setAttribute('aria-expanded','false');
 scrollTo(0,0);load();
}
const feedCatalog=new Map(),draft=new Set();
function selectedFeeds(){return feedId.split(',').filter(id=>id!=='0');}
function emblem(feed,name){
 const badge=node('span',null,'emblem');
 badge.title=name;
 const initial=node('span',Array.from(name.trim())[0]?.toUpperCase()||'S');
 badge.append(initial);
 if(feed?.icon){
  try{
   const url=new URL(feed.icon,new URL(endpoint,location.href));
   if(url.origin===location.origin && url.pathname.endsWith('/f.php')){
    const img=new Image();img.alt='';img.loading='lazy';img.referrerPolicy='no-referrer';
    img.onload=()=>{initial.hidden=true;img.classList.remove('pendingIcon');};img.hidden=false;img.className='pendingIcon';
    img.onerror=()=>img.remove();img.src=url.href;badge.append(img);
   }
  }catch{}
 }
 return badge;
}
function updateChips(){
 for(const b of $('#chips').children)b.setAttribute('aria-pressed',String(draft.has(b.dataset.id)));
 $('#applyFeeds').textContent=draft.size?t('apply')+' · '+draft.size:t('allFeeds');
 $('#resetFeeds').disabled=!draft.size;
}
function buildChips(){
 const picker=$('#picker'),chips=$('#chips');
 picker.hidden=!feedCatalog.size||['library','device'].includes(scope);
 chips.replaceChildren();draft.clear();$('#findFeed').value='';
 if(picker.hidden)return;
 for(const id of selectedFeeds())if(feedCatalog.has(id))draft.add(id);
 for(const [id,f] of feedCatalog){
  const b=button(f.name,'chip');b.type='button';b.dataset.id=id;b.dataset.tint=(Number(id)-1)%3;
  b.onclick=()=>{if(draft.has(id))draft.delete(id);else draft.add(id);updateChips();};
  chips.append(b);
 }
 updateChips();
}
$('#resetFeeds').onclick=()=>{draft.clear();updateChips();};
$('#randomFeeds').onclick=()=>{
 const ids=[...$('#chips').children].filter(b=>!b.hidden).map(b=>b.dataset.id);
 if(!ids.length)return;
 draft.clear();
 while(ids.length && draft.size<3)draft.add(ids.splice(Math.floor(Math.random()*ids.length),1)[0]);
 updateChips();
};
$('#findFeed').oninput=e=>{
 const q=e.target.value.trim().toLocaleLowerCase();
 for(const b of $('#chips').children)b.hidden=!b.textContent.toLocaleLowerCase().includes(q);
};
$('#findFeed').onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();$('#applyFeeds').click();}};
function commitFeeds(){
 feedId=[...draft].sort((a,b)=>a-b).join(',')||'0';
 folderId='0';form.elements.folder.hidden=true;
}
$('#applyFeeds').onclick=()=>{commitFeeds();selectSource(0,feedId);};
function clearSources(){
 feedCatalog.clear();draft.clear();$('#chips').replaceChildren();$('#picker').hidden=true;
 $('#selection').replaceChildren();$('#findFeed').value='';
}
function activeSources(){
 const line=$('#selection');line.replaceChildren();
 if(['library','device'].includes(scope))return;
 for(const id of selectedFeeds()){
  const f=feedCatalog.get(id);if(!f)continue;
  const b=button(f.name+' ×','chosen');b.dataset.tint=(Number(id)-1)%3;b.setAttribute('aria-label',t('unpick')+' '+f.name);
  b.onclick=()=>selectSource(0,selectedFeeds().filter(i=>i!==id).join(',')||'0');
  line.append(b);
 }
}

form.elements.folder.onchange=()=>selectSource(form.elements.folder.value,0);
let feedFolders=[];
function sources(data){
 feedFolders=data.folders.slice();
 const feeds=data.feeds||[],folders=data.folders.slice();
 const expanded=new Set([...subs.querySelectorAll('details[open]')].map(d=>d.dataset.id));
 subs.replaceChildren();feedCatalog.clear();for(const f of feeds)feedCatalog.set(String(f.id),f);buildChips();activeSources();

 if(!feeds.length)return;
 const all=node('h3',t('subscriptions')+' · '+feeds.length);
 subs.append(all);
 if(feedId!=='0'||folderId!=='0'){
 const reset=button(t('resetSource'),'cat');reset.onclick=()=>selectSource(0,0);subs.append(reset);
 }

 const known=new Set(folders.map(f=>f.id));
 if(feeds.some(f=>!known.has(f.folder)))folders.push({name:t('other'),id:0});
 for(const folder of folders){
  const items=feeds.filter(f=>folder.id?f.folder===folder.id:!known.has(f.folder));
  if(!items.length&&!folder.id)continue;
  const box=node('details'),head=node('summary',folder.name);head.title=folder.name;
  box.dataset.id=folder.id;dragTarget(box,folder.id);
  box.open=expanded.has(String(folder.id))||items.some(f=>selectedFeeds().includes(String(f.id)))||String(folder.id)===folderId&&folderId!=='0';
  head.append(node('b',String(items.reduce((sum,f)=>sum+(f.unread||0),0))));
  box.append(head);
  if(folder.id && items.length>1){
   const cat=button(t('whole'),'cat');cat.onclick=()=>selectSource(folder.id,0);box.append(cat);
  }
  for(const f of items){
   
   box.append(sourceLine(f,folders));
  }
  subs.append(box);
 }

 if(!$('#picker').hidden&&feedId!=='0')$('h1').textContent=selectedFeeds().length>1?t('combo'):feedCatalog.get(feedId)?.name||t(scope);
 else if(!$('#picker').hidden&&folderId!=='0')$('h1').textContent=form.elements.folder.selectedOptions[0]?.textContent||t(scope);
 updateMini();
}
function updateMini(){
 $('#mini').replaceChildren(node('strong',$('h1').textContent),node('span',['unread','stars'].includes(scope)?t(scope):$('#date').textContent));
}
$('#mini').onclick=()=>scrollTo({top:0,behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth'});
const bar=$('.bar'),slot=node('div',null,'slot');
bar.before(slot);slot.append(bar);
function dock(){
 const wasDocked=document.body.classList.contains('docked');
 const topHeight=$('.top').offsetHeight;
 const on=slot.getBoundingClientRect().top<topHeight+(wasDocked?8+(parseFloat($('.desk').style.paddingTop)||0):0);
 if(!on)$('.top').classList.remove('finding');
 if(on===document.body.classList.contains('docked'))return;
 if(on)slot.style.minHeight=slot.offsetHeight+'px';
 else slot.style.minHeight='';
 document.body.classList.toggle('docked',on);$('#mini').hidden=!on;
 if(on)$('#refresh').before(bar);else slot.append(bar);
 if(on)$('.desk').style.paddingTop=Math.max(0,topHeight-$('.top').offsetHeight)+'px';
 else $('.desk').style.paddingTop='';
}
addEventListener('scroll',dock,{passive:true});addEventListener('resize',dock);

function clearPrivate() {
 stopVoice();
 streamState=null;observer?.disconnect();
	$('#count').textContent='';reader.querySelector('.external')?.remove();
 reader.close();reader.querySelector('section').replaceChildren();
	controller?.abort();list.replaceChildren();active=null;
	$('.actions').hidden=$('#pager').hidden=$('#logout').hidden=$('#export-scope').hidden=true;
	$('#research').removeAttribute('data-csrf');$('#logout input').value='';
	form.elements.folder.replaceChildren(option(t('all'),0));
}
let viewer='', token='', rows=[], folderId='0';
const bus=window.BroadcastChannel ? new BroadcastChannel('strates:'+location.pathname) : null;
const info=$('#storage');
const warn=()=>{info.textContent=t('errorLocal');};
let generation=0;
function lockView() {
 queue.length=0;refreshQueue();work.close();workBody.replaceChildren();
 $('#first').close();$('#opml').close();$('#prefs').close();$('#invitation').close();$('#inviteBtn').hidden=true;
 editDialog.close();editing=null;dragged=null;savedKeys.clear();pendingDownload=null;$('#vault').close();$('#addDialog').close();
	generation++;
	device.close();subs.replaceChildren();clearSources();feedId="0";$('h1').textContent=t('feeds');updateMini();clearPrivate();resetMine();rows=[];token=viewer='';
	$('#secret').value='';info.textContent='';
	form.elements.q.value='';folderId='0';page=1;
	$('#tools').hidden=true;$('#unlock').hidden=false;
	$('#save').hidden=$('#remove').hidden=true;
	status.textContent=t('connect');
}
if(bus) bus.onmessage=e=>{
	if(e.data===viewer || e.data===device.opened()){lockView();welcome();}
};
let timer;
function notify(text,action){
 const box=$('#toast');box.hidden=false;box.replaceChildren();clearTimeout(timer);
 if(action){const play=button(text+'   ▶  '+t('listenNow'),'toastPlay');play.onclick=()=>{box.hidden=true;action();};box.append(play);}
 else box.textContent=text;
 timer=setTimeout(()=>box.hidden=true,4500);
}
function drawer(show){
 document.body.classList.toggle('drawer',show);
 $('#brand').setAttribute('aria-expanded',String(show));
 if(show)$('aside .tab').focus();
}
$('#brand').onclick=()=>matchMedia('(max-width:900px)').matches?drawer(!document.body.classList.contains('drawer')):scrollTo(0,0);
$('#shade').onclick=()=>drawer(false);
$('#hideMenu').onclick=()=>drawer(false);
$('aside').addEventListener('click',e=>{if(e.target.closest('.source,.cat,.tab,.shortcut,#addFeed'))drawer(false);});
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!document.querySelector('dialog[open]'))drawer(false);});
for(const b of document.querySelectorAll('[data-dismiss]'))b.onclick=()=>b.closest('dialog').close();
const guest=$('#guest'),signin=$('#signin');
$('#native').href=endpoint;
$('#checkLogin').onclick=()=>load();
$('#sampleLogin').onclick=()=>{$('#sampleReader').close();signin.elements.username.focus();};
for(let i=1;i<=3;i++){
 const b=node('button',null,'sample');
 b.append(node('small',t('source'+i)),node('strong',t('joke'+i)),node('span',t('sampleRead')+' →'));
 b.onclick=()=>{$('#sampleReader h2').textContent=t('joke'+i);$('#sampleReader p').textContent=t('story'+i);$('#sampleReader').showModal();};
 $('#examples').append(b);
}
function welcome(){
 drawer(false);guest.hidden=false;$('#research').hidden=true;$('#guestOffline').hidden=!device.last();
 scrollTo(0,0);
}
function enter(){guest.hidden=true;$('#research').hidden=false;$('#authMsg').textContent='';}
signin.onsubmit=async e=>{
 e.preventDefault();
 const dest=new URL(endpoint+'?c=auth&a=login',location.href);
 const go=signin.querySelector('.btn-important');go.disabled=true;$('#authMsg').textContent=t('loading');
 try{
  if(dest.origin!==location.origin)throw Error();
  const opts={cache:'no-store',mode:'same-origin',credentials:'same-origin',signal:AbortSignal.timeout(20000)};
  const res=await fetch(dest,opts);
  const html=new DOMParser().parseFromString(await res.text(),'text/html');
  const csrf=html.querySelector('input[name=passwordPlain]')?.form?.elements._csrf?.value;
  if(csrf){
   const body=new URLSearchParams(new FormData(signin));body.set('_csrf',csrf);
   signin.elements.passwordPlain.value='';
   const auth=await fetch(dest,{...opts,method:'POST',body,redirect:'manual'});
   if(auth.status>=400)throw Error();
  }
  scope='feeds';await load();
  if(!viewer)throw Error();
  signin.reset();
 }catch{$('#authMsg').textContent=t('loginError');}
 finally{go.disabled=false;signin.elements.passwordPlain.value='';}
};
$('#addFeed').onclick=()=>{
 if(!viewer){welcome();return;}
 const cats=$('#addForm select');
 cats.replaceChildren(...[...form.elements.folder.options].filter(o=>o.value!=='0').map(o=>option(o.text,o.value)));
 $('#addMsg').textContent='';$('#addDialog').showModal();
};
$('#addForm').onsubmit=async e=>{
 e.preventDefault();const f=e.target,b=f.querySelector('button');b.disabled=true;
 const url=new URL(f.elements.url_rss.value);const before=new Set(feedCatalog.keys());
 try{
  if(!viewer||!token||!['https:','http:'].includes(url.protocol)||url.username||url.password)throw Error();
  $('#addMsg').textContent=t('loading');
  const body=new URLSearchParams(new FormData(f));body.set('_csrf',token);
  const res=await fetch(endpoint+'?c=feed&a=add',{method:'POST',mode:'same-origin',body,redirect:'manual',signal:AbortSignal.timeout(45000)});
  if(res.status>=400)throw Error();
  
  const result=await fetch(endpoint+'?c=veille&a=data&scope=feeds&page=1',{cache:'no-store',mode:'same-origin',redirect:'error'}).then(r=>r.json());
  const candidates=result.owner===viewer?result.feeds.filter(x=>!before.has(String(x.id))):[];
  const added=candidates.length===1?candidates[0]:null;
  if(!added)throw Error();
  $('#addDialog').close();f.reset();form.elements.q.value='';scope='feeds';selectSource(0,added.id);notify(t('added')+' · '+added.name);
 }catch{$('#addMsg').textContent=t('feedError');}
 finally{b.disabled=false;}
};
let pendingDownload=null;
const savedKeys=new Set();
function refreshSaved(data){
 savedKeys.clear();
 for(const x of data.items)savedKeys.add(x.localKey);
 for(const b of list.querySelectorAll('.download'))paintDownload(b);
}
function paintDownload(b){
 const saved=savedKeys.has(b.dataset.key);
 b.setAttribute('aria-pressed',String(saved));
 b.title=t(saved?'available':'download');b.setAttribute('aria-label',b.title);
}
async function askVault(items=null){
 const account=viewer||device.last(),attempt=generation;
 try{
  const open=await device.autoOpen(account,!!viewer);
  if(attempt!==generation)return;
  if(open){
   controls();
   const snap=await device.snapshot();report(snap);updateMine(snap);
   if(items)return download(items);
   enter();scope='device';form.elements.q.value='';topic.value='all';scrollTo(0,0);return load();
  }
 }catch{notify(t('errorLocal'));return;}

 pendingDownload=items;$('#vaultMsg').textContent=items?t('download')+' · '+items.length:'';
 $('#vault').showModal();
}
$('#vault').onclose=()=>{$('#openVault').reset();pendingDownload=null;};
async function download(items){
 if(!items.length)return;
 if(!device.opened()){askVault(items);return;}
 try{
  const data=await device.remember(items);report(data);updateMine(data);
  notify(t('downloaded')+' · '+items.length);
 }catch{notify(t('limit'));}
}
$('#openVault').onsubmit=async e=>{
 e.preventDefault();const account=viewer||device.last(),attempt=generation,items=pendingDownload;
 const b=e.target.querySelector('button');b.disabled=true;
 try{
  await device.unlock(account,e.target.elements.phrase.value,!!viewer);
  if(attempt!==generation){device.close();return;}
  $('#vault').close();controls();const snapshot=await device.snapshot();report(snapshot);updateMine(snapshot);
  if(items)await download(items);
  else{enter();scope='device';form.elements.q.value='';topic.value='all';scrollTo(0,0);await load();}
 }catch{$('#vaultMsg').textContent=t('errorLocal');}
 finally{b.disabled=false;e.target.elements.phrase.value='';}
};
$('#guestOffline').onclick=()=>askVault();
$('#bulk').onclick=()=>download(rows.slice());
function speakButton(row){
 const b=button(t('read'),'listen');icon(b,'sound');b.onclick=()=>listen(row,b);return b;
}
let voiceBtn=null,speechRun=0;
const album=$('#album'),dock15=$('#audioDock');
function shrink(){
 album.close();
 if(reader.open)reader.querySelector('header').after(dock15);else document.body.append(dock15);
}
function expandAudio(){
 $('#albumSlot').append(dock15);
 if(!album.open)album.showModal();
}
album.oncancel=e=>{e.preventDefault();shrink();};
$('#miniAudio').onclick=shrink;
$('#fullAudio').onclick=expandAudio;
$('#stopAlbum').onclick=()=>stopVoice();
function stopVoice(){
 if(album.open)shrink();
 $('#trackName').textContent=$('#trackSource').textContent='';
 $('#jacket').replaceChildren();
 globalThis.CSS?.highlights?.delete("spoken");
 $('#audioDock').hidden=true;$('#sentence').textContent='';
 speechRun++;
 if(voiceBtn){window.speechSynthesis?.cancel();voiceBtn.setAttribute('aria-pressed','false');voiceBtn.title=t(voiceBtn.id==='queueBtn'?'queue':'read');voiceBtn.setAttribute('aria-label',voiceBtn.title);voiceBtn=null;}
}
async function listen(row,b,queued=false){
 const same=b===voiceBtn;stopVoice();if(same)return;
 const synth=window.speechSynthesis;
 if(!synth||!window.SpeechSynthesisUtterance){b.title=t('noVoice');alert(t('noVoice'));return;}
 const blocks=row.blocks?.filter(x=>!['img','video','embed'].includes(x[0])).map(x=>x[1]).join('\n');
 const content=[row.title,blocks||row.summary,row.crossref].filter(Boolean).join('. ');
 let lang=detect(content,row.science?.language,language);
 const ticket=speechRun;
 if(!synth.getVoices().length)await new Promise(resolve=>setTimeout(resolve,450));
 if(ticket!==speechRun)return;
 let voice=choose(synth.getVoices(),lang);
 if(!voice?.localService&&!confirm(t('voiceConsent')))return;
 const sentences=Intl.Segmenter?Array.from(new Intl.Segmenter(lang,{granularity:'sentence'}).segment(content),x=>x.segment):[content];
 const parts=sentences.flatMap(s=>s.match(/.{1,190}(?:\s|$)|.{1,190}/gu)||[]).map(s=>s.trim()).filter(Boolean);
 const run=speechRun,owner=viewer||device.opened();
 const id=await digest(identity(row)+'|'+content);
 if(run!==speechRun)return;
 const offsets=[];let cursor=0;
 for(const part of parts){const at=content.indexOf(part,cursor);offsets.push(at);cursor=at+part.length;}
 let i=Math.min(progress(owner,id),Math.max(0,parts.length-1)),paused=false,seq=0;
 voiceBtn=b;b.setAttribute('aria-pressed','true');b.title=t('stop');b.setAttribute('aria-label',b.title);
 const dock=$('#audioDock'),rate=$('#rate'),pause=$('#pauseAudio');
 shrink();
 $('#trackName').textContent=row.title;$('#trackSource').textContent=row.source_name;
 const jacket=$('#jacket');jacket.replaceChildren();
 const cover=images&&picture(row.image||row.blocks?.find(x=>x[0]==='img')?.[1]);
 if(cover){cover.loading='eager';cover.onerror=()=>cover.remove();jacket.append(cover);}
 $('#advance').hidden=!queued||queue.length<2;
 $('#advance').onclick=()=>{const pos=queue.indexOf(row);if(pos!==-1)queue.splice(pos,1);refreshQueue();if(queue.length)playQueue();else stopVoice();};
 const langs=$('#audioLang');
 const populate=()=>{
  const codes=new Set(['fr-FR','en-GB',lang,...synth.getVoices().map(v=>v.lang.replaceAll('_','-')).filter(Boolean)]);
  const names=Intl.DisplayNames?new Intl.DisplayNames([language],{type:'language'}):null;
  langs.replaceChildren(...[...codes].map(c=>{
   let label=c;
   try{label=names?.of(c)||c;}catch{}
   return option(label,c);
  }));langs.value=lang;
 };
 populate();synth.addEventListener?.('voiceschanged',()=>{if(run===speechRun)populate();},{once:true});
 langs.onchange=()=>{
  const chosen=choose(synth.getVoices(),langs.value);
  if(!chosen?.localService&&!confirm(t('voiceConsent'))){langs.value=lang;return;}
  lang=langs.value;voice=chosen;play();
 };
 dock.hidden=false;if(queued)expandAudio();
 rate.replaceChildren(...[0.75,1,1.15,1.3,1.5,1.75,2].map(n=>option(n+'×',n)));
 rate.value=localStorage.getItem('speech.rate')||'1';
 function play(){
  if(run!==speechRun)return;
  const key=++seq;synth.cancel();
  if(i>=parts.length){
   stopVoice();progress(owner,id,0);
   if(queued){const pos=queue.indexOf(row);if(pos!==-1)queue.splice(pos,1);refreshQueue();if(queue.length)playQueue();}
   return;
  }
  progress(owner,id,i);$('#timeline').max=parts.length;$('#timeline').value=i+1;
  paint(reader,parts[i],offsets[i],content);
  pause.textContent=paused?'▶':'Ⅱ';pause.setAttribute('aria-label',t(paused?'resumeAudio':'pauseAudio'));
  $('#sentence').textContent=(i+1)+' / '+parts.length+' · '+parts[i];
  if(paused)return;
  const u=new SpeechSynthesisUtterance(parts[i]);u.lang=voice?.lang||lang;if(voice)u.voice=voice;
  u.rate=Number(rate.value)||1;
  u.onend=()=>{if(run===speechRun&&key===seq){i++;play();}};
  u.onerror=()=>{if(run===speechRun&&key===seq){stopVoice();alert(t('noVoice'));}};
  synth.speak(u);
 }
 $('#resumeStart').onclick=()=>{i=0;play();};
 rate.onchange=()=>{localStorage.setItem('speech.rate',rate.value);play();};
 pause.onclick=()=>{paused=!paused;play();};
 $('#prevAudio').onclick=()=>{i=Math.max(0,i-1);play();};
 $('#nextAudio').onclick=()=>{i++;play();};
 $('#endAudio').onclick=stopVoice;
 play();
}

function report(data) {
	if(!data || !device.opened()) return;
	refreshSaved(data);info.textContent=[t('saved')+' '+data.items.length+' · '+Math.ceil(data.size/1024)+' '+t('kb'),
		t('pending')+' '+data.queue.length,
		data.gone?t('missing')+' '+data.gone:'',
		data.saved?t('stored')+' '+new Date(data.saved).toLocaleString(language):'',
		data.synced?t('sync')+' '+new Date(data.synced).toLocaleString(language):''].filter(Boolean).join('\n');
}
function controls() {
	const unlocked=!!device.opened();
	$('#mine').hidden=!unlocked;group.hidden=!unlocked||scope!=='device';
	$('#unlock').hidden=unlocked||viewer!==device.last();$('#lock').hidden=device.automatic();
	$('#tools').hidden=!unlocked;
	$('#erase').hidden=!unlocked && !(viewer && viewer===device.last());
	$('#save').hidden=!unlocked||scope==='device';
	$('#remove').hidden=!unlocked||scope!=='device';
}
$('#unlock').onsubmit=async e=>{
	e.preventDefault();
	const secret=$('#secret').value;
	$('#secret').value='';
	const account=viewer||device.last();
	const attempt=generation;
	try {
		await device.unlock(account,secret,!!viewer);
		if(attempt!==generation || (viewer && viewer!==account)){device.close();return;}
		controls();report(await device.snapshot());
		if(scope==='device'||!viewer){scope='device';page=1;}
		await load();
	} catch {warn();}
};
$('#lock').onclick=()=>{queue.length=0;refreshQueue();device.close();savedKeys.clear();resetMine();controls();scope='feeds';load();};
$('#erase').onclick=async()=>{
	const account=device.opened()||viewer;
	if(!account||!confirm(t('forget'))) return;
	try {await device.purge(account);clearActivity(account);bus?.postMessage(account);lockView();controls();} catch {warn();}
};
$('#logout').onsubmit=async e=>{
	e.preventDefault();
	const account=viewer;
	if(!account) return;
	if((device.opened()||device.last()===account) && !confirm(t('exit'))) return;
	const csrf=token;
	controller?.abort();
	try {
		if(window.indexedDB && navigator.locks) await device.purge(account);clearActivity(account);
		bus?.postMessage(account);lockView();
		$('#logout input').value=csrf;
		await fetch($('#logout').action,{method:'POST',body:new FormData($('#logout')),mode:'same-origin',redirect:'manual'});location.replace('./');
	} catch {warn();}
};
$('#sync').onclick=()=>load();
const selected=()=>rows.filter((_,i)=>list.children[i]?.querySelector('.pick:checked'));
$('#save').onclick=async()=>{
	const picks=selected();
	try {const stored=await device.remember(picks.length?picks:rows);report(stored);updateMine(stored);} catch {warn();}
};
$('#remove').onclick=async()=>{
	const keys=selected().map(x=>x.localKey);
	if(!keys.length || !confirm(t('confirmRemove'))) return;
	try {report(await device.remove(keys));page=1;await load();} catch {warn();}
};
async function change(action,owner,csrf) {
	if(!owner) throw Error();
	if(device.opened()===owner) {
		report(await device.enqueue(owner,action));
		report(await device.replay(owner,csrf));
	} else if(!csrf || await device.send(owner,csrf,action)!=='ok') throw Error();
	const row=rows.find(x=>x.id===action.id);
	if(row){
  const enabled=action.state==='1';
  if(streamState && row[action.kind]!==enabled && ((scope==='unread'&&action.kind==='read')||(scope==='stars'&&action.kind==='star'))){
   // Replay the boundary page after a membership change, keeping only unseen IDs.
   if(Number.isInteger(streamState.total)){
    streamState.total+=((scope==='unread'?!enabled:enabled)?1:-1);updateTotal(streamState);
   }
   if(streamState.more)streamState.page=Math.max(0,streamState.page-1);
  }
  row[action.kind]=enabled;
 }
}
function localData(data) {
	const term=form.elements.q.value.toLocaleLowerCase();
	const matches=data.items.filter(included).filter(r=>!group.value || r.groups?.includes(group.value)).filter(r=>[r.title,r.author,r.summary,r.doi,r.source_name,r.note,r.quote,...(r.groups||[])]
		.some(v=>v?.toLocaleLowerCase().includes(term)));
	const factor=form.elements.chron.value==='old'?1:-1;
	matches.sort((a,b)=>factor*a.date.localeCompare(b.date));
	page=Math.min(page,Math.max(1,Math.ceil(matches.length/20)));
	return {matches,items:matches.slice((page-1)*20,page*20),more:page*20<matches.length,ready:true,folders:[]};
}
// One active query. Abort resets, but never replace the first cards on append.
let streamState=null;
const pager=$('#pager'),next=$('#next');
const observer='IntersectionObserver' in window ? new IntersectionObserver(entries=>{
 if(entries.some(entry=>entry.isIntersecting))appendPage();
},{rootMargin:'0px 0px 480px 0px'}):null;
function keyOf(row){
 return row.localKey||row.key||row.id||row.doi||row.link||row.title+'|'+row.date;
}
function updateTotal(state){
 const total=Number.isInteger(state.total)?state.total:(!state.more?state.keys.size:null);
 $('#count').textContent=total===null?'…':total.toLocaleString(language);
 $('#count').title=t('total')+' · '+rows.length+' '+t('loaded');
 $('#count').setAttribute('aria-label',t('total')+' '+$('#count').textContent);
}
function renderMore(state,data){
 observer?.unobserve(next);
 state.more=!!data.more;
 const batch=[];
 for(const row of data.items){
  row.title=cleanTitle(row.title);
  const key=state.archive?keyOf(row):row.id||keyOf(row);
  if(state.keys.has(key))continue;
  state.keys.add(key);
  row.summary=tidy(row.summary);
  if(!state.local&&!included(row))continue;
  if(row.doi&&state.group&&!state.local){
   const doi=row.doi.trim().toLowerCase();
   if(state.seenDoi.has(doi)){
    const first=state.seenDoi.get(doi);
    (first._dupes??=[]).push({source:row.source_name,link:row.link});
    const card=list.children[rows.indexOf(first)];
    if(card)showDuplicates(card.querySelector('.extra'),first._dupes);
    continue;
   }
   state.seenDoi.set(doi,row);
  }
  batch.push(row);
 }
 rows.push(...batch);
 const cards=batch.map(article);
 list.append(...cards);
 if(cards.length){
  if(!state.bound){
   state.bound=true;
   bind(state.signal,a=>change(a,state.owner,state.csrf));
  }else list.dispatchEvent(new CustomEvent('added',{detail:cards}));
 }
 $('#bulk').title=t('bulk')+' · '+rows.length;$('#bulk').setAttribute('aria-label',$('#bulk').title);updateTotal(state);
 $('.actions').hidden=!rows.length;
 pager.hidden=!state.more&&!rows.length;
 next.hidden=!state.more;next.disabled=false;
 next.textContent=t('loadMore');
 $('#pager span').textContent=state.more?'':t('end');
 if(!rows.length&&data.ready)status.textContent=t('empty');
 else if(rows.length&&status.textContent===t('empty'))status.textContent=t(scope);
 // Pause sparse topic scans periodically so a rare keyword cannot drain the archive.
 state.empty=batch.length?0:state.empty+1;
 if(state.more&&state.empty<3)observer?.observe(next);
}
async function appendPage(){
 const state=streamState;
 if(!state||!state.more||state.busy||state.signal.aborted)return;
 state.busy=true;observer?.unobserve(next);
 next.disabled=true;next.textContent=t('loading');
 const target=state.page+1;
 try{
  let data;
  if(state.local){
   data={items:state.local.slice((target-1)*20,target*20),more:target*20<state.local.length,ready:true};
  }else{
   const params=new URLSearchParams(state.query);
   params.set('page',target);
   const response=await fetch(endpoint+'?'+params,{signal:AbortSignal.any([state.signal,AbortSignal.timeout(12000)]),cache:'no-store',redirect:'error'});
   if(state.signal.aborted)return;
   if(response.status===401||response.status===403){lockView();welcome();return;}
   if(!response.ok)throw Error();
   data=await response.json();
   if(state.signal.aborted||state!==streamState)return;
   if(data.owner!==state.owner||!data.csrf||data.version!==1){lockView();welcome();return;}
   if(!data.ready||!Array.isArray(data.items))throw Error();
   state.csrf=token=data.csrf;$('#logout input').value=token;
   for(const row of data.items)for(const a of state.pending)if(row.id===a.id)row[a.kind]=a.state==='1';
  }
  state.page=target;
  renderMore(state,data);
 }catch{
  if(state.signal.aborted)return;
  next.disabled=false;next.textContent=t('retry');
  $('#pager span').textContent=t('network');
 }finally{state.busy=false;}
}
next.onclick=()=>{if(streamState)streamState.empty=0;appendPage();};

async function load() {
 page=1;
 const inFeed=streamKeys.includes(scope);
 $('#commands').textContent=t(inFeed?'commands':scope==='library'?'archiveCommands':'offlineCommands');
 $('#backFeed').hidden=scope!=='library';
 $('#archiveToggle').textContent=t(scope==='library'?'returnFeed':'archiveSearch');
 $('#archiveToggle').hidden=scope==='device';
 $('#states').hidden=scope==='library'||scope==='stars';
 $('#context').hidden=inFeed;
 $('#context').textContent=inFeed?'':t(scope==='library'?'archiveHelp':'deviceHelp');
 for(const b of document.querySelectorAll('.state'))b.setAttribute('aria-pressed',String(b.dataset.key===scope));

 $('#filterButton').classList.toggle('filtered',feedId!=='0'||topic.value!=='all'||!!form.elements.q.value||!!folderId&&folderId!=='0');
 const lib=scope==='library', local=scope==='device';$('#bulk').hidden=local;
	if(!form.elements.folder.hidden && form.elements.folder.options.length>1) folderId=form.elements.folder.value||'0';
	const folder=folderId;
	clearPrivate();rows=[];
	controller=new AbortController();
	const {signal}=controller;
	$('h1').textContent=t(scope==='device'?'deviceTab':scope==='stars'?'stars':inFeed?'feeds':scope);updateMini();
	for(const b of document.querySelectorAll('.tab')) b.setAttribute('aria-pressed',String(b.dataset.key===(scope==='stars'?'stars':scope==='library'?'library':'feeds')));
	form.elements.folder.hidden=lib||local;
	form.elements.year.hidden=form.elements.year.disabled=!lib;
	form.elements.doiOnly.parentElement.hidden=!lib;
	form.elements.mode.hidden=!lib||!lexical;
	form.elements.q.placeholder=t(lib||local?'search':'rssquery');
	const params=new URLSearchParams({c:'veille',a:'data',scope:local?'feeds':scope,page:local?1:page,q:local?'':form.elements.q.value,chron:form.elements.chron.value});
	if(lib) {
		if(form.elements.year.value) params.set('year',form.elements.year.value);
		if(form.elements.doiOnly.checked) params.set('doiOnly','1');
		params.set('mode',form.elements.mode.value);
	} else {params.set('folder',folder);params.set('feed',local?'0':feedId);}
	status.textContent=t('loading');$('#login').hidden=true;
	try {
		let data,pending=[];
		if(!local || (navigator.onLine && viewer)) {
   if(!viewer&&!local&&navigator.onLine&&guest.hidden){
    const auth=await fetch(endpoint+'?c=auth&a=login',{mode:'same-origin',cache:'no-store',redirect:'manual',signal:AbortSignal.any([signal,AbortSignal.timeout(10000)])});
    if(auth.ok&&auth.headers.get('content-type')?.includes('text/html')){
     const doc=new DOMParser().parseFromString(await auth.text(),'text/html');
     if(signal.aborted)return;
     if(doc.querySelector('input[name=passwordPlain]')){welcome();return;}
    }
   }
			let res;
			try {
				res=await fetch(endpoint+'?'+params,{signal:AbortSignal.any([signal,AbortSignal.timeout(10000)]),cache:'no-store',redirect:'manual'});
			} catch {
				if(!local || signal.aborted) throw Error();
			}
			if(res) {
				if(!res.ok || !res.headers.get('content-type')?.includes('application/json')) {
					if(!signal.aborted && (res.type==='opaqueredirect' || res.status===401 || res.status===403 || res.ok)){lockView();welcome();return;}
					throw Error();
				}
				data=await res.json();
				if(signal.aborted) return;
				if(data.version!==1 || !data.csrf || !data.owner) throw Error();
				if((viewer && viewer!==data.owner)||(device.opened() && device.opened()!==data.owner)) {
					lockView();controls();scope='feeds';load();return;
				}
				viewer=data.owner;token=data.csrf;
    $('#inviteBtn').hidden=!data.admin;
    if(!device.opened()&&navigator.locks){
     await device.autoOpen(viewer).catch(()=>false);
     if(signal.aborted)return;
    }
				$('#logout input').value=token;$('#logout').hidden=false;
			}
		}
		controls();
		if(device.opened()) {
			const stored=(data && await device.replay(viewer,token)) || await device.snapshot();
			if(signal.aborted) return;
			report(stored);updateMine(stored);pending=stored.before||[];
			if(local) data=localData(stored);
			else for(const row of data.items) {
				for(const action of stored.before) if(row.id===action.id) row[action.kind]=action.state==='1';
			}
		} else if(local) {
			status.textContent=t('unlock');askVault();return;
		}
		for(const f of data.folders) form.elements.folder.add(option(f.name,f.id));
		form.elements.folder.value=folder;
  sources(data);
  for(const r of data.items)r.summary=tidy(r.summary);
  $('#count').title=t('pageCount');
  
		if(lib) lexical=data.lexical;
		form.elements.mode.hidden=!lib||!lexical;
		status.textContent=!data.ready?t('off'):!data.items.length?t('empty'):local?t('device'):t('sync')+' '+new Date().toLocaleTimeString(language);
		$('#topic-label span').textContent=t(local?'localFilter':'current');
  $('#research').dataset.folder=lib?'archive':local?'device':folder;
  streamState={seenDoi:new Map(),group:$('#groupDoi').checked,query:params,signal,total:local?data.matches.length:data.total,archive:lib,local:local?data.matches:null,owner:local?device.opened():viewer,csrf:token,keys:new Set(),page:1,empty:0,pending};
  enter();renderMore(streamState,data);
  $('#activeTopic').hidden=topic.value==='all';
  $('#activeTopic').textContent=topic.selectedOptions[0]?.textContent+' ×';
  if(viewer)onboard();
	} catch {
		if(signal.aborted) return;
		clearPrivate();status.textContent=t(navigator.onLine?'failed':'network');$('#login').hidden=false;
		if(!viewer&&!local){welcome();if(!navigator.onLine&&device.last()&&!$('#vault').open)askVault();$('#authMsg').textContent=t(navigator.onLine?'connectionHint':'network');}
	}
}
form.onsubmit=e=>{$('.top').classList.remove('finding');e.preventDefault();if(!$('#panel').hidden&&!$('#picker').hidden&&[...draft].sort().join(',')!==selectedFeeds().sort().join(','))commitFeeds();scrollTo(0,0);page=1;load();};
form.onreset=()=>queueMicrotask(()=>{feedId=folderId='0';form.elements.folder.hidden=true;topic.value='all';page=1;load();});
$('#refresh').onclick=()=>{scrollTo(0,0);load();};
document.addEventListener('keydown',e=>{
	if(reader.open || e.altKey||e.ctrlKey||e.metaKey||e.target.matches('input,select,textarea')) return;
	if(e.key==='/'){e.preventDefault();expandSearch();return;}
	if(e.key==='j'||e.key==='k') {
		active=(e.key==='j'?active?.nextElementSibling:active?.previousElementSibling)||active||list.firstElementChild;
		active?.focus();
	} else if(e.key==='m'||e.key==='s') active?.querySelector('[data-kind="'+(e.key==='m'?'read':'star')+'"]')?.click();
});
window.addEventListener('pagehide',()=>{queue.length=0;refreshQueue();work.close();workBody.replaceChildren();subs.replaceChildren();clearSources();$('h1').textContent=t('feeds');updateMini();generation++;device.close();resetMine();rows=[];$('#secret').value='';info.textContent='';clearPrivate();});
window.addEventListener('pageshow',e=>{if(e.persisted) load();});
window.addEventListener('online',()=>{if(!guest.hidden||scope!=='device')load();});
import {detect,choices,choose} from './speech.js';
$('#activeTopic').onclick=()=>{topic.value='all';topic.onchange();};
function expandSearch(){
 $('.top').classList.add('finding');form.elements.q.focus();
}
$('.search button').onclick=e=>{
 if(!form.elements.q.getClientRects().length){e.preventDefault();expandSearch();}
};
document.addEventListener('pointerdown',e=>{if(!form.contains(e.target))$('.top').classList.remove('finding');});
document.addEventListener('keydown',e=>{if(e.key==='Escape')$('.top').classList.remove('finding');});

let swipe;
list.addEventListener('touchstart',e=>{
 swipe=null;
 if(e.touches.length!==1||innerWidth>900||!['feeds','unread'].includes(scope)||
 e.target.closest('button,a,input,select,textarea,details,video,[contenteditable]'))return;
 const p=e.touches[0];
 if(p.clientX>25&&p.clientX<innerWidth-25)swipe=[p.clientX,p.clientY,performance.now(),scope];
},{passive:true});
list.addEventListener('touchcancel',()=>swipe=null);
list.addEventListener('touchend',e=>{
 const start=swipe;swipe=null;
 if(!start||e.touches.length||start[3]!==scope||performance.now()-start[2]>750||
 getSelection()?.toString()||document.querySelector('dialog[open],.drawer'))return;
 const p=e.changedTouches[0],dx=p.clientX-start[0],dy=Math.abs(p.clientY-start[1]);
 if(Math.abs(dx)<Math.max(76,dy*2.5))return;
 if(dx>0&&scope==='unread'){
  if(scrollY>0)scrollTo({top:0,behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth'});
 }else if(dx>0||scope==='unread'){
  const target=dx>0?'unread':'feeds';
  $('#states [data-key='+target+']').click();notify(t(dx>0?'unread':'everything'));
 }
},{passive:true});

const prefs=$('#prefs'),security=$('#security');
function voiceMenu(){
 const voices=window.speechSynthesis?.getVoices()||[];
 for(const lang of ['fr-FR','en-GB']){
  const select=document.getElementById(lang);
  select.replaceChildren(option(t('automatic'),''));
  for(const v of choices(voices,lang)) select.add(option(v.name+' · '+v.lang,v.voiceURI));
  select.value=localStorage.getItem('speech.'+lang)||'';
  if(select.selectedIndex<0)select.selectedIndex=0;
  select.onchange=()=>localStorage.setItem('speech.'+lang,select.value);
 }
}
window.speechSynthesis?.addEventListener('voiceschanged',()=>{if(prefs.open)voiceMenu();});
$('#spoken').onchange=e=>localStorage.setItem('speech.lang',e.target.value);
$('#prefsBtn').onclick=()=>{
 $('.top > .pop').open=false;
 $('#spoken').value=localStorage.getItem('speech.lang')||'auto';voiceMenu();
 const locked=!device.opened()&&viewer===device.last();
 const enable=!locked&&(!device.opened()||device.automatic());
 $('#newPhrase').hidden=!enable;
 for(const i of security.querySelectorAll('input'))i.disabled=!enable;
 $('#changeKey').textContent=t(locked?'unlock':enable?'protectOn':'protectOff');
 $('#prefMsg').textContent='';prefs.showModal();
};
prefs.onclose=()=>security.reset();
security.onsubmit=async e=>{
 e.preventDefault();
 const owner=viewer||device.opened();
 if(!owner)return;
 if(!device.opened()&&viewer===device.last()){prefs.close();return askVault();}
 const enable=!$('#newPhrase').hidden;
 if(enable&&$('#pass1').value!==$('#pass2').value){$('#prefMsg').textContent=t('noMatch');return;}
 if(!enable&&!confirm(t('privateHelp')))return;
 $('#changeKey').disabled=true;
 try{
  const phrase=enable?$('#pass1').value:'';
  if(!device.opened())await device.unlock(owner,phrase,true);
  else await device.protect(phrase);
  controls();const snap=await device.snapshot();report(snap);updateMine(snap);
  prefs.close();notify(t(enable?'protectOn':'protectOff')+' ✓');
 }catch{$('#prefMsg').textContent=t('errorLocal');}
 finally{$('#changeKey').disabled=false;}
};
$('#inviteBtn').onclick=()=>{
 $('.top > .pop').open=false;
 const link=new URL('./',location.href).href;
 $('#loginURL').value=link;
 $('#createUser').href=endpoint+'?c=user&a=create';
 $('#emailLink').href='mailto:?subject=Strates&body='+encodeURIComponent(t('mailText')+'\n\n'+link);
 $('#copyLink').textContent=t('copyLink');
 $('#copyLink').onclick=async()=>{
  try{await navigator.clipboard.writeText(link);$('#copyLink').textContent=t('copiedLink');}
  catch{$('#loginURL').select();}
 };
 $('#invitation').showModal();
};

let installEvent,offered=false;
const installed=()=>navigator.standalone||matchMedia('(display-mode: standalone)').matches;
function installHint(){
 $('#installNow').hidden=!installEvent;
 $('#manualInstall').textContent=installEvent?'':t(/iPhone|iPad|iPod/.test(navigator.userAgent)?'iosHelp':'androidHelp');
}
function showInstall(){
 $('.top > .pop').open=false;installHint();$('#homeApp').showModal();
}
const hint=$('#installHint');
function snooze(){
 hint.hidden=true;localStorage.setItem('home.next',Date.now()+30*86400000);
}
function suggestInstall(){
 if(offered||installed()||!viewer||!navigator.onLine||document.querySelector('dialog[open]')||
 Date.now()<Number(localStorage.getItem('home.next')))return;
 if(!installEvent&&!/iPad|iPhone|iPod/.test(navigator.userAgent)&&!(navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1))return;
 if(!matchMedia('(pointer:coarse)').matches)return;
 offered=true;
 setTimeout(()=>{
  if(!installed()&&viewer&&!document.querySelector('dialog[open],.drawer,.pop[open]')){
   hint.hidden=false;setTimeout(()=>hint.hidden=true,12000);
  }
 },9000);
}
$('#laterInstall').onclick=snooze;
$('#quickInstall').onclick=()=>{snooze();if(installEvent)$('#installNow').click();else showInstall();};
$('#homeApp').onclose=snooze;
$('#install').hidden=installed();$('#install').onclick=showInstall;
$('#installNow').onclick=()=>{
 const event=installEvent;installEvent=null;$('#homeApp').close();event?.prompt();
};
window.addEventListener('beforeinstallprompt',e=>{e.preventDefault();installEvent=e;installHint();suggestInstall();});
window.addEventListener('appinstalled',()=>{hint.hidden=true;$('#homeApp').close();$('#install').hidden=true;localStorage.setItem('home.next',Number.MAX_SAFE_INTEGER);});
import {updates} from './release.js';
import {sciencePanel} from './science.js';
updates($('#checkVersion'),$('#applyVersion'),t,notify);
import {plan,payload} from './opml.js';
const first=$('#first'),opml=$('#opml'),opFile=$('#opFile'),opSubmit=$('#opSubmit'),opStatus=$('#opStatus'),preview=$('#opPreview');
let introKey='',importPlan=null,revision=0;
function onboard(){
 if(!navigator.onLine||document.querySelector('dialog[open]'))return;
 introKey='strates.welcome.'+viewer;
 if(!localStorage.getItem(introKey))first.showModal();
 else suggestInstall();
}
first.addEventListener('click',e=>{if(e.target.closest('button')&&viewer&&introKey)localStorage.setItem(introKey,'done');});
first.onclose=()=>{
 if(viewer&&introKey)localStorage.setItem(introKey,'done');
 if(viewer)suggestInstall();
};
$('#guideBtn').onclick=()=>{$('.top > .pop').open=false;first.showModal();};
$('#firstAdd').onclick=()=>{first.close();$('#addFeed').click();};
$('#firstImport').onclick=()=>{first.close();$('#bringBtn').click();};
$('#bringBtn').onclick=()=>{
 if(!viewer){welcome();return;}
 drawer(false);opml.showModal();
};
function resetImport(){
 revision++;importPlan=null;opSubmit.disabled=true;preview.replaceChildren();opStatus.textContent='';
}
opml.onclose=()=>{resetImport();opFile.value='';if(viewer)suggestInstall();};
opFile.onchange=async()=>{
 resetImport();const id=revision;
 try{
  const result=await plan(opFile.files[0],[...feedCatalog.values()]);
  if(id!==revision)return;
  importPlan=result;
  opStatus.textContent=[t('opNew')+' · '+result.items.length,t('opSkip')+' · '+result.duplicates,t('opInvalid')+' · '+result.invalid].join('\n');
  for(const f of result.items)preview.append(node('div',(f.folder||t('opRoot'))+' / '+f.title+' · '+f.host));
  opSubmit.disabled=!result.items.length;
 }catch{if(id===revision)opStatus.textContent=t('opBad');}
};
opml.oncancel=e=>{if(opFile.disabled)e.preventDefault();};
opSubmit.onclick=async()=>{
 if(!viewer||!token||!importPlan?.items.length)return;
 const owner=viewer,id=revision,items=importPlan.items;
 opSubmit.disabled=opFile.disabled=$('#opClose').disabled=true;
 opStatus.textContent=t('loading');
 const check=()=>fetch(endpoint+'?c=veille&a=data&scope=feeds&page=1',{mode:'same-origin',cache:'no-store',redirect:'error'}).then(r=>r.json());
 try{
  const before=await check();
  if(before.owner!==owner||viewer!==owner||id!==revision)throw Error();
  const existing=new Set(before.feeds.map(f=>f.urlHash));
  const pending=items.filter(f=>!existing.has(f.hash));
  if(pending.length){
   const res=await fetch(endpoint+'?c=importExport&a=import',{method:'POST',mode:'same-origin',redirect:'manual',body:payload(pending,before.csrf),signal:AbortSignal.timeout(310000)});
   if(res.status>=400)throw Error();
  }
  const after=await check();
  if(after.owner!==owner||owner!==viewer||id!==revision)throw Error();
  const hashes=new Set(after.feeds.map(f=>f.urlHash));
  const missing=pending.filter(f=>!hashes.has(f.hash));
  opStatus.textContent=t('opDone')+' · '+(pending.length-missing.length)+' / '+pending.length;
  preview.replaceChildren();
  if(missing.length){
   opStatus.textContent+='\n'+t('opPending');
   for(const f of missing)preview.append(node('div',f.title+' · '+f.host));
  }
  await load();
 }catch{if(id===revision)opStatus.textContent=t('opFail');}
 finally{opFile.disabled=$('#opClose').disabled=false;opFile.value='';}
};
const work=$('#work14'),workBody=$('#workBody'),queue=[];
function clearActivity(account){
 for(const kind of ['opens','audio'])localStorage.removeItem('strates14:'+account+':'+kind);
}
function showDuplicates(extra,items){
 extra.querySelector('.duplicates')?.remove();
 const badge=extra.closest('article')?.querySelector('.doiCount');
 if(badge)badge.textContent='×'+(items.length+1);
 const box=node('details',null,'duplicates');
 box.append(node('summary',t('dupes')+' · '+items.length));
 for(const item of items){
  const line=node('p',item.source);const link=external(item.link);
  if(link)line.append(link);box.append(line);
 }
 extra.append(box);
}
function refreshQueue(){
 $('#listenList b').textContent=queue.length;
 $('#queueBtn').textContent=t('queue')+' · '+queue.length;
}
$('#listenList').onclick=showQueue;
function enqueue(items){
 for(const r of items)if(!queue.some(q=>identity(q)===identity(r)))queue.push(r);
 refreshQueue();notify(t('addedAudio')+' · '+queue.length,playQueue);
}
function playQueue(){
 if(!queue.length)return;
 work.close();
 stopVoice();
 listen(queue[0],$('#queueBtn'),true);
}
function openWork(){
 drawer(false);document.querySelectorAll('.pop').forEach(p=>p.open=false);
 workBody.replaceChildren();if(!work.open)work.showModal();
}
function showQueue(){
 $('#toast').hidden=true;refreshQueue();
 openWork();workBody.append(node('h3',t('queue')+' · '+queue.length));
 if(!queue.length){const steps=node('ol',null,'queueTips');
 for(const k of ['guideOne','guideTwo','guideThree'])steps.append(node('li',t(k)));
 workBody.append(node('strong',t('emptyQueue')),steps);return;}
 const start=button(t('playAll'),'btn-important');start.onclick=playQueue;workBody.append(start);
 queue.forEach((row,i)=>{
  const line=node('div',null,'queueRow'),up=button('↑',''),remove=button('×','');
  up.disabled=!i;remove.title=t('delete');up.title=t('top');
  up.onclick=()=>{queue.splice(i,1);queue.splice(i-1,0,row);showQueue();};
  remove.onclick=()=>{queue.splice(i,1);showQueue();};
  line.append(node('span',row.title),up,remove);workBody.append(line);
 });
}
$('#queueBtn').onclick=showQueue;
$('#playlist').onclick=()=>{const picks=selected();enqueue(picks.length?picks:rows);document.querySelectorAll('.pop').forEach(p=>p.open=false);};
$('#dashboard').onclick=async()=>{
 openWork();
 const owner=viewer||device.opened(),stats=node('div'),health=node('div');
 workBody.append(stats,health);activity(owner,feedCatalog,t,node,stats);
 health.append(node('h3',t('health')));
 try{
  const result=await fetch(endpoint+'?c=veille&a=health',{cache:'no-store',redirect:'error'}).then(r=>r.json());
  if(result.owner!==owner||owner!==viewer)return;
  const cutoff=Date.now()/1000-60*86400;
  for(const feed of result.feeds.sort((a,b)=>Number(b.error)-Number(a.error)||a.published-b.published)){
   const state=feed.error?'broken':!feed.published?'unknownDate':feed.published<cutoff?'quiet':'healthy';
   const line=node('div',null,'healthRow '+state);
   line.append(node('strong',feed.name),node('small',t(state)+(feed.published?' · '+new Date(1000*feed.published).toLocaleDateString(language):'')));
   health.append(line);
  }
 }catch{health.append(node('p',t('network')));}
};
$('#smart').onclick=async()=>{
 try{
  if(!device.opened()&&!await device.autoOpen(viewer,true)){askVault();return;}
  controls();updateMine(await device.snapshot());
  $('#panel').hidden=true;$('#filterButton').setAttribute('aria-expanded','false');
  if(matchMedia('(max-width:900px)').matches)drawer(true);
  $('#mine details').open=true;
  const input=$('#searches input');input.focus();input.scrollIntoView({block:'center'});
 }catch{notify(t('errorLocal'));}
};
$('#groupDoi').checked=localStorage.getItem('strates.groupDoi')!=='no';
$('#oaAuto').checked=localStorage.getItem('strates.oa')==='yes';
$('#groupDoi').onchange=e=>{localStorage.setItem('strates.groupDoi',e.target.checked?'yes':'no');load();};
$('#oaAuto').onchange=e=>localStorage.setItem('strates.oa',e.target.checked?'yes':'no');
load();
