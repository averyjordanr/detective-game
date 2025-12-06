import pg from 'pg';
import { config } from 'dotenv';
import { resolve } from 'path';

// Load .env from project root
config({ path: resolve(process.cwd(), '../.env') });
config({ path: resolve(process.cwd(), '.env') });

const { Pool } = pg;

// Database connection pool
export const pool = new Pool({
  user: process.env.DB_USER || 'u0_a441',
  host: process.env.DB_HOST || 'localhost',
  database: process.env.DB_NAME || 'detective_game',
  password: process.env.DB_PASSWORD || '',
  port: parseInt(process.env.DB_PORT || '5432'),
});

// Simple query helper
export const db = {
  query: (text: string, params?: any[]) => pool.query(text, params),

  // Get one row or null
  async findOne<T>(text: string, params?: any[]): Promise<T | null> {
    const result = await pool.query(text, params);
    return result.rows[0] || null;
  },

  // Get all rows
  async findMany<T>(text: string, params?: any[]): Promise<T[]> {
    const result = await pool.query(text, params);
    return result.rows;
  },

  // Insert and return inserted row
  async insert<T>(text: string, params?: any[]): Promise<T> {
    const result = await pool.query(text, params);
    return result.rows[0];
  },

  // Update and return updated row
  async update<T>(text: string, params?: any[]): Promise<T | null> {
    const result = await pool.query(text, params);
    return result.rows[0] || null;
  },

  // Delete and return count
  async delete(text: string, params?: any[]): Promise<number> {
    const result = await pool.query(text, params);
    return result.rowCount || 0;
  },
};

// Prisma-like interface for compatibility with existing code
export const prisma = {
  user: {
    findUnique: async ({ where }: { where: { id?: string; email?: string; username?: string } }) => {
      if (where.id) {
        return db.findOne('SELECT * FROM users WHERE id = $1', [where.id]);
      }
      if (where.email) {
        return db.findOne('SELECT * FROM users WHERE email = $1', [where.email]);
      }
      if (where.username) {
        return db.findOne('SELECT * FROM users WHERE username = $1', [where.username]);
      }
      return null;
    },
    findFirst: async ({ where }: { where: any }) => {
      if (where.email) {
        return db.findOne('SELECT * FROM users WHERE email = $1', [where.email]);
      }
      return null;
    },
    create: async ({ data }: { data: any }) => {
      return db.insert(
        `INSERT INTO users (email, username, password_hash)
         VALUES ($1, $2, $3)
         RETURNING *`,
        [data.email, data.username, data.passwordHash]
      );
    },
    update: async ({ where, data }: { where: { id: string }; data: any }) => {
      const sets: string[] = [];
      const values: any[] = [];
      let i = 1;

      if (data.lastLoginAt) {
        sets.push(`last_login_at = $${i++}`);
        values.push(data.lastLoginAt);
      }

      values.push(where.id);
      return db.update(
        `UPDATE users SET ${sets.join(', ')} WHERE id = $${i} RETURNING *`,
        values
      );
    },
  },

  userStats: {
    create: async ({ data }: { data: any }) => {
      return db.insert(
        `INSERT INTO user_stats (user_id) VALUES ($1) RETURNING *`,
        [data.userId]
      );
    },
    findUnique: async ({ where }: { where: { userId: string } }) => {
      return db.findOne('SELECT * FROM user_stats WHERE user_id = $1', [where.userId]);
    },
    update: async ({ where, data }: { where: { userId: string }; data: any }) => {
      const sets: string[] = [];
      const values: any[] = [];
      let i = 1;

      if (data.casesCompleted !== undefined) {
        if (data.casesCompleted.increment) {
          sets.push(`cases_completed = cases_completed + $${i++}`);
          values.push(data.casesCompleted.increment);
        }
      }
      if (data.casesSolved !== undefined) {
        if (data.casesSolved.increment) {
          sets.push(`cases_solved = cases_solved + $${i++}`);
          values.push(data.casesSolved.increment);
        }
      }

      if (sets.length === 0) return null;

      values.push(where.userId);
      return db.update(
        `UPDATE user_stats SET ${sets.join(', ')} WHERE user_id = $${i} RETURNING *`,
        values
      );
    },
  },

  userSettings: {
    create: async ({ data }: { data: any }) => {
      return db.insert(
        `INSERT INTO user_settings (user_id) VALUES ($1) RETURNING *`,
        [data.userId]
      );
    },
  },

  case: {
    findUnique: async ({ where, select }: { where: { id: string }; select?: any }) => {
      const result = await db.findOne<any>('SELECT * FROM cases WHERE id = $1', [where.id]);
      if (result) {
        return { ...result, caseData: result.case_data, crimeType: result.crime_type, estimatedTime: result.estimated_time };
      }
      return null;
    },
    create: async ({ data }: { data: any }) => {
      const id = data.id || require('crypto').randomUUID();
      const result = await db.insert(
        `INSERT INTO cases (id, title, description, difficulty, crime_type, era, estimated_time, case_data, is_generated)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
         RETURNING *`,
        [id, data.title, data.description || '', data.difficulty, data.crimeType, data.era, data.estimatedTime || 45, JSON.stringify(data.caseData), data.isGenerated || true]
      );
      return { ...result, caseData: result.case_data };
    },
  },

  gameSession: {
    findFirst: async ({ where, include }: { where: any; include?: any }) => {
      let query = 'SELECT gs.*, c.case_data FROM game_sessions gs LEFT JOIN cases c ON gs.case_id = c.id WHERE gs.id = $1';
      const params = [where.id];

      if (where.userId) {
        query += ' AND gs.user_id = $2';
        params.push(where.userId);
      }

      const result = await db.findOne<any>(query, params);
      if (result && include?.case) {
        result.case = { caseData: result.case_data };
      }
      return result;
    },
    findMany: async ({ where, include, orderBy }: { where?: any; include?: any; orderBy?: any }) => {
      let query = `
        SELECT gs.*,
               c.title as case_title, c.difficulty as case_difficulty,
               c.crime_type as case_crime_type, c.era as case_era, c.case_data
        FROM game_sessions gs
        LEFT JOIN cases c ON gs.case_id = c.id
      `;
      const params: any[] = [];
      const conditions: string[] = [];

      if (where?.userId) {
        conditions.push(`gs.user_id = $${params.length + 1}`);
        params.push(where.userId);
      }

      if (conditions.length) {
        query += ' WHERE ' + conditions.join(' AND ');
      }

      query += ' ORDER BY gs.last_played_at DESC';

      const results = await db.findMany<any>(query, params);
      return results.map(r => ({
        ...r,
        gameState: r.game_state,
        case: {
          title: r.case_title,
          difficulty: r.case_difficulty,
          crimeType: r.case_crime_type,
          era: r.case_era,
          caseData: r.case_data,
        }
      }));
    },
    create: async ({ data }: { data: any }) => {
      return db.insert(
        `INSERT INTO game_sessions (user_id, case_id, status, game_state)
         VALUES ($1, $2, $3, $4)
         RETURNING *`,
        [data.userId, data.caseId, data.status || 'active', JSON.stringify(data.gameState)]
      );
    },
    update: async ({ where, data }: { where: { id: string }; data: any }) => {
      const sets: string[] = ['last_played_at = NOW()'];
      const values: any[] = [];
      let i = 1;

      if (data.gameState !== undefined) {
        sets.push(`game_state = $${i++}`);
        values.push(JSON.stringify(data.gameState));
      }
      if (data.status !== undefined) {
        sets.push(`status = $${i++}`);
        values.push(data.status);
      }
      if (data.completedAt !== undefined) {
        sets.push(`completed_at = $${i++}`);
        values.push(data.completedAt);
      }
      if (data.verdict !== undefined) {
        sets.push(`verdict = $${i++}`);
        values.push(data.verdict);
      }
      if (data.ratingPercent !== undefined) {
        sets.push(`rating_percent = $${i++}`);
        values.push(data.ratingPercent);
      }
      if (data.ratingRank !== undefined) {
        sets.push(`rating_rank = $${i++}`);
        values.push(data.ratingRank);
      }

      values.push(where.id);
      return db.update(
        `UPDATE game_sessions SET ${sets.join(', ')} WHERE id = $${i} RETURNING *`,
        values
      );
    },
    delete: async ({ where }: { where: { id: string } }) => {
      return db.delete('DELETE FROM game_sessions WHERE id = $1', [where.id]);
    },
  },
};

export async function connectDatabase() {
  try {
    const client = await pool.connect();
    console.log('✅ Database connected');
    client.release();
  } catch (error) {
    console.error('❌ Database connection failed:', error);
    process.exit(1);
  }
}

export async function disconnectDatabase() {
  await pool.end();
  console.log('Database disconnected');
}
