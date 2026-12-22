import { Architecture, DIMENSION_FOR_ARCHITECTURE, LearningEvent, LearnerState, LearningPackage } from './types';

export const freshState = (): LearnerState => ({ events: [], declarations: {}, recentActivityIds: [], settings: { seconds: 30, effort: 1, architecture: 'acquisition', validation: 'adaptive' } });
const hasExposure = (state: LearnerState, conceptId: string) => state.events.some((event) => event.conceptIds.includes(conceptId) && event.type === 'exposure');
export function chooseNext(pkg: LearningPackage, state: LearnerState): { activityId?: string; reason: string } {
  const { architecture, seconds, effort } = state.settings;
  const pool = pkg.activities.filter((activity) => activity.architecture === architecture && activity.estimatedSeconds <= seconds && activity.effort <= effort);
  const unseen = pool.filter((activity) => activity.conceptIds.some((id) => !hasExposure(state, id)));
  const notRecent = unseen.filter((activity) => !state.recentActivityIds.includes(activity.id));
  const candidate = notRecent[0] || unseen[0] || pool.find((activity) => !state.recentActivityIds.includes(activity.id)) || pool[0];
  if (!candidate) return { reason: 'No item fits the current time and effort settings. Change either control or finish.', activityId: undefined };
  const prior = state.events.at(-1)?.conceptIds?.[0];
  const related = prior && pkg.relationships.find((edge) => edge.from === prior && candidate.conceptIds.includes(edge.to));
  return { activityId: candidate.id, reason: related ? `Builds on ${prior}: ${related.explanation}` : unseen.includes(candidate) ? 'Covers an unseen concept in your selected architecture.' : 'Returns a compatible item without exceeding your time or effort setting.' };
}
export function recordEvent(state: LearnerState, event: LearningEvent): LearnerState {
  if (state.events.some((item) => item.id === event.id)) return state;
  const next = { ...state, events: [...state.events, event], recentActivityIds: [...state.recentActivityIds, event.activityId].slice(-5) };
  if (event.type === 'declared' && event.declaredLevel) event.conceptIds.forEach((id) => { next.declarations[id] = event.declaredLevel!; });
  return next;
}
export function radar(pkg: LearningPackage, state: LearnerState) {
  return (Object.entries(DIMENSION_FOR_ARCHITECTURE) as [Architecture, string][]).map(([architecture, dimension]) => {
    const applicable = pkg.concepts.filter((concept) => concept.applicableModes.includes(architecture));
    const assessed = applicable.filter((concept) => state.events.some((event) => event.type === 'demonstrated' && event.dimension === dimension && event.conceptIds.includes(concept.id)));
    const weightedCredit = applicable.reduce((sum, concept) => {
      const credits = state.events.filter((event) => event.type === 'demonstrated' && event.dimension === dimension && event.conceptIds.includes(concept.id)).map((event) => event.credit || 0);
      return sum + concept.weight * (credits.length ? credits.reduce((a, b) => a + b, 0) / credits.length : 0);
    }, 0);
    const total = applicable.reduce((sum, concept) => sum + concept.weight, 0);
    return { architecture, dimension, verifiedCoverage: total ? Math.round(100 * weightedCredit / total) : null, assessedCoverage: total ? Math.round(100 * assessed.reduce((sum, concept) => sum + concept.weight, 0) / total) : null, assessedCount: assessed.length, totalCount: applicable.length };
  });
}

export function coverageMatrix(pkg: LearningPackage) {
  return (Object.keys(DIMENSION_FOR_ARCHITECTURE) as Architecture[]).map((architecture) => {
    const required = pkg.concepts.filter((concept) => concept.applicableModes.includes(architecture)).map((concept) => concept.id);
    const delivered = new Set(pkg.activities.filter((activity) => activity.architecture === architecture).flatMap((activity) => activity.conceptIds));
    return { architecture, covered: required.filter((id) => delivered.has(id)), missing: required.filter((id) => !delivered.has(id)), total: required.length };
  });
}
