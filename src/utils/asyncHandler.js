// Wraps an async route handler so rejected promises go to the error middleware.
// Works on both Express 4 and Express 5.
module.exports = (fn) => (req, res, next) =>
  Promise.resolve(fn(req, res, next)).catch(next);
