import 'dotenv/config';
import mongoose from 'mongoose';
import { createApp } from './app.js';

const port = Number(process.env.PORT || 4000);
const uri = process.env.MONGODB_URI;
if (!uri) { console.error('MONGODB_URI is required. Copy server/.env.example to server/.env and configure it.'); process.exit(1); }
try {
  await mongoose.connect(uri, { serverSelectionTimeoutMS: 5000 });
  console.log('MongoDB connected');
  createApp().listen(port, () => console.log(`BugNest API listening at http://localhost:${port}`));
} catch (error) { console.error(`Could not connect to MongoDB: ${error.message}`); process.exit(1); }
