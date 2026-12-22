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
const activePackageKey = 'active-package-id';
const packageKey = (packageId: string) => `package:${packageId}`;
const learnerKey = (packageId: string) => `learner:${packageId}`;

export const loadPackage = () => {
  const packageId = read<string | null>(activePackageKey, null);
  return packageId ? read<LearningPackage | null>(packageKey(packageId), null) : null;
};
export const loadPackageById = (packageId: string) => read<LearningPackage | null>(packageKey(packageId), null);
export const savePackage = (value: LearningPackage) => {
  write(packageKey(value.packageId), value);
  write(activePackageKey, value.packageId);
};
export const loadLearner = (packageId: string) => read<LearnerState>(learnerKey(packageId), freshState());
export const saveLearner = (packageId: string, value: LearnerState) => write(learnerKey(packageId), value);
