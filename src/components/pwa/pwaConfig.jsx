// PWA Configuration for Jestfly Platform
// Note: manifest.json and service-worker.js should be placed in the public folder

export const manifestConfig = {
  name: "Jestfly - Artist Fan Platform",
  short_name: "Jestfly",
  description: "Connect artists and fans through JestCoins, NFTs, and exclusive experiences",
  start_url: "/",
  display: "standalone",
  background_color: "#050509",
  theme_color: "#4F46E5",
  orientation: "portrait-primary",
  icons: [
    {
      src: "/icons/icon-72x72.png",
      sizes: "72x72",
      type: "image/png",
      purpose: "maskable any"
    },
    {
      src: "/icons/icon-96x96.png",
      sizes: "96x96",
      type: "image/png",
      purpose: "maskable any"
    },
    {
      src: "/icons/icon-128x128.png",
      sizes: "128x128",
      type: "image/png",
      purpose: "maskable any"
    },
    {
      src: "/icons/icon-144x144.png",
      sizes: "144x144",
      type: "image/png",
      purpose: "maskable any"
    },
    {
      src: "/icons/icon-152x152.png",
      sizes: "152x152",
      type: "image/png",
      purpose: "maskable any"
    },
    {
      src: "/icons/icon-192x192.png",
      sizes: "192x192",
      type: "image/png",
      purpose: "maskable any"
    },
    {
      src: "/icons/icon-384x384.png",
      sizes: "384x384",
      type: "image/png",
      purpose: "maskable any"
    },
    {
      src: "/icons/icon-512x512.png",
      sizes: "512x512",
      type: "image/png",
      purpose: "maskable any"
    }
  ],
  categories: ["entertainment", "music", "social"],
  screenshots: [
    {
      src: "/screenshots/dashboard.png",
      sizes: "1280x720",
      type: "image/png",
      label: "Fan Dashboard"
    },
    {
      src: "/screenshots/store.png",
      sizes: "1280x720",
      type: "image/png",
      label: "Store"
    }
  ],
  shortcuts: [
    {
      name: "Dashboard",
      short_name: "Dashboard",
      description: "Go to your dashboard",
      url: "/FanDashboard",
      icons: [{ src: "/icons/dashboard-96x96.png", sizes: "96x96" }]
    },
    {
      name: "Store",
      short_name: "Store",
      description: "Browse the store",
      url: "/FanStore",
      icons: [{ src: "/icons/store-96x96.png", sizes: "96x96" }]
    },
    {
      name: "Airdrops",
      short_name: "Airdrops",
      description: "Claim rewards",
      url: "/FanAirdrop",
      icons: [{ src: "/icons/airdrop-96x96.png", sizes: "96x96" }]
    }
  ]
};

// Service Worker registration helper
export const registerServiceWorker = async () => {
  if ('serviceWorker' in navigator) {
    try {
      const registration = await navigator.serviceWorker.register('/service-worker.js', {
        scope: '/'
      });
      
      console.log('Service Worker registered with scope:', registration.scope);
      
      // Check for updates
      registration.addEventListener('updatefound', () => {
        const newWorker = registration.installing;
        newWorker?.addEventListener('statechange', () => {
          if (newWorker.state === 'installed' && navigator.serviceWorker.controller) {
            // New content available, prompt user to refresh
            console.log('New content available, please refresh.');
          }
        });
      });
      
      return registration;
    } catch (error) {
      console.error('Service Worker registration failed:', error);
      return null;
    }
  }
  return null;
};

// Check if app is installed as PWA
export const isPWAInstalled = () => {
  return window.matchMedia('(display-mode: standalone)').matches ||
         window.navigator.standalone === true ||
         document.referrer.includes('android-app://');
};

// Get install prompt (for use with beforeinstallprompt event)
let deferredPrompt = null;

export const captureInstallPrompt = (event) => {
  event.preventDefault();
  deferredPrompt = event;
  return true;
};

export const triggerInstallPrompt = async () => {
  if (!deferredPrompt) return { outcome: 'unavailable' };
  
  deferredPrompt.prompt();
  const { outcome } = await deferredPrompt.userChoice;
  deferredPrompt = null;
  return { outcome };
};

export const hasInstallPrompt = () => deferredPrompt !== null;

// Service Worker template (for reference - should be in public/service-worker.js)
export const serviceWorkerTemplate = `
const CACHE_NAME = 'jestfly-v1';
const STATIC_ASSETS = [
  '/',
  '/index.html',
  '/manifest.json',
  '/icons/icon-192x192.png',
  '/icons/icon-512x512.png'
];

// Install event
self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then((cache) => cache.addAll(STATIC_ASSETS))
      .then(() => self.skipWaiting())
  );
});

// Activate event
self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(
        keys.filter((key) => key !== CACHE_NAME)
          .map((key) => caches.delete(key))
      ))
      .then(() => self.clients.claim())
  );
});

// Fetch event - Network first, falling back to cache
self.addEventListener('fetch', (event) => {
  if (event.request.method !== 'GET') return;
  
  event.respondWith(
    fetch(event.request)
      .then((response) => {
        const responseClone = response.clone();
        caches.open(CACHE_NAME)
          .then((cache) => cache.put(event.request, responseClone));
        return response;
      })
      .catch(() => caches.match(event.request))
  );
});

// Push notification event
self.addEventListener('push', (event) => {
  const data = event.data?.json() || {};
  const options = {
    body: data.body || 'New notification from Jestfly',
    icon: '/icons/icon-192x192.png',
    badge: '/icons/badge-72x72.png',
    vibrate: [100, 50, 100],
    data: { url: data.url || '/' }
  };
  
  event.waitUntil(
    self.registration.showNotification(data.title || 'Jestfly', options)
  );
});

// Notification click event
self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  event.waitUntil(
    clients.openWindow(event.notification.data.url)
  );
});
`;