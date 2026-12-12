// =============================================================================
// vocalBooth.js — Studio 05 Vocal Booth Mic Recorder & Beat-Synced Playback
// Combines YOUMix DSP sync tricks (adaptive silence trim, energy-flux onset
// detection, auto-gain staging, beat-grid phase snap, median dual-clock anchor)
// with mobile-first Web Audio recording & playback best practices.
// =============================================================================

function extractMonoData(channelDataOrBuffer, maybeSampleRate) {
  if (
    channelDataOrBuffer &&
    typeof channelDataOrBuffer.getChannelData === 'function' &&
    typeof channelDataOrBuffer.sampleRate === 'number'
  ) {
    return {
      samples: channelDataOrBuffer.getChannelData(0),
      sampleRate: channelDataOrBuffer.sampleRate,
    };
  }
  return {
    samples: channelDataOrBuffer || new Float32Array(0),
    sampleRate: Number(maybeSampleRate) || 48000,
  };
}

/**
 * YOUMix-adapted vocal PCM analyzer:
 * 1) 10ms-hop RMS envelope & adaptive 15th-percentile noise-floor estimation
 * 2) Leading/trailing silence trim with 18ms breath/plosive guard
 * 3) Energy-flux onset detection for precise opening vocal syllable timestamp
 * 4) Auto-gain staging targeting -16dB vocal RMS with -0.7dBFS peak safety cap
 * 5) Normalized 120-bar waveform array
 */
export function analyzeVocalBuffer(channelDataOrBuffer, maybeSampleRate) {
  const { samples, sampleRate } = extractMonoData(channelDataOrBuffer, maybeSampleRate);
  const totalSamples = samples.length;
  const duration = totalSamples / sampleRate;

  if (totalSamples === 0 || duration <= 0) {
    return {
      duration: 0,
      trimStartSec: 0,
      trimEndSec: 0,
      firstVocalOnsetSec: 0,
      vocalOnsets: [],
      averageRms: 0,
      peak: 0,
      noiseFloor: 0,
      autoGain: 1,
      waveform: new Array(120).fill(0),
    };
  }

  const hopSize = Math.max(1, Math.floor(sampleRate * 0.01)); // 10ms frames
  const numFrames = Math.max(1, Math.floor(totalSamples / hopSize));
  const rmsFrames = new Float32Array(numFrames);
  let globalPeak = 0;

  for (let f = 0; f < numFrames; f++) {
    const start = f * hopSize;
    const end = Math.min(totalSamples, start + hopSize);
    let sq = 0;
    for (let i = start; i < end; i++) {
      const v = samples[i];
      const av = v < 0 ? -v : v;
      if (av > globalPeak) globalPeak = av;
      sq += v * v;
    }
    rmsFrames[f] = Math.sqrt(sq / Math.max(1, end - start));
  }

  // Adaptive room/mic noise floor from 15th percentile of 10ms RMS frames
  const sortedRms = Array.from(rmsFrames).sort((a, b) => a - b);
  const p15Idx = Math.min(sortedRms.length - 1, Math.floor(sortedRms.length * 0.15));
  const noiseFloor = sortedRms[p15Idx] || 0;
  const speechThresh = Math.max(0.014, noiseFloor * 3.2);

  // Leading silence trim: require 3 consecutive 10ms frames (>=30ms) to avoid click false-positives
  let startFrame = -1;
  for (let f = 0; f <= numFrames - 3; f++) {
    if (
      rmsFrames[f] > speechThresh &&
      rmsFrames[f + 1] > speechThresh &&
      rmsFrames[f + 2] > speechThresh
    ) {
      startFrame = f;
      break;
    }
  }
  if (startFrame < 0) {
    for (let f = 0; f < numFrames; f++) {
      if (rmsFrames[f] > speechThresh) {
        startFrame = f;
        break;
      }
    }
  }
  if (startFrame < 0) startFrame = 0;

  let endFrame = numFrames - 1;
  for (let f = numFrames - 1; f >= startFrame; f--) {
    if (rmsFrames[f] > speechThresh) {
      endFrame = f;
      break;
    }
  }

  let trimStartSec = Math.max(0, startFrame * 0.01 - 0.018); // 18ms breath/plosive guard
  let trimEndSec = Math.min(duration, (endFrame + 1) * 0.01 + 0.04);
  if (trimEndSec <= trimStartSec + 0.05) {
    trimStartSec = 0;
    trimEndSec = duration;
  }

  // Energy-flux onset detection (half-wave rectified first difference of 10ms RMS)
  const onsetDiff = new Float32Array(numFrames);
  let maxDiff = 0;
  for (let f = 1; f < numFrames; f++) {
    const d = rmsFrames[f] - rmsFrames[f - 1];
    onsetDiff[f] = d > 0 ? d : 0;
    if (onsetDiff[f] > maxDiff) maxDiff = onsetDiff[f];
  }

  const vocalOnsets = [];
  if (maxDiff > 0) {
    const onsetThresh = Math.max(maxDiff * 0.2, speechThresh * 0.45);
    const minPeakGapFrames = 15; // 150ms minimum spacing between syllables
    let lastOnsetFrame = -minPeakGapFrames;

    for (let f = 1; f < numFrames - 1; f++) {
      if (
        f - lastOnsetFrame >= minPeakGapFrames &&
        onsetDiff[f] > onsetThresh &&
        onsetDiff[f] >= onsetDiff[f - 1] &&
        onsetDiff[f] >= onsetDiff[f + 1]
      ) {
        vocalOnsets.push(Number((f * 0.01).toFixed(3)));
        lastOnsetFrame = f;
      }
    }
  }

  // Find opening vocal onset inside [trimStartSec, trimStartSec + 1.0s]
  const openingWindowEnd = Math.min(duration, trimStartSec + 1.0);
  let firstVocalOnsetSec = Math.min(duration, trimStartSec + 0.018);
  let bestOpeningScore = -1;
  for (const t of vocalOnsets) {
    if (t >= Math.max(0, trimStartSec - 0.01) && t <= openingWindowEnd) {
      const f = Math.min(numFrames - 1, Math.round(t / 0.01));
      if (onsetDiff[f] > bestOpeningScore) {
        bestOpeningScore = onsetDiff[f];
        firstVocalOnsetSec = t;
      }
    }
  }
  if (bestOpeningScore < 0 && vocalOnsets.length > 0) {
    const afterTrim = vocalOnsets.find((t) => t >= trimStartSec);
    if (typeof afterTrim === 'number') {
      firstVocalOnsetSec = afterTrim;
    }
  }

  // Average RMS over active vocal region for auto-gain staging
  const activeStartF = Math.max(0, Math.floor(trimStartSec / 0.01));
  const activeEndF = Math.min(numFrames, Math.max(activeStartF + 1, Math.ceil(trimEndSec / 0.01)));
  let activeSum = 0;
  let activeCount = 0;
  for (let f = activeStartF; f < activeEndF; f++) {
    if (rmsFrames[f] > speechThresh * 0.6) {
      activeSum += rmsFrames[f];
      activeCount++;
    }
  }
  const averageRms = activeCount > 0 ? activeSum / activeCount : rmsFrames.reduce((a, b) => a + b, 0) / numFrames;

  let autoGain = averageRms > 0.004 ? 0.16 / averageRms : 1.0;
  autoGain = Math.max(0.65, Math.min(2.8, autoGain));
  if (globalPeak > 0 && globalPeak * autoGain > 0.92) {
    autoGain = Math.max(0.5, 0.92 / globalPeak);
  }

  // 120-bar normalized display waveform
  const numBars = 120;
  const barChunk = Math.max(1, Math.floor(totalSamples / numBars));
  const waveform = new Array(numBars);
  let maxBarRms = 0.0001;
  for (let b = 0; b < numBars; b++) {
    const s0 = b * barChunk;
    const s1 = b === numBars - 1 ? totalSamples : Math.min(totalSamples, s0 + barChunk);
    let sq = 0;
    for (let i = s0; i < s1; i++) {
      sq += samples[i] * samples[i];
    }
    const r = Math.sqrt(sq / Math.max(1, s1 - s0));
    waveform[b] = r;
    if (r > maxBarRms) maxBarRms = r;
  }
  for (let b = 0; b < numBars; b++) {
    waveform[b] = Math.min(1, waveform[b] / maxBarRms);
  }

  return {
    duration,
    trimStartSec,
    trimEndSec,
    firstVocalOnsetSec,
    vocalOnsets,
    averageRms,
    peak: globalPeak,
    noiseFloor,
    autoGain: Number(autoGain.toFixed(3)),
    waveform,
  };
}

/**
 * Multi-sample median beat-anchor estimator:
 * Filters seek/buffering jump outliers and takes the median of (beatTime - recElapsed)
 * to eliminate YouTube IFrame polling jitter and startup buffering lag.
 */
export function computeMedianBeatAnchor(samples) {
  if (!Array.isArray(samples) || samples.length === 0) return 0;
  const valid = [];
  for (const s of samples) {
    if (typeof s === 'number') {
      if (Number.isFinite(s)) valid.push(s);
    } else if (s && typeof s === 'object') {
      if (
        typeof s.dtBeat === 'number' &&
        typeof s.dtWall === 'number' &&
        Math.abs(s.dtBeat - s.dtWall) > 0.25
      ) {
        continue;
      }
      const val =
        typeof s.anchor === 'number'
          ? s.anchor
          : typeof s.beatTime === 'number' && typeof s.recElapsed === 'number'
          ? s.beatTime - s.recElapsed
          : NaN;
      if (Number.isFinite(val)) valid.push(val);
    }
  }
  if (valid.length === 0) return 0;
  valid.sort((a, b) => a - b);
  const mid = valid.length >> 1;
  if (valid.length % 2 === 1) return valid[mid];
  return (valid[mid - 1] + valid[mid]) * 0.5;
}

/**
 * YOUMix beat-grid phase snap for vocal openings:
 * Computes the signed nudge (seconds) required to snap the opening vocal onset
 * onto the nearest beat/half-beat grid anchor without losing natural pocket.
 */
export function computeBeatGridSnapOffset({
  beatAnchorSec = 0,
  firstVocalOnsetSec = 0,
  latencyCompSec = 0,
  bpm = 120,
  downbeatOffset = 0,
  subdivision = 0.5,
} = {}) {
  const safeBpm = Math.max(40, Math.min(240, Number(bpm) || 120));
  const beatInterval = 60 / safeBpm;
  const sub = Math.max(0.25, Math.min(2, Number(subdivision) || 0.5));
  const step = beatInterval * sub;

  const onsetBeatTime = beatAnchorSec + firstVocalOnsetSec - latencyCompSec;
  const rel = onsetBeatTime - downbeatOffset;
  const nearestTick = Math.round(rel / step) * step + downbeatOffset;
  const rawNudge = nearestTick - onsetBeatTime;
  const nudgeSec = Math.max(-0.35, Math.min(0.35, rawNudge));
  const phaseErrorBeats = (onsetBeatTime - nearestTick) / beatInterval;

  return {
    nudgeSec: Number(nudgeSec.toFixed(4)),
    phaseErrorBeats: Number(phaseErrorBeats.toFixed(4)),
    targetBeatTime: Number(Math.max(0, nearestTick).toFixed(4)),
  };
}

/**
 * Encodes trimmed mono Float32 PCM into a standard 16-bit PCM RIFF/WAVE ArrayBuffer.
 */
export function encodeAudioBufferToWav(channelDataOrBuffer, maybeSampleRate, { startSec = 0, endSec } = {}) {
  const { samples, sampleRate } = extractMonoData(channelDataOrBuffer, maybeSampleRate);
  const total = samples.length;
  const startIdx = Math.max(0, Math.min(total, Math.floor((Number(startSec) || 0) * sampleRate)));
  const endIdx =
    typeof endSec === 'number' && Number.isFinite(endSec)
      ? Math.max(startIdx, Math.min(total, Math.ceil(endSec * sampleRate)))
      : total;

  const frameCount = Math.max(0, endIdx - startIdx);
  const dataByteLen = frameCount * 2;
  const wavBuf = new ArrayBuffer(44 + dataByteLen);
  const view = new DataView(wavBuf);

  const writeStr = (offset, str) => {
    for (let i = 0; i < str.length; i++) {
      view.setUint8(offset + i, str.charCodeAt(i));
    }
  };

  writeStr(0, 'RIFF');
  view.setUint32(4, 36 + dataByteLen, true);
  writeStr(8, 'WAVE');
  writeStr(12, 'fmt ');
  view.setUint32(16, 16, true); // PCM chunk size
  view.setUint16(20, 1, true); // PCM format
  view.setUint16(22, 1, true); // Mono
  view.setUint32(24, Math.round(sampleRate), true);
  view.setUint32(28, Math.round(sampleRate) * 2, true); // ByteRate
  view.setUint16(32, 2, true); // BlockAlign
  view.setUint16(34, 16, true); // BitsPerSample
  writeStr(36, 'data');
  view.setUint32(40, dataByteLen, true);

  const fadeSamples = Math.min(Math.floor(frameCount / 2), Math.floor(sampleRate * 0.008));
  let offset = 44;
  for (let i = 0; i < frameCount; i++) {
    let s = samples[startIdx + i] || 0;
    if (fadeSamples > 0) {
      if (i < fadeSamples) s *= i / fadeSamples;
      else if (i >= frameCount - fadeSamples) s *= (frameCount - 1 - i) / fadeSamples;
    }
    const clamped = Math.max(-1, Math.min(1, s));
    view.setInt16(offset, clamped < 0 ? clamped * 0x8000 : clamped * 0x7fff, true);
    offset += 2;
  }

  return wavBuf;
}

export function resolveRestoredAudioSessionType(prevType) {
  return prevType && prevType !== 'play-and-record' ? prevType : 'playback';
}

// =============================================================================
// VOCAL BOOTH ENGINE (Capture, Count-In, Synced Playback, Vocal FX & Drift Guard)
// =============================================================================

const WORKLET_CODE = `
class VocalPcmCaptureProcessor extends AudioWorkletProcessor {
  process(inputs) {
    const input = inputs[0];
    if (input && input[0] && input[0].length > 0) {
      const copy = new Float32Array(input[0]);
      this.port.postMessage(copy, [copy.buffer]);
    }
    return true;
  }
}
registerProcessor('vocal-pcm-capture', VocalPcmCaptureProcessor);
`;

export function createVocalBooth({ musicEngine, onStateChange } = {}) {
  const isMobile =
    typeof navigator !== 'undefined' &&
    (/iPhone|iPad|iPod|Android/i.test(navigator.userAgent || '') ||
      (navigator.maxTouchPoints > 1 && typeof window !== 'undefined' && window.innerWidth < 1024));

  const state = {
    isMobile,
    isArmed: false,
    isRecording: false,
    isCountingIn: false,
    countInBeat: 0,
    countInBars: 1, // 1 = 4-beat studio count-in, 0 = instant
    startMode: 'beginning', // 'beginning' | 'punch'
    micMode: isMobile ? 'speaker' : 'headphones', // 'headphones' (Pro Raw) | 'speaker' (AEC)
    monitorEnabled: false,
    polishEnabled: true,
    vocalLevel: 0.92,
    beatLevel: 0.78,
    recordingTimeSec: 0,
    isPlayingVocal: false,
    isPlayingSolo: false,
    playingTakeId: null,
    activeTakeId: null,
    takes: [],
    error: '',
    statusNote: '',
  };

  let recAudioCtx = null;
  let mediaStream = null;
  let micSourceNode = null;
  let inputAnalyser = null;
  let monitorGainNode = null;
  let captureNode = null;
  let silentSinkNode = null;
  let workletLoaded = false;
  let workletBlobUrl = '';
  let wakeLockSentinel = null;
  let audioRouteSnapshot = null;
  let routeRestoreTimer = 0;
  let sessionTypeRestoreTimer = 0;
  let needsCtxRefreshAfterPlayback = false;
  let autoDisarmAfterTake = false;

  // Capture session buffers & dual-clock anchor tracking
  let pcmChunks = [];
  let totalCapturedSamples = 0;
  let recFirstSampleCtxTime = 0;
  let recStartWallMs = 0;
  let anchorSamples = [];
  let anchorRafId = 0;
  let lastBeatTimeObs = 0;
  let lastWallObs = 0;
  let recTimerInterval = 0;
  let countInTimerId = 0;

  // Live telemetry
  let liveInputLevel = 0;
  let livePeakClip = false;
  let clipDecayTimer = 0;
  let liveVocalPlayLevel = 0;
  const liveWaveform64 = new Float32Array(64);
  const meterFreqBuf = new Uint8Array(64);

  // Playback nodes & drift guard
  let playbackToken = 0;
  let vocalSourceNode = null;
  let vocalEntryGainNode = null;
  let playbackMasterGainNode = null;
  let playbackAnalyser = null;
  let playbackAnchorCtxTime = 0;
  let playbackStartVocalOffset = 0;
  let consoleVolumeScale = 1;
  let driftGuardTimer = 0;
  let playbackEndTimer = 0;
  let plateReverbBuffer = null;

  // ---------------------------------------------------------------------------
  // Local persistence: settings in localStorage, recordings in IndexedDB
  // (all data stays in this browser on the user's device)
  // ---------------------------------------------------------------------------
  const SETTINGS_KEY = 'studio05_booth_settings_v1';
  const DB_NAME = 'studio05_booth';
  const DB_STORE = 'takes';
  const savedTakeSigs = new Map();
  let persistenceReady = false;
  let dbPromise = null;

  function loadSettings() {
    try {
      const raw = JSON.parse(localStorage.getItem(SETTINGS_KEY) || 'null');
      if (!raw || typeof raw !== 'object') return;
      if (typeof raw.polishEnabled === 'boolean') state.polishEnabled = raw.polishEnabled;
      if (Number.isFinite(raw.vocalLevel)) state.vocalLevel = Math.max(0, Math.min(1.5, raw.vocalLevel));
      if (Number.isFinite(raw.beatLevel)) state.beatLevel = Math.max(0, Math.min(1, raw.beatLevel));
      if (raw.micMode === 'headphones' || raw.micMode === 'speaker') state.micMode = raw.micMode;
      if (typeof raw.monitorEnabled === 'boolean') state.monitorEnabled = raw.monitorEnabled;
      if (raw.countInBars === 0 || raw.countInBars === 1) state.countInBars = raw.countInBars;
      if (raw.startMode === 'beginning' || raw.startMode === 'punch') state.startMode = raw.startMode;
    } catch (_) {}
  }

  function saveSettings() {
    try {
      localStorage.setItem(
        SETTINGS_KEY,
        JSON.stringify({
          polishEnabled: state.polishEnabled,
          vocalLevel: state.vocalLevel,
          beatLevel: state.beatLevel,
          micMode: state.micMode,
          monitorEnabled: state.monitorEnabled,
          countInBars: state.countInBars,
          startMode: state.startMode,
        })
      );
    } catch (_) {}
  }

  function openDb() {
    if (dbPromise) return dbPromise;
    dbPromise = new Promise((resolve) => {
      try {
        if (typeof indexedDB === 'undefined') return resolve(null);
        const req = indexedDB.open(DB_NAME, 1);
        req.onupgradeneeded = () => req.result.createObjectStore(DB_STORE, { keyPath: 'id' });
        req.onsuccess = () => resolve(req.result);
        req.onerror = () => resolve(null);
      } catch (_) {
        resolve(null);
      }
    });
    return dbPromise;
  }

  function takeSig(t) {
    return `${t.name}|${t.userNudgeSec}|${t.snappedToBeat ? 1 : 0}|${t.preSnapNudgeSec || 0}`;
  }

  function serializeTake(t) {
    const { audioBuffer, _bufferCtx, ...rest } = t;
    return rest;
  }

  async function syncTakesToDb() {
    if (!persistenceReady) return;
    const db = await openDb();
    if (!db) return;
    const current = new Map(state.takes.map((t) => [t.id, t]));
    const ops = [];
    for (const [id, t] of current) {
      const sig = takeSig(t);
      if (savedTakeSigs.get(id) !== sig) {
        savedTakeSigs.set(id, sig);
        ops.push({ put: serializeTake(t) });
      }
    }
    for (const id of [...savedTakeSigs.keys()]) {
      if (!current.has(id)) {
        savedTakeSigs.delete(id);
        ops.push({ del: id });
      }
    }
    if (!ops.length) return;
    try {
      const tx = db.transaction(DB_STORE, 'readwrite');
      const store = tx.objectStore(DB_STORE);
      for (const op of ops) {
        if (op.put) store.put(op.put);
        else store.delete(op.del);
      }
    } catch (_) {}
  }

  async function restoreTakesFromDb() {
    const db = await openDb();
    if (db) {
      try {
        const rows = await new Promise((resolve) => {
          const req = db.transaction(DB_STORE, 'readonly').objectStore(DB_STORE).getAll();
          req.onsuccess = () => resolve(req.result || []);
          req.onerror = () => resolve([]);
        });
        const existing = new Set(state.takes.map((t) => t.id));
        const restored = rows
          .filter((r) => r && r.id && r.monoData && !existing.has(r.id))
          .map((r) => ({ ...r, audioBuffer: null, _bufferCtx: null }));
        restored.forEach((t) => savedTakeSigs.set(t.id, takeSig(t)));
        state.takes = [...state.takes, ...restored].sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0));
        if (!state.activeTakeId && state.takes.length) state.activeTakeId = state.takes[0].id;
      } catch (_) {}
    }
    persistenceReady = true;
    syncTakesToDb();
    emitChange();
  }

  function emitChange() {
    if (typeof onStateChange === 'function') {
      onStateChange(getState());
    }
    saveSettings();
    syncTakesToDb();
  }

  function setMobileAudioSession(mode) {
    try {
      if (typeof navigator !== 'undefined' && navigator.audioSession) {
        navigator.audioSession.type = mode;
      }
    } catch (_) {}
  }

  function closeCaptureAudioContext() {
    const prev = recAudioCtx;
    recAudioCtx = null;
    workletLoaded = false;
    plateReverbBuffer = null;
    if (workletBlobUrl) {
      try { URL.revokeObjectURL(workletBlobUrl); } catch (_) {}
      workletBlobUrl = '';
    }
    if (prev && typeof prev.close === 'function') {
      return prev.close().catch(() => {});
    }
    return Promise.resolve();
  }

  function restorePreviousAudioOutputRouting({ closeCaptureCtx = true, updateNote = false } = {}) {
    clearTimeout(routeRestoreTimer);
    clearTimeout(sessionTypeRestoreTimer);
    const saved = audioRouteSnapshot;
    audioRouteSnapshot = null;

    const finalize = () => {
      // Force iOS AVAudioSession back to playback (switches Bluetooth HFP -> A2DP stereo),
      // then return to 'auto' if that was the prior session type.
      setMobileAudioSession('playback');
      if (saved && saved.audioSessionType !== null) {
        const targetType = resolveRestoredAudioSessionType(saved.audioSessionType);
        if (targetType !== 'playback') {
          sessionTypeRestoreTimer = setTimeout(() => {
            if (!state.isArmed && !state.isRecording) {
              setMobileAudioSession(targetType);
            }
          }, 80);
        }
      }

      const routeOpts = {
        preferredSinkId: saved ? saved.sinkId : undefined,
        resumeIfInterrupted: Boolean(saved && saved.wasMusicPlaying),
      };
      musicEngine?.restoreAudioOutputRouting?.(routeOpts);

      // Delayed second pass handles async OS Bluetooth HFP -> A2DP profile switch (200-450ms)
      routeRestoreTimer = setTimeout(() => {
        if (!state.isArmed && !state.isRecording) {
          musicEngine?.restoreAudioOutputRouting?.(routeOpts);
        }
      }, 350);

      if (updateNote) {
        state.statusNote = 'Mic off · Audio routing restored';
        emitChange();
      }
    };

    if (closeCaptureCtx && !state.isPlayingVocal && recAudioCtx) {
      closeCaptureAudioContext().finally(finalize);
    } else {
      if (closeCaptureCtx && state.isPlayingVocal) {
        needsCtxRefreshAfterPlayback = true;
      }
      finalize();
    }
  }

  /**
   * Synchronous AudioContext creation/resume inside user gesture BEFORE awaiting mic permissions.
   * Never forces sampleRate so hardware Bluetooth/iOS native sample rates always succeed.
   */
  function ensureRecAudioContext() {
    if (!recAudioCtx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) {
        throw new Error('Web Audio API is not supported in this browser.');
      }
      recAudioCtx = new AudioCtx({ latencyHint: 'interactive' });
      recAudioCtx.addEventListener('statechange', () => {
        if (recAudioCtx && recAudioCtx.state === 'interrupted') {
          recAudioCtx.resume().catch(() => {});
        }
      });
    }
    if (recAudioCtx.state === 'suspended' || recAudioCtx.state === 'interrupted') {
      recAudioCtx.resume().catch(() => {});
    }
    return recAudioCtx;
  }

  async function requestWakeLock() {
    try {
      if (navigator.wakeLock && typeof navigator.wakeLock.request === 'function') {
        wakeLockSentinel = await navigator.wakeLock.request('screen');
      }
    } catch (_) {}
  }

  function releaseWakeLock() {
    try {
      if (wakeLockSentinel) {
        wakeLockSentinel.release().catch(() => {});
        wakeLockSentinel = null;
      }
    } catch (_) {}
  }

  function buildMicConstraints(mode) {
    if (mode === 'headphones') {
      return {
        audio: {
          channelCount: 1,
          echoCancellation: false,
          noiseSuppression: false,
          autoGainControl: false,
        },
      };
    }
    return {
      audio: {
        channelCount: 1,
        echoCancellation: true,
        noiseSuppression: true,
        autoGainControl: false,
      },
    };
  }

  function pushLiveWaveformChunk(chunk) {
    if (!chunk || chunk.length === 0) return;
    let sq = 0;
    let peak = 0;
    const step = Math.max(1, Math.floor(chunk.length / 64));
    for (let i = 0; i < chunk.length; i++) {
      const v = chunk[i];
      const av = v < 0 ? -v : v;
      if (av > peak) peak = av;
      sq += v * v;
    }
    const rms = Math.sqrt(sq / chunk.length);
    liveInputLevel = Math.min(1, rms * 3.8);
    if (peak >= 0.98) {
      livePeakClip = true;
      clearTimeout(clipDecayTimer);
      clipDecayTimer = setTimeout(() => {
        livePeakClip = false;
      }, 1100);
    }
    for (let w = 0; w < 64; w++) {
      const idx = Math.min(chunk.length - 1, w * step);
      liveWaveform64[w] = chunk[idx];
    }
  }

  function handleIncomingPcmChunk(chunk) {
    if (!state.isRecording) return;
    if (recFirstSampleCtxTime === 0 && recAudioCtx) {
      const chunkDur = chunk.length / recAudioCtx.sampleRate;
      recFirstSampleCtxTime = Math.max(0, recAudioCtx.currentTime - chunkDur);
    }
    pcmChunks.push(chunk);
    totalCapturedSamples += chunk.length;
    pushLiveWaveformChunk(chunk);
  }

  async function setupCaptureGraph(ctx, stream) {
    // Tear down any previous capture nodes
    if (captureNode) {
      try { captureNode.disconnect(); } catch (_) {}
      if (captureNode.port) captureNode.port.onmessage = null;
      captureNode.onaudioprocess = null;
      captureNode = null;
    }
    if (micSourceNode) {
      try { micSourceNode.disconnect(); } catch (_) {}
    }
    if (monitorGainNode) {
      try { monitorGainNode.disconnect(); } catch (_) {}
    }
    if (silentSinkNode) {
      try { silentSinkNode.disconnect(); } catch (_) {}
    }

    micSourceNode = ctx.createMediaStreamSource(stream);
    inputAnalyser = ctx.createAnalyser();
    inputAnalyser.fftSize = 128;
    inputAnalyser.smoothingTimeConstant = 0.72;
    micSourceNode.connect(inputAnalyser);

    monitorGainNode = ctx.createGain();
    monitorGainNode.gain.value = state.monitorEnabled ? 0.65 : 0;
    micSourceNode.connect(monitorGainNode);
    monitorGainNode.connect(ctx.destination);

    silentSinkNode = ctx.createGain();
    silentSinkNode.gain.value = 0;
    silentSinkNode.connect(ctx.destination);

    // Primary: zero-codec-delay AudioWorklet PCM capture
    if (ctx.audioWorklet && typeof AudioWorkletNode === 'function') {
      try {
        if (!workletLoaded) {
          workletBlobUrl = URL.createObjectURL(new Blob([WORKLET_CODE], { type: 'application/javascript' }));
          await ctx.audioWorklet.addModule(workletBlobUrl);
          workletLoaded = true;
        }
        const workletNode = new AudioWorkletNode(ctx, 'vocal-pcm-capture', {
          numberOfInputs: 1,
          numberOfOutputs: 1,
          channelCount: 1,
        });
        workletNode.port.onmessage = (e) => {
          if (e.data instanceof Float32Array) {
            handleIncomingPcmChunk(e.data);
          }
        };
        micSourceNode.connect(workletNode);
        workletNode.connect(silentSinkNode);
        captureNode = workletNode;
        return;
      } catch (err) {
        console.warn('[vocalBooth] AudioWorklet unavailable, falling back to ScriptProcessor:', err);
      }
    }

    // Fallback: ScriptProcessorNode for older Safari / restricted contexts
    const proc = ctx.createScriptProcessor(2048, 1, 1);
    proc.onaudioprocess = (ev) => {
      const inBuf = ev.inputBuffer.getChannelData(0);
      if (state.isRecording) {
        handleIncomingPcmChunk(new Float32Array(inBuf));
      } else {
        pushLiveWaveformChunk(inBuf);
      }
    };
    micSourceNode.connect(proc);
    proc.connect(silentSinkNode);
    captureNode = proc;
  }

  function capturePreArmRoutingSnapshot() {
    if (audioRouteSnapshot) return;
    const engineRoute = musicEngine?.getOutputRoutingState?.() || null;
    const snapNow = musicEngine?.getPlaybackSnapshot?.() || null;
    audioRouteSnapshot = {
      audioSessionType:
        typeof navigator !== 'undefined' && navigator.audioSession
          ? navigator.audioSession.type || 'auto'
          : null,
      sinkId: engineRoute?.sinkId ?? '',
      wasMusicPlaying: Boolean(engineRoute?.isPlaying || snapNow?.isPlaying),
    };
  }

  async function armMic() {
    state.error = '';
    clearTimeout(routeRestoreTimer);
    clearTimeout(sessionTypeRestoreTimer);
    capturePreArmRoutingSnapshot();

    const ctx = ensureRecAudioContext();
    setMobileAudioSession('play-and-record');

    if (typeof window !== 'undefined' && !window.isSecureContext && location.hostname !== 'localhost' && location.hostname !== '127.0.0.1') {
      state.error = 'Microphone requires HTTPS (or localhost) on mobile & desktop browsers.';
      restorePreviousAudioOutputRouting({ closeCaptureCtx: !state.isPlayingVocal });
      emitChange();
      return false;
    }

    if (!navigator.mediaDevices || typeof navigator.mediaDevices.getUserMedia !== 'function') {
      state.error = 'Microphone capture is not supported in this browser.';
      restorePreviousAudioOutputRouting({ closeCaptureCtx: !state.isPlayingVocal });
      emitChange();
      return false;
    }

    try {
      // Stop existing tracks before re-acquiring with new constraints
      if (mediaStream) {
        [...mediaStream.getTracks()].forEach((t) => {
          t.enabled = false;
          t.stop();
          try { mediaStream.removeTrack(t); } catch (_) {}
        });
        mediaStream = null;
      }

      let stream;
      try {
        stream = await navigator.mediaDevices.getUserMedia(buildMicConstraints(state.micMode));
      } catch (err) {
        if (err && (err.name === 'OverconstrainedError' || err.name === 'TypeError')) {
          stream = await navigator.mediaDevices.getUserMedia({ audio: true });
        } else {
          throw err;
        }
      }

      mediaStream = stream;
      await setupCaptureGraph(ctx, stream);
      if (ctx.state === 'suspended' || ctx.state === 'interrupted') {
        await ctx.resume();
      }

      state.isArmed = true;
      state.statusNote =
        state.micMode === 'headphones'
          ? 'Mic ready (Headphones · Best)'
          : 'Mic ready (Phone Speakers · AEC)';
      emitChange();
      return true;
    } catch (err) {
      state.isArmed = false;
      restorePreviousAudioOutputRouting({ closeCaptureCtx: !state.isPlayingVocal });
      if (err && (err.name === 'NotAllowedError' || err.name === 'PermissionDeniedError')) {
        state.error = 'Microphone permission denied. Allow mic access in browser settings.';
      } else if (err && (err.name === 'NotFoundError' || err.name === 'DevicesNotFoundError')) {
        state.error = 'No microphone detected on this device.';
      } else {
        state.error = err?.message || 'Could not access microphone.';
      }
      emitChange();
      return false;
    }
  }

  function disarmMic({ preserveStatusNote = false } = {}) {
    if (state.isRecording) {
      stopRecording();
    }
    if (state.isCountingIn) {
      cancelCountIn();
    }
    if (captureNode) {
      try { captureNode.disconnect(); } catch (_) {}
      if (captureNode.port) captureNode.port.onmessage = null;
      captureNode.onaudioprocess = null;
      captureNode = null;
    }
    if (micSourceNode) {
      try { micSourceNode.disconnect(); } catch (_) {}
      micSourceNode = null;
    }
    if (monitorGainNode) {
      try { monitorGainNode.disconnect(); } catch (_) {}
      monitorGainNode = null;
    }
    if (silentSinkNode) {
      try { silentSinkNode.disconnect(); } catch (_) {}
      silentSinkNode = null;
    }
    inputAnalyser = null;
    if (mediaStream) {
      [...mediaStream.getTracks()].forEach((t) => {
        t.enabled = false;
        t.stop();
        try { mediaStream.removeTrack(t); } catch (_) {}
      });
      mediaStream = null;
    }
    releaseWakeLock();
    liveInputLevel = 0;
    livePeakClip = false;
    state.isArmed = false;
    autoDisarmAfterTake = false;
    if (!preserveStatusNote) {
      state.statusNote = '';
    }
    restorePreviousAudioOutputRouting({
      closeCaptureCtx: true,
      updateNote: !preserveStatusNote,
    });
    emitChange();
  }

  function scheduleCountInClick(ctx, time, accent) {
    try {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(accent ? 1320 : 880, time);
      osc.frequency.exponentialRampToValueAtTime(accent ? 660 : 440, time + 0.045);
      g.gain.setValueAtTime(0.001, time);
      g.gain.linearRampToValueAtTime(accent ? 0.34 : 0.22, time + 0.003);
      g.gain.exponentialRampToValueAtTime(0.001, time + 0.065);
      osc.connect(g);
      g.connect(ctx.destination);
      osc.start(time);
      osc.stop(time + 0.075);
    } catch (_) {}
  }

  function cancelCountIn() {
    clearTimeout(countInTimerId);
    countInTimerId = 0;
    state.isCountingIn = false;
    state.countInBeat = 0;
    emitChange();
  }

  function getEstimatedHwLatencySec(ctx) {
    const reported = (ctx?.baseLatency || 0) + (ctx?.outputLatency || 0);
    if (reported >= 0.015 && reported <= 0.4) {
      return Number(reported.toFixed(4));
    }
    // Calibrated baseline when iOS/Android returns 0 for outputLatency
    return isMobile ? 0.085 : 0.038;
  }

  function beginAnchorSampling(linkedMeta) {
    anchorSamples = [];
    lastBeatTimeObs = 0;
    lastWallObs = 0;
    cancelAnimationFrame(anchorRafId);

    if (!linkedMeta || linkedMeta.source === 'none') return;

    const samplingDeadline = performance.now() + 2500;
    const pollAnchor = () => {
      if (!state.isRecording || performance.now() > samplingDeadline || anchorSamples.length >= 42) {
        return;
      }
      const snap = musicEngine?.getPlaybackSnapshot?.();
      if (snap && snap.trackId === linkedMeta.trackId && snap.isAdvancing && recAudioCtx) {
        const elapsed =
          recFirstSampleCtxTime > 0
            ? Math.max(0, recAudioCtx.currentTime - recFirstSampleCtxTime)
            : Math.max(0, (performance.now() - recStartWallMs) * 0.001);
        const nowWall = performance.now() * 0.001;
        const beatT = snap.currentTime;
        if (lastWallObs > 0) {
          const dtWall = nowWall - lastWallObs;
          const dtBeat = beatT - lastBeatTimeObs;
          if (dtBeat > 0.004 && Math.abs(dtBeat - dtWall) <= 0.25) {
            anchorSamples.push({
              anchor: beatT - elapsed,
              dtBeat,
              dtWall,
            });
          }
        }
        lastBeatTimeObs = beatT;
        lastWallObs = nowWall;
      }
      anchorRafId = requestAnimationFrame(pollAnchor);
    };
    anchorRafId = requestAnimationFrame(pollAnchor);
  }

  async function startRecording() {
    if (state.isRecording || state.isCountingIn) return false;
    state.error = '';
    clearTimeout(routeRestoreTimer);
    clearTimeout(sessionTypeRestoreTimer);
    capturePreArmRoutingSnapshot();

    // Synchronously unlock AudioContext inside user tap before any awaits
    const ctx = ensureRecAudioContext();
    setMobileAudioSession('play-and-record');
    stopPlayback({ restoreBeatScale: true });

    const needsAutoArm =
      !state.isArmed || !mediaStream || mediaStream.getAudioTracks().every((t) => t.readyState !== 'live');
    if (needsAutoArm) {
      if (!state.isArmed) {
        autoDisarmAfterTake = true;
      }
      const ok = await armMic();
      if (!ok) {
        autoDisarmAfterTake = false;
        return false;
      }
    }

    const snap = musicEngine?.getPlaybackSnapshot?.();
    const hasLinkedTrack = Boolean(snap && snap.trackId);
    const linkedMeta = hasLinkedTrack
      ? {
          source: snap.source,
          trackId: snap.trackId,
          title: snap.title,
          artist: snap.artist,
          bpm: snap.bpm,
          downbeatOffset: snap.downbeatOffset || 0,
          duration: snap.duration || 180,
          genre: snap.genre,
        }
      : {
          source: 'none',
          trackId: '',
          title: 'Acapella Booth Take',
          artist: 'Voice Only',
          bpm: snap?.bpm || 120,
          downbeatOffset: 0,
          duration: 0,
          genre: 'acapella',
        };

    // Pre-cue beat at 0 during count-in so YouTube buffers BEFORE bar 1
    if (hasLinkedTrack && state.startMode === 'beginning') {
      musicEngine.prepareTrackForTake(linkedMeta, { startSec: 0, autoplay: false });
    }

    const runActualCapture = () => {
      pcmChunks = [];
      totalCapturedSamples = 0;
      recFirstSampleCtxTime = 0;
      recStartWallMs = performance.now();
      state.recordingTimeSec = 0;
      state.isCountingIn = false;
      state.countInBeat = 0;
      state.isRecording = true;
      state.statusNote = hasLinkedTrack ? `Recording over ${linkedMeta.title}` : 'Recording vocal take';

      requestWakeLock();

      if (hasLinkedTrack) {
        if (state.startMode === 'beginning') {
          musicEngine.prepareTrackForTake(linkedMeta, { startSec: 0, autoplay: true });
        } else if (!snap.isPlaying) {
          musicEngine.togglePlay();
        }
      }

      beginAnchorSampling(linkedMeta);

      clearInterval(recTimerInterval);
      recTimerInterval = setInterval(() => {
        if (!state.isRecording) return;
        state.recordingTimeSec = (performance.now() - recStartWallMs) * 0.001;
        emitChange();
      }, 100);

      // Save pending meta on state closure for stopRecording()
      pendingRecordMeta = linkedMeta;
      emitChange();
    };

    if (state.countInBars > 0) {
      const bpm = Math.max(60, Math.min(180, linkedMeta.bpm || 120));
      const beatSec = 60 / bpm;
      const startCtx = ctx.currentTime + 0.06;
      for (let b = 0; b < 4; b++) {
        scheduleCountInClick(ctx, startCtx + b * beatSec, b === 0);
      }

      state.isCountingIn = true;
      state.countInBeat = 1;
      state.statusNote = `Count-In (1 of 4 · ${Math.round(bpm)} BPM)`;
      emitChange();

      const beatMs = beatSec * 1000;
      let step = 1;
      const tickCountIn = () => {
        if (!state.isCountingIn) return;
        step++;
        if (step <= 4) {
          state.countInBeat = step;
          state.statusNote = `Count-In (${step} of 4 · ${Math.round(bpm)} BPM)`;
          emitChange();
          countInTimerId = setTimeout(tickCountIn, beatMs);
        } else {
          runActualCapture();
        }
      };
      countInTimerId = setTimeout(tickCountIn, beatMs);
      return true;
    }

    runActualCapture();
    return true;
  }

  let pendingRecordMeta = null;

  function stopRecording() {
    if (state.isCountingIn) {
      const shouldAutoDisarm = autoDisarmAfterTake;
      cancelCountIn();
      if (shouldAutoDisarm) {
        disarmMic();
      }
      return null;
    }
    if (!state.isRecording) return null;

    state.isRecording = false;
    clearInterval(recTimerInterval);
    cancelAnimationFrame(anchorRafId);
    releaseWakeLock();

    // Pause beat automatically so user can review/listen right away
    const snapNow = musicEngine?.getPlaybackSnapshot?.();
    if (snapNow && snapNow.isPlaying) {
      musicEngine.togglePlay();
      if (audioRouteSnapshot) {
        audioRouteSnapshot.wasMusicPlaying = false;
      }
    }

    const ctx = recAudioCtx;
    const sampleRate = ctx?.sampleRate || 48000;
    const meta = pendingRecordMeta || {
      source: 'none',
      trackId: '',
      title: 'Acapella Booth Take',
      artist: 'Voice Only',
      bpm: 120,
      downbeatOffset: 0,
      duration: 0,
    };
    pendingRecordMeta = null;

    if (totalCapturedSamples <= Math.floor(sampleRate * 0.15)) {
      const shouldAutoDisarm = autoDisarmAfterTake;
      state.error = 'Recording was too short. Hold Record for at least 1 second.';
      state.recordingTimeSec = 0;
      pcmChunks = [];
      totalCapturedSamples = 0;
      if (shouldAutoDisarm) {
        disarmMic({ preserveStatusNote: true });
      }
      emitChange();
      return null;
    }

    // Concatenate dry mono PCM into AudioBuffer
    const mono = new Float32Array(totalCapturedSamples);
    let offset = 0;
    for (const chunk of pcmChunks) {
      mono.set(chunk, offset);
      offset += chunk.length;
    }
    pcmChunks = [];
    totalCapturedSamples = 0;

    const audioBuffer = ctx.createBuffer(1, mono.length, sampleRate);
    audioBuffer.copyToChannel(mono, 0);

    const analysis = analyzeVocalBuffer(mono, sampleRate);
    const beatAnchorSec =
      meta.source !== 'none'
        ? anchorSamples.length > 0
          ? computeMedianBeatAnchor(anchorSamples)
          : state.startMode === 'beginning'
          ? 0
          : snapNow?.currentTime || 0
        : 0;

    const latencyCompSec = meta.source !== 'none' ? getEstimatedHwLatencySec(ctx) : 0;

    const takeIndex = state.takes.length + 1;
    const take = {
      id: `take_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      name: `Take ${takeIndex} · ${meta.source === 'none' ? 'Acapella' : meta.title.slice(0, 22)}`,
      createdAt: Date.now(),
      duration: analysis.duration,
      sampleRate,
      audioBuffer,
      _bufferCtx: ctx,
      monoData: mono,
      trimStartSec: analysis.trimStartSec,
      trimEndSec: analysis.trimEndSec,
      firstVocalOnsetSec: analysis.firstVocalOnsetSec,
      autoGain: analysis.autoGain,
      waveform: analysis.waveform,
      trackMeta: meta,
      beatAnchorSec,
      latencyCompSec,
      userNudgeSec: 0,
      snappedToBeat: false,
      preSnapNudgeSec: 0,
    };

    state.takes = [take, ...state.takes];
    state.activeTakeId = take.id;
    state.recordingTimeSec = 0;
    state.statusNote = `Saved ${take.name} (${take.duration.toFixed(1)}s)`;

    if (autoDisarmAfterTake) {
      disarmMic({ preserveStatusNote: true });
    } else {
      setMobileAudioSession('playback');
      emitChange();
    }
    return take;
  }

  function getPlateReverbBuffer(ctx) {
    if (plateReverbBuffer && plateReverbBuffer.sampleRate === ctx.sampleRate) {
      return plateReverbBuffer;
    }
    const len = Math.floor(ctx.sampleRate * 0.55);
    const ir = ctx.createBuffer(2, len, ctx.sampleRate);
    for (let ch = 0; ch < 2; ch++) {
      const data = ir.getChannelData(ch);
      for (let i = 0; i < len; i++) {
        const decay = Math.exp((-i / ctx.sampleRate) * 7.2);
        data[i] = (Math.random() * 2 - 1) * decay * 0.5;
      }
    }
    plateReverbBuffer = ir;
    return ir;
  }

  function buildVocalChain(ctx, autoGainValue) {
    const entryGain = ctx.createGain();
    entryGain.gain.value = 1;

    const autoStageGain = ctx.createGain();
    autoStageGain.gain.value = autoGainValue || 1;
    entryGain.connect(autoStageGain);

    const outMasterGain = ctx.createGain();
    outMasterGain.gain.value = state.vocalLevel * consoleVolumeScale;
    playbackMasterGainNode = outMasterGain;

    const analyser = ctx.createAnalyser();
    analyser.fftSize = 128;
    analyser.smoothingTimeConstant = 0.72;
    outMasterGain.connect(analyser);
    analyser.connect(ctx.destination);

    if (!state.polishEnabled) {
      autoStageGain.connect(outMasterGain);
      return { entryGain, analyser };
    }

    // Studio Vocal Chain: 85Hz HPF -> 280Hz mud dip -> 4.8kHz air -> Comp -> Subtle Plate -> Limiter
    const hpf = ctx.createBiquadFilter();
    hpf.type = 'highpass';
    hpf.frequency.value = 85;
    hpf.Q.value = 0.707;

    const mudCut = ctx.createBiquadFilter();
    mudCut.type = 'peaking';
    mudCut.frequency.value = 280;
    mudCut.Q.value = 1.2;
    mudCut.gain.value = -2.5;

    const airShelf = ctx.createBiquadFilter();
    airShelf.type = 'highshelf';
    airShelf.frequency.value = 4800;
    airShelf.gain.value = 3.0;

    const comp = ctx.createDynamicsCompressor();
    comp.threshold.value = -20;
    comp.knee.value = 12;
    comp.ratio.value = 3.5;
    comp.attack.value = 0.008;
    comp.release.value = 0.16;

    const limiter = ctx.createDynamicsCompressor();
    limiter.threshold.value = -1.5;
    limiter.knee.value = 0;
    limiter.ratio.value = 20;
    limiter.attack.value = 0.002;
    limiter.release.value = 0.05;

    autoStageGain.connect(hpf);
    hpf.connect(mudCut);
    mudCut.connect(airShelf);
    airShelf.connect(comp);
    comp.connect(limiter);

    // Parallel warm studio plate reverb send (12% wet)
    const conv = ctx.createConvolver();
    conv.buffer = getPlateReverbBuffer(ctx);
    const revDamp = ctx.createBiquadFilter();
    revDamp.type = 'lowpass';
    revDamp.frequency.value = 4500;
    const revWet = ctx.createGain();
    revWet.gain.value = 0.12;
    comp.connect(conv);
    conv.connect(revDamp);
    revDamp.connect(revWet);
    revWet.connect(limiter);

    limiter.connect(outMasterGain);
    return { entryGain, analyser };
  }

  function clearPlaybackNodes() {
    clearInterval(driftGuardTimer);
    driftGuardTimer = 0;
    clearTimeout(playbackEndTimer);
    playbackEndTimer = 0;
    if (vocalSourceNode) {
      vocalSourceNode.onended = null;
      try { vocalSourceNode.stop(); } catch (_) {}
      try { vocalSourceNode.disconnect(); } catch (_) {}
      vocalSourceNode = null;
    }
    if (vocalEntryGainNode) {
      try { vocalEntryGainNode.disconnect(); } catch (_) {}
      vocalEntryGainNode = null;
    }
    if (playbackMasterGainNode) {
      try { playbackMasterGainNode.disconnect(); } catch (_) {}
      playbackMasterGainNode = null;
    }
    playbackAnalyser = null;
    liveVocalPlayLevel = 0;
  }

  function stopPlayback({ restoreBeatScale = true, pauseBeat = restoreBeatScale, keepContext = false } = {}) {
    playbackToken++;
    clearPlaybackNodes();
    if (restoreBeatScale) {
      musicEngine?.setBeatMixScale?.(1);
    }
    if (pauseBeat && state.isPlayingVocal && !state.isPlayingSolo) {
      const snap = musicEngine?.getPlaybackSnapshot?.();
      if (snap && snap.isPlaying) {
        musicEngine.togglePlay();
      }
    }
    state.isPlayingVocal = false;
    state.isPlayingSolo = false;
    state.playingTakeId = null;
    if (!keepContext && needsCtxRefreshAfterPlayback && !state.isArmed && !state.isRecording) {
      needsCtxRefreshAfterPlayback = false;
      closeCaptureAudioContext();
    }
    emitChange();
  }

  function launchVocalSource(take, ctx, delaySec, offsetSec, token) {
    if (token !== playbackToken) return;
    clearPlaybackNodes();

    if (!take.audioBuffer || take._bufferCtx !== ctx) {
      const rebuilt = ctx.createBuffer(1, take.monoData.length, take.sampleRate);
      rebuilt.copyToChannel(take.monoData, 0);
      take.audioBuffer = rebuilt;
      take._bufferCtx = ctx;
    }

    const safeOffset = Math.max(0, Math.min(take.duration - 0.02, offsetSec));
    const safeDelay = Math.max(0, delaySec);

    const { entryGain, analyser } = buildVocalChain(ctx, take.autoGain);
    const src = ctx.createBufferSource();
    src.buffer = take.audioBuffer;
    src.connect(entryGain);

    const startAt = ctx.currentTime + safeDelay;
    entryGain.gain.setValueAtTime(0.0001, startAt);
    entryGain.gain.linearRampToValueAtTime(1.0, startAt + 0.012);

    vocalSourceNode = src;
    vocalEntryGainNode = entryGain;
    playbackAnalyser = analyser;
    playbackAnchorCtxTime = startAt;
    playbackStartVocalOffset = safeOffset;

    src.onended = () => {
      if (token !== playbackToken) return;
      stopPlayback({ restoreBeatScale: true });
    };

    src.start(startAt, safeOffset);
  }

  function playTake(takeId, { solo = false } = {}) {
    const id = takeId || state.activeTakeId;
    const take = state.takes.find((t) => t.id === id);
    if (!take) return false;

    if (state.isRecording) stopRecording();

    const ctx = ensureRecAudioContext();
    setMobileAudioSession('playback');
    stopPlayback({ restoreBeatScale: false, keepContext: true });

    const token = ++playbackToken;
    state.activeTakeId = take.id;
    state.playingTakeId = take.id;
    state.isPlayingVocal = true;

    const effectiveSolo = solo || take.trackMeta.source === 'none';
    state.isPlayingSolo = effectiveSolo;
    state.error = '';

    if (effectiveSolo) {
      musicEngine?.setBeatMixScale?.(1);
      const startOff = take.trimStartSec;
      launchVocalSource(take, ctx, 0.02, startOff, token);
      state.statusNote = `Playing solo: ${take.name}`;
      emitChange();
      return true;
    }

    // Synced playback with original beat!
    const effectiveAnchor = take.beatAnchorSec - take.latencyCompSec + take.userNudgeSec;
    const launchBeatTime = Math.max(0, effectiveAnchor + Math.max(0, take.trimStartSec - 0.25));

    musicEngine?.setBeatMixScale?.(state.beatLevel);
    musicEngine?.prepareTrackForTake?.(take.trackMeta, { startSec: launchBeatTime, autoplay: true });
    state.statusNote = `Syncing playback with ${take.trackMeta.title}...`;
    emitChange();

    const waitDeadline = performance.now() + 4500;
    const baselineSnapTime = musicEngine?.getPlaybackSnapshot?.()?.currentTime || 0;

    const waitForBeatAdvance = () => {
      if (token !== playbackToken) return;
      const snap = musicEngine?.getPlaybackSnapshot?.();
      const beatReady =
        snap &&
        snap.trackId === take.trackMeta.trackId &&
        snap.isAdvancing &&
        (snap.currentTime >= Math.max(0, launchBeatTime - 0.15) ||
          Math.abs(snap.currentTime - baselineSnapTime) > 0.015 ||
          performance.now() > waitDeadline - 1200);

      if (beatReady || performance.now() > waitDeadline) {
        const beatTimeNow = snap ? snap.currentTime : launchBeatTime;
        const currentEffAnchor = take.beatAnchorSec - take.latencyCompSec + take.userNudgeSec;
        const desiredVocalOffset = beatTimeNow - currentEffAnchor;
        const gateStart = take.trimStartSec;

        if (desiredVocalOffset >= take.duration - 0.05) {
          stopPlayback({ restoreBeatScale: true });
          return;
        }

        if (desiredVocalOffset >= gateStart) {
          launchVocalSource(take, ctx, 0.015, desiredVocalOffset, token);
        } else {
          launchVocalSource(take, ctx, gateStart - desiredVocalOffset, gateStart, token);
        }

        state.statusNote = `Playing synced: ${take.name}`;
        emitChange();

        // Live 250ms drift guard: keeps vocal locked even if YouTube pauses/buffers mid-take
        driftGuardTimer = setInterval(() => {
          if (token !== playbackToken || !vocalSourceNode) return;
          const liveSnap = musicEngine?.getPlaybackSnapshot?.();
          if (!liveSnap || !liveSnap.isAdvancing) return;

          const latestTake = state.takes.find((t) => t.id === take.id);
          if (!latestTake) return;
          const effA = latestTake.beatAnchorSec - latestTake.latencyCompSec + latestTake.userNudgeSec;
          const expectedVocalPos = liveSnap.currentTime - effA;
          const elapsedSinceStart = ctx.currentTime - playbackAnchorCtxTime;
          if (elapsedSinceStart < 0.2) return;

          const actualVocalPos = playbackStartVocalOffset + elapsedSinceStart;
          if (Math.abs(expectedVocalPos - actualVocalPos) > 0.12 && expectedVocalPos < latestTake.duration - 0.1) {
            if (expectedVocalPos >= latestTake.trimStartSec) {
              launchVocalSource(latestTake, ctx, 0.01, expectedVocalPos, token);
            } else {
              launchVocalSource(latestTake, ctx, latestTake.trimStartSec - expectedVocalPos, latestTake.trimStartSec, token);
            }
          }
        }, 250);
        return;
      }

      requestAnimationFrame(waitForBeatAdvance);
    };

    requestAnimationFrame(waitForBeatAdvance);
    return true;
  }

  function setActiveTake(takeId) {
    if (state.takes.some((t) => t.id === takeId)) {
      state.activeTakeId = takeId;
      emitChange();
    }
  }

  function setTakeNudge(takeId, nudgeSec) {
    const id = takeId || state.activeTakeId;
    const take = state.takes.find((t) => t.id === id);
    if (!take) return;
    const clamped = Math.max(-0.35, Math.min(0.35, Number(nudgeSec) || 0));
    take.userNudgeSec = Number(clamped.toFixed(4));
    take.snappedToBeat = false;
    emitChange();

    // Hot-resync immediately if currently playing this take with beat
    if (state.isPlayingVocal && !state.isPlayingSolo && state.playingTakeId === take.id && recAudioCtx) {
      const snap = musicEngine?.getPlaybackSnapshot?.();
      if (snap && snap.isAdvancing) {
        const effA = take.beatAnchorSec - take.latencyCompSec + take.userNudgeSec;
        const targetOffset = snap.currentTime - effA;
        if (targetOffset >= take.trimStartSec && targetOffset < take.duration - 0.05) {
          launchVocalSource(take, recAudioCtx, 0.01, targetOffset, playbackToken);
        }
      }
    }
  }

  function nudgeTakeMs(takeId, deltaMs) {
    const id = takeId || state.activeTakeId;
    const take = state.takes.find((t) => t.id === id);
    if (!take) return;
    setTakeNudge(id, take.userNudgeSec + deltaMs / 1000);
  }

  function toggleSnapToBeat(takeId) {
    const id = takeId || state.activeTakeId;
    const take = state.takes.find((t) => t.id === id);
    if (!take || take.trackMeta.source === 'none') return;

    if (take.snappedToBeat) {
      take.userNudgeSec = take.preSnapNudgeSec || 0;
      take.snappedToBeat = false;
      state.statusNote = 'Reverted Beat-Grid Snap';
    } else {
      take.preSnapNudgeSec = take.userNudgeSec;
      const res = computeBeatGridSnapOffset({
        beatAnchorSec: take.beatAnchorSec,
        firstVocalOnsetSec: take.firstVocalOnsetSec,
        latencyCompSec: take.latencyCompSec,
        bpm: take.trackMeta.bpm || 120,
        downbeatOffset: take.trackMeta.downbeatOffset || 0,
        subdivision: 0.5,
      });
      take.userNudgeSec = res.nudgeSec;
      take.snappedToBeat = true;
      state.statusNote = `Snapped opening onset (${res.nudgeSec >= 0 ? '+' : ''}${Math.round(res.nudgeSec * 1000)}ms)`;
    }
    emitChange();

    if (state.isPlayingVocal && !state.isPlayingSolo && state.playingTakeId === take.id && recAudioCtx) {
      const snap = musicEngine?.getPlaybackSnapshot?.();
      if (snap && snap.isAdvancing) {
        const effA = take.beatAnchorSec - take.latencyCompSec + take.userNudgeSec;
        const targetOffset = snap.currentTime - effA;
        if (targetOffset >= take.trimStartSec && targetOffset < take.duration - 0.05) {
          launchVocalSource(take, recAudioCtx, 0.01, targetOffset, playbackToken);
        }
      }
    }
  }

  function deleteTake(takeId) {
    const id = takeId || state.activeTakeId;
    if (state.playingTakeId === id) {
      stopPlayback({ restoreBeatScale: true });
    }
    state.takes = state.takes.filter((t) => t.id !== id);
    if (state.activeTakeId === id) {
      state.activeTakeId = state.takes[0]?.id || null;
    }
    emitChange();
  }

  function downloadTakeWav(takeId) {
    const id = takeId || state.activeTakeId;
    const take = state.takes.find((t) => t.id === id);
    if (!take) return false;
    const wavBuf = encodeAudioBufferToWav(take.monoData, take.sampleRate, {
      startSec: take.trimStartSec,
      endSec: take.trimEndSec,
    });
    const blob = new Blob([wavBuf], { type: 'audio/wav' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${take.name.replace(/[^a-z0-9_\-]+/gi, '_')}.wav`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    return true;
  }

  function setMicMode(mode) {
    if (mode !== 'headphones' && mode !== 'speaker') return;
    if (state.micMode === mode) return;
    state.micMode = mode;
    emitChange();
    if (state.isArmed && !state.isRecording) {
      armMic();
    }
  }

  function setMonitorEnabled(val) {
    state.monitorEnabled = Boolean(val);
    if (monitorGainNode && recAudioCtx) {
      monitorGainNode.gain.setTargetAtTime(state.monitorEnabled ? 0.65 : 0, recAudioCtx.currentTime, 0.015);
    }
    emitChange();
  }

  function setCountInBars(bars) {
    state.countInBars = bars ? 1 : 0;
    emitChange();
  }

  function setStartMode(mode) {
    if (mode === 'beginning' || mode === 'punch') {
      state.startMode = mode;
      emitChange();
    }
  }

  function setPolishEnabled(val) {
    state.polishEnabled = Boolean(val);
    emitChange();
    if (state.isPlayingVocal && state.playingTakeId) {
      playTake(state.playingTakeId, { solo: state.isPlayingSolo });
    }
  }

  function setVocalLevel(val) {
    state.vocalLevel = Math.max(0, Math.min(1.5, Number(val)));
    if (playbackMasterGainNode && recAudioCtx) {
      playbackMasterGainNode.gain.setTargetAtTime(
        state.vocalLevel * consoleVolumeScale,
        recAudioCtx.currentTime,
        0.015
      );
    }
    emitChange();
  }

  function setConsoleVolumeScale(scale) {
    consoleVolumeScale = Math.max(0, Math.min(1.3, Number(scale)));
    if (playbackMasterGainNode && recAudioCtx) {
      playbackMasterGainNode.gain.setTargetAtTime(
        state.vocalLevel * consoleVolumeScale,
        recAudioCtx.currentTime,
        0.015
      );
    }
  }

  function setBeatLevel(val) {
    state.beatLevel = Math.max(0, Math.min(1, Number(val)));
    if (state.isPlayingVocal && !state.isPlayingSolo) {
      musicEngine?.setBeatMixScale?.(state.beatLevel);
    }
    emitChange();
  }

  function onExitBooth() {
    if (state.isCountingIn) cancelCountIn();
    if (state.isArmed && !state.isRecording) {
      disarmMic();
    }
  }

  function getVocalTelemetry() {
    // Poll live input level when armed (even before hitting Record)
    if (state.isArmed && !state.isRecording && inputAnalyser) {
      inputAnalyser.getByteTimeDomainData(meterFreqBuf);
      let sq = 0;
      let peak = 0;
      for (let i = 0; i < meterFreqBuf.length; i++) {
        const s = (meterFreqBuf[i] - 128) / 128;
        const av = s < 0 ? -s : s;
        if (av > peak) peak = av;
        sq += s * s;
        liveWaveform64[i] = s;
      }
      liveInputLevel = Math.min(1, Math.sqrt(sq / meterFreqBuf.length) * 3.8);
      if (peak >= 0.98) {
        livePeakClip = true;
        clearTimeout(clipDecayTimer);
        clipDecayTimer = setTimeout(() => {
          livePeakClip = false;
        }, 1100);
      }
    }

    let playbackCurrentSec = 0;
    let playbackDurationSec = 0;

    if (state.isPlayingVocal && playbackAnalyser) {
      playbackAnalyser.getByteTimeDomainData(meterFreqBuf);
      let sq = 0;
      for (let i = 0; i < meterFreqBuf.length; i++) {
        const s = (meterFreqBuf[i] - 128) / 128;
        sq += s * s;
        if (!state.isRecording) liveWaveform64[i] = s;
      }
      liveVocalPlayLevel = Math.min(1, Math.sqrt(sq / meterFreqBuf.length) * 3.4);
    } else {
      liveVocalPlayLevel = 0;
    }

    if (state.isPlayingVocal && state.playingTakeId) {
      const playingTake = state.takes.find((t) => t.id === state.playingTakeId);
      if (playingTake) {
        playbackDurationSec = playingTake.duration || 0;
        const elapsed = recAudioCtx ? Math.max(0, recAudioCtx.currentTime - playbackAnchorCtxTime) : 0;
        playbackCurrentSec = Math.max(
          0,
          Math.min(playbackDurationSec, playbackStartVocalOffset + elapsed)
        );
      }
    }

    const activeLevel = state.isRecording
      ? liveInputLevel
      : state.isPlayingVocal
      ? liveVocalPlayLevel
      : liveInputLevel;

    return {
      isArmed: state.isArmed,
      isRecording: state.isRecording,
      isCountingIn: state.isCountingIn,
      countInBeat: state.countInBeat,
      isPlayingVocal: state.isPlayingVocal,
      playbackCurrentSec,
      playbackDurationSec,
      inputLevel: liveInputLevel,
      peakClip: livePeakClip,
      vocalLevel: activeLevel,
      waveform64: liveWaveform64,
    };
  }

  function getState() {
    const activeTake = state.takes.find((t) => t.id === state.activeTakeId) || null;
    return {
      isMobile: state.isMobile,
      isArmed: state.isArmed,
      isRecording: state.isRecording,
      isCountingIn: state.isCountingIn,
      countInBeat: state.countInBeat,
      countInBars: state.countInBars,
      startMode: state.startMode,
      micMode: state.micMode,
      monitorEnabled: state.monitorEnabled,
      polishEnabled: state.polishEnabled,
      vocalLevel: state.vocalLevel,
      beatLevel: state.beatLevel,
      recordingTimeSec: state.recordingTimeSec,
      isPlayingVocal: state.isPlayingVocal,
      isPlayingSolo: state.isPlayingSolo,
      playingTakeId: state.playingTakeId,
      activeTakeId: state.activeTakeId,
      activeTake: activeTake
        ? {
            id: activeTake.id,
            name: activeTake.name,
            duration: activeTake.duration,
            trimStartSec: activeTake.trimStartSec,
            firstVocalOnsetSec: activeTake.firstVocalOnsetSec,
            beatAnchorSec: activeTake.beatAnchorSec,
            latencyCompSec: activeTake.latencyCompSec,
            userNudgeSec: activeTake.userNudgeSec,
            snappedToBeat: activeTake.snappedToBeat,
            trackMeta: activeTake.trackMeta,
          }
        : null,
      takes: state.takes.map((t) => ({
        id: t.id,
        name: t.name,
        duration: t.duration,
        trimStartSec: t.trimStartSec,
        beatAnchorSec: t.beatAnchorSec,
        latencyCompSec: t.latencyCompSec,
        userNudgeSec: t.userNudgeSec,
        snappedToBeat: t.snappedToBeat,
        trackMeta: t.trackMeta,
      })),
      error: state.error,
      statusNote: state.statusNote,
    };
  }

  loadSettings();
  restoreTakesFromDb();

  return {
    armMic,
    disarmMic,
    startRecording,
    stopRecording,
    playTake,
    stopPlayback,
    setActiveTake,
    setTakeNudge,
    nudgeTakeMs,
    toggleSnapToBeat,
    deleteTake,
    downloadTakeWav,
    setMicMode,
    setMonitorEnabled,
    setCountInBars,
    setStartMode,
    setPolishEnabled,
    setVocalLevel,
    setConsoleVolumeScale,
    setBeatLevel,
    onExitBooth,
    getVocalTelemetry,
    getState,
  };
}
