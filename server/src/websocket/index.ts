import { Server as HttpServer } from 'http';
import { Server, Socket } from 'socket.io';
import jwt from 'jsonwebtoken';
import { prisma } from '../config/database.js';
import { getAIAdapter } from '../ai/index.js';

const JWT_SECRET = process.env.JWT_SECRET || 'dev-secret-change-in-production';

interface AuthenticatedSocket extends Socket {
  userId?: string;
  sessionId?: string;
}

export function initializeWebSocket(httpServer: HttpServer): Server {
  const io = new Server(httpServer, {
    cors: {
      origin: process.env.CORS_ORIGIN || 'http://localhost:5173',
      methods: ['GET', 'POST'],
      credentials: true,
    },
  });

  // Authentication middleware
  io.use(async (socket: AuthenticatedSocket, next) => {
    try {
      const token = socket.handshake.auth.token;

      if (!token) {
        return next(new Error('Authentication required'));
      }

      const decoded = jwt.verify(token, JWT_SECRET) as { userId: string };
      socket.userId = decoded.userId;
      next();
    } catch (error) {
      next(new Error('Invalid token'));
    }
  });

  io.on('connection', (socket: AuthenticatedSocket) => {
    console.log(`Client connected: ${socket.id}, User: ${socket.userId}`);

    // Join a game session room
    socket.on('join_session', async (sessionId: string) => {
      try {
        // Verify user owns this session
        const session = await prisma.gameSession.findFirst({
          where: { id: sessionId, userId: socket.userId },
        });

        if (!session) {
          socket.emit('error', { message: 'Session not found or unauthorized' });
          return;
        }

        socket.sessionId = sessionId;
        socket.join(`session:${sessionId}`);
        socket.emit('session_joined', { sessionId });

        console.log(`User ${socket.userId} joined session ${sessionId}`);
      } catch (error) {
        socket.emit('error', { message: 'Failed to join session' });
      }
    });

    // Leave session room
    socket.on('leave_session', () => {
      if (socket.sessionId) {
        socket.leave(`session:${socket.sessionId}`);
        console.log(`User ${socket.userId} left session ${socket.sessionId}`);
        socket.sessionId = undefined;
      }
    });

    // Real-time interrogation with streaming
    socket.on('interrogate_stream', async (data: { characterId: string; message: string }) => {
      if (!socket.sessionId) {
        socket.emit('error', { message: 'Not in a session' });
        return;
      }

      try {
        const session = await prisma.gameSession.findFirst({
          where: { id: socket.sessionId, userId: socket.userId },
          include: { case: true },
        });

        if (!session) {
          socket.emit('error', { message: 'Session not found' });
          return;
        }

        const gameState = session.gameState as any;
        const caseData = session.case.caseData as any;
        const character = caseData.characters.find((c: any) => c.id === data.characterId);

        if (!character) {
          socket.emit('error', { message: 'Character not found' });
          return;
        }

        // Emit typing indicator
        socket.emit('character_typing', { characterId: data.characterId });

        const aiAdapter = getAIAdapter();

        // Get conversation history for this character
        const existingStatements = gameState.notebook.statements.filter(
          (s: any) => s.characterId === data.characterId
        );

        const conversationHistory = existingStatements.map((s: any) => ({
          role: 'character' as const,
          content: s.quote,
        }));

        // Generate response
        const response = await aiAdapter.generateInterrogationResponse({
          caseData,
          character,
          characterState: gameState.characterStates[data.characterId],
          playerMessage: data.message,
          conversationHistory,
          collectedEvidence: Object.keys(gameState.notebook.evidence),
          knownContradictions: gameState.notebook.contradictions.map((c: any) => c.id),
        });

        // Update character state
        if (response.stateChanges) {
          const charState = gameState.characterStates[data.characterId];
          if (response.stateChanges.composure)
            charState.composure = Math.max(0, Math.min(100, charState.composure + response.stateChanges.composure));
          if (response.stateChanges.loyalty)
            charState.loyalty = Math.max(0, Math.min(100, charState.loyalty + response.stateChanges.loyalty));
          if (response.stateChanges.fear)
            charState.fear = Math.max(0, Math.min(100, charState.fear + response.stateChanges.fear));
          if (response.stateChanges.guilt)
            charState.guilt = Math.max(0, Math.min(100, charState.guilt + response.stateChanges.guilt));
        }

        // Record statement
        if (response.revealedInfo) {
          const statement = {
            id: `stmt_${Date.now()}`,
            characterId: data.characterId,
            timestamp: new Date().toISOString(),
            context: 'interrogation',
            quote: response.characterResponse,
            type: response.revealedInfo.type,
            verified: false,
            isLie: response.revealedInfo.isLie,
            contradicts: response.revealedInfo.contradicts,
            relatedEvidence: [],
          };
          gameState.notebook.statements.push(statement);
        }

        // Handle flip
        if (response.flipTriggered) {
          gameState.characterStates[data.characterId].hasFlipped = true;
        }

        // Save game state
        await prisma.gameSession.update({
          where: { id: socket.sessionId },
          data: { gameState },
        });

        // Emit response
        socket.emit('interrogation_response', {
          characterId: data.characterId,
          response: response.characterResponse,
          emotionalState: response.emotionalState,
          revealedInfo: response.revealedInfo,
          flipTriggered: response.flipTriggered,
          flipRevelation: response.flipRevelation,
          suggestedFollowUps: response.suggestedFollowUps,
        });
      } catch (error) {
        console.error('Interrogation error:', error);
        socket.emit('error', { message: 'Failed to process interrogation' });
      }
    });

    // Real-time game state updates
    socket.on('request_state_sync', async () => {
      if (!socket.sessionId) {
        socket.emit('error', { message: 'Not in a session' });
        return;
      }

      try {
        const session = await prisma.gameSession.findFirst({
          where: { id: socket.sessionId, userId: socket.userId },
        });

        if (session) {
          socket.emit('state_sync', {
            gameState: session.gameState,
            lastUpdated: new Date().toISOString(),
          });
        }
      } catch (error) {
        socket.emit('error', { message: 'Failed to sync state' });
      }
    });

    // Player action broadcast (for potential multiplayer)
    socket.on('player_action', (action: { type: string; payload: any }) => {
      if (socket.sessionId) {
        // Broadcast to other players in the session (if multiplayer is implemented)
        socket.to(`session:${socket.sessionId}`).emit('player_action', {
          userId: socket.userId,
          action,
        });
      }
    });

    // Disconnect handling
    socket.on('disconnect', () => {
      console.log(`Client disconnected: ${socket.id}`);
    });
  });

  return io;
}

/**
 * Broadcast a game event to all players in a session
 */
export function broadcastToSession(io: Server, sessionId: string, event: string, data: any): void {
  io.to(`session:${sessionId}`).emit(event, data);
}

/**
 * Get all connected sockets in a session
 */
export async function getSessionSockets(io: Server, sessionId: string): Promise<string[]> {
  const room = io.sockets.adapter.rooms.get(`session:${sessionId}`);
  return room ? Array.from(room) : [];
}
