import express from 'express';
import cors from 'cors';
import path from 'node:path';
import fs from 'node:fs';
import { env } from './config/env.ts';
import api from './routes/index.ts';
import { errorHandler } from './middlewares/error.middleware.ts';
const app = express();
app.use(cors({ origin: env.corsOrigin }), express.json());
app.get('/health', (_q, res) => void res.json({ ok: true }));
app.use('/api', api);
// Optional single-service deploy: serve the built React app if present.
const dist = path.resolve('../frontend/dist');
if (fs.existsSync(dist)) { app.use(express.static(dist)); app.get('/{*splat}', (_q, res) => res.sendFile(path.join(dist, 'index.html'))); }
app.use(errorHandler);
export default app;
