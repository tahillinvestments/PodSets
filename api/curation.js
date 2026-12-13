import crypto from 'node:crypto';

const DEFAULT_OWNER = 'tahillinvestments';
const DEFAULT_REPO = 'PodSets';
const DEFAULT_BRANCH = 'main';
const DEFAULT_PATH = 'public/curation.json';

function getRepoConfig() {
  return {
    owner: process.env.GITHUB_OWNER || DEFAULT_OWNER,
    repo: process.env.GITHUB_REPO || DEFAULT_REPO,
    branch: process.env.GITHUB_BRANCH || DEFAULT_BRANCH,
    path: process.env.GITHUB_CURATION_PATH || DEFAULT_PATH,
    token: process.env.GITHUB_TOKEN || '',
    syncToken: process.env.AR_SYNC_TOKEN || '',
  };
}

function safeEqual(a, b) {
  const bufA = Buffer.from(String(a || ''));
  const bufB = Buffer.from(String(b || ''));
  if (bufA.length === 0 || bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}

function sanitizePick(item) {
  if (!item || typeof item.id !== 'string' || !item.id.trim()) return null;
  const out = {
    id: item.id.trim().slice(0, 64),
    title: String(item.title || '').slice(0, 240),
    author: String(item.author || '').slice(0, 120),
    bpm: Number.isFinite(Number(item.bpm)) ? Number(item.bpm) : 0,
    genre: String(item.genre || '').slice(0, 32),
    durationSeconds: Number.isFinite(Number(item.durationSeconds)) ? Number(item.durationSeconds) : 0,
  };
  return out;
}

function sanitizeBlocked(item) {
  if (typeof item === 'string' && item.trim()) {
    return { id: item.trim().slice(0, 64), title: '' };
  }
  if (!item || typeof item.id !== 'string' || !item.id.trim()) return null;
  return {
    id: item.id.trim().slice(0, 64),
    title: String(item.title || '').slice(0, 240),
  };
}

function formatCurationJson(picks, blocked) {
  const pickLines = picks.map((p) => JSON.stringify(p));
  const blockedLines = blocked.map((b) => JSON.stringify(b));
  const picksBlock = pickLines.length ? `[\n${pickLines.join(',\n')}\n]` : '[]';
  const blockedBlock = blockedLines.length ? `[\n${blockedLines.join(',\n')}\n]` : '[]';
  return `{"picks":${picksBlock},"blocked":${blockedBlock}}\n`;
}

function ghHeaders(token) {
  const h = {
    Accept: 'application/vnd.github+json',
    'User-Agent': 'PodSets-Studio05-AR-Sync',
    'X-GitHub-Api-Version': '2022-11-28',
  };
  if (token) h.Authorization = `Bearer ${token}`;
  return h;
}

async function fetchGitHubCuration(cfg) {
  const url = `https://api.github.com/repos/${encodeURIComponent(cfg.owner)}/${encodeURIComponent(cfg.repo)}/contents/${cfg.path}?ref=${encodeURIComponent(cfg.branch)}`;
  const res = await fetch(url, { headers: ghHeaders(cfg.token) });
  if (!res.ok) {
    const errText = await res.text().catch(() => '');
    throw new Error(`GitHub GET ${res.status}: ${errText.slice(0, 180)}`);
  }
  const meta = await res.json();
  const raw = Buffer.from(String(meta.content || '').replace(/\n/g, ''), 'base64').toString('utf8');
  const parsed = JSON.parse(raw || '{}');
  return {
    sha: meta.sha,
    picks: Array.isArray(parsed.picks) ? parsed.picks : [],
    blocked: Array.isArray(parsed.blocked) ? parsed.blocked : [],
  };
}

async function putGitHubCuration(cfg, picks, blocked, sha) {
  const url = `https://api.github.com/repos/${encodeURIComponent(cfg.owner)}/${encodeURIComponent(cfg.repo)}/contents/${cfg.path}`;
  const content = Buffer.from(formatCurationJson(picks, blocked), 'utf8').toString('base64');
  const message = `chore(ar): update global curation (${picks.length} picks, ${blocked.length} blocked)`;
  const res = await fetch(url, {
    method: 'PUT',
    headers: {
      ...ghHeaders(cfg.token),
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      message,
      content,
      sha,
      branch: cfg.branch,
    }),
  });
  return res;
}

export default async function handler(req, res) {
  const cfg = getRepoConfig();
  res.setHeader('Cache-Control', 'no-store');

  if (req.method === 'GET') {
    try {
      const data = await fetchGitHubCuration(cfg);
      return res.status(200).json({ picks: data.picks, blocked: data.blocked });
    } catch (err) {
      return res.status(502).json({ error: err.message || 'Failed to read curation from GitHub' });
    }
  }

  if (req.method === 'POST') {
    if (!cfg.syncToken) {
      return res.status(500).json({ error: 'AR_SYNC_TOKEN is not configured on the server.' });
    }
    if (!cfg.token) {
      return res.status(500).json({ error: 'GITHUB_TOKEN is not configured on the server.' });
    }

    const authHeader = String(req.headers.authorization || '');
    const bearer = authHeader.toLowerCase().startsWith('bearer ') ? authHeader.slice(7).trim() : '';
    const provided = String(req.headers['x-ar-token'] || bearer || '').trim();
    if (!safeEqual(provided, cfg.syncToken)) {
      return res.status(401).json({ error: 'Invalid A&R sync token.' });
    }

    let body = req.body;
    if (typeof body === 'string') {
      try {
        body = JSON.parse(body);
      } catch (_) {
        return res.status(400).json({ error: 'Invalid JSON body.' });
      }
    }
    if (!body || typeof body !== 'object') {
      return res.status(400).json({ error: 'Expected JSON object with picks and blocked arrays.' });
    }

    const rawPicks = Array.isArray(body.picks) ? body.picks : [];
    const rawBlocked = Array.isArray(body.blocked) ? body.blocked : [];

    const blockedMap = new Map();
    for (const b of rawBlocked.slice(0, 2000)) {
      const clean = sanitizeBlocked(b);
      if (clean && !blockedMap.has(clean.id)) blockedMap.set(clean.id, clean);
    }

    const pickIds = new Set();
    const picks = [];
    for (const p of rawPicks.slice(0, 1000)) {
      const clean = sanitizePick(p);
      if (!clean || blockedMap.has(clean.id) || pickIds.has(clean.id)) continue;
      pickIds.add(clean.id);
      picks.push(clean);
    }

    const blocked = [...blockedMap.values()];

    try {
      for (let attempt = 0; attempt < 2; attempt++) {
        const current = await fetchGitHubCuration(cfg);
        const putRes = await putGitHubCuration(cfg, picks, blocked, current.sha);
        if (putRes.ok) {
          const out = await putRes.json();
          return res.status(200).json({
            ok: true,
            commitSha: out?.commit?.sha || '',
            picksCount: picks.length,
            blockedCount: blocked.length,
          });
        }
        if (putRes.status === 409 && attempt === 0) {
          continue; // retry once on concurrent commit conflict
        }
        const errText = await putRes.text().catch(() => '');
        return res.status(502).json({ error: `GitHub PUT ${putRes.status}: ${errText.slice(0, 200)}` });
      }
    } catch (err) {
      return res.status(502).json({ error: err.message || 'Failed to commit curation to GitHub' });
    }
  }

  res.setHeader('Allow', 'GET, POST');
  return res.status(405).json({ error: 'Method not allowed' });
}
