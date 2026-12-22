import { LearnerState, LearningPackage } from '../domain/types';
import { freshState } from '../domain/engine';

const key = (name: string) => `atlas:${name}`;
const read = <T>(name: string, fallback: T): T => {
  try {
    const value = globalThis.localStorage?.getItem(key(name));
    return value ? JSON.parse(value) as T : fallback;
  } catch {
    return fallback;
  }
};
const write = (name: string, value: unknown) => {
  try { globalThis.localStorage?.setItem(key(name), JSON.stringify(value)); } catch { /* private browsing or disabled storage: keep in-memory UI state */ }
};

export const loadPackage = () => read<LearningPackage | null>('package', null);
export const savePackage = (value: LearningPackage) => write('package', value);
export const loadLearner = () => read<LearnerState>('learner', freshState());
export const saveLearner = (value: LearnerState) => write('learner', value);
