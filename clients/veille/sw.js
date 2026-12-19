const prefix='strates:'+self.registration.scope+':';
const version=prefix+'0.15.0-a5e0dcf367f7';
const files=['./activity.js','./research.js','./science.js','./release.js','./opml.js','./speech.js','./interface.js','./reading.js','./horizon.webp','./','./index.html','./app.css','./app.js','./config.js','./actions.js','./device.js','./library.js','./topics.js','./topics.json','./app.webmanifest','./labels.json','./icon.svg','./icon-192.png','./icon-512.png'];
const urls=new Set(files.map(path=>new URL(path,self.registration.scope).href));
self.oninstall=e=>e.waitUntil(caches.open(version).then(cache=>cache.addAll(files.map(path=>new Request(path,{cache:'reload'})))));
self.onactivate=e=>e.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>k.startsWith(prefix)&&k!==version).map(k=>caches.delete(k)))));
self.onfetch=e=>{
	if(e.request.method==='GET' && urls.has(e.request.url)) {
		e.respondWith(caches.open(version).then(async cache=>(await cache.match(e.request))||fetch(e.request)));
	}
};
self.onmessage=e=>{if(e.data==='activate')e.waitUntil(self.skipWaiting());};
