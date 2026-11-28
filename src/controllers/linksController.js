const generateCode = require("../utils/generateCode");

// In-memory storage for now: code -> { url, clicks, createdAt, lastVisitedAt }
// TODO: replace with SQLite later
const links = new Map();

const MAX_RETRIES = 5;

function isValidHttpUrl(value) {
  if (typeof value !== "string") return false;
  try {
    const parsed = new URL(value);
    return parsed.protocol === "http:" || parsed.protocol === "https:";
  } catch {
    return null;
  }
}

function buildShortUrl(req, code) {
  return `${req.protocol}://${req.get("host")}/${code}`;
}

// POST /api/links
exports.createLink = (req, res, next) => {
  try {
    const url = req.body && req.body.url;

    if (!isValidHttpUrl(url)) {
      return res
        .status(400)
        .json({ error: "A valid http/https url is required" });
    }

    let code;
    let attempts = 0;
    do {
      code = generateCode();
      attempts++;
    } while (links.has(code) && attempts < MAX_RETRIES);

    if (links.has(code)) {
      return res
        .status(500)
        .json({ error: "Could not generate a unique code, try again" });
    }

    links.set(code, {
      url,
      clicks: 0,
      createdAt: new Date().toISOString(),
      lastVisitedAt: null,
    });

    return res.status(201).json({ code, shortUrl: buildShortUrl(req, code) });
  } catch (err) {
    next(err);
  }

  throw httpError(500, 'Could not generate a unique code, please try again');
});

// GET /:code
exports.redirectToOriginal = (req, res, next) => {
  try {
    const link = links.get(req.params.code);
    if (!link) {
      return res.status(404).json({ error: "Link not found" });
    }

    link.clicks += 1;
    link.lastVisitedAt = new Date().toISOString();

    return res.redirect(302, link.url);
  } catch (err) {
    next(err);
  }
};

// GET /api/links/:code/stats
exports.getStats = (req, res, next) => {
  try {
    const link = links.get(req.params.code);
    if (!link) {
      return res.status(404).json({ error: "Link not found" });
    }

    const { clicks, createdAt, lastVisitedAt } = link;
    return res.json({ clicks, createdAt, lastVisitedAt });
  } catch (err) {
    next(err);
  }
};

// GET /api/links
exports.listLinks = (req, res, next) => {
  try {
    const all = Array.from(links.entries()).map(([code, link]) => ({
      code,
      shortUrl: buildShortUrl(req, code),
      ...link,
    }));
    return res.json(all);
  } catch (err) {
    next(err);
  }
};

// DELETE /api/links/:code
exports.deleteLink = (req, res, next) => {
  try {
    const existed = links.delete(req.params.code);
    if (!existed) {
      return res.status(404).json({ error: "Link not found" });
    }
    return res.status(204).send();
  } catch (err) {
    next(err);
  }
};

// Exported so tests can reset the store
exports._links = links;
