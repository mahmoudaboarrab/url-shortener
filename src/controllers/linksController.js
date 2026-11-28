const Link = require('../models/Link');
const generateCode = require('../utils/generateCode');
const asyncHandler = require('../utils/asyncHandler');

// Codes that would clash with our own routes
const RESERVED_CODES = new Set(['api', 'health']);
// Letters, digits, "-" and "_" only, 3 to 32 chars
const CODE_REGEX = /^[A-Za-z0-9_-]{3,32}$/;
const MAX_URL_LENGTH = 2048;
const MAX_CODE_ATTEMPTS = 5;

function httpError(status, message) {
  const err = new Error(message);
  err.status = status;
  return err;
}

// Returns the normalized URL string, or null if it is not a valid http/https URL
function parseUrl(value) {
  if (typeof value !== 'string') return null;
  const trimmed = value.trim();
  if (!trimmed || trimmed.length > MAX_URL_LENGTH) return null;

  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') return null;
    return parsed.href;
  } catch {
    return null;
  }
}

function buildShortUrl(req, code) {
  const base = process.env.BASE_URL || `${req.protocol}://${req.get('host')}`;
  return `${base.replace(/\/+$/, '')}/${code}`;
}

function toPublic(link, req) {
  return {
    code: link.code,
    url: link.url,
    shortUrl: buildShortUrl(req, link.code),
    clicks: link.clicks,
    createdAt: link.createdAt,
    lastVisitedAt: link.lastVisitedAt,
  };
}

// POST /api/links   body: { url, alias? }
exports.createLink = asyncHandler(async (req, res) => {
  const url = parseUrl(req.body && req.body.url);
  if (!url) {
    throw httpError(400, 'A valid http or https "url" is required');
  }

  const alias = req.body.alias;

  // Custom alias: the user picks the code
  if (alias !== undefined && alias !== null && alias !== '') {
    if (typeof alias !== 'string' || !CODE_REGEX.test(alias)) {
      throw httpError(400, 'alias must be 3-32 chars: letters, digits, "-" or "_"');
    }
    if (RESERVED_CODES.has(alias.toLowerCase())) {
      throw httpError(400, 'This alias is reserved');
    }

    try {
      const link = await Link.create({ code: alias, url });
      return res.status(201).json(toPublic(link, req));
    } catch (err) {
      if (err.code === 11000) throw httpError(409, 'This alias is already taken');
      throw err;
    }
  }

  // Random code: retry on collision. The unique index is the real protection,
  // so we try to insert and handle the duplicate-key error (no race condition).
  for (let attempt = 0; attempt < MAX_CODE_ATTEMPTS; attempt++) {
    const code = generateCode();
    if (RESERVED_CODES.has(code.toLowerCase())) continue;

    try {
      const link = await Link.create({ code, url });
      return res.status(201).json(toPublic(link, req));
    } catch (err) {
      if (err.code === 11000) continue; // collision, try another code
      throw err;
    }
  }

  throw httpError(500, 'Could not generate a unique code, please try again');
});

// GET /:code
exports.redirectToOriginal = asyncHandler(async (req, res) => {
  const { code } = req.params;

  // Skip the DB for things like /favicon.ico
  if (!CODE_REGEX.test(code)) {
    throw httpError(404, 'Link not found');
  }

  // Finds the link and increases the counter in a single atomic operation
  const link = await Link.findOneAndUpdate(
    { code },
    { $inc: { clicks: 1 }, $set: { lastVisitedAt: new Date() } }
  ).lean();

  if (!link) throw httpError(404, 'Link not found');

  // 302 (temporary) so browsers do not cache the redirect and we keep counting
  res.redirect(302, link.url);
});

// GET /api/links/:code/stats
exports.getStats = asyncHandler(async (req, res) => {
  const link = await Link.findOne({ code: req.params.code }).lean();
  if (!link) throw httpError(404, 'Link not found');

  res.json(toPublic(link, req));
});

// GET /api/links?page=1&limit=20
exports.listLinks = asyncHandler(async (req, res) => {
  const page = Math.max(parseInt(req.query.page, 10) || 1, 1);
  const limit = Math.min(Math.max(parseInt(req.query.limit, 10) || 20, 1), 100);

  const [links, total] = await Promise.all([
    Link.find()
      .sort({ createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(limit)
      .lean(),
    Link.countDocuments(),
  ]);

  res.json({
    page,
    limit,
    total,
    data: links.map((link) => toPublic(link, req)),
  });
});

// DELETE /api/links/:code
exports.deleteLink = asyncHandler(async (req, res) => {
  const link = await Link.findOneAndDelete({ code: req.params.code });
  if (!link) throw httpError(404, 'Link not found');

  res.status(204).send();
});
