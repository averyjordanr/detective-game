import { Link } from 'react-router-dom';
import { useAuthStore } from '../stores/auth.store';
import { Search, BookOpen, Users, Award } from 'lucide-react';

export default function HomePage() {
  const { isAuthenticated } = useAuthStore();

  return (
    <div className="min-h-screen bg-noir-950 relative overflow-hidden">
      {/* Background vignette */}
      <div className="absolute inset-0 vignette pointer-events-none" />

      {/* Header */}
      <header className="relative z-10 px-6 py-4 flex justify-between items-center">
        <h1 className="font-serif text-2xl text-gold-500">Case Files</h1>
        <nav className="space-x-4">
          {isAuthenticated ? (
            <Link to="/dashboard" className="btn-primary">
              Dashboard
            </Link>
          ) : (
            <>
              <Link to="/login" className="btn-ghost">
                Sign In
              </Link>
              <Link to="/register" className="btn-primary">
                Get Started
              </Link>
            </>
          )}
        </nav>
      </header>

      {/* Hero Section */}
      <main className="relative z-10 container mx-auto px-6 pt-20 pb-32">
        <div className="text-center max-w-4xl mx-auto">
          <h2 className="font-serif text-5xl md:text-7xl text-gold-400 mb-6 text-shadow-lg">
            Every Crime Leaves a Trail
          </h2>
          <p className="text-xl text-noir-300 mb-12 leading-relaxed">
            Step into the shoes of a detective in this AI-powered mystery game.
            Investigate crime scenes, interrogate suspects, and piece together
            evidence to solve dynamically generated cases.
          </p>

          {isAuthenticated ? (
            <Link to="/new-case" className="btn-primary text-lg px-8 py-3">
              Start New Investigation
            </Link>
          ) : (
            <Link to="/register" className="btn-primary text-lg px-8 py-3">
              Begin Your Career
            </Link>
          )}
        </div>

        {/* Features Grid */}
        <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-6 mt-24">
          <FeatureCard
            icon={<Search className="w-8 h-8" />}
            title="Investigate"
            description="Search crime scenes, examine evidence, and uncover hidden clues."
          />
          <FeatureCard
            icon={<Users className="w-8 h-8" />}
            title="Interrogate"
            description="Question suspects with AI-powered conversations that adapt to your approach."
          />
          <FeatureCard
            icon={<BookOpen className="w-8 h-8" />}
            title="Deduce"
            description="Connect evidence on your deduction board to build your case."
          />
          <FeatureCard
            icon={<Award className="w-8 h-8" />}
            title="Solve"
            description="Make your accusation and see if justice prevails."
          />
        </div>
      </main>

      {/* Footer */}
      <footer className="relative z-10 text-center py-8 text-noir-500 text-sm">
        <p>AI-powered mysteries await</p>
      </footer>
    </div>
  );
}

function FeatureCard({
  icon,
  title,
  description,
}: {
  icon: React.ReactNode;
  title: string;
  description: string;
}) {
  return (
    <div className="panel p-6 text-center hover:border-gold-500/30 transition-colors">
      <div className="text-gold-500 mb-4 flex justify-center">{icon}</div>
      <h3 className="font-serif text-xl text-gold-400 mb-2">{title}</h3>
      <p className="text-noir-400 text-sm">{description}</p>
    </div>
  );
}
