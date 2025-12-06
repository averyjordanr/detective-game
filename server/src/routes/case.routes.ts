import { Router, Response, NextFunction } from 'express';
import { z } from 'zod';
import { v4 as uuidv4 } from 'uuid';
import { prisma } from '../config/database.js';
import { AppError } from '../middleware/error.middleware.js';
import { authenticate, AuthenticatedRequest } from '../middleware/auth.middleware.js';
import { generateCase } from '../services/case-generator.service.js';
import { createInitialGameState } from '../services/game-state.service.js';

const router = Router();

// Validation schemas
const generateCaseSchema = z.object({
  difficulty: z.enum(['easy', 'medium', 'hard', 'expert']),
  crimeType: z.enum(['murder', 'theft', 'fraud', 'kidnapping', 'any']),
  era: z.enum(['modern', 'noir', 'victorian', 'prohibition', 'cold_war']),
  duration: z.enum(['quick', 'standard', 'long']).optional(),
});

// ============================================================
// POST /cases/generate
// ============================================================
router.post('/generate', authenticate, async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
  try {
    const params = generateCaseSchema.parse(req.body);

    // Generate case using AI
    const generatedCase = await generateCase({
      difficulty: params.difficulty,
      crimeType: params.crimeType === 'any' ? undefined : params.crimeType,
      era: params.era,
      duration: params.duration || 'standard',
    });

    // Store case in database
    const caseRecord = await prisma.case.create({
      data: {
        id: generatedCase.metadata.id,
        title: generatedCase.metadata.title,
        difficulty: generatedCase.metadata.difficulty,
        crimeType: generatedCase.metadata.crimeType,
        era: generatedCase.metadata.era,
        estimatedTime: generatedCase.metadata.estimatedTime,
        caseData: generatedCase,
      },
    }) as any;

    res.status(201).json({
      caseId: caseRecord.id,
      title: caseRecord.title,
      preview: {
        crimeType: caseRecord.crimeType,
        victim: generatedCase.victim.name,
        setting: `${generatedCase.metadata.era} era`,
        suspectCount: generatedCase.characters.filter(c => !c.isWitness).length,
        locationCount: generatedCase.locations.length,
      },
    });
  } catch (error) {
    next(error);
  }
});

// ============================================================
// GET /cases/:id
// ============================================================
router.get('/:id', authenticate, async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
  try {
    const caseRecord = await prisma.case.findUnique({
      where: { id: req.params.id },
      select: {
        id: true,
        title: true,
        difficulty: true,
        crimeType: true,
        era: true,
        estimatedTime: true,
        createdAt: true,
      },
    });

    if (!caseRecord) {
      throw new AppError(404, 'CASE_NOT_FOUND', 'Case not found');
    }

    res.json(caseRecord);
  } catch (error) {
    next(error);
  }
});

// ============================================================
// GET /cases/:id/start
// ============================================================
router.get('/:id/start', authenticate, async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
  try {
    const caseRecord = await prisma.case.findUnique({
      where: { id: req.params.id },
    });

    if (!caseRecord) {
      throw new AppError(404, 'CASE_NOT_FOUND', 'Case not found');
    }

    const caseData = caseRecord.caseData as any;

    // Create new game session
    const sessionId = uuidv4();
    const initialState = createInitialGameState(sessionId, caseRecord.id, caseData);

    await prisma.gameSession.create({
      data: {
        id: sessionId,
        userId: req.userId!,
        caseId: caseRecord.id,
        status: 'active',
        gameState: JSON.parse(JSON.stringify(initialState)),
      },
    });

    res.json({
      sessionId,
      initialState,
      briefing: {
        title: caseData.metadata.title,
        crimeDescription: `A ${caseData.metadata.crimeType} has been committed.`,
        victimInfo: `Victim: ${caseData.victim.name}, ${caseData.victim.age}, ${caseData.victim.occupation}`,
        initialFacts: caseData.victim.background ? [caseData.victim.background] : [],
        startingLocation: caseData.locations.find((l: any) => l.type === 'crime_scene')?.id || caseData.locations[0]?.id,
      },
    });
  } catch (error) {
    next(error);
  }
});

export default router;
