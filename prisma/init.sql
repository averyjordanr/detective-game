-- Detective Game Database Schema

-- Users table
CREATE TABLE IF NOT EXISTS users (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  email VARCHAR(255) UNIQUE NOT NULL,
  username VARCHAR(100) UNIQUE NOT NULL,
  password_hash VARCHAR(255) NOT NULL,
  created_at TIMESTAMP DEFAULT NOW(),
  updated_at TIMESTAMP DEFAULT NOW(),
  last_login_at TIMESTAMP
);

-- User stats table
CREATE TABLE IF NOT EXISTS user_stats (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID UNIQUE NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  cases_completed INTEGER DEFAULT 0,
  cases_solved INTEGER DEFAULT 0,
  total_playtime INTEGER DEFAULT 0,
  average_accuracy FLOAT DEFAULT 0,
  highest_rank VARCHAR(10),
  current_streak INTEGER DEFAULT 0,
  longest_streak INTEGER DEFAULT 0,
  evidence_collected INTEGER DEFAULT 0,
  interrogations INTEGER DEFAULT 0,
  perfect_deductions INTEGER DEFAULT 0,
  wrong_accusations INTEGER DEFAULT 0
);

-- User settings table
CREATE TABLE IF NOT EXISTS user_settings (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID UNIQUE NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  preferred_difficulty VARCHAR(20) DEFAULT 'medium',
  preferred_era VARCHAR(20) DEFAULT 'modern',
  guidance_level VARCHAR(20) DEFAULT 'adaptive',
  sound_enabled BOOLEAN DEFAULT true,
  music_enabled BOOLEAN DEFAULT true,
  notifications_on BOOLEAN DEFAULT true,
  dark_mode BOOLEAN DEFAULT false,
  text_size VARCHAR(20) DEFAULT 'medium'
);

-- Cases table
CREATE TABLE IF NOT EXISTS cases (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  title VARCHAR(255) NOT NULL,
  description TEXT,
  difficulty VARCHAR(20) NOT NULL,
  crime_type VARCHAR(50) NOT NULL,
  era VARCHAR(50) NOT NULL,
  duration VARCHAR(20) NOT NULL,
  case_data JSONB NOT NULL,
  is_generated BOOLEAN DEFAULT true,
  created_at TIMESTAMP DEFAULT NOW(),
  generation_hash VARCHAR(255)
);

CREATE INDEX IF NOT EXISTS idx_cases_difficulty ON cases(difficulty, crime_type, era);

-- Game sessions table
CREATE TABLE IF NOT EXISTS game_sessions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  case_id UUID NOT NULL REFERENCES cases(id),
  status VARCHAR(20) DEFAULT 'active',
  started_at TIMESTAMP DEFAULT NOW(),
  last_played_at TIMESTAMP DEFAULT NOW(),
  completed_at TIMESTAMP,
  game_state JSONB NOT NULL,
  verdict VARCHAR(20),
  rating_percent INTEGER,
  rating_rank VARCHAR(10)
);

CREATE INDEX IF NOT EXISTS idx_game_sessions_user ON game_sessions(user_id, status);
CREATE INDEX IF NOT EXISTS idx_game_sessions_case ON game_sessions(case_id);

-- Game events table (analytics)
CREATE TABLE IF NOT EXISTS game_events (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  session_id UUID NOT NULL REFERENCES game_sessions(id) ON DELETE CASCADE,
  event_type VARCHAR(50) NOT NULL,
  event_data JSONB NOT NULL,
  timestamp TIMESTAMP DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_game_events_session ON game_events(session_id, event_type);
CREATE INDEX IF NOT EXISTS idx_game_events_timestamp ON game_events(timestamp);

-- Campaigns table (future)
CREATE TABLE IF NOT EXISTS campaigns (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name VARCHAR(255) NOT NULL,
  description TEXT,
  era VARCHAR(50) NOT NULL,
  total_cases INTEGER NOT NULL,
  campaign_data JSONB NOT NULL,
  created_at TIMESTAMP DEFAULT NOW()
);

-- Campaign progress table
CREATE TABLE IF NOT EXISTS campaign_progress (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  campaign_id UUID NOT NULL REFERENCES campaigns(id),
  user_id UUID NOT NULL,
  current_case INTEGER DEFAULT 1,
  completed_cases INTEGER DEFAULT 0,
  progress_data JSONB NOT NULL,
  started_at TIMESTAMP DEFAULT NOW(),
  completed_at TIMESTAMP,
  UNIQUE(campaign_id, user_id)
);

-- Leaderboard entries table
CREATE TABLE IF NOT EXISTS leaderboard_entries (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL,
  case_id UUID,
  score INTEGER NOT NULL,
  rank VARCHAR(10) NOT NULL,
  playtime INTEGER NOT NULL,
  difficulty VARCHAR(20) NOT NULL,
  achieved_at TIMESTAMP DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_leaderboard_difficulty ON leaderboard_entries(difficulty, score DESC);
CREATE INDEX IF NOT EXISTS idx_leaderboard_case ON leaderboard_entries(case_id, score DESC);

-- Function to update updated_at timestamp
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ language 'plpgsql';

-- Trigger for users table
DROP TRIGGER IF EXISTS update_users_updated_at ON users;
CREATE TRIGGER update_users_updated_at
  BEFORE UPDATE ON users
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();
