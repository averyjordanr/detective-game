import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useGameStore, selectCollectedEvidence } from '../../stores/game.store';
import { gameApi } from '../../services/api';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Gavel,
  User,
  Target,
  Crosshair,
  Clock,
  AlertTriangle,
  CheckCircle,
  Loader2,
} from 'lucide-react';

interface AccusationDraft {
  accusedId: string | null;
  identity: { status: string; evidence: string[] };
  motive: { selected: string | null; status: string; evidence: string[] };
  method: { selected: string | null; status: string; evidence: string[] };
  opportunity: { status: string; alibiDisproven: boolean; evidence: string[] };
  overallStrength: number;
  readyToPresent: boolean;
  weaknesses: string[];
}

export default function AccusationPanel() {
  const navigate = useNavigate();
  const { caseData, gameState, sessionId } = useGameStore();
  const collectedEvidence = useGameStore(selectCollectedEvidence);

  const [draft, setDraft] = useState<AccusationDraft | null>(null);
  const [availableSuspects, setAvailableSuspects] = useState<
    { id: string; name: string }[]
  >([]);
  const [availableMotives, setAvailableMotives] = useState<
    { type: string; hasEvidence: boolean }[]
  >([]);
  const [availableMethods, setAvailableMethods] = useState<
    { type: string; hasEvidence: boolean }[]
  >([]);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [result, setResult] = useState<any>(null);

  // Load accusation state
  useEffect(() => {
    if (sessionId) {
      loadAccusation();
    }
  }, [sessionId]);

  const loadAccusation = async () => {
    try {
      const response = await gameApi.getAccusation(sessionId!);
      setDraft(response.data.draft);
      setAvailableSuspects(response.data.availableSuspects);
      setAvailableMotives(response.data.availableMotives);
      setAvailableMethods(response.data.availableMethods);
    } catch (error) {
      console.error('Failed to load accusation:', error);
    }
  };

  const updateDraft = async (update: Partial<{
    accusedId: string;
    motive: { type: string; evidence: string[] };
    method: { type: string; evidence: string[] };
    identityEvidence: string[];
    opportunityEvidence: string[];
  }>) => {
    try {
      const response = await gameApi.updateAccusation(sessionId!, update);
      setDraft(response.data.draft);
    } catch (error) {
      console.error('Failed to update accusation:', error);
    }
  };

  const handleSubmit = async () => {
    if (!draft?.readyToPresent) return;

    if (!confirm('Are you ready to present your accusation? This will end the case.')) {
      return;
    }

    setIsSubmitting(true);
    try {
      const response = await gameApi.submitAccusation(sessionId!);
      setResult(response.data.result);
    } catch (error) {
      console.error('Failed to submit accusation:', error);
    } finally {
      setIsSubmitting(false);
    }
  };

  if (!caseData || !gameState || !sessionId) return null;

  // Show result if case is complete
  if (result) {
    return <AccusationResult result={result} onReturn={() => navigate('/dashboard')} />;
  }

  return (
    <div className="h-full overflow-auto p-6">
      <div className="max-w-4xl mx-auto">
        <div className="mb-8">
          <h1 className="font-serif text-3xl text-gold-400 mb-2 flex items-center gap-3">
            <Gavel className="w-8 h-8" />
            Build Your Accusation
          </h1>
          <p className="text-noir-400">
            Present your case against the guilty party. You need sufficient evidence
            for each element.
          </p>
        </div>

        {/* Strength Meter */}
        {draft && (
          <div className="panel p-4 mb-6">
            <div className="flex justify-between items-center mb-2">
              <span className="text-noir-400">Case Strength</span>
              <span
                className={`font-bold ${
                  draft.overallStrength >= 70
                    ? 'text-green-400'
                    : draft.overallStrength >= 40
                    ? 'text-gold-400'
                    : 'text-blood-400'
                }`}
              >
                {draft.overallStrength}%
              </span>
            </div>
            <div className="progress-bar h-3">
              <div
                className={`progress-fill ${
                  draft.overallStrength >= 70
                    ? 'bg-green-500'
                    : draft.overallStrength >= 40
                    ? 'bg-gold-500'
                    : 'bg-blood-500'
                }`}
                style={{ width: `${draft.overallStrength}%` }}
              />
            </div>
            {draft.weaknesses.length > 0 && (
              <div className="mt-3 text-sm">
                <p className="text-blood-400 flex items-center gap-1 mb-1">
                  <AlertTriangle className="w-4 h-4" />
                  Weaknesses:
                </p>
                <ul className="text-noir-400 list-disc list-inside">
                  {draft.weaknesses.map((w, i) => (
                    <li key={i}>{w}</li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        )}

        <div className="space-y-6">
          {/* Suspect Selection */}
          <AccusationSection
            icon={<User className="w-5 h-5" />}
            title="Who did it?"
            status={draft?.identity.status || 'insufficient'}
          >
            <select
              value={draft?.accusedId || ''}
              onChange={(e) => updateDraft({ accusedId: e.target.value })}
              className="input"
            >
              <option value="">Select a suspect...</option>
              {availableSuspects.map((suspect) => (
                <option key={suspect.id} value={suspect.id}>
                  {suspect.name}
                </option>
              ))}
            </select>

            <EvidenceSelector
              label="Identity Evidence"
              selectedEvidence={draft?.identity.evidence || []}
              availableEvidence={collectedEvidence.filter(
                (e) => e.proves === 'identity' || e.proves === 'opportunity'
              )}
              onSelect={(evidence) =>
                updateDraft({ identityEvidence: evidence })
              }
            />
          </AccusationSection>

          {/* Motive Selection */}
          <AccusationSection
            icon={<Target className="w-5 h-5" />}
            title="Why did they do it?"
            status={draft?.motive.status || 'insufficient'}
          >
            <select
              value={draft?.motive.selected || ''}
              onChange={(e) =>
                updateDraft({
                  motive: {
                    type: e.target.value,
                    evidence: draft?.motive.evidence || [],
                  },
                })
              }
              className="input"
            >
              <option value="">Select a motive...</option>
              {availableMotives.map((motive) => (
                <option
                  key={motive.type}
                  value={motive.type}
                  disabled={!motive.hasEvidence}
                >
                  {motive.type.charAt(0).toUpperCase() + motive.type.slice(1)}
                  {!motive.hasEvidence && ' (no evidence)'}
                </option>
              ))}
            </select>

            <EvidenceSelector
              label="Motive Evidence"
              selectedEvidence={draft?.motive.evidence || []}
              availableEvidence={collectedEvidence.filter(
                (e) => e.proves === 'motive'
              )}
              onSelect={(evidence) =>
                updateDraft({
                  motive: {
                    type: draft?.motive.selected || '',
                    evidence,
                  },
                })
              }
            />
          </AccusationSection>

          {/* Method Selection */}
          <AccusationSection
            icon={<Crosshair className="w-5 h-5" />}
            title="How did they do it?"
            status={draft?.method.status || 'insufficient'}
          >
            <select
              value={draft?.method.selected || ''}
              onChange={(e) =>
                updateDraft({
                  method: {
                    type: e.target.value,
                    evidence: draft?.method.evidence || [],
                  },
                })
              }
              className="input"
            >
              <option value="">Select a method...</option>
              {availableMethods.map((method) => (
                <option
                  key={method.type}
                  value={method.type}
                  disabled={!method.hasEvidence}
                >
                  {method.type.charAt(0).toUpperCase() + method.type.slice(1)}
                  {!method.hasEvidence && ' (no evidence)'}
                </option>
              ))}
            </select>

            <EvidenceSelector
              label="Method Evidence"
              selectedEvidence={draft?.method.evidence || []}
              availableEvidence={collectedEvidence.filter(
                (e) => e.proves === 'method'
              )}
              onSelect={(evidence) =>
                updateDraft({
                  method: {
                    type: draft?.method.selected || '',
                    evidence,
                  },
                })
              }
            />
          </AccusationSection>

          {/* Opportunity */}
          <AccusationSection
            icon={<Clock className="w-5 h-5" />}
            title="Did they have opportunity?"
            status={draft?.opportunity.status || 'insufficient'}
          >
            <EvidenceSelector
              label="Opportunity Evidence"
              selectedEvidence={draft?.opportunity.evidence || []}
              availableEvidence={collectedEvidence.filter(
                (e) => e.proves === 'opportunity' || e.proves === 'identity'
              )}
              onSelect={(evidence) =>
                updateDraft({ opportunityEvidence: evidence })
              }
            />
          </AccusationSection>
        </div>

        {/* Submit Button */}
        <div className="mt-8 text-center">
          <button
            onClick={handleSubmit}
            disabled={!draft?.readyToPresent || isSubmitting}
            className={`px-8 py-4 text-lg rounded-lg font-medium transition-all ${
              draft?.readyToPresent
                ? 'btn-primary'
                : 'bg-noir-700 text-noir-500 cursor-not-allowed'
            }`}
          >
            {isSubmitting ? (
              <>
                <Loader2 className="w-5 h-5 inline mr-2 animate-spin" />
                Presenting Case...
              </>
            ) : (
              <>
                <Gavel className="w-5 h-5 inline mr-2" />
                Present Accusation
              </>
            )}
          </button>

          {!draft?.readyToPresent && (
            <p className="text-noir-500 text-sm mt-2">
              Gather more evidence to present your case
            </p>
          )}
        </div>
      </div>
    </div>
  );
}

function AccusationSection({
  icon,
  title,
  status,
  children,
}: {
  icon: React.ReactNode;
  title: string;
  status: string;
  children: React.ReactNode;
}) {
  const statusColors = {
    sufficient: 'border-green-500/50 bg-green-900/10',
    partial: 'border-gold-500/50 bg-gold-900/10',
    insufficient: 'border-noir-700',
  };

  const statusIcons = {
    sufficient: <CheckCircle className="w-5 h-5 text-green-400" />,
    partial: <AlertTriangle className="w-5 h-5 text-gold-400" />,
    insufficient: <AlertTriangle className="w-5 h-5 text-noir-600" />,
  };

  return (
    <div
      className={`panel p-4 ${
        statusColors[status as keyof typeof statusColors]
      }`}
    >
      <div className="flex items-center justify-between mb-4">
        <h3 className="font-serif text-lg text-gold-400 flex items-center gap-2">
          {icon}
          {title}
        </h3>
        {statusIcons[status as keyof typeof statusIcons]}
      </div>
      <div className="space-y-4">{children}</div>
    </div>
  );
}

function EvidenceSelector({
  label,
  selectedEvidence,
  availableEvidence,
  onSelect,
}: {
  label: string;
  selectedEvidence: string[];
  availableEvidence: any[];
  onSelect: (evidence: string[]) => void;
}) {
  const toggleEvidence = (id: string) => {
    if (selectedEvidence.includes(id)) {
      onSelect(selectedEvidence.filter((e) => e !== id));
    } else {
      onSelect([...selectedEvidence, id]);
    }
  };

  return (
    <div>
      <p className="text-sm text-noir-400 mb-2">{label}</p>
      {availableEvidence.length === 0 ? (
        <p className="text-sm text-noir-500 italic">No relevant evidence collected</p>
      ) : (
        <div className="flex flex-wrap gap-2">
          {availableEvidence.map((evidence) => (
            <button
              key={evidence.id}
              onClick={() => toggleEvidence(evidence.id)}
              className={`px-3 py-1 text-sm rounded transition-all ${
                selectedEvidence.includes(evidence.id)
                  ? 'bg-gold-600 text-noir-950'
                  : 'bg-noir-700 text-noir-300 hover:bg-noir-600'
              }`}
            >
              {evidence.name}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

function AccusationResult({
  result,
  onReturn,
}: {
  result: any;
  onReturn: () => void;
}) {
  const verdictColors = {
    conviction: 'text-green-400',
    acquittal: 'text-blood-400',
    mistrial: 'text-gold-400',
  };

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      className="h-full overflow-auto p-6"
    >
      <div className="max-w-3xl mx-auto text-center">
        <motion.div
          initial={{ scale: 0.8, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          transition={{ delay: 0.3 }}
        >
          <h1
            className={`font-serif text-5xl mb-4 ${
              verdictColors[result.verdict as keyof typeof verdictColors]
            }`}
          >
            {result.verdict.toUpperCase()}
          </h1>

          <div className="text-6xl font-bold text-gold-400 mb-2">
            {result.rank}
          </div>
          <div className="text-xl text-noir-400 mb-8">
            Score: {result.totalScore}%
          </div>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.6 }}
          className="panel p-6 text-left mb-8"
        >
          <p className="text-noir-300 whitespace-pre-wrap leading-relaxed italic">
            {result.dramaticNarration}
          </p>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.9 }}
          className="panel p-6 text-left mb-8"
        >
          <h3 className="font-serif text-lg text-gold-400 mb-4">Case Review</h3>
          <p className="text-noir-300 mb-4">{result.feedback.summary}</p>

          {result.feedback.strengths.length > 0 && (
            <div className="mb-4">
              <p className="text-green-400 font-medium mb-2">Strengths:</p>
              <ul className="list-disc list-inside text-noir-300">
                {result.feedback.strengths.map((s: string, i: number) => (
                  <li key={i}>{s}</li>
                ))}
              </ul>
            </div>
          )}

          {result.feedback.weaknesses.length > 0 && (
            <div>
              <p className="text-blood-400 font-medium mb-2">Weaknesses:</p>
              <ul className="list-disc list-inside text-noir-300">
                {result.feedback.weaknesses.map((w: string, i: number) => (
                  <li key={i}>{w}</li>
                ))}
              </ul>
            </div>
          )}
        </motion.div>

        <button onClick={onReturn} className="btn-primary px-8 py-3">
          Return to Dashboard
        </button>
      </div>
    </motion.div>
  );
}
