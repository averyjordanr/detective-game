import { useState } from 'react';
import { useGameStore, selectCollectedEvidence } from '../../stores/game.store';
import { motion } from 'framer-motion';
import {
  FileText,
  Users,
  Package,
  MessageSquare,
  PenTool,
  Plus,
  X,
  AlertTriangle,
} from 'lucide-react';

type NotebookTab = 'summary' | 'suspects' | 'evidence' | 'statements' | 'notes';

export default function NotebookPanel() {
  const { caseData, gameState, addNote, markSuspect } = useGameStore();
  const collectedEvidence = useGameStore(selectCollectedEvidence);

  const [activeTab, setActiveTab] = useState<NotebookTab>('summary');
  const [newNoteTitle, setNewNoteTitle] = useState('');
  const [newNoteContent, setNewNoteContent] = useState('');
  const [showNewNote, setShowNewNote] = useState(false);

  if (!caseData || !gameState) return null;

  const { notebook } = gameState;

  const tabs = [
    { id: 'summary' as const, label: 'Summary', icon: FileText },
    { id: 'suspects' as const, label: 'Suspects', icon: Users },
    { id: 'evidence' as const, label: 'Evidence', icon: Package },
    { id: 'statements' as const, label: 'Statements', icon: MessageSquare },
    { id: 'notes' as const, label: 'Notes', icon: PenTool },
  ];

  const handleAddNote = async () => {
    if (!newNoteTitle.trim()) return;

    await addNote(newNoteTitle, newNoteContent);
    setNewNoteTitle('');
    setNewNoteContent('');
    setShowNewNote(false);
  };

  const handleMarkSuspect = async (characterId: string, status: string | null) => {
    await markSuspect(characterId, status);
  };

  return (
    <div className="h-full flex flex-col">
      {/* Tab Navigation */}
      <div className="flex border-b border-noir-800 px-4">
        {tabs.map((tab) => (
          <button
            key={tab.id}
            onClick={() => setActiveTab(tab.id)}
            className={`px-4 py-3 flex items-center gap-2 border-b-2 transition-colors ${
              activeTab === tab.id
                ? 'border-gold-500 text-gold-400'
                : 'border-transparent text-noir-400 hover:text-noir-200'
            }`}
          >
            <tab.icon className="w-4 h-4" />
            <span className="hidden sm:inline">{tab.label}</span>
          </button>
        ))}
      </div>

      {/* Tab Content */}
      <div className="flex-1 overflow-auto p-4">
        {/* Summary Tab */}
        {activeTab === 'summary' && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="notebook-page"
          >
            <h2 className="font-serif text-2xl text-noir-900 mb-4">
              {notebook.caseSummary.title}
            </h2>

            <div className="mb-6">
              <h3 className="font-serif text-lg text-noir-800 mb-2">Victim</h3>
              <p className="text-noir-700">
                <strong>{notebook.caseSummary.victim.name}</strong>,{' '}
                {notebook.caseSummary.victim.age} years old
              </p>
              <p className="text-noir-600">
                {notebook.caseSummary.victim.occupation}
              </p>
              <p className="text-noir-600 mt-2">
                {notebook.caseSummary.victim.description}
              </p>
            </div>

            <div>
              <h3 className="font-serif text-lg text-noir-800 mb-2">
                Investigation Progress
              </h3>
              <div className="grid grid-cols-2 gap-4">
                <ProgressItem
                  label="Evidence"
                  current={notebook.caseSummary.progress.evidenceCollected}
                  total={notebook.caseSummary.progress.evidenceTotal}
                />
                <ProgressItem
                  label="Suspects Interviewed"
                  current={notebook.caseSummary.progress.suspectsInterviewed}
                  total={notebook.caseSummary.progress.suspectsTotal}
                />
                <ProgressItem
                  label="Locations"
                  current={notebook.caseSummary.progress.locationsVisited}
                  total={notebook.caseSummary.progress.locationsTotal}
                />
                <ProgressItem
                  label="Contradictions Found"
                  current={notebook.caseSummary.progress.contradictionsFound}
                  total={0}
                  showTotal={false}
                />
              </div>
            </div>
          </motion.div>
        )}

        {/* Suspects Tab */}
        {activeTab === 'suspects' && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
            <div className="grid md:grid-cols-2 gap-4">
              {caseData.characters
                .filter((c) => !c.isWitness)
                .map((character) => {
                  const suspectData = notebook.suspects[character.id];

                  return (
                    <div key={character.id} className="panel p-4">
                      <div className="flex items-start justify-between mb-3">
                        <div>
                          <h3 className="font-serif text-lg text-gold-400">
                            {character.name}
                          </h3>
                          <p className="text-sm text-noir-500">
                            {character.occupation}, {character.age}
                          </p>
                        </div>
                        <select
                          value={suspectData?.markedAs || ''}
                          onChange={(e) =>
                            handleMarkSuspect(
                              character.id,
                              e.target.value || null
                            )
                          }
                          className="input py-1 px-2 text-sm w-auto"
                        >
                          <option value="">Not marked</option>
                          <option value="prime_suspect">Prime Suspect</option>
                          <option value="person_of_interest">
                            Person of Interest
                          </option>
                          <option value="ruled_out">Ruled Out</option>
                        </select>
                      </div>

                      <p className="text-noir-300 text-sm mb-3">
                        {character.description}
                      </p>

                      {suspectData?.alibi && (
                        <div className="bg-noir-800 rounded p-2 text-sm">
                          <span className="text-noir-500">Alibi: </span>
                          <span className="text-noir-300">
                            {suspectData.alibi.claimed || 'Unknown'}
                          </span>
                          {suspectData.alibi.disproven && (
                            <span className="badge-danger ml-2">Disproven</span>
                          )}
                        </div>
                      )}
                    </div>
                  );
                })}
            </div>
          </motion.div>
        )}

        {/* Evidence Tab */}
        {activeTab === 'evidence' && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
            {collectedEvidence.length === 0 ? (
              <div className="text-center text-noir-500 py-12">
                No evidence collected yet
              </div>
            ) : (
              <div className="grid md:grid-cols-2 gap-4">
                {collectedEvidence.map((evidence) => {
                  const instance = notebook.evidence[evidence.id];

                  return (
                    <div key={evidence.id} className="evidence-card">
                      <div className="flex items-start justify-between mb-2">
                        <h3 className="font-medium text-gold-400">
                          {evidence.name}
                        </h3>
                        <span
                          className={`badge-${
                            evidence.strength === 'direct'
                              ? 'success'
                              : evidence.strength === 'strong'
                              ? 'warning'
                              : 'info'
                          }`}
                        >
                          {evidence.type}
                        </span>
                      </div>

                      <p className="text-sm text-noir-300 mb-2">
                        {evidence.descriptions[instance?.state || 'found']}
                      </p>

                      {evidence.proves && (
                        <div className="text-xs text-noir-500">
                          Proves: {evidence.proves}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </motion.div>
        )}

        {/* Statements Tab */}
        {activeTab === 'statements' && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
            {notebook.statements.length === 0 ? (
              <div className="text-center text-noir-500 py-12">
                No statements recorded yet
              </div>
            ) : (
              <div className="space-y-4">
                {notebook.statements.map((statement) => {
                  const character = caseData.characters.find(
                    (c) => c.id === statement.characterId
                  );

                  return (
                    <div key={statement.id} className="panel p-4">
                      <div className="flex items-center gap-2 mb-2">
                        <span className="font-medium text-gold-400">
                          {character?.name || 'Unknown'}
                        </span>
                        {statement.isLie && (
                          <span className="badge-danger flex items-center gap-1">
                            <AlertTriangle className="w-3 h-3" />
                            Lie
                          </span>
                        )}
                      </div>
                      <blockquote className="text-noir-300 italic border-l-2 border-gold-500/30 pl-3">
                        "{statement.quote}"
                      </blockquote>
                      <div className="text-xs text-noir-500 mt-2">
                        {new Date(statement.timestamp).toLocaleString()}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </motion.div>
        )}

        {/* Notes Tab */}
        {activeTab === 'notes' && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
            <div className="mb-4">
              {showNewNote ? (
                <div className="panel p-4">
                  <input
                    type="text"
                    value={newNoteTitle}
                    onChange={(e) => setNewNoteTitle(e.target.value)}
                    placeholder="Note title..."
                    className="input mb-2"
                  />
                  <textarea
                    value={newNoteContent}
                    onChange={(e) => setNewNoteContent(e.target.value)}
                    placeholder="Write your observations..."
                    className="input min-h-[100px] resize-y"
                  />
                  <div className="flex justify-end gap-2 mt-2">
                    <button
                      onClick={() => setShowNewNote(false)}
                      className="btn-ghost"
                    >
                      Cancel
                    </button>
                    <button onClick={handleAddNote} className="btn-primary">
                      Save Note
                    </button>
                  </div>
                </div>
              ) : (
                <button
                  onClick={() => setShowNewNote(true)}
                  className="btn-secondary flex items-center gap-2"
                >
                  <Plus className="w-4 h-4" />
                  Add Note
                </button>
              )}
            </div>

            {notebook.personalNotes.length === 0 ? (
              <div className="text-center text-noir-500 py-12">
                No personal notes yet
              </div>
            ) : (
              <div className="space-y-4">
                {notebook.personalNotes.map((note) => (
                  <div key={note.id} className="panel p-4">
                    <h3 className="font-medium text-gold-400 mb-2">
                      {note.title}
                    </h3>
                    <p className="text-noir-300 whitespace-pre-wrap">
                      {note.content}
                    </p>
                    <div className="text-xs text-noir-500 mt-2">
                      {new Date(note.timestamp).toLocaleString()}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </motion.div>
        )}
      </div>
    </div>
  );
}

function ProgressItem({
  label,
  current,
  total,
  showTotal = true,
}: {
  label: string;
  current: number;
  total: number;
  showTotal?: boolean;
}) {
  const percent = showTotal && total > 0 ? (current / total) * 100 : 0;

  return (
    <div>
      <div className="flex justify-between text-sm text-noir-700 mb-1">
        <span>{label}</span>
        <span>
          {current}
          {showTotal && total > 0 && `/${total}`}
        </span>
      </div>
      {showTotal && total > 0 && (
        <div className="progress-bar bg-noir-300">
          <div
            className="progress-fill bg-gold-600"
            style={{ width: `${percent}%` }}
          />
        </div>
      )}
    </div>
  );
}
