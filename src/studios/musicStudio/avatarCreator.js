// Local Camera-Capture Avatar Creator & Fashion Studio Outfit Presets

export const CUSTOM_AVATARS_STORAGE_KEY = 'studio05_custom_avatars_v1';

export const OUTFIT_COLOR_PRESETS = [
  {
    id: 'midnight',
    name: 'Midnight Onyx',
    primary: '#1b1f29',
    secondary: '#12141b',
    tee: '#0f1116',
    accent: '#dce3ee',
    metal: 'silver',
  },
  {
    id: 'crimson',
    name: 'Crimson Velvet',
    primary: '#7d1e2b',
    secondary: '#18141a',
    tee: '#141216',
    accent: '#e6c15c',
    metal: 'gold',
  },
  {
    id: 'emerald',
    name: 'Emerald Luxe',
    primary: '#164d39',
    secondary: '#131918',
    tee: '#f0efe9',
    accent: '#e6c15c',
    metal: 'gold',
  },
  {
    id: 'cobalt',
    name: 'Cobalt Studio',
    primary: '#1d427c',
    secondary: '#141824',
    tee: '#f2f4f8',
    accent: '#9bd8ff',
    metal: 'silver',
  },
  {
    id: 'sand',
    name: 'Champagne Sand',
    primary: '#b99b76',
    secondary: '#24201c',
    tee: '#f4efe6',
    accent: '#e6c15c',
    metal: 'gold',
  },
  {
    id: 'violet',
    name: 'Cyber Violet',
    primary: '#4f2775',
    secondary: '#16141f',
    tee: '#131118',
    accent: '#38d9f5',
    metal: 'silver',
  },
];

export function getOutfitColorPreset(id) {
  return OUTFIT_COLOR_PRESETS.find((p) => p.id === id) || OUTFIT_COLOR_PRESETS[0];
}

export function loadCustomAvatars() {
  try {
    const raw = localStorage.getItem(CUSTOM_AVATARS_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.filter((a) => a && a.id && a.faceDataUrl) : [];
  } catch (_) {
    return [];
  }
}

function persistCustomAvatars(list) {
  try {
    localStorage.setItem(CUSTOM_AVATARS_STORAGE_KEY, JSON.stringify(list));
  } catch (_) {
    // Ignore storage quota errors gracefully
  }
}

export function saveCustomAvatar(avatarConfig) {
  const list = loadCustomAvatars();
  const idx = list.findIndex((a) => a.id === avatarConfig.id);
  if (idx >= 0) {
    list[idx] = avatarConfig;
  } else {
    list.push(avatarConfig);
  }
  persistCustomAvatars(list);
  return list;
}

export function deleteCustomAvatar(id) {
  const list = loadCustomAvatars().filter((a) => a.id !== id);
  persistCustomAvatars(list);
  return list;
}

export function updateCustomAvatar(id, patch) {
  const list = loadCustomAvatars();
  const idx = list.findIndex((a) => a.id === id);
  if (idx < 0) return null;
  list[idx] = { ...list[idx], ...patch };
  persistCustomAvatars(list);
  return list[idx];
}

function clampByte(v) {
  return Math.max(0, Math.min(255, Math.round(v)));
}

function rgbToHex(r, g, b) {
  return (
    '#' +
    [clampByte(r), clampByte(g), clampByte(b)]
      .map((v) => v.toString(16).padStart(2, '0'))
      .join('')
  );
}

/**
 * Crops a centered square face region from a video/image/canvas,
 * samples natural skin & hair tones, and feathers the face oval
 * seamlessly into the sampled skin tone for 3D head projection.
 */
export function analyzeFaceFromSource(source, { mirror = false } = {}) {
  const size = 256;
  const rawCanvas = document.createElement('canvas');
  rawCanvas.width = size;
  rawCanvas.height = size;
  const rawCtx = rawCanvas.getContext('2d', { willReadFrequently: true });

  const srcW = source.videoWidth || source.naturalWidth || source.width || size;
  const srcH = source.videoHeight || source.naturalHeight || source.height || size;
  const cropSide = Math.min(srcW, srcH) * 0.72;
  const sx = (srcW - cropSide) * 0.5;
  const sy = Math.max(0, (srcH - cropSide) * 0.42);

  rawCtx.save();
  if (mirror) {
    rawCtx.translate(size, 0);
    rawCtx.scale(-1, 1);
  }
  rawCtx.drawImage(source, sx, sy, cropSide, cropSide, 0, 0, size, size);
  rawCtx.restore();

  const imgData = rawCtx.getImageData(0, 0, size, size);
  const px = imgData.data;

  // Sample skin tone from cheek & forehead zones (avoiding eyes/mouth/background)
  let skinR = 0;
  let skinG = 0;
  let skinB = 0;
  let skinCount = 0;

  const sampleBox = (x0, y0, x1, y1) => {
    for (let y = y0; y < y1; y += 2) {
      for (let x = x0; x < x1; x += 2) {
        const i = (y * size + x) * 4;
        const r = px[i];
        const g = px[i + 1];
        const b = px[i + 2];
        const lum = 0.299 * r + 0.587 * g + 0.114 * b;
        if (lum > 35 && lum < 240) {
          skinR += r;
          skinG += g;
          skinB += b;
          skinCount++;
        }
      }
    }
  };

  // Forehead, left cheek, right cheek
  sampleBox(96, 60, 160, 88);
  sampleBox(68, 128, 98, 162);
  sampleBox(158, 128, 188, 162);

  let avgR = 178;
  let avgG = 128;
  let avgB = 96;
  if (skinCount > 12) {
    avgR = skinR / skinCount;
    avgG = skinG / skinCount;
    avgB = skinB / skinCount;
  }

  // Clamp skin luminance to a natural studio range
  const lum = 0.299 * avgR + 0.587 * avgG + 0.114 * avgB;
  if (lum < 58 && lum > 1) {
    const k = 58 / lum;
    avgR *= k;
    avgG *= k;
    avgB *= k;
  } else if (lum > 220) {
    const k = 220 / lum;
    avgR *= k;
    avgG *= k;
    avgB *= k;
  }

  const skinHex = rgbToHex(avgR, avgG, avgB);
  const lipHex = rgbToHex(avgR * 0.82, avgG * 0.62, avgB * 0.60);

  // Sample top-of-head hair region
  let hairR = 0;
  let hairG = 0;
  let hairB = 0;
  let hairCount = 0;
  for (let y = 14; y < 44; y += 2) {
    for (let x = 86; x < 170; x += 2) {
      const i = (y * size + x) * 4;
      hairR += px[i];
      hairG += px[i + 1];
      hairB += px[i + 2];
      hairCount++;
    }
  }
  const hairHex =
    hairCount > 0
      ? rgbToHex((hairR / hairCount) * 0.78, (hairG / hairCount) * 0.78, (hairB / hairCount) * 0.78)
      : '#231b16';

  // Composite feathered face texture onto sampled skin base so 3D head has zero seam
  const outCanvas = document.createElement('canvas');
  outCanvas.width = size;
  outCanvas.height = size;
  const outCtx = outCanvas.getContext('2d');

  outCtx.fillStyle = skinHex;
  outCtx.fillRect(0, 0, size, size);

  // Create feathered oval mask on temporary canvas
  const faceLayer = document.createElement('canvas');
  faceLayer.width = size;
  faceLayer.height = size;
  const fCtx = faceLayer.getContext('2d');
  fCtx.drawImage(rawCanvas, 0, 0);

  fCtx.globalCompositeOperation = 'destination-in';
  const cx = size * 0.5;
  const cy = size * 0.51;
  fCtx.save();
  fCtx.translate(cx, cy);
  fCtx.scale(0.84, 1.04);
  const grad = fCtx.createRadialGradient(0, 0, size * 0.24, 0, 0, size * 0.44);
  grad.addColorStop(0, 'rgba(0,0,0,1)');
  grad.addColorStop(0.68, 'rgba(0,0,0,0.96)');
  grad.addColorStop(0.88, 'rgba(0,0,0,0.45)');
  grad.addColorStop(1, 'rgba(0,0,0,0)');
  fCtx.fillStyle = grad;
  fCtx.beginPath();
  fCtx.arc(0, 0, size * 0.46, 0, Math.PI * 2);
  fCtx.fill();
  fCtx.restore();

  outCtx.drawImage(faceLayer, 0, 0);

  return {
    faceDataUrl: outCanvas.toDataURL('image/jpeg', 0.86),
    skinHex,
    lipHex,
    hairHex,
  };
}

export function initAvatarCreatorModal({ onAvatarCreated }) {
  const modal = document.getElementById('avatar-modal');
  if (!modal) return null;

  const btnClose = document.getElementById('btn-avatar-close');
  const videoEl = document.getElementById('avatar-cam-video');
  const previewImg = document.getElementById('avatar-capture-preview');
  const camStatusEl = document.getElementById('avatar-cam-status');
  const guideEl = document.getElementById('avatar-face-guide');
  const btnCapture = document.getElementById('btn-avatar-capture');
  const btnRetake = document.getElementById('btn-avatar-retake');
  const fileInput = document.getElementById('avatar-file-input');
  const btnUpload = document.getElementById('btn-avatar-upload');
  const genderBtns = modal.querySelectorAll('[data-av-gender]');
  const eyewearBtns = modal.querySelectorAll('[data-av-eyewear]');
  const swatchesEl = document.getElementById('avatar-color-swatches');
  const colorNameEl = document.getElementById('avatar-color-name');
  const nameInput = document.getElementById('avatar-name-input');
  const btnCreate = document.getElementById('btn-avatar-create');
  const gearHintEl = document.getElementById('avatar-gear-hint');

  let mediaStream = null;
  let selectedGender = 'male';
  let selectedColor = OUTFIT_COLOR_PRESETS[0].id;
  let selectedEyewear = 'none';
  let capturedFace = null;

  const GEAR_HINTS = {
    male: 'Default Male Gear: Tailored Studio Bomber, Layered Chain & Pendant, Tapered Cargos, Luxury Watch & High-Top Sneakers',
    female: 'Default Female Gear: Cropped Structured Studio Blazer, Fitted Top, High-Waisted Trousers, Necklace & Earrings, Platform Sneakers',
  };

  function renderSwatches() {
    if (!swatchesEl) return;
    swatchesEl.innerHTML = '';
    for (const preset of OUTFIT_COLOR_PRESETS) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'av-swatch' + (preset.id === selectedColor ? ' active' : '');
      btn.title = preset.name;
      btn.setAttribute('aria-label', preset.name);
      btn.style.setProperty('--sw-primary', preset.primary);
      btn.style.setProperty('--sw-accent', preset.accent);
      btn.addEventListener('click', () => {
        selectedColor = preset.id;
        renderSwatches();
      });
      swatchesEl.appendChild(btn);
    }
    if (colorNameEl) {
      colorNameEl.textContent = getOutfitColorPreset(selectedColor).name;
    }
  }

  function updateGenderUI() {
    genderBtns.forEach((b) => {
      const active = b.dataset.avGender === selectedGender;
      b.classList.toggle('active', active);
      b.setAttribute('aria-pressed', active ? 'true' : 'false');
    });
    if (gearHintEl) gearHintEl.textContent = GEAR_HINTS[selectedGender];
  }

  function updateEyewearUI() {
    eyewearBtns.forEach((b) => {
      const active = b.dataset.avEyewear === selectedEyewear;
      b.classList.toggle('active', active);
      b.setAttribute('aria-pressed', active ? 'true' : 'false');
    });
  }

  function stopCamera() {
    if (mediaStream) {
      mediaStream.getTracks().forEach((t) => {
        try { t.stop(); } catch (_) {}
      });
      mediaStream = null;
    }
    if (videoEl) {
      videoEl.srcObject = null;
    }
  }

  async function startCamera() {
    capturedFace = null;
    if (previewImg) {
      previewImg.style.display = 'none';
      previewImg.src = '';
    }
    if (videoEl) videoEl.style.display = 'block';
    if (guideEl) guideEl.style.display = 'block';
    if (btnCapture) btnCapture.style.display = '';
    if (btnRetake) btnRetake.style.display = 'none';
    if (btnCreate) btnCreate.disabled = false;

    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      if (camStatusEl) {
        camStatusEl.textContent = 'Camera unavailable. Use Upload Photo or click Create & Enter Studio for a default studio portrait.';
        camStatusEl.style.display = 'flex';
      }
      if (btnCapture) btnCapture.disabled = true;
      return;
    }

    if (camStatusEl) {
      camStatusEl.textContent = 'Starting camera...';
      camStatusEl.style.display = 'flex';
    }
    try {
      mediaStream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: 'user', width: { ideal: 640 }, height: { ideal: 640 } },
        audio: false,
      });
      if (videoEl) {
        videoEl.srcObject = mediaStream;
        await videoEl.play().catch(() => {});
      }
      if (camStatusEl) camStatusEl.style.display = 'none';
      if (btnCapture) btnCapture.disabled = false;
    } catch (err) {
      if (camStatusEl) {
        camStatusEl.textContent = 'Camera unavailable. Use Upload Photo or click Create & Enter Studio for a default studio portrait.';
        camStatusEl.style.display = 'flex';
      }
      if (btnCapture) btnCapture.disabled = true;
    }
  }

  function createFallbackPortraitCanvas(gender) {
    const c = document.createElement('canvas');
    c.width = 256;
    c.height = 256;
    const ctx = c.getContext('2d');
    const isF = gender === 'female';

    ctx.fillStyle = isF ? '#c68a63' : '#b27750';
    ctx.fillRect(0, 0, 256, 256);

    // Subtle studio lighting gradient
    const g = ctx.createRadialGradient(128, 112, 20, 128, 128, 140);
    g.addColorStop(0, 'rgba(255,235,215,0.22)');
    g.addColorStop(1, 'rgba(20,12,8,0.28)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 256, 256);

    // Brows
    ctx.strokeStyle = '#241812';
    ctx.lineWidth = isF ? 5 : 7;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(76, 94);
    ctx.quadraticCurveTo(92, 86, 108, 94);
    ctx.moveTo(148, 94);
    ctx.quadraticCurveTo(164, 86, 180, 94);
    ctx.stroke();

    // Eyes
    for (const ex of [92, 164]) {
      ctx.fillStyle = '#f5f2ed';
      ctx.beginPath();
      ctx.ellipse(ex, 112, 13, 8, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#2d1a10';
      ctx.beginPath();
      ctx.arc(ex, 112, 6, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(ex + 2, 110, 2, 0, Math.PI * 2);
      ctx.fill();
    }

    // Nose & lips
    ctx.strokeStyle = 'rgba(70,38,22,0.38)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(128, 108);
    ctx.lineTo(124, 142);
    ctx.lineTo(133, 144);
    ctx.stroke();

    ctx.fillStyle = isF ? '#9e474b' : '#854c40';
    ctx.beginPath();
    ctx.ellipse(128, 174, 22, isF ? 8 : 7, 0, 0, Math.PI * 2);
    ctx.fill();
    return c;
  }

  function showCapturedPreview(analysis) {
    capturedFace = analysis;
    if (previewImg) {
      previewImg.src = analysis.faceDataUrl;
      previewImg.style.display = 'block';
    }
    if (videoEl) videoEl.style.display = 'none';
    if (guideEl) guideEl.style.display = 'none';
    if (camStatusEl) camStatusEl.style.display = 'none';
    if (btnCapture) btnCapture.style.display = 'none';
    if (btnRetake) btnRetake.style.display = '';
    if (btnCreate) btnCreate.disabled = false;
    stopCamera();
  }

  function open() {
    modal.classList.add('open');
    modal.setAttribute('aria-hidden', 'false');
    if (nameInput && !nameInput.value.trim()) {
      const existingCount = loadCustomAvatars().length;
      nameInput.value = `ME${existingCount > 0 ? existingCount + 1 : ''}`;
    }
    renderSwatches();
    updateGenderUI();
    updateEyewearUI();
    startCamera();
  }

  function close() {
    modal.classList.remove('open');
    modal.setAttribute('aria-hidden', 'true');
    stopCamera();
  }

  btnClose?.addEventListener('click', close);
  modal.addEventListener('click', (e) => {
    if (e.target === modal) close();
  });

  btnCapture?.addEventListener('click', () => {
    if (!videoEl || !videoEl.videoWidth) return;
    const analysis = analyzeFaceFromSource(videoEl, { mirror: true });
    showCapturedPreview(analysis);
  });

  btnRetake?.addEventListener('click', () => {
    startCamera();
  });

  btnUpload?.addEventListener('click', () => {
    fileInput?.click();
  });

  fileInput?.addEventListener('change', (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        const analysis = analyzeFaceFromSource(img, { mirror: false });
        showCapturedPreview(analysis);
      };
      img.src = reader.result;
    };
    reader.readAsDataURL(file);
    fileInput.value = '';
  });

  genderBtns.forEach((b) => {
    b.addEventListener('click', () => {
      selectedGender = b.dataset.avGender === 'female' ? 'female' : 'male';
      updateGenderUI();
    });
  });

  eyewearBtns.forEach((b) => {
    b.addEventListener('click', () => {
      selectedEyewear = b.dataset.avEyewear || 'none';
      updateEyewearUI();
    });
  });

  btnCreate?.addEventListener('click', () => {
    if (!capturedFace) {
      if (videoEl && videoEl.videoWidth > 0) {
        capturedFace = analyzeFaceFromSource(videoEl, { mirror: true });
      } else {
        capturedFace = analyzeFaceFromSource(createFallbackPortraitCanvas(selectedGender), { mirror: false });
      }
    }
    const rawName = (nameInput?.value || 'ME').trim().slice(0, 12) || 'ME';
    const shortLabel = rawName.slice(0, 4).toUpperCase();
    const config = {
      id: `custom_${Date.now().toString(36)}`,
      label: rawName,
      shortLabel,
      gender: selectedGender,
      colorPreset: selectedColor,
      eyewear: selectedEyewear,
      skinHex: capturedFace.skinHex,
      lipHex: capturedFace.lipHex,
      hairHex: capturedFace.hairHex,
      faceDataUrl: capturedFace.faceDataUrl,
      createdAt: Date.now(),
    };
    saveCustomAvatar(config);
    close();
    if (onAvatarCreated) onAvatarCreated(config);
  });

  renderSwatches();
  updateGenderUI();
  updateEyewearUI();

  return { open, close };
}
