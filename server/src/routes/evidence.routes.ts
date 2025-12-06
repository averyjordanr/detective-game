import { Router, Response, NextFunction } from 'express';
import { prisma } from '../config/database.js';
import { AppError } from '../middleware/error.middleware.js';
import { authenticate, AuthenticatedRequest } from '../middleware/auth.middleware.js';

const router = Router();

// ============================================================
// GET /sessions/:id/evidence
// ============================================================
router.get('/:id/evidence', authenticate, async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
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
    const notebook = gameState.notebook;

    const collected = Object.entries(notebook.evidence).map(([id, instance]: [string, any]) => {
      const evidenceDef = caseData.evidence.find((e: any) => e.id === id);
      return {
        id,
        name: evidenceDef?.name || 'Unknown',
        type: evidenceDef?.type || 'unknown',
        state: instance.state,
        location: instance.location,
        proves: evidenceDef?.proves || null,
        strength: evidenceDef?.strength || 'unknown',
      };
    });

    res.json({ collected });
  } catch (error) {
    next(error);
  }
});

// ============================================================
// POST /sessions/:id/evidence/:evId/examine
// ============================================================
router.post('/:id/evidence/:evId/examine', authenticate, async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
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
    const evidenceId = req.params.evId;

    // Find evidence definition
    const evidenceDef = caseData.evidence.find((e: any) => e.id === evidenceId);
    if (!evidenceDef) {
      throw new AppError(404, 'EVIDENCE_NOT_FOUND', 'Evidence not found');
    }

    // Check if player has this evidence
    if (!gameState.notebook.evidence[evidenceId]) {
      throw new AppError(400, 'EVIDENCE_NOT_COLLECTED', 'You have not collected this evidence');
    }

    // Update evidence state
    const currentState = gameState.notebook.evidence[evidenceId].state;
    if (currentState === 'found') {
      gameState.notebook.evidence[evidenceId].state = 'examined';
    }

    await prisma.gameSession.update({
      where: { id: req.params.id },
      data: { gameState },
    });

    res.json({
      evidenceId,
      name: evidenceDef.name,
      description: evidenceDef.descriptions.examined || evidenceDef.descriptions.found,
      newState: gameState.notebook.evidence[evidenceId].state,
    });
  } catch (error) {
    next(error);
  }
});

// ============================================================
// POST /sessions/:id/evidence/:evId/analyze
// ============================================================
router.post('/:id/evidence/:evId/analyze', authenticate, async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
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
    const evidenceId = req.params.evId;

    const evidenceDef = caseData.evidence.find((e: any) => e.id === evidenceId);
    if (!evidenceDef) {
      throw new AppError(404, 'EVIDENCE_NOT_FOUND', 'Evidence not found');
    }

    if (!gameState.notebook.evidence[evidenceId]) {
      throw new AppError(400, 'EVIDENCE_NOT_COLLECTED', 'You have not collected this evidence');
    }

    // Check if evidence can be analyzed
    if (!evidenceDef.descriptions.analyzed) {
      throw new AppError(400, 'CANNOT_ANALYZE', 'This evidence cannot be analyzed further');
    }

    // Update evidence state
    gameState.notebook.evidence[evidenceId].state = 'analyzed';

    await prisma.gameSession.update({
      where: { id: req.params.id },
      data: { gameState },
    });

    res.json({
      evidenceId,
      labResults: evidenceDef.descriptions.analyzed,
      newState: 'analyzed',
    });
  } catch (error) {
    next(error);
  }
});

export default router;
