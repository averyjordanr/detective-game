import { useState, useEffect } from 'react';
import { useGameStore } from '../../stores/game.store';
import { motion } from 'framer-motion';
import { Lightbulb, X } from 'lucide-react';

export default function HintOverlay() {
  const { toggleHint, gameState, caseData } = useGameStore();
  const [hint, setHint] = useState<string>('');

  useEffect(() => {
    if (gameState && caseData) {
      // Get contextual hint based on progress
      const progress = gameState.notebook.caseSummary.progress;
      const hints = caseData.guidanceHints;

      if (progress.evidenceCollected < progress.evidenceTotal * 0.3) {
        setHint(hints.stuck_at_method || 'Search all locations thoroughly.');
      } else if (progress.suspectsInterviewed === 0) {
        setHint(hints.stuck_at_identity || 'Talk to the people at the scene.');
      } else if (gameState.notebook.contradictions.length === 0) {
        setHint(hints.stuck_at_motive || 'Compare alibis with evidence.');
      } else {
        setHint(hints.stuck_at_opportunity || 'Connect the evidence on the deduction board.');
      }
    }
  }, [gameState, caseData]);

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 bg-noir-950/80 backdrop-blur-sm z-50 flex items-center justify-center p-4"
      onClick={toggleHint}
    >
      <motion.div
        initial={{ scale: 0.9, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        exit={{ scale: 0.9, opacity: 0 }}
        onClick={(e) => e.stopPropagation()}
        className="panel p-6 max-w-md w-full"
      >
        <div className="flex items-start justify-between mb-4">
          <div className="flex items-center gap-2 text-gold-400">
            <Lightbulb className="w-6 h-6" />
            <h3 className="font-serif text-xl">A Thought...</h3>
          </div>
          <button
            onClick={toggleHint}
            className="text-noir-500 hover:text-noir-300 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <p className="text-noir-300 italic leading-relaxed">{hint}</p>

        <div className="mt-6 text-center">
          <button onClick={toggleHint} className="btn-ghost text-sm">
            Continue Investigation
          </button>
        </div>
      </motion.div>
    </motion.div>
  );
}
