/// <reference lib="webworker" />
import type { BrowserNotification } from './notifications.ts';

const worker = globalThis as unknown as ServiceWorkerGlobalScope;
worker.addEventListener('install', event => { event.waitUntil(worker.skipWaiting()); });
worker.addEventListener('activate', event => { event.waitUntil(worker.clients.claim()); });
// No fetch handler: Yard's authenticated pages, conversations and files are
// always fetched normally and are never put in an offline cache.
worker.addEventListener('push', event => {
  event.waitUntil((async () => {
    let payload: Partial<BrowserNotification> = {};
    try { payload = event.data?.json() ?? {}; } catch { /* Display a useful notification for an empty push as well. */ }
    let route = '/';
    try {
      const target = new URL(payload.url ?? '/', worker.location.origin);
      if (target.origin === worker.location.origin && target.pathname === '/') route = target.pathname + target.search;
    } catch { /* A notification can only navigate within Yard. */ }
    const tag = typeof payload.id === 'string' ? payload.id : 'yard-notification';
    // A replay after browser reconnect must not produce another banner.
    if ((await worker.registration.getNotifications({ tag })).length) return;
    await worker.registration.showNotification(payload.title || 'Yard · 任务通知', {
      body: payload.body || '打开 Yard 查看任务状态。', tag,
      icon: '/brand/icon-192.png', badge: '/brand/icon-192.png', data: { url: route },
    });
  })());
});
worker.addEventListener('notificationclick', event => {
  event.notification.close();
  event.waitUntil((async () => {
    const target = new URL(String(event.notification.data?.url ?? '/'), worker.location.origin);
    if (target.origin !== worker.location.origin) return;
    const windows = await worker.clients.matchAll({ type: 'window', includeUncontrolled: true });
    const existing = windows.find(client => new URL(client.url).origin === target.origin);
    if (existing) { await existing.navigate(target.href); await existing.focus(); }
    else await worker.clients.openWindow(target.href);
  })());
});
