import { Link } from 'react-router-dom';
import { useGameStore, selectProgress } from '../../stores/game.store';
import {
  Map,
  BookOpen,
  GitBranch,
  Gavel,
  Lightbulb,
  Home,
  Clock,
} from 'lucide-react';

export default function GameHeader() {
  const { caseData, gameState, activePanel, setActivePanel, requestHint, toggleHint } =
    useGameStore();
  const progress = useGameStore(selectProgress);

  if (!caseData || !gameState) return null;

  const tabs = [
    { id: 'map' as const, label: 'Investigation', icon: Map },
    { id: 'notebook' as const, label: 'Notebook', icon: BookOpen },
    { id: 'deduction' as const, label: 'Deduction', icon: GitBranch },
    { id: 'accusation' as const, label: 'Accusation', icon: Gavel },
  ];

  const handleHint = async () => {
    const hint = await requestHint();
    if (hint) {
      toggleHint();
    }
  };

  return (
    <header className="border-b border-noir-800 bg-noir-900/80 backdrop-blur-sm">
      <div className="px-4 py-3">
        {/* Top Bar */}
        <div className="flex justify-between items-center mb-3">
          <div className="flex items-center gap-4">
            <Link
              to="/dashboard"
              className="text-noir-400 hover:text-gold-400 transition-colors"
            >
              <Home className="w-5 h-5" />
            </Link>

            <div>
              <h1 className="font-serif text-xl text-gold-400">
                {caseData.metadata.title}
              </h1>
              <div className="flex items-center gap-2 text-sm text-noir-500">
                <span className="badge-info">{caseData.metadata.difficulty}</span>
                <span className="badge-warning">{caseData.metadata.crimeType}</span>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-4">
            {/* Hints */}
            <button
              onClick={handleHint}
              className="btn-ghost text-sm flex items-center gap-1"
            >
              <Lightbulb className="w-4 h-4" />
              Hint ({gameState.hintsUsed})
            </button>

            {/* Progress Summary */}
            {progress && (
              <div className="hidden md:flex items-center gap-4 text-sm text-noir-400">
                <span>
                  Evidence: {progress.evidenceCollected}/{progress.evidenceTotal}
                </span>
                <span>
                  Suspects: {progress.suspectsInterviewed}/{progress.suspectsTotal}
                </span>
                <span>
                  Locations: {progress.locationsVisited}/{progress.locationsTotal}
                </span>
              </div>
            )}
          </div>
        </div>

        {/* Tab Navigation */}
        <nav className="flex gap-1">
          {tabs.map((tab) => (
            <button
              key={tab.id}
              onClick={() => setActivePanel(tab.id)}
              className={`px-4 py-2 rounded-t flex items-center gap-2 transition-colors ${
                activePanel === tab.id
                  ? 'bg-noir-800 text-gold-400 border-t border-x border-noir-700'
                  : 'text-noir-400 hover:text-noir-200 hover:bg-noir-800/50'
              }`}
            >
              <tab.icon className="w-4 h-4" />
              <span className="hidden sm:inline">{tab.label}</span>
            </button>
          ))}
        </nav>
      </div>
    </header>
  );
}
