import { HV_CATALOG, getCatalogTrackUrls } from './hvCatalog.js';

export const YOUMIX_GENRES = [
  { id: 'all', label: 'All' },
  { id: 'trap', label: 'Trap' },
  { id: 'hiphop', label: 'Hip Hop' },
  { id: 'rnb', label: 'R&B' },
  { id: 'pop', label: 'Pop' },
  { id: '70s', label: '70s Soul' },
  { id: '80s', label: '80s R&B' },
  { id: '90s', label: '90s R&B' },
  { id: 'lofi', label: 'Lo-Fi' },
  { id: 'afrobeats', label: 'Afrobeats' },
];

export const YOUMIX_BPM_STEPS = [70, 80, 90, 100, 110, 120, 130, 140, 150, 160];

const YOUMIX_SEARCH_BASE = 'https://you-mix.vercel.app/api/search';
const SESSION_STORAGE_KEY = 'studio05_youmix_session_v1';

// Curated offline/fallback instrumental beats if network search returns <2 or offline
const BACKUP_BEATS = [
  { id: '18AuJunWPJo', title: 'Hard Trap Beat (140 BPM)', author: 'Deadbeat', bpm: 140, durationSeconds: 172, genre: 'trap' },
  { id: '34VeDHWX1l0', title: 'Freestyle Type Beat - Easy (140 BPM)', author: 'Beatpatch', bpm: 140, durationSeconds: 155, genre: 'trap' },
  { id: 'aqddv4Ufb3k', title: '808 Mafia Type Beat - TRENDSETTER', author: 'YMP Cash Beatz', bpm: 130, durationSeconds: 112, genre: 'trap' },
  { id: '-qn13ClyIn0', title: 'Slum Village x J Dilla Type Beat - Flow', author: 'dLoraabeatz', bpm: 90, durationSeconds: 87, genre: 'hiphop' },
  { id: 'kQ4Vp-4ucos', title: '90 BPM Old School Boom Bap Type Beat - ONE DAY', author: 'Cultxre', bpm: 90, durationSeconds: 171, genre: 'hiphop' },
  { id: 'YFb4VJ1BA84', title: 'Soul Boom Bap x Chill Jazz Type Beat - One Chance', author: 'Rama Low', bpm: 85, durationSeconds: 200, genre: 'hiphop' },
  { id: 'jfKfPfyJRdk', title: 'Chill Lofi Instrumental Beat (85 BPM)', author: 'Lofi Beats', bpm: 85, durationSeconds: 180, genre: 'lofi' },
];

function parseBpmFromTitle(title) {
  if (!title) return null;
  const patterns = [
    /(\d{2,3})\s*bpm/i,
    /bpm[:\s\-]*(\d{2,3})/i,
    /tempo[:\s\-]*(\d{2,3})/i,
    /(\d{2,3})\s*tempo/i,
  ];
  for (const p of patterns) {
    const m = title.match(p);
    if (m) {
      const val = parseInt(m[1], 10);
      if (val >= 40 && val <= 250) return val;
    }
  }
  return null;
}

const PERCUSSION_ONLY_TITLE_RE =
  /(?:\bdrums?\s*(?:loops?|beats?|tracks?|grooves?|patterns?|breaks?|solos?|kits?|pockets?|only|backing|practice|metronome|jam|play\s*along|stems?)\b|\b(?:simple|basic|straight|clean|raw|acoustic|live|rock|pop|funk|funky|soul|jazz|latin|african|afrobeat|hip\s*hop|lofi|lo-?fi|r&b|rnb|trap|house|indie|punk|metal|goth|disco|groove|neo\s*soul)\s+drums?\b|\bdrums?\s+(?:beat|loop|track|groove|backing|metronome|indie|latin|rock|pop|funk|soul|jazz|only)\b|\bbreak\s*beats?\b|\bdrum\s*machine\b|\b(?:percussion|conga|congas|bongo|bongos|djembe|tabla|shaker|hi-?hat|snare|kick)\s*(?:loops?|beats?|grooves?|tracks?|only|solo)\b|\btabla\s*&\s*conga\b|\bfull\s*kit\b|\b(?:practice\s*(?:groove|tool|beat|loop|track)|for\s*practi[cs]e|play\s*along|with\s*click|click\s*track|metronome|loop\s*kit|loop\s*pack|sample\s*pack|one\s*shot|bater[ií]a)\b|\b(?:only\s*drums?|drums?\s*only|percussion\s*only|no\s*melody|melody\s*free)\b|(?:\|\s*|-\s*)loop\s*#?\d+\b|\b(?:drumless|no\s*drums?|without\s*drums?|minus\s*drums?|for\s*drummers?|bass\s*backing\s*track|guitar\s*backing\s*track)\b)/i;

const PERCUSSION_ONLY_AUTHOR_RE =
  /(?:\bdrummers?\b|\bdrumtracks?\b|\bdrum\s*(?:tracks?|loops?|beats?|station|skin|less)\b|\bdrumstation\b|\bdrumloops?\b|\bdrumbeats?\b|^\s*drums\s*$|\bsolidtracks?\s*loops\b|\bbacking\s*tracks?\b|\bplay\s*along\b|\bjam\s*tracks?\b|\bjamtracks?\b|\blumbeat\b|\bmusic\s*loops\s*for\s*practice\b|\bfree\s*music\s*resources\b|\bgroove\s*track\s*channel\b|\breal\s*groove\s*track\b|\btalent\s*progression\b)/i;

export function isInstrumentalBeat(item) {
  const title = String(item?.title || '');
  const author = String(item?.author || item?.artist || '');
  if (!title) return false;
  // Reject vocals, acapellas, mixes, compilations, and full official videos
  if (/acapella|a\s*cappella|vocals?\s*only|isolated\s*vocals?|\bmix(es)?\b|playlist|non\s*stop|official\s*(music\s*)?video|lyrics/i.test(title)) {
    return false;
  }
  // Reject drum loops, drum beats, percussion-only grooves, metronomes, and drumless tracks
  if (PERCUSSION_ONLY_TITLE_RE.test(title) || PERCUSSION_ONLY_AUTHOR_RE.test(author)) {
    return false;
  }
  if (item.contentType === 'beats') return true;
  return /type\s*beat|instrumental|\binstr\b|\bbeat\b/i.test(title);
}

export function filterInstrumentalBeats(items, targetBpm, tolerance = 5) {
  if (!Array.isArray(items)) return [];
  const out = [];
  for (const item of items) {
    if (!item || !item.id) continue;
    const dur = Number(item.durationSeconds ?? item.duration ?? 0);
    if (dur < 60 || dur > 690) continue;
    if (!isInstrumentalBeat(item)) continue;
    const rawBpm = Number(item.bpm) || parseBpmFromTitle(item.title || '');
    if (!rawBpm || Math.abs(rawBpm - targetBpm) > tolerance) continue;
    out.push({
      id: String(item.id),
      title: String(item.title || 'Instrumental Beat'),
      author: String(item.author || item.artist || 'YouTube Beats'),
      bpm: Math.round(rawBpm),
      durationSeconds: dur,
      thumbnail: item.thumbnail || `https://i.ytimg.com/vi/${item.id}/mqdefault.jpg`,
    });
  }
  return out;
}

export function createStudioMusicEngine({ onStateChange } = {}) {
  const state = {
    activated: false,
    source: 'youmix', // 'youmix' | 'catalog'
    isPlaying: false,
    isLoading: false,
    error: '',
    volume: 0.78,
    currentTime: 0,
    duration: 0,

    // HV Catalog
    catalogIndex: 0,
    catalogTrack: HV_CATALOG[0],

    // You-Mix Simplified Beats
    queueContext: 'picks', // 'youmix' | 'favorites' | 'picks'
    genre: 'hiphop', // NEW-open defaults: Hip Hop @ 130 BPM (overridden by anything saved in memory)
    targetBpm: 130,
    arMode: false,
    sessionHistory: [],
    historyIndex: -1,
    currentBeat: null,
  };

  // Restore remembered genre/BPM (localStorage, survives reopen) before session memory.
  // Defaults above apply only when nothing has ever been saved.
  const PREFS_STORAGE_KEY = 'studio05_youmix_prefs_v1';
  try {
    const prefs = JSON.parse(localStorage.getItem(PREFS_STORAGE_KEY) || 'null');
    if (prefs) {
      if (prefs.genre && YOUMIX_GENRES.some((g) => g.id === prefs.genre)) state.genre = prefs.genre;
      if (prefs.targetBpm && YOUMIX_BPM_STEPS.includes(prefs.targetBpm)) state.targetBpm = prefs.targetBpm;
    }
  } catch (_) {}

  // Restore You-Mix session memory from sessionStorage
  try {
    const savedRaw = sessionStorage.getItem(SESSION_STORAGE_KEY);
    if (savedRaw) {
      const saved = JSON.parse(savedRaw);
      if (saved.genre && YOUMIX_GENRES.some((g) => g.id === saved.genre)) {
        state.genre = saved.genre;
      }
      if (saved.targetBpm && YOUMIX_BPM_STEPS.includes(saved.targetBpm)) {
        state.targetBpm = saved.targetBpm;
      }
      if (Array.isArray(saved.sessionHistory) && saved.sessionHistory.length > 0) {
        const filteredHistory = saved.sessionHistory.filter((b) => isInstrumentalBeat(b));
        if (filteredHistory.length > 0) {
          state.sessionHistory = filteredHistory;
          const idx = typeof saved.historyIndex === 'number' ? saved.historyIndex : filteredHistory.length - 1;
          state.historyIndex = Math.max(0, Math.min(filteredHistory.length - 1, idx));
          state.currentBeat = state.sessionHistory[state.historyIndex] || null;
          state.duration = state.currentBeat?.durationSeconds || 0;
        }
      }
    }
  } catch (_) {}

  // Restore saved volume (local to this browser)
  const VOLUME_STORAGE_KEY = 'studio05_volume_v1';
  try {
    const v = parseFloat(localStorage.getItem(VOLUME_STORAGE_KEY));
    if (Number.isFinite(v)) state.volume = Math.max(0, Math.min(1, v));
  } catch (_) {}

  function persistSession() {
    try {
      localStorage.setItem(PREFS_STORAGE_KEY, JSON.stringify({ genre: state.genre, targetBpm: state.targetBpm }));
    } catch (_) {}
    try {
      sessionStorage.setItem(
        SESSION_STORAGE_KEY,
        JSON.stringify({
          genre: state.genre,
          targetBpm: state.targetBpm,
          sessionHistory: state.sessionHistory,
          historyIndex: state.historyIndex,
        })
      );
    } catch (_) {}
  }

  // ---------------------------------------------------------------------------
  // Heard memory: every beat a listener has played is remembered permanently (this
  // browser) and never auto-served again. Only explicit replays from history repeat.
  // ---------------------------------------------------------------------------
  const HEARD_STORAGE_KEY = 'studio05_youmix_heard_v1';
  const HEARD_CAP = 6000;
  const playedIds = new Set();
  try {
    const raw = JSON.parse(localStorage.getItem(HEARD_STORAGE_KEY) || '[]');
    if (Array.isArray(raw)) raw.forEach((id) => typeof id === 'string' && playedIds.add(id));
  } catch (_) {}
  state.sessionHistory.forEach((b) => b && b.id && playedIds.add(b.id));

  function markHeard(id) {
    if (!id) return;
    playedIds.delete(id);
    playedIds.add(id); // Set keeps insertion order -> oldest first
    while (playedIds.size > HEARD_CAP) playedIds.delete(playedIds.values().next().value);
    try {
      localStorage.setItem(HEARD_STORAGE_KEY, JSON.stringify([...playedIds]));
    } catch (_) {}
  }

  // ---------------------------------------------------------------------------
  // Curation (AR room): Editor's Picks (thumbs up) + Blocked (thumbs down).
  // Local choices persist in this browser; ./curation.json ships the catalog-wide list.
  // ---------------------------------------------------------------------------
  const CURATION_STORAGE_KEY = 'studio05_ar_curation_v1';
  const AR_SYNC_TOKEN_KEY = 'studio05_ar_sync_token_v1';
  let picks = [];
  const blocked = new Map(); // id -> title
  const globalBlocked = new Map(); // id -> title
  let globalPicks = [];
  let favoritesReady = false;
  let candidateCacheReady = false;
  let arSyncToken = '';
  let syncStatus = 'idle'; // 'idle' | 'syncing' | 'synced' | 'error'
  let syncMessage = '';
  let syncTimer = 0;
  try {
    const cur = JSON.parse(localStorage.getItem(CURATION_STORAGE_KEY) || 'null');
    if (cur) {
      if (Array.isArray(cur.picks)) picks = cur.picks.filter((b) => b && b.id);
      if (Array.isArray(cur.blocked)) cur.blocked.forEach((b) => b && b.id && blocked.set(b.id, b.title || ''));
    }
    arSyncToken = localStorage.getItem(AR_SYNC_TOKEN_KEY) || '';
  } catch (_) {}
  const normTitle = (t) => String(t || '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
  // Shuffle Editor's Picks once on load; newly added picks in AR mode stay unshuffled at the top.
  const picksShuffleRank = new Map();
  let arNewPickIds = [];
  let nextShuffleRank = 0;

  function assignShuffledRanks(items) {
    if (!Array.isArray(items) || items.length === 0) return;
    const unranked = [];
    const seen = new Set();
    for (const p of items) {
      if (!p || !p.id || seen.has(p.id) || picksShuffleRank.has(p.id) || arNewPickIds.includes(p.id)) continue;
      seen.add(p.id);
      unranked.push(p.id);
    }
    if (unranked.length === 0) return;
    for (let i = unranked.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      const tmp = unranked[i];
      unranked[i] = unranked[j];
      unranked[j] = tmp;
    }
    // Re-shuffle all already-ranked load-time picks together on initial load so global + local mix cleanly
    const existingRanked = [...picksShuffleRank.keys()].filter((id) => !arNewPickIds.includes(id));
    const combined = [...existingRanked, ...unranked];
    for (let i = combined.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      const tmp = combined[i];
      combined[i] = combined[j];
      combined[j] = tmp;
    }
    picksShuffleRank.clear();
    nextShuffleRank = 0;
    for (const id of combined) {
      picksShuffleRank.set(id, nextShuffleRank++);
    }
  }

  assignShuffledRanks(picks);

  // Remove duplicate picks (same video id, or same normalized title); first (newest) wins.
  function dedupePicks() {
    const ids = new Set();
    const titles = new Set();
    const out = [];
    for (const p of picks) {
      const t = normTitle(p.title);
      if (ids.has(p.id) || (t && titles.has(t))) continue;
      ids.add(p.id);
      if (t) titles.add(t);
      out.push(p);
    }
    picks = out;
  }
  // Fold favorites into Editor's Picks (skips blocked tracks and duplicates).
  function syncFavoritesToPicks() {
    for (const f of favorites) {
      if (f && f.id && !isBlocked(f.id)) {
        const alreadyInPicks = picks.some((p) => p.id === f.id) || globalPicks.some((p) => p.id === f.id);
        picks.push({ ...f, pickedAt: f.favoritedAt || Date.now() });
        if (state.arMode && !alreadyInPicks && !arNewPickIds.includes(f.id)) {
          arNewPickIds.push(f.id);
        }
      }
    }
    // existing picks first so original entries win over re-added favorites
    dedupePicks();
    persistCuration();
  }
  function persistCuration() {
    try {
      localStorage.setItem(
        CURATION_STORAGE_KEY,
        JSON.stringify({ picks, blocked: [...blocked].map(([id, title]) => ({ id, title })) })
      );
    } catch (_) {}
  }
  function isBlocked(id) {
    return Boolean(id) && (blocked.has(id) || globalBlocked.has(id));
  }
  function pruneBlockedState({ persist = true } = {}) {
    const prevPicksLen = picks.length;
    picks = picks.filter((p) => p && p.id && !isBlocked(p.id));
    const picksChanged = picks.length !== prevPicksLen;

    globalPicks = globalPicks.filter((p) => p && p.id && !isBlocked(p.id));
    arNewPickIds = arNewPickIds.filter((id) => !isBlocked(id));
    for (const id of [...picksShuffleRank.keys()]) {
      if (isBlocked(id)) picksShuffleRank.delete(id);
    }

    let favoritesChanged = false;
    if (favoritesReady) {
      const prevFavLen = favorites.length;
      favorites = favorites.filter((f) => f && f.id && !isBlocked(f.id));
      favoritesChanged = favorites.length !== prevFavLen;
      if (favoritesChanged) persistFavorites();
    }

    if (candidateCacheReady) {
      candidateCache.forEach((list, k) => {
        const filtered = list.filter((x) => x && x.id && !isBlocked(x.id));
        if (filtered.length !== list.length) candidateCache.set(k, filtered);
      });
    }

    let historyChanged = false;
    if (Array.isArray(state.sessionHistory) && state.sessionHistory.length > 0) {
      const nextHistory = [];
      let nextIdx = state.historyIndex;
      for (let i = 0; i < state.sessionHistory.length; i++) {
        const item = state.sessionHistory[i];
        if (item && item.id && !isBlocked(item.id)) {
          nextHistory.push(item);
        } else {
          historyChanged = true;
          if (i <= state.historyIndex) nextIdx--;
        }
      }
      if (historyChanged) {
        state.sessionHistory = nextHistory;
        state.historyIndex = nextHistory.length > 0
          ? Math.max(0, Math.min(nextHistory.length - 1, nextIdx))
          : -1;
        persistSession();
      }
    }

    if (picksChanged && persist) persistCuration();
    return { picksChanged, favoritesChanged, historyChanged };
  }
  function applyGlobalCuration(j) {
    if (!j || typeof j !== 'object') return false;
    if (Array.isArray(j.blocked)) {
      globalBlocked.clear();
      j.blocked.forEach((b) => {
        const id = typeof b === 'string' ? b : b?.id;
        const title = typeof b === 'string' ? '' : (b?.title || '');
        if (id) globalBlocked.set(id, title);
      });
    }
    if (Array.isArray(j.picks)) {
      globalPicks = j.picks.filter((b) => b && b.id && !isBlocked(b.id));
    }
    pruneBlockedState({ persist: true });
    if (globalPicks.length) assignShuffledRanks(globalPicks);
    if (!state.activated && !state.isPlaying && state.currentBeat && isBlocked(state.currentBeat.id)) {
      state.currentBeat = state.sessionHistory[state.historyIndex] || null;
      state.duration = state.currentBeat?.durationSeconds || 0;
    }
    emitChange();
    return true;
  }
  // Load live curation from /api/curation (GitHub) first; fall back to static ./curation.json.
  try {
    fetch('/api/curation', { cache: 'no-store' })
      .then((r) => (r.ok ? r.json() : null))
      .then((j) => {
        if (applyGlobalCuration(j)) return;
        return fetch('./curation.json', { cache: 'no-cache' })
          .then((r) => (r.ok ? r.json() : null))
          .then((fallback) => applyGlobalCuration(fallback));
      })
      .catch(() =>
        fetch('./curation.json', { cache: 'no-cache' })
          .then((r) => (r.ok ? r.json() : null))
          .then((fallback) => applyGlobalCuration(fallback))
          .catch(() => {})
      );
  } catch (_) {}

  // Canonical non-shuffled list used for GitHub sync so curation.json stays stable.
  function getCanonicalEditorPicks() {
    const ids = new Set();
    const titles = new Set();
    const out = [];
    for (const p of [...globalPicks, ...picks]) {
      const t = normTitle(p.title);
      if (!p || !p.id || isBlocked(p.id) || ids.has(p.id) || (t && titles.has(t))) continue;
      ids.add(p.id);
      if (t) titles.add(t);
      out.push(p);
    }
    return out;
  }

  function buildGlobalCurationPayload() {
    const cleanPick = ({ id, title, author, bpm, genre, durationSeconds }) => ({
      id,
      title,
      author,
      bpm,
      genre,
      durationSeconds,
    });
    const mergedBlocked = new Map();
    for (const [id, title] of globalBlocked) mergedBlocked.set(id, title || '');
    for (const [id, title] of blocked) mergedBlocked.set(id, title || mergedBlocked.get(id) || '');
    return {
      picks: getCanonicalEditorPicks().map(cleanPick),
      blocked: [...mergedBlocked].map(([id, title]) => ({ id, title })),
    };
  }

  function setArSyncToken(token) {
    arSyncToken = String(token || '').trim();
    try {
      if (arSyncToken) localStorage.setItem(AR_SYNC_TOKEN_KEY, arSyncToken);
      else localStorage.removeItem(AR_SYNC_TOKEN_KEY);
    } catch (_) {}
    if (!arSyncToken) {
      syncStatus = 'idle';
      syncMessage = '';
    }
    emitChange();
  }

  function getArSyncToken() {
    return arSyncToken;
  }

  async function syncCurationToGitHub() {
    if (!arSyncToken) {
      syncStatus = 'error';
      syncMessage = 'Enter your AR sync token first.';
      emitChange();
      return { ok: false, error: syncMessage };
    }
    if (syncTimer) {
      clearTimeout(syncTimer);
      syncTimer = 0;
    }
    const payload = buildGlobalCurationPayload();
    syncStatus = 'syncing';
    syncMessage = 'Committing to GitHub...';
    emitChange();
    try {
      const res = await fetch('/api/curation', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-AR-Token': arSyncToken,
        },
        body: JSON.stringify(payload),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        syncStatus = 'error';
        syncMessage = data.error || `Sync failed (${res.status})`;
        emitChange();
        return { ok: false, error: syncMessage };
      }
      globalPicks = payload.picks.slice();
      globalBlocked.clear();
      payload.blocked.forEach((b) => globalBlocked.set(b.id, b.title || ''));
      syncStatus = 'synced';
      syncMessage = `Synced (${data.picksCount} picks, ${data.blockedCount} blocked)`;
      emitChange();
      return { ok: true, ...data };
    } catch (err) {
      syncStatus = 'error';
      syncMessage = err?.message || 'Network error syncing to GitHub';
      emitChange();
      return { ok: false, error: syncMessage };
    }
  }

  function scheduleCurationSync() {
    if (!arSyncToken) return;
    if (syncTimer) clearTimeout(syncTimer);
    syncTimer = setTimeout(() => {
      syncTimer = 0;
      syncCurationToGitHub();
    }, 800);
  }

  // Catalog-wide Editor's Picks: shuffled on load; newly added picks in AR mode stay unshuffled at the top.
  function getEditorPicks() {
    const ids = new Set();
    const titles = new Set();
    const all = [];
    for (const p of [...picks, ...globalPicks]) {
      const t = normTitle(p.title);
      if (!p || !p.id || isBlocked(p.id) || ids.has(p.id) || (t && titles.has(t))) continue;
      ids.add(p.id);
      if (t) titles.add(t);
      all.push(p);
    }
    const arOrder = new Map();
    arNewPickIds.forEach((id, idx) => arOrder.set(id, idx));
    const arAdded = [];
    const shuffled = [];
    for (const p of all) {
      if (arOrder.has(p.id)) {
        arAdded.push(p);
      } else {
        if (!picksShuffleRank.has(p.id)) {
          picksShuffleRank.set(p.id, nextShuffleRank++);
        }
        shuffled.push(p);
      }
    }
    arAdded.sort((a, b) => arOrder.get(a.id) - arOrder.get(b.id));
    shuffled.sort((a, b) => (picksShuffleRank.get(a.id) ?? 0) - (picksShuffleRank.get(b.id) ?? 0));
    return [...arAdded, ...shuffled];
  }

  function advanceAfterTrackRemoval(prevQueueIdx, { removedCurrentAtZero = false } = {}) {
    if (state.queueContext === 'picks' || state.queueContext === 'favorites') {
      const updatedList = getQueueListForContext() || [];
      if (updatedList.length === 0) {
        state.currentBeat = null;
        state.isLoading = false;
        state.isPlaying = false;
        state.error = state.queueContext === 'favorites' ? 'No favorites saved yet' : "No Editor's Picks available";
        emitChange();
        return;
      }
      if (prevQueueIdx >= 0) {
        playFavorite(updatedList[prevQueueIdx % updatedList.length].id, state.queueContext);
        return;
      }
    } else if (removedCurrentAtZero && state.sessionHistory.length > 0) {
      const head = state.sessionHistory[0];
      if (head && !isBlocked(head.id)) {
        state.historyIndex = 0;
        persistSession();
        applyYouMixBeat(head, true);
        return;
      }
    }
    nextTrack();
  }

  function arThumbsUp() {
    const b = state.currentBeat;
    if (!b || state.source !== 'youmix') return false;
    const isCurrentlyPick =
      !isBlocked(b.id) &&
      (picks.some((p) => p.id === b.id) || globalPicks.some((p) => p.id === b.id));
    if (isCurrentlyPick) {
      const prevList = getQueueListForContext();
      const prevQueueIdx = prevList ? prevList.findIndex((x) => x.id === b.id) : -1;
      picks = picks.filter((p) => p.id !== b.id);
      globalPicks = globalPicks.filter((p) => p.id !== b.id);
      arNewPickIds = arNewPickIds.filter((id) => id !== b.id);
      favorites = favorites.filter((f) => f.id !== b.id);
      persistFavorites();
      persistCuration();
      scheduleCurationSync();
      advanceAfterTrackRemoval(prevQueueIdx);
      return true;
    }
    if (blocked.has(b.id)) blocked.delete(b.id);
    if (globalBlocked.has(b.id)) globalBlocked.delete(b.id);
    picks.unshift({ ...b, pickedAt: Date.now() });
    if (state.arMode) {
      arNewPickIds = [b.id, ...arNewPickIds.filter((id) => id !== b.id)];
      picksShuffleRank.delete(b.id);
    }
    dedupePicks();
    if (!favorites.some((f) => f.id === b.id)) {
      favorites.unshift({ ...b, favoritedAt: Date.now() });
      persistFavorites();
    }
    persistCuration();
    scheduleCurationSync();
    emitChange(); // keeps playing
    return true;
  }
  function arThumbsDown() {
    const b = state.currentBeat;
    if (!b || state.source !== 'youmix') return false;
    if (isBlocked(b.id)) {
      blocked.delete(b.id);
      globalBlocked.delete(b.id);
      persistCuration();
      scheduleCurationSync();
      emitChange(); // keeps playing, removes from filter list & unhighlights
      return true;
    }
    const prevList = getQueueListForContext();
    const prevQueueIdx = prevList ? prevList.findIndex((x) => x.id === b.id) : -1;
    const removedCurrentAtZero =
      state.queueContext === 'youmix' &&
      state.historyIndex === 0 &&
      state.sessionHistory[0]?.id === b.id;
    blocked.set(b.id, b.title || '');
    pruneBlockedState({ persist: false });
    persistCuration();
    scheduleCurationSync();
    advanceAfterTrackRemoval(prevQueueIdx, { removedCurrentAtZero });
    return true;
  }
  function removePick(id) {
    picks = picks.filter((p) => p.id !== id);
    globalPicks = globalPicks.filter((p) => p.id !== id);
    arNewPickIds = arNewPickIds.filter((x) => x !== id);
    persistCuration();
    scheduleCurationSync();
    emitChange();
  }
  function setArMode(on) {
    state.arMode = Boolean(on);
    if (state.arMode) syncFavoritesToPicks();
    emitChange();
  }
  function exportCuration() {
    return JSON.stringify(
      {
        exportedAt: new Date().toISOString(),
        picks: picks.map(({ id, title, author, bpm, genre, durationSeconds }) => ({ id, title, author, bpm, genre, durationSeconds })),
        blocked: [...blocked].map(([id, title]) => ({ id, title })),
      },
      null,
      2
    );
  }

  // Favorite instrumentals (persist across sessions)
  const FAVORITES_STORAGE_KEY = 'studio05_youmix_favorites_v1';
  let favorites = [];
  try {
    const rawFav = localStorage.getItem(FAVORITES_STORAGE_KEY);
    if (rawFav) {
      const parsed = JSON.parse(rawFav);
      if (Array.isArray(parsed)) favorites = parsed.filter((b) => b && b.id);
    }
  } catch (_) {}

  // Backfill any previously thumbs-upped picks into favorites (skipping blocked).
  favoritesReady = true;
  {
    let favChanged = false;
    for (const p of picks) {
      if (p && p.id && !isBlocked(p.id) && !favorites.some((f) => f.id === p.id)) {
        favorites.push({ ...p, favoritedAt: p.pickedAt || Date.now() });
        favChanged = true;
      }
    }
    if (favChanged) persistFavorites();
  }
  pruneBlockedState({ persist: true });
  if (state.currentBeat && isBlocked(state.currentBeat.id)) {
    state.currentBeat = state.sessionHistory[state.historyIndex] || null;
    state.duration = state.currentBeat?.durationSeconds || 0;
  }

  function persistFavorites() {
    try {
      localStorage.setItem(FAVORITES_STORAGE_KEY, JSON.stringify(favorites));
    } catch (_) {}
  }

  function isFavorite(id) {
    return favorites.some((b) => b.id === id);
  }

  function toggleFavorite(beat) {
    const target = beat || state.currentBeat;
    if (!target || !target.id) return false;
    const idx = favorites.findIndex((b) => b.id === target.id);
    if (idx >= 0) {
      favorites.splice(idx, 1);
    } else {
      favorites.unshift({ ...target, favoritedAt: Date.now() });
    }
    persistFavorites();
    if (state.arMode && idx < 0) syncFavoritesToPicks();
    emitChange();
    return idx < 0;
  }

  function getQueueListForContext(ctx = state.queueContext) {
    if (ctx === 'favorites') return favorites;
    if (ctx === 'picks') return getEditorPicks();
    return null;
  }

  function setQueueContext(ctx) {
    if (ctx !== 'youmix' && ctx !== 'favorites' && ctx !== 'picks') return;
    if (state.queueContext === ctx) return;
    state.queueContext = ctx;
    state.error = '';
    emitChange();
  }

  function playFavorite(id, context) {
    const resolvedContext =
      context === 'favorites' || context === 'picks'
        ? context
        : favorites.some((b) => b.id === id)
        ? 'favorites'
        : 'picks';
    const primaryList = resolvedContext === 'picks' ? getEditorPicks() : favorites;
    const secondaryList = resolvedContext === 'picks' ? favorites : getEditorPicks();
    const fav = primaryList.find((b) => b.id === id) || secondaryList.find((b) => b.id === id);
    if (!fav || isBlocked(fav.id)) return;
    state.queueContext = resolvedContext;
    state.source = 'youmix';
    if (!state.activated) state.activated = true;
    resumeAudioGraph();
    if (fav.genre) state.genre = fav.genre;
    if (fav.targetBpm) state.targetBpm = fav.targetBpm;
    const entry = { ...fav, playedAt: Date.now() };
    if (state.historyIndex >= 0 && state.historyIndex < state.sessionHistory.length - 1) {
      state.sessionHistory = state.sessionHistory.slice(0, state.historyIndex + 1);
    }
    state.sessionHistory.push(entry);
    state.historyIndex = state.sessionHistory.length - 1;
    markHeard(entry.id);
    persistSession();
    applyYouMixBeat(entry, true);
  }

  // Media Session: lock-screen / notification controls and background-audio hints
  let mediaSessionBound = false;
  let lastMediaKey = '';
  function updateMediaSession() {
    if (typeof navigator === 'undefined' || !('mediaSession' in navigator)) return;
    try {
      if (!mediaSessionBound) {
        mediaSessionBound = true;
        const set = (a, fn) => {
          try { navigator.mediaSession.setActionHandler(a, fn); } catch (_) {}
        };
        set('play', () => { if (!state.isPlaying) togglePlay(); });
        set('pause', () => { if (state.isPlaying) togglePlay(); });
        set('nexttrack', () => nextTrack());
        set('previoustrack', () => prevTrack());
        set('seekto', (d) => { if (d && typeof d.seekTime === 'number') seekTo(d.seekTime); });
      }
      const isCat = state.source === 'catalog';
      const title = isCat ? state.catalogTrack?.title : state.currentBeat?.title;
      if (!title || !state.activated) return;
      const artist = isCat ? 'HV' : state.currentBeat?.author || 'You-Mix Beats';
      const key = `${title}|${artist}`;
      if (key !== lastMediaKey) {
        lastMediaKey = key;
        navigator.mediaSession.metadata = new MediaMetadata({
          title,
          artist,
          album: isCat ? 'HV Catalog' : 'You-Mix Beats',
          artwork: [
            { src: 'icon-192.png', sizes: '192x192', type: 'image/png' },
            { src: 'icon-512.png', sizes: '512x512', type: 'image/png' },
          ],
        });
      }
      navigator.mediaSession.playbackState = state.isPlaying ? 'playing' : 'paused';
    } catch (_) {}
  }

  function emitChange() {
    if (typeof onStateChange === 'function') {
      onStateChange(getState());
    }
    updateMediaSession();
  }

  // ---------------------------------------------------------------------------
  // 1. HV CATALOG WEB AUDIO + <audio> ELEMENT
  // ---------------------------------------------------------------------------
  const audio = document.createElement('audio');
  audio.crossOrigin = 'anonymous';
  audio.preload = 'auto'; // eager buffering to avoid start-of-track stalls

  let audioCtx = null;
  let analyser = null;
  let gainNode = null;
  let mediaSrc = null;
  let freqData = null;
  let timeData = null;
  let catalogUrlList = [];
  let catalogUrlAttempt = 0;
  let beatMixScale = 1;

  function applyOutputVolume() {
    const eff = Math.max(0, Math.min(1, state.volume * beatMixScale));
    if (gainNode) {
      gainNode.gain.value = eff;
    } else {
      audio.volume = eff;
    }
    if (ytPlayer && typeof ytPlayer.setVolume === 'function') {
      try {
        ytPlayer.setVolume(Math.round(eff * 100));
      } catch (_) {}
    }
  }

  function ensureAudioGraph() {
    if (audioCtx) return;
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;
    audioCtx = new AudioCtx();
    audioCtx.addEventListener('statechange', () => {
      if (audioCtx && audioCtx.state === 'interrupted') {
        audioCtx.resume().catch(() => {});
      }
    });
    if (
      typeof navigator !== 'undefined' &&
      navigator.mediaDevices &&
      typeof navigator.mediaDevices.addEventListener === 'function'
    ) {
      navigator.mediaDevices.addEventListener('devicechange', () => {
        if (audioCtx && (audioCtx.state === 'suspended' || audioCtx.state === 'interrupted')) {
          audioCtx.resume().catch(() => {});
        }
        applyOutputVolume();
      });
    }
    analyser = audioCtx.createAnalyser();
    analyser.fftSize = 256;
    analyser.smoothingTimeConstant = 0.78;
    gainNode = audioCtx.createGain();
    gainNode.gain.value = Math.max(0, Math.min(1, state.volume * beatMixScale));
    try {
      mediaSrc = audioCtx.createMediaElementSource(audio);
      mediaSrc.connect(analyser);
      analyser.connect(gainNode);
      gainNode.connect(audioCtx.destination);
      freqData = new Uint8Array(analyser.frequencyBinCount);
      timeData = new Uint8Array(analyser.fftSize);
    } catch (err) {
      console.warn('[musicEngine] MediaElementAudioSource fallback:', err);
      audio.volume = Math.max(0, Math.min(1, state.volume * beatMixScale));
    }
  }

  function resumeAudioGraph() {
    ensureAudioGraph();
    if (audioCtx && (audioCtx.state === 'suspended' || audioCtx.state === 'interrupted')) {
      audioCtx.resume().catch(() => {});
    }
  }

  audio.addEventListener('loadedmetadata', () => {
    if (state.source === 'catalog' && Number.isFinite(audio.duration) && audio.duration > 0) {
      state.duration = audio.duration;
      emitChange();
    }
  });

  audio.addEventListener('timeupdate', () => {
    if (state.source === 'catalog') {
      state.currentTime = audio.currentTime || 0;
      if (Number.isFinite(audio.duration) && audio.duration > 0) {
        state.duration = audio.duration;
      }
    }
  });

  audio.addEventListener('playing', () => {
    if (state.source === 'catalog') {
      state.isLoading = false;
      state.isPlaying = true;
      state.error = '';
      emitChange();
    }
  });

  audio.addEventListener('pause', () => {
    if (state.source === 'catalog' && !audio.ended) {
      state.isPlaying = false;
      emitChange();
    }
  });

  audio.addEventListener('ended', () => {
    if (state.source === 'catalog' && state.activated) {
      nextTrack();
    }
  });

  audio.addEventListener('error', () => {
    if (state.source !== 'catalog') return;
    if (catalogUrlAttempt + 1 < catalogUrlList.length) {
      catalogUrlAttempt++;
      audio.crossOrigin = 'anonymous';
      audio.src = catalogUrlList[catalogUrlAttempt];
      audio.load();
      if (state.isPlaying) {
        audio.play().catch(() => {});
      }
    } else {
      state.isLoading = false;
      state.isPlaying = false;
      state.error = `Could not stream "${state.catalogTrack?.title || 'track'}"`;
      emitChange();
    }
  });

  function loadCatalogIndex(index, autoplay = true) {
    const len = HV_CATALOG.length;
    const normalized = ((index % len) + len) % len;
    const track = HV_CATALOG[normalized];
    state.catalogIndex = normalized;
    state.catalogTrack = track;
    state.currentTime = 0;
    state.duration = track.duration || 0;
    state.error = '';

    catalogUrlList = getCatalogTrackUrls(track);
    catalogUrlAttempt = 0;

    pauseYouTubeInternal();
    audio.pause();
    audio.crossOrigin = 'anonymous';
    audio.src = catalogUrlList[0] || '';
    audio.load();

    if (autoplay && state.activated) {
      state.isLoading = true;
      state.isPlaying = true;
      resumeAudioGraph();
      audio.play().catch((err) => {
        if (err && err.name === 'NotAllowedError') {
          state.isPlaying = false;
          state.isLoading = false;
          emitChange();
        }
      });
    } else {
      state.isLoading = false;
      state.isPlaying = false;
    }
    emitChange();
  }

  // ---------------------------------------------------------------------------
  // 2. SIMPLIFIED YOU-MIX INSTRUMENTAL BEATS ENGINE + YOUTUBE IFRAME API
  // ---------------------------------------------------------------------------
  const candidateCache = new Map(); // `${genre}:${bpm}` -> Array<beat>
  candidateCacheReady = true;
  let ytApiReady = false;
  let ytApiLoading = false;
  let ytPlayer = null;
  let pendingVideoId = '';
  let pendingStartSeconds = 0;
  let wantAutoplayAfterReady = false;
  let errorRetryCount = 0;
  let ytPollLastTime = 0;
  let ytPollTimestamp = 0;
  let ytPollState = -1;
  let ytPollAt = 0;
  const YT_POLL_INTERVAL_MS = 250;
  let beatLoadSeq = 0;

  function warmYouTubeConnections() {
    if (typeof document === 'undefined' || document.getElementById('yt-preconnect')) return;
    ['https://www.youtube.com', 'https://i.ytimg.com', 'https://www.google.com', 'https://you-mix.vercel.app'].forEach((href, i) => {
      const l = document.createElement('link');
      if (i === 0) l.id = 'yt-preconnect';
      l.rel = 'preconnect';
      l.href = href;
      document.head.appendChild(l);
    });
  }

  function ensureYouTubeApi() {
    warmYouTubeConnections();
    if (window.YT && window.YT.Player) {
      ytApiReady = true;
      return Promise.resolve();
    }
    if (ytApiLoading) {
      return new Promise((resolve) => {
        const check = () => {
          if (window.YT && window.YT.Player) {
            ytApiReady = true;
            resolve();
          } else {
            setTimeout(check, 80);
          }
        };
        check();
      });
    }
    ytApiLoading = true;
    return new Promise((resolve) => {
      const prevCb = window.onYouTubeIframeAPIReady;
      window.onYouTubeIframeAPIReady = () => {
        if (typeof prevCb === 'function') prevCb();
        ytApiReady = true;
        resolve();
      };
      if (!document.querySelector('script[src="https://www.youtube.com/iframe_api"]')) {
        const tag = document.createElement('script');
        tag.src = 'https://www.youtube.com/iframe_api';
        tag.onerror = () => resolve();
        document.head.appendChild(tag);
      }
      setTimeout(() => {
        if (window.YT && window.YT.Player) ytApiReady = true;
        resolve();
      }, 4500);
    });
  }

  // --- Playback guards (prevent duplicate loads and stuck first-seconds loops) ---
  let lastLoad = { id: '', start: 0, auto: false, at: 0 };
  let ignoreBackJumpUntil = 0;
  let backJumps = [];
  let loopRecoveredFor = '';

  function markExpectedSeek(ms = 2500) {
    ignoreBackJumpUntil = performance.now() + ms;
    backJumps = [];
  }

  // Load a video into the YT player once; ignore duplicate loads of the same beat fired in quick succession
  function loadIntoYtPlayer(videoId, startSec, autoplay, { force = false } = {}) {
    if (!ytPlayer || !videoId) return;
    const nowMs = performance.now();
    if (
      !force &&
      lastLoad.id === videoId &&
      lastLoad.start === (startSec || 0) &&
      lastLoad.auto === Boolean(autoplay) &&
      nowMs - lastLoad.at < 4000
    ) {
      return;
    }
    lastLoad = { id: videoId, start: startSec || 0, auto: Boolean(autoplay), at: nowMs };
    markExpectedSeek(4000);
    // Beats are audio-only in practice (200px hidden player): request the lowest video
    // quality so startup/rebuffering bandwidth goes to the audio stream.
    const payload = startSec > 0
      ? { videoId, startSeconds: startSec }
      : { videoId };
    try {
      if (autoplay) ytPlayer.loadVideoById(payload);
      else ytPlayer.cueVideoById(payload);
    } catch (_) {}
  }

  // Detects the player repeatedly jumping back (stuck looping the opening seconds) and recovers
  function checkStuckLoop(ytT) {
    if (typeof ytT !== 'number' || Number.isNaN(ytT)) return;
    const nowMs = performance.now();
    if (nowMs < ignoreBackJumpUntil) return;
    if (ytT < ytPollLastTime - 0.75) {
      backJumps.push(nowMs);
      backJumps = backJumps.filter((t) => nowMs - t < 25000);
      if (backJumps.length >= 3 && state.currentBeat) {
        const id = state.currentBeat.id;
        backJumps = [];
        if (loopRecoveredFor !== id) {
          // First recovery: hard reload the beat from just past where it keeps looping
          loopRecoveredFor = id;
          const resumeAt = Math.max(0, Math.floor(ytPollLastTime));
          ytPollLastTime = resumeAt;
          ytPollTimestamp = nowMs;
          loadIntoYtPlayer(id, resumeAt, true, { force: true });
        } else {
          // Still stuck after reload: skip to the next beat
          loopRecoveredFor = '';
          nextTrack();
        }
      }
    }
  }

  // Gentle stall recovery: wait for normal buffering to complete before intervening.
  // Calling seekTo() too early cancels the in-flight range request and causes rebuffering loops
  // on desktop browsers. Only nudge with playVideo() first, then one seekTo() if truly stuck.
  let stallTimer = null;
  let stallNudges = 0;
  let stallStartTime = 0;
  let stallStartPos = 0;
  function clearStallWatchdog() {
    if (stallTimer) {
      clearInterval(stallTimer);
      stallTimer = null;
    }
    stallNudges = 0;
  }
  function startStallWatchdog() {
    if (stallTimer) return;
    stallNudges = 0;
    stallStartTime = performance.now();
    try { stallStartPos = ytPlayer?.getCurrentTime?.() || ytPollLastTime || 0; } catch (_) { stallStartPos = ytPollLastTime || 0; }
    stallTimer = setInterval(() => {
      const YTState = window.YT?.PlayerState || { PLAYING: 1, BUFFERING: 3 };
      let st;
      let curT = 0;
      try {
        st = ytPlayer && ytPlayer.getPlayerState();
        curT = ytPlayer && typeof ytPlayer.getCurrentTime === 'function' ? (ytPlayer.getCurrentTime() || 0) : 0;
      } catch (_) {}
      if (st !== YTState.BUFFERING || state.source !== 'youmix' || !state.isPlaying) {
        clearStallWatchdog();
        return;
      }
      // If playback position actually moved, reset the watchdog instead of interrupting it
      if (curT > stallStartPos + 0.25) {
        stallStartPos = curT;
        stallStartTime = performance.now();
        stallNudges = 0;
        return;
      }
      const elapsed = performance.now() - stallStartTime;
      if (stallNudges === 0 && elapsed >= 6000) {
        stallNudges = 1;
        try {
          if (state.isPlaying || wantAutoplayAfterReady) ytPlayer.playVideo();
        } catch (_) {}
      } else if (stallNudges === 1 && elapsed >= 14000) {
        stallNudges = 2;
        try {
          markExpectedSeek(4000);
          ytPlayer.seekTo(curT || ytPollLastTime || 0, true);
          if (state.isPlaying || wantAutoplayAfterReady) ytPlayer.playVideo();
        } catch (_) {}
      } else if (stallNudges === 2 && elapsed >= 22000) {
        clearStallWatchdog();
        if (state.activated && state.source === 'youmix') {
          if (state.currentBeat?.id) failedVideoIds.add(state.currentBeat.id);
          nextTrack();
        }
      }
    }, 2000);
  }

  const failedVideoIds = new Set();
  let consecutiveEmbedErrors = 0;

  function applyYtIframeReferrerPolicy() {
    try {
      const iframe =
        (ytPlayer && typeof ytPlayer.getIframe === 'function' && ytPlayer.getIframe()) ||
        document.getElementById('yt-beats-host');
      if (iframe && iframe.tagName === 'IFRAME') {
        iframe.setAttribute('referrerpolicy', 'strict-origin-when-cross-origin');
      }
    } catch (_) {}
  }

  function ensureYouTubePlayer(initialVideoId) {
    if (ytPlayer) return;
    if (!ytApiReady || !window.YT || !window.YT.Player) return;
    let hostEl = document.getElementById('yt-beats-host');
    if (!hostEl && typeof document !== 'undefined' && document.body) {
      hostEl = document.createElement('div');
      hostEl.id = 'yt-beats-host';
      document.body.appendChild(hostEl);
    }
    if (!hostEl) return;

    try {
      ytPlayer = new window.YT.Player('yt-beats-host', {
        height: '200',
        width: '200',
        host: 'https://www.youtube.com',
        videoId: initialVideoId || '',
        playerVars: {
          enablejsapi: 1,
          controls: 0,
          disablekb: 1,
          fs: 0,
          rel: 0,
          playsinline: 1,
          iv_load_policy: 3,
          cc_load_policy: 0,
          origin: window.location.origin,
        },
        events: {
          onReady: () => {
            applyYtIframeReferrerPolicy();
            applyOutputVolume();
            const targetId = pendingVideoId || initialVideoId;
            if (targetId && state.source === 'youmix') {
              try {
                loadIntoYtPlayer(
                  targetId,
                  pendingStartSeconds,
                  Boolean(wantAutoplayAfterReady && state.activated)
                );
              } catch (_) {}
            }
          },
          onStateChange: (e) => {
            if (state.source !== 'youmix') return;
            const YTState = window.YT?.PlayerState || { ENDED: 0, PLAYING: 1, PAUSED: 2, BUFFERING: 3, CUED: 5 };
            ytPollState = e.data;
            ytPollAt = performance.now();
            if (e.data === YTState.PLAYING) {
              clearStallWatchdog();
              errorRetryCount = 0;
              consecutiveEmbedErrors = 0;
              state.isLoading = false;
              state.isPlaying = true;
              state.error = '';
              try {
                const dur = ytPlayer.getDuration();
                if (dur > 0) state.duration = dur;
                ytPollLastTime = ytPlayer.getCurrentTime() || 0;
                ytPollTimestamp = performance.now();
              } catch (_) {}
              emitChange();
            } else if (e.data === YTState.PAUSED) {
              clearStallWatchdog();
              state.isLoading = false;
              state.isPlaying = false;
              emitChange();
            } else if (e.data === YTState.ENDED) {
              clearStallWatchdog();
              state.isPlaying = false;
              if (state.activated) {
                nextTrack();
              } else {
                emitChange();
              }
            } else if (e.data === YTState.BUFFERING) {
              state.isLoading = true;
              emitChange();
              startStallWatchdog();
            }
          },
          onError: (e) => {
            if (state.source !== 'youmix') return;
            const code = Number(e?.data);
            const badId = state.currentBeat?.id;
            console.warn(`[musicEngine] YT error (${code || 'unknown'}) for ${badId || 'unknown'}`);

            const isEmbedBlock = code === 101 || code === 150 || code === 152 || code === 153;
            if (isEmbedBlock) consecutiveEmbedErrors++;
            else consecutiveEmbedErrors = 0;

            // If multiple distinct videos immediately fail with embed/config errors (101/150/152/153),
            // stop auto-skipping so we don't burn through the whole queue or blacklist good beats.
            if (consecutiveEmbedErrors >= 3) {
              clearStallWatchdog();
              state.isLoading = false;
              state.isPlaying = false;
              state.error = `YouTube blocked embedded playback (error ${code}) — switch to HV Catalog or try again later`;
              emitChange();
              return;
            }

            if (badId && !isEmbedBlock) {
              failedVideoIds.add(badId);
              for (const [k, list] of candidateCache.entries()) {
                candidateCache.set(
                  k,
                  list.filter((b) => b.id !== badId)
                );
              }
            }
            const activeList = getQueueListForContext();
            if (activeList) {
              const maxRetries = Math.min(8, activeList.length);
              if (activeList.length > 1 && errorRetryCount < maxRetries) {
                errorRetryCount++;
                const curIdx = badId ? activeList.findIndex((b) => b.id === badId) : -1;
                const nextItem = activeList[(curIdx + 1) % activeList.length];
                if (nextItem) {
                  playFavorite(nextItem.id, state.queueContext);
                  return;
                }
              }
              state.isLoading = false;
              state.isPlaying = false;
              state.error = `YouTube error (${e?.data ?? 'unavailable'}) — try Next`;
              emitChange();
              return;
            }
            if (errorRetryCount < 8) {
              errorRetryCount++;
              loadRandomYouMixBeat(state.isPlaying || state.activated, { replaceCurrent: true });
            } else {
              state.isLoading = false;
              state.isPlaying = false;
              state.error = `YouTube error (${e?.data ?? 'unavailable'}) — try Next Beat`;
              emitChange();
            }
          },
        },
      });
      applyYtIframeReferrerPolicy();
    } catch (err) {
      console.warn('[musicEngine] YT Player creation failed:', err);
    }
  }

  function pauseYouTubeInternal() {
    clearStallWatchdog();
    wantAutoplayAfterReady = false;
    ytPollAt = 0;
    if (ytPlayer && typeof ytPlayer.pauseVideo === 'function') {
      try {
        ytPlayer.pauseVideo();
      } catch (_) {}
    }
  }

  // Fully tear down the YouTube iframe when idle or playing HV Catalog so the browser
  // frees its JS heap, DOM, and hardware video decoder memory.
  function destroyYouTubePlayer() {
    clearStallWatchdog();
    wantAutoplayAfterReady = false;
    lastLoad = { id: '', start: 0, auto: false, at: 0 };
    ytPollState = -1;
    ytPollAt = 0;
    if (ytPlayer) {
      const p = ytPlayer;
      ytPlayer = null;
      try {
        if (typeof p.stopVideo === 'function') p.stopVideo();
      } catch (_) {}
      try {
        if (typeof p.destroy === 'function') p.destroy();
      } catch (_) {}
    }
    if (typeof document !== 'undefined' && document.body && !document.getElementById('yt-beats-host')) {
      const host = document.createElement('div');
      host.id = 'yt-beats-host';
      document.body.appendChild(host);
    }
  }

  // Diverse instrumental query bank + small BPM offsets within +-5 BPM.
  // Keeping page <= 2 avoids Vercel search continuation timeouts on deep page numbers.
  const YOUMIX_QUERY_BANK = [
    'type beat',
    'instrumental beat',
    'melodic type beat',
    'dark type beat',
    'chill type beat',
    'smooth type beat',
    'hard type beat',
    'soul type beat',
    'piano type beat',
    'guitar type beat',
    'ambient type beat',
    'bouncy type beat',
    'freestyle beat',
    'night vibe type beat',
    'luxury type beat',
    'trap instrumental',
    'boom bap beat',
    'rnb type beat',
    'west coast type beat',
    'east coast type beat',
    'jazz hop beat',
    'lofi instrumental',
    'free type beat',
    'club type beat',
  ];
  const YOUMIX_BPM_OFFSETS = [0, -2, 2, -4, 4, -1, 1, -3, 3, -5, 5];

  function buildQuerySchedule(genre, targetBpm) {
    const terms = YOUMIX_QUERY_BANK.slice();
    // Keep 'type beat' first for fast initial load, shuffle the rest for variety across sessions
    for (let i = terms.length - 1; i > 1; i--) {
      const j = 1 + Math.floor(Math.random() * i);
      const tmp = terms[i];
      terms[i] = terms[j];
      terms[j] = tmp;
    }
    const schedule = [];
    for (let i = 0; i < terms.length; i++) {
      const offset = YOUMIX_BPM_OFFSETS[i % YOUMIX_BPM_OFFSETS.length];
      const useAllGenre = i >= 6 && i % 3 === 0;
      schedule.push({
        term: terms[i],
        bpm: targetBpm + offset,
        page: 1,
        searchGenre: useAllGenre ? 'all' : genre,
      });
    }
    // Second pass: page 2 + shifted BPM offsets + broader genre
    for (let i = 0; i < terms.length; i++) {
      const offset = YOUMIX_BPM_OFFSETS[(i + 5) % YOUMIX_BPM_OFFSETS.length];
      schedule.push({
        term: terms[i],
        bpm: targetBpm + offset,
        page: 2,
        searchGenre: i % 2 === 0 ? 'all' : genre,
      });
    }
    return schedule;
  }

  const queryScheduleMap = new Map(); // `${genre}:${bpm}` -> { list, cursor }
  function nextQuerySpecs(key, genre, targetBpm, count = 3) {
    let entry = queryScheduleMap.get(key);
    if (!entry || entry.list.length === 0) {
      entry = { list: buildQuerySchedule(genre, targetBpm), cursor: 0 };
      queryScheduleMap.set(key, entry);
    }
    const out = [];
    for (let i = 0; i < count; i++) {
      if (entry.cursor >= entry.list.length) {
        // Completed full cycle of 48 distinct queries: rebuild a fresh shuffled schedule
        entry.list = buildQuerySchedule(genre, targetBpm);
        entry.cursor = 0;
      }
      out.push(entry.list[entry.cursor++]);
    }
    return out;
  }

  async function fetchBeatCandidates(genre, targetBpm, batchSize = 3) {
    const key = `${genre}:${targetBpm}`;
    const existing = candidateCache.get(key) || [];

    const querySearch = async ({ term, bpm, page, searchGenre }) => {
      const url = `${YOUMIX_SEARCH_BASE}?q=${encodeURIComponent(term)}&genre=${encodeURIComponent(searchGenre)}&mood=&contentType=beats&speedLockBpm=${encodeURIComponent(String(bpm))}&freestyle=false&page=${page}`;
      const ctrl = new AbortController();
      const t = setTimeout(() => ctrl.abort(), 8500);
      try {
        const res = await fetch(url, { signal: ctrl.signal });
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        const json = await res.json();
        return Array.isArray(json) ? json : [];
      } finally {
        clearTimeout(t);
      }
    };

    try {
      const specs = nextQuerySpecs(key, genre, targetBpm, batchSize);
      const settled = await Promise.allSettled(specs.map((s) => querySearch(s)));
      const rawBatches = settled
        .filter((r) => r.status === 'fulfilled' && Array.isArray(r.value))
        .map((r) => r.value);

      let combinedNew = [];
      for (const raw of rawBatches) {
        combinedNew.push(...filterInstrumentalBeats(raw, targetBpm, 5));
      }

      // Relax to +-8 BPM only if strict +-5 yielded 0 items in this batch
      if (combinedNew.length === 0) {
        for (const raw of rawBatches) {
          combinedNew.push(...filterInstrumentalBeats(raw, targetBpm, 8));
        }
      }

      // Merge & deduplicate with existing cache (excluding known failed/blocked videos)
      const seen = new Set(existing.map((b) => b.id));
      const merged = existing.filter((b) => !failedVideoIds.has(b.id));
      for (const b of combinedNew) {
        if (!seen.has(b.id) && !failedVideoIds.has(b.id)) {
          seen.add(b.id);
          merged.push(b);
        }
      }
      // If still < 2 items, supplement with curated backups matching +-5 BPM
      if (merged.length < 2) {
        for (const b of BACKUP_BEATS) {
          if (!seen.has(b.id) && !failedVideoIds.has(b.id) && Math.abs(b.bpm - targetBpm) <= 5) {
            seen.add(b.id);
            merged.push(b);
          }
        }
      }
      candidateCache.set(key, merged);
      return merged;
    } catch (err) {
      console.warn('[musicEngine] YouMix search failed, using backup beats:', err?.message || err);
      const strictBackup = BACKUP_BEATS.filter(
        (b) => !failedVideoIds.has(b.id) && Math.abs(b.bpm - targetBpm) <= 5
      );
      if (strictBackup.length > 0) return strictBackup;
      const bpmBackup = BACKUP_BEATS.filter((b) => !failedVideoIds.has(b.id) && Math.abs(b.bpm - targetBpm) <= 10);
      return bpmBackup.length > 0 ? bpmBackup : BACKUP_BEATS;
    }
  }

  function applyYouMixBeat(beat, autoplay = true, { fromRetry = false, startSeconds = 0 } = {}) {
    if (!beat) return;
    if (!fromRetry) errorRetryCount = 0;
    const seq = ++beatLoadSeq;
    const startSec = Math.max(0, Number(startSeconds) || 0);
    state.currentBeat = beat;
    state.currentTime = startSec;
    state.duration = beat.durationSeconds || 180;
    state.error = '';
    ytPollLastTime = startSec;
    ytPollTimestamp = performance.now();

    audio.pause();
    pendingVideoId = beat.id;
    pendingStartSeconds = startSec;
    wantAutoplayAfterReady = Boolean(autoplay && state.activated);

    if (autoplay && state.activated) {
      state.isPlaying = true;
      state.isLoading = true;
    } else {
      state.isPlaying = false;
      state.isLoading = false;
    }

    ensureYouTubeApi().then(() => {
      if (seq !== beatLoadSeq || state.source !== 'youmix') return;
      if (!ytPlayer) {
        ensureYouTubePlayer(beat.id);
      } else if (typeof ytPlayer.loadVideoById === 'function') {
        loadIntoYtPlayer(beat.id, startSec, wantAutoplayAfterReady);
      }
    });

    emitChange();
  }

  let prefetching = false;
  async function loadRandomYouMixBeat(autoplay = true, { replaceCurrent = false } = {}) {
    if (!replaceCurrent) {
      state.queueContext = 'youmix';
      if (autoplay) {
        state.source = 'youmix';
        state.activated = true;
        resumeAudioGraph();
      }
    }
    const reqGenre = state.genre;
    const reqBpm = state.targetBpm;
    const reqSeq = ++beatLoadSeq;

    state.isLoading = true;
    state.error = '';
    emitChange();

    const key = `${reqGenre}:${reqBpm}`;

    // Never auto-serve blocked or failed beats; prefer never-heard non-favorite beats first.
    const isHardExcluded = (b) => !b || !b.id || isBlocked(b.id) || failedVideoIds.has(b.id);
    const isExcluded = (b) => isHardExcluded(b) || isFavorite(b.id);
    const isFresh = (b) => !playedIds.has(b.id) && !isExcluded(b) && b.id !== state.currentBeat?.id;
    let pool = (candidateCache.get(key) || []).filter((b) => !isExcluded(b));
    let unplayed = pool.filter(isFresh);

    // Run up to 3 fast parallel query batches (3 distinct queries each = up to 9 searches)
    for (let attempt = 0; unplayed.length === 0 && attempt < 3; attempt++) {
      pool = (await fetchBeatCandidates(reqGenre, reqBpm, 3)).filter((b) => !isExcluded(b));
      if (reqSeq !== beatLoadSeq) return null; // Newer track request took over
      unplayed = pool.filter(isFresh);
    }

    // Continuous play fallback: if fresh search pool is temporarily exhausted, smoothly
    // rotate through the oldest-heard non-blocked beats (never stopping playback).
    if (unplayed.length === 0) {
      const curId = state.currentBeat?.id;
      const order = [...playedIds];
      const rank = (b) => {
        const idx = order.indexOf(b.id);
        return idx === -1 ? -1 : idx;
      };
      let cand = pool.filter((b) => b.id !== curId && !isExcluded(b));
      if (cand.length === 0) {
        // Also allow non-blocked cached beats (even if favorited) before giving up
        cand = (candidateCache.get(key) || []).filter((b) => b.id !== curId && !isHardExcluded(b));
      }
      if (cand.length === 0) {
        // Last fallback: curated backup beats closest to target BPM
        cand = BACKUP_BEATS.filter((b) => b.id !== curId && !isHardExcluded(b))
          .sort((a, b) => Math.abs(a.bpm - reqBpm) - Math.abs(b.bpm - reqBpm));
      }
      if (cand.length > 0) {
        cand.sort((x, y) => rank(x) - rank(y));
        // Pick randomly among the oldest 5 least-recently-played tracks for genuine randomness
        const windowSize = Math.min(5, cand.length);
        unplayed = cand.slice(0, windowSize);
      } else {
        unplayed = pool.filter((b) => !isHardExcluded(b));
      }
    }

    if (unplayed.length === 0) {
      state.isLoading = false;
      state.isPlaying = false;
      state.error = `No instrumental beats found near ${reqBpm} BPM`;
      emitChange();
      return null;
    }

    const chosen = unplayed[Math.floor(Math.random() * unplayed.length)];
    markHeard(chosen.id);

    const entry = {
      ...chosen,
      genre: reqGenre,
      targetBpm: reqBpm,
      playedAt: Date.now(),
    };

    if (replaceCurrent && state.historyIndex >= 0 && state.historyIndex < state.sessionHistory.length) {
      state.sessionHistory[state.historyIndex] = entry;
    } else {
      state.sessionHistory.push(entry);
      state.historyIndex = state.sessionHistory.length - 1;
    }
    persistSession();

    applyYouMixBeat(entry, autoplay, { fromRetry: replaceCurrent });

    // Proactively warm the candidate pool whenever <= 4 fresh beats remain
    const remainingFresh = (candidateCache.get(key) || []).filter(isFresh).length;
    if (remainingFresh <= 4 && !prefetching) {
      prefetching = true;
      fetchBeatCandidates(reqGenre, reqBpm, 3)
        .catch(() => {})
        .finally(() => { prefetching = false; });
    }
    return entry;
  }

  // ---------------------------------------------------------------------------
  // 3. PUBLIC CONTROLS
  // ---------------------------------------------------------------------------
  function activate({ source } = {}) {
    state.activated = true;
    if (source && (source === 'catalog' || source === 'youmix')) {
      state.source = source;
    }
    resumeAudioGraph();

    if (state.source === 'catalog') {
      if (!audio.src) {
        loadCatalogIndex(state.catalogIndex, true);
      } else {
        state.isPlaying = true;
        audio.play().catch(() => {});
        emitChange();
      }
    } else {
      if (state.currentBeat) {
        applyYouMixBeat(state.currentBeat, true);
      } else {
        const activeList = getQueueListForContext();
        if (activeList) {
          if (activeList.length > 0) playFavorite(activeList[0].id, state.queueContext);
          else {
            state.error = state.queueContext === 'favorites' ? 'No favorites saved yet' : "No Editor's Picks available";
            emitChange();
          }
        } else {
          loadRandomYouMixBeat(true);
        }
      }
    }
  }

  function deactivate() {
    state.activated = false;
    state.isPlaying = false;
    state.isLoading = false;
    audio.pause();
    destroyYouTubePlayer();
    emitChange();
  }

  function setSource(nextSource) {
    if (nextSource !== 'catalog' && nextSource !== 'youmix') return;
    if (state.source === nextSource) return;

    state.source = nextSource;
    state.error = '';

    if (nextSource === 'catalog') {
      destroyYouTubePlayer();
      if (state.activated) {
        loadCatalogIndex(state.catalogIndex, true);
      } else {
        state.duration = state.catalogTrack?.duration || 0;
        state.currentTime = 0;
        emitChange();
      }
    } else {
      audio.pause();
      if (state.activated) {
        if (state.currentBeat) {
          applyYouMixBeat(state.currentBeat, true);
        } else {
          loadRandomYouMixBeat(true);
        }
      } else {
        state.currentTime = 0;
        state.duration = state.currentBeat?.durationSeconds || 0;
        emitChange();
      }
    }
  }

  function selectCatalogTrack(indexOrId, autoplay = true) {
    let idx = typeof indexOrId === 'number' ? indexOrId : HV_CATALOG.findIndex((t) => t.id === indexOrId);
    if (idx < 0) idx = 0;
    state.source = 'catalog';
    if (!state.activated) state.activated = true;
    loadCatalogIndex(idx, autoplay);
  }

  function setYouMixGenre(nextGenre) {
    if (!YOUMIX_GENRES.some((g) => g.id === nextGenre)) return;
    state.queueContext = 'youmix';
    state.genre = nextGenre;
    state.source = 'youmix';
    persistSession();
    if (state.activated) {
      loadRandomYouMixBeat(true);
    } else {
      emitChange();
    }
  }

  function setYouMixBpm(nextBpm) {
    const snapped = Math.max(70, Math.min(160, Math.round(Number(nextBpm) / 10) * 10));
    state.queueContext = 'youmix';
    state.targetBpm = snapped;
    state.source = 'youmix';
    persistSession();
    if (state.activated) {
      loadRandomYouMixBeat(true);
    } else {
      emitChange();
    }
  }

  function stepYouMixBpm(delta) {
    const next = Math.max(70, Math.min(160, state.targetBpm + delta));
    if (next !== state.targetBpm) {
      setYouMixBpm(next);
    }
  }

  function togglePlay() {
    if (!state.activated) {
      activate();
      return;
    }
    if (state.source === 'catalog') {
      resumeAudioGraph();
      if (!audio.src) {
        loadCatalogIndex(state.catalogIndex, true);
        return;
      }
      if (audio.paused) {
        state.isPlaying = true;
        audio.play().catch((err) => {
          if (err && err.name === 'NotAllowedError') {
            state.isPlaying = false;
            emitChange();
          }
        });
      } else {
        audio.pause();
        state.isPlaying = false;
      }
      emitChange();
    } else {
      if (!state.currentBeat) {
        const activeList = getQueueListForContext();
        if (activeList) {
          if (activeList.length > 0) playFavorite(activeList[0].id, state.queueContext);
          else {
            state.error = state.queueContext === 'favorites' ? 'No favorites saved yet' : "No Editor's Picks available";
            emitChange();
          }
          return;
        }
        loadRandomYouMixBeat(true);
        return;
      }
      if (!ytPlayer) {
        applyYouMixBeat(state.currentBeat, !state.isPlaying);
        return;
      }
      try {
        if (state.isPlaying) {
          ytPlayer.pauseVideo();
          state.isPlaying = false;
        } else {
          wantAutoplayAfterReady = true;
          ytPlayer.playVideo();
          state.isPlaying = true;
        }
      } catch (_) {}
      emitChange();
    }
  }

  function nextTrack() {
    if (!state.activated) state.activated = true;
    if (state.source === 'catalog') {
      loadCatalogIndex(state.catalogIndex + 1, true);
    } else {
      const activeList = getQueueListForContext();
      if (activeList) {
        if (activeList.length === 0) {
          state.isLoading = false;
          state.isPlaying = false;
          state.error = state.queueContext === 'favorites' ? 'No favorites saved yet' : "No Editor's Picks available";
          emitChange();
          return;
        }
        const curIdx = state.currentBeat ? activeList.findIndex((b) => b.id === state.currentBeat.id) : -1;
        const nextIdx = (curIdx + 1) % activeList.length;
        playFavorite(activeList[nextIdx].id, state.queueContext);
        return;
      }
      while (state.historyIndex >= 0 && state.historyIndex < state.sessionHistory.length - 1) {
        state.historyIndex++;
        const beat = state.sessionHistory[state.historyIndex];
        if (!beat || isBlocked(beat.id)) continue;
        persistSession();
        applyYouMixBeat(beat, true);
        return;
      }
      loadRandomYouMixBeat(true);
    }
  }

  function prevTrack() {
    if (!state.activated) state.activated = true;
    if (state.source === 'catalog') {
      loadCatalogIndex(state.catalogIndex - 1, true);
    } else {
      const activeList = getQueueListForContext();
      if (activeList) {
        if (activeList.length === 0) {
          state.isLoading = false;
          state.isPlaying = false;
          state.error = state.queueContext === 'favorites' ? 'No favorites saved yet' : "No Editor's Picks available";
          emitChange();
          return;
        }
        const curIdx = state.currentBeat ? activeList.findIndex((b) => b.id === state.currentBeat.id) : -1;
        if (curIdx > 0) {
          playFavorite(activeList[curIdx - 1].id, state.queueContext);
        } else if (curIdx === 0 && activeList.length > 1) {
          playFavorite(activeList[activeList.length - 1].id, state.queueContext);
        } else if (curIdx === -1) {
          playFavorite(activeList[0].id, state.queueContext);
        } else {
          seekTo(0);
        }
        return;
      }
      let playedPrev = false;
      while (state.historyIndex > 0) {
        state.historyIndex--;
        const beat = state.sessionHistory[state.historyIndex];
        if (!beat || isBlocked(beat.id)) continue;
        persistSession();
        applyYouMixBeat(beat, true);
        playedPrev = true;
        break;
      }
      if (!playedPrev && state.currentBeat) {
        // Restart current beat if already at index 0
        seekTo(0);
      }
    }
  }

  function jumpToSessionIndex(idx) {
    if (idx < 0 || idx >= state.sessionHistory.length) return;
    state.queueContext = 'youmix';
    state.source = 'youmix';
    if (!state.activated) state.activated = true;
    state.historyIndex = idx;
    const beat = state.sessionHistory[idx];
    if (beat.genre) state.genre = beat.genre;
    if (beat.targetBpm) state.targetBpm = beat.targetBpm;
    persistSession();
    applyYouMixBeat(beat, true);
  }

  function clearYouMixQueue() {
    clearStallWatchdog();
    beatLoadSeq++;
    state.sessionHistory = [];
    state.historyIndex = -1;
    state.currentBeat = null;
    queryScheduleMap.clear(); // heard-memory intentionally persists so listeners keep getting fresh beats
    pendingVideoId = '';
    pendingStartSeconds = 0;
    wantAutoplayAfterReady = false;
    errorRetryCount = 0;

    if (state.source === 'youmix') {
      state.isPlaying = false;
      state.isLoading = false;
      state.currentTime = 0;
      state.duration = 0;
      state.error = '';
      ytPollLastTime = 0;
      ytPollTimestamp = performance.now();
      if (ytPlayer) {
        try {
          if (typeof ytPlayer.stopVideo === 'function') {
            ytPlayer.stopVideo();
          } else if (typeof ytPlayer.pauseVideo === 'function') {
            ytPlayer.pauseVideo();
          }
        } catch (_) {}
      }
    }

    persistSession();
    emitChange();
  }

  function seekTo(seconds) {
    const dur = state.duration || 1;
    const clamped = Math.max(0, Math.min(dur, seconds));
    state.currentTime = clamped;
    if (state.source === 'catalog') {
      try {
        audio.currentTime = clamped;
      } catch (_) {}
    } else if (ytPlayer && typeof ytPlayer.seekTo === 'function') {
      try {
        markExpectedSeek();
        ytPlayer.seekTo(clamped, true);
        ytPollLastTime = clamped;
        ytPollTimestamp = performance.now();
      } catch (_) {}
    }
    emitChange();
  }

  function setVolume(vol) {
    const v = Math.max(0, Math.min(1, Number(vol)));
    state.volume = v;
    try {
      localStorage.setItem(VOLUME_STORAGE_KEY, String(v));
    } catch (_) {}
    applyOutputVolume();
    emitChange();
  }

  function setBeatMixScale(scale) {
    const s = Number.isFinite(scale) ? Math.max(0, Math.min(1, scale)) : 1;
    beatMixScale = s;
    applyOutputVolume();
  }

  function getPlaybackSnapshot() {
    if (state.source === 'catalog') {
      const tr = state.catalogTrack || HV_CATALOG[0];
      const rawTime = audio.currentTime || 0;
      const dur = Number.isFinite(audio.duration) && audio.duration > 0 ? audio.duration : (tr?.duration || state.duration || 0);
      const isAdvancing = Boolean(state.activated && state.isPlaying && !audio.paused && !audio.ended && audio.readyState >= 2);
      return {
        activated: state.activated,
        source: 'catalog',
        isPlaying: state.isPlaying,
        isLoading: state.isLoading,
        currentTime: rawTime,
        rawTime,
        duration: dur,
        bpm: tr?.bpm || 100,
        downbeatOffset: tr?.downbeatOffset || 0,
        trackId: tr?.id || '',
        title: tr?.title || 'HV Catalog',
        artist: tr?.artist || 'HV Music',
        genre: 'catalog',
        targetBpm: tr?.bpm || 100,
        isAdvancing,
      };
    }

    const b = state.currentBeat;
    const nowMs = performance.now();
    let rawTime = ytPollLastTime;
    let ytState = ytPollState;
    if (b && ytPlayer && (ytPollAt === 0 || nowMs - ytPollAt >= YT_POLL_INTERVAL_MS)) {
      ytPollAt = nowMs;
      try {
        if (typeof ytPlayer.getPlayerState === 'function') {
          ytState = ytPlayer.getPlayerState();
          ytPollState = ytState;
        }
        if (typeof ytPlayer.getCurrentTime === 'function') {
          const ytT = ytPlayer.getCurrentTime();
          if (typeof ytT === 'number' && !Number.isNaN(ytT)) {
            rawTime = ytT;
            if (state.isPlaying && Math.abs(ytT - ytPollLastTime) > 0.005) {
              ytPollLastTime = ytT;
              ytPollTimestamp = nowMs;
            }
          }
        }
        const ytD = ytPlayer.getDuration?.();
        if (typeof ytD === 'number' && ytD > 0) {
          state.duration = ytD;
        }
      } catch (_) {}
    }

    const isAdvancing = Boolean(b && state.activated && state.isPlaying && ytState === 1);
    const interpOffset = isAdvancing ? Math.max(0, Math.min(0.35, (nowMs - ytPollTimestamp) * 0.001)) : 0;
    const liveTime = b ? Math.min(state.duration || 300, ytPollLastTime + interpOffset) : 0;

    return {
      activated: state.activated,
      source: 'youmix',
      isPlaying: state.isPlaying,
      isLoading: state.isLoading,
      currentTime: liveTime,
      rawTime,
      duration: b ? (state.duration || b.durationSeconds || 180) : 0,
      bpm: b?.bpm || state.targetBpm,
      downbeatOffset: 0,
      trackId: b?.id || '',
      title: b?.title || '',
      artist: b?.author || 'You-Mix Beats',
      genre: b?.genre || state.genre,
      targetBpm: state.targetBpm,
      isAdvancing,
    };
  }

  function prepareTrackForTake(meta, { startSec = 0, autoplay = false } = {}) {
    if (!meta || meta.source === 'none' || !meta.trackId) return false;
    const seekPos = Math.max(0, Number(startSec) || 0);
    state.activated = true;
    state.error = '';

    if (meta.source === 'catalog') {
      state.source = 'catalog';
      pauseYouTubeInternal();
      let idx = HV_CATALOG.findIndex((t) => t.id === meta.trackId);
      if (idx < 0) idx = 0;
      const targetTrack = HV_CATALOG[idx];
      if (state.catalogTrack?.id !== targetTrack.id || !audio.src) {
        loadCatalogIndex(idx, false);
      }

      const applySeek = () => {
        try {
          audio.currentTime = seekPos;
        } catch (_) {}
      };
      if (audio.readyState >= 1) {
        applySeek();
      } else {
        const onMeta = () => {
          audio.removeEventListener('loadedmetadata', onMeta);
          applySeek();
        };
        audio.addEventListener('loadedmetadata', onMeta);
      }

      state.currentTime = seekPos;
      if (autoplay) {
        resumeAudioGraph();
        state.isPlaying = true;
        state.isLoading = audio.readyState < 2;
        audio.play().catch(() => {
          state.isPlaying = false;
          state.isLoading = false;
          emitChange();
        });
      } else {
        audio.pause();
        state.isPlaying = false;
        state.isLoading = false;
      }
      emitChange();
      return true;
    }

    if (meta.source === 'youmix') {
      state.source = 'youmix';
      audio.pause();

      if (state.currentBeat?.id === meta.trackId && ytPlayer) {
        state.currentTime = seekPos;
        ytPollLastTime = seekPos;
        ytPollTimestamp = performance.now();
        try {
          markExpectedSeek();
          ytPlayer.seekTo?.(seekPos, true);
          if (autoplay) {
            wantAutoplayAfterReady = true;
            ytPlayer.playVideo?.();
            state.isPlaying = true;
            state.isLoading = false;
          } else {
            wantAutoplayAfterReady = false;
            ytPlayer.pauseVideo?.();
            state.isPlaying = false;
            state.isLoading = false;
          }
        } catch (_) {}
        emitChange();
        return true;
      }

      const existingBeat = state.sessionHistory.find((b) => b.id === meta.trackId);
      const beatObj = existingBeat || {
        id: meta.trackId,
        title: meta.title || 'Recorded Beat',
        author: meta.artist || 'You-Mix Beats',
        bpm: meta.bpm || state.targetBpm,
        durationSeconds: meta.duration || 180,
        genre: meta.genre || state.genre,
      };
      applyYouMixBeat(beatObj, autoplay, { startSeconds: seekPos });
      return true;
    }

    return false;
  }

  // ---------------------------------------------------------------------------
  // 4. REAL-TIME AUDIO TELEMETRY (Pre-allocated buffers for 60fps 3D scene)
  // ---------------------------------------------------------------------------
  const telemetry = {
    activated: false,
    playing: false,
    source: 'youmix',
    title: state.currentBeat ? state.currentBeat.title : `${state.genre.toUpperCase()} · ${state.targetBpm} BPM`,
    artist: state.currentBeat ? state.currentBeat.author : 'You-Mix Beats',
    bpm: state.currentBeat?.bpm || state.targetBpm,
    currentTime: 0,
    duration: state.currentBeat?.durationSeconds || 0,
    bands24: new Float32Array(24),
    spectrum32: new Float32Array(32),
    waveform64: new Float32Array(64),
    sub: 0,
    lowMid: 0,
    mid: 0,
    high: 0,
    rms: 0,
    lufs: -Infinity,
    vuLeft: 0,
    vuRight: 0,
    beatPhase: 0,
    beatPulse: 0,
    stepIndex: 0,
    hasRealFft: false,
  };

  let lastTelemetryTime = 0;
  let lastYtBridgePollMs = 0;

  function getTelemetry(nowSec) {
    const dt = lastTelemetryTime > 0 ? Math.min(0.08, Math.max(0.001, nowSec - lastTelemetryTime)) : 0.016;
    lastTelemetryTime = nowSec;

    telemetry.activated = state.activated;
    telemetry.playing = state.activated && state.isPlaying;
    telemetry.source = state.source;

    if (state.source === 'catalog') {
      const tr = state.catalogTrack || HV_CATALOG[0];
      telemetry.title = tr?.title || 'HV Catalog';
      telemetry.artist = tr?.artist || 'HV Music';
      telemetry.bpm = tr?.bpm || 100;
      telemetry.currentTime = audio.currentTime || state.currentTime || 0;
      telemetry.duration = Number.isFinite(audio.duration) && audio.duration > 0 ? audio.duration : (tr?.duration || 180);
    } else {
      const b = state.currentBeat;
      telemetry.title = b ? b.title : `${state.genre.toUpperCase()} · ${state.targetBpm} BPM`;
      telemetry.artist = b ? b.author : 'You-Mix Beats';
      telemetry.bpm = b?.bpm || state.targetBpm;

      if (!b) {
        state.currentTime = 0;
        state.duration = 0;
        telemetry.currentTime = 0;
        telemetry.duration = 0;
      } else {
        const nowMs = performance.now();
        if (ytPlayer && typeof ytPlayer.getCurrentTime === 'function' && telemetry.playing && nowMs - lastYtBridgePollMs >= 250) {
          lastYtBridgePollMs = nowMs;
          try {
            const ytT = ytPlayer.getCurrentTime();
            if (typeof ytT === 'number' && !Number.isNaN(ytT)) {
              checkStuckLoop(ytT);
              if (Math.abs(ytT - ytPollLastTime) > 0.01) {
                ytPollLastTime = ytT;
                ytPollTimestamp = nowMs;
              }
            }
            const ytD = ytPlayer.getDuration();
            if (typeof ytD === 'number' && ytD > 0) {
              state.duration = ytD;
            }
          } catch (_) {}
        }
        const interpOffset = telemetry.playing ? (nowMs - ytPollTimestamp) * 0.001 : 0;
        state.currentTime = Math.min(state.duration || 300, ytPollLastTime + Math.max(0, Math.min(0.35, interpOffset)));
        telemetry.currentTime = state.currentTime;
        telemetry.duration = state.duration || 180;
      }
    }

    // Compute beat phase & pulse from current playback time
    const downbeat = state.source === 'catalog' ? (state.catalogTrack?.downbeatOffset || 0) : 0;
    const beatsPerSec = telemetry.bpm / 60;
    const beatPos = Math.max(0, (telemetry.currentTime - downbeat) * beatsPerSec);
    telemetry.beatPhase = beatPos % 1;
    telemetry.stepIndex = Math.floor(beatPos * 4) % 32;

    if (!telemetry.activated || !telemetry.playing) {
      // Smoothly decay meters to idle zero
      const decay = Math.exp(-dt * 9);
      for (let i = 0; i < 24; i++) telemetry.bands24[i] *= decay;
      for (let i = 0; i < 32; i++) telemetry.spectrum32[i] *= decay;
      for (let i = 0; i < 64; i++) telemetry.waveform64[i] *= decay;
      telemetry.sub *= decay;
      telemetry.lowMid *= decay;
      telemetry.mid *= decay;
      telemetry.high *= decay;
      telemetry.rms *= decay;
      telemetry.vuLeft *= decay;
      telemetry.vuRight *= decay;
      telemetry.beatPulse *= decay;
      telemetry.lufs = -Infinity;
      telemetry.hasRealFft = false;
      return telemetry;
    }

    let gotRealAudio = false;
    if (state.source === 'catalog' && analyser && freqData && timeData) {
      analyser.getByteFrequencyData(freqData);
      analyser.getByteTimeDomainData(timeData);

      let binSum = 0;
      for (let i = 0; i < freqData.length; i++) binSum += freqData[i];

      if (binSum > 12) {
        gotRealAudio = true;
        const nBins = freqData.length; // 128

        // Logarithmically group 128 FFT bins into 24 console channels
        for (let ch = 0; ch < 24; ch++) {
          const t0 = Math.pow(ch / 24, 1.55);
          const t1 = Math.pow((ch + 1) / 24, 1.55);
          const b0 = Math.min(nBins - 1, Math.floor(t0 * (nBins * 0.88)));
          const b1 = Math.max(b0 + 1, Math.min(nBins, Math.ceil(t1 * (nBins * 0.88))));
          let acc = 0;
          for (let b = b0; b < b1; b++) acc += freqData[b];
          const val = Math.min(1, (acc / ((b1 - b0) * 255)) * 1.18);
          telemetry.bands24[ch] = telemetry.bands24[ch] * 0.35 + val * 0.65;
        }

        // 32-band spectrum curve
        for (let s = 0; s < 32; s++) {
          const idx0 = Math.floor(Math.pow(s / 32, 1.45) * (nBins * 0.9));
          const idx1 = Math.max(idx0 + 1, Math.floor(Math.pow((s + 1) / 32, 1.45) * (nBins * 0.9)));
          let acc = 0;
          for (let b = idx0; b < idx1; b++) acc += freqData[b];
          const val = Math.min(1, (acc / ((idx1 - idx0) * 255)) * 1.15);
          telemetry.spectrum32[s] = telemetry.spectrum32[s] * 0.3 + val * 0.7;
        }

        // Real time-domain waveform
        for (let w = 0; w < 64; w++) {
          const sampleIdx = Math.floor((w / 64) * timeData.length);
          telemetry.waveform64[w] = (timeData[sampleIdx] - 128) / 128;
        }

        const avgRange = (start, end) => {
          let sum = 0;
          for (let i = start; i <= end && i < nBins; i++) sum += freqData[i];
          return sum / (Math.max(1, end - start + 1) * 255);
        };
        telemetry.sub = Math.min(1, avgRange(0, 4) * 1.15);
        telemetry.lowMid = Math.min(1, avgRange(5, 14) * 1.18);
        telemetry.mid = Math.min(1, avgRange(15, 45) * 1.28);
        telemetry.high = Math.min(1, avgRange(46, 110) * 1.45);

        let sq = 0;
        for (let i = 0; i < timeData.length; i++) {
          const n = (timeData[i] - 128) / 128;
          sq += n * n;
        }
        const rawRms = Math.sqrt(sq / timeData.length);
        telemetry.rms = Math.min(1, rawRms * 2.4);
        telemetry.beatPulse = Math.max(telemetry.sub * 0.9, Math.pow(Math.max(0, 1 - telemetry.beatPhase * 2.6), 2) * 0.65);
      }
    }

    telemetry.hasRealFft = gotRealAudio;

    // Beat-locked reactive envelope for YouTube IFrame playback (where cross-origin iframe
    // denies direct PCM/FFT access) or while stream buffers initially
    if (!gotRealAudio) {
      const p = telemetry.beatPhase;
      const kick = Math.pow(Math.max(0, 1 - p * 3.1), 2.1);
      const offKick = Math.pow(Math.max(0, 1 - (((p + 0.5) % 1) * 3.8)), 2.2) * 0.48;
      const snareStep = Math.floor(beatPos) % 4;
      const snare = (snareStep === 1 || snareStep === 3) ? Math.pow(Math.max(0, 1 - p * 3.5), 1.8) : 0;
      const hat = Math.pow(Math.max(0, 1 - (((beatPos * 2) % 1) * 3.6)), 1.6);

      const g = state.genre;
      const subGain = g === 'trap' ? 1.0 : g === 'hiphop' ? 0.92 : g === 'lofi' ? 0.62 : 0.82;
      const hatGain = g === 'trap' ? 0.92 : g === 'afrobeats' ? 0.88 : 0.68;
      const vol = 0.35 + state.volume * 0.65;

      telemetry.sub = Math.min(1, (kick * 0.9 + offKick) * subGain * vol);
      telemetry.lowMid = Math.min(1, (kick * 0.5 + snare * 0.65 + 0.22 + 0.14 * Math.sin(nowSec * 3.1)) * vol);
      telemetry.mid = Math.min(1, (snare * 0.72 + 0.32 + 0.18 * Math.sin(nowSec * 4.7 + beatPos)) * vol);
      telemetry.high = Math.min(1, (hat * 0.76 + snare * 0.4 + 0.12) * hatGain * vol);
      telemetry.rms = Math.min(1, (telemetry.sub * 0.38 + telemetry.lowMid * 0.28 + telemetry.mid * 0.22 + telemetry.high * 0.12));
      telemetry.beatPulse = Math.max(kick * 0.95, snare * 0.65) * vol;

      for (let ch = 0; ch < 24; ch++) {
        const norm = ch / 23;
        const base =
          norm < 0.25
            ? telemetry.sub
            : norm < 0.52
            ? telemetry.lowMid
            : norm < 0.78
            ? telemetry.mid
            : telemetry.high;
        const ripple = 0.78 + 0.24 * Math.sin(nowSec * 6.2 + ch * 0.75 + beatPos * 2.2);
        const val = Math.min(1, Math.max(0.06, base * ripple));
        telemetry.bands24[ch] = telemetry.bands24[ch] * 0.32 + val * 0.68;
      }

      for (let s = 0; s < 32; s++) {
        const fNorm = s / 31;
        const bandVal =
          fNorm < 0.22
            ? telemetry.sub
            : fNorm < 0.48
            ? telemetry.lowMid
            : fNorm < 0.78
            ? telemetry.mid
            : telemetry.high;
        const shape = (1 - fNorm * 0.35) * (0.76 + 0.26 * Math.cos(nowSec * 5.4 + s * 0.55));
        telemetry.spectrum32[s] = telemetry.spectrum32[s] * 0.28 + Math.min(1, bandVal * shape) * 0.72;
      }

      for (let w = 0; w < 64; w++) {
        const x = w / 64;
        const env = 0.25 + telemetry.rms * 0.75;
        telemetry.waveform64[w] =
          env *
          (Math.sin(x * Math.PI * 6 + nowSec * 14) * 0.58 +
            Math.cos(x * Math.PI * 14 - nowSec * 22) * 0.32);
      }
    }

    // Ballistic VU meter needles (fast attack, realistic 300ms release)
    const targetVuL = Math.min(1, telemetry.rms * 1.15 + telemetry.sub * 0.22);
    const targetVuR = Math.min(1, telemetry.rms * 1.12 + telemetry.mid * 0.24);
    const atk = Math.min(1, dt * 18);
    const rel = Math.min(1, dt * 5.2);
    telemetry.vuLeft += (targetVuL - telemetry.vuLeft) * (targetVuL > telemetry.vuLeft ? atk : rel);
    telemetry.vuRight += (targetVuR - telemetry.vuRight) * (targetVuR > telemetry.vuRight ? atk : rel);

    // LUFS readout mapped realistically from RMS
    const safeRms = Math.max(0.002, telemetry.rms);
    telemetry.lufs = Math.max(-36, Math.min(-4.2, 20 * Math.log10(safeRms) - 3.5));

    return telemetry;
  }

  function getState() {
    return {
      activated: state.activated,
      source: state.source,
      queueContext: state.queueContext,
      isPlaying: state.isPlaying,
      isLoading: state.isLoading,
      error: state.error,
      volume: state.volume,
      currentTime: state.currentTime,
      duration: state.duration,
      catalogIndex: state.catalogIndex,
      catalogTrack: state.catalogTrack,
      catalogCount: HV_CATALOG.length,
      genre: state.genre,
      targetBpm: state.targetBpm,
      currentBeat: state.currentBeat,
      sessionHistory: [...state.sessionHistory],
      favorites: [...favorites],
      historyIndex: state.historyIndex,
      arMode: state.arMode,
      picks: [...picks],
      editorPicks: getEditorPicks(),
      globalPicks: [...globalPicks],
      blockedCount: blocked.size,
      heardCount: playedIds.size,
      currentIsPick: Boolean(
        state.currentBeat &&
        !isBlocked(state.currentBeat.id) &&
        (picks.some((p) => p.id === state.currentBeat.id) || globalPicks.some((p) => p.id === state.currentBeat.id))
      ),
      currentIsBlocked: Boolean(state.currentBeat && !state.isLoading && isBlocked(state.currentBeat.id)),
      hasSyncToken: Boolean(arSyncToken),
      syncStatus,
      syncMessage,
      canGoPrev:
        state.source === 'catalog' ||
        (getQueueListForContext() ? getQueueListForContext().length > 0 : state.historyIndex > 0),
      canGoNext: true,
    };
  }

  function getOutputRoutingState() {
    const sinkId =
      audioCtx && typeof audioCtx.sinkId === 'string'
        ? audioCtx.sinkId
        : typeof audio.sinkId === 'string'
        ? audio.sinkId
        : '';
    return {
      sinkId,
      isPlaying: state.isPlaying,
      source: state.source,
    };
  }

  function restoreAudioOutputRouting({ preferredSinkId, resumeIfInterrupted = false } = {}) {
    if (audioCtx && (audioCtx.state === 'suspended' || audioCtx.state === 'interrupted')) {
      audioCtx.resume().catch(() => {});
    }
    if (typeof preferredSinkId === 'string') {
      if (audioCtx && typeof audioCtx.setSinkId === 'function' && audioCtx.sinkId !== preferredSinkId) {
        audioCtx.setSinkId(preferredSinkId).catch(() => {});
      }
      if (typeof audio.setSinkId === 'function' && audio.sinkId !== preferredSinkId) {
        audio.setSinkId(preferredSinkId).catch(() => {});
      }
    }
    applyOutputVolume();

    if (state.activated && (state.isPlaying || resumeIfInterrupted)) {
      if (state.source === 'catalog') {
        if (audio.src && audio.paused && !audio.ended) {
          state.isPlaying = true;
          resumeAudioGraph();
          audio.play().catch(() => {});
          emitChange();
        }
      } else if (state.currentBeat && ytPlayer) {
        try {
          if (typeof ytPlayer.getPlayerState === 'function' && ytPlayer.getPlayerState() !== 1) {
            state.isPlaying = true;
            ytPlayer.playVideo?.();
            emitChange();
          } else if (resumeIfInterrupted && !state.isPlaying) {
            state.isPlaying = true;
            ytPlayer.playVideo?.();
            emitChange();
          }
        } catch (_) {}
      }
    }
  }

  return {
    activate,
    deactivate,
    setSource,
    setQueueContext,
    selectCatalogTrack,
    setYouMixGenre,
    setYouMixBpm,
    stepYouMixBpm,
    loadRandomYouMixBeat,
    togglePlay,
    nextTrack,
    prevTrack,
    jumpToSessionIndex,
    clearYouMixQueue,
    arThumbsUp,
    arThumbsDown,
    removePick,
    setArMode,
    setArSyncToken,
    getArSyncToken,
    syncCurationToGitHub,
    exportCuration,
    toggleFavorite,
    isFavorite,
    playFavorite,
    seekTo,
    setVolume,
    setBeatMixScale,
    getOutputRoutingState,
    restoreAudioOutputRouting,
    getPlaybackSnapshot,
    prepareTrackForTake,
    getTelemetry,
    getState,
  };
}
