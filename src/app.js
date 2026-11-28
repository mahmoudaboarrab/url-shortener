const express = require('express');
const helmet = require('helmet');
const cors = require('cors');

const linksRouter = require('./routes/links');
const { redirectToOriginal } = require('./controllers/linksController');
const { notFound, errorHandler } = require('./middleware/errorHandler');

const app = express();

// Global middleware
app.use(helmet());
app.use(cors());
app.use(express.json());

// Health check
app.get('/health', (req, res) => {
  res.json({ status: 'ok' });
});

// API routes
app.use('/api/links', linksRouter);

// Redirect route (must come AFTER /api and /health)
app.get('/:code', redirectToOriginal);

// Error handling (must be last)
app.use(notFound);
app.use(errorHandler);

module.exports = app;
