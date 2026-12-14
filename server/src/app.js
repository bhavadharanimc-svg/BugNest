import express from 'express';
import cors from 'cors';
import mongoose from 'mongoose';
import { createIssueRouter } from './routes/issues.js';

export function createApp({ IssueModel } = {}) {
  const app = express();
  app.use(cors({ origin: [process.env.CLIENT_ORIGIN || 'http://localhost:5173', 'http://127.0.0.1:5173'] }));
  app.use(express.json({ limit: '32kb' }));
  app.get('/api/health', (_req, res) => res.json({ status: 'ok', database: mongoose.connection.readyState === 1 ? 'connected' : 'disconnected' }));
  app.use('/api/issues', createIssueRouter(IssueModel));
  app.use((_req, res) => res.status(404).json({ error: 'Route not found.' }));
  app.use((error, _req, res, _next) => {
    if (error instanceof SyntaxError && 'body' in error) return res.status(400).json({ error: 'Request body contains invalid JSON.' });
    if (error.name === 'ValidationError') return res.status(422).json({ error: 'Database validation failed.', details: Object.fromEntries(Object.entries(error.errors).map(([key, item]) => [key, item.message])) });
    if (error.name === 'CastError') return res.status(400).json({ error: 'Invalid value supplied.' });
    console.error(error);
    return res.status(500).json({ error: 'Something went wrong. Please try again.' });
  });
  return app;
}
