// يخلي التطبيق يفتح ويشتغل حتى بدون نت. التغييرات تنحفظ على التلفون وتترفع لما يرجع النت.
const CACHE = 'budget-v12';
const SB = 'https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.99.3/dist/umd/supabase.js';
const SHELL = ['./', 'index.html', 'config.js', 'manifest.json', 'icon-180.png', 'icon-192.png', 'icon-512.png', SB];
self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(async c => {
    await c.addAll(SHELL.filter(x => x !== SB));
    try { await c.add(SB); } catch {}
  }).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
const keep = u => u.origin === location.origin || u.hostname === 'cdn.jsdelivr.net' || u.hostname.startsWith('fonts.');
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.hostname.endsWith('supabase.co') || !keep(u)) return;
  // الملفات الثابتة (المكتبة والخطوط): من الذاكرة أول
  if (u.origin !== location.origin) {
    e.respondWith(caches.match(e.request).then(hit => hit || fetch(e.request).then(r => {
      if (r.ok || r.type === 'opaque') { const copy = r.clone(); caches.open(CACHE).then(c => c.put(e.request, copy)); }
      return r;
    })));
    return;
  }
  // صفحات التطبيق: من النت أول عشان التحديثات، ولو النت مقطوع أو بطيء من الذاكرة
  e.respondWith((async () => {
    const cached = () => caches.match(e.request, { ignoreSearch: true }).then(r => r || (e.request.mode === 'navigate' ? caches.match('index.html') : undefined));
    const net = fetch(e.request).then(r => {
      if (r.ok) { const copy = r.clone(); caches.open(CACHE).then(c => c.put(e.request, copy)); }
      return r;
    });
    const slow = new Promise(res => setTimeout(res, 3500)).then(cached);
    try { return (await Promise.race([net, slow])) || await net; }
    catch { return (await cached()) || Response.error(); }
  })());
});
