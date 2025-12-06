import { useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useGameStore, selectCurrentLocation, selectProgress } from '../stores/game.store';
import { connectSocket, joinSession, leaveSession, disconnectSocket } from '../services/socket';

// Components
import GameHeader from '../components/game/GameHeader';
import LocationPanel from '../components/game/LocationPanel';
import NotebookPanel from '../components/game/NotebookPanel';
import DeductionPanel from '../components/game/DeductionPanel';
import AccusationPanel from '../components/game/AccusationPanel';
import InterrogationModal from '../components/game/InterrogationModal';
import HintOverlay from '../components/game/HintOverlay';

import { Loader2 } from 'lucide-react';

export default function GamePage() {
  const { sessionId } = useParams<{ sessionId: string }>();
  const navigate = useNavigate();

  const {
    loadSession,
    isLoading,
    error,
    activePanel,
    activeInterrogation,
    showHint,
    reset,
  } = useGameStore();

  const currentLocation = useGameStore(selectCurrentLocation);
  const progress = useGameStore(selectProgress);

  // Load session on mount
  useEffect(() => {
    if (sessionId) {
      loadSession(sessionId);

      // Connect WebSocket
      const socket = connectSocket();
      joinSession(sessionId);

      return () => {
        leaveSession();
        disconnectSocket();
        reset();
      };
    }
  }, [sessionId]);

  // Handle errors
  useEffect(() => {
    if (error) {
      console.error('Game error:', error);
    }
  }, [error]);

  if (isLoading) {
    return (
      <div className="min-h-screen bg-noir-950 flex items-center justify-center">
        <div className="text-center">
          <Loader2 className="w-12 h-12 text-gold-500 animate-spin mx-auto mb-4" />
          <p className="text-noir-400 font-serif text-xl">Loading case files...</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen bg-noir-950 flex items-center justify-center">
        <div className="text-center panel p-8">
          <p className="text-blood-400 mb-4">{error}</p>
          <button onClick={() => navigate('/dashboard')} className="btn-primary">
            Return to Dashboard
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-noir-950 flex flex-col">
      {/* Game Header with navigation and progress */}
      <GameHeader />

      {/* Main Game Area */}
      <main className="flex-1 flex overflow-hidden">
        {/* Active Panel */}
        <div className="flex-1 overflow-auto custom-scrollbar">
          {activePanel === 'map' && <LocationPanel />}
          {activePanel === 'notebook' && <NotebookPanel />}
          {activePanel === 'deduction' && <DeductionPanel />}
          {activePanel === 'accusation' && <AccusationPanel />}
        </div>
      </main>

      {/* Interrogation Modal */}
      {activeInterrogation && <InterrogationModal />}

      {/* Hint Overlay */}
      {showHint && <HintOverlay />}
    </div>
  );
}
