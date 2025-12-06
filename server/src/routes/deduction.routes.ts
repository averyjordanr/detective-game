import { Router, Response, NextFunction } from 'express';
import { z } from 'zod';
import { prisma } from '../config/database.js';
import { AppError } from '../middleware/error.middleware.js';
import { authenticate, AuthenticatedRequest } from '../middleware/auth.middleware.js';
import { getAIAdapter } from '../ai/index.js';

const router = Router();

// ============================================================
// GET /sessions/:id/deductions
// ============================================================
router.get('/:id/deductions', authenticate, async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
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
    const board = gameState.notebook.deductionBoard;

    // Get available elements for drag-and-drop
    const availableElements = {
      evidence: Object.entries(gameState.notebook.evidence).map(([id, instance]: [string, any]) => {
        const def = caseData.evidence.find((e: any) => e.id === id);
        return { id, name: def?.name || 'Unknown' };
      }),
      statements: gameState.notebook.statements.map((s: any) => ({
        id: s.id,
        preview: s.quote.substring(0, 50) + '...',
      })),
      characters: caseData.characters
        .filter((c: any) => !c.isWitness)
        .map((c: any) => ({ id: c.id, name: c.name })),
    };

    res.json({
      nodes: board.nodes,
      connections: board.connections,
      completedChains: board.completedChains,
      availableElements,
    });
  } catch (error) {
    next(error);
  }
});

// ============================================================
// POST /sessions/:id/deductions/nodes
// ============================================================
router.post('/:id/deductions/nodes', authenticate, async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
  try {
    const nodeSchema = z.object({
      type: z.enum(['evidence', 'statement', 'character', 'deduction', 'motive', 'method']),
      refId: z.string().optional(),
      text: z.string().optional(),
      x: z.number(),
      y: z.number(),
    });

    const nodeData = nodeSchema.parse(req.body);

    const session = await prisma.gameSession.findFirst({
      where: { id: req.params.id, userId: req.userId },
    });

    if (!session) {
      throw new AppError(404, 'SESSION_NOT_FOUND', 'Session not found');
    }

    const gameState = session.gameState as any;

    const newNode = {
      id: `node_${Date.now()}`,
      ...nodeData,
    };

    gameState.notebook.deductionBoard.nodes.push(newNode);

    await prisma.gameSession.update({
      where: { id: req.params.id },
      data: { gameState },
    });

    res.json({ success: true, node: newNode });
  } catch (error) {
    next(error);
  }
});

// ============================================================
// POST /sessions/:id/deductions/connect
// ============================================================
router.post('/:id/deductions/connect', authenticate, async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
  try {
    const connectSchema = z.object({
      fromNodeId: z.string(),
      toNodeId: z.string(),
      connectionType: z.enum(['proves', 'contradicts', 'supports', 'implies']),
    });

    const { fromNodeId, toNodeId, connectionType } = connectSchema.parse(req.body);

    const session = await prisma.gameSession.findFirst({
      where: { id: req.params.id, userId: req.userId },
      include: { case: true },
    });

    if (!session) {
      throw new AppError(404, 'SESSION_NOT_FOUND', 'Session not found');
    }

    const gameState = session.gameState as any;
    const caseData = session.case.caseData as any;
    const board = gameState.notebook.deductionBoard;

    // Find nodes
    const fromNode = board.nodes.find((n: any) => n.id === fromNodeId);
    const toNode = board.nodes.find((n: any) => n.id === toNodeId);

    if (!fromNode || !toNode) {
      throw new AppError(400, 'NODE_NOT_FOUND', 'One or both nodes not found');
    }

    // Use AI to validate the connection
    const aiAdapter = getAIAdapter();
    const validation = await aiAdapter.evaluateDeduction({
      caseData,
      nodeA: fromNode,
      nodeB: toNode,
      connectionType,
    });

    if (validation.valid) {
      const connection = {
        id: `conn_${Date.now()}`,
        from: fromNodeId,
        to: toNodeId,
        type: connectionType,
      };

      board.connections.push(connection);

      // Check if this completes a chain
      if (validation.unlocks?.newInsight) {
        board.completedChains.push({
          id: `chain_${Date.now()}`,
          nodes: [fromNodeId, toNodeId],
          conclusion: validation.unlocks.newInsight,
          unlocks: validation.unlocks.interrogationOptions || [],
        });
      }

      await prisma.gameSession.update({
        where: { id: req.params.id },
        data: { gameState },
      });

      res.json({
        valid: true,
        message: validation.message,
        connectionId: connection.id,
        unlocks: validation.unlocks,
        chainCompleted: validation.unlocks?.newInsight ? {
          chainId: board.completedChains[board.completedChains.length - 1].id,
          conclusion: validation.unlocks.newInsight,
        } : undefined,
      });
    } else {
      res.json({
        valid: false,
        message: validation.message,
      });
    }
  } catch (error) {
    next(error);
  }
});

// ============================================================
// DELETE /sessions/:id/deductions/connection/:connId
// ============================================================
router.delete('/:id/deductions/connection/:connId', authenticate, async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
  try {
    const session = await prisma.gameSession.findFirst({
      where: { id: req.params.id, userId: req.userId },
    });

    if (!session) {
      throw new AppError(404, 'SESSION_NOT_FOUND', 'Session not found');
    }

    const gameState = session.gameState as any;
    const connId = req.params.connId;

    gameState.notebook.deductionBoard.connections =
      gameState.notebook.deductionBoard.connections.filter((c: any) => c.id !== connId);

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
