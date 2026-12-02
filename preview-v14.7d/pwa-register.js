"use strict";

/*
  pwa-register.js — Registers ./sw.js with scope './' and provides the
  Grown-ups "Save for offline" button ([data-offline-save]) that precaches
  all 90 puzzle images + app shell with progress. Zero external requests.
*/
(function initPwaOfflineSupport() {
  const SVG_NS = "http://www.w3.org/2000/svg";
  const CACHE_VERSION = 25;
  const OFFLINE_LEVEL_IDS = Object.freeze([
    "eng-classroom", "eng-bakery", "eng-campsite", "eng-farm", "eng-garden",
    "eng-trainstation", "eng-snowtown", "eng-zoo", "eng-kitchen", "eng-playground",
    "eng-underwater", "eng-space", "eng-library", "eng-birthday", "eng-rainystreet",
    "eng-toys", "eng-market", "eng-park", "eng-beach", "eng-firestation",
    "eng-bedroom", "eng-petshop", "eng-lighthouse", "eng-rockpools", "eng-balloonsky",
    "eng-kitehill", "eng-airport", "eng-carwash", "eng-diggersite", "eng-moonbase"
  ]);

  const SHELL_FILES = Object.freeze([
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
    "./voice/clips/what-eng-zoo-05-there-is-an-extra-hippo.opus"
  ]);

  const pwaState = {
    registration: null,
    saving: false,
    savedCount: 0,
    totalCount: OFFLINE_LEVEL_IDS.length * 3,
    ready: false,
    widgets: []
  };

  function svgEl(tag, attrs = {}) {
    const el = document.createElementNS(SVG_NS, tag);
    for (const [k, v] of Object.entries(attrs)) {
      el.setAttribute(k, String(v));
    }
    return el;
  }

  function createSuitcaseIcon() {
    const svg = svgEl("svg", {
      viewBox: "0 0 24 24",
      class: "svg-icon icon-offline-pack",
      "aria-hidden": "true",
      focusable: "false",
      fill: "none",
      stroke: "#1F2438",
      "stroke-width": "2.5",
      "stroke-linecap": "round",
      "stroke-linejoin": "round"
    });
    svg.append(
      svgEl("rect", { x: "3", y: "7", width: "18", height: "13", rx: "3", fill: "#FFF7DC" }),
      svgEl("path", { d: "M9 7V5a2 2 0 0 1 2-2h2a2 2 0 0 1 2 2v2" }),
      svgEl("path", { d: "M12 10.5v5.5M9.5 13.8L12 16.3l2.5-2.5", stroke: "#1B7A6E" })
    );
    return svg;
  }

  function deriveCacheNames() {
    const baseHref = pwaState.registration
      ? pwaState.registration.scope
      : new URL("./", window.location.href).href;
    const scopeUrl = new URL(baseHref);
    const scopePath = scopeUrl.pathname.endsWith("/")
      ? scopeUrl.pathname
      : `${scopeUrl.pathname}/`;
    const folderSlug = scopePath
      .replace(/^\/+|\/+$/g, "")
      .replace(/[^a-zA-Z0-9._-]+/g, "-") || "root";
    const cachePrefix = `ph-${folderSlug}-`;
    return {
      scopeUrl,
      cachePrefix,
      shellCache: `${cachePrefix}shell-v${CACHE_VERSION}`,
      assetCache: `${cachePrefix}assets-v${CACHE_VERSION}`
    };
  }

  function allOfflineImageRelativeUrls() {
    const list = [];
    for (const id of OFFLINE_LEVEL_IDS) {
      list.push(`./img/${id}-a.jpg`);
      list.push(`./img/${id}-b.jpg`);
      list.push(`./img/${id}-b-easy.jpg`);
    }
    return list;
  }

  function updateWidgetsUI(statusText) {
    const pct = pwaState.totalCount > 0
      ? Math.round((pwaState.savedCount / pwaState.totalCount) * 100)
      : 0;
    for (const w of pwaState.widgets) {
      w.button.disabled = pwaState.saving;
      w.button.dataset.offlineProgress = `${pwaState.savedCount}/${pwaState.totalCount}`;
      w.button.dataset.offlineSaved = pwaState.ready ? "true" : "false";
      w.buttonLabel.textContent = pwaState.saving
        ? `Saving (${pwaState.savedCount} / ${pwaState.totalCount})...`
        : pwaState.ready
          ? `Saved for offline (${pwaState.totalCount} / ${pwaState.totalCount})`
          : "Save pictures";
      w.progressWrap.hidden = !pwaState.saving && !pwaState.ready && pwaState.savedCount === 0;
      w.progressTrack.setAttribute("aria-valuemax", String(pwaState.totalCount));
      w.progressTrack.setAttribute("aria-valuenow", String(pwaState.savedCount));
      w.progressFill.style.width = `${pct}%`;
      w.status.textContent = statusText || (
        pwaState.ready
          ? `All ${pwaState.totalCount} puzzle pictures are saved on this device for offline play.`
          : `Saves all ${pwaState.totalCount} pictures on this device. Nothing is uploaded.`
      );
    }
  }

  async function fetchReloadWithRetry(url) {
    const fetchOpts = { credentials: "same-origin", cache: "reload" };
    let lastErr = null;
    for (let attempt = 0; attempt < 2; attempt += 1) {
      try {
        const res = await fetch(url, fetchOpts);
        if (res && res.ok) {
          return res;
        }
        lastErr = new Error(`HTTP ${res ? res.status : "error"} for ${url}`);
      } catch (err) {
        lastErr = err;
      }
    }
    throw lastErr || new Error(`Fetch failed for ${url}`);
  }

  async function saveForOffline() {
    if (pwaState.saving) return;
    pwaState.saving = true;
    pwaState.ready = false;
    pwaState.savedCount = 0;
    const imageRels = allOfflineImageRelativeUrls();
    pwaState.totalCount = imageRels.length;
    updateWidgetsUI(`Saving pictures for offline play (0 / ${pwaState.totalCount})...`);

    try {
      if ("serviceWorker" in navigator && !pwaState.registration) {
        try {
          pwaState.registration = await navigator.serviceWorker.register("./sw.js", { scope: "./" });
        } catch (_err) {
          /* continue with Cache Storage precache */
        }
      }

      const info = deriveCacheNames();
      const shell = await window.caches.open(info.shellCache);
      const assets = await window.caches.open(info.assetCache);
      let shellFailures = 0;
      let imageFailures = 0;

      // 1. Precache all app shell files (reload + 1 retry)
      for (const rel of SHELL_FILES) {
        const url = new URL(rel, info.scopeUrl).href;
        try {
          const res = await fetchReloadWithRetry(url);
          await shell.put(url, res.clone());
          if (rel === "./index.html") {
            await shell.put(info.scopeUrl.href, res.clone());
          }
        } catch (_err) {
          shellFailures += 1;
        }
      }

      // 2. Precache all puzzle images with live progress (reload + 1 retry)
      const concurrency = 6;
      let cursor = 0;

      async function worker() {
        while (cursor < imageRels.length) {
          const idx = cursor++;
          const rel = imageRels[idx];
          const url = new URL(rel, info.scopeUrl).href;
          let saved = false;
          try {
            const hit = await assets.match(url, { ignoreSearch: true });
            if (hit) {
              saved = true;
            } else {
              const res = await fetchReloadWithRetry(url);
              await assets.put(url, res.clone());
              saved = true;
            }
          } catch (_err) {
            saved = false;
          }
          if (saved) {
            pwaState.savedCount += 1;
          } else {
            imageFailures += 1;
          }
          updateWidgetsUI(`Saving pictures for offline play (${pwaState.savedCount} / ${pwaState.totalCount})...`);
        }
      }

      const workers = [];
      for (let i = 0; i < concurrency; i += 1) {
        workers.push(worker());
      }
      await Promise.all(workers);

      if ("serviceWorker" in navigator && pwaState.registration) {
        try {
          await navigator.serviceWorker.ready;
        } catch (_err) {
          /* ignore */
        }
      }

      pwaState.saving = false;
      pwaState.ready = imageFailures === 0 && shellFailures === 0 && pwaState.savedCount >= pwaState.totalCount;
      if (pwaState.ready) {
        updateWidgetsUI(
          `Ready for offline play! All ${pwaState.savedCount} / ${pwaState.totalCount} pictures saved.`
        );
      } else if (imageFailures > 0) {
        updateWidgetsUI(
          `Saved ${pwaState.savedCount} of ${pwaState.totalCount} pictures. ${imageFailures} ${imageFailures === 1 ? "picture" : "pictures"} could not be saved — check your connection and try again.`
        );
      } else {
        updateWidgetsUI(
          `Saved ${pwaState.savedCount} / ${pwaState.totalCount} pictures, but some app files could not be saved. Try again when online.`
        );
      }
    } catch (_err) {
      pwaState.saving = false;
      updateWidgetsUI("Offline saving is unavailable in this browser mode.");
    }
  }

  function createOfflineWidget() {
    const card = document.createElement("div");
    card.className = "settings-card offline-pack-card";

    const head = document.createElement("div");
    head.className = "offline-pack-head";

    const titleWrap = document.createElement("div");
    const heading = document.createElement("h2");
    heading.textContent = "Play offline";
    titleWrap.append(heading);

    const button = document.createElement("button");
    button.type = "button";
    button.className = "secondary-button offline-save-button";
    button.setAttribute("data-offline-save", "true");
    button.dataset.offlineProgress = `0/${pwaState.totalCount}`;
    button.dataset.offlineSaved = "false";

    const buttonLabel = document.createElement("span");
    buttonLabel.textContent = "Save pictures";
    button.append(createSuitcaseIcon(), buttonLabel);
    button.addEventListener("click", () => {
      if (typeof requireGrown === "function") {
        requireGrown(() => {
          void saveForOffline();
        });
      } else {
        void saveForOffline();
      }
    });

    head.append(titleWrap, button);

    const status = document.createElement("p");
    status.className = "helper-text offline-pack-status";
    status.setAttribute("role", "status");
    status.setAttribute("aria-live", "polite");
    status.textContent = `Saves all ${pwaState.totalCount} pictures on this device. Nothing is uploaded.`;

    const progressWrap = document.createElement("div");
    progressWrap.className = "offline-progress-wrap";
    progressWrap.hidden = true;

    const progressTrack = document.createElement("div");
    progressTrack.className = "timer-track offline-progress-track";
    progressTrack.setAttribute("role", "progressbar");
    progressTrack.setAttribute("aria-label", "Offline pictures saved");
    progressTrack.setAttribute("aria-valuemin", "0");
    progressTrack.setAttribute("aria-valuemax", String(pwaState.totalCount));
    progressTrack.setAttribute("aria-valuenow", "0");

    const progressFill = document.createElement("div");
    progressFill.className = "timer-fill offline-progress-fill";
    progressFill.style.width = "0%";
    progressTrack.append(progressFill);
    progressWrap.append(progressTrack);

    card.append(head, status, progressWrap);

    const widget = {
      card,
      button,
      buttonLabel,
      status,
      progressWrap,
      progressTrack,
      progressFill
    };
    pwaState.widgets.push(widget);
    return widget;
  }

  function mountOfflineWidgets() {
    const grownGrid = document.querySelector("#grownView .grown-grid");
    if (grownGrid && !grownGrid.querySelector("[data-offline-save]")) {
      const widget = createOfflineWidget();
      grownGrid.append(widget.card);
    }
  }

  async function registerServiceWorker() {
    if (!("serviceWorker" in navigator)) return;
    try {
      pwaState.registration = await navigator.serviceWorker.register("./sw.js", {
        scope: "./"
      });
    } catch (_err) {
      /* ignore registration failure on unsupported protocols */
    }
  }

  window.saveForOfflinePlay = saveForOffline;

  document.addEventListener("DOMContentLoaded", () => {
    mountOfflineWidgets();
    void registerServiceWorker();
  });
})();
