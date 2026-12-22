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
