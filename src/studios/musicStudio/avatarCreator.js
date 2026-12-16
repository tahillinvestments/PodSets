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
    return Array.isArray(parsed) ? parsed.filter((a) => a && a.id && (a.skinHex || a.faceDataUrl)) : [];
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
 * Renders a clean stylized 2D avatar portrait preview from extracted facial features.
 */
export function renderStylizedPortraitPreview({
  skinHex = '#b27750',
  lipHex = '#854c40',
  hairHex = '#231b16',
  eyeHex = '#3b2214',
  browHex = '#231b16',
  browThickness = 'medium',
  hairStyle = 'fade',
  facialHair = 'none',
  hat = 'none',
  hatColor = '#1b1f29',
  hatAccent = '#dce3ee',
  gender = 'male',
} = {}) {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d');
  const isF = gender === 'female';
  const resolvedHair = hairStyle || (isF ? 'long' : 'fade');

  // Studio backdrop
  const bg = ctx.createRadialGradient(128, 118, 24, 128, 128, 148);
  bg.addColorStop(0, '#1a2333');
  bg.addColorStop(1, '#0b0e15');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, 256, 256);

  // Back hair for long or curly
  if (resolvedHair === 'long') {
    ctx.fillStyle = hairHex;
    ctx.beginPath();
    ctx.ellipse(128, 148, 76, 88, 0, 0, Math.PI * 2);
    ctx.fill();
  } else if (resolvedHair === 'curly') {
    ctx.fillStyle = hairHex;
    for (let a = -Math.PI * 0.92; a <= -Math.PI * 0.08; a += 0.34) {
      ctx.beginPath();
      ctx.arc(128 + Math.cos(a) * 58, 118 + Math.sin(a) * 66, 22, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // Neck
  ctx.fillStyle = skinHex;
  ctx.fillRect(108, 184, 40, 56);

  // Head oval
  ctx.fillStyle = skinHex;
  ctx.beginPath();
  ctx.ellipse(128, 130, isF ? 54 : 58, isF ? 70 : 72, 0, 0, Math.PI * 2);
  ctx.fill();

  // Subtle studio lighting on face
  const faceGlow = ctx.createRadialGradient(128, 114, 14, 128, 130, 82);
  faceGlow.addColorStop(0, 'rgba(255,240,225,0.16)');
  faceGlow.addColorStop(1, 'rgba(15,10,8,0.22)');
  ctx.fillStyle = faceGlow;
  ctx.beginPath();
  ctx.ellipse(128, 130, isF ? 54 : 58, isF ? 70 : 72, 0, 0, Math.PI * 2);
  ctx.fill();

  // Top hair crown
  if (resolvedHair === 'buzz') {
    ctx.fillStyle = hairHex;
    ctx.globalAlpha = 0.72;
    ctx.beginPath();
    ctx.ellipse(128, 82, isF ? 53 : 57, 24, 0, Math.PI, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 1;
  } else if (resolvedHair !== 'bald') {
    ctx.fillStyle = hairHex;
    ctx.beginPath();
    ctx.ellipse(
      128,
      76,
      isF ? 57 : 59,
      resolvedHair === 'curly' ? 38 : isF ? 34 : 30,
      0,
      Math.PI,
      Math.PI * 2
    );
    ctx.fill();
  }

  // Brows
  const browW = browThickness === 'thick' ? 7 : browThickness === 'thin' ? 3.5 : 5;
  ctx.strokeStyle = browHex;
  ctx.lineWidth = browW;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(86, 108);
  ctx.quadraticCurveTo(100, isF ? 100 : 103, 114, 108);
  ctx.moveTo(142, 108);
  ctx.quadraticCurveTo(156, isF ? 100 : 103, 170, 108);
  ctx.stroke();

  // Eyes
  for (const ex of [100, 156]) {
    ctx.fillStyle = '#f5f2ed';
    ctx.beginPath();
    ctx.ellipse(ex, 122, 11, 7, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = eyeHex;
    ctx.beginPath();
    ctx.arc(ex, 122, 5.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#0b0a0a';
    ctx.beginPath();
    ctx.arc(ex, 122, 2.6, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(ex + 2, 120, 1.6, 0, Math.PI * 2);
    ctx.fill();
  }

  // Nose
  ctx.strokeStyle = 'rgba(45,25,15,0.34)';
  ctx.lineWidth = 2.6;
  ctx.beginPath();
  ctx.moveTo(128, 120);
  ctx.lineTo(125, 145);
  ctx.lineTo(132, 147);
  ctx.stroke();

  // Facial hair
  if (facialHair === 'stubble') {
    ctx.fillStyle = browHex;
    ctx.globalAlpha = 0.24;
    ctx.beginPath();
    ctx.ellipse(128, 172, 46, 28, 0, 0.15, Math.PI - 0.15);
    ctx.fill();
    ctx.globalAlpha = 1;
  } else if (facialHair === 'beard') {
    ctx.fillStyle = browHex;
    ctx.globalAlpha = 0.78;
    ctx.beginPath();
    ctx.ellipse(128, 172, 48, 30, 0, 0.15, Math.PI - 0.15);
    ctx.fill();
    ctx.globalAlpha = 1;
  } else if (facialHair === 'goatee') {
    ctx.fillStyle = browHex;
    ctx.globalAlpha = 0.80;
    ctx.beginPath();
    ctx.ellipse(128, 184, 18, 14, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 1;
  }

  // Lips
  ctx.fillStyle = lipHex;
  ctx.beginPath();
  ctx.ellipse(128, 168, 16, isF ? 6.5 : 5.5, 0, 0, Math.PI * 2);
  ctx.fill();

  if (facialHair === 'mustache' || facialHair === 'goatee' || facialHair === 'beard') {
    ctx.strokeStyle = browHex;
    ctx.lineWidth = 5;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(110, 161);
    ctx.quadraticCurveTo(128, 155, 146, 161);
    ctx.stroke();
  }

  // Hat overlay
  if (hat === 'cap') {
    ctx.fillStyle = hatColor;
    ctx.beginPath();
    ctx.ellipse(128, 74, 59, 34, 0, Math.PI, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = hatAccent;
    ctx.fillRect(118, 56, 20, 12);
    ctx.fillStyle = hatColor;
    ctx.beginPath();
    ctx.ellipse(128, 80, 66, 12, 0, 0, Math.PI * 2);
    ctx.fill();
  } else if (hat === 'backwards') {
    ctx.fillStyle = hatColor;
    ctx.beginPath();
    ctx.ellipse(128, 76, 59, 34, 0, Math.PI, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = skinHex;
    ctx.beginPath();
    ctx.arc(128, 78, 16, Math.PI, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = hatAccent;
    ctx.fillRect(108, 71, 40, 6);
  } else if (hat === 'beanie') {
    ctx.fillStyle = hatColor;
    ctx.beginPath();
    ctx.ellipse(128, 74, 60, 42, 0, Math.PI, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = hatColor;
    ctx.beginPath();
    ctx.roundRect(68, 66, 120, 22, 10);
    ctx.fill();
    ctx.strokeStyle = hatAccent;
    ctx.lineWidth = 2;
    ctx.strokeRect(72, 68, 112, 18);
  } else if (hat === 'bucket') {
    ctx.fillStyle = hatColor;
    ctx.beginPath();
    ctx.moveTo(84, 42);
    ctx.lineTo(172, 42);
    ctx.lineTo(182, 74);
    ctx.lineTo(74, 74);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = hatAccent;
    ctx.fillRect(75, 66, 106, 6);
    ctx.fillStyle = hatColor;
    ctx.beginPath();
    ctx.ellipse(128, 78, 78, 13, 0, 0, Math.PI * 2);
    ctx.fill();
  } else if (hat === 'fedora') {
    ctx.fillStyle = hatColor;
    ctx.beginPath();
    ctx.moveTo(88, 38);
    ctx.lineTo(168, 38);
    ctx.lineTo(176, 72);
    ctx.lineTo(80, 72);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = hatAccent;
    ctx.fillRect(80, 64, 96, 7);
    ctx.fillStyle = hatColor;
    ctx.beginPath();
    ctx.ellipse(128, 74, 86, 12, 0, 0, Math.PI * 2);
    ctx.fill();
  } else if (hat === 'bandana') {
    ctx.fillStyle = hatColor;
    ctx.beginPath();
    ctx.ellipse(128, 84, 59, 13, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = hatAccent;
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(74, 84);
    ctx.quadraticCurveTo(128, 76, 182, 84);
    ctx.stroke();
  }

  return c.toDataURL('image/png');
}

/**
 * Crops a centered square face region from a video/image/canvas,
 * samples natural skin, hair, eye, lip, brow, and facial hair features
 * to drive a stylized 3D studio avatar (without pasting the raw photo).
 */
export function analyzeFaceFromSource(source, { mirror = false, gender = 'male' } = {}) {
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

  const sampleStats = (x0, y0, x1, y1, filterFn = null) => {
    let rSum = 0;
    let gSum = 0;
    let bSum = 0;
    let lumSum = 0;
    let count = 0;
    for (let y = y0; y < y1; y += 2) {
      for (let x = x0; x < x1; x += 2) {
        const i = (y * size + x) * 4;
        const r = px[i];
        const g = px[i + 1];
        const b = px[i + 2];
        const lum = 0.299 * r + 0.587 * g + 0.114 * b;
        if (!filterFn || filterFn(r, g, b, lum)) {
          rSum += r;
          gSum += g;
          bSum += b;
          lumSum += lum;
          count++;
        }
      }
    }
    return {
      count,
      r: count ? rSum / count : 0,
      g: count ? gSum / count : 0,
      b: count ? bSum / count : 0,
      lum: count ? lumSum / count : 0,
    };
  };

  // Sample skin tone from forehead & cheek zones (avoiding eyes/mouth/background)
  const skinFilter = (_r, _g, _b, lum) => lum > 35 && lum < 240;
  const forehead = sampleStats(96, 60, 160, 88, skinFilter);
  const leftCheek = sampleStats(68, 128, 98, 162, skinFilter);
  const rightCheek = sampleStats(158, 128, 188, 162, skinFilter);

  const skinCount = forehead.count + leftCheek.count + rightCheek.count;
  let avgR = 178;
  let avgG = 128;
  let avgB = 96;
  if (skinCount > 12) {
    avgR = (forehead.r * forehead.count + leftCheek.r * leftCheek.count + rightCheek.r * rightCheek.count) / skinCount;
    avgG = (forehead.g * forehead.count + leftCheek.g * leftCheek.count + rightCheek.g * rightCheek.count) / skinCount;
    avgB = (forehead.b * forehead.count + leftCheek.b * leftCheek.count + rightCheek.b * rightCheek.count) / skinCount;
  }

  // Clamp skin luminance to a natural studio range
  const rawSkinLum = 0.299 * avgR + 0.587 * avgG + 0.114 * avgB;
  if (rawSkinLum < 58 && rawSkinLum > 1) {
    const k = 58 / rawSkinLum;
    avgR *= k;
    avgG *= k;
    avgB *= k;
  } else if (rawSkinLum > 220) {
    const k = 220 / rawSkinLum;
    avgR *= k;
    avgG *= k;
    avgB *= k;
  }

  const skinHex = rgbToHex(avgR, avgG, avgB);
  const cheekLum =
    leftCheek.count + rightCheek.count > 8
      ? (leftCheek.lum * leftCheek.count + rightCheek.lum * rightCheek.count) / (leftCheek.count + rightCheek.count)
      : rawSkinLum;

  // Sample lip tone (blend sampled mouth zone with natural skin-derived lip tone)
  const lipSample = sampleStats(108, 168, 148, 188, (_r, _g, _b, lum) => lum > 25 && lum < rawSkinLum * 0.96);
  const baseLipR = avgR * 0.80;
  const baseLipG = avgG * 0.56;
  const baseLipB = avgB * 0.54;
  const lipHex =
    lipSample.count > 8
      ? rgbToHex(
          baseLipR * 0.55 + lipSample.r * 0.45,
          baseLipG * 0.55 + lipSample.g * 0.45,
          baseLipB * 0.55 + lipSample.b * 0.45
        )
      : rgbToHex(baseLipR, baseLipG, baseLipB);

  // Sample top-of-head hair region (prefer non-background hair pixels)
  const hairDarkSample = sampleStats(86, 14, 170, 44, (_r, _g, _b, lum) => lum < 165);
  const hairSample = hairDarkSample.count >= 12 ? hairDarkSample : sampleStats(86, 14, 170, 44);
  let hairHex = '#231b16';
  if (hairSample.count > 0) {
    let hr = hairSample.r * 0.74;
    let hg = hairSample.g * 0.74;
    let hb = hairSample.b * 0.74;
    const hLum = 0.299 * hr + 0.587 * hg + 0.114 * hb;
    if (hLum > 125) {
      const k = 125 / hLum;
      hr *= k;
      hg *= k;
      hb *= k;
    }
    hairHex = rgbToHex(hr, hg, hb);
  }

  // Sample eye iris tone from left & right eye boxes
  const irisFilter = (_r, _g, _b, lum) => lum > 18 && lum < cheekLum * 0.62;
  const eyeL = sampleStats(78, 102, 106, 122, irisFilter);
  const eyeR = sampleStats(150, 102, 178, 122, irisFilter);
  const eyeCount = eyeL.count + eyeR.count;
  let eyeHex = '#3b2214';
  if (eyeCount > 6) {
    const er = (eyeL.r * eyeL.count + eyeR.r * eyeR.count) / eyeCount;
    const eg = (eyeL.g * eyeL.count + eyeR.g * eyeR.count) / eyeCount;
    const eb = (eyeL.b * eyeL.count + eyeR.b * eyeR.count) / eyeCount;
    eyeHex = rgbToHex(er, eg, eb);
  }

  // Sample eyebrow density & tone (strictly dark hair pixels, excluding skin shadows)
  const fhLum = forehead.count > 6 ? forehead.lum : cheekLum;
  const browDensityFilter = (_r, _g, _b, lum) => lum < fhLum * 0.72;
  const browColorFilter = (_r, _g, _b, lum) => lum < Math.min(92, fhLum * 0.52);
  const browL = sampleStats(76, 82, 110, 96, browDensityFilter);
  const browR = sampleStats(146, 82, 180, 96, browDensityFilter);
  const browTotalSampled = 17 * 7 * 2; // step=2 over 34x14 * 2 boxes
  const browDensity = (browL.count + browR.count) / browTotalSampled;
  const browThickness = browDensity > 0.42 ? 'thick' : browDensity > 0.20 ? 'medium' : 'thin';

  const browColL = sampleStats(76, 82, 110, 96, browColorFilter);
  const browColR = sampleStats(146, 82, 180, 96, browColorFilter);
  const browColCount = browColL.count + browColR.count;
  let browHex = hairHex;
  if (browColCount > 4) {
    let br = ((browColL.r * browColL.count + browColR.r * browColR.count) / browColCount) * 0.72;
    let bg = ((browColL.g * browColL.count + browColR.g * browColR.count) / browColCount) * 0.72;
    let bb = ((browColL.b * browColL.count + browColR.b * browColR.count) / browColCount) * 0.72;
    const bLum = 0.299 * br + 0.587 * bg + 0.114 * bb;
    if (bLum > 68) {
      const k = 68 / bLum;
      br *= k;
      bg *= k;
      bb *= k;
    }
    browHex = rgbToHex(br, bg, bb);
  }

  // Detect hair style (bald / buzz / fade / curly / long)
  let hairStyle = gender === 'female' ? 'long' : 'fade';
  if (hairSample.count > 0 && forehead.count > 0) {
    const skinDist = Math.hypot(
      hairSample.r - forehead.r,
      hairSample.g - forehead.g,
      hairSample.b - forehead.b
    );
    if (skinDist < 26) {
      hairStyle = fhLum - hairSample.lum > 8 ? 'buzz' : 'bald';
    } else {
      // Check lower-side regions for long hair matching hair tone
      const hR = hairSample.r * 0.78;
      const hG = hairSample.g * 0.78;
      const hB = hairSample.b * 0.78;
      const isHairLike = (r, g, b) => Math.hypot(r * 0.78 - hR, g * 0.78 - hG, b * 0.78 - hB) < 55;
      const sideLAll = sampleStats(22, 148, 56, 212);
      const sideLHair = sampleStats(22, 148, 56, 212, isHairLike);
      const sideRAll = sampleStats(200, 148, 234, 212);
      const sideRHair = sampleStats(200, 148, 234, 212, isHairLike);
      const sideRatio =
        (sideLHair.count + sideRHair.count) / Math.max(1, sideLAll.count + sideRAll.count);

      if (sideRatio > 0.34) {
        hairStyle = 'long';
      } else {
        // Measure crown texture variance to distinguish curly/textured hair from smooth fade
        let texDiff = 0;
        let texSamples = 0;
        for (let y = 18; y < 48; y += 2) {
          for (let x = 82; x < 172; x += 2) {
            const i1 = (y * size + x) * 4;
            const i2 = (y * size + (x + 2)) * 4;
            const l1 = 0.299 * px[i1] + 0.587 * px[i1 + 1] + 0.114 * px[i1 + 2];
            const l2 = 0.299 * px[i2] + 0.587 * px[i2 + 1] + 0.114 * px[i2 + 2];
            texDiff += Math.abs(l1 - l2);
            texSamples++;
          }
        }
        const avgTex = texSamples > 0 ? texDiff / texSamples : 0;
        if (avgTex > 16) {
          hairStyle = 'curly';
        } else {
          hairStyle = gender === 'female' ? 'long' : 'fade';
        }
      }
    }
  }

  // Detect facial hair (none / stubble / mustache / goatee / beard)
  const stacheZone = sampleStats(106, 150, 150, 164);
  const chinZone = sampleStats(102, 196, 154, 226);
  const jawLZone = sampleStats(68, 170, 92, 206);
  const jawRZone = sampleStats(164, 170, 188, 206);
  const jawLum =
    jawLZone.count + jawRZone.count > 0
      ? (jawLZone.lum * jawLZone.count + jawRZone.lum * jawRZone.count) / (jawLZone.count + jawRZone.count)
      : cheekLum;
  const stacheDrop = cheekLum - stacheZone.lum;
  const chinDrop = cheekLum - chinZone.lum;
  const jawDrop = cheekLum - jawLum;

  let facialHair = 'none';
  if (stacheDrop > 24 && chinDrop > 24) {
    facialHair = jawDrop > 20 ? 'beard' : 'goatee';
  } else if (stacheDrop > 28) {
    facialHair = 'mustache';
  } else if (stacheDrop > 13 && chinDrop > 13) {
    facialHair = 'stubble';
  }

  const features = {
    skinHex,
    lipHex,
    hairHex,
    eyeHex,
    browHex,
    browThickness,
    hairStyle,
    facialHair,
    gender,
  };

  return {
    ...features,
    previewDataUrl: renderStylizedPortraitPreview(features),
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
  const hairBtns = modal.querySelectorAll('[data-av-hair]');
  const facialHairBtns = modal.querySelectorAll('[data-av-facialhair]');
  const hatBtns = modal.querySelectorAll('[data-av-hat]');
  const swatchesEl = document.getElementById('avatar-color-swatches');
  const colorNameEl = document.getElementById('avatar-color-name');
  const nameInput = document.getElementById('avatar-name-input');
  const btnCreate = document.getElementById('btn-avatar-create');
  const gearHintEl = document.getElementById('avatar-gear-hint');

  let mediaStream = null;
  let selectedGender = 'male';
  let selectedColor = OUTFIT_COLOR_PRESETS[0].id;
  let selectedEyewear = 'none';
  let selectedHairStyle = 'fade';
  let selectedFacialHair = 'none';
  let selectedHat = 'none';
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
        refreshCapturedPreview();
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

  function updateHairUI() {
    hairBtns.forEach((b) => {
      const active = b.dataset.avHair === selectedHairStyle;
      b.classList.toggle('active', active);
      b.setAttribute('aria-pressed', active ? 'true' : 'false');
    });
  }

  function updateFacialHairUI() {
    facialHairBtns.forEach((b) => {
      const active = b.dataset.avFacialhair === selectedFacialHair;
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

  function createFallbackFeatures(gender) {
    const isF = gender === 'female';
    const features = {
      skinHex: isF ? '#c68a63' : '#b27750',
      lipHex: isF ? '#9e474b' : '#854c40',
      hairHex: '#231b16',
      eyeHex: '#3b2214',
      browHex: '#231b16',
      browThickness: isF ? 'thin' : 'medium',
      hairStyle: selectedHairStyle || (isF ? 'long' : 'fade'),
      facialHair: selectedFacialHair || 'none',
      gender,
    };
    return {
      ...features,
      previewDataUrl: renderStylizedPortraitPreview(features),
    };
  }

  function showCapturedPreview(analysis) {
    capturedFace = analysis;
    if (analysis.hairStyle) {
      selectedHairStyle = analysis.hairStyle;
      updateHairUI();
    }
    if (analysis.facialHair) {
      selectedFacialHair = analysis.facialHair;
      updateFacialHairUI();
    }
    if (previewImg) {
      previewImg.src = analysis.previewDataUrl;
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
    const analysis = analyzeFaceFromSource(videoEl, { mirror: true, gender: selectedGender });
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
        const analysis = analyzeFaceFromSource(img, { mirror: false, gender: selectedGender });
        showCapturedPreview(analysis);
      };
      img.src = reader.result;
    };
    reader.readAsDataURL(file);
    fileInput.value = '';
  });

  function updateHatUI() {
    hatBtns.forEach((b) => {
      const active = b.dataset.avHat === selectedHat;
      b.classList.toggle('active', active);
      b.setAttribute('aria-pressed', active ? 'true' : 'false');
    });
  }

  function refreshCapturedPreview() {
    if (!capturedFace || !previewImg) return;
    const preset = getOutfitColorPreset(selectedColor);
    capturedFace = {
      ...capturedFace,
      gender: selectedGender,
      hairStyle: selectedHairStyle,
      facialHair: selectedFacialHair,
      hat: selectedHat,
      hatColor: preset.primary,
      hatAccent: preset.accent,
      previewDataUrl: renderStylizedPortraitPreview({
        ...capturedFace,
        gender: selectedGender,
        hairStyle: selectedHairStyle,
        facialHair: selectedFacialHair,
        hat: selectedHat,
        hatColor: preset.primary,
        hatAccent: preset.accent,
      }),
    };
    previewImg.src = capturedFace.previewDataUrl;
  }

  genderBtns.forEach((b) => {
    b.addEventListener('click', () => {
      selectedGender = b.dataset.avGender === 'female' ? 'female' : 'male';
      if (!capturedFace) {
        selectedHairStyle = selectedGender === 'female' ? 'long' : 'fade';
        updateHairUI();
      }
      updateGenderUI();
      refreshCapturedPreview();
    });
  });

  eyewearBtns.forEach((b) => {
    b.addEventListener('click', () => {
      selectedEyewear = b.dataset.avEyewear || 'none';
      updateEyewearUI();
    });
  });

  hairBtns.forEach((b) => {
    b.addEventListener('click', () => {
      selectedHairStyle = b.dataset.avHair || 'fade';
      updateHairUI();
      refreshCapturedPreview();
    });
  });

  facialHairBtns.forEach((b) => {
    b.addEventListener('click', () => {
      selectedFacialHair = b.dataset.avFacialhair || 'none';
      updateFacialHairUI();
      refreshCapturedPreview();
    });
  });

  hatBtns.forEach((b) => {
    b.addEventListener('click', () => {
      selectedHat = b.dataset.avHat || 'none';
      updateHatUI();
      refreshCapturedPreview();
    });
  });

  btnCreate?.addEventListener('click', () => {
    if (!capturedFace) {
      if (videoEl && videoEl.videoWidth > 0) {
        capturedFace = analyzeFaceFromSource(videoEl, { mirror: true, gender: selectedGender });
      } else {
        capturedFace = createFallbackFeatures(selectedGender);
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
      eyeHex: capturedFace.eyeHex,
      browHex: capturedFace.browHex,
      browThickness: capturedFace.browThickness,
      hairStyle: selectedHairStyle,
      facialHair: selectedFacialHair,
      hat: selectedHat,
      createdAt: Date.now(),
    };
    saveCustomAvatar(config);
    close();
    if (onAvatarCreated) onAvatarCreated(config);
  });

  renderSwatches();
  updateGenderUI();
  updateEyewearUI();
  updateHairUI();
  updateFacialHairUI();
  updateHatUI();

  return { open, close };
}
