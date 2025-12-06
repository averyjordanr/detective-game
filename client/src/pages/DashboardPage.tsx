import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { api } from '../services/api';
import { useAuthStore } from '../stores/auth.store';
import {
  Plus,
  Clock,
  Trophy,
  Folder,
  ChevronRight,
  Trash2,
  Play,
} from 'lucide-react';
import { motion } from 'framer-motion';

interface GameSession {
  id: string;
  status: string;
  startedAt: string;
  lastPlayedAt: string;
  completedAt: string | null;
  verdict: string | null;
  ratingRank: string | null;
  case: {
    title: string;
    difficulty: string;
    crimeType: string;
    era: string;
  };
  gameState: {
    notebook: {
      caseSummary: {
        progress: {
          evidenceCollected: number;
          evidenceTotal: number;
        };
      };
    };
  };
}

export default function DashboardPage() {
  const { user } = useAuthStore();

  const { data: sessions, isLoading, refetch } = useQuery({
    queryKey: ['sessions'],
    queryFn: async () => {
      const response = await api.get('/api/v1/sessions');
      return response.data.sessions as GameSession[];
    },
  });

  const { data: stats } = useQuery({
    queryKey: ['stats'],
    queryFn: async () => {
      const response = await api.get('/api/v1/auth/me');
      return response.data.user.stats;
    },
  });

  const activeSessions = sessions?.filter((s) => s.status === 'active') || [];
  const completedSessions = sessions?.filter((s) => s.status === 'completed') || [];

  const handleDeleteSession = async (sessionId: string) => {
    if (!confirm('Are you sure you want to delete this case?')) return;

    try {
      await api.delete(`/api/sessions/${sessionId}`);
      refetch();
    } catch (error) {
      console.error('Failed to delete session:', error);
    }
  };

  return (
    <div className="space-y-8">
      {/* Welcome Header */}
      <div className="flex justify-between items-start">
        <div>
          <h1 className="font-serif text-3xl text-gold-400">
            Welcome back, Detective {user?.username}
          </h1>
          <p className="text-noir-400 mt-1">Your case files await.</p>
        </div>
        <Link to="/new-case" className="btn-primary flex items-center gap-2">
          <Plus className="w-4 h-4" />
          New Case
        </Link>
      </div>

      {/* Stats Overview */}
      {stats && (
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <StatCard
            label="Cases Solved"
            value={stats.casesSolved}
            icon={<Trophy className="w-5 h-5" />}
          />
          <StatCard
            label="Total Cases"
            value={stats.casesCompleted}
            icon={<Folder className="w-5 h-5" />}
          />
          <StatCard
            label="Play Time"
            value={formatPlaytime(stats.totalPlaytime)}
            icon={<Clock className="w-5 h-5" />}
          />
          <StatCard
            label="Best Rank"
            value={stats.highestRank || '-'}
            icon={<Trophy className="w-5 h-5" />}
            highlight
          />
        </div>
      )}

      {/* Active Cases */}
      <section>
        <h2 className="font-serif text-xl text-gold-400 mb-4 flex items-center gap-2">
          <Clock className="w-5 h-5" />
          Active Investigations
        </h2>

        {isLoading ? (
          <div className="grid md:grid-cols-2 gap-4">
            {[1, 2].map((i) => (
              <div key={i} className="panel p-6 h-40 skeleton" />
            ))}
          </div>
        ) : activeSessions.length === 0 ? (
          <div className="panel p-8 text-center">
            <p className="text-noir-400 mb-4">No active cases</p>
            <Link to="/new-case" className="btn-primary">
              Start a New Case
            </Link>
          </div>
        ) : (
          <div className="grid md:grid-cols-2 gap-4">
            {activeSessions.map((session, i) => (
              <motion.div
                key={session.id}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: i * 0.1 }}
              >
                <CaseCard
                  session={session}
                  onDelete={() => handleDeleteSession(session.id)}
                />
              </motion.div>
            ))}
          </div>
        )}
      </section>

      {/* Completed Cases */}
      {completedSessions.length > 0 && (
        <section>
          <h2 className="font-serif text-xl text-gold-400 mb-4 flex items-center gap-2">
            <Folder className="w-5 h-5" />
            Closed Cases
          </h2>
          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
            {completedSessions.map((session, i) => (
              <motion.div
                key={session.id}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: i * 0.1 }}
              >
                <CompletedCaseCard session={session} />
              </motion.div>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}

function StatCard({
  label,
  value,
  icon,
  highlight,
}: {
  label: string;
  value: string | number;
  icon: React.ReactNode;
  highlight?: boolean;
}) {
  return (
    <div className="panel p-4">
      <div className="flex items-center gap-2 text-noir-400 mb-1">
        {icon}
        <span className="text-sm">{label}</span>
      </div>
      <div
        className={`text-2xl font-serif ${
          highlight ? 'text-gold-400' : 'text-noir-100'
        }`}
      >
        {value}
      </div>
    </div>
  );
}

function CaseCard({
  session,
  onDelete,
}: {
  session: GameSession;
  onDelete: () => void;
}) {
  const progress =
    session.gameState.notebook.caseSummary.progress.evidenceCollected /
    session.gameState.notebook.caseSummary.progress.evidenceTotal;

  return (
    <div className="panel p-6 hover:border-gold-500/50 transition-colors group">
      <div className="flex justify-between items-start mb-4">
        <div>
          <h3 className="font-serif text-lg text-gold-400">
            {session.case.title}
          </h3>
          <div className="flex gap-2 mt-1">
            <span className="badge-info">{session.case.difficulty}</span>
            <span className="badge-warning">{session.case.crimeType}</span>
          </div>
        </div>
        <button
          onClick={(e) => {
            e.preventDefault();
            onDelete();
          }}
          className="opacity-0 group-hover:opacity-100 text-noir-500 hover:text-blood-500 transition-all"
        >
          <Trash2 className="w-4 h-4" />
        </button>
      </div>

      <div className="mb-4">
        <div className="flex justify-between text-sm text-noir-400 mb-1">
          <span>Evidence collected</span>
          <span>{Math.round(progress * 100)}%</span>
        </div>
        <div className="progress-bar">
          <div
            className="progress-fill bg-gold-500"
            style={{ width: `${progress * 100}%` }}
          />
        </div>
      </div>

      <div className="flex justify-between items-center">
        <span className="text-sm text-noir-500">
          Last played: {formatDate(session.lastPlayedAt)}
        </span>
        <Link
          to={`/game/${session.id}`}
          className="btn-primary py-1 px-3 text-sm flex items-center gap-1"
        >
          <Play className="w-3 h-3" />
          Continue
        </Link>
      </div>
    </div>
  );
}

function CompletedCaseCard({ session }: { session: GameSession }) {
  const verdictColors = {
    conviction: 'text-green-400',
    acquittal: 'text-blood-400',
    mistrial: 'text-gold-400',
  };

  return (
    <div className="panel p-4 opacity-75 hover:opacity-100 transition-opacity">
      <h3 className="font-serif text-gold-400 mb-2">{session.case.title}</h3>

      <div className="flex items-center gap-4 text-sm">
        <span
          className={
            verdictColors[session.verdict as keyof typeof verdictColors] ||
            'text-noir-400'
          }
        >
          {session.verdict?.toUpperCase()}
        </span>
        {session.ratingRank && (
          <span className="text-gold-500 font-bold">
            Rank: {session.ratingRank}
          </span>
        )}
      </div>

      <div className="text-xs text-noir-500 mt-2">
        Completed: {formatDate(session.completedAt!)}
      </div>
    </div>
  );
}

function formatPlaytime(seconds: number): string {
  const hours = Math.floor(seconds / 3600);
  const minutes = Math.floor((seconds % 3600) / 60);

  if (hours > 0) {
    return `${hours}h ${minutes}m`;
  }
  return `${minutes}m`;
}

function formatDate(dateStr: string): string {
  const date = new Date(dateStr);
  const now = new Date();
  const diff = now.getTime() - date.getTime();

  const minutes = Math.floor(diff / 60000);
  const hours = Math.floor(diff / 3600000);
  const days = Math.floor(diff / 86400000);

  if (minutes < 60) return `${minutes}m ago`;
  if (hours < 24) return `${hours}h ago`;
  if (days < 7) return `${days}d ago`;

  return date.toLocaleDateString();
}
