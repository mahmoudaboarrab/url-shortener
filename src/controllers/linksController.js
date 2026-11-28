const generateCode = require('../utils/generateCode');

// In-memory storage for now: code -> { url, clicks, createdAt, lastVisitedAt }
// TODO: replace with SQLite later
const links = new Map();

// POST /api/links
exports.createLink = (req, res, next) => {
  // TODO: 1. read url from req.body
  // TODO: 2. validate it (new URL() in try/catch, allow only http/https)
  // TODO: 3. generate a unique code (retry on collision)
  // TODO: 4. save in the store and return { code, shortUrl }
  res.status(501).json({ error: 'Not implemented' });
};

// GET /:code
exports.redirectToOriginal = (req, res, next) => {
  // TODO: 1. find the link by req.params.code (404 if missing)
  // TODO: 2. increase clicks and set lastVisitedAt
  // TODO: 3. res.redirect(302, link.url)
  res.status(501).json({ error: 'Not implemented' });
};

// GET /api/links/:code/stats
exports.getStats = (req, res, next) => {
  // TODO: return clicks, createdAt, lastVisitedAt (404 if missing)
  res.status(501).json({ error: 'Not implemented' });
};

// GET /api/links
exports.listLinks = (req, res, next) => {
  // TODO: return all links as an array
  res.status(501).json({ error: 'Not implemented' });
};

// DELETE /api/links/:code
exports.deleteLink = (req, res, next) => {
  // TODO: delete the link (404 if missing)
  res.status(501).json({ error: 'Not implemented' });
};

// Exported so tests can reset the store
exports._links = links;
