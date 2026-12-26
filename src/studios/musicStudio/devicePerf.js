// Hardware & capability detection for choosing the best initial graphics tier.
// Returns { tier: 'performance' | 'balanced' | 'high', score: number, reason: string, gpu: string }.

const SOFTWARE_GPU_RE = /swiftshader|llvmpipe|softpipe|software|mesa offscreen|microsoft basic render|basic render driver|subzero|warp/i;
const LOW_GPU_RE = /mali-4|mali-t[678]|mali-g31|mali-g51|mali-g52|adreno\s*\(tm\)\s*[2345]\d\d|adreno\s*[2345]\d\d|powervr|sgx|videocore|intel.*hd\s*graphics\s*[2345]\d\d|intel.*hd\s*graphics(?:\b|$)|intel.*uhd\s*60[05]|intel.*uhd\s*graphics(?:\s*61[05])?\b/i;
const HIGH_GPU_RE = /nvidia|geforce|rtx|gtx|radeon\s*(rx|pro|vii)|apple\s*m[1-9]|adreno\s*\(tm\)\s*[78]\d\d|adreno\s*[78]\d\d|mali-g7[6-9]|mali-g9|immortalis|xclipse/i;
const MID_GPU_RE = /intel.*(iris|arc|uhd\s*6[23]0|uhd\s*7\d\d)|radeon.*vega|radeon.*graphics|amd\s*radeon\s*\(tm\)|adreno\s*\(tm\)\s*6\d\d|adreno\s*6\d\d|mali-g[67][0-5]|apple\s*gpu/i;

export const QUALITY_LABEL = {
  performance: 'Performance',
  balanced: 'Balanced',
  high: 'High',
};

export const QUALITY_SHORT = {
  performance: 'Perf',
  balanced: 'Bal',
  high: 'High',
};

export function probeGpuInfo(gl) {
  let gpu = '';
  let maxTexSize = 4096;
  if (!gl) return { gpu, maxTexSize };
  try {
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    if (ext) {
      const r = String(gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) || '');
      const v = String(gl.getParameter(ext.UNMASKED_VENDOR_WEBGL) || '');
      gpu = r || v;
    } else {
      gpu = String(gl.getParameter(gl.RENDERER) || '');
    }
  } catch (_) {
    gpu = '';
  }
  try {
    maxTexSize = Number(gl.getParameter(gl.MAX_TEXTURE_SIZE)) || 4096;
  } catch (_) {
    maxTexSize = 4096;
  }
  return { gpu, maxTexSize };
}

export function detectDevicePerformance({ gl = null, coarse = false } = {}) {
  const { gpu, maxTexSize } = probeGpuInfo(gl);
  const cores = Number(navigator.hardwareConcurrency) || 0;
  const mem = Number(navigator.deviceMemory) || 0; // Chromium-only (GB)
  const dpr = Number(window.devicePixelRatio) || 1;
  const saveData = Boolean(navigator.connection && navigator.connection.saveData);

  // Hard caps for clearly constrained environments
  if (gpu && SOFTWARE_GPU_RE.test(gpu)) {
    return { tier: 'performance', score: -4, reason: 'Software renderer detected', gpu };
  }
  if (maxTexSize < 4096) {
    return { tier: 'performance', score: -3, reason: 'Limited WebGL texture size', gpu };
  }

  let score = 0;
  const notes = [];

  if (gpu) {
    if (LOW_GPU_RE.test(gpu)) {
      score -= 2;
      notes.push('entry GPU');
    } else if (HIGH_GPU_RE.test(gpu)) {
      score += 2;
      notes.push('high-perf GPU');
    } else if (MID_GPU_RE.test(gpu)) {
      score += 1;
      notes.push('modern integrated/mobile GPU');
    }
  }

  if (cores > 0) {
    if (cores <= 2) { score -= 2; notes.push(`${cores} cores`); }
    else if (cores <= 4) { score -= 1; notes.push(`${cores} cores`); }
    else if (cores >= 8) { score += 1; notes.push(`${cores} cores`); }
  }

  if (mem > 0) {
    if (mem <= 2) { score -= 2; notes.push(`${mem}GB RAM`); }
    else if (mem <= 4) { score -= 1; notes.push(`${mem}GB RAM`); }
    else if (mem >= 8) { score += 1; notes.push(`${mem}GB RAM`); }
  }

  if (saveData) {
    score -= 1;
    notes.push('data saver');
  }

  if (coarse) {
    // Keep touch devices cooler and smoother unless GPU + specs are clearly flagship.
    score -= 1;
    if (dpr >= 3 && (!gpu || !HIGH_GPU_RE.test(gpu))) {
      score -= 1;
    }
    notes.push('touch device');
  }

  let tier = 'balanced';
  if (score <= -2) {
    tier = 'performance';
  } else if (score >= 2 && !coarse) {
    tier = 'high';
  } else if (score >= 3 && coarse) {
    // Flagship tablets/phones with strong GPU and >=8 cores/RAM
    tier = 'high';
  }

  return {
    tier,
    score,
    reason: notes.length ? notes.join(', ') : 'default profile',
    gpu,
  };
}
