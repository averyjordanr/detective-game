import { Router, Response, NextFunction } from 'express';
import { z } from 'zod';
import { prisma } from '../config/database.js';
import { AppError } from '../middleware/error.middleware.js';
import { authenticate, AuthenticatedRequest } from '../middleware/auth.middleware.js';
import { visitLocation, searchArea } from '../services/game-state.service.js';

const router = Router();

// ============================================================
// GET /sessions/:id/locations
// ============================================================
router.get('/:id/locations', authenticate, async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
  try {
    const session = await prisma.gameSession.findFirst({
      where: { id: req.params.id, userId: req.userId },
      include: { case: true },
    });

    if (!session) {
      throw new AppError(404, 'SESSION_NOT_FOUND', 'Session not found');
    }

    const gameState = session.gameState as any;
    const caseData = session.case.caseData as any;

    const discovered = caseData.locations
      .filter((loc: any) => gameState.locations[loc.id]?.discovered)
      .map((loc: any) => ({
        id: loc.id,
        name: loc.name,
        type: loc.type,
        visited: gameState.locations[loc.id]?.visited || false,
        hasNew: false, // TODO: Check for new info
      }));

    const locked = caseData.locations
      .filter((loc: any) => !gameState.locations[loc.id]?.discovered && loc.access.locked)
      .map((loc: any) => ({
        id: loc.id,
        hint: loc.access.unlockCondition || 'Discover more clues to unlock this location',
      }));

    res.json({ discovered, locked });
  } catch (error) {
    next(error);
  }
});

// ============================================================
// POST /sessions/:id/locations/:locId/visit
// ============================================================
router.post('/:id/locations/:locId/visit', authenticate, async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
  try {
    const session = await prisma.gameSession.findFirst({
      where: { id: req.params.id, userId: req.userId },
      include: { case: true },
    });

    if (!session) {
      throw new AppError(404, 'SESSION_NOT_FOUND', 'Session not found');
    }

    const result = visitLocation(
      session.gameState as any,
      session.case.caseData as any,
      req.params.locId
    );

    // Update game state
    await prisma.gameSession.update({
      where: { id: req.params.id },
      data: { gameState: result.gameState },
    });

    res.json(result.response);
  } catch (error) {
    next(error);
  }
});

// ============================================================
// POST /sessions/:id/locations/:locId/search
// ============================================================
router.post('/:id/locations/:locId/search', authenticate, async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
  try {
    const { areaId } = z.object({ areaId: z.string() }).parse(req.body);

    const session = await prisma.gameSession.findFirst({
      where: { id: req.params.id, userId: req.userId },
      include: { case: true },
    });

    if (!session) {
      throw new AppError(404, 'SESSION_NOT_FOUND', 'Session not found');
    }

    const result = searchArea(
      session.gameState as any,
      session.case.caseData as any,
      req.params.locId,
      areaId
    );

    // Update game state
    await prisma.gameSession.update({
      where: { id: req.params.id },
      data: { gameState: result.gameState },
    });

    res.json(result.response);
  } catch (error) {
    next(error);
  }
});

export default router;
