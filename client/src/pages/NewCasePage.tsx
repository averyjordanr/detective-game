import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useMutation } from '@tanstack/react-query';
import { gameApi } from '../services/api';
import { DIFFICULTIES, CRIME_TYPES, ERAS } from '@detective-game/shared';
import { Loader2, AlertCircle } from 'lucide-react';
import { motion } from 'framer-motion';

type Difficulty = keyof typeof DIFFICULTIES;
type CrimeType = (typeof CRIME_TYPES)[number];
type Era = (typeof ERAS)[number]['id'];

export default function NewCasePage() {
  const navigate = useNavigate();

  const [difficulty, setDifficulty] = useState<Difficulty>('medium');
  const [crimeType, setCrimeType] = useState<CrimeType>('murder');
  const [era, setEra] = useState<Era>('modern');
  const [duration, setDuration] = useState<'quick' | 'standard' | 'long'>('standard');

  const generateMutation = useMutation({
    mutationFn: async () => {
      // Generate case
      const genResponse = await gameApi.generateCase({
        difficulty,
        crimeType,
        era,
        duration,
      });

      // Start the case (creates session)
      const startResponse = await gameApi.startCase(genResponse.data.case.id);
      return startResponse.data;
    },
    onSuccess: (data) => {
      navigate(`/game/${data.sessionId}`);
    },
  });

  return (
    <div className="max-w-3xl mx-auto">
      <h1 className="font-serif text-3xl text-gold-400 mb-2">New Investigation</h1>
      <p className="text-noir-400 mb-8">Configure your next case</p>

      <div className="space-y-8">
        {/* Difficulty Selection */}
        <section>
          <h2 className="font-serif text-lg text-gold-400 mb-4">Difficulty</h2>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
            {Object.entries(DIFFICULTIES).map(([key, config]) => (
              <SelectCard
                key={key}
                selected={difficulty === key}
                onClick={() => setDifficulty(key as Difficulty)}
                title={config.name}
                description={`${config.suspects} suspects`}
              />
            ))}
          </div>
        </section>

        {/* Crime Type Selection */}
        <section>
          <h2 className="font-serif text-lg text-gold-400 mb-4">Crime Type</h2>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
            {CRIME_TYPES.map((type) => (
              <SelectCard
                key={type}
                selected={crimeType === type}
                onClick={() => setCrimeType(type)}
                title={type.charAt(0).toUpperCase() + type.slice(1)}
              />
            ))}
          </div>
        </section>

        {/* Era Selection */}
        <section>
          <h2 className="font-serif text-lg text-gold-400 mb-4">Setting</h2>
          <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
            {ERAS.map((eraOption) => (
              <SelectCard
                key={eraOption.id}
                selected={era === eraOption.id}
                onClick={() => setEra(eraOption.id as Era)}
                title={eraOption.name}
                description={eraOption.period}
              />
            ))}
          </div>
        </section>

        {/* Duration Selection */}
        <section>
          <h2 className="font-serif text-lg text-gold-400 mb-4">Case Length</h2>
          <div className="grid grid-cols-3 gap-3">
            <SelectCard
              selected={duration === 'quick'}
              onClick={() => setDuration('quick')}
              title="Quick"
              description="~20 minutes"
            />
            <SelectCard
              selected={duration === 'standard'}
              onClick={() => setDuration('standard')}
              title="Standard"
              description="~45 minutes"
            />
            <SelectCard
              selected={duration === 'long'}
              onClick={() => setDuration('long')}
              title="Long"
              description="~90 minutes"
            />
          </div>
        </section>

        {/* Error Display */}
        {generateMutation.isError && (
          <div className="flex items-center gap-2 p-4 bg-blood-900/30 border border-blood-700/50 rounded text-blood-400">
            <AlertCircle className="w-5 h-5 flex-shrink-0" />
            <span>
              Failed to generate case. Please try again.
            </span>
          </div>
        )}

        {/* Generate Button */}
        <div className="flex justify-end pt-4">
          <button
            onClick={() => generateMutation.mutate()}
            disabled={generateMutation.isPending}
            className="btn-primary px-8 py-3 text-lg flex items-center gap-2 disabled:opacity-50"
          >
            {generateMutation.isPending ? (
              <>
                <Loader2 className="w-5 h-5 animate-spin" />
                Generating Case...
              </>
            ) : (
              'Start Investigation'
            )}
          </button>
        </div>
      </div>
    </div>
  );
}

function SelectCard({
  selected,
  onClick,
  title,
  description,
}: {
  selected: boolean;
  onClick: () => void;
  title: string;
  description?: string;
}) {
  return (
    <motion.button
      whileHover={{ scale: 1.02 }}
      whileTap={{ scale: 0.98 }}
      onClick={onClick}
      className={`panel p-4 text-left transition-all ${
        selected
          ? 'border-gold-500 bg-gold-900/20'
          : 'hover:border-noir-500'
      }`}
    >
      <div className={`font-medium ${selected ? 'text-gold-400' : 'text-noir-200'}`}>
        {title}
      </div>
      {description && (
        <div className="text-sm text-noir-500 mt-1">{description}</div>
      )}
    </motion.button>
  );
}
