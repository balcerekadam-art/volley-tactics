const CACHE = 'volley-tactics-ink-0082';
const assets = [
  ...['fflate/fflate-0.8.4.js','fflate/LICENSE','pdf/LICENSE','pdf/Roboto-LICENSE','millirec/LICENSE','millirec/ATTRIBUTION.txt',
      'match.css?v=82','live.js?v=80','theme.css?v=80','language.js?v=80','profile.js?v=81','rotation.js?v=80','match-actions.js?v=80','report.js?v=80','help.js?v=81',
      'pdf/pdfmake.min.js','pdf/vfs_fonts.js'].map(name=>'./ink-lab-002/'+name),
  './ink-lab-002/home.css?v=81', './ink-lab-002/home.js?v=81', './ink-lab-002/inkscout-logo.webp', './ink-lab-002/inkscout-mark.png',
  './ink-lab-002/millirec/cnn-web.js',
  './ink-lab-002/millirec/cnn-web.wasm',
  './ink-lab-002/millirec/core.js',
  './ink-lab-002/millirec/options/all.json',
  './ink-lab-002/millirec/options/all/all-base.head.bin',
  './ink-lab-002/millirec/options/all/all-base.q4.bin',
  './ink-lab-002/millirec/options/all/all-tiny.bin',
  './ink-lab-002/millirec/options/all/all-tiny.head.bin',
  './ink-lab-002/millirec/options/digits.json',
  './ink-lab-002/millirec/options/digits/digits-base.head.bin',
  './ink-lab-002/millirec/options/digits/digits-base.q4.bin',
  './ink-lab-002/millirec/options/digits/digits-tiny.bin',
  './ink-lab-002/millirec/options/digits/digits-tiny.head.bin',
  './ink-lab-002/read-code.js?v=80',
'./', './index.html', './classic.html', './ink-lab-002/', './ink-lab-002/index.html',
  './ink-lab-002/recogniser-0022.js?v=80', './manifest.webmanifest', './icon-192.png', './icon-512.png'];
self.addEventListener('install', event => event.waitUntil(
  caches.open(CACHE).then(cache => cache.addAll(assets)).then(() => self.skipWaiting())
));
self.addEventListener('activate', event => event.waitUntil(
  caches.keys().then(keys => Promise.all(keys.filter(key => key.startsWith('volley-tactics-') && key !== CACHE)
    .map(key => caches.delete(key)))).then(() => self.clients.claim())
));
self.addEventListener('fetch', event => {
  const request = event.request;
  if (request.method !== 'GET' || new URL(request.url).origin !== self.location.origin) return;
  event.respondWith(fetch(request).catch(() => caches.match(request,{ignoreSearch:request.mode==='navigate'})));
});
