exports.notFound = (req, res, next) => {
  res.status(404).json({ error: 'Route not found' });
};

// eslint-disable-next-line no-unused-vars
exports.errorHandler = (err, req, res, next) => {
  let status = err.status || err.statusCode || 500;
  let message = err.message;

  // MongoDB duplicate key (unique index violated)
  if (err.code === 11000) {
    status = 409;
    message = 'Duplicate value';
  }

  // Mongoose schema validation failed
  if (err.name === 'ValidationError') {
    status = 400;
  }

  if (status >= 500) {
    console.error(err);
    message = 'Internal server error';
  }

  res.status(status).json({ error: message });
};
