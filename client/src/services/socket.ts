import { io, Socket } from 'socket.io-client';
import { useAuthStore } from '../stores/auth.store';

let socket: Socket | null = null;

export function getSocket(): Socket | null {
  return socket;
}

export function connectSocket(): Socket {
  if (socket?.connected) {
    return socket;
  }

  const token = useAuthStore.getState().token;

  socket = io(import.meta.env.VITE_WS_URL || window.location.origin, {
    auth: { token },
    transports: ['websocket', 'polling'],
  });

  socket.on('connect', () => {
    console.log('[Socket] Connected:', socket?.id);
  });

  socket.on('disconnect', (reason) => {
    console.log('[Socket] Disconnected:', reason);
  });

  socket.on('error', (error) => {
    console.error('[Socket] Error:', error);
  });

  return socket;
}

export function disconnectSocket(): void {
  if (socket) {
    socket.disconnect();
    socket = null;
  }
}

export function joinSession(sessionId: string): void {
  socket?.emit('join_session', sessionId);
}

export function leaveSession(): void {
  socket?.emit('leave_session');
}

// Interrogation with streaming
export function sendInterrogationMessage(
  characterId: string,
  message: string,
  onTyping: () => void,
  onResponse: (response: any) => void
): void {
  socket?.on('character_typing', onTyping);
  socket?.on('interrogation_response', onResponse);

  socket?.emit('interrogate_stream', { characterId, message });
}

export function removeInterrogationListeners(): void {
  socket?.off('character_typing');
  socket?.off('interrogation_response');
}

// State sync
export function requestStateSync(onSync: (state: any) => void): void {
  socket?.on('state_sync', onSync);
  socket?.emit('request_state_sync');
}

// Event types for type safety
export interface SocketEvents {
  session_joined: { sessionId: string };
  character_typing: { characterId: string };
  interrogation_response: {
    characterId: string;
    response: string;
    emotionalState: string;
    revealedInfo?: any;
    flipTriggered?: boolean;
    flipRevelation?: string[];
    suggestedFollowUps?: string[];
  };
  state_sync: {
    gameState: any;
    lastUpdated: string;
  };
  error: { message: string };
}
