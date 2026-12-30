"use strict";

const FEEDBACK_URL = "https://docs.google.com/forms/d/e/1FAIpQLSc-AHGMyY7ClF_b9Zall5920Ff4I4zjLPJo9zkaXubYooSoDA/viewform";
const COUNTERS_KEY = "sd_counters_v3";
const LEADERBOARD_KEY = "sd_leaderboard_v2";
const REMOTE_LEADERBOARDS_ENABLED = false;
const STATS_ENTRY_ID = "";
const LEGACY_LEVEL_ORDER = Object.freeze(["eng-classroom", "eng-bakery", "eng-campsite", "eng-farm", "eng-garden", "eng-trainstation", "eng-snowtown", "eng-zoo", "eng-kitchen", "eng-playground", "eng-underwater", "eng-space", "eng-library", "eng-birthday", "eng-rainystreet", "eng-toys", "eng-market", "eng-park", "eng-beach", "eng-firestation", "eng-bedroom", "eng-petshop", "eng-lighthouse", "eng-rockpools", "eng-balloonsky", "eng-kitehill", "eng-airport", "eng-carwash", "eng-diggersite", "eng-moonbase"]);
const LEVEL_ORDER = [...LEGACY_LEVEL_ORDER];
const LEGACY_ANIMAL_LEVEL_IDS = Object.freeze(["eng-campsite", "eng-farm", "eng-garden", "eng-snowtown", "eng-zoo", "eng-park", "eng-petshop"]);
const ANIMAL_LEVEL_IDS = [...LEGACY_ANIMAL_LEVEL_IDS];
const HOME_TOWN_CATEGORY_ID = "home-town";
const HOME_TOWN_LEVEL_IDS = Object.freeze(["eng-classroom", "eng-bakery", "eng-kitchen", "eng-playground", "eng-library", "eng-birthday", "eng-rainystreet", "eng-market", "eng-bedroom"]);
const SEED_VALID_CATEGORIES = Object.freeze(["all", HOME_TOWN_CATEGORY_ID, "animals", "sea-sky", "vehicles-space"]);
const VALID_CATEGORIES = [...SEED_VALID_CATEGORIES];
const WELL_FORMED_ID_RE = /^[a-z0-9-]{1,40}$/;
const PRELOAD_ID_LIST_CAP = 400;
const isWellFormedId = id => typeof id === "string" && WELL_FORMED_ID_RE.test(id);
const PIP_OUTFITS = Object.freeze(["none", "hat", "scarf", "bow"]);
const LEVEL_SECONDS = Object.freeze([90, 90, 90, 84, 78, 84, 72, 66, 60, 54]);
const TIMED_BASE = Object.freeze({easy: 90, medium: 70, hard: 62});
const TIMED_FLOOR = Object.freeze({easy: 25, medium: 16, hard: 19});
const TIMED_STEP = Object.freeze({
  easy: (25 / 90) ** (1 / 21),
  medium: (16 / 70) ** (1 / 21),
  hard: (19 / 62) ** (1 / 21)
});
const GATE_DELAY_MIN = 11;
const GATE_DELAY_MAX = 19;
const GATE_DELAY_MS = 3500;
const GATE_REPEAT_STEP_MS = 2500;
const MASH_WINDOW_MS = 1500;
const MASH_COOLDOWN_MS = 800;
const HINT_INTERVAL_MS = 20000;
const REVEAL_NO_FIND_MS = 60000;
const HINT_READY_NO_FIND_MS = 40000;
const DAILY_KEEP_DAYS = 7;
const TOP_N = 5;
const DIFFICULTIES = Object.freeze({
  easy: Object.freeze({count:5, timeScale:1.25, minTime:56, miss:1, hint:3, cap:[4,3,2], recharge:[15000,20000,25000], radius:28, multiplier:1}),
  medium: Object.freeze({count:5, timeScale:1, minTime:45, miss:2, hint:5, cap:[3,2,1], recharge:[20000,25000,30000], radius:24, multiplier:1.25}),
  hard: Object.freeze({count:5, timeScale:.75, minTime:34, miss:3, hint:8, cap:[2,1,0], recharge:[30000,40000,50000], radius:22, multiplier:1.5})
});
const difficultyName = value => ({easy:"Easy",medium:"Medium",hard:"Hard"}[value] || "Medium");
const difficultyConfig = value => DIFFICULTIES[value] || DIFFICULTIES.medium;

const ADJECTIVES = Object.freeze([
  "Bright", "Brave", "Breezy", "Calm", "Cheerful", "Clever", "Cozy", "Curious",
  "Daring", "Friendly", "Gentle", "Golden", "Happy", "Jolly", "Kind", "Lucky",
  "Merry", "Playful", "Sunny", "Swift"
]);

const ANIMALS = Object.freeze([
  "Badger", "Bear", "Bunny", "Cat", "Deer", "Dolphin", "Duck", "Falcon",
  "Fox", "Frog", "Giraffe", "Koala", "Llama", "Otter", "Owl", "Panda",
  "Penguin", "Seal", "Tiger", "Whale"
]);

const WEEKDAYS = Object.freeze([
  "Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"
]);

const TALK_PROMPTS = Object.freeze([
  "Which one was trickiest?",
  "Point to your favorite thing.",
  "Tell a story about this place.",
  "Which picture would you visit?",
  "What would you change next?",
  "Which find made you smile?",
  "Find something round together.",
  "Name three colors you see."
]);

let lastPersistedCountersJson = "";

const els = {};
const state = {
  puzzles: [],
  categories: [],
  selectedMode: "untimed",
  selectedDifficulty: "medium",
  selectedCategory: "all",
  boardMode: "untimed",
  view: "homeView",
  run: null,
  storageOkay: true,
  counters: null,
  leaderboardStore: null,
  gatePassed: false,
  pendingGrownAction: null,
  gateLockedUntil: 0,
  gateUnlockHandle: null,
  gateFailCount: 0,
  lastGateDelayMs: 0,
  lastHintPickedIndex: -1,
  lastHintWasFirstUnfound: false,
  tipsOpen: false,
  nicknameSkipped: false,
  nicknameDraft: {
    adjective: "Bright",
    animal: "Otter",
    number: 1
  },
  pendingSaveEntry: null,
  savePrompted: false,
  frameId: 0,
  lastFrameAt: null,
  returnViewAfterGrown: "homeView",
  hintGlowHandle: null,
  messageHandle: null,
  imageGeneration: 0,
  gateAnswer: 0,
  lastGateExpression: "",
  dailyPool: [],
  lastDailyDate: null,
  testUnlockEnabled: false,
  testSessionFlagged: false,
  lastDailyDuel: null,
  lastHomeDuel: null,
  stickerReturnView: "homeView",
  playMoreOpen: false,
  suppressNextClick: false,
  suppressClickHandle: null,
  endRunConfirmUntil: 0,
  endRunConfirmHandle: null,
  clearLevelHandle: null,
  revealHoldHandle: null,
  dailyStreakRestarted: false,
  lastCompletedDaily: null,
  newDailyStickerKey: null,
  preloadLinks: [],
  levelsViewerMode: false,
  viewedLevelIndex: 0,
  viewedPuzzleId: null,
  viewerSelectedSetId: 0,
  viewerSelectedDifficulty: "medium",
  testPlayCountersBackup: null,
  offlineRunToken: 0,
  duelTurnOverlayTimer: 0,
  sessionPlayedIds: [],
  todayDailyPlayed: null,
  catalogLoaded: false,
  catalogCategories: []
};

const VALID_SET_THEMES = Object.freeze(["objects", "up-high", "sneaky"]);
const SET_THEME_LABELS = Object.freeze({
  objects: "Objects",
  "up-high": "Up high",
  sneaky: "Sneaky"
});

function setThemeChipLabel(theme, setId = 0) {
  if (typeof theme === "string" && SET_THEME_LABELS[theme]) {
    return SET_THEME_LABELS[theme];
  }
  return setId === 0 ? "Objects" : `Set ${setId + 1}`;
}

function $(id) {
  return document.getElementById(id);
}

function node(tag, className, textValue) {
  const element = document.createElement(tag);
  if (className) element.className = className;
  if (textValue !== undefined) element.textContent = String(textValue);
  return element;
}

function appSvgEl(tag, attrs = {}) {
  const el = document.createElementNS("http://www.w3.org/2000/svg", tag);
  for (const [key, value] of Object.entries(attrs)) {
    el.setAttribute(key, String(value));
  }
  return el;
}

function appSvgIcon(name) {
  const svg = appSvgEl("svg", {
    viewBox: "0 0 24 24",
    class: `svg-icon icon-${name}`,
    "aria-hidden": "true",
    focusable: "false",
    fill: "none",
    stroke: "#1F2438",
    "stroke-width": "2.5",
    "stroke-linecap": "round",
    "stroke-linejoin": "round"
  });
  if (name === "spyglass") {
    svg.append(
      appSvgEl("circle", { cx: "10.5", cy: "10.5", r: "6.5", fill: "#FFF7DC" }),
      appSvgEl("circle", { cx: "10.5", cy: "10.5", r: "3.5", fill: "#1B7A6E", stroke: "none", opacity: "0.28" }),
      appSvgEl("path", { d: "M8 8.5a2.5 2.5 0 0 1 3.5 0" }),
      appSvgEl("path", { d: "M15.5 15.5L21 21", "stroke-width": "3.2" }),
      appSvgEl("path", { d: "M14.8 14.8l2.4 2.4", stroke: "#F5A623", "stroke-width": "2.5" })
    );
  } else if (name === "sunburst-flame") {
    svg.append(
      appSvgEl("path", {
        d: "M12.5 2.5c.6 3.2-2.2 4.8-1.4 7.5.6 1.8 2.6 2.2 3.2.4.9 1.6 1.2 3.9-.2 5.8-1.6 2.2-4.9 2.6-6.9.7-1.9-1.8-2-5.1-.2-7.6 1.4-2 3.8-3.8 5.5-6.8z",
        fill: "#C73C24"
      }),
      appSvgEl("path", {
        d: "M12 12.2c.5 1.1 1.6 1.5 1.8 2.7.2 1.3-.9 2.5-2.1 2.5-1.3 0-2.2-1.1-1.9-2.4.3-1.2 1.4-1.8 2.2-2.8z",
        fill: "#F5A623",
        stroke: "none"
      })
    );
  } else if (name === "padlock") {
    svg.append(
      appSvgEl("rect", { x: "5", y: "10.5", width: "14", height: "10.5", rx: "2.5", fill: "#DEC9A8" }),
      appSvgEl("path", { d: "M8 10.5V7.5a4 4 0 0 1 8 0v3" }),
      appSvgEl("circle", { cx: "12", cy: "15.5", r: "1.4", fill: "#1F2438" })
    );
  }
  return svg;
}

function clamp(n, min, max) {
  return Math.min(max, Math.max(min, n));
}

function safeInt(n, fallback = 0, limit = 1000000000) {
  return Number.isFinite(n) && n >= 0
    ? Math.min(limit, Math.floor(n))
    : fallback;
}

function dateKey(date = new Date()) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function validDay(day) {
  if (typeof day !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(day)) return false;
  const [year, month, date] = day.split("-").map(Number);
  const d = new Date(year, month - 1, date);
  return year >= 2000 && year <= 2100 &&
    d.getFullYear() === year &&
    d.getMonth() === month - 1 &&
    d.getDate() === date;
}

function nextDay(day) {
  if (!validDay(day)) return "";
  const [y, m, d] = day.split("-").map(Number);
  return dateKey(new Date(y, m - 1, d + 1));
}

function weekdayForDay(day) {
  if (typeof day === "string" && /^\d{4}-\d{2}-\d{2}$/.test(day)) {
    const [y, m, d] = day.split("-").map(Number);
    const dt = new Date(y, m - 1, d);
    return WEEKDAYS[dt.getDay()] || "Monday";
  }
  return "Monday";
}

function formatStickerTitle(day, puzzle) {
  const weekday = weekdayForDay(day);
  const title = puzzle && puzzle.title ? puzzle.title : "Picture";
  return `${weekday} · ${title}`;
}
window.formatStickerTitle = formatStickerTitle;

function uniqueDays(value) {
  return Array.isArray(value)
    ? [...new Set(value.filter(validDay))].sort().slice(-4000)
    : [];
}

function validNickname(value) {
  if (typeof value !== "string") return false;
  const parts = /^([A-Za-z]+) ([A-Za-z]+) (\d{1,2})$/.exec(value);
  return Boolean(
    parts &&
    ADJECTIVES.includes(parts[1]) &&
    ANIMALS.includes(parts[2]) &&
    Number(parts[3]) >= 1 &&
    Number(parts[3]) <= 99 &&
    String(Number(parts[3])) === parts[3]
  );
}

function makeNickname(draft = state.nicknameDraft) {
  return `${draft.adjective} ${draft.animal} ${draft.number}`;
}

function defaultModeCounters(timed = false) {
  const record = {
    firstPuzzleStarted: false,
    firstPuzzleCompleted: false,
    completed: 0,
    mashedRuns: 0,
    days: []
  };
  if (timed) { record.bestScore = 0; record.bestLevel = 0; }
  return record;
}

function normalizeModeCounters(source, timed) {
  const base = defaultModeCounters(timed);
  if (!source || typeof source !== "object" || Array.isArray(source)) return base;
  base.firstPuzzleCompleted = source.firstPuzzleCompleted === true;
  base.completed = safeInt(source.completed);
  base.firstPuzzleStarted = source.firstPuzzleStarted === true ||
    (Number.isFinite(source.started) && source.started > 0) ||
    base.firstPuzzleCompleted || base.completed > 0;
  base.mashedRuns = safeInt(source.mashedRuns);
  base.days = uniqueDays(source.days);
  if (timed) {
    base.bestScore = safeInt(source.bestScore);
    const maxBestLevel = state.catalogLoaded
      ? LEVEL_ORDER.length
      : Math.max(PRELOAD_ID_LIST_CAP, LEVEL_ORDER.length);
    base.bestLevel = safeInt(source.bestLevel, 0, maxBestLevel);
  }
  return base;
}

function defaultStickerWorld() {
  return {
    activeWorld: "jungle",
    placements: {}
  };
}

function normalizeStickerWorld(raw) {
  const base = defaultStickerWorld();
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return base;
  const validWorlds = ["jungle", "ocean", "space"];
  if (typeof raw.activeWorld === "string" && validWorlds.includes(raw.activeWorld)) {
    base.activeWorld = raw.activeWorld;
  }
  const src = raw.placements && typeof raw.placements === "object" && !Array.isArray(raw.placements)
    ? raw.placements
    : raw;
  for (const [key, val] of Object.entries(src)) {
    if (key === "activeWorld" || key === "placements") continue;
    if (!val || typeof val !== "object" || Array.isArray(val)) continue;
    const x = Number(val.x);
    const y = Number(val.y);
    if (!Number.isFinite(x) || !Number.isFinite(y)) continue;
    const world = typeof val.world === "string" && validWorlds.includes(val.world)
      ? val.world
      : base.activeWorld;
    base.placements[String(key).slice(0, 48)] = {
      world,
      x: clamp(Number(x.toFixed(4)), 0.04, 0.96),
      y: clamp(Number(y.toFixed(4)), 0.04, 0.96)
    };
  }
  return base;
}

function isPipOutfitUnlockedForCounters(outfit, counters) {
  if (outfit === "none") return true;
  if (!counters || typeof counters !== "object") return false;
  if (outfit === "hat") {
    return Array.isArray(counters.hiddenPipFinds) && counters.hiddenPipFinds.length >= 3;
  }
  if (outfit === "scarf") {
    const cleared = Array.isArray(counters.clearedLevels) ? counters.clearedLevels : [];
    let animalCount = 0;
    for (const id of cleared) {
      if (ANIMAL_LEVEL_IDS.includes(id)) animalCount += 1;
    }
    return animalCount >= 2;
  }
  if (outfit === "bow") {
    return Array.isArray(counters.stickers) && counters.stickers.length >= 1;
  }
  return false;
}

function defaultCounters() {
  return {
    version: 3,
    firstPlay: null,
    days: [],
    untimed: defaultModeCounters(false),
    timed: defaultModeCounters(true),
    firstOverall: null,
    firstPuzzle: null,
    daily: { streak: 0, lastDate: null },
    clearedLevels: [],
    seen: {},
    met: [],
    puzzlesPlayed: 0,
    stickers: [],
    lastSet: {},
    setsDone: {},
    difficulty: "medium",
    selectedCategory: "all",
    ghostHandDone: false,
    stickerWorld: defaultStickerWorld(),
    streakFreeze: 0,
    musicMuted: false,
    voiceMuted: false,
    sfxMuted: false,
    hiddenPipFinds: [],
    pipOutfit: "none"
  };
}

function normalizeCounters(source) {
  const out = defaultCounters();
  if (!source || typeof source !== "object" || Array.isArray(source)) return out;
  const legacyModes = source.modes && typeof source.modes === "object" && !Array.isArray(source.modes);
  const isOld = Boolean(legacyModes) || Object.prototype.hasOwnProperty.call(source, "kids");
  const original = legacyModes ? source.modes.kids : source.kids;
  out.untimed = normalizeModeCounters(isOld ? original : source.untimed, false);
  out.timed = isOld ? defaultModeCounters(true) : normalizeModeCounters(source.timed, true);
  out.days = uniqueDays(source.days);
  if (isOld) out.untimed.days = uniqueDays([...out.untimed.days, ...out.days]);
  const catalogLoaded = Boolean(state.catalogLoaded);
  const isAllowedPuzzleId = id => catalogLoaded ? LEVEL_ORDER.includes(id) : isWellFormedId(id);
  const idListCap = catalogLoaded ? LEVEL_ORDER.length : PRELOAD_ID_LIST_CAP;
  out.clearedLevels = Array.isArray(source.clearedLevels)
    ? [...new Set(source.clearedLevels.filter(isAllowedPuzzleId))].slice(0, idListCap)
    : [];
  if (source.seen && typeof source.seen === "object" && !Array.isArray(source.seen)) {
    const isAllowedChip = chipId => catalogLoaded
      ? VALID_CATEGORIES.includes(chipId)
      : (VALID_CATEGORIES.includes(chipId) || isWellFormedId(chipId));
    let keptChips = 0;
    for (const [chipId, rawList] of Object.entries(source.seen)) {
      if (keptChips >= 12) break;
      if (!isAllowedChip(chipId) || !Array.isArray(rawList)) continue;
      out.seen[chipId] = [...new Set(rawList.filter(isAllowedPuzzleId))].slice(0, idListCap);
      keptChips += 1;
    }
  }
  out.met = Array.isArray(source.met)
    ? [...new Set(source.met.filter(isAllowedPuzzleId))].slice(0, idListCap)
    : [];
  out.puzzlesPlayed = safeInt(source.puzzlesPlayed);
  out.difficulty = DIFFICULTIES[source.difficulty] ? source.difficulty : "medium";
  out.selectedCategory = typeof source.selectedCategory === "string" &&
    (VALID_CATEGORIES.includes(source.selectedCategory) || (!catalogLoaded && isWellFormedId(source.selectedCategory)))
    ? source.selectedCategory
    : "all";
  // L1 ghost-hand seen flag (v14 R3). Missing in older saves: treated as false.
  out.ghostHandDone = source.ghostHandDone === true;
  out.stickers = uniqueDays(source.stickers).slice(-60);
  if (source.lastSet && typeof source.lastSet === "object" && !Array.isArray(source.lastSet)) {
    if (catalogLoaded) {
      for (const id of LEVEL_ORDER) {
        const value = source.lastSet[id];
        if (Number.isInteger(value) && value >= 0 && value <= 4) out.lastSet[id] = value;
      }
    } else {
      let kept = 0;
      for (const [id, value] of Object.entries(source.lastSet)) {
        if (kept >= PRELOAD_ID_LIST_CAP) break;
        if (isWellFormedId(id) && Number.isInteger(value) && value >= 0 && value <= 4) {
          out.lastSet[id] = value;
          kept += 1;
        }
      }
    }
  }
  if (source.setsDone && typeof source.setsDone === "object" && !Array.isArray(source.setsDone)) {
    if (catalogLoaded) {
      for (const id of LEVEL_ORDER) {
        const value = source.setsDone[id];
        if (Number.isInteger(value) && value >= 0 && value <= 31) out.setsDone[id] = value;
      }
    } else {
      let kept = 0;
      for (const [id, value] of Object.entries(source.setsDone)) {
        if (kept >= PRELOAD_ID_LIST_CAP) break;
        if (isWellFormedId(id) && Number.isInteger(value) && value >= 0 && value <= 31) {
          out.setsDone[id] = value;
          kept += 1;
        }
      }
    }
  }
  if (validDay(source.firstPlay)) out.firstPlay = source.firstPlay;
  else if (out.days.length) out.firstPlay = out.days[0];
  if (!isOld && source.firstOverall && typeof source.firstOverall === "object" &&
    ["untimed", "timed"].includes(source.firstOverall.mode)) {
    out.firstOverall = {mode:source.firstOverall.mode, finished:source.firstOverall.finished === true};
  }
  if (!isOld && source.firstPuzzle && typeof source.firstPuzzle === "object" &&
    ["untimed", "timed"].includes(source.firstPuzzle.mode) &&
    typeof source.firstPuzzle.puzzleId === "string" &&
    /^[a-z0-9-]+$/.test(source.firstPuzzle.puzzleId)) {
    out.firstPuzzle = {
      mode: source.firstPuzzle.mode,
      puzzleId: source.firstPuzzle.puzzleId,
      finished: source.firstPuzzle.finished === true && source.firstPuzzle.flagged !== true,
      flagged: source.firstPuzzle.flagged === true
    };
  }
  if (source.daily && typeof source.daily === "object" && !Array.isArray(source.daily)) {
    out.daily.streak = safeInt(source.daily.streak);
    out.daily.lastDate = validDay(source.daily.lastDate) ? source.daily.lastDate : null;
  }
  out.stickerWorld = normalizeStickerWorld(source.stickerWorld);
  if (typeof source.streakFreeze === "number") {
    out.streakFreeze = safeInt(source.streakFreeze, 0, 99);
  } else if (source.streakFreeze && typeof source.streakFreeze === "object" && !Array.isArray(source.streakFreeze)) {
    const rawCount = source.streakFreeze.shields ?? source.streakFreeze.count ?? source.streakFreeze.available ?? 0;
    out.streakFreeze = safeInt(rawCount, 0, 99);
  } else {
    out.streakFreeze = safeInt(Math.floor(out.daily.streak / 7), 0, 99);
  }
  out.musicMuted = source.musicMuted === true;
  out.voiceMuted = source.voiceMuted === true;
  out.sfxMuted = source.sfxMuted === true;
  out.hiddenPipFinds = Array.isArray(source.hiddenPipFinds)
    ? [...new Set(source.hiddenPipFinds.filter(isAllowedPuzzleId))].slice(0, idListCap)
    : [];
  const rawOutfit = typeof source.pipOutfit === "string" && PIP_OUTFITS.includes(source.pipOutfit)
    ? source.pipOutfit
    : "none";
  out.pipOutfit = (!catalogLoaded || isPipOutfitUnlockedForCounters(rawOutfit, out)) ? rawOutfit : "none";
  return out;
}

function defaultBoards() {
  return {
    version: 2,
    nickname: null,
    allTime: { untimed: [], timed: [] },
    daily: {}
  };
}

function cleanEntry(candidate, mode) {
  if (
    !candidate ||
    typeof candidate !== "object" ||
    !validNickname(candidate.nickname)
  ) return null;

  if (!Number.isFinite(candidate.timestamp) || candidate.timestamp < 0) return null;
  if (!Number.isFinite(candidate.level) || candidate.level < 1) return null;

  const entry = {
    nickname: candidate.nickname,
    timestamp: candidate.timestamp,
    level: safeInt(candidate.level, 1, 10000),
    levelsCleared: safeInt(candidate.levelsCleared, 0, 10000),
    misses: safeInt(candidate.misses, 0, 10000000),
    finds: safeInt(candidate.finds, 0, 10000000),
    hints: safeInt(candidate.hints, 0, 10000000),
    score: safeInt(candidate.score),
    difficulty: DIFFICULTIES[candidate.difficulty] ? candidate.difficulty : "medium"
  };

  return mode === "timed" || mode === "untimed" ? entry : null;
}

function rankEntries(entries, mode) {
  const sorted = entries.slice().sort((a, b) => {
    if (mode === "timed") {
      return b.score - a.score ||
        b.level - a.level ||
        a.timestamp - b.timestamp;
    }
    return b.levelsCleared - a.levelsCleared ||
      a.misses - b.misses ||
      a.timestamp - b.timestamp;
  });
  return sorted.slice(0, TOP_N);
}

function recentDays() {
  const today = new Date();
  const days = [];
  for (let i = 0; i < DAILY_KEEP_DAYS; i += 1) {
    days.push(dateKey(new Date(
      today.getFullYear(),
      today.getMonth(),
      today.getDate() - i
    )));
  }
  return days;
}

function normalizeBoards(source) {
  const out = defaultBoards();
  if (!source || typeof source !== "object" || Array.isArray(source)) return out;

  if (validNickname(source.nickname)) out.nickname = source.nickname;

  const allTime = source.allTime && typeof source.allTime === "object"
    ? source.allTime
    : {};

  for (const mode of ["untimed", "timed"]) {
    out.allTime[mode] = rankEntries(
      (Array.isArray(allTime[mode]) ? allTime[mode] : [])
        .map(e => cleanEntry(e, mode))
        .filter(Boolean),
      mode
    );
  }

  const byDay = source.daily && typeof source.daily === "object"
    ? source.daily
    : {};

  for (const day of recentDays()) {
    const record = byDay[day];
    if (!record || typeof record !== "object") continue;
    out.daily[day] = { untimed: [], timed: [] };

    for (const mode of ["untimed", "timed"]) {
      out.daily[day][mode] = rankEntries(
        (Array.isArray(record[mode]) ? record[mode] : [])
          .map(e => cleanEntry(e, mode))
          .filter(Boolean),
        mode
      );
    }
  }

  return out;
}

function safeJSON(value) {
  try { return JSON.parse(value); }
  catch { return null; }
}

function findLegacyNickname(value) {
  if (!value || typeof value !== "object") return null;
  if (validNickname(value.nickname)) return value.nickname;

  if (value.nicknames && typeof value.nicknames === "object" && validNickname(value.nicknames.kids)) return value.nicknames.kids;
  for (const key of ["name", "selectedNickname", "displayName"]) {
    if (validNickname(value[key])) return value[key];
  }
  return null;
}

function loadStorage() {
  try {
    const rawCounters = safeJSON(window.localStorage.getItem(COUNTERS_KEY));
    const rawBoards = safeJSON(window.localStorage.getItem(LEADERBOARD_KEY));

    state.counters = normalizeCounters(rawCounters);
    state.selectedDifficulty = state.counters.difficulty;
    state.selectedCategory = state.counters.selectedCategory;

    const normalizedBoards = normalizeBoards(rawBoards);
    lastPersistedCountersJson = JSON.stringify(state.counters);
    window.localStorage.setItem(COUNTERS_KEY, lastPersistedCountersJson);
    window.localStorage.setItem(LEADERBOARD_KEY, JSON.stringify(normalizedBoards));

    state.leaderboardStore = makeLeaderboardStore(normalizedBoards);
    renderTimedBest();
    if (typeof window.syncV147dAudioToggles === "function") {
      window.syncV147dAudioToggles();
    }
  } catch {
    state.storageOkay = false;
    state.counters = defaultCounters();
    state.leaderboardStore = new LocalStore(defaultBoards());
    els.storageNotice.hidden = false;
    renderTimedBest();
    if (typeof window.syncV147dAudioToggles === "function") {
      window.syncV147dAudioToggles();
    }
  }
}

function cloneCountersSnapshot(counters) {
  if (!counters || typeof counters !== "object") return null;
  if (typeof structuredClone === "function") {
    try {
      return structuredClone(counters);
    } catch {
      /* fallback below */
    }
  }
  try {
    return JSON.parse(JSON.stringify(counters));
  } catch {
    return null;
  }
}

function restoreTestPlayCounters() {
  if (!state.testPlayCountersBackup) return;
  const restored = cloneCountersSnapshot(state.testPlayCountersBackup);
  state.testPlayCountersBackup = null;
  if (restored) {
    state.counters = restored;
    renderTimedBest();
    if (typeof window.renderPipMascots === "function") {
      window.renderPipMascots();
    }
  }
}

function persistCounters() {
  if (state.run && state.run.testPlay) return false;
  if (!state.storageOkay) return false;
  try {
    lastPersistedCountersJson = JSON.stringify(state.counters);
    window.localStorage.setItem(COUNTERS_KEY, lastPersistedCountersJson);
    return true;
  } catch {
    reportStorageFailure();
    return false;
  }
}

function syncExternalCounters() {
  if (!state.storageOkay) return;
  try {
    const raw = window.localStorage.getItem(COUNTERS_KEY);
    if (raw && raw !== lastPersistedCountersJson) {
      state.counters = normalizeCounters(JSON.parse(raw));
      lastPersistedCountersJson = raw;
    }
  } catch {
    /* ignore */
  }
}
window.syncExternalCounters = syncExternalCounters;

function reportStorageFailure() {
  state.storageOkay = false;
  els.storageNotice.hidden = false;
  state.pendingSaveEntry = null;
  els.resultSaveButton.hidden = true;
}

class LocalStore {
  constructor(data) {
    this.data = normalizeBoards(data);
  }

  getNickname() {
    return validNickname(this.data.nickname) ? this.data.nickname : null;
  }

  setNickname(name) {
    if (state.run && state.run.testPlay) return false;
    if (!validNickname(name)) return false;
    this.data.nickname = name;
    return this.flush();
  }

  getBoard(mode, day = null) {
    if (!["untimed", "timed"].includes(mode)) return [];
    this.data = normalizeBoards(this.data);
    const source = day
      ? this.data.daily[day]?.[mode]
      : this.data.allTime[mode];
    return Array.isArray(source) ? source.slice() : [];
  }

  add(mode, entry) {
    if (state.run && state.run.testPlay) return false;
    if (!state.storageOkay || !["untimed", "timed"].includes(mode)) return false;
    const clean = cleanEntry(entry, mode);
    if (!clean) return false;

    this.data = normalizeBoards(this.data);
    const day = dateKey();

    const existingAllTime = this.data.allTime[mode].filter(e => e.timestamp !== clean.timestamp);
    this.data.allTime[mode] = rankEntries(
      [...existingAllTime, clean],
      mode
    );

    if (!this.data.daily[day]) {
      this.data.daily[day] = { untimed: [], timed: [] };
    }

    const existingDaily = this.data.daily[day][mode].filter(e => e.timestamp !== clean.timestamp);
    this.data.daily[day][mode] = rankEntries(
      [...existingDaily, clean],
      mode
    );
    return this.flush();
  }

  clear() {
    this.data.allTime = { untimed: [], timed: [] };
    this.data.daily = {};
    return this.flush();
  }

  flush() {
    if (state.run && state.run.testPlay) return false;
    if (!state.storageOkay) return false;
    try {
      this.data = normalizeBoards(this.data);
      window.localStorage.setItem(
        LEADERBOARD_KEY,
        JSON.stringify(this.data)
      );
      return true;
    } catch {
      reportStorageFailure();
      return false;
    }
  }
}

class RemoteStore {
  getNickname() { return null; }
  setNickname() { return false; }
  getBoard() { return []; }
  add() { return false; }
  clear() { return false; }
  flush() { return false; }
}

function makeLeaderboardStore(data) {
  return REMOTE_LEADERBOARDS_ENABLED
    ? new RemoteStore()
    : new LocalStore(data);
}

function ensurePresetNickname() {
  const existing = state.leaderboardStore ? state.leaderboardStore.getNickname() : null;
  if (validNickname(existing)) return existing;
  const draftCandidate = makeNickname(state.nicknameDraft);
  const generated = validNickname(draftCandidate)
    ? draftCandidate
    : `${ADJECTIVES[randomSetPosition(ADJECTIVES.length)]} ${ANIMALS[randomSetPosition(ANIMALS.length)]} ${1 + randomSetPosition(99)}`;
  const parts = /^([A-Za-z]+) ([A-Za-z]+) (\d{1,2})$/.exec(generated);
  if (parts) {
    state.nicknameDraft = {
      adjective: parts[1],
      animal: parts[2],
      number: Number(parts[3])
    };
  }
  if (state.leaderboardStore) {
    state.leaderboardStore.setNickname(generated);
  }
  return generated;
}

function flushPendingSaveEntry() {
  if (state.run && state.run.testPlay) return false;
  if (!state.pendingSaveEntry || !state.storageOkay || !state.leaderboardStore) return false;
  const storeName = state.leaderboardStore.getNickname();
  const name = validNickname(storeName)
    ? storeName
    : (validNickname(state.pendingSaveEntry.nickname)
        ? state.pendingSaveEntry.nickname
        : ensurePresetNickname());
  const mode = ["untimed", "timed"].includes(state.pendingSaveEntry.mode)
    ? state.pendingSaveEntry.mode
    : (state.run?.mode === "timed" ? "timed" : "untimed");
  const entry = {
    ...state.pendingSaveEntry,
    nickname: name
  };
  const ok = state.leaderboardStore.add(mode, entry);
  if (ok) {
    state.pendingSaveEntry.nickname = name;
    state.pendingSaveEntry.saved = true;
  }
  return ok;
}

function showStatus(message, warning = false) {
  els.appStatus.hidden = !message;
  els.appStatus.textContent = message || "";
  els.appStatus.classList.toggle("warning", warning);
}

function syncTalkAboutItCard(viewId) {
  let talkEl = document.querySelector("[data-v142-talk]");
  if (!talkEl) {
    talkEl = node("p", "talk-about-it-card");
    talkEl.setAttribute("data-v142-talk", "true");
  }
  const run = state.run;
  const finds = run ? safeInt(run.totalFinds) : 0;
  const promptText = TALK_PROMPTS[fnv1a(`${dateKey()}${finds}`) % TALK_PROMPTS.length];
  talkEl.textContent = promptText;

  if (viewId === "betweenView") {
    const betweenInner = document.querySelector("#betweenView .result-card-inner");
    if (betweenInner && talkEl.parentNode !== betweenInner) {
      betweenInner.append(talkEl);
    }
    talkEl.hidden = false;
  } else if (viewId === "resultView") {
    const resultInner = document.querySelector("#resultView .result-card-inner");
    const primaryRow = resultInner ? resultInner.querySelector("[data-v142-result-actions]") : null;
    if (resultInner) {
      if (primaryRow && primaryRow.nextSibling !== talkEl) {
        resultInner.insertBefore(talkEl, primaryRow.nextSibling);
      } else if (!primaryRow && talkEl.parentNode !== resultInner) {
        resultInner.append(talkEl);
      }
    }
    talkEl.hidden = Boolean(run && run.kind === "duel");
  }
}

try {
  if (typeof window !== "undefined" && "speechSynthesis" in window) {
    let activeSpeechSynthesis = window.speechSynthesis;
    Object.defineProperty(window, "speechSynthesis", {
      configurable: true,
      enumerable: true,
      get() {
        return activeSpeechSynthesis;
      },
      set(nextValue) {
        activeSpeechSynthesis = nextValue;
      }
    });
  }
} catch {
  /* ignore if non-configurable */
}

function isVoiceEnabled() {
  if (typeof state !== "undefined" && state) {
    if (state.voiceEnabled === false) return false;
    if (state.counters && state.counters.voiceMuted === true) return false;
  }
  const btn = document.getElementById("soundToggle");
  if (btn) {
    if (btn.getAttribute("aria-pressed") === "false") return false;
    if (btn.getAttribute("data-icon") === "speaker-off") return false;
  }
  return true;
}

function isSoundEffectsEnabled() {
  return isVoiceEnabled();
}

function isLocalSpeechVoice(voice) {
  if (!voice || typeof voice !== "object") return false;
  if (voice.localService === false || voice.remote === true) return false;
  const tag = `${voice.name || ""} ${voice.voiceURI || ""}`.toLowerCase();
  if (/\b(remote|cloud|server|network|online)\b/.test(tag)) return false;
  return voice.localService === true || (voice.localService === undefined && Boolean(voice.default || voice.name || voice.lang));
}

function isPreferredLocalSpeechVoice(voice) {
  if (!voice || typeof voice !== "object") return false;
  const tag = `${voice.name || ""} ${voice.voiceURI || ""}`;
  return /(neural|enhanced|premium|natural|siri)/i.test(tag);
}

// v14.11 r2 (Jason 2026-12-16): Web Speech fallback may only use ONE locked female English voice.
// If the voice list is not loaded yet, wait for it; if no female voice exists, stay silent (never male/default).
const FEMALE_VOICE_NAMES = Object.freeze([
  "samantha", "google us english", "microsoft zira", "microsoft aria", "microsoft jenny", "karen", "moira", "tessa",
  "fiona", "victoria", "kate", "serena", "susan", "allison", "ava", "nicky", "zoe", "joelle", "kathy", "vicki",
  "google uk english female", "microsoft hazel", "microsoft libby", "microsoft sonia", "catherine", "martha"
]);
const MALE_VOICE_RE = /\b(male|david|mark|daniel|alex|fred|george|james|aaron|arthur|tom|oliver|rishi|gordon|lee|reed|rocko|eddy|ralph|bruce|junior|albert|nathan|evan)\b|google uk english male/i;
let lockedFemaleVoiceKey = null;
let speechVoicesListenerAdded = false;
const pendingFemaleSpeech = [];
function speechVoiceTag(voice) {
  return `${voice && voice.name || ""} ${voice && voice.voiceURI || ""}`.toLowerCase();
}
function isFemaleSpeechVoice(voice) {
  if (!isLocalSpeechVoice(voice)) return false;
  if (typeof voice.lang !== "string" || !/^en\b/i.test(voice.lang)) return false;
  const tag = speechVoiceTag(voice);
  if (/female/i.test(tag)) return true;
  if (MALE_VOICE_RE.test(tag)) return false;
  return FEMALE_VOICE_NAMES.some(n => tag.includes(n));
}
function speechVoiceKey(voice) {
  return `${voice.voiceURI || ""}|${voice.name || ""}`;
}
function speechVoicesList(synth) {
  if (!synth || typeof synth.getVoices !== "function") return [];
  const voices = synth.getVoices();
  return Array.isArray(voices) ? voices : [];
}
function ensureSpeechVoicesListener(synth) {
  if (speechVoicesListenerAdded || !synth) return;
  speechVoicesListenerAdded = true;
  const onChange = () => {
    const waiting = pendingFemaleSpeech.splice(0, pendingFemaleSpeech.length);
    for (const fn of waiting) {
      try { fn(); } catch { /* ignore */ }
    }
  };
  try {
    if (typeof synth.addEventListener === "function") synth.addEventListener("voiceschanged", onChange);
    else if ("onvoiceschanged" in synth) synth.onvoiceschanged = onChange;
  } catch { /* ignore */ }
}
function pickLocalSpeechVoice(synth) {
  const voices = speechVoicesList(synth);
  if (voices.length === 0) return null;
  if (lockedFemaleVoiceKey) {
    const locked = voices.find(v => speechVoiceKey(v) === lockedFemaleVoiceKey);
    if (locked && isFemaleSpeechVoice(locked)) return locked;
  }
  const females = voices.filter(isFemaleSpeechVoice);
  if (females.length === 0) return null;
  let chosen = null;
  for (const n of FEMALE_VOICE_NAMES) {
    chosen = females.find(v => speechVoiceTag(v).includes(n));
    if (chosen) break;
  }
  if (!chosen) chosen = females.find(v => isPreferredLocalSpeechVoice(v)) || females[0];
  lockedFemaleVoiceKey = speechVoiceKey(chosen);
  return chosen;
}
window.isLocalSpeechVoice = isLocalSpeechVoice;
window.pickLocalSpeechVoice = pickLocalSpeechVoice;

const BUILTIN_VOICE_CLIPS = Object.freeze([
  ["the clock is gone", "clips/what-eng-classroom-01-the-clock-is-gone.opus"],
  ["the lamp is yellow", "clips/what-eng-classroom-02-the-lamp-is-yellow.opus"],
  ["the books are red", "clips/what-eng-classroom-03-the-books-are-red.opus"],
  ["the apple is smaller", "clips/what-eng-classroom-04-the-apple-is-smaller.opus"],
  ["there is an extra paint palette", "clips/what-eng-classroom-05-there-is-an-extra-paint-palette.opus"],
  ["there is an extra bread", "clips/what-eng-bakery-01-there-is-an-extra-bread.opus"],
  ["the croissant is gone", "clips/what-eng-bakery-02-the-croissant-is-gone.opus"],
  ["the cake is chocolate", "clips/what-eng-bakery-03-the-cake-is-chocolate.opus"],
  ["the pie has blueberry filling", "clips/what-eng-bakery-04-the-pie-has-blueberry-filling.opus"],
  ["the pretzel is smaller", "clips/what-eng-bakery-05-the-pretzel-is-smaller.opus"],
  ["the campfire is smaller", "clips/what-eng-campsite-01-the-campfire-is-smaller.opus"],
  ["there is an extra owl", "clips/what-eng-campsite-02-there-is-an-extra-owl.opus"],
  ["the tent is gone", "clips/what-eng-campsite-03-the-tent-is-gone.opus"],
  ["the sleeping bag is green", "clips/what-eng-campsite-04-the-sleeping-bag-is-green.opus"],
  ["the kettle is brown", "clips/what-eng-campsite-05-the-kettle-is-brown.opus"],
  ["the chick is smaller", "clips/what-eng-farm-01-the-chick-is-smaller.opus"],
  ["the horse is gone", "clips/what-eng-farm-02-the-horse-is-gone.opus"],
  ["there is an extra sheep", "clips/what-eng-farm-03-there-is-an-extra-sheep.opus"],
  ["the hen is white", "clips/what-eng-farm-04-the-hen-is-white.opus"],
  ["the apple crate is green", "clips/what-eng-farm-05-the-apple-crate-is-green.opus"],
  ["the butterfly is smaller", "clips/what-eng-garden-01-the-butterfly-is-smaller.opus"],
  ["the sunflower has white petals", "clips/what-eng-garden-02-the-sunflower-has-white-petals.opus"],
  ["the watering can is green", "clips/what-eng-garden-03-the-watering-can-is-green.opus"],
  ["the snail is gone", "clips/what-eng-garden-04-the-snail-is-gone.opus"],
  ["there is an extra birdhouse", "clips/what-eng-garden-05-there-is-an-extra-birdhouse.opus"],
  ["the carriage is green", "clips/what-eng-trainstation-01-the-carriage-is-green.opus"],
  ["the suitcase is gone", "clips/what-eng-trainstation-02-the-suitcase-is-gone.opus"],
  ["the bench is red", "clips/what-eng-trainstation-03-the-bench-is-red.opus"],
  ["the luggage trolley is smaller", "clips/what-eng-trainstation-04-the-luggage-trolley-is-smaller.opus"],
  ["there is an extra pigeon", "clips/what-eng-trainstation-05-there-is-an-extra-pigeon.opus"],
  ["the sled is green", "clips/what-eng-snowtown-01-the-sled-is-green.opus"],
  ["the snowman is smaller", "clips/what-eng-snowtown-02-the-snowman-is-smaller.opus"],
  ["there is an extra street lamp", "clips/what-eng-snowtown-03-there-is-an-extra-street-lamp.opus"],
  ["the polar bear is gone", "clips/what-eng-snowtown-04-the-polar-bear-is-gone.opus"],
  ["there is only one mitten", "clips/what-eng-snowtown-05-there-is-only-one-mitten.opus"],
  ["the elephant is smaller", "clips/what-eng-zoo-01-the-elephant-is-smaller.opus"],
  ["the zebra has brown stripes", "clips/what-eng-zoo-02-the-zebra-has-brown-stripes.opus"],
  ["the lion is white", "clips/what-eng-zoo-03-the-lion-is-white.opus"],
  ["the monkey is gone", "clips/what-eng-zoo-04-the-monkey-is-gone.opus"],
  ["there is an extra hippo", "clips/what-eng-zoo-05-there-is-an-extra-hippo.opus"],
  ["the teapot is green", "clips/what-eng-kitchen-01-the-teapot-is-green.opus"],
  ["the mixing bowl is smaller", "clips/what-eng-kitchen-02-the-mixing-bowl-is-smaller.opus"],
  ["there is an extra cooking pot", "clips/what-eng-kitchen-03-there-is-an-extra-cooking-pot.opus"],
  ["the bananas is gone", "clips/what-eng-kitchen-04-the-bananas-is-gone.opus"],
  ["the jug has a yellow label", "clips/what-eng-kitchen-05-the-jug-has-a-yellow-label.opus"],
  ["the swing is gone", "clips/what-eng-playground-01-the-swing-is-gone.opus"],
  ["the seesaw is red", "clips/what-eng-playground-02-the-seesaw-is-red.opus"],
  ["the roundabout is green", "clips/what-eng-playground-03-the-roundabout-is-green.opus"],
  ["there is an extra scooter", "clips/what-eng-playground-04-there-is-an-extra-scooter.opus"],
  ["the beach ball is smaller", "clips/what-eng-playground-05-the-beach-ball-is-smaller.opus"],
  ["the sea turtle is smaller", "clips/what-eng-underwater-01-the-sea-turtle-is-smaller.opus"],
  ["the octopus is purple", "clips/what-eng-underwater-02-the-octopus-is-purple.opus"],
  ["the seahorse is yellow", "clips/what-eng-underwater-03-the-seahorse-is-yellow.opus"],
  ["there is an extra crab", "clips/what-eng-underwater-04-there-is-an-extra-crab.opus"],
  ["the treasure chest is gone", "clips/what-eng-underwater-05-the-treasure-chest-is-gone.opus"],
  ["the planet is red", "clips/what-eng-space-01-the-planet-is-red.opus"],
  ["the flying saucer is gone", "clips/what-eng-space-02-the-flying-saucer-is-gone.opus"],
  ["the star is smaller", "clips/what-eng-space-03-the-star-is-smaller.opus"],
  ["the satellite is yellow", "clips/what-eng-space-04-the-satellite-is-yellow.opus"],
  ["there is an extra robot", "clips/what-eng-space-05-there-is-an-extra-robot.opus"],
  ["the middle book is red", "clips/what-eng-library-01-the-middle-book-is-red.opus"],
  ["the owl toy is smaller", "clips/what-eng-library-02-the-owl-toy-is-smaller.opus"],
  ["the potted plant is gone", "clips/what-eng-library-03-the-potted-plant-is-gone.opus"],
  ["the armchair is green", "clips/what-eng-library-04-the-armchair-is-green.opus"],
  ["there is an extra step ladder", "clips/what-eng-library-05-there-is-an-extra-step-ladder.opus"],
  ["the present is green", "clips/what-eng-birthday-01-the-present-is-green.opus"],
  ["the cupcake is smaller", "clips/what-eng-birthday-02-the-cupcake-is-smaller.opus"],
  ["there is an extra jelly", "clips/what-eng-birthday-03-there-is-an-extra-jelly.opus"],
  ["one balloon is purple", "clips/what-eng-birthday-04-one-balloon-is-purple.opus"],
  ["the party hat is gone", "clips/what-eng-birthday-05-the-party-hat-is-gone.opus"],
  ["the umbrella is yellow", "clips/what-eng-rainystreet-01-the-umbrella-is-yellow.opus"],
  ["the duck is smaller", "clips/what-eng-rainystreet-02-the-duck-is-smaller.opus"],
  ["the red car is gone", "clips/what-eng-rainystreet-03-the-red-car-is-gone.opus"],
  ["the post box is red", "clips/what-eng-rainystreet-04-the-post-box-is-red.opus"],
  ["there is an extra frog", "clips/what-eng-rainystreet-05-there-is-an-extra-frog.opus"],
  ["the dinosaur is yellow", "clips/what-eng-toys-01-the-dinosaur-is-yellow.opus"],
  ["the rubber duck is gone", "clips/what-eng-toys-02-the-rubber-duck-is-gone.opus"],
  ["there is an extra teddy bear", "clips/what-eng-toys-03-there-is-an-extra-teddy-bear.opus"],
  ["the ring tower is red", "clips/what-eng-toys-04-the-ring-tower-is-red.opus"],
  ["the toy car is smaller", "clips/what-eng-toys-05-the-toy-car-is-smaller.opus"],
  ["the watermelon is smaller", "clips/what-eng-market-01-the-watermelon-is-smaller.opus"],
  ["the tomatoes are yellow", "clips/what-eng-market-02-the-tomatoes-are-yellow.opus"],
  ["the sunflowers are gone", "clips/what-eng-market-03-the-sunflowers-are-gone.opus"],
  ["the pumpkins are white", "clips/what-eng-market-04-the-pumpkins-are-white.opus"],
  ["there is an extra wheelbarrow", "clips/what-eng-market-05-there-is-an-extra-wheelbarrow.opus"],
  ["the balloon has red stripes", "clips/what-eng-park-01-the-balloon-has-red-stripes.opus"],
  ["the kite is smaller", "clips/what-eng-park-02-the-kite-is-smaller.opus"],
  ["the tree is gone", "clips/what-eng-park-03-the-tree-is-gone.opus"],
  ["the puppy is white", "clips/what-eng-park-04-the-puppy-is-white.opus"],
  ["there is an extra squirrel", "clips/what-eng-park-05-there-is-an-extra-squirrel.opus"],
  ["the sailboat is gone", "clips/what-eng-beach-01-the-sailboat-is-gone.opus"],
  ["the bucket is red", "clips/what-eng-beach-02-the-bucket-is-red.opus"],
  ["there is an extra beach ball", "clips/what-eng-beach-03-there-is-an-extra-beach-ball.opus"],
  ["the crab is smaller", "clips/what-eng-beach-04-the-crab-is-smaller.opus"],
  ["the starfish is purple", "clips/what-eng-beach-05-the-starfish-is-purple.opus"],
  ["the helmet is red", "clips/what-eng-firestation-01-the-helmet-is-red.opus"],
  ["the hose is yellow", "clips/what-eng-firestation-02-the-hose-is-yellow.opus"],
  ["the fire extinguisher is smaller", "clips/what-eng-firestation-03-the-fire-extinguisher-is-smaller.opus"],
  ["the fire hydrant is gone", "clips/what-eng-firestation-04-the-fire-hydrant-is-gone.opus"],
  ["there is an extra spotty dog", "clips/what-eng-firestation-05-there-is-an-extra-spotty-dog.opus"],
  ["the desk lamp is green", "clips/what-eng-bedroom-01-the-desk-lamp-is-green.opus"],
  ["the toy robot is smaller", "clips/what-eng-bedroom-02-the-toy-robot-is-smaller.opus"],
  ["the pillow has green stripes", "clips/what-eng-bedroom-03-the-pillow-has-green-stripes.opus"],
  ["the slippers are gone", "clips/what-eng-bedroom-04-the-slippers-are-gone.opus"],
  ["there is an extra backpack", "clips/what-eng-bedroom-05-there-is-an-extra-backpack.opus"],
  ["the birdcage is green", "clips/what-eng-petshop-01-the-birdcage-is-green.opus"],
  ["the hamster cage is smaller", "clips/what-eng-petshop-02-the-hamster-cage-is-smaller.opus"],
  ["the parrot is green", "clips/what-eng-petshop-03-the-parrot-is-green.opus"],
  ["the puppy is gone", "clips/what-eng-petshop-04-the-puppy-is-gone.opus"],
  ["there is an extra bunny", "clips/what-eng-petshop-05-there-is-an-extra-bunny.opus"],
  ["Play with a grown-up", "clips/ui-duel-play-with-a-grown-up.opus"],
  ["No timer", "clips/ui-untimed-no-timer.opus"],
  ["Timer", "clips/ui-timed-timer.opus"],
  ["You found Pip", "clips/ui-pip-you-found-pip.opus"],
  ["Ask a grown-up to unlock more pictures!", "clips/ui-free-limit-ask-a-grown-up.opus"]
]);

const voiceClipExactMap = new Map();
const voiceClipLowerMap = new Map();

function normalizeClipPath(file) {
  const cleanFile = typeof file === "string" ? file.trim() : "";
  if (!cleanFile || cleanFile.startsWith("blob:")) return "";
  if (cleanFile.startsWith("./voice/")) return cleanFile;
  if (cleanFile.startsWith("voice/")) return `./${cleanFile}`;
  return `./voice/${cleanFile.replace(/^\.?\//, "")}`;
}

function registerVoiceClipEntry(text, file) {
  const cleanText = typeof text === "string" ? text.trim() : "";
  const url = normalizeClipPath(file);
  if (!cleanText || !url) return;
  voiceClipExactMap.set(cleanText, url);
  voiceClipLowerMap.set(cleanText.toLowerCase(), url);
  const cap = cleanText.charAt(0).toUpperCase() + cleanText.slice(1);
  if (!voiceClipExactMap.has(cap)) {
    voiceClipExactMap.set(cap, url);
  }
}

for (const [phrase, relFile] of BUILTIN_VOICE_CLIPS) {
  registerVoiceClipEntry(phrase, relFile);
}

let voiceManifestLoaded = false;
let foundAllVoiceClips = [];
const coachVoiceClips = { mid: [], low: [], miss: [] };
const voiceManifestByFile = new Map();
const sessionThemeClipPlayed = new Set();

async function loadVoiceManifest() {
  if (typeof window === "undefined" || typeof window.fetch !== "function") return;
  try {
    const res = await window.fetch("./voice/manifest.json", { credentials: "same-origin" });
    if (!res || !res.ok) return;
    const data = await res.json();
    if (data && Array.isArray(data.clips)) {
      const nextFoundAll = [];
      const nextCoach = { mid: [], low: [], miss: [] };
      const nextByFile = new Map();
      for (const item of data.clips) {
        if (item && typeof item.file === "string") {
          const url = normalizeClipPath(item.file);
          const normKey = item.file.trim().replace(/^\.?\//, "").replace(/^voice\//, "");
          if (normKey && url) {
            nextByFile.set(normKey, {
              url,
              text: typeof item.text === "string" ? item.text.trim() : ""
            });
          }
        }
        if (item && typeof item.text === "string" && typeof item.file === "string") {
          registerVoiceClipEntry(item.text, item.file);
          const url = normalizeClipPath(item.file);
          const cleanText = item.text.trim();
          const variant = Number.isFinite(Number(item.variant)) ? Number(item.variant) : 1;
          if (item.kind === "found-all" && url) {
            nextFoundAll.push({ text: cleanText, url, variant });
          } else if (
            item.kind === "coach" &&
            url &&
            typeof item.role === "string" &&
            Object.prototype.hasOwnProperty.call(nextCoach, item.role)
          ) {
            nextCoach[item.role].push({ text: cleanText, url, variant, role: item.role });
          }
        }
      }
      nextFoundAll.sort((a, b) => a.variant - b.variant);
      nextCoach.mid.sort((a, b) => a.variant - b.variant);
      nextCoach.low.sort((a, b) => a.variant - b.variant);
      nextCoach.miss.sort((a, b) => a.variant - b.variant);
      foundAllVoiceClips = nextFoundAll;
      coachVoiceClips.mid = nextCoach.mid;
      coachVoiceClips.low = nextCoach.low;
      coachVoiceClips.miss = nextCoach.miss;
      voiceManifestByFile.clear();
      for (const [k, v] of nextByFile.entries()) {
        voiceManifestByFile.set(k, v);
      }
      voiceManifestLoaded = true;
    }
  } catch {
    /* built-in manifest map already active */
  }
}
void loadVoiceManifest();

function resolveVoiceClipUrl(text) {
  const clean = typeof text === "string" ? text.trim() : "";
  if (!clean) return null;
  return voiceClipExactMap.get(clean) || voiceClipLowerMap.get(clean.toLowerCase()) || null;
}

let activeFindUtterance = null;
let activeFindAudio = null;
let activeVoiceKind = null;
let queuedVoiceEntries = [];
let voiceSequenceGen = 0;
let lastVoicePlayback = null;
const POST_CLEAR_SPEECH_VIEWS = Object.freeze(["betweenView", "resultView", "stickerBookView"]);

function isVoiceActive() {
  return Boolean(activeFindAudio || activeFindUtterance);
}

function recordLastVoicePlayback(info) {
  lastVoicePlayback = info;
  if (typeof state !== "undefined" && state) {
    state.lastVoicePlayback = info;
  }
  if (typeof document !== "undefined" && document.body) {
    document.body.setAttribute("data-v147b-voice-mode", info ? info.mode : "");
    document.body.setAttribute("data-v147b-voice-src", info && info.src ? info.src : "");
    document.body.setAttribute("data-v147b-voice-text", info && info.text ? info.text : "");
  }
}

function stopActiveFindAudio() {
  const audio = activeFindAudio;
  activeFindAudio = null;
  if (!audio) return;
  audio._v147bCancelled = true;
  try {
    if (typeof audio.pause === "function") {
      audio.pause();
    }
    audio.currentTime = 0;
  } catch {
    /* degrade silently */
  }
}

function stopCurrentVoicePlaybackOnly() {
  stopActiveFindAudio();
  activeFindUtterance = null;
  activeVoiceKind = null;
  try {
    const synth = typeof window !== "undefined" ? window.speechSynthesis : null;
    if (synth && typeof synth.cancel === "function") {
      synth.cancel();
    }
  } catch {
    /* degrade silently */
  }
}

function cancelFindSpeech() {
  voiceSequenceGen += 1;
  const dropped = queuedVoiceEntries.splice(0, queuedVoiceEntries.length);
  stopCurrentVoicePlaybackOnly();
  if (typeof state !== "undefined" && state) {
    state.lastFindSpeechInFlight = false;
    state.deferCancelUntilSpeechEnd = false;
  }
  for (const item of dropped) {
    if (item && typeof item.onCancel === "function") {
      try {
        item.onCancel();
      } catch {
        /* ignore */
      }
    }
  }
}

function handleVoiceEntryFinished(gen, entry, didPlay) {
  if (gen !== voiceSequenceGen) return;
  if (entry && typeof entry.onDone === "function") {
    try {
      entry.onDone(didPlay);
    } catch {
      /* ignore */
    }
  }
  while (queuedVoiceEntries.length > 0 && gen === voiceSequenceGen) {
    const next = queuedVoiceEntries.shift();
    if (!next) continue;
    if (typeof next.shouldStart === "function" && !next.shouldStart()) {
      if (typeof next.onDone === "function") {
        try { next.onDone(false); } catch { /* ignore */ }
      }
      continue;
    }
    if (!isVoiceEnabled()) {
      if (typeof next.onDone === "function") {
        try { next.onDone(false); } catch { /* ignore */ }
      }
      continue;
    }
    if (startVoiceEntryNow(next, gen)) {
      return;
    }
  }
  if (gen !== voiceSequenceGen || isVoiceActive()) return;
  if (typeof state !== "undefined" && state && state.run && state.run.coachLowPending) {
    if (maybeTriggerCoachLow(state.run)) return;
  }
  const shouldCancelNow = Boolean(
    typeof state !== "undefined" &&
    state &&
    (state.deferCancelUntilSpeechEnd || (state.lastFindSpeechInFlight && state.view !== "gameView"))
  );
  if (typeof state !== "undefined" && state) {
    state.lastFindSpeechInFlight = false;
    state.deferCancelUntilSpeechEnd = false;
  }
  if (shouldCancelNow) {
    stopCurrentVoicePlaybackOnly();
  }
}

function speakWithWebSpeech(clean, options = {}) {
  if (!clean || !isVoiceEnabled()) return false;
  const gen = Number.isInteger(options.gen) ? options.gen : voiceSequenceGen;
  const entry = options.entry || null;
  const kind = options.kind || (entry && entry.kind) || "find";
  try {
    const synth = typeof window !== "undefined" ? window.speechSynthesis : null;
    if (!synth || typeof synth.speak !== "function") return false;
    ensureSpeechVoicesListener(synth);
    const voicesNow = speechVoicesList(synth);
    if (voicesNow.length === 0 && !options.voicesWaited) {
      // Voice list not loaded yet: wait for voiceschanged (max 3 s), else stay silent.
      pendingFemaleSpeech.push(() => {
        if (gen !== voiceSequenceGen || !isVoiceEnabled()) { handleVoiceEntryFinished(gen, entry, false); return; }
        if (!speakWithWebSpeech(clean, { kind, gen, entry, voicesWaited: true })) handleVoiceEntryFinished(gen, entry, false);
      });
      setTimeout(() => {
        if (pendingFemaleSpeech.length === 0) return;
        const waiting = pendingFemaleSpeech.splice(0, pendingFemaleSpeech.length);
        for (const fn of waiting) {
          try { fn(); } catch { /* ignore */ }
        }
      }, 3000);
      return true;
    }
    const chosenVoice = pickLocalSpeechVoice(synth);
    if (!chosenVoice) return false; // no female voice: stay silent rather than use a male/default voice
    if (typeof synth.cancel === "function") {
      synth.cancel();
    }
    let utterance;
    if (typeof window.SpeechSynthesisUtterance === "function") {
      utterance = new window.SpeechSynthesisUtterance(clean);
    } else {
      utterance = { text: clean, lang: "en-US" };
    }
    if (chosenVoice) {
      try {
        utterance.voice = chosenVoice;
      } catch {
        try {
          Object.defineProperty(utterance, "voice", { value: chosenVoice, configurable: true });
        } catch {
          /* ignore */
        }
      }
      if (typeof chosenVoice.lang === "string" && chosenVoice.lang) {
        try {
          utterance.lang = chosenVoice.lang;
        } catch {
          /* ignore */
        }
      }
    }
    utterance.rate = 0.98;
    utterance.pitch = 1.0;
    activeFindUtterance = utterance;
    activeVoiceKind = kind;
    if (typeof state !== "undefined" && state) {
      state.deferCancelUntilSpeechEnd = false;
    }
    recordLastVoicePlayback({
      mode: "webspeech",
      text: clean,
      src: "",
      kind,
      voiceName: chosenVoice ? (chosenVoice.name || chosenVoice.voiceURI || "") : "",
      at: Date.now()
    });
    const onUtteranceEnd = () => {
      if (activeFindUtterance !== utterance) return;
      activeFindUtterance = null;
      activeVoiceKind = null;
      handleVoiceEntryFinished(gen, entry, true);
    };
    try {
      utterance.onend = onUtteranceEnd;
      utterance.onerror = onUtteranceEnd;
      if (typeof utterance.addEventListener === "function") {
        utterance.addEventListener("end", onUtteranceEnd, { once: true });
        utterance.addEventListener("error", onUtteranceEnd, { once: true });
      }
    } catch {
      /* ignore */
    }
    synth.speak(utterance);
    return true;
  } catch {
    return false;
  }
}

function startVoiceEntryNow(entry, gen) {
  if (!entry || gen !== voiceSequenceGen || !isVoiceEnabled()) {
    if (entry && typeof entry.onDone === "function") {
      try { entry.onDone(false); } catch { /* ignore */ }
    }
    return false;
  }
  const clean = typeof entry.text === "string" ? entry.text.trim() : "";
  const clipUrl = entry.clipUrl !== undefined ? entry.clipUrl : resolveVoiceClipUrl(clean);
  const allowWebSpeech = entry.allowWebSpeech !== false;
  const kind = entry.kind || "find";

  if (clipUrl && !clipUrl.startsWith("blob:") && typeof window !== "undefined" && typeof window.Audio === "function") {
    try {
      const audio = new window.Audio(clipUrl);
      audio.preload = "auto";
      activeFindAudio = audio;
      activeVoiceKind = kind;
      recordLastVoicePlayback({
        mode: "clip",
        text: clean,
        src: clipUrl,
        kind,
        voiceName: "Kokoro-82M af_heart",
        at: Date.now()
      });

      const onAudioEnd = () => {
        if (activeFindAudio !== audio) return;
        activeFindAudio = null;
        activeVoiceKind = null;
        handleVoiceEntryFinished(gen, entry, true);
      };

      let fallbackTriggered = false;
      const onAudioError = () => {
        if (fallbackTriggered || audio._v147bCancelled) return;
        fallbackTriggered = true;
        if (activeFindAudio === audio) {
          activeFindAudio = null;
          activeVoiceKind = null;
        }
        if (gen !== voiceSequenceGen || !isVoiceEnabled()) return;
        if (allowWebSpeech && clean) {
          const didFallback = speakWithWebSpeech(clean, { kind, gen, entry });
          if (didFallback) return;
        }
        handleVoiceEntryFinished(gen, entry, false);
      };

      try {
        audio.onended = onAudioEnd;
        audio.onerror = onAudioError;
        if (typeof audio.addEventListener === "function") {
          audio.addEventListener("ended", onAudioEnd, { once: true });
          audio.addEventListener("error", onAudioError, { once: true });
        }
      } catch {
        /* ignore */
      }

      const playRes = audio.play();
      if (playRes && typeof playRes.catch === "function") {
        playRes.catch(() => {
          onAudioError();
        });
      }
      return true;
    } catch {
      if (activeFindAudio) {
        activeFindAudio = null;
        activeVoiceKind = null;
      }
      if (allowWebSpeech && clean) {
        const didFallback = speakWithWebSpeech(clean, { kind, gen, entry });
        if (didFallback) return true;
      }
      if (typeof entry.onDone === "function") {
        try { entry.onDone(false); } catch { /* ignore */ }
      }
      return false;
    }
  }

  if (allowWebSpeech && clean) {
    const didSpeak = speakWithWebSpeech(clean, { kind, gen, entry });
    if (didSpeak) return true;
  }
  if (typeof entry.onDone === "function") {
    try { entry.onDone(false); } catch { /* ignore */ }
  }
  return false;
}

function queueVoiceLine(entry) {
  if (!entry || !isVoiceEnabled()) {
    if (entry && typeof entry.onDone === "function") {
      try { entry.onDone(false); } catch { /* ignore */ }
    }
    return false;
  }
  if (isVoiceActive()) {
    queuedVoiceEntries.push(entry);
    return true;
  }
  if (typeof entry.shouldStart === "function" && !entry.shouldStart()) {
    if (typeof entry.onDone === "function") {
      try { entry.onDone(false); } catch { /* ignore */ }
    }
    return false;
  }
  return startVoiceEntryNow(entry, voiceSequenceGen);
}

function pickCoachClip(run, role) {
  const clips = coachVoiceClips[role];
  if (!Array.isArray(clips) || clips.length === 0) return null;
  if (role === "low") {
    const count = run.coachLowCount || 0;
    // Innovator rule (review md5 c0614f25): low-1 only when the trigger fires with >=12 s left; else low-2/low-3.
    const skipLow1 = run.timeRemaining < 12 && clips.length > 1;
    const idx = skipLow1
      ? 1 + (count % (clips.length - 1))
      : (count === 0
          ? 0
          : (clips.length > 1 ? 1 + ((count - 1) % (clips.length - 1)) : 0));
    run.coachLowCount = count + 1;
    return clips[idx];
  }
  if (role === "mid") {
    const count = run.coachMidCount || 0;
    const idx = count % clips.length;
    run.coachMidCount = count + 1;
    return clips[idx];
  }
  if (role === "miss") {
    const count = run.coachMissCount || 0;
    const idx = count % clips.length;
    run.coachMissCount = count + 1;
    return clips[idx];
  }
  return null;
}

function maybeTriggerCoachLow(run) {
  if (!run || state.run !== run || run.finalized) return false;
  if (run.mode !== "timed" || run.kind === "duel") return false;
  if (run.phase !== "playing" || run.coachLowSpoken) return false;
  if (!isVoiceEnabled()) return false;
  const totalDiffs = run.list[run.levelIndex]?.differences?.length || 0;
  if (run.found.size >= totalDiffs) return false;
  const lowThreshold = Math.min(15, Math.max(8, 0.25 * run.timeLimit));
  if (run.timeRemaining > lowThreshold) return false;
  if (run.timeRemaining <= 2.5) {
    run.coachLowPending = false;
    return false;
  }
  if (coachVoiceClips.low.length === 0) return false;
  if (isVoiceActive() || queuedVoiceEntries.length > 0) {
    run.coachLowPending = true;
    return false;
  }
  const clip = pickCoachClip(run, "low");
  if (!clip) return false;
  run.coachLowSpoken = true;
  run.coachLowPending = false;
  return startVoiceEntryNow({
    text: clip.text,
    clipUrl: clip.url,
    kind: "coach",
    allowWebSpeech: false
  }, voiceSequenceGen);
}

function maybeQueueCoachMid(run) {
  if (!run || state.run !== run || run.finalized) return false;
  if (run.kind === "duel" || run.phase !== "playing" || run.coachMidSpoken) return false;
  if (!isVoiceEnabled() || coachVoiceClips.mid.length === 0) return false;
  const clip = pickCoachClip(run, "mid");
  if (!clip) return false;
  run.coachMidSpoken = true;
  return queueVoiceLine({
    text: clip.text,
    clipUrl: clip.url,
    kind: "coach",
    allowWebSpeech: false,
    shouldStart: () => state.run === run && !run.finalized && run.phase === "playing" && run.kind !== "duel"
  });
}

function maybeTriggerCoachMiss(run) {
  if (!run || state.run !== run || run.finalized) return false;
  if (run.kind === "duel" || run.phase !== "playing" || run.coachMissSpoken) return false;
  if (run.mode === "timed" && run.timeRemaining <= 0) return false;
  if (!isVoiceEnabled() || coachVoiceClips.miss.length === 0) return false;
  if (isVoiceActive() || queuedVoiceEntries.length > 0) return false;
  const clip = pickCoachClip(run, "miss");
  if (!clip) return false;
  run.coachMissSpoken = true;
  return startVoiceEntryNow({
    text: clip.text,
    clipUrl: clip.url,
    kind: "coach",
    allowWebSpeech: false
  }, voiceSequenceGen);
}

function maybePlayThemeCoachClip(run, puzzle) {
  if (!run || !puzzle || state.run !== run || run.finalized || run.phase !== "playing") return false;
  if (run.kind === "duel" || !isVoiceEnabled()) return false;
  const setId = run.setIndex;
  if (!Number.isInteger(setId) || setId < 1 || setId > 4) return false;
  const clipKey = run.setTheme === "up-high"
    ? "clips/coach-theme-up-high.opus"
    : run.setTheme === "sneaky"
      ? "clips/coach-theme-sneaky.opus"
      : "";
  if (!clipKey) return false;
  const manifestEntry = voiceManifestByFile.get(clipKey);
  if (!manifestEntry || !manifestEntry.url) return false;
  const baseId = puzzle.mirrorOf || puzzle.id;
  const doneMask = Number.isInteger(state.counters?.setsDone?.[baseId])
    ? state.counters.setsDone[baseId]
    : 0;
  if ((doneMask & (1 << setId)) !== 0) return false;
  const sessionKey = `${baseId}:${setId}`;
  if (!run.testPlay) {
    if (sessionThemeClipPlayed.has(sessionKey)) return false;
    sessionThemeClipPlayed.add(sessionKey);
  }
  return queueVoiceLine({
    text: manifestEntry.text || "",
    clipUrl: manifestEntry.url,
    kind: "coach",
    allowWebSpeech: false,
    shouldStart: () => state.run === run && !run.finalized && run.phase === "playing" && run.kind !== "duel"
  });
}

function speakFindWhat(text) {
  const clean = typeof text === "string" ? text.trim() : "";
  if (!clean || !isVoiceEnabled()) return false;

  // Cancel any in-flight clip, queued line, or utterance before starting the next line
  voiceSequenceGen += 1;
  queuedVoiceEntries.length = 0;
  stopCurrentVoicePlaybackOnly();
  if (typeof state !== "undefined" && state) {
    state.deferCancelUntilSpeechEnd = false;
  }
  return startVoiceEntryNow({
    text: clean,
    kind: "find",
    allowWebSpeech: true
  }, voiceSequenceGen);
}
window.speakFindWhat = speakFindWhat;
window.cancelFindSpeech = cancelFindSpeech;
window.v147bVoice = {
  resolveClipUrl: resolveVoiceClipUrl,
  getActiveAudio: () => activeFindAudio,
  getActiveUtterance: () => activeFindUtterance,
  getActiveKind: () => activeVoiceKind,
  getLastPlayback: () => lastVoicePlayback,
  isManifestLoaded: () => voiceManifestLoaded,
  getClipCount: () => voiceClipLowerMap.size,
  getFoundAllClips: () => foundAllVoiceClips.slice(),
  getCoachClips: () => ({
    mid: coachVoiceClips.mid.slice(),
    low: coachVoiceClips.low.slice(),
    miss: coachVoiceClips.miss.slice()
  }),
  pickVoice: synth => pickLocalSpeechVoice(synth || (typeof window !== "undefined" ? window.speechSynthesis : null))
};

function showView(id) {
  if (id !== "gameView") {
    const keepLastFindSpeech = POST_CLEAR_SPEECH_VIEWS.includes(id) &&
      Boolean(state.lastFindSpeechInFlight || activeFindUtterance || activeFindAudio);
    if (keepLastFindSpeech) {
      state.deferCancelUntilSpeechEnd = true;
    } else {
      cancelFindSpeech();
    }
  }
  for (const name of [
    "homeView", "gameView", "betweenView", "resultView",
    "boardsView", "grownView", "creditsView", "stickerBookView"
  ]) {
    $(name).hidden = name !== id;
  }
  state.view = id;
  if (id !== "gameView") {
    closePlayMore();
    clearDuelTurnOverlay();
  }
  if (id === "betweenView" || id === "resultView") {
    syncTalkAboutItCard(id);
  }
  document.body.classList.toggle("sticker-book-screen", id === "stickerBookView");
  document.body.classList.toggle("playing-screen", id === "gameView");
  document.body.classList.toggle("home-screen", id === "homeView");
  document.body.classList.remove("theme-neutral", "theme-timed", "theme-untimed");
  document.body.classList.add(id === "gameView" || id === "betweenView" || id === "resultView" ?
    (state.run?.mode === "timed" ? "theme-timed" : "theme-untimed") : "theme-neutral");
  if (!(state.run && state.run.testPlay) || !["gameView", "betweenView", "resultView"].includes(id)) {
    delete document.body.dataset.testPlay;
  }
  window.scrollTo({ top: 0, behavior: "instant" });
}

function labelForCategory(id) {
  if (id === "all") return "All";
  if (id === HOME_TOWN_CATEGORY_ID) return "Home & Town";
  if (id === "animals") return "Animals";
  if (id === "sea-sky") return "Sea & Sky";
  if (id === "vehicles-space") return "Vehicles & Space";
  return state.categories.find(cat => cat.id === id)?.label ||
    state.catalogCategories.find(cat => cat.id === id)?.label ||
    "All";
}

function updateHomePlayTileCategories(category = state.selectedCategory) {
  const label = labelForCategory(category);
  const homeDuelBtn = document.querySelector("[data-v144-home-duel]");
  const tiles = [
    [els.modeUntimed, `Play — No timer (${label})`],
    [els.modeTimed, `Play — Timer (${label})`],
    [homeDuelBtn, `Play vs grown-up — Family Duel (${label})`]
  ];
  for (const [tile, ariaLabel] of tiles) {
    if (!tile) continue;
    tile.setAttribute("data-v146-selected-category", category);
    tile.setAttribute("aria-label", ariaLabel);
    if (tile === els.modeUntimed || tile === els.modeTimed) {
      tile.setAttribute("data-v146b-icon-tile", "true");
      const playWord = tile.querySelector(".mode-play-label");
      if (playWord) {
        playWord.setAttribute("aria-hidden", "true");
        playWord.setAttribute("data-v146b-hidden-play-word", "true");
      }
    }
    let badge = tile.querySelector("[data-v146-tile-category]");
    if (!badge) {
      badge = node("span", "v146-tile-category");
      badge.setAttribute("data-v146-tile-category", "true");
    }
    const caption = tile.querySelector(".mode-caption");
    const hiddenMeta = tile.querySelector(".visually-hidden");
    if (caption && caption.parentNode === tile) {
      if (caption.nextSibling !== badge) {
        tile.insertBefore(badge, caption.nextSibling);
      }
    } else if (hiddenMeta && hiddenMeta.parentNode === tile) {
      if (badge.parentNode !== tile) {
        tile.insertBefore(badge, hiddenMeta);
      }
    } else if (badge.parentNode !== tile) {
      tile.append(badge);
    }
    badge.textContent = label;
  }
}

function chooseMode(mode) {
  if (!["untimed", "timed"].includes(mode)) return;
  state.selectedMode = mode;

  for (const [id, value] of [
    ["modeUntimed", "untimed"],
    ["modeTimed", "timed"]
  ]) {
    const selected = mode === value;
    $(id).classList.toggle("is-selected", selected);
    $(id).setAttribute("aria-pressed", String(selected));
  }
  renderTimedBest();
  if (els.playNowButton) els.playNowButton.setAttribute("aria-label", `Play now — ${difficultyName(state.selectedDifficulty)}, ${mode}`);
}

function chooseDifficulty(value) {
  if (!DIFFICULTIES[value]) return;
  state.selectedDifficulty = value;
  if (state.counters) {
    state.counters.difficulty = value;
    persistCounters();
  }
  for (const id of ["easy", "medium", "hard"]) {
    const button = $("difficulty" + id[0].toUpperCase() + id.slice(1));
    button.classList.toggle("is-selected", id === value);
    button.setAttribute("aria-pressed", String(id === value));
  }
  const count = difficultyConfig(value).count;
  els.homeDifferenceCopy.textContent = `Find ${count} differences in every picture.`;
  els.playNowButton.setAttribute("aria-label", `Play now — ${difficultyName(value)}, ${state.selectedMode}`);
  els.tipsDifferenceCount.textContent = `Find all ${count} to finish the level.`;
}

function chooseCategory(category) {
  if (typeof category !== "string" || !category) return;
  const nextCategory = (VALID_CATEGORIES.includes(category) || (!state.catalogLoaded && isWellFormedId(category)))
    ? category
    : "all";

  state.selectedCategory = nextCategory;
  if (state.counters) {
    state.counters.selectedCategory = nextCategory;
    persistCounters();
  }
  if (state.lastHomeDuel && state.lastHomeDuel.puzzle && !matchesSelectedCategory(state.lastHomeDuel.puzzle, nextCategory)) {
    state.lastHomeDuel = null;
  }

  els.categoryChoices.querySelectorAll("button[data-category]")
    .forEach(button => {
      const selected = button.dataset.category === nextCategory;
      button.classList.toggle("is-selected", selected);
      button.setAttribute("aria-pressed", String(selected));
    });

  updateHomePlayTileCategories(nextCategory);

  const count = filteredPuzzles().length;
  els.levelOrderNote.textContent = freeLimitNoteText(count);
  const empty = count === 0 && state.puzzles.length > 0;
  els.playNowButton.disabled = empty;
  if (els.modeUntimed) els.modeUntimed.disabled = empty;
  if (els.modeTimed) els.modeTimed.disabled = empty;
  const homeDuelBtn = document.querySelector("[data-v144-home-duel]");
  if (homeDuelBtn) homeDuelBtn.disabled = empty;
  if (state.puzzles.length > 0 && typeof renderDailyCard === "function") {
    renderDailyCard();
  }
}

function buildCategories() {
  const savedCategory = (state.counters && VALID_CATEGORIES.includes(state.counters.selectedCategory))
    ? state.counters.selectedCategory
    : (VALID_CATEGORIES.includes(state.selectedCategory) ? state.selectedCategory : "all");
  els.categoryChoices.replaceChildren();
  for (const category of [
    { id: "all", label: "All" },
    ...state.categories
  ]) {
    const button = node("button", "category-button", category.label);
    button.type = "button";
    button.dataset.category = category.id;
    if (category.id === HOME_TOWN_CATEGORY_ID) {
      button.setAttribute("data-v145-category", HOME_TOWN_CATEGORY_ID);
    }
    button.addEventListener("click", () => chooseCategory(category.id));
    els.categoryChoices.append(button);
  }
  chooseCategory(savedCategory);
}

function renderTimedBest() {
  if (!els.modeTimed || !state.counters) return;
  const summary = els.modeTimed.querySelector(".choice-description");
  const best = state.counters.timed;
  if (summary) {
    summary.textContent = "Beat the clock";
  }
  let visibleBest = els.modeTimed.querySelector("[data-v145-timed-best]");
  if (!visibleBest) {
    visibleBest = node("span", "v145-timed-best");
    visibleBest.setAttribute("data-v145-timed-best", "true");
  }
  const hiddenMeta = els.modeTimed.querySelector(".visually-hidden");
  if (hiddenMeta && hiddenMeta.parentNode === els.modeTimed) {
    if (visibleBest.nextSibling !== hiddenMeta) {
      els.modeTimed.insertBefore(visibleBest, hiddenMeta);
    }
  } else if (!visibleBest.parentNode) {
    els.modeTimed.append(visibleBest);
  }
  const hasBest = (Number(best.bestLevel) || 0) > 0 || (Number(best.bestScore) || 0) > 0;
  visibleBest.hidden = !hasBest;
  visibleBest.textContent = `Best level ${best.bestLevel} · Best score ${best.bestScore}`;
  if (els.timedStars) els.timedStars.textContent = `${Math.min(50, best.completed * 5)} stars`;
  if (els.untimedStars) els.untimedStars.textContent = `${Math.min(50, state.counters.untimed.completed * 5)} stars`;
}

// v14.20 r1: free tier (Jason, Dec 30 10:35 AM ET). Levels 1-10 of LEVEL_ORDER are free in Timed and Untimed.
// The Daily, Family Duel, Challenge, Studio and grown-up Test play are never gated.
// A valid sd_entitlement_v1 (friend code or paid plan, written only by launch-prep.js on redeem) unlocks every level.
const FREE_LEVEL_COUNT = 10;
const ENTITLEMENT_KEY = "sd_entitlement_v1";
const FREE_LIMIT_LINE = "10 free levels + a new Daily puzzle every day. Family Plus unlocks all levels.";
const FREE_LIMIT_KID_LINE = "Ask a grown-up to unlock more pictures!";

let entitlementRejectedToken = null;
function rejectEntitlementToken(token) {
  entitlementRejectedToken = typeof token === "string" ? token : null;
  document.dispatchEvent(new CustomEvent("sd:entitlement-changed"));
}

function hasFamilyPlus() {
  try {
    const raw = window.localStorage.getItem(ENTITLEMENT_KEY);
    if (!raw) return false;
    const ent = JSON.parse(raw);
    if (!ent || typeof ent.token !== "string" || !ent.token) return false;
    // v14.20 r3 L1: Worker tokens are base64url(payload).base64url(sig); a live-host check-token "invalid" wins for this visit.
    if (!/^[A-Za-z0-9_-]{8,}\.[A-Za-z0-9_-]{16,}$/.test(ent.token)) return false;
    if (entitlementRejectedToken === ent.token) return false;
    if (ent.status && !["active", "trialing", "completed"].includes(ent.status)) return false;
    if (ent.expiresAt !== null && ent.expiresAt !== undefined && ent.expiresAt !== "") {
      let expMs = typeof ent.expiresAt === "number" ? ent.expiresAt : Date.parse(String(ent.expiresAt));
      if (typeof ent.expiresAt === "number" && expMs < 1e12) expMs *= 1000;
      if (Number.isFinite(expMs) && expMs <= Date.now()) return false;
    }
    return true;
  } catch {
    return false;
  }
}

function isFamilyPlusLevel(puzzle) {
  if (!puzzle || puzzle.customStudio === true) return false;
  const idx = LEVEL_ORDER.indexOf(puzzle.mirrorOf || puzzle.id);
  return idx >= FREE_LEVEL_COUNT;
}

function isPlusLocked(puzzle) {
  return isFamilyPlusLevel(puzzle) && !hasFamilyPlus();
}

function freeLimitNoteText(count) {
  return hasFamilyPlus()
    ? `Family Plus is on: all ${count} levels are unlocked.`
    : FREE_LIMIT_LINE;
}

// Play now / Timed / Untimed series draw only from free levels until Family Plus is on.
// A category with no free levels keeps its list, so the run start shows the Pip screen instead.
function freeTierSeriesList(list, isSeries) {
  if (!isSeries || !Array.isArray(list) || hasFamilyPlus()) return list;
  const free = list.filter(p => !isPlusLocked(p));
  return free.length ? free : list;
}

function showFreeLimit(puzzle, opts = {}) {
  if (typeof window.sdShowFreeLimit === "function") {
    const idx = puzzle ? LEVEL_ORDER.indexOf(puzzle.mirrorOf || puzzle.id) : -1;
    window.sdShowFreeLimit({ level: idx >= 0 ? idx + 1 : null, title: puzzle?.title || "", fromPicker: opts.fromPicker === true });
  }
}

// v14.20 r2 F2: today's Daily (for any category chip) stays free in every mode.
function isTodaysDailyPuzzle(puzzle) {
  if (!puzzle) return false;
  const baseId = puzzle.mirrorOf || puzzle.id;
  const today = dateKey();
  for (const cat of VALID_CATEGORIES) {
    const d = dailyPuzzle(today, cat);
    if (d && (d.mirrorOf || d.id) === baseId) return true;
  }
  return false;
}

function openGrownPlans() {
  cancelFindSpeech();
  if (state.view !== "grownView" && state.view !== "creditsView") {
    state.returnViewAfterGrown = state.view;
  }
  requireGrown(() => {
    renderGrownArea();
    showView("grownView");
    document.dispatchEvent(new CustomEvent("sd:open-plans"));
  });
}

window.sdFreeTier = Object.freeze({
  FREE_LEVEL_COUNT,
  FREE_LIMIT_LINE,
  FREE_LIMIT_KID_LINE,
  hasFamilyPlus,
  isPlusLocked,
  rejectEntitlementToken,
  isUpgradedPastFree: () => Boolean(state.counters && Array.isArray(state.counters.clearedLevels) &&
    state.counters.clearedLevels.some(id => LEVEL_ORDER.indexOf(id) >= FREE_LEVEL_COUNT)),
  openGrownPlans
});

document.addEventListener("sd:entitlement-changed", () => {
  try {
    if (state.puzzles.length) chooseCategory(state.selectedCategory);
    if (els.levelsDialog && els.levelsDialog.open) renderLevelsPicker();
  } catch {
    /* re-render is best effort */
  }
});

function unlockedLevelIndices() {
  const unlocked = new Set([0]);
  if (state.testUnlockEnabled) return new Set(LEVEL_ORDER.map((_, i) => i));
  for (const id of state.counters.clearedLevels) {
    const index = LEVEL_ORDER.indexOf(id);
    if (index >= 0) {
      unlocked.add(index);
      if (index + 1 < LEVEL_ORDER.length) unlocked.add(index + 1);
    }
  }
  if (state.counters && Array.isArray(state.counters.met)) {
    for (const id of state.counters.met) {
      const index = LEVEL_ORDER.indexOf(id);
      if (index >= 0) unlocked.add(index);
    }
  }
  return unlocked;
}

function puzzleCategoryId(puzzle) {
  if (!puzzle) return "all";
  const baseId = puzzle.mirrorOf || puzzle.id;
  const rawCat = puzzle.category || state.puzzles.find(p => p.id === baseId && !p.mirrored)?.category || "all";
  if (rawCat === HOME_TOWN_CATEGORY_ID || (rawCat === "all" && HOME_TOWN_LEVEL_IDS.includes(baseId))) {
    return HOME_TOWN_CATEGORY_ID;
  }
  return rawCat;
}
window.puzzleCategoryId = puzzleCategoryId;

function unlockedFilteredIndices(list = filteredPuzzles()) {
  const unlocked = new Set();
  if (!Array.isArray(list) || !list.length) return unlocked;
  unlocked.add(0);
  if (state.testUnlockEnabled) {
    list.forEach((_, i) => unlocked.add(i));
    return unlocked;
  }
  const globalUnlocked = unlockedLevelIndices();
  const metSet = new Set(
    state.counters && Array.isArray(state.counters.met) ? state.counters.met : []
  );
  list.forEach((p, idx) => {
    const globalIdx = LEVEL_ORDER.indexOf(p.id);
    if (globalUnlocked.has(globalIdx) || metSet.has(p.id)) {
      unlocked.add(idx);
    }
    if (state.counters && Array.isArray(state.counters.clearedLevels) && state.counters.clearedLevels.includes(p.id)) {
      unlocked.add(idx);
      if (idx + 1 < list.length) unlocked.add(idx + 1);
    }
  });
  return unlocked;
}

function ensureLevelsViewerContainer() {
  let viewer = els.levelsDialog.querySelector("[data-v145-levels-viewer]");
  if (!viewer) {
    viewer = node("div", "v145-levels-viewer");
    viewer.setAttribute("data-v145-levels-viewer", "true");
    viewer.hidden = true;
    els.levelsDialog.insertBefore(viewer, els.levelChoices);
  }
  return viewer;
}

function renderLevelViewerPuzzle(index, viewerOptions = {}) {
  const safeIdx = clamp(Number.isInteger(index) ? index : 0, 0, LEVEL_ORDER.length - 1);
  const id = LEVEL_ORDER[safeIdx];
  const puzzle = state.puzzles.find(p => p.id === id && !p.mirrored);
  if (!puzzle) return;

  const catId = puzzleCategoryId(puzzle);
  const catLabel = labelForCategory(catId);
  const allSets = getPuzzleAvailableSets(puzzle);
  const switchedPuzzle = state.viewedPuzzleId !== puzzle.id;

  let chosenSetId = Number.isInteger(viewerOptions.setId)
    ? viewerOptions.setId
    : (switchedPuzzle ? 0 : state.viewerSelectedSetId);
  if (!allSets.some(s => s.id === chosenSetId)) {
    chosenSetId = 0;
  }
  const chosenDifficulty = DIFFICULTIES[viewerOptions.difficulty]
    ? viewerOptions.difficulty
    : (DIFFICULTIES[state.viewerSelectedDifficulty] ? state.viewerSelectedDifficulty : "medium");

  state.viewedLevelIndex = safeIdx;
  state.viewedPuzzleId = puzzle.id;
  state.viewerSelectedSetId = chosenSetId;
  state.viewerSelectedDifficulty = chosenDifficulty;

  const resolvedSet = resolveExplicitPuzzleSet(puzzle, chosenSetId, chosenDifficulty);
  const viewImageB = resolvedSet ? resolvedSet.imageB : puzzle.imageB;
  const diffs = resolvedSet && Array.isArray(resolvedSet.differences)
    ? resolvedSet.differences
    : (Array.isArray(puzzle.differences) ? puzzle.differences : []);

  const viewer = ensureLevelsViewerContainer();
  viewer.hidden = false;
  viewer.setAttribute("data-v145-viewed-puzzle", puzzle.id);
  viewer.setAttribute("data-v147a-viewed-category", catId);
  viewer.setAttribute("data-v147a-viewed-category-label", catLabel);
  viewer.setAttribute("data-v149-viewed-set", String(chosenSetId));
  viewer.setAttribute("data-v149-viewed-difficulty", chosenDifficulty);

  els.levelChoices.querySelectorAll(".level-choice").forEach((btn, idx) => {
    const btnGlobalIdx = btn.hasAttribute("data-v145-level-index")
      ? Number(btn.getAttribute("data-v145-level-index"))
      : idx;
    const isCurrent = btnGlobalIdx === safeIdx;
    btn.classList.toggle("is-selected", isCurrent);
    btn.setAttribute("aria-pressed", String(isCurrent));
  });

  const titleEl = node("h3", "v145-viewer-title");
  titleEl.setAttribute("data-v145-viewer-title", "true");
  const titleText = node("span", "v147a-viewer-title-text", `Level ${safeIdx + 1} · ${puzzle.title}`);
  const sepText = node("span", "visually-hidden", " · ");
  const catBadge = node("span", "v147a-level-category-badge", catLabel);
  catBadge.setAttribute("data-v147a-viewer-category", catId);
  catBadge.setAttribute("data-v147a-category-label", catLabel);
  titleEl.append(titleText, sepText, catBadge);

  const picsGrid = node("div", "v145-viewer-pictures");
  picsGrid.setAttribute("data-v145-viewer-pictures", "true");

  for (const [side, src] of [
    ["A", puzzle.imageA],
    ["B", viewImageB]
  ]) {
    const fig = node("figure", "v145-viewer-figure");
    const cap = node("figcaption", "v145-viewer-caption", `Picture ${side}`);
    const img = node("img", "v145-viewer-img");
    img.setAttribute("data-v145-viewer-img", side);
    img.src = src;
    img.alt = `Picture ${side}: ${puzzle.title}`;
    img.width = puzzle.width || 800;
    img.height = puzzle.height || 600;
    img.decoding = "async";
    fig.append(cap, img);
    picsGrid.append(fig);
  }

  const controlsWrap = node("div", "v149-viewer-controls");
  controlsWrap.setAttribute("data-v149-viewer-controls", "true");

  if (allSets.length >= 2) {
    const setRow = node("div", "v149-viewer-chip-row");
    setRow.setAttribute("role", "group");
    setRow.setAttribute("aria-label", "Difference set");
    setRow.setAttribute("data-v149-viewer-sets", "true");
    for (const setEntry of allSets) {
      const chip = node("button", "v149-viewer-chip", setThemeChipLabel(setEntry.theme, setEntry.id));
      chip.type = "button";
      chip.setAttribute("data-v149-set-id", String(setEntry.id));
      const isSelected = setEntry.id === chosenSetId;
      chip.classList.toggle("is-selected", isSelected);
      chip.setAttribute("aria-pressed", String(isSelected));
      chip.addEventListener("click", () => {
        renderLevelViewerPuzzle(safeIdx, { setId: setEntry.id, difficulty: chosenDifficulty });
      });
      setRow.append(chip);
    }
    controlsWrap.append(setRow);
  }

  const diffRow = node("div", "v149-viewer-chip-row");
  diffRow.setAttribute("role", "group");
  diffRow.setAttribute("aria-label", "Difficulty");
  diffRow.setAttribute("data-v149-viewer-difficulties", "true");
  for (const diffKey of ["easy", "medium", "hard"]) {
    const chip = node("button", "v149-viewer-chip", difficultyName(diffKey));
    chip.type = "button";
    chip.setAttribute("data-v149-difficulty", diffKey);
    const isSelected = diffKey === chosenDifficulty;
    chip.classList.toggle("is-selected", isSelected);
    chip.setAttribute("aria-pressed", String(isSelected));
    chip.addEventListener("click", () => {
      renderLevelViewerPuzzle(safeIdx, { setId: chosenSetId, difficulty: diffKey });
    });
    diffRow.append(chip);
  }
  controlsWrap.append(diffRow);

  const testPlayButton = node("button", "primary-button v149-test-play-button", "Test play");
  testPlayButton.type = "button";
  testPlayButton.setAttribute("data-v149-test-play", "true");
  const testPlayLocked = isPlusLocked(puzzle);
  if (testPlayLocked) {
    testPlayButton.disabled = true;
    testPlayButton.setAttribute("data-v1420-test-play-locked", "true");
    testPlayButton.textContent = "Test play: Family Plus";
  }
  testPlayButton.addEventListener("click", () => {
    if (isPlusLocked(puzzle)) return;
    closeDialogIfOpen(els.levelsDialog);
    requireFreshGrown(() => newRun({
      testPlay: true,
      puzzle,
      setId: chosenSetId,
      difficulty: chosenDifficulty
    }));
  });
  controlsWrap.append(testPlayButton);
  if (testPlayLocked) {
    const lockNote = node("p", "helper-text v1420-test-play-note", "Levels 11 and up need Family Plus or a friend code, even for Test play.");
    lockNote.setAttribute("data-v1420-test-play-note", "true");
    controlsWrap.append(lockNote);
  }

  const diffCount = diffs.length;
  const whatsHeading = node(
    "p",
    "v145-viewer-whats-heading",
    `${diffCount} difference${diffCount === 1 ? "" : "s"} in this picture:`
  );
  const whatsList = node("ol", "v145-viewer-what-list");
  whatsList.setAttribute("data-v145-viewer-whats", "true");

  diffs.forEach((diff, diffIdx) => {
    const whatText = typeof diff?.what === "string" && diff.what.trim()
      ? diff.what.trim()
      : `Difference ${diffIdx + 1}`;
    const li = node("li", "v145-viewer-what-item", whatText);
    li.setAttribute("data-v145-viewer-what", String(diffIdx + 1));
    whatsList.append(li);
  });

  viewer.replaceChildren(titleEl, picsGrid, controlsWrap, whatsHeading, whatsList);
}

function plusLockBadge() {
  const badge = node("span", "v1420-plus-badge", "Family Plus");
  badge.setAttribute("data-v1420-plus-badge", "true");
  return badge;
}

function renderLevelsPicker(viewerMode = state.levelsViewerMode) {
  const isViewer = Boolean(viewerMode);
  state.levelsViewerMode = isViewer;
  const activeCat = VALID_CATEGORIES.includes(state.selectedCategory) ? state.selectedCategory : "all";
  if (els.levelsDialog) {
    els.levelsDialog.setAttribute("data-v145-levels-mode", isViewer ? "viewer" : "picker");
    els.levelsDialog.setAttribute("data-v147a-selected-category", activeCat);
  }
  const headingEl = $("levelsHeading");
  const helperEl = els.levelsDialog ? els.levelsDialog.querySelector(".helper-text") : null;
  if (isViewer) {
    if (headingEl) headingEl.textContent = "All levels (Grown-ups viewer)";
    if (helperEl) helperEl.textContent = `Browse all ${LEVEL_ORDER.length} puzzles, their categories, pictures, and differences. Use Test play to try a scene without saving.`;
  } else {
    if (headingEl) {
      headingEl.textContent = activeCat === "all"
        ? "Choose an Untimed level"
        : `Choose an Untimed level · ${labelForCategory(activeCat)}`;
    }
    if (helperEl) helperEl.textContent = "Clear a level to unlock the next one.";
  }
  if (helperEl) {
    let freeLine = els.levelsDialog.querySelector("[data-v1420-free-line]");
    if (!freeLine) {
      freeLine = node("p", "helper-text v1420-free-line");
      freeLine.setAttribute("data-v1420-free-line", "true");
      helperEl.after(freeLine);
    }
    freeLine.textContent = freeLimitNoteText(LEVEL_ORDER.length);
  }

  els.levelChoices.replaceChildren();
  const originalsById = new Map();
  for (const p of state.puzzles) {
    if (p && !p.mirrored) originalsById.set(p.id, p);
  }
  const frag = document.createDocumentFragment();
  if (isViewer) {
    for (const [index, id] of LEVEL_ORDER.entries()) {
      const puzzle = originalsById.get(id);
      const allowed = Boolean(puzzle);
      const catId = puzzle ? puzzleCategoryId(puzzle) : "all";
      const catLabel = labelForCategory(catId);
      const button = node("button", "level-choice");
      button.type = "button";
      button.disabled = !allowed;
      button.dataset.category = catId;
      button.setAttribute("data-v147a-category", catId);
      button.setAttribute("data-v147a-category-label", catLabel);
      button.setAttribute("data-v145-level-view", id);
      button.setAttribute("data-v145-level-index", String(index));
      const inSelectedCat = activeCat === "all" || matchesSelectedCategory(puzzle, activeCat);
      button.setAttribute("data-v147a-in-selected-category", String(inSelectedCat));

      const labelText = `Level ${index + 1} · ${puzzle?.title || id}`;
      const titleSpan = node("span", "v147a-level-choice-title", labelText);
      titleSpan.setAttribute("data-v147a-level-title", "true");
      if (puzzle && isPlusLocked(puzzle)) {
        button.setAttribute("data-v1420-plus-level", "viewer");
        titleSpan.append(plusLockBadge());
      }
      const sepSpan = node("span", "visually-hidden", " · ");
      sepSpan.setAttribute("data-v147a-level-sep", "true");
      const badgeSpan = node("span", "v147a-level-category-badge", catLabel);
      badgeSpan.setAttribute("data-v147a-level-category", catId);

      if (!allowed) {
        button.append(appSvgIcon("padlock"), titleSpan, sepSpan, badgeSpan);
      } else {
        button.append(titleSpan, sepSpan, badgeSpan);
      }
      button.setAttribute("aria-label", `View Level ${index + 1}: ${puzzle?.title || id} (${catLabel})`);
      button.addEventListener("click", () => renderLevelViewerPuzzle(index));
      frag.append(button);
    }
  } else {
    const pickerList = activeCat === "all"
      ? LEVEL_ORDER.map(id => originalsById.get(id)).filter(Boolean)
      : filteredPuzzles();
    const unlocked = unlockedFilteredIndices(pickerList);
    for (const [idx, puzzle] of pickerList.entries()) {
      const globalIdx = LEVEL_ORDER.indexOf(puzzle.id);
      const plusLocked = Boolean(puzzle) && isPlusLocked(puzzle);
      const allowed = !plusLocked && unlocked.has(idx) && Boolean(puzzle);
      const catId = puzzleCategoryId(puzzle);
      const catLabel = labelForCategory(catId);
      const button = node("button", "level-choice");
      button.type = "button";
      button.disabled = !allowed && !plusLocked;
      if (plusLocked) button.setAttribute("data-v1420-plus-lock", "true");
      button.dataset.category = catId;
      button.setAttribute("data-v147a-category", catId);
      button.setAttribute("data-v147a-category-label", catLabel);
      button.setAttribute("data-v147a-picker-index", String(idx));
      button.setAttribute("data-v145-level-index", String(globalIdx >= 0 ? globalIdx : idx));

      // v14.20 r2 F1: always the global level number, so "Level 1-10" means the same 10 free levels in every category.
      const displayLevelNum = globalIdx >= 0 ? (globalIdx + 1) : (idx + 1);
      const labelText = `Level ${displayLevelNum} · ${allowed || plusLocked ? puzzle.title : "Locked"}`;
      const titleSpan = node("span", "v147a-level-choice-title", labelText);
      titleSpan.setAttribute("data-v147a-level-title", "true");
      if (plusLocked) titleSpan.append(plusLockBadge());
      const sepSpan = node("span", "visually-hidden", " · ");
      sepSpan.setAttribute("data-v147a-level-sep", "true");
      const badgeSpan = node("span", "v147a-level-category-badge", catLabel);
      badgeSpan.setAttribute("data-v147a-level-category", catId);

      if (!allowed) {
        button.append(appSvgIcon("padlock"), titleSpan, sepSpan, badgeSpan);
      } else {
        button.append(titleSpan, sepSpan, badgeSpan);
      }
      button.setAttribute(
        "aria-label",
        allowed
          ? `Play Level ${displayLevelNum}: ${puzzle.title} (${catLabel})`
          : plusLocked
            ? `Level ${displayLevelNum}: ${puzzle.title} (${catLabel}). Family Plus level, ask a grown-up`
            : `Level ${displayLevelNum} (${catLabel}) locked`
      );
      if (allowed) button.addEventListener("click", () => startPickedLevel(idx));
      else if (plusLocked) {
        button.addEventListener("click", () => {
          closeDialogIfOpen(els.levelsDialog);
          showFreeLimit(puzzle, { fromPicker: true });
        });
      }
      frag.append(button);
    }
  }
  els.levelChoices.append(frag);

  const viewer = ensureLevelsViewerContainer();
  if (isViewer) {
    viewer.hidden = false;
    let initialIdx = Number.isInteger(state.viewedLevelIndex) ? state.viewedLevelIndex : 0;
    if (activeCat !== "all") {
      const currentViewed = state.puzzles.find(p => p.id === LEVEL_ORDER[initialIdx] && !p.mirrored);
      if (!currentViewed || !matchesSelectedCategory(currentViewed, activeCat)) {
        const firstMatchId = filteredPuzzles()[0]?.id;
        const matchGlobalIdx = firstMatchId ? LEVEL_ORDER.indexOf(firstMatchId) : -1;
        if (matchGlobalIdx >= 0) initialIdx = matchGlobalIdx;
      }
    }
    renderLevelViewerPuzzle(initialIdx);
  } else {
    viewer.hidden = true;
    viewer.replaceChildren();
  }
}

function openLevelsPicker(options = {}) {
  if (!state.puzzles.length) return;
  markDialogOpenerEvent();
  const isViewer = options && typeof options === "object" && typeof options.viewer === "boolean"
    ? options.viewer
    : state.view === "homeView";
  renderLevelsPicker(isViewer);
  els.levelsDialog.showModal();
}

function openGrownLevelsViewer() {
  // v14.20 r3 H1: the grown-ups "All levels" viewer asks for the math gate every time it opens.
  requireFreshGrown(() => openLevelsPicker({ viewer: true }));
}

// v14.20 r3 H1: one-shot gate for the viewer and Test play; the session-long gatePassed is cleared first.
function requireFreshGrown(action) {
  state.gatePassed = false;
  requireGrown(action);
}
window.openGrownLevelsViewer = openGrownLevelsViewer;

function startPickedLevel(index) {
  syncExternalCounters();
  if (!Number.isInteger(index)) return;
  const list = filteredPuzzles();
  if (!list.length) return;
  const unlocked = unlockedFilteredIndices(list);
  let targetIndex = index;
  if (state.selectedCategory !== "all" && (targetIndex < 0 || targetIndex >= list.length || !unlocked.has(targetIndex))) {
    const byGlobalId = LEVEL_ORDER[index] ? list.findIndex(p => p.id === LEVEL_ORDER[index]) : -1;
    if (byGlobalId >= 0 && unlocked.has(byGlobalId)) {
      targetIndex = byGlobalId;
    }
  }
  if (targetIndex >= 0 && targetIndex < list.length && isPlusLocked(list[targetIndex])) {
    closeDialogIfOpen(els.levelsDialog);
    showFreeLimit(list[targetIndex], { fromPicker: true });
    return;
  }
  if (!unlocked.has(targetIndex) || targetIndex < 0 || targetIndex >= list.length) return;
  closeDialogIfOpen(els.levelsDialog);
  chooseMode("untimed");
  newRun({startIndex:targetIndex, picked:true});
}

function toggleTestUnlock() {
  state.testUnlockEnabled = !state.testUnlockEnabled;
  if (state.testUnlockEnabled) {
    state.testSessionFlagged = true;
    if (state.run && !state.run.finalized) state.run.testUnlock = true;
  }
  els.testUnlockButton.setAttribute("aria-pressed", String(state.testUnlockEnabled));
  els.testUnlockButton.textContent = `Unlock all levels (testing): ${state.testUnlockEnabled ? "On" : "Off"}`;
  renderGrownArea();
}

function matchesSelectedCategory(puzzle, category = state.selectedCategory) {
  if (!puzzle) return false;
  if (category === "all") return true;
  const baseId = puzzle.mirrorOf || puzzle.id;
  if (category === HOME_TOWN_CATEGORY_ID) {
    return puzzle.category === HOME_TOWN_CATEGORY_ID ||
      (puzzle.category === "all" && HOME_TOWN_LEVEL_IDS.includes(baseId));
  }
  return puzzle.category === category;
}

function filteredPuzzles() {
  return state.puzzles.filter(p => !p.mirrored && LEVEL_ORDER.includes(p.id) &&
    matchesSelectedCategory(p, state.selectedCategory))
    .sort((a,b) => LEVEL_ORDER.indexOf(a.id) - LEVEL_ORDER.indexOf(b.id));
}

function validDifferences(differences, count = 5) {
  return Array.isArray(differences) && differences.length === count &&
    differences.every(d => d && typeof d === "object" &&
      Number.isFinite(d.x) && Number.isFinite(d.y) && Number.isFinite(d.r) &&
      d.x >= 0 && d.x <= 1 && d.y >= 0 && d.y <= 1 && d.r > 0);
}

function validPipCoords(pip) {
  if (!pip || typeof pip !== "object" || Array.isArray(pip)) return undefined;
  if (
    Number.isFinite(pip.x) && Number.isFinite(pip.y) &&
    pip.x >= 0 && pip.x <= 1 && pip.y >= 0 && pip.y <= 1
  ) {
    return { x: pip.x, y: pip.y };
  }
  return undefined;
}

function validSetVariants(entryId, candidate) {
  const result = {};
  if (!candidate.variants || typeof candidate.variants !== "object" || Array.isArray(candidate.variants)) {
    return result;
  }
  for (const key of ["easy", "hard"]) {
    const item = candidate.variants[key];
    const expectedImageB = `img/${entryId}-b${candidate.id}-${key}.jpg`;
    if (
      item &&
      typeof item === "object" &&
      item.imageB === expectedImageB &&
      validDifferences(item.differences, 5)
    ) {
      const out = { imageB: item.imageB, differences: item.differences };
      const cacheKey = `${candidate.imageB}::${item.imageB}`;
      if (typeof item.byteDistinct === "boolean") {
        out.byteDistinct = item.byteDistinct;
        out.probedImageB = item.probedImageB || item.imageB;
      } else if (variantByteDistinctCache.has(cacheKey)) {
        out.byteDistinct = variantByteDistinctCache.get(cacheKey);
        out.probedImageB = item.imageB;
      }
      result[key] = out;
    }
  }
  return result;
}

function validExtraSets(entry) {
  const sets = [];
  const seen = new Set();
  if (!Array.isArray(entry.sets)) return sets;
  for (const candidate of entry.sets) {
    if (!candidate || typeof candidate !== "object" || Array.isArray(candidate) ||
        !Number.isInteger(candidate.id) || candidate.id < 1 || candidate.id > 4 ||
        seen.has(candidate.id) ||
        candidate.imageB !== `img/${entry.id}-b${candidate.id}.jpg` ||
        !validDifferences(candidate.differences, 5)) continue;
    let theme = "objects";
    if (candidate.theme !== undefined) {
      if (typeof candidate.theme !== "string" || !VALID_SET_THEMES.includes(candidate.theme)) continue;
      theme = candidate.theme;
    }
    let label = "";
    if (candidate.label !== undefined) {
      if (typeof candidate.label !== "string" || candidate.label.trim().length > 24) continue;
      label = candidate.label.trim();
    }
    const pip = validPipCoords(candidate.pip);
    const variants = validSetVariants(entry.id, candidate);
    seen.add(candidate.id);
    const cleanSet = {
      id: candidate.id,
      theme,
      label,
      imageB: candidate.imageB,
      differences: candidate.differences,
      variants
    };
    if (pip) cleanSet.pip = pip;
    sets.push(cleanSet);
  }
  return sets.sort((a, b) => a.id - b.id);
}

const variantByteDistinctCache = new Map();

async function checkImagePairByteDistinct(mainUrl, variantUrl) {
  if (!mainUrl || !variantUrl || mainUrl === variantUrl) return false;
  const cacheKey = `${mainUrl}::${variantUrl}`;
  if (variantByteDistinctCache.has(cacheKey)) {
    return variantByteDistinctCache.get(cacheKey);
  }
  try {
    const [resMain, resVar] = await Promise.all([
      fetch(mainUrl, { credentials: "same-origin" }),
      fetch(variantUrl, { credentials: "same-origin" })
    ]);
    if (!resMain.ok || !resVar.ok) return false;
    const [bufMain, bufVar] = await Promise.all([
      resMain.arrayBuffer(),
      resVar.arrayBuffer()
    ]);
    if (bufMain.byteLength !== bufVar.byteLength) {
      variantByteDistinctCache.set(cacheKey, true);
      return true;
    }
    const a = new Uint8Array(bufMain);
    const b = new Uint8Array(bufVar);
    for (let i = 0; i < a.length; i += 1) {
      if (a[i] !== b[i]) {
        variantByteDistinctCache.set(cacheKey, true);
        return true;
      }
    }
    variantByteDistinctCache.set(cacheKey, false);
    return false;
  } catch {
    return false;
  }
}

const warmedImageUrls = new Set();
const warmImageQueue = [];
let warmQueueRunning = false;

function canWarmAssets() {
  if (typeof window === "undefined" || typeof window.fetch !== "function") return false;
  if (typeof navigator !== "undefined") {
    if (navigator.onLine === false) return false;
    if (navigator.connection && navigator.connection.saveData === true) return false;
  }
  return true;
}

function puzzleWarmImageUrls(puzzle) {
  if (!puzzle || puzzle.customStudio === true) return [];
  const baseId = puzzle.mirrorOf || puzzle.id;
  const base = (!puzzle.mirrored
    ? puzzle
    : state.puzzles.find(p => p && p.id === baseId && !p.mirrored)) || puzzle;
  const candidates = [
    base.imageA,
    base.imageB,
    base.variants && base.variants.easy && base.variants.easy.imageB
  ];
  return [...new Set(candidates.filter(u => typeof u === "string" && u.startsWith("img/")))];
}

function nextUnclearedPuzzleForWarm(currentBaseId = "") {
  const cleared = new Set(
    state.counters && Array.isArray(state.counters.clearedLevels)
      ? state.counters.clearedLevels
      : []
  );
  for (const id of LEVEL_ORDER) {
    if (!id || id === currentBaseId || cleared.has(id)) continue;
    const found = state.puzzles.find(p => p && p.id === id && !p.mirrored);
    if (found) return found;
  }
  return null;
}

function scheduleLowPriorityWarm(fn) {
  if (typeof window !== "undefined" && typeof window.requestIdleCallback === "function") {
    window.requestIdleCallback(() => fn(), { timeout: 2000 });
  } else {
    window.setTimeout(fn, 150);
  }
}

async function drainWarmQueue() {
  if (warmQueueRunning) return;
  warmQueueRunning = true;
  try {
    while (warmImageQueue.length > 0) {
      if (!canWarmAssets()) {
        warmImageQueue.length = 0;
        break;
      }
      const url = warmImageQueue.shift();
      if (!url || warmedImageUrls.has(url)) continue;
      warmedImageUrls.add(url);
      try {
        const res = await fetch(url, { credentials: "same-origin", priority: "low" });
        if (res && res.body && typeof res.body.cancel === "function") {
          res.body.cancel().catch(() => {});
        }
      } catch {
        /* ignore warm errors */
      }
    }
  } finally {
    warmQueueRunning = false;
  }
}

function enqueueWarmUrls(urls) {
  if (!canWarmAssets() || !Array.isArray(urls) || !urls.length) return;
  let added = false;
  for (const url of urls) {
    if (typeof url === "string" && url && !warmedImageUrls.has(url) && !warmImageQueue.includes(url)) {
      warmImageQueue.push(url);
      added = true;
    }
  }
  if (added && !warmQueueRunning) {
    scheduleLowPriorityWarm(() => {
      void drainWarmQueue();
    });
  }
}

function validVariants(entry) {
  const result = {};
  for (const key of ["easy", "hard"]) {
    const item = entry.variants?.[key];
    if (
      item &&
      typeof item.imageB === "string" &&
      item.imageB.startsWith("img/") &&
      item.imageB !== entry.imageB &&
      validDifferences(item.differences, 5)
    ) {
      const out = { imageB: item.imageB, differences: item.differences };
      const cacheKey = `${entry.imageB}::${item.imageB}`;
      if (typeof item.byteDistinct === "boolean") {
        out.byteDistinct = item.byteDistinct;
        out.probedImageB = item.probedImageB || item.imageB;
      } else if (variantByteDistinctCache.has(cacheKey)) {
        out.byteDistinct = variantByteDistinctCache.get(cacheKey);
        out.probedImageB = item.imageB;
      }
      result[key] = out;
    }
  }
  return result;
}

function isVariantUsable(base, variant) {
  if (!base || !variant || typeof variant !== "object") return false;
  if (typeof variant.imageB !== "string" || !variant.imageB || variant.imageB === base.imageB) return false;
  if (!validDifferences(variant.differences, 5)) return false;
  if (typeof variant.byteDistinct === "boolean") {
    if (!variant.probedImageB || variant.probedImageB === variant.imageB) {
      return variant.byteDistinct;
    }
  }
  const cacheKey = `${base.imageB}::${variant.imageB}`;
  if (variantByteDistinctCache.has(cacheKey)) {
    return variantByteDistinctCache.get(cacheKey);
  }
  return true;
}

function verifyCatalog(raw) {
  if (!raw || !Array.isArray(raw.puzzles)) throw new Error("Puzzle catalogue is missing its puzzle list.");
  const seen = new Set();
  const puzzles = [];
  for (const entry of raw.puzzles) {
    if (!entry || typeof entry !== "object" || !/^[a-z0-9-]+$/.test(entry.id) || seen.has(entry.id)) continue;
    const mirrored = entry.mirrored === true;
    if (mirrored && (!/^[a-z0-9-]+$/.test(entry.mirrorOf || "") || entry.level !== undefined)) continue;
    if (!mirrored && (!Number.isInteger(entry.level) || entry.level < 1)) continue;
    if (!validDifferences(entry.differences)) continue;
    if (!(entry.width > 0 && entry.height > 0)) continue;
    const sourceId = mirrored ? entry.mirrorOf : entry.id;
    if (entry.imageA !== `img/${sourceId}-a.jpg` || entry.imageB !== `img/${sourceId}-b.jpg`) continue;
    seen.add(entry.id);
    // Invalid extra sets are individually ignored; set 0 always remains playable.
    puzzles.push(mirrored ? entry : {...entry, sets: validExtraSets(entry), variants: validVariants(entry)});
  }
  const originals = new Map(puzzles.filter(p => !p.mirrored).map(p => [p.id,p]));
  state.puzzles = puzzles.filter(p => !p.mirrored ||
    (originals.has(p.mirrorOf) && p.imageA === originals.get(p.mirrorOf).imageA &&
     p.imageB === originals.get(p.mirrorOf).imageB));
  if (!LEGACY_LEVEL_ORDER.every(id => originals.has(id))) throw new Error("Not all ten level puzzles are present.");
  const orderedOriginals = [...originals.values()].sort((a, b) => a.level - b.level);
  LEVEL_ORDER.splice(0, LEVEL_ORDER.length, ...orderedOriginals.map(p => p.id));
  const derivedAnimals = orderedOriginals.filter(p => p.category === "animals").map(p => p.id);
  ANIMAL_LEVEL_IDS.splice(0, ANIMAL_LEVEL_IDS.length, ...derivedAnimals);
  state.dailyPool = state.puzzles.filter(p => p.daily === true);
  const availableCategories = new Set(orderedOriginals.map(p => p.category));
  const hasHomeTown = orderedOriginals.some(p => matchesSelectedCategory(p, HOME_TOWN_CATEGORY_ID));
  const definedRaw = Array.isArray(raw.categories)
    ? raw.categories
    : (raw.categories && typeof raw.categories === "object" ? Object.values(raw.categories).flat() : []);
  const nextValidCategories = [...SEED_VALID_CATEGORIES];
  const definedCats = [];
  const seenCatIds = new Set();
  for (const c of definedRaw) {
    if (!c || typeof c !== "object" || !isWellFormedId(c.id)) continue;
    if (!nextValidCategories.includes(c.id)) nextValidCategories.push(c.id);
    if (typeof c.label === "string" && !seenCatIds.has(c.id)) {
      seenCatIds.add(c.id);
      definedCats.push({ id: c.id, label: c.label });
    }
  }
  VALID_CATEGORIES.splice(0, VALID_CATEGORIES.length, ...nextValidCategories);
  state.catalogCategories = definedCats;
  state.categories = definedCats.filter(c =>
    c.id !== "all" && (c.id === HOME_TOWN_CATEGORY_ID ? hasHomeTown : availableCategories.has(c.id))
  );
  if (hasHomeTown && !state.categories.some(c => c.id === HOME_TOWN_CATEGORY_ID)) {
    state.categories.unshift({ id: HOME_TOWN_CATEGORY_ID, label: "Home & Town" });
  }
  state.catalogLoaded = true;
  if (state.counters) {
    syncExternalCounters();
    state.counters = normalizeCounters(state.counters);
    state.selectedCategory = state.counters.selectedCategory;
    persistCounters();
    renderTimedBest();
  }
  buildCategories();
  renderDailyCard();
}

// An unbiased integer draw, using rejection sampling rather than modulo bias.
function randomSetPosition(count) {
  if (count <= 1) return 0;
  if (window.crypto && typeof window.crypto.getRandomValues === "function") {
    const range = 0x100000000;
    const limit = range - (range % count);
    const value = new Uint32Array(1);
    do { window.crypto.getRandomValues(value); } while (value[0] >= limit);
    return value[0] % count;
  }
  return Math.floor(Math.random() * count);
}

function getPuzzleBaseEntry(puzzle) {
  if (!puzzle) return null;
  const pairId = puzzle.mirrorOf || puzzle.id;
  const original = state.puzzles.find(item => item.id === pairId && !item.mirrored);
  return (!puzzle.mirrored && (puzzle.variants || puzzle.differences || puzzle.sets))
    ? puzzle
    : (original || puzzle);
}

function getPuzzleAvailableSets(puzzle) {
  if (!puzzle) return [];
  const base = getPuzzleBaseEntry(puzzle) || puzzle;
  const set0 = {
    id: 0,
    theme: typeof base.theme === "string" && VALID_SET_THEMES.includes(base.theme) ? base.theme : "objects",
    label: typeof base.label === "string" ? base.label.trim().slice(0, 24) : "",
    imageB: base.imageB,
    differences: base.differences,
    pip: validPipCoords(base.pip),
    variants: puzzle.variants || base.variants || {}
  };
  const extra = Array.isArray(base.sets) ? base.sets : [];
  const validExtras = extra.filter(s =>
    s && typeof s === "object" &&
    Number.isInteger(s.id) && s.id >= 1 && s.id <= 4 &&
    typeof s.imageB === "string" && s.imageB &&
    validDifferences(s.differences, 5)
  );
  return [set0, ...validExtras];
}

function resolveSetForDifficulty(setEntry, diff) {
  const theme = typeof setEntry.theme === "string" && VALID_SET_THEMES.includes(setEntry.theme)
    ? setEntry.theme
    : "objects";
  const label = typeof setEntry.label === "string" ? setEntry.label.trim().slice(0, 24) : "";
  const pip = validPipCoords(setEntry.pip);
  if (diff === "easy" && isVariantUsable(setEntry, setEntry.variants?.easy)) {
    return {
      id: setEntry.id,
      imageB: setEntry.variants.easy.imageB,
      differences: setEntry.variants.easy.differences,
      theme,
      label,
      pip,
      hasVariant: true
    };
  }
  if (diff === "hard" && isVariantUsable(setEntry, setEntry.variants?.hard)) {
    return {
      id: setEntry.id,
      imageB: setEntry.variants.hard.imageB,
      differences: setEntry.variants.hard.differences,
      theme,
      label,
      pip,
      hasVariant: true
    };
  }
  return {
    id: setEntry.id,
    imageB: setEntry.imageB,
    differences: setEntry.differences,
    theme,
    label,
    pip,
    hasVariant: diff === "medium"
  };
}

function resolveExplicitPuzzleSet(puzzle, setId = 0, difficulty = "medium") {
  if (!puzzle) return null;
  if (puzzle.customStudio === true) {
    return {
      id: 0,
      imageB: puzzle.imageB,
      differences: puzzle.differences,
      theme: "objects",
      label: "",
      pip: validPipCoords(puzzle.pip)
    };
  }
  const diff = DIFFICULTIES[difficulty] ? difficulty : "medium";
  const allSets = getPuzzleAvailableSets(puzzle);
  const matched = allSets.find(s => s.id === setId) || allSets[0];
  if (!matched) return null;
  const resolved = resolveSetForDifficulty(matched, diff);
  return {
    id: resolved.id,
    imageB: resolved.imageB,
    differences: resolved.differences,
    theme: resolved.theme,
    label: resolved.label,
    pip: resolved.pip
  };
}

// v14.12 spread fix: best-spread set = most differences in the top third, then fewest in the bottom third,
// then most in the middle third; ties go to the lowest set id. Uses the Medium difference centres.
function bestSpreadSetId(puzzle) {
  const allSets = getPuzzleAvailableSets(puzzle);
  if (allSets.length < 2) return 0;
  const score = entry => {
    const diffs = Array.isArray(entry.differences) ? entry.differences : [];
    let top = 0, middle = 0, bottom = 0;
    for (const d of diffs) {
      const y = Number(d && d.y);
      if (!Number.isFinite(y)) continue;
      if (y < 1 / 3) top += 1;
      else if (y < 2 / 3) middle += 1;
      else bottom += 1;
    }
    return [top, -bottom, middle];
  };
  let best = allSets[0];
  let bestScore = score(best);
  for (const entry of allSets.slice(1)) {
    const s = score(entry);
    const better = s[0] !== bestScore[0] ? s[0] > bestScore[0] : (s[1] !== bestScore[1] ? s[1] > bestScore[1] : s[2] > bestScore[2]);
    if (better || (s[0] === bestScore[0] && s[1] === bestScore[1] && s[2] === bestScore[2] && entry.id < best.id)) {
      best = entry;
      bestScore = s;
    }
  }
  return best.id;
}

function choosePuzzleSet(puzzle, difficulty = state.run?.difficulty || state.selectedDifficulty || "medium", options = {}) {
  if (!puzzle) return null;
  if (puzzle.customStudio === true) {
    return {
      id: 0,
      imageB: puzzle.imageB,
      differences: puzzle.differences,
      theme: "objects",
      label: "",
      pip: validPipCoords(puzzle.pip)
    };
  }
  const diff = DIFFICULTIES[difficulty] ? difficulty : "medium";
  const pairId = puzzle.mirrorOf || puzzle.id;
  const allSets = getPuzzleAvailableSets(puzzle);
  const set0 = allSets[0];
  if (!set0) return null;

  if (options && options.fixedZero === true && options.bestSpread === true && allSets.length > 1) {
    const bestEntry = allSets.find(entry => entry.id === bestSpreadSetId(puzzle)) || set0;
    const resolvedBest = resolveSetForDifficulty(bestEntry, diff);
    const useBest = resolvedBest.hasVariant ? resolvedBest : resolveSetForDifficulty(set0, diff);
    return {
      id: useBest === resolvedBest ? bestEntry.id : 0,
      imageB: useBest.imageB,
      differences: useBest.differences,
      theme: useBest.theme,
      label: useBest.label,
      pip: useBest.pip
    };
  }

  if (options && options.fixedZero === true) {
    const resolved0 = resolveSetForDifficulty(set0, diff);
    return {
      id: 0,
      imageB: resolved0.imageB,
      differences: resolved0.differences,
      theme: resolved0.theme,
      label: resolved0.label,
      pip: resolved0.pip
    };
  }

  const candidates = [];
  for (const entry of allSets) {
    const resolved = resolveSetForDifficulty(entry, diff);
    if (resolved.hasVariant) {
      candidates.push(resolved);
    }
  }
  if (!candidates.length) {
    candidates.push(resolveSetForDifficulty(set0, "medium"));
  }

  const doneMask = Number.isInteger(state.counters?.setsDone?.[pairId])
    ? state.counters.setsDone[pairId]
    : 0;
  const last = state.counters?.lastSet?.[pairId];

  const notDone = candidates.filter(opt => (doneMask & (1 << opt.id)) === 0);
  let pool;
  if (notDone.length > 0) {
    const notDoneNotLast = notDone.filter(opt => opt.id !== last);
    if (notDoneNotLast.length > 0) {
      pool = notDoneNotLast;
    } else {
      const anyNotLast = candidates.filter(opt => opt.id !== last);
      pool = anyNotLast.length > 0 ? anyNotLast : candidates;
    }
  } else {
    const anyNotLast = candidates.filter(opt => opt.id !== last);
    pool = anyNotLast.length > 0 ? anyNotLast : candidates;
  }

  // v14.12: first play of a scene with extra sets (nothing cleared, no last set) uses the best-spread set.
  const firstPlay = allSets.length > 1 && doneMask === 0 && !Number.isInteger(last);
  const bestFirst = firstPlay ? pool.find(opt => opt.id === bestSpreadSetId(puzzle)) : null;
  const pick = bestFirst || pool[randomSetPosition(pool.length)];
  const chosen = {
    id: pick.id,
    imageB: pick.imageB,
    differences: pick.differences,
    theme: pick.theme,
    label: pick.label,
    pip: pick.pip
  };

  const shouldPersist = !options || options.persist !== false;
  const canPersistRun = !state.run || (state.run.kind === "levels" && !state.run.testPlay && !state.run.customStudio);
  if (shouldPersist && state.counters && canPersistRun) {
    if (!state.counters.lastSet || typeof state.counters.lastSet !== "object" || Array.isArray(state.counters.lastSet)) {
      state.counters.lastSet = {};
    }
    state.counters.lastSet[pairId] = chosen.id;
    persistCounters();
  }
  return chosen;
}

async function loadCatalog() {
  try {
    const response = await fetch("puzzles.json", {
      cache: "no-store",
      credentials: "same-origin"
    });

    if (!response.ok) {
      throw new Error(`Puzzle catalogue returned ${response.status}.`);
    }

    const raw = await response.json();
    verifyCatalog(raw);
    showStatus("");
    const todaysAllDaily = dailyPuzzle(dateKey(), "all");
    if (todaysAllDaily) {
      enqueueWarmUrls(puzzleWarmImageUrls(todaysAllDaily));
    }
  } catch {
    showStatus(
      "Couldn't load puzzles.json. Place it beside index.html and use a local or hosted web server.",
      true
    );
    els.playNowButton.disabled = true;
    if (els.modeUntimed) els.modeUntimed.disabled = true;
    if (els.modeTimed) els.modeTimed.disabled = true;
    const homeDuelBtn = document.querySelector("[data-v144-home-duel]");
    if (homeDuelBtn) homeDuelBtn.disabled = true;
  }
}

function recordPlayStart(mode) {
  if (state.run && state.run.testPlay) return;
  const today = dateKey();
  const c = state.counters;

  if (!c.firstPlay) c.firstPlay = today;

  c.days = uniqueDays([...c.days, today]);
  c[mode].days = uniqueDays([...c[mode].days, today]);
  c[mode].firstPuzzleStarted = true;

  if (!c.firstOverall && !state.run?.testUnlock) {
    c.firstOverall = { mode, finished: false };
  }

  persistCounters();
}

function globalLevelIndex(puzzle) {
  return Math.max(0, LEVEL_ORDER.indexOf(puzzle.mirrorOf || puzzle.id));
}
function levelTime(puzzle) {
  const d = TIMED_BASE[state.run?.difficulty] ? state.run.difficulty : "medium";
  const rampIndex = (state.run && state.run.kind === "levels" && state.run.mode === "timed" && !state.run.picked)
    ? safeInt(state.run.levelsCleared)
    : globalLevelIndex(puzzle);
  return Math.max(TIMED_FLOOR[d], Math.round(TIMED_BASE[d] * (TIMED_STEP[d] ** rampIndex)));
}
function levelBand(puzzle) {
  const index = globalLevelIndex(puzzle);
  return index < 3 ? 0 : index < 7 ? 1 : 2;
}
function hintRechargeMs(_puzzle) {
  return HINT_INTERVAL_MS;
}
function timedHintLimit(puzzle) {
  return difficultyConfig(state.run?.difficulty).cap[levelBand(puzzle)];
}
function fnv1a(text) {
  let hash = 0x811c9dc5;
  for (let i = 0; i < text.length; i += 1) {
    hash ^= text.charCodeAt(i);
    hash = Math.imul(hash, 0x01000193) >>> 0;
  }
  return hash >>> 0;
}
function dailyPoolForCategory(category = state.selectedCategory) {
  const activeCat = VALID_CATEGORIES.includes(category) ? category : "all";
  if (activeCat === "all") return state.dailyPool;
  return state.dailyPool.filter(p => matchesSelectedCategory(p, activeCat));
}
function dailyRecentIds() {
  const recent = new Set();
  if (Array.isArray(state.sessionPlayedIds)) {
    for (const id of state.sessionPlayedIds) {
      if (typeof id === "string" && id) recent.add(id);
    }
  }
  const cleared = state.counters && Array.isArray(state.counters.clearedLevels)
    ? state.counters.clearedLevels
    : [];
  const tailStart = Math.max(0, cleared.length - 2);
  for (let i = tailStart; i < cleared.length; i += 1) {
    const id = cleared[i];
    if (typeof id === "string" && id) recent.add(id);
  }
  return recent;
}
function dailyPuzzle(day = dateKey(), category = state.selectedCategory) {
  const activeCat = VALID_CATEGORIES.includes(category) ? category : "all";
  const pool = dailyPoolForCategory(activeCat);
  if (!pool.length) return null;
  const hashedIndex = fnv1a(day) % pool.length;
  const today = dateKey();
  if (activeCat === "all" || day !== today) {
    return pool[hashedIndex];
  }
  const doneToday = Boolean(state.counters && state.counters.daily && state.counters.daily.lastDate === today);
  if (doneToday) {
    if (
      state.todayDailyPlayed &&
      state.todayDailyPlayed.day === today &&
      state.todayDailyPlayed.category === activeCat
    ) {
      const played = pool.find(p => p.id === state.todayDailyPlayed.id);
      if (played) return played;
    }
    return pool[hashedIndex];
  }
  if (pool.length <= 1) {
    return pool[hashedIndex];
  }
  const recent = dailyRecentIds();
  if (recent.size === 0) {
    return pool[hashedIndex];
  }
  for (let offset = 0; offset < pool.length; offset += 1) {
    const candidate = pool[(hashedIndex + offset) % pool.length];
    const baseId = candidate.mirrorOf || candidate.id;
    if (!recent.has(baseId)) {
      return candidate;
    }
  }
  return pool[hashedIndex];
}
function yesterdayOf(day) {
  if (!validDay(day)) return "";
  const [y,m,d] = day.split("-").map(Number);
  return dateKey(new Date(y,m-1,d-1));
}
function resetEndRunConfirm() {
  window.clearTimeout(state.endRunConfirmHandle);
  state.endRunConfirmHandle = null;
  state.endRunConfirmUntil = 0;
  if (els.stopButton) els.stopButton.textContent = "End run";
}

function closePlayMore(restoreFocus = false) {
  if (!els.playMoreMenu || !els.playMoreButton) return;
  state.playMoreOpen = false;
  els.playMoreMenu.hidden = true;
  els.playMoreButton.setAttribute("aria-expanded", "false");
  resetEndRunConfirm();
  if (restoreFocus && state.view === "gameView") els.playMoreButton.focus();
}

function togglePlayMore() {
  if (!state.run || state.view !== "gameView") return;
  if (state.playMoreOpen) {
    closePlayMore(true);
    return;
  }
  updateHUD();
  state.playMoreOpen = true;
  els.playMoreMenu.hidden = false;
  els.playMoreButton.setAttribute("aria-expanded", "true");
}

function confirmEndRun() {
  if (!state.run || state.run.phase !== "playing") return;
  if (state.endRunConfirmUntil && performance.now() < state.endRunConfirmUntil) {
    resetEndRunConfirm();
    finishRun("stopped");
    return;
  }
  resetEndRunConfirm();
  state.endRunConfirmUntil = performance.now() + 3000;
  els.stopButton.textContent = "Tap again to end run";
  state.endRunConfirmHandle = window.setTimeout(resetEndRunConfirm, 3000);
}

function renderStickerBook() {
  els.stickerGrid.replaceChildren();
  const earned = state.counters.stickers || [];
  for (const day of earned) addStickerSlot(day, false);
  addStickerSlot(nextDay(dateKey()), true);
}

function addStickerSlot(day, tomorrow) {
  const puzzle = dailyPuzzle(day);
  if (!puzzle) return;
  const mirrored = puzzle.mirrored === true;
  const labelText = tomorrow ? "Tomorrow's sticker" : formatStickerTitle(day, puzzle);
  const slot = node("div", `sticker-slot${tomorrow ? " tomorrow" : ""}${mirrored ? " is-mirrored" : ""}`);
  if (!tomorrow) slot.setAttribute("aria-label", labelText);
  const circle = node("span", "sticker-circle");
  const picture = node("img", "sticker-image");
  const difference = puzzle.differences[0];
  // Fix 3 M1: position the unflipped source coordinates exactly at the circle's
  // 36px center. Flip the cropped circle as a whole for mirrored Daily puzzles.
  // This keeps the source difference at the visual center without double flips.
  const imageWidth = 144;
  const imageHeight = imageWidth * puzzle.height / puzzle.width;
  picture.width = puzzle.width;
  picture.height = puzzle.height;
  picture.loading = "lazy";
  picture.decoding = "async";
  picture.style.width = `${imageWidth}px`;
  picture.style.height = `${imageHeight}px`;
  picture.style.left = `${36 - difference.x * imageWidth}px`;
  picture.style.top = `${36 - difference.y * imageHeight}px`;
  picture.src = puzzle.imageA;
  picture.alt = tomorrow ? "Silhouette of tomorrow's sticker" : labelText;
  circle.append(picture);
  slot.append(circle);
  if (tomorrow) slot.append(node("span", "sticker-question", "?"));
  slot.append(node("span", "sticker-label", labelText));
  els.stickerGrid.append(slot);
}

function openStickerBook() {
  syncExternalCounters();
  if (state.view === "homeView") leaveActiveRun();
  state.stickerReturnView = state.view === "resultView" ? "resultView" : "homeView";
  state.newDailyStickerKey = null;
  renderStickerBook();
  showView("stickerBookView");
}

function closeStickerBook() {
  state.newDailyStickerKey = null;
  if (state.stickerReturnView === "resultView" && state.run?.finalized) {
    showView("resultView");
  } else {
    returnHome();
  }
}

function duelTime(ms) {
  const seconds = Math.floor(Math.max(0, ms) / 1000);
  return `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")}`;
}

function pickHomeDuelPuzzle() {
  const pool = filteredPuzzles();
  const today = dateKey();
  const dailyDone = Boolean(state.counters && state.counters.daily && state.counters.daily.lastDate === today);
  const todaysDaily = dailyPuzzle(today);
  if (todaysDaily && !dailyDone && matchesSelectedCategory(todaysDaily, state.selectedCategory)) {
    const baseDailyId = todaysDaily.mirrorOf || todaysDaily.id;
    const poolDaily = pool.find(p => p.id === baseDailyId);
    return poolDaily || todaysDaily;
  }
  const earlyBand = pool.filter(p => LEVEL_ORDER.indexOf(p.id) >= 0 && LEVEL_ORDER.indexOf(p.id) < 8);
  if (earlyBand.length > 0) {
    return earlyBand[randomSetPosition(earlyBand.length)];
  }
  const freePool = pool.filter(p => !isPlusLocked(p));
  if (freePool.length > 0) {
    return freePool[randomSetPosition(freePool.length)];
  }
  if (!hasFamilyPlus()) {
    // v14.20 r2 F2: no free level in this category -> today's Daily for it, else any free level.
    if (todaysDaily) return todaysDaily;
    const anyFree = state.puzzles.filter(p => !p.mirrored && LEVEL_ORDER.includes(p.id) && !isPlusLocked(p));
    if (anyFree.length > 0) return anyFree[randomSetPosition(anyFree.length)];
  }
  if (pool.length > 0) {
    return pool[randomSetPosition(pool.length)];
  }
  return todaysDaily || state.puzzles.find(p => !p.mirrored) || state.puzzles[0] || null;
}

function startFamilyDuel() {
  const today = dateKey();
  if (
    state.lastDailyDuel &&
    state.lastDailyDuel.day === today &&
    state.lastDailyDuel.puzzle &&
    (state.view !== "homeView" || matchesSelectedCategory(state.lastDailyDuel.puzzle, state.selectedCategory))
  ) {
    const source = state.lastDailyDuel;
    newRun({
      duel: true,
      hasChildBenchmark: true,
      puzzle: source.puzzle,
      difficulty: source.difficulty,
      childElapsedMs: source.childElapsedMs,
      childFinds: source.childFinds,
      category: state.view === "homeView" ? state.selectedCategory : "all"
    });
    return;
  }
  if (
    state.lastHomeDuel &&
    state.lastHomeDuel.day === today &&
    state.lastHomeDuel.puzzle &&
    (state.view !== "homeView" || matchesSelectedCategory(state.lastHomeDuel.puzzle, state.selectedCategory))
  ) {
    const source = state.lastHomeDuel;
    state.lastHomeDuel = null;
    newRun({
      duel: true,
      hasChildBenchmark: true,
      puzzle: source.puzzle,
      difficulty: source.difficulty,
      childElapsedMs: source.childElapsedMs,
      childFinds: source.childFinds,
      category: source.category || state.selectedCategory
    });
    return;
  }
  startHomeDuel();
}

function startHomeDuel() {
  syncExternalCounters();
  const today = dateKey();
  if (
    state.lastDailyDuel &&
    state.lastDailyDuel.day === today &&
    state.lastDailyDuel.puzzle &&
    matchesSelectedCategory(state.lastDailyDuel.puzzle, state.selectedCategory)
  ) {
    startFamilyDuel();
    return;
  }
  const puzzle = pickHomeDuelPuzzle();
  if (!puzzle) return;
  state.lastHomeDuel = null;
  newRun({
    duel: true,
    homeDuel: true,
    puzzle,
    difficulty: state.selectedDifficulty,
    childElapsedMs: 0,
    childFinds: 0,
    category: state.selectedCategory
  });
}

function createHomeStickerBookIconSvg() {
  const svg = appSvgEl("svg", {
    viewBox: "0 0 24 24",
    class: "svg-icon icon-sticker-book",
    "aria-hidden": "true",
    focusable: "false",
    fill: "none",
    stroke: "#1F2438",
    "stroke-width": "2.2",
    "stroke-linecap": "round",
    "stroke-linejoin": "round"
  });
  svg.append(
    appSvgEl("rect", { x: "3.5", y: "3", width: "17", height: "18", rx: "2.5", fill: "#FFF7DC" }),
    appSvgEl("path", { d: "M7.5 3v18" }),
    appSvgEl("circle", { cx: "14", cy: "11.5", r: "4", fill: "#F5A623" })
  );
  return svg;
}

function createSilhouetteQuestionSvg() {
  const svg = appSvgEl("svg", {
    viewBox: "0 0 24 24",
    class: "home-sticker-silhouette-q",
    "aria-hidden": "true",
    focusable: "false",
    fill: "none",
    stroke: "#FFFDF9",
    "stroke-width": "2.6",
    "stroke-linecap": "round",
    "stroke-linejoin": "round"
  });
  svg.append(
    appSvgEl("path", { d: "M9.5 9a2.6 2.6 0 1 1 3.9 2.2c-.9.5-1.4 1.1-1.4 2.1" }),
    appSvgEl("circle", { cx: "12", cy: "17.2", r: "0.8", fill: "#FFFDF9" })
  );
  return svg;
}

function buildHomeStickerThumb(day, tomorrow) {
  const puzzle = dailyPuzzle(day);
  const thumb = node("span", `home-sticker-thumb${tomorrow ? " is-tomorrow" : ""}${puzzle?.mirrored ? " is-mirrored" : ""}`);
  thumb.setAttribute("aria-hidden", "true");
  if (puzzle && puzzle.differences && puzzle.differences[0]) {
    const img = node("img", `home-sticker-thumb-img${puzzle?.mirrored ? " is-mirrored" : ""}`);
    const diff = puzzle.differences[0];
    const imgW = 72;
    const imgH = (imgW * puzzle.height) / puzzle.width;
    const center = 15;
    const diffX = puzzle.mirrored ? 1 - diff.x : diff.x;
    img.width = puzzle.width;
    img.height = puzzle.height;
    img.loading = "lazy";
    img.decoding = "async";
    img.style.width = `${imgW}px`;
    img.style.height = `${imgH}px`;
    img.style.left = `${center - diffX * imgW}px`;
    img.style.top = `${center - diff.y * imgH}px`;
    img.src = puzzle.imageA;
    img.alt = "";
    thumb.append(img);
  }
  if (tomorrow) {
    thumb.append(createSilhouetteQuestionSvg());
  }
  return thumb;
}

function renderHomeStickerCard() {
  if (!els.stickerBookButton) return;
  els.stickerBookButton.setAttribute("data-v142-home-stickers", "true");
  const earned = Array.isArray(state.counters?.stickers) ? state.counters.stickers : [];
  const count = earned.length;
  els.stickerBookButton.setAttribute("aria-label", `Sticker Book: ${count} ${count === 1 ? "sticker" : "stickers"}`);

  const topRow = node("span", "home-sticker-card-head");
  const labelSpan = node("span", "home-sticker-label", `Stickers: ${count}`);
  topRow.append(createHomeStickerBookIconSvg(), labelSpan);

  const thumbsRow = node("span", "home-sticker-thumbs");
  thumbsRow.setAttribute("aria-hidden", "true");
  if (count > 0) {
    for (const day of earned.slice(-3)) {
      thumbsRow.append(buildHomeStickerThumb(day, false));
    }
  } else {
    thumbsRow.append(buildHomeStickerThumb(nextDay(dateKey()), true));
  }

  els.stickerBookButton.replaceChildren(topRow, thumbsRow);
}

function renderDailyCard() {
  if (!els.dailyButton) return;
  const puzzle = dailyPuzzle();
  const done = state.counters && state.counters.daily.lastDate === dateKey();
  const available = Boolean(puzzle && !done);
  els.dailyButton.disabled = !available;
  els.dailyButton.textContent = done ? "Back tomorrow!" : "Daily Hunt";
  const cardDailyBtn = document.querySelector("[data-v145-daily-button]");
  if (cardDailyBtn) {
    cardDailyBtn.disabled = !available;
    cardDailyBtn.textContent = done ? "Back tomorrow!" : "Daily Hunt";
  }
  const cardDailyThumb = document.querySelector("[data-v145-daily-thumb]");
  if (cardDailyThumb) {
    if (puzzle) {
      cardDailyThumb.src = puzzle.imageA;
      cardDailyThumb.alt = `Today's picture preview: ${puzzle.title || "Daily Hunt"}`;
      cardDailyThumb.classList.toggle("is-mirrored", puzzle.mirrored === true);
    }
    cardDailyThumb.setAttribute("role", "button");
    cardDailyThumb.setAttribute("tabindex", available ? "0" : "-1");
    cardDailyThumb.setAttribute("aria-disabled", String(!available));
    cardDailyThumb.setAttribute(
      "aria-label",
      available
        ? `Daily Hunt — ${puzzle.title || "Today's picture"}`
        : `Today's picture complete — ${puzzle?.title || "Back tomorrow!"}`
    );
    cardDailyThumb.classList.toggle("is-done", !available);
  }
  const streak = state.counters?.daily.streak || 0;
  els.dailyStreak.hidden = streak < 1;
  if (streak > 0) {
    els.dailyStreak.replaceChildren(appSvgIcon("sunburst-flame"), node("span", "", `${streak}-day streak`));
  } else {
    els.dailyStreak.replaceChildren();
  }
  renderHomeStickerCard();
}
function playNow() {
  newRun();
}
function startDaily() {
  syncExternalCounters();
  const today = dateKey();
  const category = VALID_CATEGORIES.includes(state.selectedCategory) ? state.selectedCategory : "all";
  const puzzle = dailyPuzzle(today, category);
  if (!puzzle || state.counters.daily.lastDate === today) return;
  newRun({daily:true, puzzle, category});
}
let lastSeriesFirstId = null;

function shuffleArrayInPlace(items) {
  for (let i = items.length - 1; i > 0; i -= 1) {
    const j = randomSetPosition(i + 1);
    [items[i], items[j]] = [items[j], items[i]];
  }
  return items;
}

function buildSeriesOrder(baseList, chipId = state.selectedCategory) {
  if (!Array.isArray(baseList) || !baseList.length) return [];
  const activeChip = typeof chipId === "string" && chipId ? chipId : "all";
  const rawSeen = state.counters && state.counters.seen && Array.isArray(state.counters.seen[activeChip])
    ? state.counters.seen[activeChip]
    : [];
  const seenSet = new Set(rawSeen);

  if (activeChip === "all" && rawSeen.length === 0) {
    const earlyCandidates = baseList.filter(p => {
      const idx = LEVEL_ORDER.indexOf(p.id);
      return idx >= 0 && idx < 8;
    });
    if (earlyCandidates.length > 0) {
      let pickPool = earlyCandidates;
      if (earlyCandidates.length > 1 && lastSeriesFirstId) {
        const alt = earlyCandidates.filter(p => p.id !== lastSeriesFirstId);
        if (alt.length > 0) pickPool = alt;
      }
      const firstPuzzle = pickPool[randomSetPosition(pickPool.length)];
      const rest = baseList.filter(p => p !== firstPuzzle);
      shuffleArrayInPlace(rest);
      const combined = [firstPuzzle, ...rest];
      lastSeriesFirstId = combined[0].id;
      return combined;
    }
  }

  const unseen = [];
  const seen = [];
  for (const puzzle of baseList) {
    if (seenSet.has(puzzle.id)) seen.push(puzzle);
    else unseen.push(puzzle);
  }
  shuffleArrayInPlace(unseen);
  shuffleArrayInPlace(seen);

  const sessionLast = Array.isArray(state.sessionPlayedIds) && state.sessionPlayedIds.length
    ? state.sessionPlayedIds[state.sessionPlayedIds.length - 1]
    : null;
  const seenLast = rawSeen.length ? rawSeen[rawSeen.length - 1] : null;
  const lastPlayedId = (sessionLast && seenSet.has(sessionLast))
    ? sessionLast
    : (seenLast || sessionLast || lastSeriesFirstId);

  if (seen.length > 1 && lastPlayedId && seen[0].id === lastPlayedId) {
    const swapIdx = 1 + randomSetPosition(seen.length - 1);
    [seen[0], seen[swapIdx]] = [seen[swapIdx], seen[0]];
  }

  const combined = [...unseen, ...seen];
  if (combined.length) lastSeriesFirstId = combined[0].id;
  return combined;
}

async function filterCachedSeriesPuzzles(baseList) {
  const fallbackEarly = () => {
    const fromBase = baseList.filter(p => {
      const idx = LEVEL_ORDER.indexOf(p.id);
      return idx >= 0 && idx < 8;
    });
    if (fromBase.length > 0) return fromBase;
    const fromCatalog = LEVEL_ORDER.slice(0, 8)
      .map(id => state.puzzles.find(p => p && p.id === id && !p.mirrored))
      .filter(Boolean);
    return fromCatalog.length > 0 ? fromCatalog : baseList;
  };
  try {
    if (typeof window === "undefined" || !window.caches || typeof window.caches.match !== "function") {
      return fallbackEarly();
    }
    const matches = await Promise.all(
      baseList.map(async puzzle => {
        try {
          if (!puzzle || typeof puzzle.imageA !== "string" || !puzzle.imageA) return null;
          let hit = await window.caches.match(puzzle.imageA, { ignoreSearch: true });
          if (!hit && typeof window.location === "object" && window.location.href) {
            const absUrl = new URL(puzzle.imageA, window.location.href).href;
            hit = await window.caches.match(absUrl, { ignoreSearch: true });
          }
          return hit ? puzzle : null;
        } catch {
          return null;
        }
      })
    );
    const cached = matches.filter(Boolean);
    return cached.length > 0 ? cached : fallbackEarly();
  } catch {
    return fallbackEarly();
  }
}

function newRun(options = {}) {
  syncExternalCounters();
  const testPlay = options.testPlay === true;
  const daily = !testPlay && options.daily === true;
  const duel = !testPlay && options.duel === true;
  const challenge = !testPlay && options.challenge === true;
  const studio = !testPlay && (options.studio === true || Boolean(options.puzzle && options.puzzle.customStudio === true));
  const picked = testPlay || (!daily && !duel && !challenge && !studio && (options.picked === true || Number.isInteger(options.startIndex)));
  const mode = testPlay || daily || duel
    ? "untimed"
    : studio
      ? (["untimed", "timed"].includes(options.mode) ? options.mode : "untimed")
      : challenge
        ? (["untimed", "timed"].includes(options.mode) ? options.mode : state.selectedMode)
        : (Number.isInteger(options.startIndex) ? "untimed" : state.selectedMode);
  const difficulty = testPlay
    ? (DIFFICULTIES[options.difficulty] ? options.difficulty : state.selectedDifficulty)
    : duel
      ? (DIFFICULTIES[options.difficulty] ? options.difficulty : (options.homeDuel ? state.selectedDifficulty : (state.lastDailyDuel?.difficulty || state.selectedDifficulty)))
      : (challenge || studio)
        ? (DIFFICULTIES[options.difficulty] ? options.difficulty : state.selectedDifficulty)
        : state.selectedDifficulty;
  const activeCategory = VALID_CATEGORIES.includes(options.category)
    ? options.category
    : (VALID_CATEGORIES.includes(state.selectedCategory) ? state.selectedCategory : "all");
  const baseList = testPlay
    ? [options.puzzle]
    : duel || challenge || studio
      ? [options.puzzle]
      : daily
        ? [options.puzzle || dailyPuzzle(dateKey(), activeCategory)]
        : freeTierSeriesList(filteredPuzzles(), !testPlay && !daily && !duel && !challenge && !studio && !picked);
  const isSeriesRun = !testPlay && !daily && !duel && !challenge && !studio && !picked;

  const launchWithList = list => {
    if (!Array.isArray(list) || !list.length || !list[0]) return;
    if (!studio && list.some(item => {
      const original = state.puzzles.find(p => p.id === (item.mirrorOf || item.id) && !p.mirrored);
      return !original;
    })) {
      showStatus(`${difficultyName(difficulty)} pictures are not available. Generate and install the difficulty variants first.`, true);
      return;
    }
    // v14.20 r3 H1: Test play of a Family Plus level needs Family Plus too.
    if (testPlay && list[0] && isPlusLocked(list[0])) {
      showFreeLimit(list[0]);
      return;
    }
    if ((challenge || duel) && !studio && list[0] && isPlusLocked(list[0]) && !isTodaysDailyPuzzle(list[0])) {
      showFreeLimit(list[0]);
      return;
    }
    if (!testPlay && !daily && !duel && !challenge && !studio) {
      const firstTarget = Number.isInteger(options.startIndex) && mode !== "timed" ? list[options.startIndex] : list[0];
      if (firstTarget && isPlusLocked(firstTarget)) {
        showFreeLimit(firstTarget);
        return;
      }
    }
    showStatus("");
    leaveActiveRun();
    let resolvedStartIndex = testPlay ? 0 : (Number.isInteger(options.startIndex) ? options.startIndex : 0);
    if (!testPlay && !daily && !challenge && !studio && Number.isInteger(options.startIndex)) {
      const unlocked = unlockedFilteredIndices(list);
      if (state.selectedCategory !== "all" && (resolvedStartIndex < 0 || resolvedStartIndex >= list.length || !unlocked.has(resolvedStartIndex))) {
        const byGlobalId = LEVEL_ORDER[resolvedStartIndex]
          ? list.findIndex(p => p.id === LEVEL_ORDER[resolvedStartIndex])
          : -1;
        if (byGlobalId >= 0 && unlocked.has(byGlobalId)) {
          resolvedStartIndex = byGlobalId;
        }
      }
      if (!unlocked.has(resolvedStartIndex) || resolvedStartIndex < 0 || resolvedStartIndex >= list.length) return;
    }
    if (testPlay) {
      state.testPlayCountersBackup = cloneCountersSnapshot(state.counters);
      document.body.dataset.testPlay = "true";
    }
    const firstAttempt = !testPlay && !duel && !challenge && !studio && !state.counters.firstPuzzle && !state.counters.firstPlay && !state.counters.firstOverall;
    const firstOrderIdx = LEVEL_ORDER.indexOf(list[0].id);
    state.run = {
      mode, difficulty, kind: duel ? "duel" : studio ? "studio" : daily ? "daily" : challenge ? "challenge" : "levels",
      customStudio: studio,
      testPlay,
      testSetId: testPlay && Number.isInteger(options.setId) ? options.setId : 0,
      sourcePuzzle: testPlay ? options.puzzle : null,
      category: (challenge || studio)
        ? "all"
        : ((duel || daily) ? activeCategory : state.selectedCategory),
      picked, levelRevealed: false, revealedIdx: new Set(), revealHoldMs: 0,
      list, levelIndex: testPlay || mode === "timed" || daily || challenge || studio ? 0 : resolvedStartIndex, phase:"loading", found:new Set(), levelsCleared:0,
      totalFinds:0, totalMisses:0, totalHints:0, score:0, levelScore:0, timeRemaining:0, timeLimit:0,
      setIndex:0, setTheme:"objects", activeDifferences:[],
      missTimes:[], cooldownUntil:0, mashed:false, highMisses:false, finalized:false, revealed:false,
      hintAvailable:true, hintElapsedMs:0, hintUses:0, lastFindAt:null, noFindElapsedMs: testPlay ? REVEAL_NO_FIND_MS : 0, hintBoostUsed:false,
      modeFirstAttempt: !testPlay && !duel && !challenge && !studio && !state.counters[mode].firstPuzzleStarted,
      initialOverall: !testPlay && !duel && !challenge && !studio && !state.counters.firstOverall, firstLevelFinished:false,
      firstAttempt, firstLevelFlagged:false, firstLevelMisses:0, levelMisses:0,
      coachEligible: !testPlay && firstAttempt && !daily && !challenge && !studio && firstOrderIdx >= 0 && firstOrderIdx < 8,
      coachElapsedMs:0, coachLastAt:0, firstFindMade:false,
      coachLowCount:0, coachMidCount:0, coachMissCount:0,
      betweenElapsedMs:0, betweenShownSecond:0, showTip:true,
      dailyDate: daily ? dateKey() : null,
      testUnlock: testPlay || state.testSessionFlagged,
      elapsedMs: 0, levelStartElapsedMs: 0, levelElapsedMs: 0, duelElapsedMs: 0,
      duelFromHome: duel && options.homeDuel === true,
      hasChildBenchmark: duel && (options.hasChildBenchmark === true || (!options.homeDuel && safeInt(options.childElapsedMs) > 0)),
      childElapsedMs: duel ? safeInt(options.childElapsedMs) : 0,
      childFinds: duel ? (options.homeDuel ? 0 : safeInt(options.childFinds ?? state.lastDailyDuel?.childFinds ?? 5, 0, 10)) : 0
    };
    if (daily && list[0]) {
      state.todayDailyPlayed = {
        day: state.run.dailyDate,
        category: activeCategory,
        id: list[0].id
      };
    }
    if (!testPlay && !duel && !challenge && !studio) recordPlayStart(mode);
    if (firstAttempt && !testPlay) {
      state.counters.firstPuzzle = {mode, puzzleId:list[0].id, finished:false, flagged:false};
      persistCounters();
    }
    state.pendingSaveEntry = null;
    state.savePrompted = false;
    startLevel();
    if (!studio && !testPlay && list[0]) {
      const currentBaseId = list[0].mirrorOf || list[0].id;
      const nextUncleared = nextUnclearedPuzzleForWarm(currentBaseId);
      if (nextUncleared) {
        enqueueWarmUrls(puzzleWarmImageUrls(nextUncleared));
      }
    }
    startFrames();
  };

  state.offlineRunToken = (state.offlineRunToken || 0) + 1;
  const runToken = state.offlineRunToken;
  if (isSeriesRun && typeof navigator !== "undefined" && navigator.onLine === false) {
    return filterCachedSeriesPuzzles(baseList)
      .then(filtered => {
        if (runToken !== state.offlineRunToken) return;
        launchWithList(buildSeriesOrder(filtered, activeCategory));
      })
      .catch(() => {
        if (runToken !== state.offlineRunToken) return;
        const early = LEVEL_ORDER.slice(0, 8)
          .map(id => state.puzzles.find(p => p && p.id === id && !p.mirrored))
          .filter(Boolean);
        launchWithList(buildSeriesOrder(early.length ? early : baseList, activeCategory));
      });
  }

  const list = isSeriesRun ? buildSeriesOrder(baseList, activeCategory) : baseList;
  launchWithList(list);
}

function clearDuelTurnOverlay() {
  if (state.duelTurnOverlayTimer) {
    window.clearTimeout(state.duelTurnOverlayTimer);
    state.duelTurnOverlayTimer = 0;
  }
  document.querySelectorAll("[data-v145-turn-overlay]").forEach(el => el.remove());
}

function showDuelTurnOverlay(run) {
  clearDuelTurnOverlay();
  if (!run || run.kind !== "duel") return;
  const gameView = $("gameView");
  if (!gameView) return;

  const isGrownUp = Boolean(run.hasChildBenchmark);
  const turnKey = isGrownUp ? "grownup" : "kid";
  const turnTitle = isGrownUp ? "Grown-up's turn" : "Kid's turn";
  const turnSub = isGrownUp ? "Can you beat the kid's time?" : "Find all 5 differences!";
  const reducedMotion = Boolean(
    window.matchMedia &&
    window.matchMedia("(prefers-reduced-motion: reduce)").matches
  );

  const overlay = node(
    "div",
    `v145-turn-overlay ${reducedMotion ? "is-reduced-motion" : "is-burst"}`
  );
  overlay.setAttribute("data-v145-turn-overlay", turnKey);
  overlay.setAttribute("data-v145-turn-reduced", String(reducedMotion));
  overlay.setAttribute("role", "status");
  overlay.setAttribute("aria-live", "polite");

  const card = node("div", "v145-turn-burst-card");
  card.setAttribute("data-v145-turn-card", "true");

  const eyebrow = node("p", "eyebrow v145-turn-eyebrow", "Family Duel");
  const titleEl = node("strong", "v145-turn-title", turnTitle);
  titleEl.setAttribute("data-v145-turn-title", "true");
  const subEl = node("span", "v145-turn-sub", turnSub);
  subEl.setAttribute("data-v145-turn-sub", "true");

  card.append(eyebrow, titleEl, subEl);
  overlay.append(card);
  gameView.append(overlay);

  state.duelTurnOverlayTimer = window.setTimeout(() => {
    clearDuelTurnOverlay();
  }, 1500);
}

function startLevel() {
  const run = state.run;
  if (!run || run.finalized) return;

  const sourcePuzzle = run.list[run.levelIndex];
  if (!sourcePuzzle) {
    finishRun("completed");
    return;
  }
  if (run.kind === "levels" && !run.customStudio && isPlusLocked(sourcePuzzle)) {
    finishRun("completed");
    showFreeLimit(sourcePuzzle);
    return;
  }

  // Fresh set per play, including retries, mirrored Daily and Family Duel.
  // The active level owns its selected B image and five difference coordinates.
  if (!run.customStudio && (run.difficulty === "easy" || run.difficulty === "hard")) {
    const pairId = sourcePuzzle.mirrorOf || sourcePuzzle.id;
    const base = (!sourcePuzzle.mirrored
      ? sourcePuzzle
      : state.puzzles.find(item => item.id === pairId && !item.mirrored)) || sourcePuzzle;
    const variant = (sourcePuzzle.variants || base.variants)?.[run.difficulty];
    if (
      base && variant &&
      typeof base.imageB === "string" &&
      typeof variant.imageB === "string" &&
      typeof variant.byteDistinct !== "boolean"
    ) {
      void checkImagePairByteDistinct(base.imageB, variant.imageB).then(distinct => {
        variant.byteDistinct = distinct;
        variant.probedImageB = variant.imageB;
      });
    }
  }
  const fixedZero = run.kind === "daily" || run.kind === "duel" || run.kind === "challenge" || run.kind === "studio" || run.customStudio === true;
  const chosen = run.testPlay
    ? resolveExplicitPuzzleSet(sourcePuzzle, run.testSetId, run.difficulty)
    : choosePuzzleSet(sourcePuzzle, run.difficulty, fixedZero ? { fixedZero: true, bestSpread: run.kind === "daily" } : {});
  if (!chosen) { showStatus("Pictures for this difficulty are missing.", true); returnHome(); return; }
  const puzzle = {
    ...sourcePuzzle,
    imageB: chosen.imageB,
    differences: chosen.differences,
    pip: chosen.pip ?? sourcePuzzle.pip
  };
  run.list[run.levelIndex] = puzzle;
  if (run.kind === "levels" && !run.customStudio && !run.testPlay) {
    const baseId = puzzle.mirrorOf || puzzle.id;
    if (baseId && LEVEL_ORDER.includes(baseId)) {
      const existingIdx = state.sessionPlayedIds.indexOf(baseId);
      if (existingIdx >= 0) state.sessionPlayedIds.splice(existingIdx, 1);
      state.sessionPlayedIds.push(baseId);
    }
    if (!run.picked && baseId && LEVEL_ORDER.includes(baseId) && state.counters) {
      const chipId = VALID_CATEGORIES.includes(run.category) ? run.category : "all";
      if (!state.counters.seen || typeof state.counters.seen !== "object" || Array.isArray(state.counters.seen)) {
        state.counters.seen = {};
      }
      const prevSeen = Array.isArray(state.counters.seen[chipId])
        ? state.counters.seen[chipId].filter(id => LEVEL_ORDER.includes(id))
        : [];
      const nextSeen = prevSeen.filter(id => id !== baseId);
      nextSeen.push(baseId);
      const chipIds = state.puzzles
        .filter(p => !p.mirrored && LEVEL_ORDER.includes(p.id) && matchesSelectedCategory(p, chipId))
        .map(p => p.id);
      if (chipIds.length > 0 && chipIds.every(id => nextSeen.includes(id))) {
        state.counters.seen[chipId] = [baseId];
      } else {
        state.counters.seen[chipId] = nextSeen.slice(-LEVEL_ORDER.length);
      }
      const prevMet = Array.isArray(state.counters.met)
        ? state.counters.met.filter(id => LEVEL_ORDER.includes(id))
        : [];
      if (!prevMet.includes(baseId)) {
        prevMet.push(baseId);
      }
      state.counters.met = [...new Set(prevMet)].slice(0, LEVEL_ORDER.length);
      persistCounters();
    }
  }
  run.setIndex = chosen.id;
  run.setTheme = chosen.theme || "objects";
  run.activeDifferences = chosen.differences;
  run.phase = "loading";
  run.found = new Set();
  run.revealedIdx = new Set();
  run.revealHoldMs = 0;
  run.missTimes = [];
  run.cooldownUntil = 0;
  run.hintUses = 0;
  run.lastFindAt = null;
  run.firstLevelMisses = 0;
  run.levelMisses = 0;
  run.levelScore = 0;
  run.levelStartElapsedMs = run.elapsedMs || 0;
  run.levelElapsedMs = 0;
  run.levelStartedAt = performance.now();
  run.noFindElapsedMs = run.testPlay ? REVEAL_NO_FIND_MS : 0;
  run.hintBoostUsed = false;
  run.missStreak = 0;
  run.coachLowSpoken = false;
  run.coachLowPending = false;
  run.coachMidSpoken = false;
  run.coachMissSpoken = false;
  run.hintTarget = -1;
  run.levelRevealed = false;
  window.clearTimeout(state.clearLevelHandle);
  state.clearLevelHandle = null;
  window.clearTimeout(state.clearLevelCapHandle);
  state.clearLevelCapHandle = null;
  window.clearTimeout(state.revealHoldHandle);
  state.revealHoldHandle = null;
  clearDuelTurnOverlay();
  closePlayMore();
  run.betweenElapsedMs = 0;
  run.timeLimit = levelTime(puzzle);
  run.timeRemaining = run.timeLimit;
  state.lastFrameAt = null;

  if (run.testPlay) {
    document.body.dataset.testPlay = "true";
  } else {
    delete document.body.dataset.testPlay;
  }

  els.gameModeLabel.textContent = run.testPlay
    ? "Test play · not saved"
    : run.kind === "duel"
      ? (run.customStudio
          ? `Custom Duel · ${difficultyName(run.difficulty)}`
          : `Family Duel · ${difficultyName(run.difficulty)} · ${labelForCategory(run.category)}`)
      : run.customStudio
        ? `Puzzle Studio · ${run.mode === "timed" ? "Timed" : "Untimed"} · ${difficultyName(run.difficulty)}`
        : run.kind === "daily"
          ? `Daily Hunt · ${difficultyName(run.difficulty)}`
          : run.kind === "challenge"
            ? `Challenge · ${run.mode === "timed" ? "Timed" : "Untimed"} · ${difficultyName(run.difficulty)}`
            : `${run.mode === "timed" ? "Timed" : "Untimed"} · ${difficultyName(run.difficulty)} · ${labelForCategory(run.category)}`;
  els.puzzleHeading.textContent = run.kind === "duel"
    ? (run.hasChildBenchmark ? "Grown-up's turn" : "Kid's turn")
    : run.customStudio
      ? "Custom Puzzle"
      : run.kind === "daily"
        ? "Daily Hunt"
        : run.kind === "challenge"
          ? "Challenge"
          : `Level ${globalLevelIndex(puzzle) + 1}`;
  const baseTitle = puzzle.title || `Find ${puzzle.differences.length} differences`;
  const themeLabel = chosen.id !== 0 && typeof chosen.label === "string"
    ? chosen.label.trim().slice(0, 13)
    : "";
  if (themeLabel) {
    const fullTitle = `${baseTitle} · ${themeLabel}`;
    els.puzzleTitle.textContent = "";
    els.puzzleTitle.append(
      node("span", "v149-title-full", fullTitle),
      node("span", "v149-title-short", themeLabel)
    );
    els.puzzleTitle.setAttribute("aria-label", fullTitle);
    els.puzzleTitle.setAttribute("data-v149-theme", run.setTheme);
  } else {
    els.puzzleTitle.textContent = baseTitle;
    els.puzzleTitle.removeAttribute("aria-label");
    els.puzzleTitle.removeAttribute("data-v149-theme");
  }
  els.levelCount.textContent = `${run.levelIndex + 1} / ${run.list.length}`;
  els.timerPanel.hidden = run.mode !== "timed";
  els.duelClock.hidden = run.kind !== "duel";
  els.scoreMetric.hidden = run.kind === "duel";
  els.scoreMetric.querySelector(".metric-name").textContent = "Total";
  els.missingImagesNotice.hidden = true;

  els.imageA.classList.toggle("is-mirrored", puzzle.mirrored === true);
  els.imageB.classList.toggle("is-mirrored", puzzle.mirrored === true);
  // Preserve the instruction slot for the entire level: no image reflow.
  els.imageInstructions.hidden = false;
  els.imageInstructions.style.visibility = run.showTip ? "visible" : "hidden";
  els.imageInstructions.textContent = "Tap a difference in either picture!";
  els.imageA.alt = `Picture A: ${puzzle.title || "puzzle"}`;
  els.imageB.alt = `Picture B: ${puzzle.title || "puzzle"}`;

  const ratio = `${puzzle.width} / ${puzzle.height}`;
  els.imageStageA.style.aspectRatio = ratio;
  els.imageStageB.style.aspectRatio = ratio;
  els.imageA.width = puzzle.width;
  els.imageA.height = puzzle.height;
  els.imageB.width = puzzle.width;
  els.imageB.height = puzzle.height;
  els.imageA.decoding = "async";
  els.imageB.decoding = "async";
  els.imageA.removeAttribute("loading");
  els.imageB.removeAttribute("loading");

  clearNextLevelPreload();
  clearHintsAndMarks();
  updateHUD();
  els.gameMessage.removeAttribute("data-v145-find-what");
  els.gameMessage.removeAttribute("data-v145-find-count");
  setGameMessage("Loading pictures…");
  showView("gameView");
  if (run.kind === "duel") {
    showDuelTurnOverlay(run);
  }

  const generation = ++state.imageGeneration;
  let ready = 0;
  let failed = false;
  const loadedSides = new Set();

  const loaded = side => {
    if (
      !state.run ||
      state.run !== run ||
      generation !== state.imageGeneration ||
      failed ||
      loadedSides.has(side)
    ) return;

    loadedSides.add(side);
    ready += 1;

    if (ready === 2) {
      run.phase = "playing";
      if (run.kind !== "duel" && run.kind !== "challenge" && !run.customStudio && !run.testPlay) {
        state.counters.puzzlesPlayed += 1;
        persistCounters();
      }
      run.coachElapsedMs = 0;
      run.coachLastAt = 0;
      state.lastFrameAt = null;
      setGameMessage(`Find all ${puzzle.differences.length}!`);
      updateHUD();
      maybePlayThemeCoachClip(run, puzzle);
      preloadNextLevel(run);
    }
  };

  const error = () => {
    if (generation !== state.imageGeneration) return;
    failed = true;
    els.missingImagesNotice.hidden = false;
    setGameMessage("Pictures are missing. Add the image files to play.");
  };

  for (const [img, src, side] of [
    [els.imageA, puzzle.imageA, "A"],
    [els.imageB, puzzle.imageB, "B"]
  ]) {
    img.onload = () => loaded(side);
    img.onerror = error;
    img.removeAttribute("src");
    img.src = src;
    if (img.complete && img.naturalWidth > 0) loaded(side);
  }
}

function clearNextLevelPreload() {
  if (Array.isArray(state.preloadLinks)) {
    for (const link of state.preloadLinks) {
      if (link && link.parentNode) link.parentNode.removeChild(link);
    }
  }
  state.preloadLinks = [];
  document.querySelectorAll('link[data-next-preload="true"]').forEach(link => link.remove());
}

function preloadNextLevel(run) {
  clearNextLevelPreload();
  if (!run || run.finalized || !Array.isArray(run.list)) return;
  const nextPuzzle = run.list[run.levelIndex + 1];
  if (!nextPuzzle) return;
  const pairId = nextPuzzle.mirrorOf || nextPuzzle.id;
  const original = state.puzzles.find(item => item.id === pairId && !item.mirrored);
  const base = original || nextPuzzle;
  const fixedZero = run.kind === "daily" || run.kind === "duel" || run.kind === "challenge" || run.kind === "studio" || run.customStudio === true;
  const previewSet = choosePuzzleSet(nextPuzzle, run.difficulty, fixedZero ? { persist: false, fixedZero: true, bestSpread: run.kind === "daily" } : { persist: false });
  const nextImageA = nextPuzzle.imageA || base.imageA;
  const nextImageB = previewSet?.imageB || nextPuzzle.imageB || base.imageB;
  const urls = [...new Set([nextImageA, nextImageB].filter(Boolean))].slice(0, 2);
  for (const href of urls) {
    const link = document.createElement("link");
    link.rel = "preload";
    link.as = "image";
    link.href = href;
    link.dataset.nextPreload = "true";
    document.head.append(link);
    state.preloadLinks.push(link);
  }
}

function clearHintsAndMarks() {
  window.clearTimeout(state.hintGlowHandle);
  els.marksA.replaceChildren();
  els.marksB.replaceChildren();
  els.glowA.replaceChildren();
  els.glowB.replaceChildren();
}

function updateHUD() {
  const run = state.run;
  if (!run) return;

  els.foundCount.textContent =
    `${run.found.size} / ${run.list[run.levelIndex]?.differences.length || 5}`;
  els.scoreCount.textContent = String(run.score);
  els.totalFinds.textContent = String(run.totalFinds);
  els.totalMisses.textContent = String(run.totalMisses);
  els.totalHints.textContent = String(run.totalHints);
  els.totalCleared.textContent = String(run.levelsCleared);

  els.hintCooldownLabel.textContent = run.mode === "untimed"
    ? (run.hintAvailable ? "• Ready" : `• ${Math.max(0, Math.ceil((hintRechargeMs(run.list[run.levelIndex]) - run.hintElapsedMs) / 1000))}s`)
    : `• ${Math.max(0, timedHintLimit(run.list[run.levelIndex]) - run.hintUses)}`;

  els.hintButton.disabled = run.phase !== "playing" ||
    (run.mode === "untimed" && !run.hintAvailable) ||
    (run.mode === "timed" && run.hintUses >= timedHintLimit(run.list[run.levelIndex]));
  const revealRemaining = Math.max(0, REVEAL_NO_FIND_MS - run.noFindElapsedMs);
  els.revealButton.disabled = run.phase !== "playing" || revealRemaining > 0;
  const isSeriesNextLevel = run.kind === "levels" && !run.picked && run.levelIndex < run.list.length - 1;
  els.revealStatus.textContent = revealRemaining > 0
    ? `Available after ${Math.ceil(revealRemaining / 1000)}s without a find.`
    : isSeriesNextLevel
      ? "Shows the leftover differences, then the next level. This level isn't saved."
      : "Shows the leftover differences, then this game ends. This level isn't saved.";

  const left = Math.max(0, run.timeRemaining);

  els.timerText.textContent = `${Math.ceil(left)} s`;
  els.timerTrack.setAttribute("aria-valuemax", String(run.timeLimit));
  els.timerTrack.setAttribute("aria-valuenow", String(Math.ceil(left)));
  els.timerFill.style.width =
    `${run.timeLimit ? clamp(left / run.timeLimit, 0, 1) * 100 : 0}%`;

  els.timerPanel.classList.toggle("is-final", left <= 10);
  els.timerPanel.classList.toggle("is-urgent", left <= 15);
  els.timerPanel.classList.toggle("is-warning", left <= 30 && left > 15);
  if (run.kind === "duel") els.duelClock.textContent = duelTime(run.duelElapsedMs);
  document.querySelectorAll(".star-progress .star-slot").forEach((star, i) => {
    star.hidden = i >= run.list[run.levelIndex]?.differences.length;
    star.classList.toggle("filled", i < run.found.size);
  });
}

function setGameMessage(message) {
  els.gameMessage.textContent = message;
}

function canAdvanceClock() {
  const demoOverlay = $("demoOverlay");
  return state.run &&
    state.view === "gameView" &&
    state.run.phase === "playing" &&
    !document.hidden &&
    !(demoOverlay && !demoOverlay.hidden) &&
    !els.gateDialog.open &&
    !els.tipsDialog.open &&
    !els.nicknameDialog.open;
}

function pickRandomUnfoundIndex(run) {
  if (!run || !run.list || !run.list[run.levelIndex]) return -1;
  const diffs = run.list[run.levelIndex].differences;
  if (!Array.isArray(diffs)) return -1;
  const unfound = [];
  for (let i = 0; i < diffs.length; i += 1) {
    if (!run.found.has(i) && !(run.revealedIdx instanceof Set && run.revealedIdx.has(i))) {
      unfound.push(i);
    }
  }
  if (!unfound.length) return -1;
  if (unfound.includes(run.hintTarget)) {
    state.lastHintPickedIndex = run.hintTarget;
    state.lastHintWasFirstUnfound = run.hintTarget === unfound[0];
    return run.hintTarget;
  }
  if (unfound.length === 1) {
    state.lastHintPickedIndex = unfound[0];
    state.lastHintWasFirstUnfound = true;
    return unfound[0];
  }
  const firstUnfound = unfound[0];
  let pool = unfound.filter(i => i !== run.hintTarget);
  if (!pool.length) pool = unfound.slice();
  if (state.lastHintWasFirstUnfound && pool.length > 1) {
    const nonFirst = pool.filter(i => i !== firstUnfound);
    if (nonFirst.length) pool = nonFirst;
  }
  const chosen = pool[randomSetPosition(pool.length)];
  state.lastHintPickedIndex = chosen;
  state.lastHintWasFirstUnfound = chosen === firstUnfound;
  return chosen;
}
window.pickRandomUnfoundIndex = pickRandomUnfoundIndex;

function frame(timestamp) {
  const delta = state.lastFrameAt === null ? 0 : Math.max(0, Math.min(1000, timestamp - state.lastFrameAt));
  state.lastFrameAt = timestamp;
  const run = state.run;
  if (run && canAdvanceClock()) {
    run.elapsedMs += delta;
    run.levelElapsedMs = (run.levelElapsedMs || 0) + delta;
    run.noFindElapsedMs += delta;
    if (run.kind === "duel") run.duelElapsedMs += delta;
    if (run.mode === "timed") {
      run.timeRemaining = Math.max(0, run.timeRemaining - delta / 1000);
      if (run.timeRemaining <= 0) finishRun("timeout");
      else maybeTriggerCoachLow(run);
    } else if (!run.hintAvailable) {
      run.hintElapsedMs += delta;
      const recharged = run.hintElapsedMs >= hintRechargeMs(run.list[run.levelIndex]);
      const boosted = !run.hintBoostUsed && run.noFindElapsedMs >= HINT_READY_NO_FIND_MS;
      if (recharged || boosted) {
        if (boosted) run.hintBoostUsed = true;
        run.hintAvailable = true;
        run.hintElapsedMs = 0;
        setGameMessage("A hint is ready!");
      }
    }
    const ghostActive = typeof window.isGhostBlockingCoach === "function" && window.isGhostBlockingCoach(run);
    if (state.run === run && run.coachEligible && !run.firstFindMade && !ghostActive) {
      run.coachElapsedMs += delta;
      const interval = Math.floor(run.coachElapsedMs / 15000);
      if (interval > run.coachLastAt) {
        run.coachLastAt = interval;
        const diffIndex = pickRandomUnfoundIndex(run);
        if (diffIndex >= 0) {
          const diff = run.list[run.levelIndex].differences[diffIndex];
          if (interval >= 3) {
            pulseFirstFind(diff);
          } else {
            run.hintTarget = diffIndex;
            glowHint(diff);
          }
        }
      }
    }
    if (state.run === run) updateHUD();
  }
  const demoOverlay = $("demoOverlay");
  if (
    run &&
    state.view === "gameView" &&
    run.phase === "timeout-revealing" &&
    !document.hidden &&
    !(demoOverlay && !demoOverlay.hidden) &&
    !els.gateDialog.open &&
    !els.tipsDialog.open &&
    !els.nicknameDialog.open
  ) {
    run.timeoutRevealHoldMs = (run.timeoutRevealHoldMs || 0) + delta;
    const holdLimit = run.timeoutRevealTargetMs || 1200;
    if (run.timeoutRevealHoldMs >= holdLimit) {
      run.timeoutRevealDone = true;
      finishRun("timeout");
    }
  }
  if (
    run &&
    state.view === "gameView" &&
    run.phase === "revealing" &&
    !document.hidden &&
    !(demoOverlay && !demoOverlay.hidden) &&
    !els.gateDialog.open &&
    !els.tipsDialog.open &&
    !els.nicknameDialog.open
  ) {
    run.revealHoldMs = (run.revealHoldMs || 0) + delta;
    if (run.revealHoldMs >= 4000) {
      endRevealHold(run);
    }
  }
  if (run && state.view === "betweenView" && run.phase === "between" &&
    !document.hidden && !els.gateDialog.open && !els.tipsDialog.open) {
    run.betweenElapsedMs += delta;
    if (run.betweenElapsedMs >= 4500) nextLevel();
    else if (run.betweenElapsedMs >= 1500) {
      const remaining = Math.ceil((4500 - run.betweenElapsedMs) / 1000);
      if (remaining !== run.betweenShownSecond) {
        run.betweenShownSecond = remaining;
        els.nextLevelButton.textContent = `Next level in ${remaining}…`;
      }
    }
  }
  state.frameId = window.requestAnimationFrame(frame);
}

function startFrames() {
  if (state.frameId) return;
  state.lastFrameAt = null;
  state.frameId = window.requestAnimationFrame(frame);
}

function currentSlop() {
  const run = state.run;
  if (!run) return 0;
  const lastIndex = run.list.length - 1;

  return lastIndex === 0
    ? 0.0135
    : 0.0135 * (1 - run.levelIndex / lastIndex);
}

// Forgiving hitbox: +5% radius per counted miss after the second in a row,
// up to +15%. Reset on a find and at level start; mash-throttled taps never count.
function hitboxBonus(run) {
  const streak = run && Number.isFinite(run.missStreak) ? run.missStreak : 0;
  return Math.min(1.15, 1 + 0.05 * Math.max(0, streak - 2));
}

function effectiveRadiusPixels(difference, imageWidth) {
  const r = difference.r;
  // A size-appropriate minimum without the former 32px floor;
  // cap oversized painted regions to protect random-tap fairness.
  const difficulty = state.run?.difficulty || "medium";
  const cap = .12;
  const bonus = hitboxBonus(state.run);
  const fraction = Math.min(cap, (r + (difficulty === "easy" ? currentSlop() : 0)) * bonus);
  return Math.max(difficultyConfig(difficulty).radius * bonus, fraction * imageWidth);
}

function pickNearestDifference(xPx, yPx, width, height) {
  const run = state.run;
  if (!run) return -1;

  const differences = run.list[run.levelIndex].differences;
  let bestIndex = -1;
  let bestDistance = Infinity;

  differences.forEach((diff, index) => {
    if (run.found.has(index) || (run.revealedIdx instanceof Set && run.revealedIdx.has(index))) return;

    const dx = xPx - displayX(diff) * width;
    const dy = yPx - diff.y * height;
    const distance = Math.hypot(dx, dy);
    const radius = effectiveRadiusPixels(diff, width);

    if (distance <= radius && distance < bestDistance) {
      bestIndex = index;
      bestDistance = distance;
    }
  });

  return bestIndex;
}

function tapImage(event, which) {
  const run = state.run;
  if (!run || run.phase !== "playing") return;

  if (event.detail === 0) {
    setGameMessage(
      "Tap or click the spot you noticed in either picture."
    );
    return;
  }

  // Capture geometry and classify this tap BEFORE any UI changes.
  // This also protects the hit test if a future style moves the tip.
  const surface = which === "A"
    ? els.tapSurfaceA
    : els.tapSurfaceB;

  const bounds = surface.getBoundingClientRect();
  const x = event.clientX - bounds.left;
  const y = event.clientY - bounds.top;

  if (
    x < 0 || y < 0 ||
    x > bounds.width || y > bounds.height
  ) return;

  const found = pickNearestDifference(
    x,
    y,
    bounds.width,
    bounds.height
  );

  // visibility:hidden keeps the instruction's reserved layout space.
  // Never use hidden/display:none for this instruction during a tap.
  if (run.showTip) {
    run.showTip = false;
    els.imageInstructions.style.visibility = "hidden";
  }

  if (found >= 0) {
    markFound(found);
    return;
  }

  const now = performance.now();

  if (now < run.cooldownUntil) {
    setGameMessage(
      "Keep looking! You can still tap a difference."
    );
    return;
  }

  showMissFeedback(which, x, y);
  run.totalMisses += 1;
  run.levelMisses += 1;
  if (run.levelMisses >= 15) {
    run.highMisses = true;
    if (run.firstAttempt) markFirstPuzzleFlagged();
  }
  if (run.levelIndex === 0) {
    run.firstLevelMisses += 1;
    if (run.firstLevelMisses >= 15) markFirstPuzzleFlagged();
  }
  run.missTimes = run.missTimes.filter(
    t => now - t <= MASH_WINDOW_MS
  );
  run.missTimes.push(now);

  if (run.missTimes.length >= 3) {
    run.mashed = true;
    if (run.levelIndex === 0) markFirstPuzzleFlagged();
    run.cooldownUntil = now + MASH_COOLDOWN_MS;
    run.missTimes = [];
    setGameMessage(
      "Try looking carefully. Take your time!"
    );
  } else {
    // Counted miss. The tap that trips the anti-mash detector (above) and taps
    // during its cooldown are mash-throttled: no streak, no penalty.
    run.missStreak = (run.missStreak || 0) + 1;
    if (run.mode === "timed") {
      run.timeRemaining = Math.max(
        0,
        run.timeRemaining - difficultyConfig(run.difficulty).miss
      );
    }
    setGameMessage(
      run.mode === "timed"
        ? `Not this one. Minus ${difficultyConfig(run.difficulty).miss} seconds.`
        : "Not quite. Try another spot!"
    );
  }

  if (
    run.mode === "timed" &&
    run.timeRemaining <= 0
  ) {
    finishRun("timeout");
  } else {
    if (run.missStreak === 2 && now >= run.cooldownUntil) {
      maybeTriggerCoachMiss(run);
    }
    if (run.mode === "timed") {
      maybeTriggerCoachLow(run);
    }
  }

  updateHUD();
}

function showMissFeedback(which, x, y) {
  const stage = which === "A" ? els.imageStageA : els.imageStageB;
  const ripple = node("span", "miss-ripple");
  ripple.style.left = `${x}px`;
  ripple.style.top = `${y}px`;
  const layer = which === "A" ? els.glowA : els.glowB;
  layer.append(ripple);
  stage.classList.remove("is-wobbling");
  void stage.offsetWidth;
  stage.classList.add("is-wobbling");
  window.setTimeout(() => { ripple.remove(); stage.classList.remove("is-wobbling"); }, 480);
}

function markFound(index) {
  const run = state.run;
  if (
    !run ||
    run.found.has(index) ||
    (run.revealedIdx instanceof Set && run.revealedIdx.has(index)) ||
    run.phase !== "playing"
  ) return;

  run.found.add(index);
  run.noFindElapsedMs = 0;
  run.hintBoostUsed = false;
  run.missStreak = 0;
  run.totalFinds += 1;

  if (run.mode === "timed") {
    const now = performance.now();
    const points = Math.round((run.lastFindAt !== null && now - run.lastFindAt <= 3000 ? 150 : 100) * difficultyConfig(run.difficulty).multiplier);
    run.score += points;
    run.levelScore += points;
    run.lastFindAt = now;
  } else if (run.kind !== "duel") {
    const points = Math.round(100 * difficultyConfig(run.difficulty).multiplier);
    run.score += points;
    run.levelScore += points;
  }
  run.firstFindMade = true;
  window.clearTimeout(state.hintGlowHandle);
  els.glowA.replaceChildren();
  els.glowB.replaceChildren();

  const difference =
    run.list[run.levelIndex].differences[index];
  const totalDiffs = run.list[run.levelIndex].differences.length;
  const rawWhat = typeof difference?.what === "string" ? difference.what.trim() : "";
  const whatText = rawWhat ? rawWhat.charAt(0).toUpperCase() + rawWhat.slice(1) : "";

  addRing(difference, false);
  els.gameMessage.setAttribute("data-v145-find-what", whatText);
  els.gameMessage.setAttribute("data-v145-find-count", `${run.found.size} of ${totalDiffs}`);
  setGameMessage(
    whatText
      ? `Nice find! ${whatText} (${run.found.size} of ${totalDiffs}).`
      : `Nice find! ${run.found.size} of ${totalDiffs}.`
  );
  const isLastFind = run.found.size === run.list[run.levelIndex].differences.length;
  const didSpeak = whatText ? speakFindWhat(whatText) : false;
  if (isLastFind) {
    state.lastFindSpeechInFlight = Boolean(didSpeak);
  } else if (run.found.size === 3 && run.levelIndex % 2 === 1) {
    maybeQueueCoachMid(run);
  }
  els.gameMessage.setAttribute("data-v146b-spoken", String(didSpeak));
  updateHUD();

  if (isLastFind) clearLevel();
}

function visualRingSize(difference, stageWidth, stageHeight) {
  // Visual-only sizing: never used to accept or reject taps.
  const maxDiameter = Math.min(stageWidth, stageHeight) * 0.45;
  const ellipse = Number.isFinite(difference.rx) && difference.rx > 0 &&
    Number.isFinite(difference.ry) && difference.ry > 0;
  const diameterX = 2 * (ellipse ? difference.rx : difference.r) * stageWidth;
  const diameterY = ellipse ? 2 * difference.ry * stageHeight : diameterX;
  return {
    width: clamp(diameterX, 28, maxDiameter),
    height: clamp(diameterY, 28, maxDiameter)
  };
}

function visualRingPosition(difference, width, height) {
  const size = visualRingSize(difference, width, height);
  const halfX = Math.min(size.width / 2, width / 2);
  const halfY = Math.min(size.height / 2, height / 2);
  return {
    left: clamp(displayX(difference) * width, halfX, width - halfX),
    top: clamp(difference.y * height, halfY, height - halfY),
    ...size
  };
}

function addRing(difference, revealed) {
  for (const [stage, marks] of [
    [els.imageStageA, els.marksA],
    [els.imageStageB, els.marksB]
  ]) {
    const position = visualRingPosition(difference, stage.clientWidth, stage.clientHeight);
    const ring = node("span", `find-ring${revealed ? " revealed" : ""}`);
    ring.style.left = `${position.left}px`;
    ring.style.top = `${position.top}px`;
    ring.style.width = `${position.width}px`;
    ring.style.height = `${position.height}px`;
    marks.append(ring);
  }
}

function redrawRings() {
  const run = state.run;
  if (!run || !run.list[run.levelIndex]) return;
  els.marksA.replaceChildren();
  els.marksB.replaceChildren();
  const diffs = run.list[run.levelIndex].differences;
  for (const index of run.found) {
    if (diffs[index]) addRing(diffs[index], false);
  }
  if (run.revealedIdx instanceof Set) {
    for (const index of run.revealedIdx) {
      if (!run.found.has(index) && diffs[index]) addRing(diffs[index], true);
    }
  }
}

function pulseFirstFind(difference) {
  window.clearTimeout(state.hintGlowHandle);
  els.glowA.replaceChildren();
  els.glowB.replaceChildren();
  for (const [stage, layer] of [[els.imageStageA, els.glowA], [els.imageStageB, els.glowB]]) {
    const position = visualRingPosition(difference, stage.clientWidth, stage.clientHeight);
    const ring = node("span", "find-ring coaching-pulse");
    ring.style.left = `${position.left}px`;
    ring.style.top = `${position.top}px`;
    ring.style.width = `${position.width}px`;
    ring.style.height = `${position.height}px`;
    layer.append(ring);
  }
  state.hintGlowHandle = window.setTimeout(() => {
    els.glowA.replaceChildren(); els.glowB.replaceChildren();
  }, 1800);
}

function displayX(difference) {
  const puzzle = state.run?.list[state.run.levelIndex];
  return puzzle?.mirrored ? 1 - difference.x : difference.x;
}

function glowHint(difference) {
  window.clearTimeout(state.hintGlowHandle);

  for (const layer of [els.glowA, els.glowB]) {
    layer.replaceChildren();

    const glow = node(
      "span",
      "hint-quadrant"
    );

    glow.style.left =
      displayX(difference) < 0.5 ? "0%" : "50%";
    glow.style.top =
      difference.y < 0.5 ? "0%" : "50%";

    layer.append(glow);
  }

  state.hintGlowHandle = window.setTimeout(() => {
    els.glowA.replaceChildren();
    els.glowB.replaceChildren();
  }, 1800);
}

// Second hint on the same unfound difference: an exact circle centred on it.
function spotHint(difference) {
  window.clearTimeout(state.hintGlowHandle);

  for (const [stage, layer] of [
    [els.imageStageA, els.glowA],
    [els.imageStageB, els.glowB]
  ]) {
    layer.replaceChildren();
    const size = visualRingSize(difference, stage.clientWidth, stage.clientHeight);
    const diameter = Math.max(56, size.width + 12, size.height + 12);
    const spot = node("span", "hint-spot");
    spot.style.left = `${displayX(difference) * 100}%`;
    spot.style.top = `${difference.y * 100}%`;
    spot.style.width = `${diameter}px`;
    spot.style.height = `${diameter}px`;
    layer.append(spot);
  }

  state.hintGlowHandle = window.setTimeout(() => {
    els.glowA.replaceChildren();
    els.glowB.replaceChildren();
  }, 2400);
}

function useHint() {
  const run = state.run;

  if (
    !run ||
    run.phase !== "playing" ||
    (run.mode === "untimed" && !run.hintAvailable)
  ) return;

  const remaining = pickRandomUnfoundIndex(run);

  if (remaining < 0) return;

  if (run.mode === "timed" && run.hintUses >= timedHintLimit(run.list[run.levelIndex])) return;
  run.totalHints += 1;
  run.hintUses += 1;

  if (run.mode === "untimed") {
    run.hintAvailable = false;
    run.hintElapsedMs = 0;
    if (run.noFindElapsedMs >= HINT_READY_NO_FIND_MS) {
      run.hintBoostUsed = true;
    }
  } else {
    run.timeRemaining = Math.max(
      0,
      run.timeRemaining - difficultyConfig(run.difficulty).hint
    );
  }

  const target = run.list[run.levelIndex].differences[remaining];
  if (run.hintTarget === remaining) {
    spotHint(target);
  } else {
    run.hintTarget = remaining;
    glowHint(target);
  }

  setGameMessage(
    run.mode === "timed"
      ? `Look in the glowing area. Minus ${difficultyConfig(run.difficulty).hint} seconds.`
      : "Look in the glowing area!"
  );

  if (
    run.mode === "timed" &&
    run.timeRemaining <= 0
  ) {
    finishRun("timeout");
  } else if (run.mode === "timed") {
    maybeTriggerCoachLow(run);
  }

  updateHUD();
}

function clearLevel() {
  const run = state.run;
  if (
    !run ||
    run.phase !== "playing"
  ) return;

  closePlayMore();
  run.phase = "between";
  run.levelsCleared += 1;
  const clearedPuzzle = run.list[run.levelIndex];
  const clearedId = clearedPuzzle.mirrorOf || clearedPuzzle.id;
  if (run.kind === "levels" && !run.customStudio && !run.testUnlock && !run.levelRevealed && !run.testPlay &&
    LEVEL_ORDER.includes(clearedId)) {
    let countersChanged = false;
    if (!state.counters.clearedLevels.includes(clearedId)) {
      state.counters.clearedLevels.push(clearedId);
      countersChanged = true;
    }
    const clearedSetId = Number.isInteger(run.setIndex) && run.setIndex >= 0 && run.setIndex <= 4
      ? run.setIndex
      : 0;
    if (!state.counters.setsDone || typeof state.counters.setsDone !== "object" || Array.isArray(state.counters.setsDone)) {
      state.counters.setsDone = {};
    }
    const prevMask = Number.isInteger(state.counters.setsDone[clearedId]) ? state.counters.setsDone[clearedId] : 0;
    const nextMask = (prevMask | (1 << clearedSetId)) & 31;
    if (nextMask !== prevMask || !Object.prototype.hasOwnProperty.call(state.counters.setsDone, clearedId)) {
      state.counters.setsDone[clearedId] = nextMask;
      countersChanged = true;
    }
    if (countersChanged) {
      persistCounters();
    }
  }
  if (run.firstAttempt && !run.customStudio && !run.testUnlock && !run.testPlay && run.levelIndex === 0 && state.counters.firstPuzzle) {
    state.counters.firstPuzzle.finished = !state.counters.firstPuzzle.flagged && !run.mashed && !run.levelRevealed;
    persistCounters();
  }

  if (run.levelIndex === 0 && !run.levelRevealed) {
    run.firstLevelFinished = true;
  }

  if (run.mode === "timed") {
    const bonus = Math.round(Math.floor(run.timeRemaining) * 10 * difficultyConfig(run.difficulty).multiplier);
    run.score += bonus;
    run.levelScore += bonus;
  }

  updateHUD();

  const lastLevel =
    run.levelIndex ===
    run.list.length - 1;

  if (!lastLevel) {
    run.betweenElapsedMs = 0;
    run.betweenShownSecond = 0;
    const betweenEyebrow = document.querySelector("#betweenBanner .eyebrow");
    if (betweenEyebrow) {
      betweenEyebrow.textContent = run.testPlay ? "Test play · nothing was saved" : "Puzzle complete";
    }
    els.nextLevelButton.textContent = "Next level →";
    els.betweenSummary.textContent =
      `${run.levelsCleared} level${run.levelsCleared === 1 ? "" : "s"} cleared. ${run.totalFinds} differences found so far.`;

    els.betweenScore.textContent = `Level +${run.levelScore} · Total ${run.score}`;
  }

  const reducedMotion = Boolean(
    window.matchMedia &&
    window.matchMedia("(prefers-reduced-motion: reduce)").matches
  );
  const holdMs = run.kind === "daily"
    ? (reducedMotion ? 60 : 200)
    : (reducedMotion ? 400 : 900);
  window.clearTimeout(state.clearLevelHandle);
  state.clearLevelHandle = null;
  window.clearTimeout(state.clearLevelCapHandle);
  state.clearLevelCapHandle = null;

  let transitioned = false;
  const doTransition = () => {
    if (transitioned) return;
    transitioned = true;
    window.clearTimeout(state.clearLevelHandle);
    state.clearLevelHandle = null;
    window.clearTimeout(state.clearLevelCapHandle);
    state.clearLevelCapHandle = null;
    if (state.run !== run || run.finalized || run.phase !== "between") return;
    if (lastLevel) {
      finishRun("completed");
    } else {
      run.betweenElapsedMs = 0;
      run.betweenShownSecond = 0;
      showView("betweenView");
    }
  };

  if (!isVoiceEnabled()) {
    state.clearLevelHandle = window.setTimeout(doTransition, holdMs);
    return;
  }

  if (activeVoiceKind === "coach") {
    cancelFindSpeech();
  }

  const clearStartedAt = performance.now();
  const wasVoicePlaying = isVoiceActive();
  const foundAllIdx = foundAllVoiceClips.length > 0
    ? ((Math.max(1, run.levelsCleared) - 1) % foundAllVoiceClips.length)
    : -1;
  const foundAllEntry = foundAllIdx >= 0 ? foundAllVoiceClips[foundAllIdx] : null;
  const mySeqGen = voiceSequenceGen;

  state.lastFindSpeechInFlight = true;
  const queued = queueVoiceLine({
    text: foundAllEntry ? foundAllEntry.text : "You found them all!",
    clipUrl: foundAllEntry ? foundAllEntry.url : null,
    kind: "found-all",
    allowWebSpeech: true,
    shouldStart: () => state.run === run && !run.finalized && run.phase === "between",
    onDone: didPlay => {
      if (mySeqGen !== voiceSequenceGen) return;
      if (state.run !== run || run.finalized || run.phase !== "between") return;
      const elapsed = performance.now() - clearStartedAt;
      const afterDelay = didPlay ? 250 : 0;
      const waitMs = Math.max(afterDelay, holdMs - elapsed);
      window.clearTimeout(state.clearLevelHandle);
      state.clearLevelHandle = window.setTimeout(doTransition, Math.max(0, Math.round(waitMs)));
    },
    onCancel: () => {
      if (state.run !== run || run.finalized || run.phase !== "between") return;
      const elapsed = performance.now() - clearStartedAt;
      const waitMs = Math.max(0, holdMs - elapsed);
      window.clearTimeout(state.clearLevelHandle);
      state.clearLevelHandle = window.setTimeout(doTransition, Math.round(waitMs));
    }
  });

  if (queued || wasVoicePlaying) {
    state.clearLevelCapHandle = window.setTimeout(doTransition, 5000);
  } else {
    state.lastFindSpeechInFlight = false;
    state.clearLevelHandle = window.setTimeout(doTransition, holdMs);
  }
}

function nextLevel() {
  const run = state.run;
  if (
    !run ||
    run.phase !== "between"
  ) return;

  run.levelIndex += 1;
  startLevel();
}

function endRevealHold(run) {
  window.clearTimeout(state.revealHoldHandle);
  state.revealHoldHandle = null;
  if (state.run !== run || run.finalized || run.phase !== "revealing") return;
  const isSeries = run.kind === "levels" && !run.picked;
  const lastLevel = run.levelIndex >= run.list.length - 1;
  if (isSeries && !lastLevel) {
    run.levelIndex += 1;
    startLevel();
  } else {
    finishRun("revealed");
  }
}

function revealAll() {
  const run = state.run;
  if (
    !run ||
    run.phase !== "playing" ||
    run.noFindElapsedMs < REVEAL_NO_FIND_MS
  ) return;

  closePlayMore();
  window.clearTimeout(state.hintGlowHandle);
  els.glowA.replaceChildren();
  els.glowB.replaceChildren();
  run.revealed = true;
  run.levelRevealed = true;
  run.phase = "revealing";
  run.revealHoldMs = 0;
  if (!(run.revealedIdx instanceof Set)) run.revealedIdx = new Set();
  if (run.levelIndex === 0) markFirstPuzzleFlagged();

  run.list[run.levelIndex].differences.forEach(
    (diff, index) => {
      if (!run.found.has(index) && !run.revealedIdx.has(index)) {
        run.revealedIdx.add(index);
        addRing(diff, true);
      }
    }
  );

  els.imageInstructions.hidden = false;
  els.imageInstructions.style.visibility = "visible";
  els.imageInstructions.textContent = "Here they are!";
  setGameMessage("Here they are!");
  updateHUD();

  window.clearTimeout(state.revealHoldHandle);
  state.revealHoldHandle = null;
}

function markFirstPuzzleFlagged() {
  const run = state.run;
  if (!run || !run.firstAttempt || run.levelIndex !== 0 || !state.counters.firstPuzzle) return;
  run.firstLevelFlagged = true;
  state.counters.firstPuzzle.flagged = true;
  state.counters.firstPuzzle.finished = false;
  persistCounters();
}

function markDailyComplete(day) {
  syncExternalCounters();
  const daily = state.counters.daily;
  if (daily.lastDate === day) return;
  const prevDay = yesterdayOf(day);
  const twoDaysAgo = yesterdayOf(prevDay);
  const hadPriorDate = Boolean(daily.lastDate);
  let currentFreeze = safeInt(state.counters.streakFreeze, 0, 99);
  if (daily.lastDate === prevDay) {
    daily.streak += 1;
    state.dailyStreakRestarted = false;
  } else if (daily.lastDate === twoDaysAgo && currentFreeze > 0) {
    currentFreeze -= 1;
    daily.streak += 1;
    state.dailyStreakRestarted = false;
  } else {
    daily.streak = 1;
    state.dailyStreakRestarted = hadPriorDate;
  }
  if (daily.streak > 0 && daily.streak % 7 === 0) {
    currentFreeze = Math.min(99, currentFreeze + 1);
  }
  state.counters.streakFreeze = currentFreeze;
  daily.lastDate = day;
  state.counters.stickers = uniqueDays([...state.counters.stickers, day]).slice(-60);
  persistCounters();
  renderDailyCard();
}

function finalizeCounters(run, reason = "stopped") {
  if (run.finalized) return;
  run.finalized = true;
  if (run.testPlay || run.kind === "duel" || run.kind === "challenge" || run.kind === "studio" || run.customStudio) return; // Test play, Duel, Challenge and Studio change no counters, stickers or boards.

  const good =
    !run.revealed;

  const record =
    state.counters[run.mode];

  if (run.mashed) record.mashedRuns += 1;
  if (run.firstAttempt && !run.testUnlock && state.counters.firstPuzzle) {
    const flagged = run.firstLevelFlagged || run.mashed || run.revealed || run.highMisses;
    state.counters.firstPuzzle.flagged = flagged;
    state.counters.firstPuzzle.finished = run.firstLevelFinished && !flagged;
    if (state.counters.firstOverall) state.counters.firstOverall.finished = run.firstLevelFinished && !flagged;
  }

  if (!run.testUnlock) {
    record.completed += run.levelsCleared;

    if (
      run.modeFirstAttempt &&
      run.firstLevelFinished
    ) {
      record.firstPuzzleCompleted = true;
    }

    if (run.mode === "timed" && run.kind === "levels" && ["timeout", "completed", "revealed"].includes(reason)) {
      if (!run.revealed || run.levelsCleared > 0 || run.score > 0) {
        if (!run.levelRevealed || reason === "timeout") {
          record.bestLevel = Math.max(record.bestLevel, run.levelIndex + 1);
        } else if (run.levelsCleared > 0 && run.levelIndex > 0) {
          record.bestLevel = Math.max(record.bestLevel, run.levelIndex);
        }
        record.bestScore = Math.max(record.bestScore, run.score);
      }
    }

    if (
      good &&
      run.initialOverall &&
      run.firstLevelFinished &&
      state.counters.firstOverall
    ) {
      state.counters.firstOverall.finished = true;
    }
  }

  if (run.kind === "daily" && reason === "completed" && good && !run.testUnlock) markDailyComplete(run.dailyDate);
  persistCounters();
  renderTimedBest();
}

function leaderboardEligible(run, reason) {
  return state.storageOkay && !run.testPlay && !run.testUnlock && !run.customStudio && run.kind === "levels" &&
    !run.revealed &&
    !run.mashed &&
    !run.highMisses &&
    ["timeout", "completed"].includes(reason);
}

function makeEntry(run) {
  return {
    nickname: state.leaderboardStore.getNickname(),
    timestamp: Date.now(),
    level: run.levelIndex + 1,
    levelsCleared: run.levelsCleared,
    misses: run.totalMisses,
    finds: run.totalFinds,
    hints: run.totalHints,
    score: run.score,
    difficulty: run.difficulty
  };
}

function beginTimeoutReveal(run) {
  const puzzle = run.list && run.list[run.levelIndex];
  const diffs = puzzle && Array.isArray(puzzle.differences) ? puzzle.differences : [];
  const hasUnfound = diffs.some((_, index) => !run.found.has(index));
  if (!hasUnfound) {
    run.timeoutRevealDone = true;
    return false;
  }
  closePlayMore();
  window.clearTimeout(state.clearLevelHandle);
  state.clearLevelHandle = null;
  window.clearTimeout(state.revealHoldHandle);
  state.revealHoldHandle = null;
  window.clearTimeout(state.hintGlowHandle);
  els.glowA.replaceChildren();
  els.glowB.replaceChildren();

  const reducedMotion = Boolean(
    window.matchMedia &&
    window.matchMedia("(prefers-reduced-motion: reduce)").matches
  );
  run.timeRemaining = 0;
  run.levelRevealed = true;
  run.phase = "timeout-revealing";
  run.timeoutRevealHoldMs = 0;
  run.timeoutRevealTargetMs = reducedMotion ? 900 : 1200;
  if (!(run.revealedIdx instanceof Set)) run.revealedIdx = new Set();

  diffs.forEach((diff, index) => {
    if (!run.found.has(index) && !run.revealedIdx.has(index)) {
      run.revealedIdx.add(index);
      addRing(diff, true);
    }
  });
  for (const layer of [els.marksA, els.marksB]) {
    layer.querySelectorAll(".find-ring.revealed").forEach(ring => {
      ring.classList.add("timeout-reveal");
      ring.classList.toggle("is-reduced-motion", reducedMotion);
      ring.setAttribute("data-v146b-timeout-reveal", "true");
      ring.setAttribute("data-v146b-reduced-motion", String(reducedMotion));
    });
  }

  els.resultEyebrow.textContent = "Game over";
  els.resultHeading.textContent = "Time's up — that's OK!";
  els.resultDescription.textContent = "Want to try again?";
  els.imageInstructions.hidden = false;
  els.imageInstructions.style.visibility = "visible";
  els.imageInstructions.textContent = "Time's up — that's OK!";
  setGameMessage("Time's up — that's OK! Here are the rest.");
  updateHUD();

  state.revealHoldHandle = window.setTimeout(() => {
    state.revealHoldHandle = null;
    if (state.run !== run || run.finalized) return;
    run.timeoutRevealDone = true;
    finishRun("timeout");
  }, run.timeoutRevealTargetMs);
  return true;
}

function finishRun(reason) {
  const run = state.run;
  if (
    !run ||
    run.finalized
  ) return;

  if (reason === "timeout" && !run.timeoutRevealDone) {
    if (run.phase === "timeout-revealing") return;
    if (beginTimeoutReveal(run)) return;
  }

  window.clearTimeout(state.clearLevelHandle);
  state.clearLevelHandle = null;
  window.clearTimeout(state.revealHoldHandle);
  state.revealHoldHandle = null;
  clearDuelTurnOverlay();
  closePlayMore();
  run.phase = "ended";
  const eligibleDaily = run.kind === "daily" && reason === "completed" && !run.revealed && !run.testUnlock;
  if (eligibleDaily) {
    state.lastDailyDuel = {
      day: run.dailyDate,
      puzzle: run.list[0],
      childElapsedMs: run.elapsedMs,
      difficulty: run.difficulty,
      childFinds: run.totalFinds || 5,
      category: run.category
    };
  }
  finalizeCounters(run, reason);
  if (run.testPlay) {
    restoreTestPlayCounters();
  }
  if (eligibleDaily) {
    state.lastCompletedDaily = {
      day: run.dailyDate,
      elapsedMs: run.elapsedMs,
      finds: run.totalFinds || 5,
      streak: state.counters?.daily?.streak || 1,
      restarted: Boolean(state.dailyStreakRestarted),
      justCompleted: true
    };
    state.newDailyStickerKey = run.dailyDate;
  }
  ++state.imageGeneration;
  clearNextLevelPreload();
  window.clearTimeout(state.hintGlowHandle);

  const isDuel = run.kind === "duel";
  const isFinalDuel = isDuel && Boolean(run.hasChildBenchmark);
  const resultViewEl = $("resultView");
  if (resultViewEl) {
    resultViewEl.setAttribute("data-v145-result-kind", run.kind);
  }

  els.resultEyebrow.textContent = run.testPlay
    ? "Test play · nothing was saved"
    : reason === "timeout"
      ? "Game over"
      : "Run complete";

  els.resultHeading.textContent =
    isDuel ? (isFinalDuel ? "Team hunt done!" : "Kid's turn done!") : run.kind === "daily" && reason === "completed" ? "Back tomorrow!" : reason === "timeout"
      ? "Time's up — that's OK!"
      : reason === "completed"
        ? "You found them all!"
        : reason === "revealed"
          ? "All differences revealed"
          : "Run finished";

  if (run.testPlay) {
    els.resultDescription.textContent = reason === "revealed"
      ? "Revealing answers ends this test play without saving."
      : "Test play complete — nothing was saved.";
  } else if (isDuel) {
    els.resultDescription.textContent = "A family turn just for fun — no scores or counters were changed.";
  } else if (run.kind === "daily" && reason === "completed") {
    const streak = state.counters.daily.streak;
    els.resultDescription.replaceChildren(
      node("span", "", "Daily Hunt complete! "),
      appSvgIcon("spyglass"),
      node("span", "", ` ${streak} ${streak === 1 ? "day" : "days"}`)
    );
  } else {
    els.resultDescription.textContent = reason === "timeout"
      ? "Want to try again?"
      : reason === "completed"
        ? (run.customStudio ? "Custom studio puzzle complete!" : run.kind === "challenge" ? "Challenge puzzle complete!" : "Every level in this category is complete.")
        : reason === "revealed"
          ? "Revealing answers ends this run without saving it."
          : "You can play again any time.";
  }

  const canPassHomeDuel = isDuel && !isFinalDuel && !run.revealed;
  if (canPassHomeDuel) {
    state.lastHomeDuel = {
      day: dateKey(),
      puzzle: run.list[0],
      childElapsedMs: run.duelElapsedMs,
      difficulty: run.difficulty,
      childFinds: run.totalFinds || 5,
      category: run.category
    };
  }
  const kidDuelFinds = safeInt(run.childFinds, 0, 5);
  const kidDuelTime = duelTime(run.childElapsedMs);
  const currentDuelFinds = safeInt(run.totalFinds, 0, 5);
  const currentDuelTime = duelTime(run.duelElapsedMs);

  els.resultScore.hidden = isDuel;
  els.resultScore.textContent = isDuel ? "" : `${run.score} points total`;

  els.resultLevel.textContent =
    String(run.levelIndex + 1);
  els.resultFinds.textContent =
    String(run.totalFinds);
  els.resultCleared.textContent =
    String(run.levelsCleared);
  els.resultMisses.textContent =
    String(run.totalMisses);
  els.resultHints.textContent =
    String(run.totalHints);

  const resultStats = document.querySelector("#resultView .result-stats");
  if (resultStats) {
    resultStats.hidden = isDuel;
    resultStats.querySelectorAll(":scope > div").forEach(tile => {
      if (tile.hasAttribute("data-v142-misses-row")) {
        tile.hidden = true;
      } else {
        tile.hidden = isDuel;
      }
    });
  }
  const missesRow = document.querySelector("[data-v142-misses-row]");
  if (missesRow) missesRow.hidden = true;

  const highFiveBtn = document.querySelector("[data-v142-high-five]");
  if (highFiveBtn) highFiveBtn.hidden = !isFinalDuel;

  const eligible =
    leaderboardEligible(run, reason);

  renderTomorrowTeaser(run.kind === "daily" && reason === "completed");
  els.dailyStickerMessage.hidden = !eligibleDaily;
  els.resultStickerButton.hidden = !eligibleDaily;
  els.duelButton.hidden = !(eligibleDaily || canPassHomeDuel);
  if (eligibleDaily) {
    els.duelButton.textContent = `Grown-up's turn: beat ${duelTime(run.elapsedMs)}?`;
  } else if (canPassHomeDuel) {
    els.duelButton.textContent = `Grown-up's turn: beat ${duelTime(run.duelElapsedMs)}?`;
  }
  if (isDuel) {
    els.duelComparison.hidden = false;
    const recapKidFinds = isFinalDuel ? kidDuelFinds : currentDuelFinds;
    const recapKidTime = isFinalDuel ? kidDuelTime : currentDuelTime;
    const kidLine = node("span", "v145-duel-player-line", `Kid: ${recapKidFinds} / 5 found in ${recapKidTime}`);
    kidLine.setAttribute("data-v145-duel-player", "kid");
    if (isFinalDuel) {
      const sepLine = node("span", "v145-duel-player-sep", " · ");
      const grownLine = node("span", "v145-duel-player-line", `Grown-up: ${currentDuelFinds} / 5 found in ${currentDuelTime}`);
      grownLine.setAttribute("data-v145-duel-player", "grownup");
      els.duelComparison.replaceChildren(kidLine, sepLine, grownLine);
    } else {
      els.duelComparison.replaceChildren(kidLine);
    }
  } else {
    els.duelComparison.hidden = true;
    els.duelComparison.textContent = "";
  }

  let autoSavedNickname = null;
  if (eligible && !run.testPlay) {
    autoSavedNickname = ensurePresetNickname();
    const rawEntry = {
      ...makeEntry(run),
      nickname: autoSavedNickname
    };
    const savedNow = state.leaderboardStore.add(run.mode, rawEntry);
    state.pendingSaveEntry = {
      ...rawEntry,
      mode: run.mode,
      saved: savedNow
    };
  } else {
    state.pendingSaveEntry = null;
  }

  els.resultEligibility.textContent =
    run.testPlay ? "Test play — nothing was saved." : run.customStudio ? "Custom studio puzzles stay on this device and do not change saved scores or statistics." : run.kind === "duel" ? "Family Duel turns do not change saved scores or statistics." : run.mashed
      ? "This run was not added to a leaderboard because of rapid repeated misses."
      : run.highMisses
        ? "This run was not added to a leaderboard because of repeated misses."
      : run.revealed
        ? "Reveal-all runs are not recorded."
        : !state.storageOkay
          ? "Saving is unavailable; you can still play."
          : eligible
            ? (state.pendingSaveEntry?.saved
                ? `Saved as ${autoSavedNickname} on this device's leaderboard.`
                : "You can save this run to your device's leaderboard.")
            : "This run wasn't added to a leaderboard.";

  state.savePrompted = false;

  els.resultSaveButton.hidden =
    !eligible || state.nicknameSkipped;

  els.playAgainButton.hidden = ["daily", "duel"].includes(run.kind);
  els.playAgainButton.textContent =
    reason === "timeout"
      ? "Try again"
      : ["daily", "duel"].includes(run.kind)
        ? "Back to Home"
        : "Play again";
  els.resultHomeButton.textContent = "Home";
  els.resultLevelsButton.hidden = false;

  if (eligibleDaily) {
    state.stickerReturnView = "homeView";
    renderStickerBook();
    showView("stickerBookView");
    return;
  }

  showView("resultView");
}

function renderTomorrowTeaser(visible) {
  els.tomorrowTeaser.replaceChildren();
  els.tomorrowTeaser.hidden = !visible;
  if (!visible) return;
  const tomorrow = dailyPuzzle(nextDay(dateKey()));
  if (!tomorrow) return;
  els.tomorrowTeaser.append(node("p", "helper-text", "Tomorrow's picture — a little sneak peek:"));
  const picture = node("img", "daily-teaser-image");
  picture.width = tomorrow.width;
  picture.height = tomorrow.height;
  picture.loading = "lazy";
  picture.decoding = "async";
  picture.src = tomorrow.imageA;
  picture.alt = "Blurred preview of tomorrow's puzzle";
  if (tomorrow.mirrored) picture.classList.add("is-mirrored");
  els.tomorrowTeaser.append(picture);
}

function leaveActiveRun() {
  state.offlineRunToken = (state.offlineRunToken || 0) + 1;
  cancelFindSpeech();
  window.clearTimeout(state.clearLevelHandle);
  state.clearLevelHandle = null;
  window.clearTimeout(state.clearLevelCapHandle);
  state.clearLevelCapHandle = null;
  window.clearTimeout(state.revealHoldHandle);
  state.revealHoldHandle = null;
  clearDuelTurnOverlay();
  const wasTestPlay = Boolean(state.run && state.run.testPlay);
  if (!wasTestPlay) {
    flushPendingSaveEntry();
  }
  if (
    state.run &&
    !state.run.finalized
  ) {
    state.run.phase = "ended";
    finalizeCounters(state.run, "stopped");
  }

  state.run = null;
  delete document.body.dataset.testPlay;
  restoreTestPlayCounters();
  ++state.imageGeneration;
  clearNextLevelPreload();
  clearHintsAndMarks();
  state.lastFrameAt = null;
}

function returnHome() {
  if (!(state.run && state.run.testPlay)) {
    flushPendingSaveEntry();
  }
  closePlayMore();
  closeDialogIfOpen(els.saveDialog);
  leaveActiveRun();
  delete document.body.dataset.testPlay;
  restoreTestPlayCounters();
  showView("homeView");
  renderDailyCard();
}

let activeDomEvent = null;
const dialogOpenerEvents = new WeakSet();

function markDialogOpenerEvent(event = activeDomEvent) {
  if (event && typeof event === "object") {
    dialogOpenerEvents.add(event);
  }
  if (typeof window !== "undefined" && window.event && typeof window.event === "object") {
    dialogOpenerEvents.add(window.event);
  }
}

function closeDialogIfOpen(dialog) {
  if (dialog && dialog.open) {
    dialog.close();
  }
}

function openTips() {
  markDialogOpenerEvent();
  closePlayMore();
  state.tipsOpen = true;
  state.lastFrameAt = null;
  els.tipsDialog.showModal();
}

function closeTips() {
  closeDialogIfOpen(els.tipsDialog);
  state.tipsOpen = false;
  state.lastFrameAt = null;
}function randomGateInt(min, max) {
  const range = max - min + 1;
  if (window.crypto && window.crypto.getRandomValues) {
    const bytes = new Uint32Array(1);
    window.crypto.getRandomValues(bytes);
    return min + (bytes[0] % range);
  }
  return min + Math.floor(Math.random() * range);
}

function newGateQuestion() {
  let left;
  let right;
  do {
    left = randomGateInt(GATE_DELAY_MIN, GATE_DELAY_MAX);
    right = randomGateInt(GATE_DELAY_MIN, GATE_DELAY_MAX);
  } while (`${left} × ${right}` === state.lastGateExpression);
  state.lastGateExpression = `${left} × ${right}`;
  state.gateAnswer = left * right;
  els.gateQuestion.textContent = `For grown-ups: what is ${left} × ${right}?`;
  const alternatives = new Set([state.gateAnswer]);
  const nearOffsets = [left, -left, right, -right, 10, -10, 12, -12, 8, -8, 14, -14, 16, -16];
  while (alternatives.size < 4) {
    const offset = nearOffsets[randomGateInt(0, nearOffsets.length - 1)] || randomGateInt(-24, 24);
    const candidate = state.gateAnswer + offset;
    if (candidate > 0 && candidate !== state.gateAnswer) alternatives.add(candidate);
  }
  const choices = [...alternatives];
  for (let i = choices.length - 1; i > 0; i -= 1) {
    const index = randomGateInt(0, i);
    [choices[i], choices[index]] = [choices[index], choices[i]];
  }
  els.gateDialog.querySelectorAll(".answer-button").forEach((button, index) => {
    button.dataset.answer = String(choices[index]);
    button.textContent = String(choices[index]);
  });
}

function requireGrown(action) {
  markDialogOpenerEvent();
  if (state.gatePassed) {
    action();
    return;
  }

  state.pendingGrownAction = action;
  newGateQuestion();
  const now = performance.now();
  const stillLocked = now < state.gateLockedUntil;
  els.gateMessage.textContent = stillLocked ? "Not quite — please wait…" : "";

  els.gateDialog
    .querySelectorAll(".answer-button")
    .forEach(button => {
      button.disabled = stillLocked;
    });

  if (stillLocked) {
    const remainingMs = Math.max(100, Math.ceil(state.gateLockedUntil - now));
    window.clearTimeout(state.gateUnlockHandle);
    state.gateUnlockHandle = window.setTimeout(() => {
      if (!els.gateDialog.open) return;
      els.gateDialog
        .querySelectorAll(".answer-button")
        .forEach(button => {
          button.disabled = false;
        });
      newGateQuestion();
      els.gateMessage.textContent = "Try again.";
    }, remainingMs);
  }

  state.lastFrameAt = null;
  els.gateDialog.showModal();
}

function closeGate() {
  closeDialogIfOpen(els.gateDialog);
  state.pendingGrownAction = null;
  state.lastFrameAt = null;
  window.clearTimeout(state.gateUnlockHandle);
}

function answerGate(value) {
  if (
    !els.gateDialog.open ||
    performance.now() < state.gateLockedUntil
  ) return;

  if (value === state.gateAnswer) {
    markDialogOpenerEvent();
    const action = state.pendingGrownAction;
    state.gatePassed = true;
    state.gateFailCount = 0;
    state.lastGateDelayMs = 0;
    els.gateDialog.removeAttribute("data-v146b-gate-backoff-ms");
    els.gateDialog.setAttribute("data-v146b-gate-fails", "0");
    closeGate();

    if (typeof action === "function") {
      action();
    }
    return;
  }

  state.gateFailCount = (state.gateFailCount || 0) + 1;
  const delayMs = GATE_DELAY_MS + (state.gateFailCount - 1) * GATE_REPEAT_STEP_MS;
  state.lastGateDelayMs = delayMs;
  els.gateDialog.setAttribute("data-v146b-gate-backoff-ms", String(delayMs));
  els.gateDialog.setAttribute("data-v146b-gate-fails", String(state.gateFailCount));
  els.gateMessage.textContent = `Not quite — wait ${Math.ceil(delayMs / 1000)}s`;
  state.gateLockedUntil =
    performance.now() + delayMs;

  els.gateDialog
    .querySelectorAll(".answer-button")
    .forEach(button => {
      button.disabled = true;
    });

  window.clearTimeout(state.gateUnlockHandle);

  state.gateUnlockHandle = window.setTimeout(() => {
    if (!els.gateDialog.open) return;

    els.gateDialog
      .querySelectorAll(".answer-button")
      .forEach(button => {
        button.disabled = false;
      });

    newGateQuestion();
    els.gateMessage.textContent = "Try again.";
  }, delayMs);
}

function openGrownArea() {
  cancelFindSpeech();
  if (state.view !== "grownView" && state.view !== "creditsView") {
    state.returnViewAfterGrown = state.view;
  }

  requireGrown(() => {
    renderGrownArea();
    showView("grownView");
  });
}

function backFromGrown() {
  if (
    state.run &&
    !state.run.finalized &&
    state.returnViewAfterGrown === "gameView"
  ) {
    state.lastFrameAt = null;
    showView("gameView");
  } else if (
    state.run &&
    !state.run.finalized &&
    state.returnViewAfterGrown === "betweenView"
  ) {
    showView("betweenView");
  } else {
    returnHome();
  }
}

function buildWordPicker(container, words, key) {
  container.replaceChildren();

  for (const word of words) {
    const button = node(
      "button",
      "",
      word
    );

    button.type = "button";
    button.dataset.word = word;

    button.addEventListener("click", () => {
      state.nicknameDraft[key] = word;
      renderNicknamePicker();
    });

    container.append(button);
  }
}

function renderNicknamePicker() {
  for (const [id, key] of [
    ["adjectiveChoices", "adjective"],
    ["animalChoices", "animal"]
  ]) {
    $(id)
      .querySelectorAll("button[data-word]")
      .forEach(button => {
        const selected =
          button.dataset.word === state.nicknameDraft[key];

        button.classList.toggle(
          "is-selected",
          selected
        );

        button.setAttribute(
          "aria-pressed",
          String(selected)
        );
      });
  }

  els.nicknameNumber.textContent =
    String(state.nicknameDraft.number);

  els.nicknamePreview.textContent =
    makeNickname();

  els.numberDown.disabled =
    state.nicknameDraft.number <= 1;

  els.numberUp.disabled =
    state.nicknameDraft.number >= 99;
}

function openNicknamePicker() {
  const showPicker = () => {
    const current =
      state.leaderboardStore.getNickname();

    if (current) {
      const match =
        /^([A-Za-z]+) ([A-Za-z]+) (\d{1,2})$/
          .exec(current);

      if (match) {
        state.nicknameDraft = {
          adjective: match[1],
          animal: match[2],
          number: Number(match[3])
        };
      }
    }

    closeDialogIfOpen(els.saveDialog);
    renderNicknamePicker();
    els.nicknameDialog.showModal();
  };
  const firstSaveName = !state.leaderboardStore.getNickname() &&
    Boolean(state.pendingSaveEntry) && state.view === "resultView";
  if (firstSaveName) showPicker();
  else requireGrown(showPicker);
}

function finishNicknamePicker() {
  const nickname = makeNickname();
  if (!validNickname(nickname)) return;

  if (!state.leaderboardStore.setNickname(nickname)) {
    closeDialogIfOpen(els.nicknameDialog);
    renderGrownArea();
    return;
  }

  closeDialogIfOpen(els.nicknameDialog);
  if (state.pendingSaveEntry) {
    state.pendingSaveEntry.nickname = nickname;
    flushPendingSaveEntry();
  }
  renderGrownArea();

  if (
    state.pendingSaveEntry &&
    state.view === "resultView" &&
    !state.nicknameSkipped
  ) {
    openSavePrompt();
  }
}

function openSavePrompt() {
  if (
    !state.storageOkay ||
    !state.pendingSaveEntry ||
    state.nicknameSkipped
  ) return;

  state.savePrompted = true;

  const entry = state.pendingSaveEntry;
  const mode = entry.mode || state.run?.mode || state.selectedMode || "untimed";

  els.saveSummary.textContent =
    mode === "timed"
      ? `${entry.score} points · Level ${entry.level} · ${entry.finds} finds`
      : `${entry.levelsCleared} levels cleared · ${entry.misses} misses`;

  const nickname =
    ensurePresetNickname();

  els.saveNickname.textContent =
    nickname
      ? `Nickname: ${nickname}`
      : "No nickname selected yet.";

  els.saveConfirm.disabled = !nickname;

  if (!els.saveDialog.open) {
    els.saveDialog.showModal();
  }
}

function saveScore() {
  if (state.run && state.run.testPlay) return;
  if (
    !state.pendingSaveEntry ||
    !state.storageOkay
  ) return;

  const name =
    ensurePresetNickname();

  if (!name) {
    openNicknamePicker();
    return;
  }

  const mode = state.pendingSaveEntry.mode || state.run?.mode || state.selectedMode || "untimed";
  const entry = {
    ...state.pendingSaveEntry,
    nickname: name
  };

  const success = state.leaderboardStore.add(
    mode,
    entry
  );

  closeDialogIfOpen(els.saveDialog);

  if (success) {
    state.pendingSaveEntry.nickname = name;
    state.pendingSaveEntry.saved = true;
    els.resultSaveButton.hidden = true;
    els.resultEligibility.textContent =
      `Saved as ${name} on this device.`;
  } else {
    els.resultEligibility.textContent =
      "Couldn't save the score. You can still play.";
  }
}

function skipNicknameForSession() {
  flushPendingSaveEntry();
  state.nicknameSkipped = true;
  els.resultSaveButton.hidden = true;
  els.resultEligibility.textContent =
    "Skipped nickname prompt for this session.";
  closeDialogIfOpen(els.saveDialog);
}

function renderBoardList(container, entries, mode) {
  container.replaceChildren();

  if (!entries.length) {
    container.append(
      node(
        "li",
        "empty-board",
        "No scores here yet. Try a run!"
      )
    );
    return;
  }

  entries.forEach((entry, index) => {
    const li = node("li");
    const left = node("span");

    left.append(
      node("span", "rank", `#${index + 1} `),
      node("span", "entry-name", entry.nickname)
    );

    const result =
      mode === "timed"
      ? `${entry.score} pts · Level ${entry.level} · ${difficultyName(entry.difficulty)}`
      : `${entry.levelsCleared} levels · ${entry.misses} misses · ${difficultyName(entry.difficulty)}`;

    li.append(
      left,
      node("span", "entry-score", result)
    );

    container.append(li);
  });
}

function showBoards() {
  flushPendingSaveEntry();
  leaveActiveRun();
  showView("boardsView");
  chooseBoardMode(state.boardMode);
}

function chooseBoardMode(mode) {
  if (!["untimed", "timed"].includes(mode)) return;
  state.boardMode = mode;

  for (const [id, value] of [
    ["boardUntimed", "untimed"],
    ["boardTimed", "timed"]
  ]) {
    $(id).classList.toggle(
      "is-selected",
      value === mode
    );

    $(id).setAttribute(
      "aria-pressed",
      String(value === mode)
    );
  }

  const today = dateKey();

  els.dailyDateLabel.textContent =
    `Local date: ${today}. Previous six days are retained.`;

  renderBoardList(
    els.allTimeBoard,
    state.leaderboardStore.getBoard(mode),
    mode
  );

  renderBoardList(
    els.dailyBoard,
    state.leaderboardStore.getBoard(mode, today),
    mode
  );
}

function returnIndicators(mode) {
  const days = state.counters[mode].days;

  return {
    daysPlayed: days.length,
    anotherDay: days.length >= 2,
    nextDay: Boolean(
      days.length &&
      days.includes(nextDay(days[0]))
    )
  };
}

function yesNo(value) {
  return value ? "yes" : "no";
}

function statsText() {
  const u = state.counters.untimed;
  const t = state.counters.timed;
  const ud = returnIndicators("untimed");
  const td = returnIndicators("timed");
  const overall = state.counters.firstOverall;
  const first = state.counters.firstPuzzle;
  const days = state.counters.days;
  const cameBackNext = Boolean(state.counters.firstPlay && days.includes(nextDay(state.counters.firstPlay)));
  return [
    `Untimed mode: first puzzle finished=${yesNo(u.firstPuzzleCompleted)}, puzzles finished=${u.completed}, days played=${ud.daysPlayed}, came back another day=${yesNo(ud.anotherDay)}, came back next day=${yesNo(ud.nextDay)}, mashed runs=${u.mashedRuns}`,
    `Timed mode: first puzzle finished=${yesNo(t.firstPuzzleCompleted)}, puzzles finished=${t.completed}, best score=${t.bestScore}, days played=${td.daysPlayed}, came back another day=${yesNo(td.anotherDay)}, came back next day=${yesNo(td.nextDay)}, mashed runs=${t.mashedRuns}`,
    overall ? `First puzzle overall: mode=${overall.mode}, finished=${yesNo(overall.finished)}` : "First puzzle overall: never",
    first ? `First puzzle: mode=${first.mode}, puzzleId=${first.puzzleId}, finished=${yesNo(first.finished)}, flagged=${yesNo(first.flagged)}` : "First puzzle: never",
    `First played: ${state.counters.firstPlay || "never"}, came back next day=${yesNo(cameBackNext)}, daily streak=${state.counters.daily.streak}`,
    `Puzzles played=${state.counters.puzzlesPlayed}, levels unlocked=${unlockedLevelIndices().size}, testUnlock=${yesNo(state.testSessionFlagged)}`
  ].join("\n");
}

function renderGrownArea() {
  els.currentNickname.textContent =
    state.leaderboardStore.getNickname() ||
    "No nickname selected";

  els.statsText.textContent = statsText();
  els.copyStatus.textContent = "";
  els.sendStatsButton.hidden = !STATS_ENTRY_ID;
  els.testUnlockButton.setAttribute("aria-pressed", String(state.testUnlockEnabled));
  els.testUnlockButton.textContent = `Unlock all levels (testing): ${state.testUnlockEnabled ? "On" : "Off"}`;
}

function selectStats() {
  const range = document.createRange();
  range.selectNodeContents(els.statsText);

  const selection = window.getSelection();
  if (!selection) return;

  selection.removeAllRanges();
  selection.addRange(range);
}

async function copyStats() {
  const text = statsText();

  try {
    if (
      !navigator.clipboard ||
      !navigator.clipboard.writeText
    ) {
      throw new Error("Clipboard unavailable");
    }

    await navigator.clipboard.writeText(text);
    els.copyStatus.textContent = "Copied";
  } catch {
    selectStats();

    let copied = false;
    try {
      copied = document.execCommand("copy");
    } catch {
      copied = false;
    }

    els.copyStatus.textContent =
      copied
        ? "Copied"
        : "Text selected — choose Copy in your browser.";
  }
}

function sendStatsViaForm() {
  if (!STATS_ENTRY_ID) return;
  const url = FEEDBACK_URL + "?usp=pp_url&entry." + STATS_ENTRY_ID + "=" + encodeURIComponent(statsText());
  window.open(url, "_blank", "noopener,noreferrer");
}

function renderCredits() {
  els.creditsList.replaceChildren();

  for (const puzzle of state.puzzles) {
    const item = node("li");

    item.append(
      node(
        "strong",
        "",
        `${puzzle.title || puzzle.id} — ${puzzle.id}`
      )
    );

    item.append(
      node("span", "", `Picture A: ${puzzle.imageA}`)
    );

    item.append(
      node("span", "", `Picture B: ${puzzle.imageB}`)
    );

    item.append(
      node(
        "span",
        "",
        `Creator: ${puzzle.credit?.author || "Not provided"}`
      )
    );

    item.append(
      node(
        "span",
        "",
        `Licence: ${puzzle.credit?.license || "Not provided"}`
      )
    );

    item.append(
      node(
        "span",
        "",
        `Source: ${puzzle.credit?.source_url || "Not provided"}`
      )
    );

    els.creditsList.append(item);
  }
}

function openCredits() {
  requireGrown(() => {
    renderCredits();
    showView("creditsView");
  });
}

function openFeedback() {
  requireGrown(() => {
    window.open(
      FEEDBACK_URL,
      "_blank",
      "noopener,noreferrer"
    );
  });
}

function openClearBoardsDialog() {
  requireGrown(() => {
    els.creditsConfirmDialog.showModal();
  });
}

function clearBoards() {
  closeDialogIfOpen(els.creditsConfirmDialog);

  if (state.leaderboardStore.clear()) {
    state.counters.clearedLevels = [];
    if (!isPipOutfitUnlockedForCounters(state.counters.pipOutfit, state.counters)) {
      state.counters.pipOutfit = "none";
    }
    persistCounters();
    if (typeof window.renderPipMascots === "function") {
      window.renderPipMascots();
    }
    showStatus("Local leaderboards cleared. Unlocked levels reset.");
  } else {
    showStatus(
      "Leaderboard clearing failed because saving is unavailable.",
      true
    );
  }

  renderGrownArea();
}

function bindUI() {
  const ids = [
    "storageNotice", "appStatus", "homeNav", "tipsNav", "boardsNav", "grownNav", "untimedStars", "timedStars",
    "modeUntimed", "modeTimed", "categoryChoices", "levelOrderNote", "homeDifferenceCopy", "tipsDifferenceCount",
    "playNowButton", "dailyButton", "dailyStreak", "tomorrowTeaser", "sendStatsButton", "gateQuestion", "imageInstructions",
    "homeLevelsButton", "resultLevelsButton", "levelsDialog", "levelsClose", "levelChoices", "testUnlockButton",
    "playMoreWrap", "playMoreButton", "playMoreMenu", "menuTipsButton", "revealStatus",
    "stickerBookButton", "stickerBookView", "stickerGrid", "stickerBackButton", "resultStickerButton", "dailyStickerMessage", "duelButton", "duelClock", "duelComparison",
    "gameModeLabel", "puzzleHeading", "puzzleTitle", "levelCount", "foundCount",
    "scoreMetric", "scoreCount", "timerPanel", "timerText", "timerTrack", "timerFill",
    "imageA", "imageB", "imageStageA", "imageStageB", "tapSurfaceA", "tapSurfaceB",
    "marksA", "marksB", "glowA", "glowB", "gameMessage", "missingImagesNotice",
    "hintButton", "hintCooldownLabel", "revealButton", "stopButton", "totalFinds",
    "totalMisses", "totalHints", "totalCleared", "betweenSummary", "betweenScore",
    "nextLevelButton", "betweenHomeButton", "resultEyebrow", "resultHeading",
    "resultDescription", "resultScore", "resultLevel", "resultFinds", "resultCleared",
    "resultMisses", "resultHints", "resultEligibility", "resultSaveButton", "playAgainButton",
    "resultHomeButton", "boardsBackButton", "boardUntimed", "boardTimed", "dailyDateLabel",
    "allTimeBoard", "dailyBoard", "grownBackButton", "currentNickname", "statsText",
    "copyStatsButton", "copyStatus", "changeNicknameButton", "creditsButton", "feedbackButton",
    "clearBoardsButton", "creditsBackButton", "creditsList", "gateDialog", "gateClose",
    "gateMessage", "tipsDialog", "tipsClose", "tipsDone", "saveDialog", "saveClose",
    "saveSummary", "saveNickname", "saveConfirm", "saveChangeName", "saveSkip",
    "nicknameDialog", "nicknameClose", "adjectiveChoices", "animalChoices", "nicknameNumber",
    "nicknamePreview", "numberDown", "numberUp", "nicknameConfirm", "creditsConfirmDialog",
    "clearClose", "clearConfirm", "clearCancel"
  ];

  for (const id of ids) {
    els[id] = $(id);
    if (!els[id]) {
      throw new Error(`Missing required element: ${id}`);
    }
  }

  els.homeNav.addEventListener("click", returnHome);
  els.tipsNav.addEventListener("click", () => {
    if (typeof window.openDemoOverlay === "function") {
      window.openDemoOverlay(null, els.tipsNav);
    } else {
      openTips();
    }
  });
  els.boardsNav.addEventListener("click", showBoards);
  els.grownNav.addEventListener("click", openGrownArea);

  // Mode tiles select the chosen mode and start play immediately (v14.3).
  els.modeUntimed.addEventListener("click", () => {
    if (state.view !== "homeView") return;
    chooseMode("untimed");
    playNow();
    const didSpeak = speakFindWhat("No timer");
    els.modeUntimed.setAttribute("data-v146b-spoken", String(didSpeak));
    els.modeUntimed.setAttribute("data-v146b-spoken-phrase", didSpeak ? "No timer" : "");
  });
  els.modeTimed.addEventListener("click", () => {
    if (state.view !== "homeView") return;
    chooseMode("timed");
    playNow();
    const didSpeak = speakFindWhat("Timer");
    els.modeTimed.setAttribute("data-v146b-spoken", String(didSpeak));
    els.modeTimed.setAttribute("data-v146b-spoken-phrase", didSpeak ? "Timer" : "");
  });

  for (const difficulty of ["easy", "medium", "hard"]) {
    $("difficulty" + difficulty[0].toUpperCase() + difficulty.slice(1))
      .addEventListener("click", () => chooseDifficulty(difficulty));
  }
  els.dailyButton.addEventListener("click", startDaily);
  const cardDailyBtn = document.querySelector("[data-v145-daily-button]");
  if (cardDailyBtn) {
    cardDailyBtn.addEventListener("click", startDaily);
  }
  const cardDailyThumb = document.querySelector("[data-v145-daily-thumb]");
  if (cardDailyThumb) {
    cardDailyThumb.addEventListener("click", startDaily);
    cardDailyThumb.addEventListener("keydown", event => {
      if (event.key !== "Enter" && event.key !== " " && event.key !== "Spacebar") return;
      event.preventDefault();
      startDaily();
    });
  }
  els.stickerBookButton.addEventListener("click", openStickerBook);
  els.resultStickerButton.addEventListener("click", openStickerBook);
  els.stickerBackButton.addEventListener("click", closeStickerBook);
  els.duelButton.addEventListener("click", startFamilyDuel);
  els.homeLevelsButton.addEventListener("click", () => openGrownLevelsViewer());
  els.resultLevelsButton.addEventListener("click", () => openLevelsPicker({ viewer: false }));
  els.levelsClose.addEventListener("click", () => closeDialogIfOpen(els.levelsDialog));
  els.testUnlockButton.addEventListener("click", toggleTestUnlock);

  els.tapSurfaceA.addEventListener(
    "click",
    event => tapImage(event, "A")
  );

  els.tapSurfaceB.addEventListener(
    "click",
    event => tapImage(event, "B")
  );

  // Keep FIX-8 menu ordering, click-through protection and two-tap end confirmation.
  const revealLine = node("div", "reveal-menu-line");
  revealLine.append(els.revealButton, els.revealStatus);
  els.playMoreMenu.append(els.menuTipsButton, revealLine, els.stopButton);
  els.stopButton.setAttribute("aria-live", "polite");
  els.playMoreButton.addEventListener("click", togglePlayMore);
  els.menuTipsButton.addEventListener("click", openTips);
  document.addEventListener("pointerdown", event => {
    if (!state.playMoreOpen || els.playMoreWrap.contains(event.target)) return;
    event.preventDefault();
    event.stopPropagation();
    state.suppressNextClick = true;
    window.clearTimeout(state.suppressClickHandle);
    state.suppressClickHandle = window.setTimeout(() => {
      state.suppressNextClick = false;
      state.suppressClickHandle = null;
    }, 400);
    closePlayMore();
  }, true);
  document.addEventListener("click", event => {
    if (!state.suppressNextClick) return;
    event.preventDefault();
    event.stopImmediatePropagation();
    state.suppressNextClick = false;
    window.clearTimeout(state.suppressClickHandle);
    state.suppressClickHandle = null;
  }, true);
  document.addEventListener("keydown", event => {
    if (event.key !== "Escape") return;
    if (state.playMoreOpen) {
      event.preventDefault();
      closePlayMore(true);
      return;
    }
    if (
      state.view === "grownView" &&
      !els.gateDialog.open &&
      !els.levelsDialog.open &&
      !els.tipsDialog.open &&
      !els.saveDialog.open &&
      !els.nicknameDialog.open &&
      !els.creditsConfirmDialog.open
    ) {
      event.preventDefault();
      backFromGrown();
    }
  });

  window.addEventListener("pointerdown", event => {
    activeDomEvent = event;
  }, true);
  window.addEventListener("click", event => {
    activeDomEvent = event;
  }, true);

  for (const dlg of [
    els.gateDialog,
    els.levelsDialog,
    els.tipsDialog,
    els.saveDialog,
    els.nicknameDialog,
    els.creditsConfirmDialog
  ]) {
    if (dlg && typeof dlg.showModal === "function" && !dlg._v147aShowModalWrapped) {
      const origShowModal = dlg.showModal;
      dlg.showModal = function wrappedShowModal(...args) {
        markDialogOpenerEvent();
        return origShowModal.apply(this, args);
      };
      dlg._v147aShowModalWrapped = true;
    }
  }

  function isDialogOutsideTap(dialog, event) {
    if (!dialog || !dialog.open || !event || event.target !== dialog) return false;
    if (dialogOpenerEvents.has(event)) return false;
    const rect = dialog.getBoundingClientRect();
    if (
      rect.width > 0 &&
      rect.height > 0 &&
      Number.isFinite(event.clientX) &&
      Number.isFinite(event.clientY)
    ) {
      const inside =
        event.clientX >= rect.left &&
        event.clientX <= rect.right &&
        event.clientY >= rect.top &&
        event.clientY <= rect.bottom;
      return !inside;
    }
    return true;
  }

  function isGrownViewOutsideTap(event) {
    if (state.view !== "grownView") return false;
    if (!event || dialogOpenerEvents.has(event)) return false;
    if (
      els.gateDialog.open ||
      els.levelsDialog.open ||
      els.tipsDialog.open ||
      els.saveDialog.open ||
      els.nicknameDialog.open ||
      els.creditsConfirmDialog.open
    ) {
      return false;
    }
    const target = event.target;
    if (!target || typeof target.closest !== "function") return false;
    if (target.closest("dialog, .app-dialog, #soundToggle, [data-v147d-sfx-toggle], #grownNav")) return false;
    const grownEl = $("grownView");
    if (!grownEl || !grownEl.contains(target)) {
      return true;
    }
    if (
      target === grownEl &&
      Number.isFinite(event.clientX) &&
      Number.isFinite(event.clientY)
    ) {
      const cards = grownEl.querySelectorAll(".settings-card, .section-heading");
      for (const card of cards) {
        const r = card.getBoundingClientRect();
        if (
          event.clientX >= r.left &&
          event.clientX <= r.right &&
          event.clientY >= r.top &&
          event.clientY <= r.bottom
        ) {
          return false;
        }
      }
      return true;
    }
    return false;
  }

  let lastOutsideDismissAt = -Infinity;
  function armOutsideClickSwallow() {
    state.suppressNextClick = true;
    window.clearTimeout(state.suppressClickHandle);
    state.suppressClickHandle = window.setTimeout(() => {
      state.suppressNextClick = false;
      state.suppressClickHandle = null;
    }, 400);
  }
  function handleOutsideDismiss(event, fromPointerDown) {
    if (!event || dialogOpenerEvents.has(event)) {
      return;
    }
    if (!fromPointerDown && performance.now() - lastOutsideDismissAt < 400) {
      return;
    }
    if (isDialogOutsideTap(els.gateDialog, event)) {
      lastOutsideDismissAt = performance.now();
      closeGate();
      if (fromPointerDown) armOutsideClickSwallow();
      return;
    }
    if (isDialogOutsideTap(els.levelsDialog, event)) {
      lastOutsideDismissAt = performance.now();
      closeDialogIfOpen(els.levelsDialog);
      if (fromPointerDown) armOutsideClickSwallow();
      return;
    }
    if (isGrownViewOutsideTap(event)) {
      lastOutsideDismissAt = performance.now();
      backFromGrown();
      if (fromPointerDown) armOutsideClickSwallow();
    }
  }

  document.addEventListener("pointerdown", event => {
    if (state.playMoreOpen) return;
    handleOutsideDismiss(event, true);
  });
  document.addEventListener("click", event => {
    if (state.playMoreOpen) return;
    handleOutsideDismiss(event, false);
  });
  els.hintButton.addEventListener("click", useHint);
  els.revealButton.addEventListener("click", revealAll);
  els.stopButton.addEventListener("click", confirmEndRun);

  els.nextLevelButton.addEventListener(
    "click",
    nextLevel
  );

  els.betweenHomeButton.addEventListener(
    "click",
    returnHome
  );

  els.resultSaveButton.addEventListener(
    "click",
    openSavePrompt
  );

  els.playAgainButton.addEventListener(
    "click",
    () => {
      if (state.run?.testPlay) {
        newRun({
          testPlay: true,
          puzzle: state.run.sourcePuzzle || state.run.list[0],
          setId: state.run.testSetId,
          difficulty: state.run.difficulty
        });
      } else if (["daily", "duel"].includes(state.run?.kind)) {
        returnHome();
      } else if (state.run?.customStudio && typeof window.replayCustomStudioPuzzle === "function") {
        window.replayCustomStudioPuzzle();
      } else if (state.run?.kind === "challenge" && typeof window.retryActiveChallenge === "function") {
        window.retryActiveChallenge();
      } else {
        newRun();
      }
    }
  );

  els.resultHomeButton.addEventListener(
    "click",
    returnHome
  );

  els.boardsBackButton.addEventListener(
    "click",
    returnHome
  );

  els.boardUntimed.addEventListener(
    "click",
    () => chooseBoardMode("untimed")
  );

  els.boardTimed.addEventListener(
    "click",
    () => chooseBoardMode("timed")
  );

  els.grownBackButton.addEventListener(
    "click",
    backFromGrown
  );

  els.changeNicknameButton.addEventListener(
    "click",
    openNicknamePicker
  );

  els.copyStatsButton.addEventListener(
    "click",
    copyStats
  );
  els.sendStatsButton.addEventListener("click", sendStatsViaForm);

  els.creditsButton.addEventListener(
    "click",
    openCredits
  );

  els.feedbackButton.addEventListener(
    "click",
    openFeedback
  );

  els.clearBoardsButton.addEventListener(
    "click",
    openClearBoardsDialog
  );

  els.creditsBackButton.addEventListener(
    "click",
    () => {
      renderGrownArea();
      showView("grownView");
    }
  );

  els.gateClose.addEventListener("click", closeGate);

  els.gateDialog
    .querySelectorAll(".answer-button")
    .forEach(button => {
      button.addEventListener(
        "click",
        () => answerGate(Number(button.dataset.answer))
      );
    });

  els.gateDialog.addEventListener(
    "cancel",
    () => {
      state.pendingGrownAction = null;
      window.clearTimeout(state.gateUnlockHandle);
      state.lastFrameAt = null;
    }
  );

  els.tipsClose.addEventListener(
    "click",
    closeTips
  );

  els.tipsDone.addEventListener(
    "click",
    closeTips
  );

  els.tipsDialog.addEventListener(
    "close",
    () => {
      state.tipsOpen = false;
      state.lastFrameAt = null;
    }
  );

  els.saveClose.addEventListener(
    "click",
    () => closeDialogIfOpen(els.saveDialog)
  );

  els.saveDialog.addEventListener(
    "cancel",
    () => {
      state.savePrompted = true;
    }
  );

  els.saveChangeName.addEventListener(
    "click",
    openNicknamePicker
  );

  els.saveConfirm.addEventListener(
    "click",
    saveScore
  );

  els.saveSkip.addEventListener(
    "click",
    skipNicknameForSession
  );

  els.nicknameClose.addEventListener(
    "click",
    () => closeDialogIfOpen(els.nicknameDialog)
  );

  els.numberDown.addEventListener(
    "click",
    () => {
      state.nicknameDraft.number =
        clamp(state.nicknameDraft.number - 1, 1, 99);
      renderNicknamePicker();
    }
  );

  els.numberUp.addEventListener(
    "click",
    () => {
      state.nicknameDraft.number =
        clamp(state.nicknameDraft.number + 1, 1, 99);
      renderNicknamePicker();
    }
  );

  els.nicknameConfirm.addEventListener(
    "click",
    finishNicknamePicker
  );

  els.clearClose.addEventListener(
    "click",
    () => closeDialogIfOpen(els.creditsConfirmDialog)
  );

  els.clearCancel.addEventListener(
    "click",
    () => closeDialogIfOpen(els.creditsConfirmDialog)
  );

  els.clearConfirm.addEventListener(
    "click",
    clearBoards
  );

  document.addEventListener(
    "visibilitychange",
    () => {
      state.lastFrameAt = null;
    }
  );

  window.addEventListener(
    "pagehide",
    () => {
      if (
        state.run &&
        !state.run.finalized
      ) {
        finalizeCounters(state.run);
      }
    }
  );

  window.addEventListener(
    "resize",
    () => {
      if (
        state.run &&
        state.view === "gameView"
      ) redrawRings();
    }
  );

  buildWordPicker(
    els.adjectiveChoices,
    ADJECTIVES,
    "adjective"
  );

  buildWordPicker(
    els.animalChoices,
    ANIMALS,
    "animal"
  );

  chooseMode("untimed");
  els.sendStatsButton.hidden = !STATS_ENTRY_ID;
  renderNicknamePicker();
}

function init() {
  bindUI();
  loadStorage();
  chooseDifficulty(state.selectedDifficulty);
  chooseCategory(state.selectedCategory);
  void loadCatalog();
  showView("homeView");
}

document.addEventListener(
  "DOMContentLoaded",
  init
);
