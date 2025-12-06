import { Router, Request, Response, NextFunction } from 'express';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { z } from 'zod';
import { prisma } from '../config/database.js';
import { AppError } from '../middleware/error.middleware.js';
import { authenticate, AuthenticatedRequest } from '../middleware/auth.middleware.js';

const router = Router();

// Validation schemas
const registerSchema = z.object({
  email: z.string().email(),
  password: z.string().min(8),
  username: z.string().min(2).max(50),
});

const loginSchema = z.object({
  email: z.string().email(),
  password: z.string(),
});

// ============================================================
// POST /auth/register
// ============================================================
router.post('/register', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { email, password, username } = registerSchema.parse(req.body);

    // Check if user exists
    const existingUser = await prisma.user.findUnique({ where: { email } });
    if (existingUser) {
      throw new AppError(400, 'EMAIL_EXISTS', 'Email already registered');
    }

    // Hash password
    const passwordHash = await bcrypt.hash(password, 12);

    // Create user
    const user = await prisma.user.create({
      data: {
        email,
        username,
        passwordHash,
      },
    }) as any;

    // Create user stats
    await prisma.userStats.create({
      data: { userId: user.id },
    });

    // Generate token
    const token = jwt.sign(
      { userId: user.id, email: user.email },
      process.env.JWT_SECRET!,
      { expiresIn: process.env.JWT_EXPIRES_IN || '7d' }
    );

    res.status(201).json({
      user: {
        id: user.id,
        email: user.email,
        username: user.username,
      },
      token,
      expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString(),
    });
  } catch (error) {
    next(error);
  }
});

// ============================================================
// POST /auth/login
// ============================================================
router.post('/login', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { email, password } = loginSchema.parse(req.body);

    // Find user
    const user = await prisma.user.findUnique({ where: { email } });
    if (!user) {
      throw new AppError(401, 'INVALID_CREDENTIALS', 'Invalid email or password');
    }

    // Verify password (database returns password_hash)
    const validPassword = await bcrypt.compare(password, (user as any).password_hash);
    if (!validPassword) {
      throw new AppError(401, 'INVALID_CREDENTIALS', 'Invalid email or password');
    }

    // Generate token
    const token = jwt.sign(
      { userId: user.id, email: user.email },
      process.env.JWT_SECRET!,
      { expiresIn: process.env.JWT_EXPIRES_IN || '7d' }
    );

    res.json({
      user: {
        id: user.id,
        email: user.email,
        username: (user as any).username,
      },
      token,
      expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString(),
    });
  } catch (error) {
    next(error);
  }
});

// ============================================================
// GET /auth/me
// ============================================================
router.get('/me', authenticate, async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
  try {
    const user = await prisma.user.findUnique({
      where: { id: req.userId },
    }) as any;

    if (!user) {
      throw new AppError(404, 'USER_NOT_FOUND', 'User not found');
    }

    const stats = await prisma.userStats.findUnique({
      where: { userId: req.userId! },
    }) as any;

    res.json({
      user: {
        id: user.id,
        email: user.email,
        username: user.username,
      },
      stats: stats ? {
        casesCompleted: stats.cases_completed || 0,
        casesSolved: stats.cases_solved || 0,
        totalPlaytime: stats.total_playtime || 0,
        highestRank: stats.highest_rank || null,
      } : null
    });
  } catch (error) {
    next(error);
  }
});

// ============================================================
// POST /auth/logout
// ============================================================
router.post('/logout', authenticate, (req: Request, res: Response) => {
  // In a real app, you might want to invalidate the token
  // For now, just return success (client will delete token)
  res.json({ success: true, message: 'Logged out successfully' });
});

export default router;
