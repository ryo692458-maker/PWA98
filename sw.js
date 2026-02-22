// 新しいキャッシュ名（スコアエディション専用）
const CACHE_NAME = 'kaix-phantom-v9.0-score-cache';

// キャッシュするファイルのリスト
const urlsToCache = [
  './',
  './index.html',
  './manifest.json'
];

// 1. インストール時の処理 (初期キャッシュの保存)
self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then((cache) => {
        console.log('[SW] Opened new score cache');
        return cache.addAll(urlsToCache);
      })
  );
  // 新しいService Workerを即座にアクティブにする（待機状態をスキップ）
  self.skipWaiting();
});

// 2. アクティベート時の処理 (古いバージョンのキャッシュを強制削除)
self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((cacheNames) => {
      return Promise.all(
        cacheNames.map((cacheName) => {
          // 現在のCACHE_NAMEと異なる古いキャッシュ（Ver8や旧Ver9）はすべて削除
          if (cacheName !== CACHE_NAME) {
            console.log('[SW] Deleting old cache:', cacheName);
            return caches.delete(cacheName);
          }
        })
      );
    })
  );
  // 開いているすべてのページを直ちに新しいService Workerの制御下に置く
  self.clients.claim();
});

// 3. 通信(フェッチ)時の処理 (ネットワークファースト・オフラインフォールバック)
self.addEventListener('fetch', (event) => {
  event.respondWith(
    fetch(event.request)
      .then((response) => {
        // ネットワーク通信が成功した場合は、キャッシュを最新のものに上書き更新する
        if (response && response.status === 200 && response.type === 'basic') {
          const responseToCache = response.clone();
          caches.open(CACHE_NAME).then((cache) => {
            cache.put(event.request, responseToCache);
          });
        }
        return response;
      })
      .catch(() => {
        // ネットワーク通信に失敗(オフラインや電波が悪い時)した場合は、保存されているキャッシュを返す
        return caches.match(event.request);
      })
  );
});
