import { Router, Response, NextFunction } from 'express';
import { z } from 'zod';
import { prisma } from '../config/database.js';
import { AppError } from '../middleware/error.middleware.js';
import { authenticate, AuthenticatedRequest } from '../middleware/auth.middleware.js';
import { getAIAdapter } from '../ai/index.js';

const router = Router();

// ============================================================
// GET /sessions/:id/accusation
// ============================================================
router.get('/:id/accusation', authenticate, async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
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

    const suspects = caseData.characters
      .filter((c: any) => !c.isWitness)
      .map((c: any) => ({ id: c.id, name: c.name }));

    // Get available motives from discovered evidence
    const motiveEvidence = Object.keys(gameState.notebook.evidence).filter(evId => {
      const ev = caseData.evidence.find((e: any) => e.id === evId);
      return ev?.proves === 'motive';
    });

    const methodEvidence = Object.keys(gameState.notebook.evidence).filter(evId => {
      const ev = caseData.evidence.find((e: any) => e.id === evId);
      return ev?.proves === 'method';
    });

    res.json({
      draft: gameState.accusationDraft,
      availableSuspects: suspects,
      availableMotives: [
        { type: 'financial', hasEvidence: motiveEvidence.length > 0 },
        { type: 'revenge', hasEvidence: false },
        { type: 'passion', hasEvidence: false },
        { type: 'cover_up', hasEvidence: motiveEvidence.length > 0 },
      ],
      availableMethods: [
        { type: 'poisoning', hasEvidence: methodEvidence.length > 0 },
        { type: 'stabbing', hasEvidence: false },
        { type: 'shooting', hasEvidence: false },
      ],
    });
  } catch (error) {
    next(error);
  }
});

// ============================================================
// PUT /sessions/:id/accusation
// ============================================================
router.put('/:id/accusation', authenticate, async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
  try {
    const updateSchema = z.object({
      accusedId: z.string().optional(),
      motive: z.object({
        type: z.string(),
        evidence: z.array(z.string()),
      }).optional(),
      method: z.object({
        type: z.string(),
        evidence: z.array(z.string()),
      }).optional(),
      identityEvidence: z.array(z.string()).optional(),
      opportunityEvidence: z.array(z.string()).optional(),
    });

    const update = updateSchema.parse(req.body);

    const session = await prisma.gameSession.findFirst({
      where: { id: req.params.id, userId: req.userId },
      include: { case: true },
    });

    if (!session) {
      throw new AppError(404, 'SESSION_NOT_FOUND', 'Session not found');
    }

    const gameState = session.gameState as any;
    const draft = gameState.accusationDraft;

    // Update draft
    if (update.accusedId !== undefined) draft.accusedId = update.accusedId;
    if (update.motive) {
      draft.motive.selected = update.motive.type;
      draft.motive.evidence = update.motive.evidence;
    }
    if (update.method) {
      draft.method.selected = update.method.type;
      draft.method.evidence = update.method.evidence;
    }
    if (update.identityEvidence) draft.identity.evidence = update.identityEvidence;
    if (update.opportunityEvidence) draft.opportunity.evidence = update.opportunityEvidence;

    // Calculate strength
    let strength = 0;
    const weaknesses: string[] = [];

    if (draft.accusedId) strength += 20;
    else weaknesses.push('No suspect selected');

    if (draft.identity.evidence.length >= 2) {
      draft.identity.status = 'sufficient';
      strength += 20;
    } else if (draft.identity.evidence.length >= 1) {
      draft.identity.status = 'partial';
      strength += 10;
      weaknesses.push('Need more evidence for identity');
    } else {
      draft.identity.status = 'insufficient';
      weaknesses.push('No evidence linking suspect to crime');
    }

    if (draft.motive.evidence.length >= 1 && draft.motive.selected) {
      draft.motive.status = 'sufficient';
      strength += 20;
    } else {
      draft.motive.status = 'insufficient';
      weaknesses.push('Motive not established');
    }

    if (draft.method.evidence.length >= 2 && draft.method.selected) {
      draft.method.status = 'sufficient';
      strength += 20;
    } else if (draft.method.evidence.length >= 1) {
      draft.method.status = 'partial';
      strength += 10;
      weaknesses.push('Method evidence incomplete');
    } else {
      draft.method.status = 'insufficient';
      weaknesses.push('Method not proven');
    }

    if (draft.opportunity.evidence.length >= 1) {
      draft.opportunity.status = 'sufficient';
      draft.opportunity.alibiDisproven = true;
      strength += 20;
    } else {
      draft.opportunity.status = 'insufficient';
      weaknesses.push('Alibi not disproven');
    }

    draft.overallStrength = strength;
    draft.weaknesses = weaknesses;
    draft.readyToPresent = strength >= 70;

    await prisma.gameSession.update({
      where: { id: req.params.id },
      data: { gameState },
    });

    res.json({ draft });
  } catch (error) {
    next(error);
  }
});

// ============================================================
// POST /sessions/:id/accusation/submit
// ============================================================
router.post('/:id/accusation/submit', authenticate, async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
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
    const draft = gameState.accusationDraft;

    if (!draft.accusedId) {
      throw new AppError(400, 'NO_ACCUSED', 'You must select a suspect to accuse');
    }

    // Use AI to evaluate the accusation
    const aiAdapter = getAIAdapter();
    const result = await aiAdapter.evaluateAccusation({
      caseData,
      solution: caseData.solution,
      accusation: {
        accusedId: draft.accusedId,
        motive: { type: draft.motive.selected, evidence: draft.motive.evidence },
        method: { type: draft.method.selected, evidence: draft.method.evidence },
        opportunity: { evidence: draft.opportunity.evidence },
      },
    });

    // Calculate playtime
    const startedAt = new Date(gameState.startedAt);
    const playtime = Math.floor((Date.now() - startedAt.getTime()) / 1000);

    // Update session as completed
    await prisma.gameSession.update({
      where: { id: req.params.id },
      data: {
        status: 'completed',
        completedAt: new Date(),
        verdict: result.verdict,
        ratingPercent: result.totalScore,
        ratingRank: result.rank,
        gameState,
      },
    });

    // Update user stats
    await prisma.userStats.update({
      where: { userId: req.userId },
      data: {
        casesCompleted: { increment: 1 },
        casesSolved: result.verdict === 'conviction' ? { increment: 1 } : undefined,
      },
    });

    res.json({
      result,
      caseComplete: true,
      finalRating: {
        score: result.totalScore,
        rank: result.rank,
        playtime,
      },
    });
  } catch (error) {
    next(error);
  }
});

export default router;
