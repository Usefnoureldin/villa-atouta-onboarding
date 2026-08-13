// Shared state for the Villa Atouta onboarding checklist.
//
// The checklist used to keep progress in localStorage, which is per-browser: nothing
// one person set was ever visible to anyone else. This stores the single shared copy
// in a private Vercel Blob, so every PC that opens the link sees the same assignments.
//
// GET  /api/state -> { ok, state, updatedAt, rev }
// POST /api/state -> { ok, updatedAt, rev }   body: { state, rev? }
//
// Concurrency is last-write-wins, guarded by a revision number: a POST carrying a stale
// rev is rejected with 409 so a second editor cannot silently clobber the first.

import { put, get } from '@vercel/blob';

const PATHNAME = 'onboarding-state.json';
const EMPTY = { state: {}, updatedAt: null, rev: 0 };

async function readState() {
  // Private blobs are not readable over a plain URL fetch - they need an
  // authenticated read. useCache:false so a save is visible to the next reader
  // immediately rather than after a CDN TTL.
  let result;
  try {
    result = await get(PATHNAME, { access: 'private', useCache: false });
  } catch (err) {
    if (err && err.name === 'BlobNotFoundError') return EMPTY;
    throw err;
  }

  if (!result || result.statusCode !== 200 || !result.stream) return EMPTY;

  const body = await new Response(result.stream).json();
  return {
    state: body.state || {},
    updatedAt: body.updatedAt || null,
    rev: typeof body.rev === 'number' ? body.rev : 0
  };
}

async function writeState(state, rev) {
  const payload = { state, updatedAt: new Date().toISOString(), rev };
  await put(PATHNAME, JSON.stringify(payload), {
    access: 'private',
    contentType: 'application/json',
    allowOverwrite: true,
    cacheControlMaxAge: 0
  });
  return payload;
}

export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store, max-age=0');

  try {
    if (req.method === 'GET') {
      const current = await readState();
      return res.status(200).json({ ok: true, ...current });
    }

    if (req.method === 'POST') {
      const body =
        typeof req.body === 'string' ? JSON.parse(req.body || '{}') : req.body || {};

      if (!body.state || typeof body.state !== 'object') {
        return res.status(400).json({ ok: false, error: 'Expected a "state" object.' });
      }

      const current = await readState();

      // Reject a write built on an out-of-date copy rather than overwriting a
      // colleague's edits. The client refetches and retries.
      if (typeof body.rev === 'number' && body.rev !== current.rev) {
        return res.status(409).json({
          ok: false,
          error: 'stale',
          state: current.state,
          updatedAt: current.updatedAt,
          rev: current.rev
        });
      }

      const saved = await writeState(body.state, current.rev + 1);
      return res.status(200).json({ ok: true, updatedAt: saved.updatedAt, rev: saved.rev });
    }

    res.setHeader('Allow', 'GET, POST');
    return res.status(405).json({ ok: false, error: 'Method not allowed' });
  } catch (err) {
    return res.status(500).json({ ok: false, error: String((err && err.message) || err) });
  }
}
