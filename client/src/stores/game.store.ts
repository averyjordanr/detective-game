import { create } from 'zustand';
import type { GameState, FullCase, Character, Evidence } from '@detective-game/shared';
import { api } from '../services/api';

interface GameStore {
  // Session data
  sessionId: string | null;
  gameState: GameState | null;
  caseData: FullCase | null;
  isLoading: boolean;
  error: string | null;

  // UI state
  activePanel: 'map' | 'notebook' | 'deduction' | 'accusation';
  activeInterrogation: string | null;
  showHint: boolean;

  // Actions - Session
  loadSession: (sessionId: string) => Promise<void>;
  updateGameState: (state: Partial<GameState>) => void;

  // Actions - Navigation
  setActivePanel: (panel: GameStore['activePanel']) => void;
  visitLocation: (locationId: string) => Promise<any>;
  searchArea: (locationId: string, areaId: string) => Promise<any>;

  // Actions - Investigation
  examineEvidence: (evidenceId: string) => Promise<any>;
  analyzeEvidence: (evidenceId: string, analysisType: string) => Promise<any>;

  // Actions - Interrogation
  startInterrogation: (characterId: string) => void;
  endInterrogation: () => void;

  // Actions - Notebook
  addNote: (title: string, content: string) => Promise<void>;
  markSuspect: (characterId: string, status: string | null) => Promise<void>;

  // Actions - Hints
  requestHint: () => Promise<string>;
  toggleHint: () => void;

  // Reset
  reset: () => void;
}

const initialState = {
  sessionId: null,
  gameState: null,
  caseData: null,
  isLoading: false,
  error: null,
  activePanel: 'map' as const,
  activeInterrogation: null,
  showHint: false,
};

export const useGameStore = create<GameStore>((set, get) => ({
  ...initialState,

  loadSession: async (sessionId: string) => {
    set({ isLoading: true, error: null });
    try {
      const response = await api.get(`/api/sessions/${sessionId}`);
      const { session, caseData } = response.data;

      set({
        sessionId,
        gameState: session.gameState,
        caseData,
        isLoading: false,
      });
    } catch (error: any) {
      set({
        error: error.response?.data?.message || 'Failed to load session',
        isLoading: false,
      });
      throw error;
    }
  },

  updateGameState: (state: Partial<GameState>) => {
    const current = get().gameState;
    if (current) {
      set({ gameState: { ...current, ...state } });
    }
  },

  setActivePanel: (panel) => set({ activePanel: panel }),

  visitLocation: async (locationId: string) => {
    const { sessionId } = get();
    if (!sessionId) return;

    try {
      const response = await api.post(`/api/sessions/${sessionId}/locations/${locationId}/visit`);
      set({ gameState: response.data.gameState });
      return response.data.response;
    } catch (error: any) {
      set({ error: error.response?.data?.message || 'Failed to visit location' });
      throw error;
    }
  },

  searchArea: async (locationId: string, areaId: string) => {
    const { sessionId } = get();
    if (!sessionId) return;

    try {
      const response = await api.post(
        `/api/sessions/${sessionId}/locations/${locationId}/search/${areaId}`
      );
      set({ gameState: response.data.gameState });
      return response.data.response;
    } catch (error: any) {
      set({ error: error.response?.data?.message || 'Failed to search area' });
      throw error;
    }
  },

  examineEvidence: async (evidenceId: string) => {
    const { sessionId } = get();
    if (!sessionId) return;

    try {
      const response = await api.post(`/api/sessions/${sessionId}/evidence/${evidenceId}/examine`);
      set({ gameState: response.data.gameState });
      return response.data;
    } catch (error: any) {
      set({ error: error.response?.data?.message || 'Failed to examine evidence' });
      throw error;
    }
  },

  analyzeEvidence: async (evidenceId: string, analysisType: string) => {
    const { sessionId } = get();
    if (!sessionId) return;

    try {
      const response = await api.post(`/api/sessions/${sessionId}/evidence/${evidenceId}/analyze`, {
        analysisType,
      });
      set({ gameState: response.data.gameState });
      return response.data;
    } catch (error: any) {
      set({ error: error.response?.data?.message || 'Failed to analyze evidence' });
      throw error;
    }
  },

  startInterrogation: (characterId: string) => {
    set({ activeInterrogation: characterId });
  },

  endInterrogation: () => {
    set({ activeInterrogation: null });
  },

  addNote: async (title: string, content: string) => {
    const { sessionId, gameState } = get();
    if (!sessionId || !gameState) return;

    try {
      const response = await api.post(`/api/sessions/${sessionId}/notebook/notes`, {
        title,
        content,
      });

      // Update local state
      const newNote = response.data.note;
      set({
        gameState: {
          ...gameState,
          notebook: {
            ...gameState.notebook,
            personalNotes: [...gameState.notebook.personalNotes, newNote],
          },
        },
      });
    } catch (error: any) {
      set({ error: error.response?.data?.message || 'Failed to add note' });
      throw error;
    }
  },

  markSuspect: async (characterId: string, status: string | null) => {
    const { sessionId } = get();
    if (!sessionId) return;

    try {
      await api.put(`/api/sessions/${sessionId}/notebook/suspects/${characterId}`, {
        markedAs: status,
      });
    } catch (error: any) {
      set({ error: error.response?.data?.message || 'Failed to mark suspect' });
      throw error;
    }
  },

  requestHint: async () => {
    const { sessionId, gameState } = get();
    if (!sessionId || !gameState) return '';

    try {
      const response = await api.post(`/api/sessions/${sessionId}/hint`);

      // Increment hints used
      set({
        gameState: {
          ...gameState,
          hintsUsed: gameState.hintsUsed + 1,
        },
        showHint: true,
      });

      return response.data.hint;
    } catch (error: any) {
      set({ error: error.response?.data?.message || 'Failed to get hint' });
      return '';
    }
  },

  toggleHint: () => set((state) => ({ showHint: !state.showHint })),

  reset: () => set(initialState),
}));

// Selectors
export const selectCurrentLocation = (state: GameStore) => {
  if (!state.gameState || !state.caseData) return null;
  return state.caseData.locations.find((l) => l.id === state.gameState!.currentLocation);
};

export const selectCharacter = (characterId: string) => (state: GameStore) => {
  if (!state.caseData) return null;
  return state.caseData.characters.find((c) => c.id === characterId);
};

export const selectEvidence = (evidenceId: string) => (state: GameStore) => {
  if (!state.caseData) return null;
  return state.caseData.evidence.find((e) => e.id === evidenceId);
};

export const selectCollectedEvidence = (state: GameStore) => {
  if (!state.gameState || !state.caseData) return [];
  const collected = Object.keys(state.gameState.notebook.evidence);
  return state.caseData.evidence.filter((e) => collected.includes(e.id));
};

export const selectProgress = (state: GameStore) => {
  if (!state.gameState) return null;
  return state.gameState.notebook.caseSummary.progress;
};
