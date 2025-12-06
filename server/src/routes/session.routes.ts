import { Router, Response, NextFunction } from 'express';
import { prisma } from '../config/database.js';
import { AppError } from '../middleware/error.middleware.js';
import { authenticate, AuthenticatedRequest } from '../middleware/auth.middleware.js';

const router = Router();

// ============================================================
// GET /sessions - List user's sessions
// ============================================================
router.get('/', authenticate, async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
  try {
    const sessions = await prisma.gameSession.findMany({
      where: { userId: req.userId },
      orderBy: { startedAt: 'desc' },
      include: {
        case: {
          select: {
            title: true,
            difficulty: true,
            crimeType: true,
            era: true,
          },
        },
      },
    });

    res.json({
      sessions: sessions.map(s => ({
        id: s.id,
        caseId: s.caseId,
        caseTitle: s.case.title,
        difficulty: s.case.difficulty,
        crimeType: s.case.crimeType,
        era: s.case.era,
        status: s.status,
        startedAt: s.startedAt,
        completedAt: s.completedAt,
        verdict: s.verdict,
        ratingPercent: s.ratingPercent,
      })),
    });
  } catch (error) {
    next(error);
  }
});

// ============================================================
// GET /sessions/:id - Get session state
// ============================================================
router.get('/:id', authenticate, async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
  try {
    const session = await prisma.gameSession.findFirst({
      where: {
        id: req.params.id,
        userId: req.userId,
      },
      include: {
        case: true,
      },
    });

    if (!session) {
      throw new AppError(404, 'SESSION_NOT_FOUND', 'Session not found');
    }

    res.json({
      gameState: session.gameState,
      caseData: session.case.caseData,
    });
  } catch (error) {
    next(error);
  }
});

// ============================================================
// PUT /sessions/:id - Update session state
// ============================================================
router.put('/:id', authenticate, async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
  try {
    const session = await prisma.gameSession.findFirst({
      where: {
        id: req.params.id,
        userId: req.userId,
      },
    });

    if (!session) {
      throw new AppError(404, 'SESSION_NOT_FOUND', 'Session not found');
    }

    if (session.status !== 'active') {
      throw new AppError(400, 'SESSION_COMPLETE', 'Session is already complete');
    }

    const updatedSession = await prisma.gameSession.update({
      where: { id: req.params.id },
      data: {
        gameState: req.body.gameState,
        updatedAt: new Date(),
      },
    });

    res.json({ success: true, gameState: updatedSession.gameState });
  } catch (error) {
    next(error);
  }
});

// ============================================================
// POST /sessions/:id/save - Save progress
// ============================================================
router.post('/:id/save', authenticate, async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
  try {
    const session = await prisma.gameSession.findFirst({
      where: {
        id: req.params.id,
        userId: req.userId,
      },
    });

    if (!session) {
      throw new AppError(404, 'SESSION_NOT_FOUND', 'Session not found');
    }

    await prisma.gameSession.update({
      where: { id: req.params.id },
      data: {
        gameState: req.body.gameState || session.gameState,
        updatedAt: new Date(),
      },
    });

    res.json({ success: true, message: 'Progress saved' });
  } catch (error) {
    next(error);
  }
});

// ============================================================
// DELETE /sessions/:id - Abandon session
// ============================================================
router.delete('/:id', authenticate, async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
  try {
    const session = await prisma.gameSession.findFirst({
      where: {
        id: req.params.id,
        userId: req.userId,
      },
    });

    if (!session) {
      throw new AppError(404, 'SESSION_NOT_FOUND', 'Session not found');
    }

    await prisma.gameSession.update({
      where: { id: req.params.id },
      data: {
        status: 'abandoned',
        completedAt: new Date(),
      },
    });

    res.json({ success: true, message: 'Session abandoned' });
  } catch (error) {
    next(error);
  }
});

export default router;
