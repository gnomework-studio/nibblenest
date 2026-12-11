/// <reference types="vite/client" />

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed'; platform: string }>;
}

export interface PwaListeners {
  onInstallAvailabilityChange?: (available: boolean) => void;
  onOfflineReady?: () => void;
  onUpdateReady?: () => void;
  onStoragePersisted?: (persisted: boolean) => void;
  onCacheHashChange?: (cacheHash: string | null) => void;
}

const CACHE_PREFIX = 'nibblenest-';

/**
 * PWA install, Service Worker registration, and persistent storage manager
 * adapted directly from gnomework-studio/zwergenwald.
 */
export class PwaManager {
  private deferredPrompt: BeforeInstallPromptEvent | null = null;
  private listeners: PwaListeners;
  private installed = false;
  private storagePersisted: boolean | null = null;
  private cacheHash: string | null = null;

  constructor(listeners: PwaListeners = {}) {
    this.listeners = listeners;
    if (typeof window === 'undefined') return;

    this.installed =
      window.matchMedia?.('(display-mode: standalone)').matches ||
      (window.navigator as Navigator & { standalone?: boolean }).standalone === true;

    window.addEventListener('beforeinstallprompt', (e) => {
      e.preventDefault();
      this.deferredPrompt = e as BeforeInstallPromptEvent;
      this.listeners.onInstallAvailabilityChange?.(true);
    });

    window.addEventListener('appinstalled', () => {
      this.installed = true;
      this.deferredPrompt = null;
      this.listeners.onInstallAvailabilityChange?.(false);
    });

    if ('serviceWorker' in navigator) {
      navigator.serviceWorker.addEventListener('controllerchange', () => {
        void this.refreshCacheHash();
      });
    }
  }

  canInstall(): boolean {
    return !this.installed && this.deferredPrompt !== null;
  }

  isStandalone(): boolean {
    return this.installed;
  }

  isStoragePersisted(): boolean | null {
    return this.storagePersisted;
  }

  getCacheHash(): string | null {
    return this.cacheHash;
  }

  async refreshCacheHash(): Promise<string | null> {
    if (typeof window === 'undefined') return null;

    // 1. Ask the active Service Worker controller directly if available
    const controller = 'serviceWorker' in navigator ? navigator.serviceWorker.controller : null;
    if (controller && typeof MessageChannel !== 'undefined') {
      const fromSw = await new Promise<string | null>((resolve) => {
        const channel = new MessageChannel();
        const timer = setTimeout(() => resolve(null), 500);
        channel.port1.onmessage = (event) => {
          clearTimeout(timer);
          const data = event.data as { cacheHash?: unknown; cacheName?: unknown } | null;
          if (data && typeof data.cacheHash === 'string' && data.cacheHash.length > 0) {
            resolve(data.cacheHash);
          } else if (
            data &&
            typeof data.cacheName === 'string' &&
            data.cacheName.startsWith(CACHE_PREFIX)
          ) {
            resolve(data.cacheName.slice(CACHE_PREFIX.length));
          } else {
            resolve(null);
          }
        };
        try {
          controller.postMessage({ type: 'GET_CACHE_INFO' }, [channel.port2]);
        } catch {
          clearTimeout(timer);
          resolve(null);
        }
      });
      if (fromSw) {
        this.setCacheHash(fromSw);
        return fromSw;
      }
    }

    // 2. Fallback to inspecting Cache Storage keys for the nibblenest-<hash> entry
    if ('caches' in window) {
      try {
        const keys = await caches.keys();
        const match = keys.filter((k) => k.startsWith(CACHE_PREFIX)).pop();
        if (match) {
          const hash = match.slice(CACHE_PREFIX.length);
          this.setCacheHash(hash);
          return hash;
        }
      } catch {
        // Ignore Cache Storage access errors
      }
    }

    return this.cacheHash;
  }

  private setCacheHash(hash: string | null): void {
    if (hash !== this.cacheHash) {
      this.cacheHash = hash;
      this.listeners.onCacheHashChange?.(hash);
    }
  }

  async requestPersistentStorage(): Promise<boolean> {
    if (typeof navigator === 'undefined' || !navigator.storage?.persist) {
      return false;
    }
    try {
      const already = navigator.storage.persisted ? await navigator.storage.persisted() : false;
      if (already) {
        this.storagePersisted = true;
        this.listeners.onStoragePersisted?.(true);
        return true;
      }
      const granted = await navigator.storage.persist();
      this.storagePersisted = granted;
      this.listeners.onStoragePersisted?.(granted);
      return granted;
    } catch {
      this.storagePersisted = false;
      return false;
    }
  }

  async promptInstall(): Promise<'accepted' | 'dismissed' | 'unavailable'> {
    if (!this.deferredPrompt) return 'unavailable';
    const promptEvent = this.deferredPrompt;
    this.deferredPrompt = null;
    this.listeners.onInstallAvailabilityChange?.(false);
    await promptEvent.prompt();
    const { outcome } = await promptEvent.userChoice;
    return outcome;
  }

  registerServiceWorker(): void {
    if (typeof window === 'undefined' || !('serviceWorker' in navigator)) return;
    if (!import.meta.env.PROD) return;

    window.addEventListener('load', () => {
      const hadController = Boolean(navigator.serviceWorker.controller);
      navigator.serviceWorker
        .register('./sw.js', { scope: './' })
        .then((reg) => {
          void this.refreshCacheHash();
          reg.addEventListener('updatefound', () => {
            const next = reg.installing;
            if (!next) return;
            next.addEventListener('statechange', () => {
              if (next.state === 'installed' || next.state === 'activated') {
                void this.refreshCacheHash();
              }
              if (next.state === 'installed') {
                if (hadController) {
                  this.listeners.onUpdateReady?.();
                } else {
                  this.listeners.onOfflineReady?.();
                }
              }
            });
          });
        })
        .catch(() => {
          // Service worker registration unavailable (e.g. non-HTTPS context)
        });
    });
  }
}
