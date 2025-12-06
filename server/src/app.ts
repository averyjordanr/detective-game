import express, { Request, Response, NextFunction } from 'express';
import cors from 'cors';
import rateLimit from 'express-rate-limit';

// Import routes
import authRoutes from './routes/auth.routes.js';
import caseRoutes from './routes/case.routes.js';
import sessionRoutes from './routes/session.routes.js';
import locationRoutes from './routes/location.routes.js';
import evidenceRoutes from './routes/evidence.routes.js';
import interrogationRoutes from './routes/interrogation.routes.js';
import notebookRoutes from './routes/notebook.routes.js';
import deductionRoutes from './routes/deduction.routes.js';
import accusationRoutes from './routes/accusation.routes.js';

// Import middleware
import { errorHandler } from './middleware/error.middleware.js';

export const app = express();

// ============================================================
// MIDDLEWARE
// ============================================================

// CORS
app.use(cors({
  origin: process.env.CORS_ORIGIN || 'http://localhost:3000',
  credentials: true,
}));

// Body parsing
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true }));

// Rate limiting
const limiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 100, // limit each IP to 100 requests per windowMs
  message: { error: 'Too many requests, please try again later.' },
});
app.use('/api/', limiter);

// ============================================================
// HEALTH CHECK
// ============================================================

app.get('/health', (req: Request, res: Response) => {
  res.json({
    status: 'ok',
    timestamp: new Date().toISOString(),
    version: '0.1.0'
  });
});

// ============================================================
// API ROUTES
// ============================================================

const API_PREFIX = '/api/v1';

app.use(`${API_PREFIX}/auth`, authRoutes);
app.use(`${API_PREFIX}/cases`, caseRoutes);
app.use(`${API_PREFIX}/sessions`, sessionRoutes);
app.use(`${API_PREFIX}/sessions`, locationRoutes);
app.use(`${API_PREFIX}/sessions`, evidenceRoutes);
app.use(`${API_PREFIX}/sessions`, interrogationRoutes);
app.use(`${API_PREFIX}/sessions`, notebookRoutes);
app.use(`${API_PREFIX}/sessions`, deductionRoutes);
app.use(`${API_PREFIX}/sessions`, accusationRoutes);

// ============================================================
// 404 HANDLER
// ============================================================

app.use((req: Request, res: Response) => {
  res.status(404).json({
    error: 'Not Found',
    path: req.path
  });
});

// ============================================================
// ERROR HANDLER
// ============================================================

app.use(errorHandler);
