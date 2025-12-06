import { Router, Response, NextFunction } from 'express';
import { z } from 'zod';
import { prisma } from '../config/database.js';
import { AppError } from '../middleware/error.middleware.js';
import { authenticate, AuthenticatedRequest } from '../middleware/auth.middleware.js';

const router = Router();

// ============================================================
// GET /sessions/:id/notebook
// ============================================================
router.get('/:id/notebook', authenticate, async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
  try {
    const session = await prisma.gameSession.findFirst({
      where: { id: req.params.id, userId: req.userId },
    });

    if (!session) {
      throw new AppError(404, 'SESSION_NOT_FOUND', 'Session not found');
    }

    const gameState = session.gameState as any;
    res.json({ notebook: gameState.notebook });
  } catch (error) {
    next(error);
  }
});

// ============================================================
// PUT /sessions/:id/notebook/suspects/:charId
// ============================================================
router.put('/:id/notebook/suspects/:charId', authenticate, async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
  try {
    const updateSchema = z.object({
      markedAs: z.enum(['prime_suspect', 'person_of_interest', 'ruled_out']).nullable().optional(),
      notes: z.string().optional(),
    });

    const update = updateSchema.parse(req.body);

    const session = await prisma.gameSession.findFirst({
      where: { id: req.params.id, userId: req.userId },
    });

    if (!session) {
      throw new AppError(404, 'SESSION_NOT_FOUND', 'Session not found');
    }

    const gameState = session.gameState as any;
    const characterId = req.params.charId;

    if (!gameState.notebook.suspects[characterId]) {
      gameState.notebook.suspects[characterId] = {
        characterId,
        alibi: { claimed: '', verified: false, disproven: false, disproofEvidence: [] },
        possibleMotives: [],
        statementsOfInterest: [],
        playerNotes: '',
        markedAs: null,
      };
    }

    if (update.markedAs !== undefined) {
      gameState.notebook.suspects[characterId].markedAs = update.markedAs;
    }
    if (update.notes !== undefined) {
      gameState.notebook.suspects[characterId].playerNotes = update.notes;
    }

    await prisma.gameSession.update({
      where: { id: req.params.id },
      data: { gameState },
    });

    res.json({ success: true, suspect: gameState.notebook.suspects[characterId] });
  } catch (error) {
    next(error);
  }
});

// ============================================================
// POST /sessions/:id/notebook/notes
// ============================================================
router.post('/:id/notebook/notes', authenticate, async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
  try {
    const noteSchema = z.object({
      title: z.string().min(1),
      content: z.string(),
    });

    const { title, content } = noteSchema.parse(req.body);

    const session = await prisma.gameSession.findFirst({
      where: { id: req.params.id, userId: req.userId },
    });

    if (!session) {
      throw new AppError(404, 'SESSION_NOT_FOUND', 'Session not found');
    }

    const gameState = session.gameState as any;

    const newNote = {
      id: `note_${Date.now()}`,
      timestamp: new Date().toISOString(),
      title,
      content,
    };

    gameState.notebook.personalNotes.push(newNote);

    await prisma.gameSession.update({
      where: { id: req.params.id },
      data: { gameState },
    });

    res.json({ success: true, note: newNote });
  } catch (error) {
    next(error);
  }
});

// ============================================================
// DELETE /sessions/:id/notebook/notes/:noteId
// ============================================================
router.delete('/:id/notebook/notes/:noteId', authenticate, async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
  try {
    const session = await prisma.gameSession.findFirst({
      where: { id: req.params.id, userId: req.userId },
    });

    if (!session) {
      throw new AppError(404, 'SESSION_NOT_FOUND', 'Session not found');
    }

    const gameState = session.gameState as any;
    const noteId = req.params.noteId;

    gameState.notebook.personalNotes = gameState.notebook.personalNotes.filter(
      (n: any) => n.id !== noteId
    );

    await prisma.gameSession.update({
      where: { id: req.params.id },
      data: { gameState },
    });

    res.json({ success: true });
  } catch (error) {
    next(error);
  }
});

export default router;
