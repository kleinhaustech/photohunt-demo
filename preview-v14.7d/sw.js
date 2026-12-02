"use strict";

/*
  sw.js — Spot the Difference v14.6 offline service worker.
  - Registered with scope './' from the active preview folder.
  - Cache names are prefixed with the folder slug derived from registration.scope
    (e.g. ph-preview-v14.6-shell-v11 and ph-preview-v14.6-assets-v11).
  - activate deletes ONLY its own folder caches matching ^ph-<slug>-(shell|assets)-v\d+$.
  - fetch handles ONLY same-origin GET requests inside registration.scope.
  - Zero analytics, zero background sync, zero push, zero external requests.
*/
(function initServiceWorker() {
  const CACHE_VERSION = 25;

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
    "./voice/LICENSE-NOTES.md",
    "./voice/clips/coach-low-1.opus",
    "./voice/clips/coach-low-2.opus",
    "./voice/clips/coach-low-3.opus",
    "./voice/clips/coach-mid-1.opus",
    "./voice/clips/coach-mid-2.opus",
    "./voice/clips/coach-mid-3.opus",
    "./voice/clips/coach-miss-1.opus",
    "./voice/clips/coach-miss-2.opus",
    "./voice/clips/coach-miss-3.opus",
    "./voice/clips/ui-duel-play-with-a-grown-up.opus",
    "./voice/clips/ui-found-all-1.opus",
    "./voice/clips/ui-found-all-2.opus",
    "./voice/clips/ui-found-all-3.opus",
    "./voice/clips/ui-found-all-4.opus",
    "./voice/clips/ui-pip-you-found-pip.opus",
    "./voice/clips/ui-timed-timer.opus",
    "./voice/clips/ui-untimed-no-timer.opus",
    "./voice/clips/what-eng-airport-01-the-fuel-truck-is-smaller.opus",
    "./voice/clips/what-eng-airport-02-the-tower-window-is-yellow.opus",
    "./voice/clips/what-eng-airport-03-the-cone-is-gone.opus",
    "./voice/clips/what-eng-airport-04-there-is-an-extra-suitcase.opus",
    "./voice/clips/what-eng-airport-05-the-plane-has-a-green-tail.opus",
    "./voice/clips/what-eng-bakery-01-there-is-an-extra-bread.opus",
    "./voice/clips/what-eng-bakery-02-the-croissant-is-gone.opus",
    "./voice/clips/what-eng-bakery-03-the-cake-is-chocolate.opus",
    "./voice/clips/what-eng-bakery-04-the-pie-has-blueberry-filling.opus",
    "./voice/clips/what-eng-bakery-05-the-pretzel-is-smaller.opus",
    "./voice/clips/what-eng-balloonsky-01-the-blue-balloon-is-smaller.opus",
    "./voice/clips/what-eng-balloonsky-02-the-balloon-has-green-stripes.opus",
    "./voice/clips/what-eng-balloonsky-03-there-is-an-extra-bird.opus",
    "./voice/clips/what-eng-balloonsky-04-the-purple-balloon-is-gone.opus",
    "./voice/clips/what-eng-balloonsky-05-the-house-has-a-purple-roof.opus",
    "./voice/clips/what-eng-beach-01-the-sailboat-is-gone.opus",
    "./voice/clips/what-eng-beach-02-the-bucket-is-red.opus",
    "./voice/clips/what-eng-beach-03-there-is-an-extra-beach-ball.opus",
    "./voice/clips/what-eng-beach-04-the-crab-is-smaller.opus",
    "./voice/clips/what-eng-beach-05-the-starfish-is-purple.opus",
    "./voice/clips/what-eng-bedroom-01-the-desk-lamp-is-green.opus",
    "./voice/clips/what-eng-bedroom-02-the-toy-robot-is-smaller.opus",
    "./voice/clips/what-eng-bedroom-03-the-pillow-has-green-stripes.opus",
    "./voice/clips/what-eng-bedroom-04-the-slippers-are-gone.opus",
    "./voice/clips/what-eng-bedroom-05-there-is-an-extra-backpack.opus",
    "./voice/clips/what-eng-birthday-01-the-present-is-green.opus",
    "./voice/clips/what-eng-birthday-02-the-cupcake-is-smaller.opus",
    "./voice/clips/what-eng-birthday-03-there-is-an-extra-jelly.opus",
    "./voice/clips/what-eng-birthday-04-one-balloon-is-purple.opus",
    "./voice/clips/what-eng-birthday-05-the-party-hat-is-gone.opus",
    "./voice/clips/what-eng-campsite-01-the-campfire-is-smaller.opus",
    "./voice/clips/what-eng-campsite-02-there-is-an-extra-owl.opus",
    "./voice/clips/what-eng-campsite-03-the-tent-is-gone.opus",
    "./voice/clips/what-eng-campsite-04-the-sleeping-bag-is-green.opus",
    "./voice/clips/what-eng-campsite-05-the-kettle-is-brown.opus",
    "./voice/clips/what-eng-carwash-01-the-bucket-is-gone.opus",
    "./voice/clips/what-eng-carwash-02-the-brush-is-red.opus",
    "./voice/clips/what-eng-carwash-03-one-car-is-green.opus",
    "./voice/clips/what-eng-carwash-04-there-are-more-bubbles.opus",
    "./voice/clips/what-eng-carwash-05-the-hose-is-smaller.opus",
    "./voice/clips/what-eng-classroom-01-the-clock-is-gone.opus",
    "./voice/clips/what-eng-classroom-02-the-lamp-is-yellow.opus",
    "./voice/clips/what-eng-classroom-03-the-books-are-red.opus",
    "./voice/clips/what-eng-classroom-04-the-apple-is-smaller.opus",
    "./voice/clips/what-eng-classroom-05-there-is-an-extra-paint-palette.opus",
    "./voice/clips/what-eng-diggersite-01-the-barrier-has-green-stripes.opus",
    "./voice/clips/what-eng-diggersite-02-the-dump-truck-is-red.opus",
    "./voice/clips/what-eng-diggersite-03-the-digger-is-smaller.opus",
    "./voice/clips/what-eng-diggersite-04-the-wheelbarrow-is-gone.opus",
    "./voice/clips/what-eng-diggersite-05-there-is-an-extra-cone.opus",
    "./voice/clips/what-eng-farm-01-the-chick-is-smaller.opus",
    "./voice/clips/what-eng-farm-02-the-horse-is-gone.opus",
    "./voice/clips/what-eng-farm-03-there-is-an-extra-sheep.opus",
    "./voice/clips/what-eng-farm-04-the-hen-is-white.opus",
    "./voice/clips/what-eng-farm-05-the-apple-crate-is-green.opus",
    "./voice/clips/what-eng-firestation-01-the-helmet-is-red.opus",
    "./voice/clips/what-eng-firestation-02-the-hose-is-yellow.opus",
    "./voice/clips/what-eng-firestation-03-the-fire-extinguisher-is-smaller.opus",
    "./voice/clips/what-eng-firestation-04-the-fire-hydrant-is-gone.opus",
    "./voice/clips/what-eng-firestation-05-there-is-an-extra-spotty-dog.opus",
    "./voice/clips/what-eng-garden-01-the-butterfly-is-smaller.opus",
    "./voice/clips/what-eng-garden-02-the-sunflower-has-white-petals.opus",
    "./voice/clips/what-eng-garden-03-the-watering-can-is-green.opus",
    "./voice/clips/what-eng-garden-04-the-snail-is-gone.opus",
    "./voice/clips/what-eng-garden-05-there-is-an-extra-birdhouse.opus",
    "./voice/clips/what-eng-kitchen-01-the-teapot-is-green.opus",
    "./voice/clips/what-eng-kitchen-02-the-mixing-bowl-is-smaller.opus",
    "./voice/clips/what-eng-kitchen-03-there-is-an-extra-cooking-pot.opus",
    "./voice/clips/what-eng-kitchen-04-the-bananas-is-gone.opus",
    "./voice/clips/what-eng-kitchen-05-the-jug-has-a-yellow-label.opus",
    "./voice/clips/what-eng-kitehill-01-the-yellow-kite-is-smaller.opus",
    "./voice/clips/what-eng-kitehill-02-the-big-kite-is-red.opus",
    "./voice/clips/what-eng-kitehill-03-the-sun-is-gone.opus",
    "./voice/clips/what-eng-kitehill-04-the-windsock-has-green-stripes.opus",
    "./voice/clips/what-eng-kitehill-05-there-are-more-tulips.opus",
    "./voice/clips/what-eng-library-01-the-middle-book-is-red.opus",
    "./voice/clips/what-eng-library-02-the-owl-toy-is-smaller.opus",
    "./voice/clips/what-eng-library-03-the-potted-plant-is-gone.opus",
    "./voice/clips/what-eng-library-04-the-armchair-is-green.opus",
    "./voice/clips/what-eng-library-05-there-is-an-extra-step-ladder.opus",
    "./voice/clips/what-eng-lighthouse-01-the-cloud-is-gone.opus",
    "./voice/clips/what-eng-lighthouse-02-there-is-an-extra-seagull.opus",
    "./voice/clips/what-eng-lighthouse-03-the-sail-is-red.opus",
    "./voice/clips/what-eng-lighthouse-04-the-flag-is-smaller.opus",
    "./voice/clips/what-eng-lighthouse-05-the-lighthouse-door-is-green.opus",
    "./voice/clips/what-eng-market-01-the-watermelon-is-smaller.opus",
    "./voice/clips/what-eng-market-02-the-tomatoes-are-yellow.opus",
    "./voice/clips/what-eng-market-03-the-sunflowers-are-gone.opus",
    "./voice/clips/what-eng-market-04-the-pumpkins-are-white.opus",
    "./voice/clips/what-eng-market-05-there-is-an-extra-wheelbarrow.opus",
    "./voice/clips/what-eng-moonbase-01-the-satellite-is-gone.opus",
    "./voice/clips/what-eng-moonbase-02-there-is-an-extra-star.opus",
    "./voice/clips/what-eng-moonbase-03-the-rover-is-green.opus",
    "./voice/clips/what-eng-moonbase-05-the-dome-window-is-yellow.opus",
    "./voice/clips/what-eng-park-01-the-balloon-has-red-stripes.opus",
    "./voice/clips/what-eng-park-02-the-kite-is-smaller.opus",
    "./voice/clips/what-eng-park-03-the-tree-is-gone.opus",
    "./voice/clips/what-eng-park-04-the-puppy-is-white.opus",
    "./voice/clips/what-eng-park-05-there-is-an-extra-squirrel.opus",
    "./voice/clips/what-eng-petshop-01-the-birdcage-is-green.opus",
    "./voice/clips/what-eng-petshop-02-the-hamster-cage-is-smaller.opus",
    "./voice/clips/what-eng-petshop-03-the-parrot-is-green.opus",
    "./voice/clips/what-eng-petshop-04-the-puppy-is-gone.opus",
    "./voice/clips/what-eng-petshop-05-there-is-an-extra-bunny.opus",
    "./voice/clips/what-eng-playground-01-the-swing-is-gone.opus",
    "./voice/clips/what-eng-playground-02-the-seesaw-is-red.opus",
    "./voice/clips/what-eng-playground-03-the-roundabout-is-green.opus",
    "./voice/clips/what-eng-playground-04-there-is-an-extra-scooter.opus",
    "./voice/clips/what-eng-playground-05-the-beach-ball-is-smaller.opus",
    "./voice/clips/what-eng-rainystreet-01-the-umbrella-is-yellow.opus",
    "./voice/clips/what-eng-rainystreet-02-the-duck-is-smaller.opus",
    "./voice/clips/what-eng-rainystreet-03-the-red-car-is-gone.opus",
    "./voice/clips/what-eng-rainystreet-04-the-post-box-is-red.opus",
    "./voice/clips/what-eng-rainystreet-05-there-is-an-extra-frog.opus",
    "./voice/clips/what-eng-rockpools-01-the-crab-is-purple.opus",
    "./voice/clips/what-eng-rockpools-02-the-shell-is-smaller.opus",
    "./voice/clips/what-eng-rockpools-03-there-is-an-extra-starfish.opus",
    "./voice/clips/what-eng-rockpools-04-the-bucket-is-yellow.opus",
    "./voice/clips/what-eng-rockpools-05-the-seaweed-is-gone.opus",
    "./voice/clips/what-eng-snowtown-01-the-sled-is-green.opus",
    "./voice/clips/what-eng-snowtown-02-the-snowman-is-smaller.opus",
    "./voice/clips/what-eng-snowtown-03-there-is-an-extra-street-lamp.opus",
    "./voice/clips/what-eng-snowtown-04-the-polar-bear-is-gone.opus",
    "./voice/clips/what-eng-snowtown-05-there-is-only-one-mitten.opus",
    "./voice/clips/what-eng-space-01-the-planet-is-red.opus",
    "./voice/clips/what-eng-space-02-the-flying-saucer-is-gone.opus",
    "./voice/clips/what-eng-space-03-the-star-is-smaller.opus",
    "./voice/clips/what-eng-space-04-the-satellite-is-yellow.opus",
    "./voice/clips/what-eng-space-05-there-is-an-extra-robot.opus",
    "./voice/clips/what-eng-toys-01-the-dinosaur-is-yellow.opus",
    "./voice/clips/what-eng-toys-02-the-rubber-duck-is-gone.opus",
    "./voice/clips/what-eng-toys-03-there-is-an-extra-teddy-bear.opus",
    "./voice/clips/what-eng-toys-04-the-ring-tower-is-red.opus",
    "./voice/clips/what-eng-toys-05-the-toy-car-is-smaller.opus",
    "./voice/clips/what-eng-trainstation-01-the-carriage-is-green.opus",
    "./voice/clips/what-eng-trainstation-02-the-suitcase-is-gone.opus",
    "./voice/clips/what-eng-trainstation-03-the-bench-is-red.opus",
    "./voice/clips/what-eng-trainstation-04-the-luggage-trolley-is-smaller.opus",
    "./voice/clips/what-eng-trainstation-05-there-is-an-extra-pigeon.opus",
    "./voice/clips/what-eng-underwater-01-the-sea-turtle-is-smaller.opus",
    "./voice/clips/what-eng-underwater-02-the-octopus-is-purple.opus",
    "./voice/clips/what-eng-underwater-03-the-seahorse-is-yellow.opus",
    "./voice/clips/what-eng-underwater-04-there-is-an-extra-crab.opus",
    "./voice/clips/what-eng-underwater-05-the-treasure-chest-is-gone.opus",
    "./voice/clips/what-eng-zoo-01-the-elephant-is-smaller.opus",
    "./voice/clips/what-eng-zoo-02-the-zebra-has-brown-stripes.opus",
    "./voice/clips/what-eng-zoo-03-the-lion-is-white.opus",
    "./voice/clips/what-eng-zoo-04-the-monkey-is-gone.opus",
    "./voice/clips/what-eng-zoo-05-there-is-an-extra-hippo.opus",
    "./img/eng-classroom-a.jpg",
    "./img/eng-classroom-b.jpg",
    "./img/eng-classroom-b-easy.jpg",
    "./img/eng-bakery-a.jpg",
    "./img/eng-bakery-b.jpg",
    "./img/eng-bakery-b-easy.jpg",
    "./img/eng-campsite-a.jpg",
    "./img/eng-campsite-b.jpg",
    "./img/eng-campsite-b-easy.jpg",
    "./img/eng-farm-a.jpg",
    "./img/eng-farm-b.jpg",
    "./img/eng-farm-b-easy.jpg",
    "./img/eng-garden-a.jpg",
    "./img/eng-garden-b.jpg",
    "./img/eng-garden-b-easy.jpg",
    "./img/eng-trainstation-a.jpg",
    "./img/eng-trainstation-b.jpg",
    "./img/eng-trainstation-b-easy.jpg",
    "./img/eng-snowtown-a.jpg",
    "./img/eng-snowtown-b.jpg",
    "./img/eng-snowtown-b-easy.jpg",
    "./img/eng-zoo-a.jpg",
    "./img/eng-zoo-b.jpg",
    "./img/eng-zoo-b-easy.jpg",
    "./img/eng-kitchen-a.jpg",
    "./img/eng-kitchen-b.jpg",
    "./img/eng-kitchen-b-easy.jpg",
    "./img/eng-playground-a.jpg",
    "./img/eng-playground-b.jpg",
    "./img/eng-playground-b-easy.jpg",
    "./img/eng-underwater-a.jpg",
    "./img/eng-underwater-b.jpg",
    "./img/eng-underwater-b-easy.jpg",
    "./img/eng-space-a.jpg",
    "./img/eng-space-b.jpg",
    "./img/eng-space-b-easy.jpg",
    "./img/eng-library-a.jpg",
    "./img/eng-library-b.jpg",
    "./img/eng-library-b-easy.jpg",
    "./img/eng-birthday-a.jpg",
    "./img/eng-birthday-b.jpg",
    "./img/eng-birthday-b-easy.jpg",
    "./img/eng-rainystreet-a.jpg",
    "./img/eng-rainystreet-b.jpg",
    "./img/eng-rainystreet-b-easy.jpg",
    "./img/eng-toys-a.jpg",
    "./img/eng-toys-b.jpg",
    "./img/eng-toys-b-easy.jpg",
    "./img/eng-market-a.jpg",
    "./img/eng-market-b.jpg",
    "./img/eng-market-b-easy.jpg",
    "./img/eng-park-a.jpg",
    "./img/eng-park-b.jpg",
    "./img/eng-park-b-easy.jpg",
    "./img/eng-beach-a.jpg",
    "./img/eng-beach-b.jpg",
    "./img/eng-beach-b-easy.jpg",
    "./img/eng-firestation-a.jpg",
    "./img/eng-firestation-b.jpg",
    "./img/eng-firestation-b-easy.jpg",
    "./img/eng-bedroom-a.jpg",
    "./img/eng-bedroom-b.jpg",
    "./img/eng-bedroom-b-easy.jpg",
    "./img/eng-petshop-a.jpg",
    "./img/eng-petshop-b.jpg",
    "./img/eng-petshop-b-easy.jpg",
    "./img/eng-lighthouse-a.jpg",
    "./img/eng-lighthouse-b.jpg",
    "./img/eng-lighthouse-b-easy.jpg",
    "./img/eng-rockpools-a.jpg",
    "./img/eng-rockpools-b.jpg",
    "./img/eng-rockpools-b-easy.jpg",
    "./img/eng-balloonsky-a.jpg",
    "./img/eng-balloonsky-b.jpg",
    "./img/eng-balloonsky-b-easy.jpg",
    "./img/eng-kitehill-a.jpg",
    "./img/eng-kitehill-b.jpg",
    "./img/eng-kitehill-b-easy.jpg",
    "./img/eng-airport-a.jpg",
    "./img/eng-airport-b.jpg",
    "./img/eng-airport-b-easy.jpg",
    "./img/eng-carwash-a.jpg",
    "./img/eng-carwash-b.jpg",
    "./img/eng-carwash-b-easy.jpg",
    "./img/eng-diggersite-a.jpg",
    "./img/eng-diggersite-b.jpg",
    "./img/eng-diggersite-b-easy.jpg",
    "./img/eng-moonbase-a.jpg",
    "./img/eng-moonbase-b.jpg",
    "./img/eng-moonbase-b-easy.jpg"
  ];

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
        for (const rel of SHELL_FILES) {
          const targetUrl = new URL(rel, info.scopeUrl).href;
          const res = await fetchPrecacheAsset(targetUrl);
          const bucket = rel.startsWith("./img/") ? assets : shell;
          await bucket.put(targetUrl, res.clone());
          if (rel === "./index.html") {
            await shell.put(info.scopeUrl.href, res.clone());
          }
        }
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

    event.respondWith(
      (async () => {
        const cached = await findInOwnCaches(info, cleanUrl, isNavigate);
        if (cached) {
          return cached;
        }
        try {
          const networkRes = await fetch(request);
          if (networkRes && networkRes.ok && networkRes.type === "basic") {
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
          const fallback = await findInOwnCaches(info, cleanUrl, true);
          if (fallback) return fallback;
          throw err;
        }
      })()
    );
  });
})();
