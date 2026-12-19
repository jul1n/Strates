import {metadata} from './research.js';
'use strict';
export function bind(signal,change) {
	const root = document.querySelector('#research');
	const papers = root?.querySelector('.papers');
	if (!papers) return;
	const attach=cards=>{
 const get=selector=>cards.flatMap(card=>[...card.querySelectorAll(selector)]);
 for (const b of get('.change')) {
		b.hidden = false;
		b.onclick = async () => {
			const state = b.dataset.state === '1' ? '0' : '1';
			b.disabled = true;
			try {
				await change({id:b.dataset.id,kind:b.dataset.kind,state});
				b.dataset.state = state;
				b.title = state === '1' ? b.dataset.on : b.dataset.off; b.setAttribute('aria-label',b.title);
			} catch {
				b.title=b.dataset.error; b.setAttribute('aria-label',b.title); root.querySelector('#status').textContent=b.title;
			} finally {
				b.disabled = false;
			}
		};
	}
	if (navigator.clipboard) {
		for (const b of get('.copy')) {
			b.hidden = false;
			b.onclick = async () => {
				const code = b.closest('article').querySelector('code');
				try {
					await navigator.clipboard.writeText(code.textContent);
					b.textContent = b.dataset.ok;
				} catch {
					const range = document.createRange();
					range.selectNodeContents(code);
					window.getSelection().removeAllRanges();
					window.getSelection().addRange(range);
				}
			};
		}
	}
	
 };
 attach([...papers.children]);
 papers.addEventListener('added',event=>attach(event.detail),{signal});
 const toggle = root.querySelector('#switch-view');
	toggle.hidden = false;
	toggle.value='panorama';
 try { toggle.value = localStorage.getItem('strates.layout09') || 'panorama'; } catch {}
	const layout = () => {
		papers.className = 'papers ' + (toggle.value === 'list' ? 'compact' : toggle.value);
	};
	toggle.onchange = () => {
		layout();
		try { localStorage.setItem('strates.layout09', toggle.value); } catch {}
	};
	layout();
	const selected = () => {
		const checked = [...papers.querySelectorAll('.pick:checked')];
		return checked.length ? checked.map(n => n.closest('article')) : papers.querySelectorAll('article');
	};
	const download = (body, type, filename) => {
		const a = document.createElement('a');
		a.href = URL.createObjectURL(new Blob([body], {type}));
		a.download = filename;
		a.click();
		setTimeout(() => URL.revokeObjectURL(a.href), 30000);
	};
	for (const box of papers.querySelectorAll('.pick')) box.parentElement.hidden = false;
	root.querySelector('#export-scope').hidden = false;
	const offline = root.querySelector('#offline');
	offline.hidden = false;
	offline.onclick = () => {
		const doc = document.implementation.createHTMLDocument(root.querySelector('h1').textContent);
		doc.documentElement.lang = document.documentElement.lang;
		const meta = doc.createElement('meta');
		meta.setAttribute('charset', 'utf-8');
		doc.head.prepend(meta);
		const viewport = doc.createElement('meta');
		viewport.name = 'viewport';
		viewport.content = 'width=device-width, initial-scale=1';
		doc.head.append(viewport);
		const style = doc.createElement('style');
		style.textContent = 'body{font:1.1rem/1.6 system-ui;max-width:44rem;margin:auto;padding:1rem;overflow-wrap:anywhere}article{border-bottom:1px solid;padding:1rem 0}h2{font-size:1.3rem}';
		doc.head.append(style);
		for (const paper of selected()) {
			const article = doc.createElement('article');
			for (const sel of ['time','small span','h2','.authors','code','.abstract']) {
				const source = paper.querySelector(sel);
				if (!source) continue;
				const block = doc.createElement(sel === 'h2' ? 'h2' : 'p');
				block.textContent = source.textContent;
				article.append(block);
			}
			doc.body.append(article);
		}
		download('<!doctype html>' + doc.documentElement.outerHTML, 'text/html;charset=utf-8', 'FreshRSS.html');
	};
	const save = root.querySelector('#export-ris');
	save.hidden = false;
	save.onclick = () => {
		const lines = [];
		const add = (tag, value) => {
			if (value) lines.push(tag + '  - ' + value.replace(/[\r\n]+/g, ' ').trim());
		};
		for (const paper of selected()) {
			const text = selector => paper.querySelector(selector)?.textContent || '';
			const item=metadata.get(paper)||{},science=item.science||{};
   add('TY', item.doi ? 'JOUR' : 'GEN');
   for(const [tag,k] of [['VL','volume'],['IS','issue'],['PB','publisher'],['SN','issn']]){
    if(science[k])add(tag,String(science[k]));
   }
   if(item.pdf)add('L1',item.pdf);
   for(const group of item.groups||[])add('KW',group);
			add('TI', text('h2'));
			add('JO', text('small span'));
			add('PY', text('time').slice(0, 4));
			for (const author of text('.authors').split('; ')) add('AU', author);
			add('DO', item.doi||text('code'));
			add('AB', item.crossref||text('.abstract'));
			add('UR', paper.querySelector('.external')?.href);
			lines.push('ER  - ', '');
		}
		download(lines.join('\r\n'), 'application/x-research-info-systems', 'Strates-Zotero.ris');
	};
	}
