import { Router, Response, NextFunction } from 'express';
import { z } from 'zod';
import { prisma } from '../config/database.js';
import { AppError } from '../middleware/error.middleware.js';
import { authenticate, AuthenticatedRequest } from '../middleware/auth.middleware.js';
import { getAIAdapter } from '../ai/index.js';

const router = Router();

// ============================================================
// POST /sessions/:id/interrogate/:charId/start
// ============================================================
router.post('/:id/interrogate/:charId/start', authenticate, async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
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
    const characterId = req.params.charId;

    const character = caseData.characters.find((c: any) => c.id === characterId);
    if (!character) {
      throw new AppError(404, 'CHARACTER_NOT_FOUND', 'Character not found');
    }

    // Initialize character state if not exists
    if (!gameState.characterStates[characterId]) {
      gameState.characterStates[characterId] = {
        composure: 80,
        loyalty: character.isCulprit ? 30 : 50,
        fear: 20,
        guilt: character.isCulprit ? 40 : 10,
        hasFlipped: false,
      };
    }

    // Set current interrogation
    gameState.currentInterrogation = characterId;

    await prisma.gameSession.update({
      where: { id: req.params.id },
      data: { gameState },
    });

    res.json({
      characterId,
      characterName: character.name,
      greeting: `You approach ${character.name}. They look at you expectantly.`,
      demeanor: 'calm',
      availableTopics: ['alibi', 'relationship_to_victim', 'whereabouts'],
      portrait: character.portraitPrompt,
    });
  } catch (error) {
    next(error);
  }
});

// ============================================================
// POST /sessions/:id/interrogate/:charId/ask
// ============================================================
router.post('/:id/interrogate/:charId/ask', authenticate, async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
  try {
    const { question } = z.object({ question: z.string().min(1) }).parse(req.body);

    const session = await prisma.gameSession.findFirst({
      where: { id: req.params.id, userId: req.userId },
      include: { case: true },
    });

    if (!session) {
      throw new AppError(404, 'SESSION_NOT_FOUND', 'Session not found');
    }

    const gameState = session.gameState as any;
    const caseData = session.case.caseData as any;
    const characterId = req.params.charId;

    const character = caseData.characters.find((c: any) => c.id === characterId);
    if (!character) {
      throw new AppError(404, 'CHARACTER_NOT_FOUND', 'Character not found');
    }

    const characterState = gameState.characterStates[characterId];

    // Get AI response
    const aiAdapter = getAIAdapter();
    const response = await aiAdapter.generateResponse({
      caseData,
      characterId,
      character,
      characterState,
      discoveredEvidence: Object.keys(gameState.notebook.evidence),
      previousStatements: gameState.notebook.statements.filter((s: any) => s.characterId === characterId),
      action: { type: 'question', content: question },
      era: caseData.metadata.era,
    });

    // Update character state
    if (response.stateChanges) {
      Object.entries(response.stateChanges).forEach(([key, value]) => {
        if (typeof value === 'number') {
          characterState[key] = Math.max(0, Math.min(100, characterState[key] + value));
        }
      });
    }

    // Log statement if significant
    if (response.newInfo?.type === 'statement') {
      gameState.notebook.statements.push({
        id: `stmt_${Date.now()}`,
        characterId,
        quote: response.newInfo.content,
        context: question,
        timestamp: new Date().toISOString(),
        status: 'unverified',
      });
    }

    await prisma.gameSession.update({
      where: { id: req.params.id },
      data: { gameState },
    });

    res.json(response);
  } catch (error) {
    next(error);
  }
});

// ============================================================
// POST /sessions/:id/interrogate/:charId/present
// ============================================================
router.post('/:id/interrogate/:charId/present', authenticate, async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
  try {
    const { evidenceId } = z.object({ evidenceId: z.string() }).parse(req.body);

    const session = await prisma.gameSession.findFirst({
      where: { id: req.params.id, userId: req.userId },
      include: { case: true },
    });

    if (!session) {
      throw new AppError(404, 'SESSION_NOT_FOUND', 'Session not found');
    }

    const gameState = session.gameState as any;
    const caseData = session.case.caseData as any;
    const characterId = req.params.charId;

    const character = caseData.characters.find((c: any) => c.id === characterId);
    if (!character) {
      throw new AppError(404, 'CHARACTER_NOT_FOUND', 'Character not found');
    }

    // Check if player has this evidence
    if (!gameState.notebook.evidence[evidenceId]) {
      throw new AppError(400, 'EVIDENCE_NOT_COLLECTED', 'You have not collected this evidence');
    }

    const evidence = caseData.evidence.find((e: any) => e.id === evidenceId);
    const characterState = gameState.characterStates[characterId];

    // Get AI response for presenting evidence
    const aiAdapter = getAIAdapter();
    const response = await aiAdapter.generateResponse({
      caseData,
      characterId,
      character,
      characterState,
      discoveredEvidence: Object.keys(gameState.notebook.evidence),
      previousStatements: gameState.notebook.statements.filter((s: any) => s.characterId === characterId),
      action: { type: 'present_evidence', evidenceId },
      era: caseData.metadata.era,
    });

    // Update character state with pressure effect
    if (response.stateChanges) {
      Object.entries(response.stateChanges).forEach(([key, value]) => {
        if (typeof value === 'number') {
          characterState[key] = Math.max(0, Math.min(100, characterState[key] + value));
        }
      });
    }

    // Check for flip
    if (response.flipTriggered) {
      characterState.hasFlipped = true;
    }

    await prisma.gameSession.update({
      where: { id: req.params.id },
      data: { gameState },
    });

    res.json(response);
  } catch (error) {
    next(error);
  }
});

// ============================================================
// POST /sessions/:id/interrogate/:charId/end
// ============================================================
router.post('/:id/interrogate/:charId/end', authenticate, async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
  try {
    const session = await prisma.gameSession.findFirst({
      where: { id: req.params.id, userId: req.userId },
      include: { case: true },
    });

    if (!session) {
      throw new AppError(404, 'SESSION_NOT_FOUND', 'Session not found');
    }

    const gameState = session.gameState as any;
    const characterId = req.params.charId;

    const statements = gameState.notebook.statements.filter(
      (s: any) => s.characterId === characterId
    );

    // Clear current interrogation
    gameState.currentInterrogation = null;

    await prisma.gameSession.update({
      where: { id: req.params.id },
      data: { gameState },
    });

    res.json({
      summary: `Interview with ${characterId} concluded.`,
      statementsLogged: statements,
      contradictionsDetected: [], // TODO: Detect contradictions
      characterFinalState: gameState.characterStates[characterId],
    });
  } catch (error) {
    next(error);
  }
});

export default router;
