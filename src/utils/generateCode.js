const crypto = require('crypto');

// Returns a random URL-safe code, e.g. "aB3xK9"
module.exports = function generateCode(length = 6) {
  return crypto.randomBytes(length).toString('base64url').slice(0, length);
};
