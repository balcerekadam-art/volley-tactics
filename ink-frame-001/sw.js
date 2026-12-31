const cache='inkframe-lab-001-v2'
const files=['./','index.html','app.js','archive.js','style.css','app.webmanifest','icon.png','small.png']
const urls=files.map(f=>new URL(f,self.registration.scope).href)
self.oninstall=e=>e.waitUntil(caches.open(cache).then(c=>c.addAll(urls)))
self.onactivate=e=>e.waitUntil(self.clients.claim())
self.onfetch=e=>{
 if(e.request.method!=='GET'||!urls.includes(e.request.url))return
 e.respondWith(caches.open(cache).then(c=>c.match(e.request)).then(hit=>hit||fetch(e.request)))
}
