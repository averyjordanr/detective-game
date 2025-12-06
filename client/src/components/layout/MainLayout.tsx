import { Link, useNavigate } from 'react-router-dom';
import { useAuthStore } from '../../stores/auth.store';
import { Home, LogOut, Settings, User } from 'lucide-react';

interface MainLayoutProps {
  children: React.ReactNode;
}

export default function MainLayout({ children }: MainLayoutProps) {
  const navigate = useNavigate();
  const { user, logout } = useAuthStore();

  const handleLogout = () => {
    logout();
    navigate('/');
  };

  return (
    <div className="min-h-screen bg-noir-950">
      {/* Header */}
      <header className="border-b border-noir-800 bg-noir-900/50 backdrop-blur-sm sticky top-0 z-50">
        <div className="container mx-auto px-6 py-4 flex justify-between items-center">
          <Link to="/dashboard" className="font-serif text-2xl text-gold-500 flex items-center gap-2">
            Case Files
          </Link>

          <nav className="flex items-center gap-4">
            <Link
              to="/dashboard"
              className="text-noir-400 hover:text-gold-400 transition-colors flex items-center gap-1"
            >
              <Home className="w-4 h-4" />
              <span className="hidden sm:inline">Dashboard</span>
            </Link>

            <div className="flex items-center gap-2 text-noir-400">
              <User className="w-4 h-4" />
              <span className="hidden sm:inline">{user?.username}</span>
            </div>

            <button
              onClick={handleLogout}
              className="text-noir-400 hover:text-blood-400 transition-colors flex items-center gap-1"
            >
              <LogOut className="w-4 h-4" />
              <span className="hidden sm:inline">Logout</span>
            </button>
          </nav>
        </div>
      </header>

      {/* Main Content */}
      <main className="container mx-auto px-6 py-8">{children}</main>
    </div>
  );
}
