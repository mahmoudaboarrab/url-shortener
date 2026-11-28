const Link = require('../models/Link');
const generateCode = require('../utils/generateCode');

const MAX_RETRIES = 5;

function isValidHttpUrl(value) {
  if (typeof value !== 'string') return false;
  try {
    const parsed = new URL(value);
    return parsed.protocol === 'http:' || parsed.protocol === 'https:';
  } catch {
    return false;
  }
}

function buildShortUrl(req, code) {
  const base = process.env.BASE_URL || `${req.protocol}://${req.get('host')}`;
  return `${base}/${code}`;
}

// POST /api/links
exports.createLink = async (req, res, next) => {
  try {
    const url = req.body && req.body.url;
    if (!isValidHttpUrl(url)) {
      return res.status(400).json({ error: 'A valid http/https url is required' });
    }

    for (let i = 0; i < MAX_RETRIES; i++) {
      const code = generateCode();
      try {
        await Link.create({ code, url });
        return res.status(201).json({ code, shortUrl: buildShortUrl(req, code) });
      } catch (err) {
        if (err.code !== 11000) throw err;
      }
    }
    return res.status(500).json({ error: 'Could not generate a unique code, try again' });
  } catch (err) {
    next(err);
  }
};

// GET /:code
exports.redirectToOriginal = async (req, res, next) => {
  try {
    const link = await Link.findOneAndUpdate(
      { code: req.params.code },
      { $inc: { clicks: 1 }, $set: { lastVisitedAt: new Date() } },
      { new: true }
    );
    if (!link) return res.status(404).json({ error: 'Link not found' });
    return res.redirect(302, link.url);
  } catch (err) {
    next(err);
  }
};

// GET /api/links/:code/stats
exports.getStats = async (req, res, next) => {
  try {
    const link = await Link.findOne({ code: req.params.code }).lean();
    if (!link) return res.status(404).json({ error: 'Link not found' });
    const { clicks, createdAt, lastVisitedAt } = link;
    return res.json({ clicks, createdAt, lastVisitedAt });
  } catch (err) {
    next(err);
  }
};

// GET /api/links
exports.listLinks = async (req, res, next) => {
  try {
    const links = await Link.find().sort({ createdAt: -1 }).lean();
    return res.json(
      links.map((l) => ({
        code: l.code,
        shortUrl: buildShortUrl(req, l.code),
        url: l.url,
        clicks: l.clicks,
        createdAt: l.createdAt,
        lastVisitedAt: l.lastVisitedAt,
      }))
    );
  } catch (err) {
    next(err);
  }
};

// DELETE /api/links/:code
exports.deleteLink = async (req, res, next) => {
  try {
    const deleted = await Link.findOneAndDelete({ code: req.params.code });
    if (!deleted) return res.status(404).json({ error: 'Link not found' });
    return res.status(204).send();
  } catch (err) {
    next(err);
  }
};