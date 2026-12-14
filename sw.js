// Service worker: cho phép mở công cụ khi không có mạng.
// Có mạng: luôn lấy bản mới nhất từ máy chủ rồi lưu lại. Mất mạng: dùng bản đã lưu.
const CACHE = 'cctt-v1';
const CORE = ['./', './index.html', './app.js', './data.js', './manifest.json', './icon-192.png', './icon-512.png',
  ...['H','HDB','HDB_SY2','HJ','HJDB_7','HJDB_9','FJ','FJDB','FJh','FJhDB','HJFJ','HJFJDB','HJFJDB_5','HJFJDB_7','HJFJDB_9','HJFJDB_SY3','LJ','LJDB','LJDB_Z'].map(c => './img/' + c + '.jpg')];
self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(CORE)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== location.origin) {
    // font Google: dùng bản đã lưu nếu có, không có thì bỏ qua (trang vẫn chạy với font hệ thống)
    e.respondWith(caches.match(req).then(r => r || fetch(req).then(res => { const cp = res.clone(); caches.open(CACHE).then(c => c.put(req, cp)); return res; }).catch(() => new Response('', { status: 504 }))));
    return;
  }
  e.respondWith(
    fetch(req).then(res => {
      if (res.ok) { const cp = res.clone(); caches.open(CACHE).then(c => c.put(req, cp)); }
      return res;
    }).catch(() => caches.match(req, { ignoreSearch: true }).then(r => r || caches.match('./index.html')))
  );
});
