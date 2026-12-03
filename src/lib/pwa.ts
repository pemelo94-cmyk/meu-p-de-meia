const PREVIEW_HOST_SUFFIXES = [".lovable.app", ".gpt-eng.com", ".gptengineer.run"];
const PREVIEW_LABEL_RE = /^(?:id-preview|preview)(?:-[a-z0-9]+)?--.+$/;
const PROJECT_DEV_LABEL_RE = /^project--[a-z0-9-]+-dev$/;

function isBlockedPreviewHost(hostname: string): boolean {
  const host = hostname.toLowerCase();
  if (
    host === "lovableproject.com" ||
    host.endsWith(".lovableproject.com") ||
    host === "lovableproject-dev.com" ||
    host.endsWith(".lovableproject-dev.com") ||
    host === "beta.lovable.dev" ||
    host.endsWith(".beta.lovable.dev")
  ) {
    return true;
  }

  const firstLabel = host.split(".")[0] ?? "";
  const hasPreviewSuffix = PREVIEW_HOST_SUFFIXES.some((s) => host.endsWith(s));
  if (hasPreviewSuffix && (PREVIEW_LABEL_RE.test(firstLabel) || PROJECT_DEV_LABEL_RE.test(firstLabel))) {
    return true;
  }

  return false;
}

function shouldRefuseServiceWorker(): boolean {
  if (typeof window === "undefined") return true;
  if (!import.meta.env.PROD) return true;
  try {
    if (window.self !== window.top) return true;
  } catch {
    return true;
  }
  const params = new URLSearchParams(window.location.search);
  if (params.get("sw") === "off") return true;
  return isBlockedPreviewHost(window.location.hostname);
}

async function unregisterAppServiceWorkers(): Promise<void> {
  if (typeof navigator === "undefined" || !("serviceWorker" in navigator)) return;
  try {
    const registrations = await navigator.serviceWorker.getRegistrations();
    await Promise.all(
      registrations
        .filter((reg) => {
          const scriptUrl = reg.active?.scriptURL ?? reg.waiting?.scriptURL ?? reg.installing?.scriptURL ?? "";
          return scriptUrl.endsWith("/sw.js");
        })
        .map((reg) => reg.unregister()),
    );
  } catch {
    // Ignore cleanup failures in restricted contexts
  }
}

export async function registerPwaServiceWorker(): Promise<void> {
  if (typeof window === "undefined" || !("serviceWorker" in navigator)) return;

  if (shouldRefuseServiceWorker()) {
    await unregisterAppServiceWorkers();
    return;
  }

  try {
    const registration = await navigator.serviceWorker.register("/sw.js", { scope: "/" });
    const cacheName = `workbox-runtime-${registration.scope}`;
    try {
      const cache = await caches.open(cacheName);
      const existing = await cache.match(window.location.pathname);
      if (!existing) {
        await cache.add(window.location.pathname);
      }
    } catch {
      // Ignore runtime pre-cache failure
    }
  } catch {
    // Registration may be blocked in private browsing
  }
}