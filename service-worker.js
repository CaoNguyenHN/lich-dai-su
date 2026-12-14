/* Ngọc Hạp Thông Thư - Service Worker V1.2
 * - Tải sẵn toàn bộ tệp ứng dụng vào bộ nhớ đệm có đánh số phiên bản (chạy nền).
 * - Bản mới KHÔNG tự kích hoạt: chờ người dùng bấm "Cập nhật ngay" (tin nhắn SKIP_WAITING).
 * - Ngoại tuyến: luôn phục vụ bản đã cài gần nhất từ bộ nhớ đệm.
 */
importScripts('./version.js'); // cung cấp self.APP_VERSION và self.APP_BUILD

const CACHE_PREFIX = 'ngoc-hap-thong-thu-';
const CACHE_NAME = CACHE_PREFIX + 'v' + self.APP_VERSION + '-' + self.APP_BUILD;
// Bộ nhớ đệm của bản V1.1. Bản V1.1 chưa có giao diện thông báo nên khi nâng cấp từ V1.1 sẽ kích hoạt ngay một lần.
const LEGACY_CACHES = ['ngoc-hap-thong-thu-v2-split'];

const APP_SHELL = [
  './', './index.html', './styles.min.css', './app.js', './version.js', './pwa-update.js',
  './manifest.webmanifest',
  './icons/icon-192.png', './icons/icon-512.png', './icons/icon-maskable-512.png',
  './icons/apple-touch-icon.png'
];

self.addEventListener('install', (event) => {
  event.waitUntil((async () => {
    try {
      const cache = await caches.open(CACHE_NAME);
      // cache: 'reload' bỏ qua bộ nhớ đệm HTTP của trình duyệt/hosting để chắc chắn lấy tệp mới nhất.
      await Promise.all(APP_SHELL.map(async (url) => {
        const response = await fetch(new Request(url, { cache: 'reload' }));
        if (!response || !response.ok) throw new Error('Không tải được ' + url + ' (' + (response && response.status) + ')');
        await cache.put(url, response);
      }));
    } catch (error) {
      // Tải thiếu một tệp thì bỏ cả bộ: bản đang dùng vẫn nguyên vẹn, lần mở sau sẽ thử lại.
      await caches.delete(CACHE_NAME);
      throw error;
    }
    const keys = await caches.keys();
    if (keys.some((key) => LEGACY_CACHES.includes(key))) await self.skipWaiting();
  })());
});

self.addEventListener('activate', (event) => {
  event.waitUntil((async () => {
    const keys = await caches.keys();
    // Chỉ xóa bộ nhớ đệm của chính ứng dụng này, không đụng tới ứng dụng khác cùng tên miền.
    await Promise.all(keys
      .filter((key) => key.startsWith(CACHE_PREFIX) && key !== CACHE_NAME)
      .map((key) => caches.delete(key)));
    await self.clients.claim();
  })());
});

self.addEventListener('message', (event) => {
  const data = event.data || {};
  if (data.type === 'SKIP_WAITING') {
    self.skipWaiting();
  } else if (data.type === 'GET_VERSION' && event.ports && event.ports[0]) {
    event.ports[0].postMessage({ version: self.APP_VERSION, build: self.APP_BUILD });
  }
});

self.addEventListener('fetch', (event) => {
  const request = event.request;
  if (request.method !== 'GET' || new URL(request.url).origin !== self.location.origin) return;
  event.respondWith(handleFetch(request));
});

async function handleFetch(request) {
  // Luôn đọc từ đúng bộ nhớ đệm của phiên bản này để HTML/CSS/JS không bao giờ lẫn phiên bản.
  const options = { cacheName: CACHE_NAME };
  if (request.mode === 'navigate') {
    const page = await caches.match('./index.html', options);
    if (page) return page;
    try { return await fetch(request); } catch (error) { return offlineResponse(); }
  }
  const cached = await caches.match(request, Object.assign({ ignoreSearch: true }, options));
  if (cached) return cached;
  try { return await fetch(request); } catch (error) { return offlineResponse(); }
}

function offlineResponse() {
  return new Response('Ứng dụng đang ngoại tuyến và chưa có dữ liệu này.', {
    status: 503, headers: { 'Content-Type': 'text/plain; charset=utf-8' }
  });
}
