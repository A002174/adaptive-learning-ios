import * as SQLite from 'expo-sqlite';
import { LearnerState, LearningPackage } from '../domain/types';
import { freshState } from '../domain/engine';

const db = SQLite.openDatabaseSync('adaptive-learning.db');
db.execSync('CREATE TABLE IF NOT EXISTS kv (key TEXT PRIMARY KEY NOT NULL, value TEXT NOT NULL);');
const read = <T>(key: string, fallback: T): T => {
  const row = db.getFirstSync<{ value: string }>('SELECT value FROM kv WHERE key = ?', [key]);
  try { return row ? JSON.parse(row.value) as T : fallback; } catch { return fallback; }
};
const write = (key: string, value: unknown) => db.runSync('INSERT OR REPLACE INTO kv (key, value) VALUES (?, ?)', [key, JSON.stringify(value)]);
export const loadPackage = () => read<LearningPackage | null>('package', null);
export const savePackage = (value: LearningPackage) => write('package', value);
export const loadLearner = () => read<LearnerState>('learner', freshState());
export const saveLearner = (value: LearnerState) => write('learner', value);
