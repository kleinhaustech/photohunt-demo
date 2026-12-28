"use strict";

/*
  sw.js — Spot the Difference v14.8a tiered offline service worker.
  - Registered with scope './' from the active preview folder.
  - Cache names are prefixed with the folder slug derived from registration.scope.
  - activate deletes ONLY its own folder caches matching ^ph-<slug>-(shell|assets)-v\d+$.
  - fetch handles ONLY same-origin GET requests inside registration.scope.
  - Zero analytics, zero background sync, zero push, zero external requests.
*/
(function initServiceWorker() {
  const CACHE_VERSION = 37;
  const PRECACHE_FIRST_SCENES = 7;

  function escapeRegExp(value) {
    return String(value).replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  }

  function getScopeInfo() {
    const scopeUrl = new URL(self.registration.scope);
    const scopePath = scopeUrl.pathname.endsWith("/")
      ? scopeUrl.pathname
      : `${scopeUrl.pathname}/`;
    const folderSlug = scopePath
      .replace(/^\/+|\/+$/g, "")
      .replace(/[^a-zA-Z0-9._-]+/g, "-") || "root";
    const cachePrefix = `ph-${folderSlug}-`;
    const shellCache = `${cachePrefix}shell-v${CACHE_VERSION}`;
    const assetCache = `${cachePrefix}assets-v${CACHE_VERSION}`;
    const ownCachePattern = new RegExp(`^ph-${escapeRegExp(folderSlug)}-(shell|assets)-v\\d+$`);
    return {
      scopeUrl,
      scopePath,
      folderSlug,
      cachePrefix,
      shellCache,
      assetCache,
      ownCachePattern,
      activeCaches: new Set([shellCache, assetCache])
    };
  }

  const SHELL_FILES = [
    "./",
    "./index.html",
    "./style.css",
    "./kid-v14.css",
    "./kid-v14.1.css",
    "./kid-v14.3.css",
    "./kid-v14.4.css",
    "./kid-v14.6.css",
    "./app.js",
    "./ui-v11.js",
    "./launch-prep.js",
    "./launch-prep.css",
    "./privacy.html",
    "./terms.html",
    "./legal.css",
    "./kid-v14.js",
    "./pwa-register.js",
    "./kid-v14.1.js",
    "./kid-v14.3.js",
    "./kid-v14.4.js",
    "./kid-v14.6.js",
    "./puzzles.json",
    "./manifest.webmanifest",
    "./icons/icon.svg",
    "./icons/icon-180.png",
    "./icons/icon-192.png",
    "./icons/icon-512.png",
    "./fonts/Fredoka-SemiBold.woff2",
    "./fonts/Fredoka-Bold.woff2",
    "./fonts/Nunito-Bold.woff2",
    "./fonts/Nunito-ExtraBold.woff2",
    "./voice/manifest.json",
    "./voice/LICENSE-NOTES.md"
  ];

  function normalizeRelPath(file) {
    const clean = typeof file === "string" ? file.trim() : "";
    if (!clean || clean.startsWith("blob:")) return "";
    if (clean.startsWith("./")) return clean;
    return `./${clean.replace(/^\/+/, "")}`;
  }

  function normalizeVoiceClipRel(file) {
    const clean = typeof file === "string" ? file.trim() : "";
    if (!clean || clean.startsWith("blob:")) return "";
    if (clean.startsWith("./voice/")) return clean;
    if (clean.startsWith("voice/")) return `./${clean}`;
    return `./voice/${clean.replace(/^\.?\//, "")}`;
  }

  function resolveScopedUrl(info, rel) {
    if (!rel) return "";
    try {
      const resolved = new URL(rel, info.scopeUrl);
      if (resolved.origin !== info.scopeUrl.origin) return "";
      if (!resolved.pathname.startsWith(info.scopePath)) return "";
      return `${resolved.origin}${resolved.pathname}`;
    } catch (_err) {
      return "";
    }
  }

  function buildDynamicPrecacheUrls(info, catalogData, voiceManifest) {
    const urls = [];
    const seen = new Set();
    const addRel = rel => {
      const targetUrl = resolveScopedUrl(info, rel);
      if (targetUrl && !seen.has(targetUrl)) {
        seen.add(targetUrl);
        urls.push(targetUrl);
      }
    };

    const firstSceneIds = new Set();
    if (catalogData && Array.isArray(catalogData.puzzles)) {
      const nonMirrored = catalogData.puzzles
        .filter(p =>
          p &&
          typeof p === "object" &&
          p.mirrored !== true &&
          typeof p.id === "string" &&
          p.id &&
          Number.isInteger(p.level) &&
          p.level >= 1
        )
        .sort((a, b) => a.level - b.level)
        .slice(0, PRECACHE_FIRST_SCENES);

      for (const puzzle of nonMirrored) {
        firstSceneIds.add(puzzle.id);
        addRel(normalizeRelPath(puzzle.imageA));
        addRel(normalizeRelPath(puzzle.imageB));
        if (puzzle.variants && puzzle.variants.easy && typeof puzzle.variants.easy.imageB === "string") {
          addRel(normalizeRelPath(puzzle.variants.easy.imageB));
        }
      }
    }

    if (voiceManifest && Array.isArray(voiceManifest.clips)) {
      for (const clip of voiceManifest.clips) {
        if (!clip || typeof clip !== "object" || typeof clip.file !== "string") continue;
        const isNonWhat = clip.kind !== "what";
        const isFirstSceneWhat = typeof clip.puzzleId === "string" && firstSceneIds.has(clip.puzzleId);
        if (isNonWhat || isFirstSceneWhat) {
          addRel(normalizeVoiceClipRel(clip.file));
        }
      }
    }

    return urls;
  }

  async function fetchPrecacheAsset(targetUrl) {
    const fetchOpts = { credentials: "same-origin", cache: "reload" };
    let lastErr = null;
    for (let attempt = 0; attempt < 2; attempt += 1) {
      try {
        const res = await fetch(targetUrl, fetchOpts);
        if (res && res.ok) {
          return res;
        }
        lastErr = new Error(`Precache HTTP ${res ? res.status : "error"} for ${targetUrl}`);
      } catch (err) {
        lastErr = err;
      }
    }
    throw lastErr || new Error(`Precache failed for ${targetUrl}`);
  }

  self.addEventListener("install", event => {
    const info = getScopeInfo();
    event.waitUntil(
      (async () => {
        const shell = await caches.open(info.shellCache);
        const assets = await caches.open(info.assetCache);
        let catalogData = null;
        let voiceManifest = null;

        for (const rel of SHELL_FILES) {
          const targetUrl = new URL(rel, info.scopeUrl).href;
          const res = await fetchPrecacheAsset(targetUrl);
          if (rel === "./puzzles.json") {
            catalogData = await res.clone().json();
          } else if (rel === "./voice/manifest.json") {
            voiceManifest = await res.clone().json();
          }
          await shell.put(targetUrl, res.clone());
          if (rel === "./index.html") {
            await shell.put(info.scopeUrl.href, res.clone());
          }
        }

        const dynamicUrls = buildDynamicPrecacheUrls(info, catalogData, voiceManifest);
        const concurrency = 6;
        let cursor = 0;
        async function worker() {
          while (cursor < dynamicUrls.length) {
            const idx = cursor++;
            const targetUrl = dynamicUrls[idx];
            const res = await fetchPrecacheAsset(targetUrl);
            await assets.put(targetUrl, res.clone());
          }
        }
        const workers = [];
        for (let i = 0; i < concurrency; i += 1) {
          workers.push(worker());
        }
        await Promise.all(workers);

        await self.skipWaiting();
      })()
    );
  });

  self.addEventListener("activate", event => {
    const info = getScopeInfo();
    event.waitUntil(
      (async () => {
        const keys = await caches.keys();
        for (const key of keys) {
          if (info.ownCachePattern.test(key) && !info.activeCaches.has(key)) {
            await caches.delete(key);
          }
        }
        await self.clients.claim();
      })()
    );
  });

  async function findInOwnCaches(info, requestUrl, isNavigate) {
    const shell = await caches.open(info.shellCache);
    const assets = await caches.open(info.assetCache);

    let hit = await assets.match(requestUrl, { ignoreSearch: true });
    if (hit) return hit;

    hit = await shell.match(requestUrl, { ignoreSearch: true });
    if (hit) return hit;

    if (isNavigate || requestUrl === info.scopeUrl.href) {
      const indexUrl = new URL("./index.html", info.scopeUrl).href;
      hit = (await shell.match(indexUrl, { ignoreSearch: true })) ||
            (await shell.match(info.scopeUrl.href, { ignoreSearch: true }));
      if (hit) return hit;
    }
    return null;
  }

  self.addEventListener("fetch", event => {
    const request = event.request;
    if (!request || request.method !== "GET") return;

    const info = getScopeInfo();
    let url;
    try {
      url = new URL(request.url);
    } catch (_err) {
      return;
    }

    // Strictly same-origin and inside this registration's folder scope.
    if (url.origin !== info.scopeUrl.origin) return;
    if (!url.pathname.startsWith(info.scopePath)) return;

    const isNavigate = request.mode === "navigate";
    const cleanUrl = `${url.origin}${url.pathname}`;
    const relPath = url.pathname.slice(info.scopePath.length);
    const isMediaAsset = relPath.startsWith("img/") || relPath.startsWith("voice/clips/");

    event.respondWith(
      (async () => {
        const cached = await findInOwnCaches(info, cleanUrl, isNavigate);
        if (cached) {
          return cached;
        }
        try {
          if (isMediaAsset) {
            // Fetch without any Range header so audio/media returns full 200 for cache.put.
            const networkRes = await fetch(cleanUrl, { credentials: "same-origin" });
            if (networkRes && networkRes.status === 200 && networkRes.type === "basic") {
              try {
                const cache = await caches.open(info.assetCache);
                await cache.put(cleanUrl, networkRes.clone());
              } catch (_putErr) {
                /* ignore cache put error and still return networkRes */
              }
            }
            return networkRes;
          }
          const networkRes = await fetch(request);
          if (networkRes && networkRes.ok && networkRes.status === 200 && networkRes.type === "basic") {
            try {
              const isAsset = url.pathname.includes("/img/") || url.pathname.includes("/fonts/");
              const cache = await caches.open(isAsset ? info.assetCache : info.shellCache);
              await cache.put(cleanUrl, networkRes.clone());
            } catch (_putErr) {
              /* ignore cache put error and still return networkRes */
            }
          }
          return networkRes;
        } catch (err) {
          const fallback = await findInOwnCaches(info, cleanUrl, !isMediaAsset);
          if (fallback) return fallback;
          throw err;
        }
      })()
    );
  });
})();
